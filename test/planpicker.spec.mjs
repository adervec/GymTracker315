// feat 112/115 — plan-aware picker: incomplete plan steps appear as chips; choosing one filters the
// picker to exactly that step's exercises (the union of its options). The dashboard reaches the same
// filter via openStepPicker.
// feat 179 — switching steps resets the normal filters (mega/sub/equip/search) to "all", and the pills
// then STACK with (intersect) the step set instead of overriding it; the count reads
// "X of Y step-compatible variations shown".
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.stepQualifyingVarSet === 'function'
    && typeof window.filterVariations === 'function'
    && typeof window.openStepPicker === 'function'
    && typeof window.renderPicker === 'function', null, { timeout: 15000 });
});

test('stepQualifyingVarSet unions variation + whole-movement options', async ({ page }) => {
  const r = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    const fam = VAR_INDEX.get(a).family;
    const sv = stepQualifyingVarSet({ options: [{ type: 'variation', uuid: a }] });
    const sm = stepQualifyingVarSet({ options: [{ type: 'movement', familyId: fam.id }] });
    // feat 167 — a whole-movement step qualifies its native variations PLUS any cross-listed (secondary) ones
    const secCount = secondaryVarsForFamily(fam.id).length;
    return { varHasA: sv.has(a), varSize: sv.size, movHasA: sm.has(a), movSize: sm.size, famCount: fam.variations.filter((v) => v.uuid && !isSuppressedVar(v.uuid)).length, secCount };
  });
  expect(r.varHasA).toBe(true);
  expect(r.varSize).toBe(1);
  expect(r.movHasA).toBe(true);
  expect(r.movSize).toBe(r.famCount + r.secCount); // every native variation + every cross-listed (secondary) variation qualifies
});

test('feat 179 — a plan-step filter STACKS with the mega pill (intersection, not override)', async ({ page }) => {
  const r = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 1, options: [{ type: 'variation', uuid: a }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    const aMega = VAR_INDEX.get(a).family.mega;
    modalState.pickerSub = 'all'; modalState.pickerEquip = 'all'; modalState.pickerSearch = '';
    modalState.planStepFilter = 0;
    modalState.pickerMega = 'all'; // pills neutral -> the step's exercise shows
    const allVars = filterVariations().flatMap((r) => r.variations.map((v) => v.uuid));
    modalState.pickerMega = aMega; // matching mega -> still shows (both satisfied)
    const matchVars = filterVariations().flatMap((r) => r.variations.map((v) => v.uuid));
    modalState.pickerMega = (aMega === 'push') ? 'pull' : 'push'; // conflicting mega -> intersection empty
    const conflictVars = filterVariations().flatMap((r) => r.variations.map((v) => v.uuid));
    return { allHasA: allVars.includes(a), matchHasA: matchVars.includes(a), conflictEmpty: conflictVars.length === 0 };
  });
  expect(r.allHasA).toBe(true);
  expect(r.matchHasA).toBe(true);
  expect(r.conflictEmpty).toBe(true);
});

test('renderPicker shows incomplete-step chips when a plan is active', async ({ page }) => {
  const html = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    state.plans = [{ id: 'P', name: 'My Plan', steps: [{ id: 's0', sets: 2, options: [{ type: 'variation', uuid: a }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    modalState.isEditing = false; modalState.supersetMode = false; modalState.planStepFilter = null;
    return renderPicker();
  });
  expect(html).toContain('picker-steps');
  expect(html).toContain('data-picker-step="0"');
  expect(html).toContain('My Plan');
});

// feat 419 — clicking a step ROW lists its compatible variations in a popup; it does NOT start anything.
test('feat 419 — a plan-step click shows the compatible-variations popup without opening the log sheet', async ({ page }) => {
  const r = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    state.readonly = false;
    const famId = VAR_INDEX.get(a).family.id;
    state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 1, options: [{ type: 'movement', familyId: famId }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    showStepVariationsPopup(0);
    const back = document.querySelector('.choice-backdrop');
    const items = back ? back.querySelectorAll('.step-var-item').length : 0;
    const title = back ? back.querySelector('.choice-title').textContent : '';
    const modalOpen = modalState.open === true;
    back.querySelector('.choice-btn').click();
    const out = { hasPopup: !!back, items, title, modalOpen, pendingUntouched: !pending.varUuid };
    state.sessions = []; state.plans = [];
    return out;
  });
  expect(r.hasPopup).toBe(true);
  expect(r.items).toBeGreaterThan(1);            // the whole movement's variations are listed
  expect(r.title).toContain('compatible');
  expect(r.modalOpen).toBe(false);               // nothing started, no log sheet
  expect(r.pendingUntouched).toBe(true);
});

test('openStepPicker opens the modal with the picker filtered to the step', async ({ page }) => {
  const r = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    state.readonly = false;
    state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 1, options: [{ type: 'variation', uuid: a }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    pending = { varUuid: null, subUuid: null, sets: [] };
    openStepPicker(0);
    const body = document.getElementById('trk-modal-body');
    return { filter: modalState.planStepFilter, showPicker: modalState.showPicker, open: modalState.open, hasChip: !!body.querySelector('[data-picker-step="0"]') };
  });
  expect(r.filter).toBe(0);
  expect(r.showPicker).toBe(true);
  expect(r.open).toBe(true);
  expect(r.hasChip).toBe(true);
});

test('feat 179 — entering a step resets the normal filters to all', async ({ page }) => {
  const r = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    state.readonly = false;
    state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 1, options: [{ type: 'variation', uuid: a }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    pending = { varUuid: null, subUuid: null, sets: [] };
    modalState.pickerMega = 'pull'; modalState.pickerSub = 'sub'; modalState.pickerEquip = 'barbell'; modalState.pickerSearch = 'zzz';
    openStepPicker(0);
    return { mega: modalState.pickerMega, sub: modalState.pickerSub, equip: modalState.pickerEquip, search: modalState.pickerSearch, filter: modalState.planStepFilter };
  });
  expect(r).toEqual({ mega: 'all', sub: 'all', equip: 'all', search: '', filter: 0 });
});

test('feat 179 — picker count reads "X of Y step-compatible" when a step is active', async ({ page }) => {
  const txt = await page.evaluate(() => {
    let a = null; for (const [u] of VAR_INDEX) { if (exMode(u).mode === 'standard') { a = u; break; } }
    const fam = VAR_INDEX.get(a).family;
    state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 1, options: [{ type: 'movement', familyId: fam.id }] }] }];
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }];
    modalState.planStepFilter = 0;
    modalState.pickerMega = 'all'; modalState.pickerSub = 'all'; modalState.pickerEquip = 'all'; modalState.pickerSearch = ''; modalState.pickerFavOnly = false;
    return renderPickerResults();
  });
  expect(txt).toMatch(/\b\d+ of \d+ step-compatible variations? shown\b/);
});

/* feat 909 — a step with several parts lists them all (the default), and one tap narrows the list to one part. */
const twoParts = page => page.evaluate(() => {
  const fams = ['core-anti-movement', 'abs-dynamic', 'gymnastics-core'].filter(id => FAMILIES.some(f => f.id === id));
  state.readonly = false; state.studyNudge = false; state.plans = [{ id: 'P', name: 'P', steps: [{ id: 's0', sets: 2, options: fams.map(familyId => ({ type: 'movement', familyId })) }, { id: 's1', sets: 1, options: [{ type: 'movement', familyId: FAMILIES[0].id }] }] }];
  state.sessions = [{ id: 'cur', date: new Date().toISOString(), planId: 'P', exercises: [] }]; saveState(); currentPage = 'workout'; render();
  const st = state.plans[0].steps[0]; return { n: fams.length, all: stepQualifyingVarSet(st).size, parts: st.options.map(o => ({ label: optionLabel(o), n: stepQualifyingVarSet({ options: [o] }).size })) };
});
const listed = page => page.evaluate(() => filterVariations().reduce((a, r) => a + r.variations.length, 0));

test('feat 909 — tapping one part of a step narrows the list to it; tapping again, or All parts, widens it', async ({ page }) => {
  const s = await twoParts(page); expect(s.n).toBeGreaterThan(1);
  await page.evaluate(() => openStepPicker(0)); const all = await listed(page);
  await expect(page.locator('.pstep-part.active')).toHaveText(new RegExp('^All parts ' + s.all));
  const one = page.locator('.pstep-part', { hasText: s.parts[1].label });
  await one.click(); const part = await listed(page); expect(part).toBeLessThan(all); expect(part).toBeLessThanOrEqual(s.parts[1].n); expect(part).toBeGreaterThan(0);
  await expect(one).toHaveAttribute('aria-pressed', 'true');
  await one.click(); expect(await listed(page)).toBe(all);
  await one.click(); await page.locator('.pstep-part', { hasText: 'All parts' }).click(); expect(await listed(page)).toBe(all);
});

test('feat 909 — the part is for this visit only: another step, or closing the sheet, goes back to every part', async ({ page }) => {
  const s = await twoParts(page); await page.evaluate(() => openStepPicker(0));
  await page.locator('.pstep-part', { hasText: s.parts[0].label }).click(); expect(await page.evaluate(() => modalState.planStepPart)).toBe(0);
  await page.locator('#trk-picker-steps-all').click(); await page.locator('[data-picker-step="1"]').click();
  expect(await page.evaluate(() => [modalState.planStepFilter, modalState.planStepPart])).toEqual([1, null]);
  await expect(page.locator('.pstep-part'), 'a step with one part has nothing to narrow').toHaveCount(0);
  await page.evaluate(() => { modalState.planStepFilter = 0; modalState.planStepPart = 1; closeLogModal(); openStepPicker(0); });
  expect(await page.evaluate(() => modalState.planStepPart)).toBe(null);
});

test('feat 909 — on a step the other steps fold away, and a part tapped on the Plan page opens the list narrowed to it', async ({ page }) => {
  const s = await twoParts(page); await page.evaluate(() => openStepPicker(0));
  await expect(page.locator('[data-picker-step]:not(.clear)')).toHaveCount(1); await expect(page.locator('#trk-picker-steps-all')).toHaveText('1 other step');
  await page.evaluate(() => { closeLogModal(); openPlanLive(); });
  await page.locator('.plan-opt[data-plan-step="0"][data-plan-opt="1"]').click(); await page.waitForSelector('#trk-picker-input');
  const r = await page.evaluate(() => [modalState.planStepFilter, modalState.planStepPart, modalState.pickerSearch]); expect(r).toEqual([0, 1, '']);
  expect(await listed(page)).toBeLessThanOrEqual(s.parts[1].n);
});

test('feat 909 — the compatible-exercises list groups them under the part they belong to', async ({ page }) => {
  const s = await twoParts(page); const r = await page.evaluate(() => { showStepVariationsPopup(0); return { heads: [...document.querySelectorAll('.step-var-head')].map(x => x.textContent), n: document.querySelectorAll('.step-var-item').length }; });
  expect(r.heads.length).toBe(s.n); expect(r.heads[0]).toContain(s.parts[0].label); expect(r.n).toBe(s.all);
});
