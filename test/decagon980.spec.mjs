// feat 980 — the Golden Decagon: ten plans written as one ten-day cycle, eight at the gym and two at home. Their steps stand in
// headed parts, bring their own warm-up and stretches and, where a clock runs, their own time. A day at home stays open all day.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html', IDS = Array.from({ length: 10 }, (_, i) => 'seed-deca-' + (i + 1));

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-10T09:00:00Z') });
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof planPartsHtml === 'function' && typeof partNow === 'function' && VAR_INDEX.size > 0 && getPlan('seed-deca-10'), null, { timeout: 15000 });
  await page.evaluate(() => {
    document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.alwaysConfirm = false; state.sessions = []; clearPending();
    window.U = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; throw new Error('no exercise ' + id); };
    window.at = (h, m = 0, day = 10) => new Date(Date.UTC(2026, 2, day, h, m)).toISOString();
    window.sets = (id, n, ts = new Date().toISOString(), w = 20) => ({ varUuid: U(id), subUuid: null, sets: Array.from({ length: n }, () => ({ w, r: 10, ts })) });
    window.open980 = (plan, date, exercises = []) => { const s = { ...newSession(), date, planId: plan, planRev: 1, bookends: { warmup: true, cooldown: true }, exercises }; state.sessions.push(s); return s; };
    window.toasts = []; const say = window.toast; window.toast = (m, ...x) => { toasts.push(String(m)); return say(m, ...x); };
  });
});

test('ten plans: every exercise exists, every step is explained, and the days last as long as planned', async ({ page }) => {
  const r = await page.evaluate(IDS => IDS.map(id => { const said = x => (x.match(/[.!?](?=\s|$)/g) || []).length, p = getPlan(id), S = p.steps, heads = S.map(s => s.head).filter((h, i, a) => h !== a[i - 1]), home = /-(5|10)$/.test(id);
    return { id, name: p.name, sets: planTotalSets(p), min: estimatePlanMinutes(p), cat: planCategory(p), headTwice: heads.length !== new Set(heads).size, heads: heads.length,
      bad: S.flatMap(s => s.options.filter(o => o.type === 'variation' ? !VAR_INDEX.get(o.uuid) || isSuppressedVar(o.uuid) : !FAMILIES.some(f => f.id === o.familyId))).length,
      bare: S.filter(s => !s.desc && s.head !== 'Stretch').map(s => optionLabel(s.options[0])), wrongEnd: S.filter(s => s.bookend && !['warmup', 'cooldown'].includes(s.bookend)).length, long: [...S.filter(s => s.desc.length > 159 || said(s.desc) > 2), ...[p].filter(p => said(p.desc) > 3)].map(x => x.desc),
      untimed: S.filter(s => (home || s.bookend) && s.secs == null).length, timedLift: home ? 0 : S.filter(s => !s.bookend && s.secs != null).length, open: allDay({ planId: id }) }; }), IDS);
  r.forEach(p => expect(p, p.id).toMatchObject({ headTwice: false, bad: 0, wrongEnd: 0, long: [], untimed: 0, timedLift: 0, open: /-(5|10)$/.test(p.id) }));
  expect(r.map(p => p.sets)).toEqual([41, 35, 40, 41, 65, 40, 34, 40, 37, 61]);
  expect(r.every(p => p.min >= 120 && p.min <= 165), JSON.stringify(r.map(p => p.min))).toBe(true);
  expect(r.map(p => p.cat)).toEqual(['Push', 'Pull', 'Legs', 'Upper', 'Mixed', 'Legs', 'Upper', 'Upper', 'Legs', 'Mixed']);
  expect(r.every(p => /^Golden Decagon \d+: /.test(p.name) && p.heads >= 4)).toBe(true);
});

test('one cycle gives every muscle its week: the strength muscles land on their target, the drills for face and breath stay below it on purpose', async ({ page }) => {
  const r = await page.evaluate(IDS => {
    const th = themedSplit('golden-decagon'), split = buildRecommendedSplit({ sessions: 10, minutes: 60, slots: th.slots, planIds: th.plans }), A = splitAnalysis(split.map(s => s.plan), 0.7), got = {};
    IDS.forEach(id => getPlan(id).steps.forEach(st => { const c = toMuscleContrib(muscleContribForVar(st.options[0].uuid) || {}); for (const m in c) got[m] = (got[m] || 0) + c[m] * st.sets * 0.7; }));
    return { days: th.days, plans: split.map(s => s.plan.id), balance: A.balance, off: A.rows.filter(x => x.status !== 'optimal').map(x => x.label), pct: Object.fromEntries(Object.keys(got).filter(m => MUSCLE_INDEX[m] && MUSCLE_INDEX[m].mav).map(m => [m, Math.round(got[m] / MUSCLE_INDEX[m].mav * 100)])),
      all: MUSCLE_GROUPS_MODEL.flatMap(g => g.muscles.map(m => m.id)), lowered: ['pterygoids', 'forehead', 'chin-neck', 'scalp-ears', 'eye-movers'].map(m => MUSCLE_INDEX[m].mav) };
  }, IDS);
  expect(r.days).toBe(10); expect(r.plans).toEqual(IDS); expect(r.balance).toBe(100); expect(r.off).toEqual([]);
  const DRILLS = 'masseter pterygoids forehead eyelids smile chin-neck scalp-ears eye-movers diaphragm pelvic-floor tongue suprahyoids lips throat voice'.split(' ');
  expect(r.all.filter(m => !(r.pct[m] > 0)), 'no muscle the app knows is left out').toEqual([]);
  expect(r.all.filter(m => !DRILLS.includes(m) && !(r.pct[m] >= 97 && r.pct[m] <= 121)).map(m => m + ' ' + r.pct[m])).toEqual([]);
  expect(r.lowered).toEqual([2, 2, 2, 2, 5]);
});

test('the start sheet: its own warm-up and cool-down start switched on, can be left out, and only the lifts follow the volume', async ({ page }) => {
  const sheet = async (id, off, scale) => { await page.evaluate(id => { planUseForWorkout(id); }, id); await page.waitForSelector('.choice-backdrop [data-pud="ok"]');
    const s = await page.evaluate(({ off, scale }) => { const q = x => document.querySelector('.choice-backdrop ' + x), said = q('.choice-msg').textContent + ' ' + q('.pud-pace').textContent, on = ['#pud-warmup', '#pud-cooldown'].map(x => q(x).checked), pick = q('#pud-pick').textContent;
      off.forEach(x => q(x).click()); if (scale) q(`[data-scale="${scale}"]`).click(); q('[data-pud="ok"]').click(); return { said, on, pick }; }, { off, scale });
    await page.waitForFunction(id => (getActiveSession() || {}).planId === id, id);
    return { ...s, run: await page.evaluate(() => { const p = getActivePlan(); return { warm: p.steps.filter(s => s.bookend === 'warmup').map(s => s.sets), cool: p.steps.filter(s => s.bookend === 'cooldown').length, lifts: p.steps.filter(s => !s.bookend).reduce((n, s) => n + s.sets, 0) }; }) }; };
  const full = await sheet('seed-deca-1', []); expect(full.on).toEqual([true, true]); expect(full.said).toContain('its own warm-up and cool-down'); expect(full.pick).toContain('done about');
  expect(full.run).toMatchObject({ cool: 4, lifts: 41 }); expect(full.run.warm.length).toBe(4);
  await page.evaluate(() => { state.sessions = []; }); const half = await sheet('seed-deca-1', ['#pud-cooldown'], 0.5);
  expect(half.run).toMatchObject({ cool: 0, warm: full.run.warm }); expect(half.run.lifts).toBeLessThan(26); expect(half.run.lifts).toBeGreaterThan(19);
  await page.evaluate(() => { state.sessions = []; }); const home = await sheet('seed-deca-5', []); expect(home.said).toContain('how long each exercise takes'); expect(home.pick, 'a day in parts is not done at a time of the clock').not.toContain('done about');
});

test('the lifts alone finish a gym day: nothing counts as skipped, and the stretches are offered next', async ({ page }) => {
  await page.evaluate(() => { const s = open980('seed-deca-1', at(8)), P = getActivePlan(), main = P.steps.filter(x => !x.bookend); window.first = currentPlanStepIndex(s, P);
    s.exercises = main.slice(0, 1).map(x => ({ varUuid: x.options[0].uuid, subUuid: null, sets: [{ w: 60, r: 8, ts: at(8, 20) }] })); window.second = P.steps[currentPlanStepIndex(s, P)].bookend || 'main';
    s.exercises = main.slice(0, -1).map((x, i) => ({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: x.sets }, () => ({ w: 60, r: 8, ts: at(8, 20 + i) })) })); saveState();
    const last = main[main.length - 1]; startExerciseFromSuggestion(last.options[0].uuid); pending.sets = Array.from({ length: last.sets }, () => ({ w: '20', r: '10', ts: at(8, 59) })); });
  expect(await page.evaluate(() => [first, second]), 'the warm-up is first in line until a lift is logged').toEqual([0, 'main']);
  expect(await page.evaluate(() => coachPlanProgress()), 'the coach counts the lifts').toEqual({ done: 11, total: 11 });
  await page.evaluate(() => saveSets()); await page.waitForSelector('.choice-backdrop .choice-actions');
  const d = await page.evaluate(() => ({ text: document.querySelector('.choice-backdrop .choice-msg').textContent, btn: [...document.querySelectorAll('.choice-backdrop .choice-btn')].map(b => [b.textContent.trim(), b.classList.contains('primary')]) }));
  expect(d.text).toContain('11/11 steps · 41 sets'); expect(d.text).toContain('Still to do in this plan: 4 exercises under “Stretch”.'); expect(d.btn).toEqual([['Go on to: Stretch', true], ['🏁 End workout', false]]);
  const e = await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); const s = getActiveSession(); finalizeEndWorkout(s, true); const el = document.createElement('div'); el.innerHTML = renderSession(s, true);
    return { skipped: s.planExec.skipped, complete: s.planExec.summary.complete, badge: el.querySelector('.plan-hist-badge').textContent, log: planLogRuns().map(x => x.complete) }; });
  expect(e).toMatchObject({ skipped: [], complete: true, log: [true] }); expect(e.badge).toContain('✓ done'); expect(e.badge).not.toContain('skipped');
});

test('a set counts for the step that names its exercise, whatever was done first', async ({ page }) => {
  const r = await page.evaluate(() => { const P = getPlan('seed-deca-2').steps, D = getPlan('seed-deca-8').steps, i = (S, id) => S.findIndex(s => s.options[0].uuid === U(id)), k = i(P, 'kelso-shrug'), d = i(P, 'db-shrug'), a = u => { const x = _allocSetsToSteps(P, u.map(([id, count]) => ({ varUuid: U(id), count }))); return [x[k], x[d]]; };
    const pre = i(D, 'preacher-skullcrusher'), n = c => _allocSetsToSteps(D, [{ varUuid: U('preacher-skullcrusher'), count: c }])[pre];
    return { targets: [P[k].sets, P[d].sets], one: a([['db-shrug', 1]]), two: a([['db-shrug', 2]]), three: a([['db-shrug', 3]]), both: a([['db-shrug', 3], ['kelso-shrug', 2]]), spare: a([['db-shrug', 5]]), preacher: [n(1), n(3), n(4)], view: _execStepOfVar(getPlan('seed-deca-2'), U('db-shrug')) === d }; });
  expect(r).toEqual({ targets: [2, 3], one: [0, 1], two: [0, 2], three: [0, 3], both: [2, 3], spare: [2, 3], preacher: [1, 3, 4], view: true });
});

test('one part is open at a time: the one you are in, or one you opened; the three lists open from the plan', async ({ page }) => {
  const parts = () => page.evaluate(() => [...document.querySelectorAll('.plan-part')].map(d => (d.open ? '▾' : '▸') + d.querySelector('summary').innerText.replace(/\s+/g, ' ').trim()));
  await page.evaluate(() => { open980('seed-deca-5', at(8)); saveState(); openPlanLive(); });
  expect(await parts()).toEqual(['▾Hands and feet 14 exercises', '▸Neck, hips and trunk 8 exercises', '▸Head, breath and pelvic floor 11 exercises', '▸Long stretch and rolling 17 exercises']);
  await page.locator('.plan-part > summary').nth(2).click(); await page.evaluate(() => render());
  expect((await parts()).map(x => x[0]), 'the one you opened stays open').toEqual(['▸', '▸', '▾', '▸']);
  await page.locator('.plan-part > summary').nth(2).click();
  await page.evaluate(() => { const s = getActiveSession(); s.exercises = getActivePlan().steps.filter(x => x.head === 'Hands and feet').map(x => ({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: x.sets }, () => ({ w: 20, r: 10, ts: at(9) })) })); render(); });
  expect((await parts()).slice(0, 2)).toEqual(['▸Hands and feet ✓ 14/14', '▾Neck, hips and trunk 8 exercises']);
  await page.locator('.plan-part > summary').nth(0).click(); expect((await parts())[0][0], 'a finished part can be read again').toBe('▾');
  for (const [k, n] of [['run', 11], ['bring', 5], ['doctor', 5]]) { await page.locator(`.plan-card [data-deca="${k}"]`).click(); await expect(page.locator('.choice-backdrop.open .deca-list dt')).toHaveCount(n); await page.evaluate(() => document.querySelector('.choice-backdrop.open .choice-btn').click()); await page.clock.runFor(300); await expect(page.locator('.choice-backdrop')).toHaveCount(0); }
  // the lists are there before you start, too, and no other plan shows them
  await page.evaluate(() => { openPlansOverlay(); _plansSearch = 'golden decagon'; _plansExpandId = 'seed-deca-3'; renderPlansOverlay(); }); await expect(page.locator('[data-deca]')).toHaveCount(3);
  await page.evaluate(() => { _plansEditId = 'seed-deca-3'; _plansViewMode = true; renderPlansOverlay(); }); await expect(page.locator('[data-deca]')).toHaveCount(3); await expect(page.locator('.plan-part[open]')).toHaveCount(1);
  await page.evaluate(() => { _plansEditId = 'seed-express'; renderPlansOverlay(); });   // feat 986 - the longer plans have parts too
  await expect(page.locator('[data-deca]')).toHaveCount(0); await expect(page.locator('.plan-part')).toHaveCount(0);
});

test('a step moved over the edge of a part joins that part, and the plan knows it was changed', async ({ page }) => {
  const r = await page.evaluate(() => { const p = getPlan('seed-deca-1'), edge = p.steps.findIndex(s => !s.bookend), id = p.steps[edge].id, was = planIsDirty(p); openPlansOverlay(); _plansEditId = p.id; renderPlansOverlay();
    document.querySelector(`[data-step-up="${edge}"]`).click(); const q = getPlan('seed-deca-1'), s = q.steps.find(x => x.id === id); return { was, head: s.head, bookend: s.bookend, at: q.steps.indexOf(s) === edge, open: document.querySelector('.plan-part[open] summary').textContent.includes(s.head), dirty: planIsDirty(q) }; });
  expect(r).toEqual({ was: false, head: 'Self-massage (optional)', bookend: 'warmup', at: true, open: true, dirty: true });
});

test('the picker leads with the exercises the step names, and the coach picks one of them', async ({ page }) => {
  const r = await page.evaluate(() => { open980('seed-deca-2', at(8)); const S = getActivePlan().steps, show = i => { modalState.planStepFilter = i; modalState.planStepPart = null; modalState.pickerSearch = ''; const el = document.createElement('div'); el.innerHTML = renderPickerResults();
      return { named: [...el.querySelectorAll('.picker-named .picker-var')].map(x => x.dataset.varuuid), coach: el.querySelector('.picker-coach .picker-var').dataset.varuuid, chips: planStepPartsHtml(S[i]), want: S[i].options.filter(o => o.type === 'variation').map(o => o.uuid) }; };
    const row = S.findIndex(s => s.options.length > 3), kelso = S.findIndex(s => s.options[0].uuid === U('kelso-shrug')); return { row: show(row), kelso: show(kelso) }; });
  expect(r.row.want.length).toBe(3); expect(r.row.named).toEqual(r.row.want); expect(r.row.want).toContain(r.row.coach); expect(r.row.chips, 'nothing to narrow').toBe('');
  expect(r.kelso.coach).toBe(r.kelso.want[0]); expect(r.kelso.named, 'one name is not said twice').toEqual([]);
});

test('a day at home stays open for hours, and nothing hurries or wakes you in between', async ({ page }) => {
  const r = await page.evaluate(async () => {
    let locks = 0; const fake = { release: async () => { locks--; }, addEventListener: () => {} }; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { locks++; return fake; } } });
    const s = open980('seed-deca-5', at(8), [sets('gripper-crush', 1, at(8, 25)), sets('toe-yoga', 1, at(8, 55))]); saveState(); restTick(); await acquireWakeLock(); restTick(); const training = { locks, rest: computeRestState().mode, clock: !!document.querySelector('.tbl-elapsed') }; window.locksNow = () => locks; return { training, id: s.id }; });
  expect(r.training).toEqual({ locks: 1, rest: 'resting', clock: true });
  await page.clock.fastForward('05:00:00');
  const later = await page.evaluate(async () => { restTick(); await null; await null; const s = getActiveSession(); return { open: !!s, ended: maybeAutoEndActive(), pause: inPause(s), locks: locksNow(), rest: computeRestState().mode, clock: !!document.querySelector('.tbl-elapsed'), pace: computePaceStatus(s), lull: s.lull || null, trained: Math.round(trainedMin(s)), toasts: toasts.filter(x => /ended|over/.test(x)) }; });
  expect(later).toEqual({ open: true, ended: false, pause: true, locks: 0, rest: 'idle', clock: false, pace: null, lull: null, trained: 55, toasts: [] });
  // the next set starts the clock again
  const back = await page.evaluate(() => { startExerciseFromSuggestion(U('toe-yoga')); pending.sets = [{ w: '', r: '10', ts: new Date().toISOString() }]; restTick(); return { pause: inPause(getActiveSession()), rest: computeRestState().mode }; });
  expect(back).toEqual({ pause: false, rest: 'resting' });
  // an ordinary workout ends by itself after 40 minutes, as before
  const gym = await page.evaluate(() => { clearPending(); state.sessions = []; open980('seed-deca-1', at(12), [sets('bb-flat-bench', 3, at(12, 30))]); return { ended: maybeAutoEndActive(), end: state.sessions[0].endedAt }; });
  expect(gym).toEqual({ ended: true, end: '2026-03-10T12:30:00.000Z' });
});

test('when the day is over it ends at its last set, however late the app is opened, but only where it was done', async ({ page }) => {
  await page.clock.fastForward('25:00:00');   // 10:00 on the next day
  const r = await page.evaluate(() => { const day = (ex, more) => { state.sessions = []; toasts.length = 0; const s = open980('seed-deca-10', at(8), ex); Object.assign(s, more); const ended = maybeAutoEndActive(); return { ended, end: s.endedAt || null, live: !!getActiveSession(), said: toasts.join('|'), exec: !!s.planExec }; };
    return { mine: day([sets('gripper-crush', 2, at(21, 15))]), empty: day([]), other: day([sets('gripper-crush', 2, at(21, 15))], { origin: 'another-device' }) }; });
  expect(r.mine).toEqual({ ended: true, end: '2026-03-10T21:15:00.000Z', live: false, said: '🏁 The day is over. Your workout ended at its last set.', exec: true });
  expect(r.empty).toMatchObject({ ended: false, end: null, live: false }); expect(r.other, 'a shorter copy ended here would replace the whole day').toMatchObject({ ended: false, end: null, live: false });
});

test('four parts between breakfast and bedtime count as the time they took, everywhere, and the hub hears of it once', async ({ page }) => {
  const r = await page.evaluate(() => { localStorage.removeItem('portal-activity'); const part = (h, id) => Array.from({ length: 9 }, (_, i) => sets(id, 1, at(h, 5 * i)));   // 40 minutes each
    const s = open980('seed-deca-5', at(8), [...part(8, 'gripper-crush'), ...part(12, 'toe-yoga'), ...part(17, 'marble-pickup'), ...part(20, 'short-foot')]); s.endedAt = at(20, 45); logWorkoutToHub(s); logWorkoutToHub(s);
    const o = { ...newSession(), date: at(6), endedAt: at(7, 15), exercises: [sets('bb-flat-bench', 5, at(7))] };
    return { day: trainedMin(s), shown: computeSessionStats(s).elapsedDisplay, plain: trainedMin(o), hub: JSON.parse(localStorage.getItem('portal-activity')).map(x => x.slice(1, 4)), trend: sessionTrendData().map(x => x.durMin) }; });
  expect(r.day).toBe(165); expect(r.plain).toBe(75); expect(r.shown).toContain('2h 45m'); expect(r.hub, 'in tens of minutes').toEqual([['GymTracker315', 'lift', 17]]); expect(r.trend).toEqual([165]);
});

test('the hub hears of a run when it is logged and of the sets when the workout ends, each once', async ({ page }) => {
  const r = await page.evaluate(async () => { localStorage.removeItem('portal-activity'); const rows = () => JSON.parse(localStorage.getItem('portal-activity') || '[]').map(x => x.slice(2, 4).join(' ')), run = VAR => { startExerciseFromSuggestion(U('outdoor-run')); pending.cardio.elapsedMin = '40'; saveCardio(); };
    run(); const s = getActiveSession(), saved = rows(); s.date = at(9); s.exercises.push(sets('bb-flat-bench', 5, at(9, 30)), sets('db-shrug', 3, at(9, 50))); closeWorkout(s, 'manual'); logWorkoutToHub(s);
    const o = open980(null, at(8), []); Object.assign(o, { source: 'strava', endedAt: at(9), exercises: s.exercises }); logWorkoutToHub(o); const all = rows();
    // three bouts, the first deleted before the last: each is told, none twice
    state.sessions = []; localStorage.removeItem('portal-activity'); const bout = async min => { startExerciseFromSuggestion(U('outdoor-run')); pending.cardio.elapsedMin = String(min); saveCardio(); await new Promise(f => setTimeout(f, 20)); }; await bout(20); await bout(30); getActiveSession().exercises.shift(); await bout(50);
    return { saved, all, bouts: rows() }; });
  expect(r).toEqual({ saved: ['cardio 4'], all: ['cardio 4', 'lift 5'], bouts: ['cardio 2', 'cardio 3', 'cardio 5'] });
});

test('the end of a part closes the sheet, and the next step stays in the part you are in', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980('seed-deca-5', at(8)), P = getActivePlan(), of = h => P.steps.filter(x => x.head === h), done = (L, h, m) => L.map(x => ({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: x.sets }, () => ({ w: 20, r: 10, ts: at(h, m) })) }));
    const save = x => { startExerciseFromSuggestion(x.options[0].uuid); pending.sets = Array.from({ length: x.sets }, () => ({ w: '20', r: '10', ts: new Date().toISOString() })); const next = nextStepLabelAfterCurrent(); return saveSets().then(() => ({ next, sheet: modalState.open, step: P.steps[currentPlanStepIndex(s, P)].head })); };
    const B = of('Head, breath and pelvic floor'); s.exercises = done(B.slice(0, 3), 8, 30); saveState(); const mid = await save(B[3]);
    s.exercises = done(B.slice(0, -1), 8, 40); saveState(); const end = await save(B[B.length - 1]);
    return { mid, want: stepLabelShort(B[4]), end, said: toasts.filter(x => /is done/.test(x)) }; });
  expect(r.mid).toEqual({ next: r.want, sheet: true, step: 'Head, breath and pelvic floor' });
  expect(r.end).toEqual({ next: null, sheet: false, step: 'Hands and feet' }); expect(r.said).toEqual(['“Head, breath and pelvic floor” is done. Go on with “Hands and feet” when you like.']);
});

test('sets go to the open workout, a watch recording leaves it open, and another plan ends it first', async ({ page }) => {
  const r = await page.evaluate(async () => {
    state.sessions = [{ ...newSession(), id: 'run', date: at(6), endedAt: at(6, 40), exercises: [{ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: 40, ts: at(6, 40) } }] }]; const s = open980('seed-deca-5', at(8), [sets('gripper-crush', 1, at(8, 10))]);
    startExerciseFromSuggestion(U('gripper-crush')); pending.sets = [{ w: '30', r: '8', ts: at(8, 58) }]; await saveSets(); closeLogModal(); currentTab = 'log'; navTo('workout');
    const saved = [state.sessions[0].exercises.length, s.exercises[0].sets.length], shown = !!document.querySelector('#plan-strip');
    state.stravaActivities = [{ id: 'a1', startDate: at(8), elapsedSec: 1800, avgHr: 90 }]; linkStrava(s.date, 'a1'); return { saved, shown, linked: s.stravaId, open: !s.endedAt }; });
  expect(r).toEqual({ saved: [1, 2], shown: true, linked: 'a1', open: true });
  await page.evaluate(() => { planUseForWorkout('seed-deca-6'); }); await page.waitForSelector('.choice-backdrop [data-pud="ok"]'); await page.evaluate(() => document.querySelector('.choice-backdrop [data-pud="ok"]').click());
  await page.waitForFunction(() => (getActiveSession() || {}).planId === 'seed-deca-6');
  expect(await page.evaluate(() => state.sessions.map(s => [s.planId || null, s.endedAt || null, s.exercises.length]))).toEqual([[null, '2026-03-10T06:40:00.000Z', 1], ['seed-deca-5', '2026-03-10T08:58:00.000Z', 1], ['seed-deca-6', null, 0]]);
});

test('ten days on the Split Planner outlast a restart, and an agent sees and can write a plan in parts', async ({ page }) => {
  const r = await page.evaluate(() => { state.splitPlan = { sessions: 10, days: 10, minutes: 60, theme: 'golden-decagon' }; normalizeState(); const cfg = { ...state.splitPlan }; state.splitPlan = { sessions: 40, days: 90, minutes: 60 }; normalizeState();
    const seen = buildAppExportPayload().plans.find(p => p.id === 'seed-deca-3').steps, back = validateImportedPlan({ name: 'x', steps: [{ sets: 1, head: 'Warm-up', bookend: 'warmup', options: seen[0].options }, { sets: 3, head: 5, bookend: 'boss', secs: 60, options: seen[8].options }] }).plan;
    return { cfg: [cfg.sessions, cfg.days], cap: [state.splitPlan.sessions, state.splitPlan.days], seen: [seen[0].head, seen[0].bookend, seen[8].bookend || null], back: back.steps.map(s => [s.head, s.bookend || null, s.secs || null]) }; });
  expect(r).toEqual({ cfg: [10, 10], cap: [6, 28], seen: ['Warm-up', 'warmup', null], back: [['Warm-up', 'warmup', null], ['5', null, null]] });
});

// ---- what the review of the built version found
test('a workout that another device has open is neither gone on with nor ended here', async ({ page }) => {
  const r = await page.evaluate(async () => { const one = async plan => { state.sessions = []; clearPending(); const s = open980(plan, at(8), [sets('bb-flat-bench', 2, at(8, 5))]); s.origin = 'another-device'; saveState(); const live = !!getActiveSession();
      startExerciseFromSuggestion(U('bb-flat-bench')); pending.sets = [{ w: '60', r: '8', ts: at(8, 58) }]; await saveSets(); closeLogModal(); return { live, ended: maybeAutoEndActive(), open: !s.endedAt, there: s.exercises[0].sets.length, here: state.sessions.filter(x => x !== s).map(x => x.exercises[0].sets.length) }; };
    return [await one('seed-deca-5'), await one('seed-deca-1')]; });
  expect(r).toEqual(Array(2).fill({ live: false, ended: false, open: true, there: 2, here: [1] }));
});

test('a set or a run you correct later keeps the time it was done at', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980('seed-deca-5', at(6), [sets('gripper-crush', 2, at(6, 6)), sets('toe-yoga', 1, at(8, 30)), { varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: 40, ts: at(7) } }]); s.exercises[0].sets.forEach(x => { x.wTs = at(6, 5); }); s.endedAt = at(8, 30); saveState();
    const was = trainedMin(s), run = () => s.exercises[2].cardio; _editExistingNow(s.date, U('gripper-crush'), null); commitSetField(0, 'r', ''); commitSetField(0, 'r', '12'); await saveSets(); _editExistingNow(s.date, U('outdoor-run'), null); pending.cardio.distance = '8'; saveCardio();
    return { set: s.exercises[0].sets[0], run: [run().distance, run().ts], same: trainedMin(s) === was }; });
  expect(r).toEqual({ set: { w: 20, r: 12, wTs: '2026-03-10T06:05:00.000Z', ts: '2026-03-10T06:06:00.000Z' }, run: [8, '2026-03-10T07:00:00.000Z'], same: true });
});

test('sets typed but not saved stay in the workout they were done in', async ({ page }) => {
  const draft = (h, m) => page.evaluate(([h, m]) => { state.sessions = []; open980('seed-deca-5', at(8), [sets('gripper-crush', 1, at(8, 10))]); startExerciseFromSuggestion(U('toe-yoga')); pending.sets = [{ w: '', r: '10', ts: at(h, m) }]; savePending(); }, [h, m]);
  const log = () => page.evaluate(() => ({ sessions: state.sessions.map(s => [s.planId, s.exercises.length, s.endedAt || null, s.endReason || null]), left: hasUnsavedSets() }));
  await draft(8, 50); await page.evaluate(() => { planUseForWorkout('seed-deca-6'); }); await page.waitForSelector('.choice-backdrop [data-pud="ok"]'); await page.evaluate(() => document.querySelector('.choice-backdrop [data-pud="ok"]').click()); await page.waitForFunction(() => (getActiveSession() || {}).planId === 'seed-deca-6');
  expect(await log(), 'another plan').toEqual({ sessions: [['seed-deca-5', 2, '2026-03-10T08:50:00.000Z', 'manual'], ['seed-deca-6', 0, null, null]], left: false });
  await draft(9, 0); await page.clock.fastForward('25:00:00'); await page.evaluate(() => maybeAutoEndActive());
  expect(await log(), 'the next morning').toEqual({ sessions: [['seed-deca-5', 2, '2026-03-10T09:00:00.000Z', 'day-over']], left: false });
  // but a set typed today is no part of a workout forgotten three days ago
  expect(await page.evaluate(() => { state.sessions = []; clearPending(); startExerciseFromSuggestion(U('toe-yoga')); pending.sets = [{ w: '', r: '10', ts: new Date().toISOString() }]; const s = open980('seed-deca-1', at(8, 0, 8), [sets('bb-flat-bench', 3, at(8, 30, 8))]), live = !!getActiveSession(); return [live, maybeAutoEndActive(), s.exercises.length, hasUnsavedSets(), pending.varUuid === U('toe-yoga')]; })).toEqual([false, true, 1, true, true]);
});

test('sets added after a workout ended by itself count in its grade, its plan and its time', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 10), 60)]), ended = maybeAutoEndActive(), first = [s.endedAt, s.planExec.summary.setsDone];
    const next = getPlan('seed-deca-1').steps.filter(x => !x.bookend)[1]; startExerciseFromSuggestion(next.options[0].uuid); pending.sets = Array.from({ length: 4 }, () => ({ w: '40', r: '8', ts: at(9) })); await saveSets(); closeLogModal();
    return { ended, first, then: [s.endedAt, s.planExec.summary.setsDone], sessions: state.sessions.length, grade: s.finalScore.points === computeWorkoutScore(s).points, min: trainedMin(s) }; });
  expect(r).toMatchObject({ ended: true, first: ['2026-03-10T08:10:00.000Z', 3], sessions: 1, grade: true, min: 10 }); expect(r.then).toEqual(['2026-03-10T09:00:00.000Z', 7]);
});

test('which breaks count as training: your own limit, a set in progress, and no wait before the first set of a day at home', async ({ page }) => {
  const r = await page.evaluate(() => { const o = { ...newSession(), date: at(5), endedAt: at(7), exercises: [[5, 10], [6, 10], [6, 45]].map(([h, m]) => sets('bb-flat-bench', 1, at(h, m))) }, usual = trainedMin(o); state.workoutControls.autoEndMinutes = 90; const long = trainedMin(o); state.workoutControls.autoEndMinutes = 40;
    const home = open980('seed-deca-10', at(5), [sets('gripper-crush', 1, at(8)), sets('gripper-crush', 1, at(8, 30))]); home.endedAt = at(8, 30); const wait = trainedMin(home);
    state.sessions = []; const s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 1, at(8, 10))]), idle = trainedMin(s); pending.sets = [{ w: '60', r: '', wTs: at(8, 12) }]; const busy = trainedMin(s); pending.sets = [{ w: '60', r: '5', wTs: at(8, 48), ts: at(8, 49) }]; return [usual, long, wait, idle, busy, trainedMin(s)].map(Math.round); });
  expect(r).toEqual([60, 120, 30, 10, 60, 60]);
});

test('a gym day nobody ended ends at its last set when the app is next opened, unless that was more than a week ago', async ({ page }) => {
  await page.clock.fastForward(72 * 3600e3);
  const r = await page.evaluate(() => { const day = d => { state.sessions = []; toasts.length = 0; const s = open980('seed-deca-1', at(12, 0, d), [sets('bb-flat-bench', 3, at(12, 30, d))]); s.hrSamples = [[6e5, 130], [12e5, 130], [42e5, 75]]; const ended = maybeAutoEndActive(); return { ended, end: s.endedAt || null, why: s.endReason || null, hr: s.hr ? s.hr.avg : null, said: toasts.join('|') }; }; return { near: day(11), far: day(4) }; });
  expect(r).toEqual({ near: { ended: true, end: '2026-03-11T12:30:00.000Z', why: 'auto-inactivity', hr: 130, said: '🏁 The day is over. Your workout ended at its last set.' }, far: { ended: false, end: null, why: null, hr: null, said: '' } });
});

test('a day at home is no fault in the reports, its blood pressure counts, and its screen lock rests after an interval clock', async ({ page }) => {
  const r = await page.evaluate(() => { const s = open980('seed-deca-5', at(5), [sets('gripper-crush', 1, at(5, 30)), sets('toe-yoga', 1, at(8, 55), '')]); _hbAt = 0; const n = _eventLog.length; workoutHeartbeat(); const beats = _eventLog.slice(n).filter(e => e.msg === 'Workout heartbeat').length; s.endedAt = at(8, 55); s.endReason = 'day-over';
    const d = diagnosticsTrail().sessions[0], bp = [at(5, 40), at(8), at(8, 58)].map(x => bpAfterTraining(Date.parse(x))), brief = buildMorningBriefMd(buildMorningBrief());
    const log = [], busy = window.hiitActive, hold = appFont.cloud.hold; state.sessions = []; workoutSyncHold(); appFont.cloud.hold = (x, o) => { log.push(o.awake); return () => log.push('off'); }; window.hiitActive = () => true; workoutSyncHold(); open980('seed-deca-5', at(8)); workoutSyncHold(); window.hiitActive = busy; workoutSyncHold(); appFont.cloud.hold = hold;
    return { beats, min: d.durationMin, why: d.endReason, bp, idle: /inactivity/.test(brief), toe: brief.split('\n').find(l => /^- Toe Yoga/.test(l)), log }; });
  expect(r).toMatchObject({ beats: 0, min: 30, why: 'day-over', bp: [true, false, true], idle: false, log: [true, false, 'off'] }); expect(r.toe).toMatch(/: 1 set, /);
});

test('the button “Go on to: Stretch” opens the first stretch, and after the last one you are asked whether that was the day', async ({ page }) => {
  await page.evaluate(() => { const s = open980('seed-deca-1', at(8)), P = getActivePlan(), last = P.steps.filter(x => !x.bookend).pop(), done = x => ({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: x.sets }, () => ({ w: 60, r: 8, ts: at(8, 30) })) });
    window.stretches = P.steps.filter(x => x.bookend === 'cooldown'); s.exercises = P.steps.filter(x => !x.bookend).map(done); saveState(); showPlanCompleteDialog(); window.done980 = done; });
  await page.clock.runFor(500); await page.locator('.choice-backdrop.open .choice-btn', { hasText: 'Go on to: Stretch' }).click(); await page.clock.runFor(300); await expect(page.locator('.choice-backdrop')).toHaveCount(0);   // a tap in the first 0.4 s of a dialog is ignored on purpose
  expect(await page.evaluate(() => getActivePlan().steps[modalState.planStepFilter].id === stretches[0].id)).toBe(true);
  // finishers done: the stretches are still offered
  await page.evaluate(() => { closeLogModal(); showFinishersDoneDialog(); }); await expect(page.locator('.choice-backdrop.open .choice-msg')).toContainText('4 exercises under “Stretch”'); await expect(page.locator('.choice-backdrop.open .choice-btn.primary')).toHaveText('Go on to: Stretch'); await page.clock.runFor(500); await page.locator('.choice-backdrop.open .choice-btn', { hasText: 'Go on' }).click(); await page.clock.runFor(300); await expect(page.locator('.choice-backdrop')).toHaveCount(0);
  await page.evaluate(async () => { closeLogModal(); getActiveSession().exercises.push(...stretches.slice(0, -1).map(done980)); const x = stretches[stretches.length - 1]; startExerciseFromSuggestion(x.options[0].uuid); pending.sets = Array.from({ length: x.sets }, () => ({ w: '', r: '30', ts: at(8, 59) })); await saveSets(); });
  await expect(page.locator('.choice-backdrop.open .choice-title')).toContainText('Plan complete'); await expect(page.locator('.choice-backdrop.open .choice-btn.primary')).toHaveText('🏁 End workout'); expect(await page.evaluate(() => modalState.open)).toBe(false);
});

test('the editor: a new step stands before the stretches, a step moved over an edge can be put back, and a warm-up moved down is still offered', async ({ page }) => {
  const r = await page.evaluate(async () => { const P = () => getPlan('seed-deca-1'), names = () => P().steps.map(s => s.head + (s.bookend ? '*' : '')); openPlansOverlay(); _plansEditId = 'seed-deca-1'; renderPlansOverlay(); const before = names(), i = P().steps.findIndex(s => s.head === 'Small muscles');
    document.querySelector(`[data-step-up="${i}"]`).click(); const moved = names()[i], undo = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Undo'), said = toasts[toasts.length - 1]; undo.click(); const back = JSON.stringify(names()) === JSON.stringify(before);
    document.querySelector('#plan-add-step-btn').click(); const at = P().steps.findIndex(s => !s.options.length), open = document.querySelector('.plan-part[open] summary').textContent;
    const s = open980('seed-deca-5', window.at(8)), H = getPlan('seed-deca-5'), [a, b] = H.steps; H.steps[0] = b; H.steps[1] = a; s.exercises = [{ varUuid: b.options[0].uuid, subUuid: null, sets: Array.from({ length: b.sets }, () => ({ w: 20, r: 10, ts: window.at(8, 30) })) }];
    return { moved, said, back, added: [names()[at], names()[at + 1]], open: open.includes('Small muscles'), next: currentPlanStepIndex(s, getActivePlan()), warm: a.bookend }; });
  expect(r).toEqual({ moved: 'Lifts', said: 'Moved to “Lifts”', back: true, added: ['Small muscles', 'Stretch*'], open: true, next: 1, warm: 'warmup' });
});

test('on a phone the heading you tap stays on the screen when the long part above it folds', async ({ page }) => {
  await page.evaluate(() => { open980('seed-deca-5', at(8)); saveState(); openPlanLive(); }); const h = page.locator('.plan-part > summary').nth(1); await h.scrollIntoViewIfNeeded(); await h.click(); await page.clock.runFor(50); await expect(h).toBeInViewport();
  expect(await page.evaluate(() => { const h = document.querySelectorAll('.plan-part > summary')[1], q = h.getBoundingClientRect(), hit = document.elementFromPoint(q.left + 40, q.top + 10); return !!(hit && h.contains(hit)); }), 'and not under the top bar').toBe(true);
});

test('a plan an agent sends: stretches alone are the workout, a side it leaves out comes from the app, and no heading is ever “undefined”', async ({ page }) => {
  const r = await page.evaluate(() => { const o = getPlan('seed-deca-1').steps[0].options, P = (...ends) => validateImportedPlan({ name: 'x', steps: ends.map(b => ({ sets: 2, head: '  ', bookend: b, options: o })) }).plan, eve = P('cooldown', 'cooldown'), warm = P('warmup', undefined), cool = P(undefined, 'cooldown', 'cooldown');
    const on = { warmup: true, cooldown: true }, ends = p => _withBookends(p, on).steps.map(s => s.bookend || 'main'); state.plans.push(cool); const s = open980(cool.id, at(8), []); s.bookends = { warmup: false, cooldown: true };
    return { eve: eve.steps.map(x => [x.bookend || null, x.head || null]), warm: [ends(warm)[0], ends(warm).filter(x => x === 'cooldown').length === COOLDOWN_BLOCK.length], none: _withBookends(warm, { warmup: false, cooldown: false }).steps.length, record: planAsRun(warm, { bookends: on }).steps.length, said: stretchesLeft(s, getActivePlan()).said }; });
  expect(r).toEqual({ eve: [[null, null], [null, null]], warm: ['warmup', true], none: 1, record: 2, said: '\n\nStill to do in this plan: 2 exercises under “🧊 Cool-down”.' });
});

test('a device that gets the new plans later undoes neither your change to one nor your deletion, and an older app that cut the ten days does no harm', async ({ page }) => {
  const r = await page.evaluate(() => { const later = p => ({ ..._deepClone(p), revisions: [{ ...p.revisions[0], at: at(9, 0, 12) }] }), mine = getPlan('seed-deca-1'), theirs = later(mine), third = later(getPlan('seed-deca-3')); mine.draftAt = at(9); mine.steps[0].sets = 9;
    applyImport({ sessions: [], plans: [theirs] }, 'merge', true); const kept = getPlan('seed-deca-1').steps[0].sets; state.plans = [...state.plans.filter(p => p.id !== third.id), third]; applyImport({ sessions: [], deletedPlans: [{ id: third.id, deletedAt: at(9) }] }, 'merge', true);
    state.splitPlan = { sessions: 6, days: 7, minutes: 60, theme: 'golden-decagon' }; const c = splitPlanCfg(); const days = [c.sessions, c.days]; c.days = 14; return { kept, gone: !getPlan('seed-deca-3'), days, own: splitPlanCfg().days }; });
  expect(r).toEqual({ kept: 9, gone: true, days: [10, 10], own: 14 });
});

test('a set counts for the step it was done for, also when another step names the exercise or takes its whole movement', async ({ page }) => {
  const r = await page.evaluate(() => { const v = (id, count) => ({ varUuid: U(id), count }), of = id => getPlan(id).steps, n = (P, u, ...at) => { const a = _allocSetsToSteps(P, u); return at.map(i => a[i - 1] + '/' + P[i - 1].sets).join(' '); }, first = P => P.map(x => ({ varUuid: x.options[0].uuid, count: x.sets })), but = (P, i, id) => first(P).map((x, k) => k === i - 1 ? v(id, x.count) : x);
    const all = [...VAR_INDEX.keys()], short = []; let seed = 5, fewer = 0; const rnd = m => (seed = (seed * 16807) % 2147483647) % m;   // a different exercise in every step of the ten plans, by chance: one the step names always counts for it, and with any that fits, hardly ever do fewer sets find a step than without the names
    const full = (P, a) => a.reduce((k, x, i) => k + Math.min(x, P[i].sets), 0), plain = (P, u) => Math.max(full(P, _allocTry(P, u, [])), full(P, _allocTry(P, u, [stepOwns])));
    for (let d = 1; d <= 10; d++) { const P = of('seed-deca-' + d), fits = P.map(x => all.filter(q => x.options.some(o => optionMatchesVar(o, q)))); for (let k = 0; k < 40; k++) { const u = []; P.forEach((x, i) => { const N = (k % 2 ? fits[i] : x.options.filter(o => o.type === 'variation').map(o => o.uuid)).filter(q => !u.some(y => y.varUuid === q)); u.push({ varUuid: N[rnd(N.length)], count: x.sets }); }); const a = _allocSetsToSteps(P, u); if (k % 2) fewer += full(P, a) < plain(P, u); else if (a.some((x, i) => x < P[i].sets)) short.push(d); } }
    return { oblique: n(of('seed-deca-1'), but(of('seed-deca-1'), 12, 'hanging-knee-raise-twist'), 12, 13), hammer: n(of('seed-deca-2'), but(of('seed-deca-2'), 9, 'hammer-row-curl'), 9, 12), pulldown: n(of('seed-deca-7'), [v('band-assisted-pull-up', 4), v('neutral-pulldown', 2)], 8, 12),
      soccer: n(of('seed-sport-soccer'), [v('bb-back-squat', 4), v('poliquin-step-up', 3), v('lying-leg-curl', 4), v('short-lever-copenhagen', 3), v('jump-lunge', 3), v('bird-dog', 3), v('standing-calf', 3)], 1, 2, 3, 4, 5, 6, 7), short, fewer }; });
  expect(r.fewer, 'of 200').toBeLessThan(5); delete r.fewer;
  expect(r).toEqual({ oblique: '4/4 2/2', hammer: '4/4 2/2', pulldown: '4/4 2/2', soccer: '4/4 3/3 4/4 3/3 3/3 3/3 3/3', short: [] });
});

test('work against your own hand counts: the neck on day 5, and the jaw on day 10 without a weight', async ({ page }) => {
  const r = await page.evaluate(async () => { const P = getPlan('seed-deca-5').steps, iso = U('neck-iso-hold'), neck = P.map((x, i) => i).filter(i => P[i].options.some(o => o.uuid === iso)), n = c => { const a = _allocSetsToSteps(P, [{ varUuid: iso, count: c }]); return neck.map(i => a[i] + '/' + P[i].sets).join(' '); }, jaw = U('resisted-lateral-jaw-shift'), out = { five: n(5), nine: n(9) };
    const save = () => { updateSaveBtn(); return !document.getElementById('trk-save-btn').disabled; }, s = open980('seed-deca-10', at(8)); startExerciseFromSuggestion(jaw); commitSetField(0, 'r', '20'); out.jaw = [save(), await saveSets(), s.exercises[0].sets[0].r, stepStatus(s, getActivePlan().steps.find(x => x.options[0].uuid === jaw), getActivePlan()).logged];
    // the way back: a toe press logged before it had a field for the weight can still be corrected without one
    const old = open980(null, at(6), [sets('big-toe-press', 3, at(6, 10), '')], { endedAt: at(6, 30) }); editExisting(old.date, U('big-toe-press'), null); commitSetField(1, 'r', '12'); commitSetField(2, 'w', '14'); out.toe = [save(), await saveSets(), old.exercises[0].sets.map(x => x.w + 'x' + x.r).join()];
    startExerciseFromSuggestion(U('big-toe-press')); commitSetField(0, 'r', '12'); out.fresh = save(); clearPending(); closeLogModal();
    // whoever gave the jaw a weight goes on doing so
    open980(null, at(5), [sets('resisted-lateral-jaw-shift', 2, at(5, 10), 2)], { endedAt: at(5, 30) }); joinCopies(); out.kept = exMode(jaw).mode; return out; });
  expect(r).toEqual({ five: '2/2 1/1 2/2', nine: '2/2 1/1 6/2', jaw: [true, true, 20, 1], toe: [true, true, 'x10,x12,14x10'], fresh: false, kept: 'standard' });
});

test('spare and lighter sets stay with the step they were done for, and a bout of Jump Rope counts for the step called Jump Rope', async ({ page }) => {
  const r = await page.evaluate(() => { const v = (id, count) => ({ varUuid: U(id), count }), of = id => getPlan(id).steps, n = (P, u, ...at) => { const a = _allocSetsToSteps(P, u); return at.map(i => a[i - 1] + '/' + P[i - 1].sets).join(' '); }, main = id => of(id).filter(x => !x.bookend), rope = {};
    ['seed-rope-conditioning', 'seed-rope-iron-hybrid'].forEach(id => { const P = getPlan(id), i = P.steps.findIndex(x => /Jump Rope/.test(optionLabel(x.options[0]))); state.sessions = []; const s = open980(id, at(8), [{ varUuid: U('jump-rope'), subUuid: null, sets: [], cardio: { elapsedMin: 5, ts: at(8, 10) } }]); rope[id] = stepStatus(s, P.steps[i], P).logged >= P.steps[i].sets; });
    return { row: n(main('seed-deca-2'), [v('chest-supported-tbar-row', 5)], 2, 5), raise: n(main('seed-deca-8'), [v('db-lateral', 6)], 2, 4), pull: n(main('seed-deca-2'), [v('standard-pulldown', 3), v('weighted-pull-up', 4)], 1, 7), pulldowns: n(main('seed-deca-2'), [v('standard-pulldown', 7)], 1, 7), slam: n(of('seed-athletic-power'), [v('med-ball-slam', 6)], 1, 4), rope }; });
  expect(r).toEqual({ row: '5/4 0/4', raise: '6/3 0/3', pull: '7/4 0/3', pulldowns: '7/4 0/3', slam: '6/3 0/3', rope: { 'seed-rope-conditioning': true, 'seed-rope-iron-hybrid': true } });
});

test('small numbers around a plan: its minutes after you add a drill, the next step in the rest bar, and an evening of stretches', async ({ page }) => {
  const r = await page.evaluate(() => { const mins = p => [estimatePlanMinutes(p), planEtaMinutes(p, 1, { warmup: true, cooldown: true }, { perSet: 2.5, perStep: 1 })], H = _deepClone(getPlan('seed-deca-5')), was = mins(H); H.steps.push({ id: 'x', sets: 3, options: [{ type: 'variation', uuid: U('resisted-jaw-opening') }] }); const more = mins(H).map((m, i) => m - was[i]);
    const done = (x, u = x.options[0].uuid) => ({ varUuid: u, subUuid: null, sets: Array.from({ length: x.sets }, () => ({ w: 60, r: 8, ts: at(8, 30) })) }), two = open980('seed-deca-2', at(8)), P = getActivePlan().steps, main = P.findIndex(x => !x.bookend); two.exercises = P.slice(main, main + 3).map(x => done(x)); clearPending();
    const bar = restBarNextExercise(U('kelso-shrug'), null).label, picker = stepLabelShort(getActivePlan().steps[currentPlanStepIndex(two, getActivePlan())]);
    state.sessions = []; const eve = getPlan('seed-deca-1'); eve.steps = eve.steps.filter(x => x.bookend === 'cooldown'); const s = open980('seed-deca-1', at(8)); s.exercises = eve.steps.slice(1).map(x => done(x)); const open = planExecutionSummary(s, getActivePlan()).complete; s.exercises.push(done(eve.steps[0]));
    return { more, same: bar === picker, bar, eve: [planTotalSets(eve), open, planExecutionSummary(s, getActivePlan()).complete] }; });
  expect(r.more[0]).toBeGreaterThanOrEqual(0); expect(r.more[0]).toBeLessThanOrEqual(15); expect(r.more[1]).toBeGreaterThan(0); expect(r.more[1]).toBeLessThan(10);
  expect(r).toMatchObject({ same: true, bar: 'Dumbbell Shrug', eve: [8, false, true] });
});

test('your pace comes from the newest fifteen workouts, and only those are worked through', async ({ page }) => {
  const r = await page.evaluate(() => { state.sessions = Array.from({ length: 40 }, (_, i) => ({ ...newSession(), planId: 'seed-deca-1', planRev: 1, date: new Date(Date.UTC(2026, 1, 1 + i % 28, 8 + (i > 27 ? 6 : 0))).toISOString(), endedAt: new Date(Date.UTC(2026, 1, 1 + i % 28, 9 + (i > 27 ? 6 : 0))).toISOString(), exercises: [sets('bb-flat-bench', 20)] }));
    let n = 0; const f = window.planStepAllocation; window.planStepAllocation = (...x) => { n++; return f(...x); }; const p = planPace(); window.planStepAllocation = f; return { n, of: p.n, perSet: p.perSet }; });
  expect(r).toEqual({ n: 15, of: 15, perSet: 3 });
});

test('a superset that is not saved yet is kept whole when the workout ends, by its button or by itself', async ({ page }) => {
  const draft = () => page.evaluate(() => { state.sessions = []; clearPending(); open980('seed-deca-5', at(8), [sets('gripper-crush', 1, at(8, 10))]); startExerciseFromSuggestion(U('toe-yoga')); const one = [{ w: '', r: '10', ts: at(8, 40) }], two = [{ w: '20', r: '12', ts: at(8, 50) }];
    pending.sets = one; pending.superset = { list: [{ varUuid: U('toe-yoga'), subUuid: null, sets: one }, { varUuid: U('bb-flat-bench'), subUuid: null, sets: two }], active: 0 }; savePending(); });
  const log = () => page.evaluate(() => ({ sets: state.sessions.map(s => s.exercises.map(x => x.sets.length + (x.supersetId ? ' together' : ''))), ended: !!state.sessions[0].endedAt, why: state.sessions[0].endReason, left: hasUnsavedSets() }));
  await draft(); await page.evaluate(() => { endWorkout(); }); await page.clock.runFor(500); await page.locator('.choice-backdrop.open .choice-btn', { hasText: 'Save sets & end' }).click(); await page.waitForFunction(() => state.sessions[0].endedAt);
  expect(await log(), 'by its button').toEqual({ sets: [['1', '1 together', '1 together']], ended: true, why: 'manual', left: false });
  await draft(); await page.clock.fastForward('25:00:00'); await page.evaluate(() => maybeAutoEndActive());
  expect(await log(), 'the next morning').toEqual({ sets: [['1', '1 together', '1 together']], ended: true, why: 'day-over', left: false });
});

// ---- what the sceptics of that review added
test('a logged exercise you open and close is no draft: nothing is saved twice, your own draft comes back, and a change you did not save is offered once more', async ({ page }) => {
  const r = await page.evaluate(async () => { const L = [sets('bb-flat-bench', 3, at(8, 30), 60), sets('plank', 2, at(8, 35), ''), sets('crunch', 2, at(8, 36), ''), { varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: 20, ts: at(8, 40) } }], s = open980('seed-deca-1', at(8), L), was = JSON.stringify(L); saveState();
    startExerciseFromSuggestion(U('db-shrug')); commitSetField(0, 'w', '20'); commitSetField(0, 'r', '10'); closeLogModal(); toasts.length = 0;
    const draft = () => [pending.varUuid === U('db-shrug'), (pending.sets || []).filter(x => x.r).length, (JSON.parse(localStorage.getItem(PENDING_KEY)) || {}).varUuid === U('db-shrug'), modalState.isEditing].join(' '), looked = [];
    for (const x of L) { editExisting(s.date, x.varUuid, null); const open = modalState.isEditing && pending.varUuid === x.varUuid; closeLogModal(); looked.push(open + ' ' + draft()); }
    const same = JSON.stringify(s.exercises) === was, said = toasts.length; editExisting(s.date, U('bb-flat-bench'), null); commitSetField(0, 'r', '5'); closeLogModal(); const kept = [s.exercises[0].sets[0].r, draft(), toasts.join('|')];
    [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Undo').click(); const again = [modalState.open, modalState.isEditing, pending.sets[0].r]; await saveSets(); return { looked, same, said, kept, again, after: [s.exercises[0].sets.map(x => x.r).join(), draft()] }; });
  expect(r).toEqual({ looked: Array(4).fill('true true 1 true false'), same: true, said: 0, kept: [10, 'true 1 true false', 'Your changes were not saved'], again: [true, true, 5], after: ['5,10,10', 'true 1 true false'] });
  // Clear on a correction gives it up, and an exercise started from it leaves the workout alone
  expect(await page.evaluate(async () => { const s = state.sessions[0], n = () => s.exercises.map(x => x.sets.length).join(); editExisting(s.date, U('bb-flat-bench'), null); doClearPending(); const clear = [modalState.open, pending.varUuid === U('db-shrug'), n()]; editExisting(s.date, U('bb-flat-bench'), null); startExerciseFromSuggestion(U('toe-yoga')); const start = [modalState.isEditing, pending.varUuid === U('toe-yoga'), n()]; closeLogModal(); clearPending(); return { clear, start }; })).toEqual({ clear: [false, true, '3,2,2,0'], start: [false, true, '3,2,2,0'] });
  // a superset you are in the middle of waits too, and a row you only added is no change
  expect(await page.evaluate(() => { const s = state.sessions[0], one = [{ w: '', r: '10', ts: at(8, 50) }], two = [{ w: '20', r: '12', ts: at(8, 51) }]; startExerciseFromSuggestion(U('toe-yoga')); pending.sets = one; pending.superset = { list: [{ varUuid: U('toe-yoga'), subUuid: null, sets: one }, { varUuid: U('bb-flat-bench'), subUuid: null, sets: two }], active: 0 }; renderModal(); closeLogModal(); const was = JSON.stringify(pending);
    toasts.length = 0; editExisting(s.date, U('bb-flat-bench'), null); const edit = [ssReady(), pending.sets.length]; document.getElementById('trk-add-set').click(); const row = pending.sets.length; closeLogModal(); const back = [JSON.stringify(pending) === was, toasts.length]; openLogModal(); back.push(ssReady()); closeLogModal(); clearPending(); modalState.supersetMode = false; return { edit, row, back }; })).toEqual({ edit: [false, 3], row: 4, back: [true, 0, true] });
  // the workout is forgotten, and the app opened the next morning: three sets stay three, also when an older version left the logged exercise in the sheet
  await page.evaluate(() => { const s = state.sessions[0]; editExisting(s.date, U('bb-flat-bench'), null); closeLogModal(); localStorage.setItem(PENDING_KEY, JSON.stringify({ varUuid: U('bb-flat-bench'), subUuid: null, sets: s.exercises[0].sets })); saveState(); });
  await page.clock.fastForward('25:00:00'); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => typeof keepDraft === 'function' && state.sessions.length === 1 && state.sessions[0].endedAt, null, { timeout: 15000 });
  expect(await page.evaluate(() => [state.sessions[0].exercises[0].sets.length, pending.varUuid])).toEqual([3, null]);
});

test('a workout that ends by itself: a correction made meanwhile on another device stays, unless it would cost sets the cloud has not seen', async ({ page }) => {
  const r = await page.evaluate(() => { const run = more => { state.sessions = []; state.cloudSync.lastPush = at(8, 12); const s = Object.assign(open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 10))]), { updatedAt: at(8, 10) }), cloud = _deepClone(syncPayload(state)), of = () => [state.sessions[0].exercises.map(x => x.sets.length).join('+'), state.sessions[0].exercises[0].sets[0].r, state.sessions[0].endedAt || null];
      if (more) s.exercises.push(sets('db-shrug', 2, at(8, 15))); _syncWas = syncText(); Object.assign(cloud.sessions[0], { updatedAt: at(8, 55) }).exercises[0].sets[0].r = 6; maybeAutoEndActive(); const here = of(); syncTake(cloud); const taken = of(); maybeAutoEndActive(); return { here, taken, then: of() }; }; return [run(false), run(true)]; });
  const end = m => `2026-03-10T08:${m}:00.000Z`; expect(r[0], 'all of it was in the cloud').toEqual({ here: ['3', 10, end(10)], taken: ['3', 6, null], then: ['3', 6, end(10)] }); expect(r[1], 'two sets were not').toEqual({ here: ['3+2', 10, end(15)], taken: ['3+2', 10, end(15)], then: ['3+2', 10, end(15)] });
});

test('a run logged hours after the workout: its length, the reports, the blood pressure and your pace count the time you trained', async ({ page }) => {
  const r = await page.evaluate(() => { const run = (h, m, min) => ({ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: min, ts: at(h, m) } }), two = open980(null, at(5), [run(5, 0, 30), run(8, 30, 30)]); two.endedAt = at(8, 30); const runs = trainedMin(two);
    state.sessions = []; state.plans.push({ id: 'pod1', name: 'Today', source: 'daily', dailyDate: '2026-03-10', rev: 1, steps: [{ id: 'a', sets: 13, load: 'moderate', desc: '', options: [{ type: 'variation', uuid: U('bb-flat-bench') }] }] });
    const s = open980('pod1', at(5), [...Array.from({ length: 13 }, (_, i) => sets('bb-flat-bench', 1, at(5, 5 * i)))]); s.exercises = [{ ...s.exercises[0], sets: s.exercises.flatMap(x => x.sets) }]; _eventLog.push({ ts: at(5, 58), level: 'info', msg: 'Workout heartbeat', detail: 'elapsed 58m · page visible' }); closeWorkout(s, 'auto-inactivity'); s.exercises.push(run(8, 50, 20)); countLate(s);
    const d = diagnosticsTrail().sessions[0]; return { runs, end: s.endedAt, pod: podOutcomes()[0].durationMin, diag: [d.durationMin, d.silentBeforeEndMin], lifts: Math.round(liftMin(s)), bp: [at(5, 50), at(7), at(8, 55)].map(x => bpAfterTraining(Date.parse(x))) }; });
  expect(r).toEqual({ runs: 30, end: '2026-03-10T08:50:00.000Z', pod: 80, diag: [80, null], lifts: 60, bp: [true, false, true] });
});

test('two runs on one day: the one you tap is the one you correct', async ({ page }) => {
  await page.evaluate(() => { const run = (h, min) => ({ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: min, ts: at(h) } }); const s = open980(null, at(7), [run(7, 20), run(8, 50)]); saveState(); navTo('tracker'); render(); });
  const rows = page.locator('.session-ex.cardio-ex[data-edit]'); await expect(rows).toHaveCount(2); await rows.nth(1).dispatchEvent('click');
  expect(await page.evaluate(() => { const was = pending.cardio.elapsedMin; pending.cardio.elapsedMin = '55'; saveCardio(); return [was, ...state.sessions[0].exercises.map(x => x.cardio.elapsedMin)]; })).toEqual([50, 20, 55]);
});

test('a stretch done first does not send you away from the bench after one set', async ({ page }) => {
  expect(await page.evaluate(() => { const s = open980('seed-push', at(8), [sets('wall-pec-stretch', 1, at(8, 5), ''), sets('bb-flat-bench', 1, at(8, 10))]); s.bookends = { warmup: false, cooldown: true }; const P = getActivePlan(), i = currentPlanStepIndex(s, P); return [P.steps.some(x => x.bookend === 'cooldown' && stepStatus(s, x, P).logged > 0), optionMatchesVar(P.steps[i].options[0], U('bb-flat-bench'))]; })).toEqual([true, true]);
});

test('the grade follows a set you correct, an exercise you delete and its return, and a run keeps the workout open', async ({ page }) => {
  const r = await page.evaluate(async () => { const s = open980('seed-deca-1', at(7), [sets('bb-flat-bench', 3, at(7, 10), 600), sets('db-shrug', 3, at(7, 20), 30)]); maybeAutoEndActive(); const right = () => s.finalScore.points === computeWorkoutScore(s).points, out = [right()];
    editExisting(s.date, U('bb-flat-bench'), null); [0, 1, 2].forEach(i => commitSetField(i, 'w', '60')); await saveSets(); out.push(right()); removeExerciseFrom(s, U('db-shrug'), null); out.push(right()); restoreFromTrash(trashList()[0].id); out.push(right(), s.exercises.length);
    state.sessions = []; const run = open980(null, at(8), [{ varUuid: U('outdoor-run'), subUuid: null, sets: [], cardio: { elapsedMin: 45, ts: at(8, 45) } }]); return { out, open: shouldAutoEnd(run), last: new Date(lastSetTs(run)).toISOString() }; });
  expect(r).toEqual({ out: [true, true, true, true, 2], open: false, last: '2026-03-10T08:45:00.000Z' });
});

test('the clock of the replay never runs back on a day at home, and an ordinary workout keeps its own', async ({ page }) => {
  const r = await page.evaluate(() => { const part = (h, id) => Array.from({ length: 9 }, (_, i) => sets(id, 1, at(h, 5 * i))), s = open980('seed-deca-5', at(8), [...part(8, 'gripper-crush'), ...part(12, 'toe-yoga'), ...part(17, 'marble-pickup'), ...part(20, 'short-foot')]); s.endedAt = at(20, 45);
    const sec = x => x.split(':').reduce((n, q) => n * 60 + +q, 0), clock = (q, o) => buildWorkoutTimelapse(q, o).frames.filter(f => f.elapsedLabel).map(f => sec(f.elapsedLabel)), up = L => L.every((x, i) => !i || x >= L[i - 1]), home = clock(s, { photos: [{ elapsedMs: 6 * 3600e3, img: null }] }), gym = clock({ ...s, planId: null });
    return { up: up(home), end: home[home.length - 1] / 60, gym: gym[gym.length - 1] / 60 }; });
  expect(r).toEqual({ up: true, end: 160, gym: 760 });
});

test('the end of a gym day: finishers you did are not offered again, and a lift one set short does not stand between two stretches', async ({ page }) => {
  const r = await page.evaluate(() => { const s = open980('seed-deca-1', at(8)), P = () => getActivePlan().steps, done = (x, n = x.sets) => ({ varUuid: x.options[0].uuid, subUuid: null, sets: Array.from({ length: n }, () => ({ w: 60, r: 8, ts: at(8, 30) })) }), main = P().filter(x => !x.bookend), rest = P().filter(x => x.bookend === 'cooldown');
    s.exercises = main.map((x, i) => done(x, i === 1 ? 1 : x.sets)); const next = () => P()[currentPlanStepIndex(s, getActivePlan())], before = next() === main[1] || next().id === main[1].id; s.exercises.push(done(rest[0])); const then = next().id === rest[1].id; s.exercises.push(...rest.slice(1).map(x => done(x))); const all = currentPlanStepIndex(s, getActivePlan()) === P().length;
    s.finishers = [{ head: 'rectus-abdominis', sets: 2, at: at(8, 31) }]; const said = () => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); showPlanCompleteDialog(); return document.querySelector('.choice-msg').textContent.includes('Optional finishers'); }, open = said(); s.exercises.push({ ...sets('cable-crunch', 0), varUuid: [...VAR_INDEX.keys()].find(u => optionMatchesVar(P().find(x => x.bookend === 'finisher').options[0], u) && !s.exercises.some(e => e.varUuid === u)), sets: Array.from({ length: 2 }, () => ({ w: 30, r: 10, ts: at(8, 58) })) });
    return { before, then, all, open, done: said() }; });
  expect(r).toEqual({ before: true, then: true, all: true, open: true, done: false });
});

test('core work done early, with the app’s own cool-down on, sends you from no lift to the stretches', async ({ page }) => {
  const r = await page.evaluate(() => { const s = open980('seed-legs', at(8), [], { bookends: { warmup: false, cooldown: true } }), next = () => { const P = getActivePlan(), i = currentPlanStepIndex(s, P); return i < P.steps.length ? optionLabel(P.steps[i].options[0]) : 'done'; }, add = (id, n, m) => { const L = sets(id, n, at(8, m)), e = s.exercises.find(x => x.varUuid === U(id)); if (e) e.sets.push(...L.sets); else s.exercises.push(L); };
    add('plank', 2, 1); add('bb-back-squat', 4, 5); add('standard-leg-press', 3, 10); add('lying-leg-curl', 3, 15); add('standard-leg-ext', 3, 20); add('bb-hip-thrust', 3, 25); const out = [next()]; for (let k = 1; k <= 4; k++) { add('standing-calf', 1, 30 + k); out.push(next()); } return out; });
  expect(new Set(r.slice(0, 4)).size, 'the calf raise stays next until its fourth set').toBe(1); expect(r[0]).toContain('Calf'); expect(r[4]).toContain('tretch');
});

test('two rows in a plan with two row steps: the times, the order and the replay put each under its own step', async ({ page }) => {
  const r = await page.evaluate(() => { const row = { type: 'movement', familyId: VAR_INDEX.get(U('bb-bent-row')).family.id }, P = { id: 'p980', name: 'Rows', rev: 1, steps: [{ id: 'a', sets: 3, load: 'heavy', desc: '', options: [row] }, { id: 'b', sets: 3, load: 'moderate', desc: '', options: [row] }] }, ids = [...VAR_INDEX.values()].filter(v => v.family.id === row.familyId && exMode(v.variation.uuid).mode === 'standard').slice(0, 2).map(v => v.variation.id);
    state.plans.push(P); const s = open980('p980', at(8), ids.map((id, i) => sets(id, 3, at(8, 10 + 20 * i)))); s.endedAt = at(8, 40); const d = computePlanExecutionDetail(s, getPlan('p980')), f = buildWorkoutTimelapse(s, { chapters: ['plan'] }).frames.map(x => x.panels && x.panels.plan || x.plan).filter(Boolean).pop();
    return { seq: d.seq.map(x => x.stepIdx), used: d.stepStats.map(x => x.used.length), replay: f && f.steps.map(x => x.logged) }; });
  expect(r).toEqual({ seq: [0, 1], used: [1, 1], replay: [3, 3] });
});

test('Revert outlasts the next sync, and the table of lifts stands last in the brief', async ({ page }) => {
  const r = await page.evaluate(() => { const P = () => getPlan('seed-deca-1'), sets0 = P().steps[0].sets; P().steps[0].sets = 9; P().draftAt = at(8, 50); const cloud = _deepClone(P()); revertPlanToCommitted(P()); applyImport({ sessions: [], plans: [cloud] }, 'merge', true);
    const s = open980('seed-deca-1', at(8), [sets('bb-flat-bench', 3, at(8, 30))]); s.endedAt = at(8, 30); const md = buildMorningBriefMd(buildMorningBrief()), i = h => md.indexOf('\n## ' + h); return { kept: P().steps[0].sets === sets0, order: [i('Muscle balance') > 0, i('Lifts trained') > i('Muscle balance'), i('Writing the brief') > i('Lifts trained')] }; });
  expect(r).toEqual({ kept: true, order: [true, true, true] });
});
