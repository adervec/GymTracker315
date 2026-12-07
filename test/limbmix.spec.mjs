// feat 887 — one sheet can mix two-limb and one-limb sets. The Version chips (feat 584) switch the version for the sets
// still to come: sets already done keep the version they were done with, the set list labels where each version's run
// starts, and Save files each set under its own version (one entry per version), in a plain sheet and in a superset.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof switchLimbVersion === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

const ids = page => page.evaluate(() => {
  const byId = new Map(); FAMILIES.forEach(f => (f.variations || []).forEach(v => byId.set(f.id + '/' + v.id, v.uuid)));
  return { par: byId.get('flat-bench-press/db-flat-bench'), kid: byId.get('flat-bench-press/db-bench-1arm') };
});

test('feat 887 — a version switch mid-sheet keeps done sets on their version; the next set follows the switch', async ({ page }) => {
  const { par, kid } = await ids(page);
  const r = await page.evaluate(async ({ par, kid }) => {
    const wait = ms => new Promise(res => setTimeout(res, ms)), now = new Date().toISOString();
    state.alwaysConfirm = false; state.sessions = [{ id: 'today', date: now, exercises: [] }];
    pending = { varUuid: par, subUuid: null, sets: [{ w: 30, r: 10, ts: now }, { w: 30, r: 9, ts: now }, { w: 30, r: '' }], cardio: null, defaultWeight: null, superset: null };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; renderModal(); await wait(300);
    document.querySelector(`#trk-limb-select [data-limb-pick="${kid}"]`).click(); await wait(300);
    const out = { onKid: pending.varUuid === kid, stamps: pending.sets.map(s => s.varUuid === par ? 'both' : s.varUuid ? 'other' : '-'), openW: pending.sets[2].w };
    Object.assign(pending.sets[2], { w: 32, r: 8, ts: now }); renderModal(); await wait(200);
    out.marks = [...document.querySelectorAll('#trk-sets-container .set-sub-mark')].map(e => e.textContent.trim());
    out.chips = [...document.querySelectorAll('#trk-limb-select [data-limb-pick]')].map(b => b.querySelector('.sub-chip-lbl').textContent + (b.classList.contains('active') ? '*' : ''));
    // switching back never re-labels a set that already has its version
    document.querySelector(`#trk-limb-select [data-limb-pick="${par}"]`).click(); await wait(300);
    out.back = pending.sets.map(s => s.varUuid === par ? 'both' : s.varUuid === kid ? 'one' : '-');
    return out;
  }, { par, kid });
  expect(r.onKid).toBe(true);
  expect(r.stamps).toEqual(['both', 'both', '-']);   // the half-entered row is the next set: it moved with the switch
  expect(r.openW).toBe(30);
  expect(r.marks).toEqual(['Both arms', '↪ Single arm']);
  expect(r.chips).toEqual(['Both arms', 'Single arm*']);
  expect(r.back).toEqual(['both', 'both', 'one', '-']);
});

test('feat 887 — saving files each set under its own version, with no extra fields in the saved sets', async ({ page }) => {
  const { par, kid } = await ids(page);
  const r = await page.evaluate(async ({ par, kid }) => {
    const wait = ms => new Promise(res => setTimeout(res, ms)), now = new Date().toISOString();
    state.alwaysConfirm = false; state.sessions = [{ id: 'today', date: now, exercises: [] }];
    pending = { varUuid: par, subUuid: null, sets: [{ w: 30, r: 10, ts: now }, { w: 30, r: 9, ts: now }], cardio: null, defaultWeight: null, superset: null };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; renderModal(); await wait(300);
    switchLimbVersion(kid); await wait(200);
    const open = pending.sets.findIndex(s => !(parseFloat(s.r) > 0)); Object.assign(pending.sets[open], { w: 32, r: 8, ts: now });
    await saveSets(); await wait(200);
    return state.sessions[0].exercises.map(e => ({ v: e.varUuid === par ? 'both' : e.varUuid === kid ? 'one' : '?', reps: e.sets.map(x => +x.r), extra: e.sets.some(x => 'varUuid' in x || 'subUuid' in x) }));
  }, { par, kid });
  expect(r).toEqual([{ v: 'both', reps: [10, 9], extra: false }, { v: 'one', reps: [8], extra: false }]);
});

test('feat 887 — with nothing done yet it is the plain switch; another exercise drops the version stamps', async ({ page }) => {
  const { par, kid } = await ids(page);
  const r = await page.evaluate(async ({ par, kid }) => {
    const wait = ms => new Promise(res => setTimeout(res, ms)), now = new Date().toISOString();
    pending = { varUuid: par, subUuid: null, sets: [{ w: '', r: '' }], cardio: null, defaultWeight: null, superset: null };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; renderModal(); await wait(200);
    switchLimbVersion(kid); await wait(300);
    const plain = { onKid: pending.varUuid === kid, sets: pending.sets.length };
    pending.sets = [{ w: 30, r: 10, ts: now }]; switchLimbVersion(par); await wait(200);
    const stamped = pending.sets[0].varUuid === kid;
    let other = null; for (const [u] of VAR_INDEX) if (u !== par && u !== kid && exMode(u).mode === 'standard' && !isCardioVar(u) && !limbGroup(u)) { other = u; break; }
    _applyPickedVar(other, VAR_INDEX.get(other));
    return { plain, stamped, dropped: pending.sets[0].varUuid === undefined };
  }, { par, kid });
  expect(r.plain).toEqual({ onKid: true, sets: 1 });
  expect(r.stamped).toBe(true);
  expect(r.dropped).toBe(true);
});

test('feat 887 — in a superset the member changes version and its sets save under their own versions', async ({ page }) => {
  const { par, kid } = await ids(page);
  const r = await page.evaluate(async ({ par, kid }) => {
    const wait = ms => new Promise(res => setTimeout(res, ms)), now = new Date().toISOString();
    let other = null; for (const [u] of VAR_INDEX) if (u !== par && u !== kid && exMode(u).mode === 'standard' && !isCardioVar(u) && !limbGroup(u)) { other = u; break; }
    state.sessions = [{ id: 'today', date: now, exercises: [] }];
    pending = { varUuid: par, subUuid: null, sets: [{ w: 30, r: 10, ts: now }, { w: '', r: '' }], cardio: null, defaultWeight: null,
      superset: { active: 0, list: [{ varUuid: par, subUuid: null, sets: [] }, { varUuid: other, subUuid: null, sets: [{ w: 50, r: 6, ts: now }] }] } };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; modalState.supersetMode = true; modalState.supersetPick = 'done'; renderModal(); await wait(300);
    switchLimbVersion(kid); await wait(200);
    const member = ssList(pending.superset)[0].varUuid === kid;
    const open = pending.sets.findIndex(s => !(parseFloat(s.r) > 0)); Object.assign(pending.sets[open], { w: 34, r: 7, ts: now });
    saveSuperset(); await wait(200);
    const ex = state.sessions[0].exercises;
    return { member, entries: ex.map(e => (e.varUuid === par ? 'both' : e.varUuid === kid ? 'one' : 'other') + ':' + e.sets.map(x => +x.r).join(',')), oneSuperset: new Set(ex.map(e => e.supersetId)).size === 1 };
  }, { par, kid });
  expect(r.member).toBe(true);
  expect(r.entries.sort()).toEqual(['both:10', 'one:7', 'other:6']);
  expect(r.oneSuperset).toBe(true);
});

test('feat 887 — the new one-limb pairs resolve inside their families and label legs and arms', async ({ page }) => {
  const r = await page.evaluate(() => {
    const byId = new Map(); FAMILIES.forEach(f => (f.variations || []).forEach(v => byId.set(f.id + '/' + v.id, v.uuid)));
    const kids = ['leg-press/single-leg-press', 'leg-extension/single-leg-ext', 'leg-curl/single-leg-curl', 'deadlift/single-leg-rdl', 'deadlift/single-arm-dl', 'kettlebell-specific/kb-one-arm-swing', 'calf-raise/single-leg-calf', 'squat/single-leg-wall-sit'];
    return { linked: kids.filter(c => limbParent(byId.get(c))).length, labels: [limbLabel(byId.get('leg-press/single-leg-press')), limbLabel(byId.get('leg-press/standard-leg-press')), limbLabel(byId.get('deadlift/single-arm-dl')), limbLabel(byId.get('deadlift/db-deadlift'))] };
  });
  expect(r.linked).toBe(8);
  expect(r.labels).toEqual(['Single leg', 'Both legs', 'Single arm', 'Both arms']);
});
