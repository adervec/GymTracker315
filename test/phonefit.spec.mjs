// feat 895 — a long sheet (the end-of-workout report) fits a phone and scrolls with its buttons in view, so End
// Workout works on the first try; a tapped native <select> opens the app's own choice sheet; and after switching
// the version or attachment mid-exercise, each finished set's chip says which it was.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 727 });
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof selectSheet === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 895 — the end-of-workout sheet fits the screen and its End button is reachable', async ({ page }) => {
  await page.evaluate(() => { const vs = [...VAR_INDEX.keys()].slice(0, 6), now = Date.now();
    state.sessions = [{ id: 's1', date: new Date(now - 3 * 60000).toISOString(), exercises: vs.map(v => ({ varUuid: v, subUuid: null, sets: [{ w: 50, r: 8 }, { w: 55, r: 6 }] })) }];
    saveState(); render(); endWorkout(false); });
  await page.waitForTimeout(500);
  const r = await page.evaluate(() => { const back = document.querySelector('.choice-backdrop.open'), sh = back.querySelector('.choice-sheet').getBoundingClientRect();
    const b = back.querySelector('.choice-btn').getBoundingClientRect(); return { vh: innerHeight, top: sh.top, bottom: sh.bottom, btn: b.bottom, scrolls: getComputedStyle(back.querySelector('.choice-sheet')).overflowY }; });
  expect(r.top).toBeGreaterThanOrEqual(0);
  expect(r.bottom).toBeLessThanOrEqual(r.vh);
  expect(r.btn).toBeLessThanOrEqual(r.vh);
  expect(r.scrolls).toBe('auto');
  await page.locator('.choice-backdrop.open .choice-btn').first().click();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => !!state.sessions[0].endedAt)).toBe(true);
});

test('feat 895 — a select opens the app sheet with the current option marked, and a pick fires change once', async ({ page }) => {
  const r = await page.evaluate(async () => {
    document.body.insertAdjacentHTML('beforeend', '<select id="tsel" aria-label="Pick"><option value="a">Alpha</option><option value="b">Beta</option><option value="c" disabled>Gone</option></select>');
    const sel = document.getElementById('tsel'); let chg = 0; sel.addEventListener('change', () => chg++);
    selectSheet(sel); await new Promise(res => setTimeout(res, 300));
    const back = document.querySelector('.choice-backdrop.open'), title = back.querySelector('.choice-title').textContent;
    const btns = [...back.querySelectorAll('.choice-btn')].map(b => b.textContent + (b.classList.contains('primary') ? '*' : ''));
    [...back.querySelectorAll('.choice-btn')].find(b => b.textContent === 'Beta').click(); await new Promise(res => setTimeout(res, 300));
    return { title, btns, v: sel.value, chg };
  });
  expect(r.title).toBe('Pick');
  expect(r.btns).toEqual(['Alpha*', 'Beta']);
  expect(r.v).toBe('b');
  expect(r.chg).toBe(1);
});

test('feat 895 — on a touch screen tapping a select never opens the phone picker', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<select id="tsel" aria-label="Pick" style="position:fixed;top:100px;left:20px;z-index:99999;font-size:20px"><option value="a">Alpha</option><option value="b">Beta</option></select>'));
  await page.locator('#tsel').tap(); await page.waitForTimeout(400);
  expect(await page.evaluate(() => !!document.querySelector('.choice-backdrop.open'))).toBe(true);
});

test('feat 895 — after a version switch each finished set says which version it was', async ({ page }) => {
  const chips = await page.evaluate(async () => {
    const byId = new Map(); FAMILIES.forEach(f => (f.variations || []).forEach(v => byId.set(f.id + '/' + v.id, v.uuid)));
    const par = byId.get('flat-bench-press/db-flat-bench'), kid = byId.get('flat-bench-press/db-bench-1arm'), now = new Date().toISOString(), wait = ms => new Promise(r => setTimeout(r, ms));
    state.sessions = []; pending = { varUuid: par, subUuid: null, sets: [{ w: 30, r: 10, ts: now }, { w: '', r: '' }], cardio: null, defaultWeight: null, superset: null };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; renderModal(); await wait(300);
    switchLimbVersion(kid); await wait(300); Object.assign(pending.sets[1], { w: 32, r: 8, ts: now }); renderModal(); await wait(300);
    return [...document.querySelectorAll('#trk-sets-container .set-chip')].map(c => (c.querySelector('.set-chip-tag') || {}).textContent || '');
  });
  expect(chips).toEqual(['Both arms', 'Single arm']);
});

test('feat 896 — the study podcast has its own section, and the glossary grew without duplicate terms', async ({ page }) => {
  const r = await page.evaluate(async () => { navTo('glossary'); await new Promise(res => setTimeout(res, 500));
    return { n: glossary.length, dup: glossary.length - new Set(glossary.map(g => g.term.toLowerCase())).size, bad: glossary.filter(g => !g.term || !g.def || !g.cat).length,
      card: !!document.querySelector('.gloss-pod-card #gloss-listen-btn'), cardHead: (document.querySelector('.gloss-pod-head') || {}).textContent,
      filterApart: !!document.querySelector('.gloss-study-bar .gloss-read-filter') && !document.querySelector('.gloss-study-bar #gloss-listen-btn') }; });
  expect(r.n).toBeGreaterThan(1000);
  expect(r.dup).toBe(0);
  expect(r.bad).toBe(0);
  expect(r.card).toBe(true);
  expect(r.cardHead).toContain('Study podcast');
  expect(r.filterApart).toBe(true);
});

test('feat 899 — on a touch screen the picker search opens the in-app keyboard; keys filter the list in view and Go picks the top match', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await page.evaluate(() => openLogModal()); await page.waitForSelector('#trk-picker-input');
  await page.locator('#trk-picker-input').tap(); await page.waitForTimeout(300);
  const r0 = await page.evaluate(() => ({ open: !!document.querySelector('#osk-kb.open'), im: document.getElementById('trk-picker-input').inputMode }));
  expect(r0.open).toBe(true); expect(r0.im, 'the phone keyboard is suppressed').toBe('none');
  for (const k of 'squat') await page.locator(`#osk-kb [data-osk="${k}"]`).tap(); await page.waitForTimeout(250);   // feat 908 — the list follows a moment after the last letter
  const r1 = await page.evaluate(() => { const kb = document.getElementById('osk-kb').getBoundingClientRect(), inp = document.getElementById('trk-picker-input'), row = document.querySelector('#trk-picker-results-wrap .picker-var');
    return { v: inp.value, focus: document.activeElement === inp, inBottom: inp.getBoundingClientRect().bottom, kbTop: kb.top, rowBottom: row ? row.getBoundingClientRect().bottom : 9999, rowText: row ? row.textContent : '' }; });
  expect(r1.v).toBe('squat'); expect(r1.focus, 'the box keeps the focus').toBe(true);
  expect(r1.inBottom, 'the search box is above the keyboard').toBeLessThan(r1.kbTop); expect(r1.rowBottom, 'the top result is in view above it').toBeLessThan(r1.kbTop);
  expect(r1.rowText.toLowerCase()).toContain('squat');
  await page.locator('#osk-kb [data-osk="bs"]').tap(); expect(await page.inputValue('#trk-picker-input')).toBe('squa');
  await page.locator('#osk-kb [data-osk="go"]').tap(); await page.waitForTimeout(400);
  expect(await page.evaluate(() => ({ kb: !!document.querySelector('#osk-kb.open'), picked: !!pending.varUuid && !document.getElementById('trk-picker-input') }))).toEqual({ kb: false, picked: true });
});

/* feat 908 — "the search keyboard stops responding, and sits over the number pad once the exercise is picked" */
const openSearch = async page => { await page.evaluate(() => { state.studyNudge = false; openLogModal(); }); await page.locator('#trk-picker-input').tap(); await page.waitForSelector('#osk-kb.open'); await page.waitForTimeout(200); };
const key = (page, k) => page.locator(`#osk-kb [data-osk="${k}"]`).tap();

test('feat 908 — while searching, the list gets the screen: filters, top bar and Save make way, and come back', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await openSearch(page);
  const m = () => page.evaluate(() => { const kb = document.querySelector('#osk-kb.open'), w = document.getElementById('trk-picker-results-wrap').getBoundingClientRect(), vis = q => { const e = document.querySelector(q); return !!(e && e.getClientRects().length); };
    return { room: kb ? kb.getBoundingClientRect().top - Math.max(0, w.top) : 0, gap: kb ? kb.getBoundingClientRect().top - w.bottom : 0, h: innerHeight, pills: vis('#trk-modal-body .pill-row'), save: vis('#trk-modal-footer'), top: getComputedStyle(document.getElementById('app-topbar')).display }; });
  const on = await m(); expect(on.room / on.h, 'the list has over 40% of the screen').toBeGreaterThan(0.4); expect(on.gap).toBeGreaterThanOrEqual(-1); expect(on).toMatchObject({ pills: false, save: false, top: 'none' });
  await key(page, 'hide'); await page.waitForTimeout(200); const off = await m(); expect(off).toMatchObject({ pills: true, save: true }); expect(off.top).not.toBe('none');
});

test('feat 908 — the keyboard closes with its box, however the box goes away, and never shares the screen with the number pad', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  const open = () => page.evaluate(() => [!!document.querySelector('#osk-kb.open'), document.body.classList.contains('osk-picker')]);
  await openSearch(page); await page.evaluate(() => { document.getElementById('trk-picker-input').remove(); }); await page.waitForTimeout(150); expect(await open(), 'the box was removed').toEqual([false, false]);
  await page.evaluate(() => closeLogModal()); await openSearch(page); await page.locator('#trk-picker-results-wrap .picker-var').first().tap(); await page.waitForTimeout(400); expect(await open(), 'an exercise was picked').toEqual([false, false]); expect(await page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res(getSelection().rangeCount))))), 'feat 911 — and the search box did not leave its caret behind').toBe(0);
  await page.evaluate(() => { closeLogModal(); pending.varUuid = null; }); await openSearch(page);
  await page.evaluate(() => { for (const [k] of VAR_INDEX) if (exMode(k).mode === 'standard') { pending = { varUuid: k, subUuid: null, sets: [{ w: '', r: '' }] }; break; } openNumpad(0, 'w'); });
  expect(await open(), 'the number pad opened').toEqual([false, false]); expect(await page.evaluate(() => document.getElementById('trk-numpad').classList.contains('open'))).toBe(true);
});

test('feat 908 — typing carries on when the sheet is redrawn under the keyboard', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await openSearch(page); for (const k of 'ro') await key(page, k); await page.waitForTimeout(150);
  await page.evaluate(() => renderModal()); await page.waitForTimeout(150); await key(page, 'w'); await page.waitForTimeout(250);
  const r = await page.evaluate(() => ({ v: document.getElementById('trk-picker-input').value, open: !!document.querySelector('#osk-kb.open'), rows: [...document.querySelectorAll('#trk-picker-results-wrap .picker-var')].slice(0, 3).map(x => x.textContent.toLowerCase()) }));
  expect(r.v).toBe('row'); expect(r.open).toBe(true); r.rows.forEach(x => expect(x).toContain('row'));
});

test('feat 899 — with the setting off the phone keyboard is used', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'touch only');
  await page.evaluate(() => { state.workoutControls.searchKeyboard = false; openLogModal(); }); await page.waitForSelector('#trk-picker-input');
  await page.locator('#trk-picker-input').tap(); await page.waitForTimeout(300);
  expect(await page.evaluate(() => !!document.querySelector('#osk-kb.open'))).toBe(false);
});

test('feat 900 — every coach with a voice has deep pools, set cues keep the cue, and a line does not come back until most of the pool was heard', async ({ page }) => {
  const r = await page.evaluate(() => { const P = COACH_PERSONAS.filter(p => !p.sys), ev = ['workout.start', 'workout.end', 'record.new', 'record.progress', 'target.open', 'plan.half', 'plan.last', 'plan.done', 'rest.long', 'rest.quip', 'pace.lull'];
    const thin = [], bad = []; P.forEach(p => { ev.forEach(e => { if ((p.lines[e] || []).length < 25) thin.push(p.id + ' ' + e); }); if (p.id !== 'gruff') ['setStart', 'setEnd', 'hiitWork', 'hiitRest', 'hiitPrep', 'go'].forEach(k => { if ((p.flavor[k] || []).length < 18) thin.push(p.id + ' ' + k); });   /* gruff: plain set calls (feat 296) */
      if (p.flavor) ['setStart', 'setEnd'].forEach(k => (p.flavor[k] || []).forEach(x => { if ((x.match(/\{b\}/gi) || []).length !== 1) bad.push(p.id + ': ' + x); })); (p.lines['target.open'] || []).forEach(x => { if (!/\{set\}/.test(x)) bad.push(p.id + ': ' + x); }); });
    const pool = P[0].lines['rest.quip'], got = []; for (let i = 0; i < Math.floor(pool.length * 0.7); i++) got.push(coachPick('t900', pool, {}));
    return { thin, bad, dup: got.length - new Set(got).size }; });
  expect(r.thin).toEqual([]); expect(r.bad).toEqual([]); expect(r.dup, 'no repeats within 70% of a pool').toBe(0);
});
