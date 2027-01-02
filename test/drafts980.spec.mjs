// feat 980 — what you type, correct, delete and put back while a workout is open, left open or over, and a run, a ride or rounds on the
// bag as a step of a plan. Nothing may be lost, counted twice or filed under another day.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T09:00:00Z') });
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof sessionToLog === 'function' && VAR_INDEX.size > 0 && getPlan('seed-deca-10'), null, { timeout: 15000 });
  await page.evaluate(() => {
    document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.alwaysConfirm = false; state.sessions = []; clearPending();
    window.U = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; throw new Error('no exercise ' + id); };
    window.at = (h, m = 0, day = 10) => new Date(Date.UTC(2026, 2, day, h, m)).toISOString();
    window.sets = (id, n, ts, w = 20) => ({ varUuid: U(id), subUuid: null, sets: Array.from({ length: n }, () => ({ w, r: 10, ts })) });
    window.run = (ts, min) => ({ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: min, ts } });
    window.open980 = (plan, date, exercises = [], more) => { const s = { ...newSession(), date, planId: plan, planRev: 1, exercises, ...more }; state.sessions.push(s); return s; };
    window.type = (id, rows) => { startExerciseFromSuggestion(U(id)); pending.sets = rows; savePending(); };   // sets in the sheet, not saved
    window.log = s => s.exercises.map(x => VAR_INDEX.get(x.varUuid).variation.id + (x.cardio ? ' ' + x.cardio.elapsedMin + ' min' : ' ' + x.sets.length)).join(', ');
    window.undo = () => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Undo').click();
    window.toasts = []; const say = window.toast; window.toast = (m, ...x) => { toasts.push(String(m)); return say(m, ...x); };
  });
});

test('a run, a ride or rounds on the bag fill the step they were done for, so a plan with cardio can be finished', async ({ page }) => {
  const r = await page.evaluate(() => {
    const bout = (id, min) => { startExerciseFromSuggestion(U(id)); pending.cardio.elapsedMin = String(min); saveCardio(); }, now = s => getActivePlan().steps.map(x => stepStatus(s, x, getActivePlan()).logged).join(' ');
    const asked = () => { const q = document.querySelector('.choice-backdrop'), said = q ? q.textContent : ''; document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); return [/Plan complete/.test(said), /finishers/i.test(said)].join(' '); };
    const s = open980('seed-boxing-conditioning', at(8)), box = ['boxing-shadow', 'boxing-heavy-bag', 'boxing-speed-bag', 'boxing-jump-rope'].map(id => { bout(id, 5); return now(s) + ' ' + asked(); }), extra = (bout('boxing-heavy-bag', 5), now(s));
    state.sessions = []; const strong = open980('seed-strongman', at(8)); bout('jump-rope', 5); const rope = now(strong); asked();
    // the finish page and the replay of a ride and the stretch after it
    state.sessions = []; const stretch = getPlan('seed-zone2').steps[1].options[0], u = [...VAR_INDEX.keys()].find(q => optionOwns(stretch, q)), z = open980('seed-zone2', at(8), [{ varUuid: u, subUuid: null, sets: [{ w: '', r: 60, ts: at(8, 50) }] }, { varUuid: U('bike-steady'), subUuid: null, sets: [], cardio: { elapsedMin: 40, ts: at(8, 45) } }], { endedAt: at(8, 50) });
    const P = getPlan('seed-zone2'), body = document.createElement('div'); renderPlanExecutionView(body, P, z); const steps = [...body.querySelectorAll('.pexec-step')].map(x => [x.querySelector('.pexec-status').textContent, x.querySelector('.pexec-satisfied').textContent.replace(/\s+/g, ' ').trim()]);
    const f = buildWorkoutTimelapse(z, { chapters: ['plan'] }).frames.map(x => x.panels && x.panels.plan || x.plan).filter(Boolean).pop();
    return { box, extra, rope, order: computePlanExecutionDetail(z, P).seq.map(x => x.stepIdx), active: computePlanExecutionDetail(z, P).totals.activeSec, steps, replay: f.steps.map(x => x.logged) }; });
  expect(r.box, 'each bout fills the next step; the last one finishes the plan, and no lifts are asked for after it').toEqual(['2 0 0 0 false false', '2 3 0 0 false false', '2 3 2 0 false false', '2 3 2 3 true false']);
  expect(r.extra).toBe('2 3 2 4'); expect(r.rope, 'a warm-up with the rope is no sled push').toBe('0 0 0 0 0');
  expect(r.order).toEqual([0, 1]); expect(r.active, 'the forty minutes on the bike are active time').toBe(2400); expect(r.replay).toEqual([2, 1]); expect(r.steps[0][0]).toContain('done'); expect(r.steps[0][1]).toContain('Steady-State Bike'); expect(r.steps[0][1]).toContain('40 min'); expect(r.steps[1][1]).not.toContain('Bike');
});

test('the attachment of a logged exercise can be corrected, and it stays one exercise', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const i = [...VAR_INDEX.values()].find(x => x.variation.id === 'straight-bar-pushdown'), u = i.variation.uuid, [A, B] = subOptions(i.variation).map(x => x.uuid), ent = (sub, n, m) => ({ varUuid: u, subUuid: sub, sets: Array.from({ length: n }, (_, k) => ({ w: 20, r: 10, ts: at(8, m + k) })) });
    const show = s => s.exercises.map(x => (x.varUuid !== u ? 'other' : x.subUuid === A ? 'A' : x.subUuid === B ? 'B' : '?') + x.sets.length).join(' '), fresh = (...L) => { state.sessions = []; clearPending(); modalState.draftWas = null; return open980(null, at(8), L); }, out = {};
    let s = fresh(ent(A, 3, 10)); editExisting(s.date, u, A); pending.subUuid = B; await saveSets(); out.changed = show(s);
    s = fresh(ent(A, 3, 10), ent(B, 2, 20)); editExisting(s.date, u, A); pending.subUuid = B; await saveSets(); out.joined = show(s);
    s = fresh(ent(A, 3, 10), ent(B, 2, 20)); editExisting(s.date, u, A); pending.subUuid = B; deleteExercise(); out.deleted = show(s);
    s = fresh(ent(A, 3, 10)); editExisting(s.date, u, A); pending.subUuid = B; closeLogModal(); out.left = show(s); undo(); out.again = [modalState.isEditing, pending.subUuid === B]; await saveSets(); out.then = show(s);
    // Undo of one correction while another is open: the second is offered too, and neither lands in the other
    s = fresh(sets('bb-flat-bench', 2, at(8, 5), 60), ent(A, 3, 10)); editExisting(s.date, U('bb-flat-bench'), null); commitSetField(0, 'w', '65'); closeLogModal(); editExisting(s.date, u, A); commitSetField(0, 'w', '25'); toasts.length = 0; undo();
    out.two = [toasts.join(), pending.varUuid === U('bb-flat-bench'), pending.sets[0].w]; await saveSets(); out.saved = s.exercises.map(x => x.sets[0].w).join();
    return out; });
  expect(r).toEqual({ changed: 'B3', joined: 'B5', deleted: 'B2', left: 'A3', again: [true, true], then: 'B3', two: ['Your changes were not saved', true, 65], saved: '65,20' });
});

test('one of two runs can be deleted, and what you put back stands beside what you logged since', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980(null, at(7), [run(at(7), 20), run(at(8, 50), 50)]), out = {}; editExisting(s.date, U('outdoor-run'), null, at(8, 50)); out.opened = pending.cardio.elapsedMin; deleteExercise(); out.left = log(s); restoreFromTrash(trashList()[0].id); out.back = log(s);
    state.sessions = []; const w = open980(null, at(8), [sets('toe-yoga', 1, at(8, 5)), sets('db-shrug', 3, at(8, 10), 60), sets('gripper-crush', 2, at(8, 20))]); removeExerciseFrom(w, U('db-shrug'), null); out.gone = log(w); restoreFromTrash(trashList()[0].id); out.place = log(w);
    removeExerciseFrom(w, U('db-shrug'), null); type('db-shrug', [{ w: '70', r: '5', ts: at(8, 50) }, { w: '70', r: '5', ts: at(8, 55) }]); await saveSets(); closeLogModal(); out.anew = log(w); restoreFromTrash(trashList()[0].id); out.both = log(w); out.order = w.exercises.find(x => x.varUuid === U('db-shrug')).sets.map(x => x.w).join();
    // sets of an old log have no time: they come back too, and are not doubled when the whole workout is there already
    const old = open980(null, at(8, 0, 2), [{ varUuid: U('toe-yoga'), subUuid: null, sets: [{ w: '', r: 10 }, { w: '', r: 12 }] }], { endedAt: at(9, 0, 2) }); removeExerciseFrom(old, U('toe-yoga'), null); state.sessions.push(old); old.exercises = [sets('toe-yoga', 1, at(8, 0, 2), '')]; restoreFromTrash(trashList()[0].id); out.untimed = old.exercises[0].sets.map(x => x.r).join();
    deleteWithUndo('session', 'x', { session: old }, () => {}); restoreFromTrash(trashList()[0].id); out.once = log(old); return out; });
  expect(r).toEqual({ untimed: '10,12,10', once: 'toe-yoga 3', opened: 50, left: 'outdoor-run 20 min', back: 'outdoor-run 20 min, outdoor-run 50 min', gone: 'toe-yoga 1, gripper-crush 2', place: 'toe-yoga 1, db-shrug 3, gripper-crush 2', anew: 'toe-yoga 1, gripper-crush 2, db-shrug 2', both: 'toe-yoga 1, gripper-crush 2, db-shrug 5', order: '60,60,60,70,70' });
});

test('a question left open while the day ends saves nothing a second time', async ({ page }) => {
  await page.evaluate(() => { state.alwaysConfirm = true; open980('seed-deca-1', at(8), [sets('db-shrug', 2, at(8, 40))]); type('bb-flat-bench', Array.from({ length: 3 }, () => ({ w: '60', r: '8', ts: at(8, 55) }))); saveSets(); });
  await expect(page.locator('.choice-backdrop.open')).toHaveCount(1); await page.clock.fastForward('22:00:00'); await page.evaluate(() => maybeAutoEndActive()); await page.clock.runFor(500);
  await page.locator('.choice-backdrop.open .choice-btn.primary').click(); await page.clock.runFor(300);
  expect(await page.evaluate(() => state.sessions.map(s => [log(s), s.endedAt]))).toEqual([['db-shrug 2, bb-flat-bench 3', '2026-03-10T08:55:00.000Z']]);
});

test('a workout does not end over a correction, and a set whose reps you type again is not thrown away', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980('seed-deca-1', at(7), [sets('bb-flat-bench', 3, at(7, 10), 60)]); s.exercises[0].sets.forEach(x => { x.wTs = at(7, 9); }); type('db-shrug', [{ w: '20', r: '10', ts: at(7, 20) }]); closeLogModal();
    editExisting(s.date, U('bb-flat-bench'), null); commitSetField(0, 'r', ''); const open = [reapAbandonedSet(), pending.sets.length, maybeAutoEndActive(), s.endedAt || null]; commitSetField(0, 'r', '9'); await saveSets(); maybeAutoEndActive();
    return { open, bench: s.exercises[0].sets.map(x => x.r).join(), after: [log(s), s.endedAt, hasUnsavedSets()] }; });
  expect(r).toEqual({ open: [false, 3, false, null], bench: '9,10,10', after: ['bb-flat-bench 3, db-shrug 1', '2026-03-10T07:20:00.000Z', false] });
});

test('Undo brings back what you were logging, behind the logged exercise that is open', async ({ page }) => {
  const r = await page.evaluate(() => { const out = {}, mine = () => [pending.varUuid === U('toe-yoga'), (pending.sets || []).filter(x => x.r).length, modalState.isEditing].join(' '), old = open980(null, at(6), [sets('bb-flat-bench', 2, at(6, 10), 60)], { endedAt: at(6, 30) }), look = () => { editExisting(old.date, U('bb-flat-bench'), null); undo(); const over = pending.varUuid === U('bb-flat-bench') && modalState.isEditing; closeLogModal(); return over + ' ' + mine(); };
    open980('seed-deca-1', at(8), [sets('db-shrug', 1, at(8, 50))]); type('toe-yoga', [{ w: '', r: '10', ts: at(8, 58) }]); closeLogModal(); discardActiveWorkout(); out.discarded = look(); out.sessions = state.sessions.length;
    openLogModal(); doClearPending(); out.empty = !pending.varUuid; closeLogModal(); out.cleared = look(); out.old = log(old); return out; });
  expect(r).toEqual({ discarded: 'true true 1 false', sessions: 2, empty: true, cleared: 'true true 1 false', old: 'bb-flat-bench 2' });
});

test('a superset: its picker does not outlast the workout, and a set over your limit is kept or refused, never dropped', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980(null, at(8), []), bench = U('bb-flat-bench'), one = [{ w: '105', r: '5', ts: at(8, 50) }], two = [{ w: '20', r: '12', ts: at(8, 51) }], out = {};
    type('bb-flat-bench', one); ssStart([{ varUuid: bench, sets: pending.sets }]); out.picking = [modalState.supersetMode, modalState.supersetPick]; await saveSets(true); out.after = [modalState.supersetMode, modalState.supersetPick, log(s)];
    s.exercises = []; setExMaxW(bench, 100); const draft = () => { type('bb-flat-bench', one); ssStart([{ varUuid: bench, sets: one }, { varUuid: U('db-shrug'), sets: two }]); };
    draft(); state.maxWeightHard = true; toasts.length = 0; out.hard = [saveSuperset(), await saveSets(true), log(s), /over the cap of 100/.test(toasts[0]), ssReady()]; state.maxWeightHard = false; out.soft = [saveSuperset(), log(s)]; return out; });
  expect(r).toEqual({ picking: [true, 'a'], after: [false, null, 'bb-flat-bench 1'], hard: [false, false, '', true, true], soft: [true, 'bb-flat-bench 1, db-shrug 1'] });
});

test('a number left in the pad overnight belongs to the evening it was typed in', async ({ page }) => {
  await page.evaluate(() => { open980('seed-deca-1', at(8), [sets('db-shrug', 2, at(8, 50))]); startExerciseFromSuggestion(U('bb-flat-bench')); commitSetField(0, 'w', '60'); openNumpad(0, 'r'); numpadHandleKey('8'); });
  await page.clock.fastForward('22:00:00');
  const r = await page.evaluate(() => { maybeAutoEndActive(); const s = state.sessions[0]; return { log: log(s), reps: s.exercises[1].sets[0].r, end: s.endedAt.slice(0, 16), pad: modalState.numpad.open }; });
  expect(r).toEqual({ log: 'db-shrug 2, bb-flat-bench 1', reps: 8, end: '2026-03-10T09:00', pad: false });
});

test('the weight of a finished set typed again starts no new set', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980(null, at(8), [sets('bb-flat-bench', 1, at(8, 11), 60)]); s.exercises[0].sets[0].wTs = at(8, 10); editExisting(s.date, U('bb-flat-bench'), null); ['', '6', '65'].forEach(v => commitSetField(0, 'w', v)); await saveSets(); const x = s.exercises[0].sets[0];
    type('db-shrug', [{ w: '20', r: '10', wTs: at(8, 30), ts: at(8, 31) }, { w: '', r: '' }]); ['', '2', '22'].forEach(v => commitSetField(0, 'w', v)); const d = pending.sets[0]; commitSetField(1, 'w', '20'); commitSetField(1, 'w', ''); commitSetField(1, 'w', '25'); const next = pending.sets[1].wTs.slice(0, 13);
    type('pull-up-pronated', [{ w: '5', r: '10', ts: at(8, 31) }]); ['', '1', '10'].forEach(v => commitSetField(0, 'w', v)); const b = pending.sets[0]; return { saved: [x.w, x.r, x.wTs, x.ts], draft: [d.w, d.wTs, d.ts], next, body: [b.w, b.ts, b.wTs] }; });
  expect(r).toEqual({ saved: [65, 10, '2026-03-10T08:10:00.000Z', '2026-03-10T08:11:00.000Z'], draft: [22, '2026-03-10T08:30:00.000Z', '2026-03-10T08:31:00.000Z'], next: '2026-03-10T09', body: [10, '2026-03-10T08:31:00.000Z', '2026-03-10T08:31:00.000Z'] });
});

test('a draft of which some sets are saved already keeps the others when the app opens', async ({ page }) => {
  await page.evaluate(() => { const s = open980(null, at(8), [sets('bb-flat-bench', 2, at(8, 30), 60)]); saveState(); localStorage.setItem(PENDING_KEY, JSON.stringify({ varUuid: U('bb-flat-bench'), subUuid: null, sets: [...s.exercises[0].sets, { w: 70, r: 5, ts: at(8, 58) }] })); });
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => typeof sessionToLog === 'function' && state.sessions.length === 1, null, { timeout: 15000 });
  expect(await page.evaluate(() => [pending.sets.map(x => x.w + 'x' + x.r).join(), state.sessions[0].exercises[0].sets.length])).toEqual(['70x5', 2]);
});

test('an imported activity is never the workout you are in, and one that is open elsewhere shows no live cards here', async ({ page }) => {
  const r = await page.evaluate(() => { open980(null, at(8, 30), [run(at(8, 55), 20)], { source: 'strava-import', startedManually: false }); const run0 = !!getActiveSession(); state.sessions = []; clearPending();
    const cards = () => { currentTab = 'log'; navTo('workout'); render(); return [!!document.querySelector('#plan-strip'), !!document.querySelector('.pace-pill')].join(' '); }, s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 55), 60)]), mine = cards(); s.origin = 'another-device'; const theirs = cards();
    // nor does a watch recording end it from here
    s.stravaId = 'a1'; state.stravaActivities = [{ id: 'a1', startDate: at(8), elapsedSec: 1800, avgHr: 120 }]; reconcileStravaBuckets(); return { run0, mine, theirs, end: s.endedAt || null }; });
  expect(r.run0).toBe(false); expect(r.mine.startsWith('true')).toBe(true); expect(r).toMatchObject({ theirs: 'false false', end: null });
});

test('sets typed and not saved go to the workout they were done in, and to no other', async ({ page }) => {
  const end = () => page.evaluate(() => { maybeAutoEndActive(); const s = state.sessions[state.sessions.length - 1]; return [log(s), s.date.slice(8, 16), (s.endedAt || '').slice(8, 16), hasUnsavedSets()]; });
  await page.evaluate(() => { open980('seed-deca-1', at(8), [sets('db-shrug', 2, at(8, 5))]); type('bb-flat-bench', [{ w: '60', r: '8', ts: at(8, 10) }]); closeLogModal(); });
  expect(await end(), 'the same evening, with the sheet closed').toEqual(['db-shrug 2, bb-flat-bench 1', '10T08:00', '10T08:10', false]);
  await page.evaluate(() => { state.sessions = []; type('toe-yoga', [{ w: '', r: '10', ts: at(20, 0, 9) }]); closeLogModal(); open980(null, at(8), [run(at(8, 10), 10)]); });
  expect(await end(), 'last night’s sets are no part of this morning’s run').toEqual(['outdoor-run 10 min', '10T08:00', '10T08:10', true]);
  await page.evaluate(() => { state.sessions = []; clearPending(); open980('seed-deca-1', at(20, 0, 9), []); type('bb-flat-bench', [{ w: '60', r: '8', ts: at(20, 10, 9) }]); closeLogModal(); });
  expect(await end(), 'a workout of which nothing was saved yet').toEqual(['bb-flat-bench 1', '09T20:00', '09T20:10', false]);
  await page.evaluate(() => { state.sessions = []; clearPending(); open980('seed-deca-1', at(20, 0, 9), []); }); expect(await end(), 'and one of which nothing was typed either').toEqual(['', '09T20:00', '', false]);
  expect(await page.evaluate(() => { state.sessions = []; clearPending(); state.maxWeightHard = true; setExMaxW(U('bb-flat-bench'), 50); open980('seed-deca-1', at(20, 0, 9), []); type('bb-flat-bench', [{ w: '60', r: '8', ts: at(20, 10, 9) }]); closeLogModal(); [1, 2, 3].forEach(() => maybeAutoEndActive()); const n = document.querySelectorAll('.choice-backdrop').length; document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.maxWeightHard = false; return [n, hasUnsavedSets(), state.sessions[0].endedAt || null]; }), 'refused once, not every second, and kept in the sheet').toEqual([1, true, null]);
  await page.evaluate(() => { state.sessions = []; clearPending(); open980('seed-deca-5', at(7), [sets('gripper-crush', 1, at(7, 10))]); type('toe-yoga', [{ w: '', r: '10', ts: at(20) }]); closeLogModal(); }); await page.clock.fastForward('26:00:00');
  expect(await end(), 'thirteen hours after the last saved set of a day at home').toEqual(['gripper-crush 1, toe-yoga 1', '10T07:00', '10T20:00', false]);
});

test('a workout chosen the evening before begins with its first set, and one of the same day when you started it', async ({ page }) => {
  const r = await page.evaluate(async () => { const go = async (plan, date, save) => { state.sessions = []; clearPending(); const s = open980(plan, date, [], { hrSamples: [[0, 60], [1, 61], [2, 62]] }); await save(); closeLogModal(); return [s.date.slice(8, 16), Math.round(trainedMin({ ...s, endedAt: at(9) })), state.sessions.length, !!s.hrSamples].join(' '); };
    const set = async () => { type('bb-flat-bench', [{ w: '60', r: '8', wTs: at(8, 40), ts: at(8, 41) }]); await saveSets(); }, ride = () => { startExerciseFromSuggestion(U('bike-steady')); pending.cardio.elapsedMin = '30'; saveCardio(); };
    return { gym: await go('seed-deca-1', at(22, 0, 9), set), home: await go('seed-deca-5', at(22, 0, 9), set), ride: await go('seed-zone2', at(22, 0, 9), ride), today: await go('seed-deca-1', at(5), set) }; });
  expect(r).toEqual({ gym: '10T08:40 20 1 false', home: '10T08:40 20 1 false', ride: '10T08:30 30 1 false', today: '10T05:00 240 1 true' });
});

test('the length of the lifts, the end of the pulse curve and the words at the end of a long day', async ({ page }) => {
  const r = await page.evaluate(() => { const lifts = c => Math.round(liftMin({ ...newSession(), date: at(8), endedAt: at(8, 40), exercises: [sets('bb-flat-bench', 5, at(8, 40)), c] })), out = { after: lifts(run(at(9), 30)), within: lifts(run(at(8, 20), 20)), apart: lifts(run(at(8, 58), 10)) };
    const s = { ...newSession(), date: at(8), endedAt: at(8, 20), exercises: [], hrSamples: Array.from({ length: 41 }, (_, i) => [i * 6e4, i < 21 ? 120 : 70]) }; out.pulse = renderHrChart(s) === renderHrChart({ ...s, hrSamples: s.hrSamples.slice(0, 21) }) && renderHrChart(s) !== '';
    const w = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 10), 60)]); _hiit = { iv: null }; out.clock = shouldAutoEnd(w); _hiit = null; out.idle = shouldAutoEnd(w); return out; });
  expect(r).toEqual({ after: 30, within: 20, apart: 40, pulse: true, clock: false, idle: true });
  await page.clock.fastForward('13:00:00'); expect(await page.evaluate(() => { maybeAutoEndActive(); return toasts.find(x => /ended|over/.test(x)); }), 'the same evening').toMatch(/^⏹ Workout auto-ended: \d+ min since your last set$/);
});

test('a plan you changed: the workout is judged by it, its ticks follow at once, and a step in a part without a heading goes back with Undo', async ({ page }) => {
  await page.evaluate(() => { const P = getPlan('seed-deca-1'); P.steps[4].sets = 9; P.draftAt = at(8); planUseForWorkout('seed-deca-1'); }); await page.waitForSelector('.choice-backdrop [data-pud="ok"]'); await page.evaluate(() => document.querySelector('.choice-backdrop [data-pud="ok"]').click()); await page.waitForFunction(() => (getActiveSession() || {}).planId === 'seed-deca-1');
  const r = await page.evaluate(() => { const s = getActiveSession(), out = { sets: planAtRevision(getPlan('seed-deca-1'), s.planRev).steps[4].sets }, v = id => ({ type: 'variation', uuid: U(id) }), names = P => P.steps.map(x => (x.head || '-') + (x.bookend ? '*' : '')).join(' ');
    const own = { id: 'own980', name: 'Mine', rev: 1, steps: [{ id: 'a', sets: 2, load: 'light', desc: '', head: 'Before', bookend: 'warmup', options: [v('toe-yoga')] }, { id: 'b', sets: 3, load: 'heavy', desc: '', options: [v('bb-flat-bench')] }, { id: 'c', sets: 3, load: 'heavy', desc: '', options: [v('db-shrug')] }] }; state.plans.push(own); state.sessions = [];
    const w = open980('own980', at(8), [sets('bb-flat-bench', 3, at(8, 30), 60)], { bookends: { warmup: true, cooldown: false } }), logged = () => getActivePlan().steps.map(x => stepStatus(w, x, getActivePlan()).logged).join(' '); openPlansOverlay(); _plansEditId = 'own980'; renderPlansOverlay(); const before = logged();
    own.steps[1].options = [v('bb-back-squat')]; renderPlansOverlay(); out.ticks = [before, logged()]; const P = () => getPlan('own980'); toasts.length = 0; document.querySelector('[data-step-down="0"]').click(); out.moved = [names(P()), toasts.join()]; undo(); out.back = names(P());
    // with the app's own stretches added, the first stretch counts for the plan's step and not for the added one
    state.sessions = []; const z = open980('seed-zone2', at(8), [], { bookends: { warmup: true, cooldown: true } }), Z = getActivePlan(), i = Z.steps.findIndex(x => !x.bookend && optionLabel(x.options[0]).includes('tretch')); z.exercises = [{ varUuid: [...VAR_INDEX.keys()].find(q => optionOwns(Z.steps[i].options[0], q)), subUuid: null, sets: [{ w: '', r: 40, ts: at(8, 50) }] }]; out.stretch = stepStatus(z, Z.steps[i], Z).logged;
    // on a day at home the warm-up of a part is behind you once that part has begun, not another
    state.sessions = []; const h = open980('seed-deca-5', at(8), [], { bookends: { warmup: true, cooldown: true } }), H = getActivePlan(), of = head => H.steps.findIndex(x => !x.bookend && x.head === head), over = head => { const q = H.steps[of(head)]; h.exercises = [{ varUuid: q.options[0].uuid, subUuid: null, sets: [{ w: 20, r: 10, ts: at(8, 50) }] }]; return warmupOver(h, H, 0, lastMainDone(h, H)); }; out.warm = [over('Neck, hips and trunk'), over('Hands and feet')];
    return out; });
  expect(r).toEqual({ sets: 9, ticks: ['0 3 0', '0 0 0'], moved: ['- - -', 'Moved'], back: 'Before* - -', stretch: 1, warm: [false, true] });
});

test('a workout that another device has open cannot be corrected, deleted or annotated here, and nothing done to its copy wins', async ({ page }) => {
  const r = await page.evaluate(() => { const s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 2, at(8, 50), 60)], { origin: 'another-device', updatedAt: at(8, 50) }), u = U('bb-flat-bench'), out = {}, told = f => { toasts.length = 0; f(); return [/open on another device/.test(toasts.join()), modalState.isEditing, log(s), document.getElementById('trk-notes-modal').classList.contains('open')].join(' '); };
    saveState(); out.edit = told(() => editExisting(s.date, u, null)); out.del = told(() => removeExerciseFrom(s, u, null)); out.notes = told(() => openNotesModal(s.date)); out.outlier = told(() => deleteOutlierSet({ session: s, ex: s.exercises[0], set: s.exercises[0].sets[0] })); currentTab = 'log'; navTo('workout'); render(); out.hint = !!document.querySelector('.session-edit-hint');
    s.exercises[0].sets[0].w = 99; saveState(); touchSession(s); saveState(); out.time = s.updatedAt;
    // that phone may be lost: twelve hours after its last set you can
    s.date = at(20, 0, 9); s.exercises[0].sets.forEach(x => { x.ts = at(20, 30, 9); }); editExisting(s.date, u, null); out.later = modalState.isEditing; closeLogModal();
    // your own open workout is corrected as ever
    state.sessions = []; const mine = open980(null, at(8), [sets('bb-flat-bench', 2, at(8, 50), 60)]); editExisting(mine.date, u, null); out.mine = modalState.isEditing; closeLogModal(); return out; });
  expect(r).toEqual({ edit: 'true false bb-flat-bench 2 false', del: 'true false bb-flat-bench 2 false', notes: 'true false bb-flat-bench 2 false', outlier: 'true false bb-flat-bench 2 false', hint: false, time: '2026-03-10T08:50:00.000Z', later: true, mine: true });
});

test('sets saved late go to the workout of their own day and device', async ({ page }) => {
  const r = await page.evaluate(async () => { const out = {}, all = () => state.sessions.map(s => s.date.slice(8, 16) + ' ' + log(s)).join(' | '), save = async ts => { type('bb-flat-bench', [{ w: '60', r: '8', ts }]); await saveSets(); closeLogModal(); };
    // another device did today’s workout, and may still add to it: yours is one of its own
    const theirs = open980(null, at(7), [sets('db-shrug', 2, at(7, 5))], { origin: 'another-device', endedAt: at(7, 30) }); await save(at(8, 55)); out.device = [log(theirs), state.sessions.length];
    // typed last evening in a sheet left open, saved today: beside last evening’s sets, whose end moves along
    state.sessions = []; clearPending(); const eve = open980(null, at(19, 0, 9), [sets('db-shrug', 2, at(19, 10, 9))], { endedAt: at(19, 10, 9), endReason: 'auto-inactivity' }); await save(at(19, 30, 9)); out.evening = all() + ' ' + eve.endedAt.slice(8, 16);
    open980(null, at(8), [sets('toe-yoga', 1, at(8, 50))]); await save(at(19, 40, 9)); out.after = all();
    // no workout was logged that evening: they get one of that day, and you stay in today’s
    state.sessions = []; clearPending(); const now = open980(null, at(8), [sets('toe-yoga', 1, at(8, 50))]); await save(at(19, 40, 9)); out.none = all(); out.active = getActiveSession() === now;
    state.sessions = []; clearPending(); await save(at(8, 55)); out.today = all(); return out; });
  expect(r).toEqual({ device: ['db-shrug 2', 2], evening: '09T19:00 db-shrug 2, bb-flat-bench 1 09T19:30', after: '09T19:00 db-shrug 2, bb-flat-bench 2 | 10T08:00 toe-yoga 1', none: '09T19:40 bb-flat-bench 1 | 10T08:00 toe-yoga 1', active: true, today: '10T09:00 bb-flat-bench 1' });
});

test('a plan chosen the evening before goes on after its first sets, and the pulse measured during them stays', async ({ page }) => {
  const r = await page.evaluate(() => { const go = plan => { state.sessions = []; clearPending(); const s = open980(plan, at(20, 55, 9), [], { hrSamples: [[0, 60], [Date.parse(at(8, 41)) - Date.parse(at(20, 55, 9)), 118]] }); type('toe-yoga', [{ w: '', r: '10', wTs: at(8, 40), ts: at(8, 50) }]); closeLogModal(); maybeAutoEndActive(); return [log(s), s.date.slice(8, 16), s.endedAt || 'open', JSON.stringify(s.hrSamples), (getActivePlan() || {}).id].join(' '); }; return [go('seed-deca-5'), go('seed-deca-1')]; });
  expect(r).toEqual(['seed-deca-5', 'seed-deca-1'].map(id => 'toe-yoga 1 10T08:40 open [[60000,118]] ' + id));
});

test('the number pad stays open over a set the app refused, and a set whose reps are still in it is not thrown away', async ({ page }) => {
  await page.evaluate(() => { state.maxWeightHard = true; setExMaxW(U('bb-flat-bench'), 50); open980('seed-deca-1', at(20, 0, 9), []); type('bb-flat-bench', [{ w: '60', r: '8', ts: at(20, 10, 9) }]); closeLogModal(); maybeAutoEndActive(); document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); });
  expect(await page.evaluate(() => { openLogModal(); openNumpad(0, 'w'); numpadHandleKey('back'); [1, 2, 3].forEach(() => maybeAutoEndActive()); const open = modalState.numpad.open; numpadHandleKey('back'); numpadHandleKey('4'); numpadHandleKey('5'); closeNumpad(true); state.maxWeightHard = false; return [open, pending.sets[0].w]; })).toEqual([true, 45]);
  await page.evaluate(() => { closeLogModal(); state.sessions = []; clearPending(); open980('seed-deca-1', at(8, 50)); startExerciseFromSuggestion(U('bb-flat-bench')); commitSetField(0, 'w', '60'); openNumpad(0, 'r'); numpadHandleKey('8'); }); await page.clock.fastForward('20:00');
  expect(await page.evaluate(() => { reapAbandonedSet(); closeNumpad(true); return pending.sets.map(x => x.w + 'x' + x.r).join(); })).toBe('60x8');
});

test('Undo brings back your change and keeps what you did since: a correction, a cleared sheet, a fix of the weights', async ({ page }) => {
  const r = await page.evaluate(async () => { const lat = U('db-lateral'), out = {}, w = s => s.exercises[0].sets.map(x => x.w).join(), fresh = () => { state.sessions = []; clearPending(); return open980(null, at(8), [sets('db-lateral', 1, at(8, 10), 60)]); };
    let s = fresh(); editExisting(s.date, lat, null); commitSetField(0, 'w', '65'); closeLogModal(); type('db-lateral', [{ w: '62', r: '8', ts: at(8, 20) }]); await saveSets(); closeLogModal(); undo(); out.offered = pending.sets.map(x => x.w).join(); await saveSets(); out.corrected = w(s);
    clearPending(); type('db-lateral', [100, 101, 102].map(x => ({ w: x, r: 5, ts: at(8, 30) }))); doClearPending(); startExerciseFromSuggestion(lat); openNumpad(0, 'w'); undo(); closeNumpad(true); out.cleared = pending.sets.map(x => x.w).join(); clearPending(); closeLogModal();
    s = fresh(); const was = _deepClone(state.sessions); s.exercises[0].sets[0].w = 30; type('db-lateral', [{ w: '61', r: '8', ts: at(8, 20) }]); await saveSets(); type('db-shrug', [{ w: '20', r: '8', ts: at(8, 25) }]); await saveSets(); closeLogModal(); putSessionsBack(was); out.fixed = w(state.sessions[0]) + ' ' + log(state.sessions[0]); return out; });
  expect(r).toEqual({ offered: '65,62', corrected: '65,62', cleared: '100,101,102', fixed: '60,61 db-lateral 2, db-shrug 1' });
});

test('Fix weights, opened from a logged exercise: Update keeps the fixed weights, and after Undo the old ones', async ({ page }) => {
  const r = await page.evaluate(async () => { const bench = U('bb-flat-bench'), s = open980(null, at(8), [sets('bb-flat-bench', 2, at(8, 10), 60)]), show = () => pending.sets.map(x => x.w).join() + ' ' + s.exercises[0].sets.map(x => x.w).join() + ' ' + modalState.isEditing, out = {}; editExisting(s.date, bench, null); showFixWeightsPopup();
    document.querySelector('[data-fixw-mode="mult"]').click(); document.querySelector('[data-fixw="apply"]').click(); out.fixed = show(); undo(); const now = state.sessions[0]; out.undone = pending.sets.map(x => x.w).join() + ' ' + now.exercises[0].sets.map(x => x.w).join() + ' ' + modalState.isEditing; await saveSets(); out.saved = now.exercises[0].sets.map(x => x.w).join(); return out; });
  expect(r).toEqual({ fixed: '30,30 30,30 true', undone: '60,60 60,60 true', saved: '60,60' });
});

test('beginning or leaving a superset loses no typed set without a question', async ({ page }) => {
  const typed = () => page.evaluate(() => [pending.varUuid === U('bb-flat-bench'), pending.sets.map(x => x.w).join(), !!pending.superset, modalState.showPicker].join(' ')), press = async s => { await page.clock.runFor(500); await page.evaluate(q => document.querySelector(q).click(), s); await page.clock.runFor(300); };
  const picker = async () => { await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); modalState.showPicker = true; renderModal(); document.getElementById('trk-ss2-start').click(); }); };
  await page.evaluate(() => { open980(null, at(8)); type('bb-flat-bench', [100, 101, 102].map(w => ({ w, r: 5, ts: at(8, 50) }))); });
  await picker(); await press('[data-ss-new="cur"]'); await press('#trk-ss2-cancel'); expect(await typed(), 'cancel goes back to the exercise with its sets').toBe('true 100,101,102 false false');
  await picker(); await press('[data-ss-new="blank"]'); await expect(page.locator('.choice-backdrop.open .choice-msg')).toContainText('3 sets for'); await press('.choice-backdrop.open .choice-btn:not(.primary):not(.danger)'); expect(await page.evaluate(() => [pending.sets.length, !!pending.superset].join(' '))).toBe('3 false');
  // on a superset, another exercise asks about the sets of every member, and then it opens
  await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); ssStart([{ varUuid: U('bb-flat-bench'), sets: [{ w: 100, r: 5, ts: at(8, 50) }] }, { varUuid: U('db-shrug'), sets: [] }]); ssSwitch(1); pending.sets = [{ w: 20, r: 10, ts: at(8, 55) }]; savePending(); closeLogModal(); startExerciseFromSuggestion(U('toe-yoga')); });
  await expect(page.locator('.choice-backdrop.open .choice-msg')).toContainText(/2 sets for .* ⇄ /); await press('.choice-backdrop.open .choice-btn.danger, .choice-backdrop.open .choice-btn.primary');
  expect(await page.evaluate(() => [pending.varUuid === U('toe-yoga'), !!pending.superset, modalState.supersetMode, modalState.open].join(' '))).toBe('true false false true');
});

test('a watch recording that ends a workout gives it the same end as every other, and never beats sets logged elsewhere', async ({ page }) => {
  const r = await page.evaluate(() => { const hub = [], out = {}; appFont.logSession = x => hub.push(x.kind); const s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 20), 60)], { updatedAt: at(8, 20) }), e = open980(null, at(5), [sets('db-shrug', 2, at(5, 10))], { endedAt: at(5, 30), updatedAt: at(5, 30) });
    state.stravaActivities = [{ id: 'a1', startDate: at(8), elapsedSec: 1500, avgHr: 120 }, { id: 'a2', startDate: at(5), elapsedSec: 1800, avgHr: 110 }]; linkStrava(s.date, 'a1'); out.end = [s.endedAt, s.endReason, !!s.finalScore, !!s.planExec, s.hr.avg, hub.join()]; linkStrava(e.date, 'a2'); out.time = [e.updatedAt]; coworkImportReview({ reviews: [{ id: sessionKey(e), note: 'A good workout.' }] }); out.time.push(e.updatedAt, !!e.coworkReview); return out; });
  expect(r).toEqual({ end: ['2026-03-10T08:25:00.000Z', 'strava', true, true, 120, 'lift'], time: ['2026-03-10T05:30:00.001Z', '2026-03-10T05:30:00.002Z', true] });
});

test('the app open twice in one browser: the window that is behind takes over what the other one saved', async ({ page }) => {
  const other = h => page.evaluate(h => { const s = open980(null, at(8), [sets('bb-flat-bench', 1, at(8, 10), 100)]); saveState(); const L = JSON.parse(localStorage.getItem(STORAGE_KEY)); L.savedAt = at(h, 59); L.sessions[0].exercises[0].sets.push(...[102, 103, 104].map(w => ({ w, r: 5, ts: at(8, 40) }))); localStorage.setItem(STORAGE_KEY, JSON.stringify(L)); window.behind = true; return s.exercises[0].sets.length; }, h);
  const fresh = async () => { await page.waitForFunction(() => !window.behind && typeof sessionToLog === 'function' && state.sessions.length === 1, null, { timeout: 15000 }); return page.evaluate(() => [state.sessions[0].exercises[0].sets.map(x => x.w).join(), otherWindowSaved()]); };
  expect(await other(9)).toBe(1); await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); }).catch(() => {}); expect(await fresh(), 'on return to it').toEqual(['100,102,103,104', false]);
  await page.evaluate(() => { state.sessions = []; window.at = (h, m = 0, day = 10) => new Date(Date.UTC(2026, 2, day, h, m)).toISOString(); window.U = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; }; window.sets = (id, n, ts, w) => ({ varUuid: U(id), subUuid: null, sets: Array.from({ length: n }, () => ({ w, r: 10, ts })) }); window.open980 = (plan, date, exercises) => { const s = { ...newSession(), date, exercises }; state.sessions.push(s); return s; }; });
  await other(23); await page.evaluate(() => { Date.now = (n => () => n)(Date.parse(at(8, 0, 11))); maybeAutoEndActive(); }).catch(() => {}); expect((await fresh())[0], 'or when it would end its old copy').toBe('100,102,103,104');
});

test('an imported run you correct gets no load from your last walk with a pack, and the grade follows an odd set you delete', async ({ page }) => {
  const r = await page.evaluate(async () => { open980(null, at(6), [{ varUuid: U('outdoor-walk'), subUuid: null, sets: [], cardio: { elapsedMin: 40, load: 30, loadUnit: 'lb', loadType: 'pack', ts: at(6, 40) } }], { endedAt: at(6, 40) }); const s = open980(null, at(7), [run(at(7, 30), 30)], { source: 'strava-import', endedAt: at(7, 30) }), out = { last: lastCardioLoad().load };
    editExisting(s.date, U('outdoor-run'), null); out.form = pending.cardio.load; pending.cardio.effort = '6'; saveCardio(); out.saved = [+s.exercises[0].cardio.load || 0, isRuckEntry(s.exercises[0])];
    open980(null, at(8, 0, 5), [sets('bb-flat-bench', 3, at(8, 10, 5), 100)], { endedAt: at(8, 30, 5) }); const g = open980(null, at(8), [sets('bb-flat-bench', 3, at(8, 10), 100)], { endedAt: at(8, 30) }), odd = g.exercises[0].sets[1]; odd.w = 400; g.finalScore = { ...computeWorkoutScore(g), v: 2 }; const was = g.finalScore.points; deleteOutlierSet({ session: g, ex: g.exercises[0], set: odd }); out.grade = [g.finalScore.points !== was, g.finalScore.points === computeWorkoutScore(g).points]; return out; });
  expect(r).toEqual({ last: 30, form: '', saved: [0, false], grade: [true, true] });
});

test('a set typed over one left unsaved days ago is done today, and so is a sheet with sets of two days', async ({ page }) => {
  const r = await page.evaluate(async () => { const all = () => state.sessions.map(s => s.date.slice(8, 10) + ' ' + log(s)).join(' | '), out = {}, save = async () => { await saveSets(); closeLogModal(); }, old = { w: 60, r: 8, wTs: at(17, 59, 7), ts: at(18, 0, 7) };
    type('bb-flat-bench', [{ ...old }]); commitSetField(0, 'w', '65'); commitSetField(0, 'r', '5'); await save(); out.both = all();
    state.sessions = []; clearPending(); type('bb-flat-bench', [{ ...old }]); commitSetField(0, 'w', '65'); await save(); out.weight = all();
    state.sessions = []; clearPending(); open980(null, at(18, 0, 9), [sets('db-shrug', 1, at(18, 5, 9))], { endedAt: at(18, 5, 9) }); type('bb-flat-bench', [{ w: 60, r: 8, wTs: at(18, 9, 9), ts: at(18, 10, 9) }, { w: 62, r: 8, wTs: at(8, 58), ts: at(8, 59) }]); await save(); out.mixed = all(); return out; });
  expect(r).toEqual({ both: '10 bb-flat-bench 1', weight: '10 bb-flat-bench 1', mixed: '09 db-shrug 1 | 10 bb-flat-bench 2' });
});

test('two windows: the one that is behind brings its typed sets along, writes nothing more, and checks when you click into it', async ({ page }) => {
  await page.evaluate(() => { open980(null, at(8), [sets('db-shrug', 1, at(8, 50))]); saveState(); type('bb-flat-bench', [{ w: '60', r: '8', ts: at(8, 55) }]); const L = JSON.parse(localStorage.getItem(STORAGE_KEY)); L.savedAt = at(9, 59); L.sessions[0].exercises[0].sets.push({ w: 99, r: 5, ts: at(8, 57) }); localStorage.setItem(STORAGE_KEY, JSON.stringify(L)); localStorage.removeItem(PENDING_KEY); window.behind = true; window.dispatchEvent(new Event('focus')); state.sessions = []; saveState(); });
  await page.waitForFunction(() => !window.behind && typeof sessionToLog === 'function' && state.sessions.length === 1, null, { timeout: 15000 });
  expect(await page.evaluate(() => [state.sessions[0].exercises[0].sets.map(x => x.w).join(), pending.sets.map(x => x.w + 'x' + x.r).join(), !!document.body.inert])).toEqual(['20,99', '60x8', false]);
});

test('Undo of an AI review takes the review back and keeps the sets logged and corrected since', async ({ page }) => {
  const r = await page.evaluate(() => { const s = open980(null, at(8), [sets('bb-flat-bench', 1, at(8, 10), 600)], { endedAt: at(8, 30) }); saveState(); const was = _deepClone(state); coworkImportReview({ reviews: [{ id: sessionKey(s), note: 'A typo in set 1.' }] }); const had = !!s.coworkReview, id = coworkKeepUndo('workout-review', 'review', coworkDiffRows(was, _deepClone(state)), 'test');
    s.exercises[0].sets[0].w = 60; s.exercises[0].sets.push({ w: 62, r: 8, ts: at(8, 40) }); saveState(); coworkUndo(id); const now = state.sessions[0]; return [had, !!now.coworkReview, now.exercises[0].sets.map(x => x.w).join()]; });
  expect(r).toEqual([true, false, '60,62']);
});

test('the sheet: push-ups in a superset are asked about, typed corrections survive Fix weights, old sets without a weight open, and an import keeps its name', async ({ page }) => {
  const r = await page.evaluate(async () => { const out = {}, bench = U('bb-flat-bench'), rows = s => s.exercises[0].sets.map(x => x.w + 'x' + x.r).join();
    ssStart([{ varUuid: U('standard-push-up'), sets: [{ w: '', r: 12, ts: at(8, 1) }, { w: '', r: 13, ts: at(8, 2) }] }, { varUuid: bench, sets: [] }]); ssSwitch(1); pending.sets = [{ w: 100, r: 5, ts: at(8, 3) }]; out.asked = enteredPendingSets(true); closeLogModal(); clearPending();
    let s = open980(null, at(8), [sets('bb-flat-bench', 2, at(8, 10), 60)]); editExisting(s.date, bench, null); commitSetField(0, 'r', '8'); s.exercises[0].sets.forEach(x => { x.w = 30; }); editAgain(); await saveSets(); out.typed = rows(s); closeLogModal();
    state.sessions = []; s = open980(null, at(6), [sets('big-toe-press', 2, at(6, 10), '')], { endedAt: at(6, 30) }); editExisting(s.date, U('big-toe-press'), null); out.open = [...document.querySelectorAll('#trk-sets-container [data-field="r"]')].some(x => x.disabled); closeLogModal();
    state.sessions = []; s = open980(null, at(7), [{ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: 28, sec: 1658, distance: 5, name: 'Lunch Run', ts: at(7, 28) } }], { source: 'strava-import', endedAt: at(7, 28) }); const fix = f => { editExisting(s.date, U('outdoor-run'), null); f(); saveCardio(); closeLogModal(); const c = s.exercises[0].cardio; return [c.name, c.sec || 0].join(' '); };
    out.run = [fix(() => { pending.cardio.effort = '4'; }), fix(() => { pending.cardio.elapsedMin = '30'; })]; return out; });
  expect(r).toEqual({ asked: 3, typed: '30x8,30x10', open: false, run: ['Lunch Run 1658', 'Lunch Run 0'] });
});

test('the number pad closes with a forgotten set, and reps being typed again are no forgotten set', async ({ page }) => {
  await page.evaluate(() => { open980(null, at(8, 50)); startExerciseFromSuggestion(U('bb-flat-bench')); commitSetField(0, 'w', '60'); openNumpad(0, 'r'); pending.sets.unshift({ w: 50, r: 5, wTs: at(8, 51), ts: at(8, 52) }); modalState.numpad.i = 1; }); await page.clock.fastForward('20:00');
  expect(await page.evaluate(() => { reapAbandonedSet(); return [pending.sets.length, !!modalState.numpad.open]; })).toEqual([1, false]);
  expect(await page.evaluate(() => { commitSetField(0, 'r', ''); reapAbandonedSet(); commitSetField(0, 'r', '6'); return pending.sets.map(x => x.w + 'x' + x.r).join(); })).toBe('50x6');
});

test('the coach never offers an exercise whose sets would not count, and the first stretch names the next one', async ({ page }) => {
  const r = await page.evaluate(() => { const out = {}; for (const id of ['seed-burpee-ladder', 'seed-strongman']) { state.sessions = []; clearPending(); const s = open980(id, at(8)); let k = 0;
      for (; k < 9 && !planExecutionSummary(s, getActivePlan()).complete; k++) { const i = currentPlanStepIndex(s, getActivePlan()), st = getActivePlan().steps[i]; openLogModal(); modalState.showPicker = true; modalState.planStepFilter = i; renderModal(); const u = (document.querySelector('#trk-picker-results-wrap .picker-coach .picker-var') || document.querySelector('#trk-picker-results-wrap .picker-var')).dataset.varuuid; closeLogModal(); const e = s.exercises.find(x => x.varUuid === u), L = Array.from({ length: st.sets }, () => ({ w: 20, r: 10, ts: at(8, 10 + k) })); if (e) e.sets.push(...L); else s.exercises.push({ varUuid: u, subUuid: null, sets: L }); }
      out[id] = [planExecutionSummary(s, getActivePlan()).complete, k === getPlan(id).steps.length]; }
    state.sessions = []; clearPending(); const s = open980('seed-deca-2', at(8), [], { bookends: { warmup: false, cooldown: true } }), P = getActivePlan(), stretch = P.steps.filter(x => x.bookend === 'cooldown'); P.steps.filter(x => !x.bookend).forEach((x, i, L) => s.exercises.push({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: x.sets - (i === L.length - 1 ? 1 : 0) }, () => ({ w: 20, r: 10, ts: at(8, 50) })) }));
    const u = [...VAR_INDEX.keys()].find(q => optionMatchesVar(stretch[0].options[0], q)); startExerciseFromSuggestion(u); pending.sets = Array.from({ length: stretch[0].sets }, () => ({ w: '', r: 30, ts: at(8, 58) })); const Q = getActivePlan(); out.next = Q.steps[currentPlanStepIndex(s, Q)].bookend; return out; });
  expect(r).toEqual({ 'seed-burpee-ladder': [true, true], 'seed-strongman': [true, true], next: 'cooldown' });
});
