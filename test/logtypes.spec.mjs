// feat 911 — how an exercise is logged: the right kind of set for each exercise, sets instead of the cardio form for jumps and
// sleds, and distance counted in steps with an estimate in metres from your height and the kind of movement.
import { test, expect } from '@playwright/test';
test.use({ locale: 'en-CA' });   // metric, so a step prints in cm and a distance in m

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof exMode === 'function' && typeof distConverter === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => {
    window.U = id => [...VAR_INDEX.entries()].find(([, i]) => i.variation.id === id)[0];
    window.openEx = id => { closeLogModal(); clearPending(); startExerciseFromSuggestion(U(id)); };
    state.studyNudge = false; state.readonly = false; state.unit = 'lb'; state.alwaysConfirm = false; state.profile.heightCm = 180; delete state.distUnit; state.stepLen = {};
    state.workoutControls.onScreenNumpad = false;   // plain inputs: this spec is about what is stored, numberentry.spec covers the number pad
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), exercises: [] }]; saveState(); currentPage = 'workout'; render();
  });
});
const SHEET = 450;   // the app swallows a real tap on a sheet younger than 400 ms (the ghost-tap guard, feat 553), so wait before tapping in one
const sheet = page => page.evaluate(() => ({ bout: !!document.querySelector('.cardio-form'), head: [...document.querySelectorAll('.set-header > div')].map(x => x.textContent.trim()).filter(Boolean),
  weight: !!document.querySelector('#trk-sets-container [data-field="w"]'), locked: (document.querySelector('#trk-sets-container [data-field="r"]') || {}).disabled, save: document.getElementById('trk-save-btn').textContent }));

test('each exercise is logged the way it is done, and nothing in the table points at a missing exercise', async ({ page }) => {
  const r = await page.evaluate(() => { const by = {}, ids = new Set();
    for (const [u, i] of VAR_INDEX) { ids.add(i.variation.id); const M = exMode(u); by[i.family.id + '/' + i.variation.id] = isCardioVar(u) ? 'bout' : M.mode + (M.load ? '/' + M.load : '') + (M.du === 'st' ? ', steps' : ''); }
    const fam = (f, want) => FAMILIES.find(x => x.id === f).variations.filter(v => isCardioVar(v.uuid) !== want).map(v => v.id);
    return { by, missing: Object.keys(LOG_AS).filter(id => !ids.has(id)), kinds: Object.values(LOG_AS).filter(k => !LOG_KINDS[k]),
      bouts: ['treadmill', 'rower', 'bike', 'elliptical', 'outdoor-cardio', 'boxing-bag', 'jump-rope-skills'].flatMap(f => fam(f, true)), sets: ['plyometrics', 'plyo-advanced'].flatMap(f => fam(f, false)) }; });
  expect(r.missing).toEqual([]); expect(r.kinds).toEqual([]);
  expect(r.bouts, 'machines, runs, bag work and skipping are still one bout').toEqual([]); expect(r.sets, 'no jump or throw is a bout').toEqual([]);
  const want = {
    'foam-rolling/foam-quads': 'time/none', 'mobility-system/ms-quad-smash': 'time/none', 'breathing/box-breathing': 'time/none', 'benchmark-wods/fran': 'time/none', 'conditioning/battle-ropes': 'time/none',
    'core-stability/plank': 'time', 'climbing/hangboard-dead-hang': 'time', 'kettlebell-specific/kb-prying-goblet': 'time',
    'mobility-warmup/leg-swings': 'bodyweight/none', 'trx-work/trx-row': 'bodyweight/none', 'pilates-mat/pilates-teaser': 'bodyweight/none', 'plyometrics/box-jump': 'bodyweight/none', 'conditioning/burpee': 'bodyweight/none',
    'obliques/side-plank-reach': 'bodyweight/none', 'pull-up/band-assisted-pull-up': 'bodyweight/none',
    'push-ups/scorpion-push-up': 'bodyweight/vest', 'leg-curl/glute-ham-raise': 'bodyweight/vest', 'plyo-advanced/clap-push-up': 'bodyweight/vest', 'calf-raise/single-leg-calf': 'bodyweight/vest',
    'bicep-curl/waiter-curl': 'standard', 'toe-training/big-toe-press': 'standard', 'calf-raise/farmers-calf-raise': 'standard', 'kettlebell-specific/kb-plank-drag': 'standard', 'plyometrics/db-jump-squat': 'standard', 'plyo-advanced/medicine-ball-slam': 'standard',
    'equipment-hacks/cable-rope-climb': 'time', 'conditioning/mountain-climbers': 'time/none', 'corrective/jefferson-curl': 'standard',
    'movement-flow/duck-walk': 'distance', 'loaded-carries/farmers-walk': 'distance', 'conditioning/sled-push': 'distance', 'kettlebell-specific/kb-rack-walk': 'distance', 'plyometrics/bounds': 'distance/none',
    'lunge/walking-lunge': 'distance, steps', 'tibialis/toe-walk': 'distance, steps', 'movement-flow/bear-crawl': 'distance/none, steps', 'gymnastics-core/handstand-walk': 'distance/none, steps',
    'conditioning/jump-rope': 'bout', 'climbing/bouldering-indoor': 'bout',
  };
  for (const [k, w] of Object.entries(want)) expect(r.by[k], k).toBe(w);
});

test('where there is nothing to load, no weight is asked for: a foam roll is timed, leg swings are counted, a box jump is a set', async ({ page }) => {
  await page.evaluate(() => openEx('foam-quads'));
  expect(await sheet(page)).toMatchObject({ bout: false, head: ['Set', 'BW', 'Time'], weight: false, locked: false });
  await page.fill('#trk-sets-container [data-field="r"]', '1:30'); expect(await page.evaluate(() => [pending.sets[0].r, isSetValid(pending.sets[0]), document.getElementById('trk-save-btn').disabled])).toEqual([90, true, false]);
  await page.evaluate(() => openEx('leg-swings')); expect(await sheet(page)).toMatchObject({ head: ['Set', 'BW', 'Reps'], weight: false, locked: false });
  await page.evaluate(() => openEx('box-jump')); expect(await sheet(page)).toMatchObject({ bout: false, head: ['Set', 'BW', 'Reps'], weight: false });
  await page.fill('#trk-sets-container [data-field="r"]', '5'); await page.evaluate(() => { saveSets(); });
  expect(await page.evaluate(() => state.sessions[0].exercises.map(e => [VAR_INDEX.get(e.varUuid).variation.id, !!e.cardio, e.sets.map(x => x.r)]))).toEqual([['box-jump', false, [5]]]);
  await page.evaluate(() => openEx('bouldering-indoor')); expect((await sheet(page)).bout).toBe(true);
  await page.evaluate(() => openEx('sled-push')); expect(await sheet(page), 'and the Save button says what it saves').toMatchObject({ bout: false, weight: true, locked: false, save: '💾 Save Sets' });
});

test('a bout logged before this change still opens, and saves, as the bout it is', async ({ page }) => {
  const r = await page.evaluate(() => { const u = U('box-jump'), d = state.sessions[0].date; state.sessions[0].exercises = [{ varUuid: u, subUuid: null, sets: [], cardio: { elapsedMin: 10 } }];
    _editExistingNow(d, u, null); const form = !!document.querySelector('.cardio-form'); pending.cardio.elapsedMin = '12'; saveCardio();
    return { form, kept: state.sessions[0].exercises.map(e => [e.cardio && e.cardio.elapsedMin, e.sets.length]) }; });
  expect(r).toEqual({ form: true, kept: [[12, 0]] });
});

test('a distance can be counted in steps: no weight needed, the unit stays on the set, and the steps come with a distance', async ({ page }) => {
  await page.evaluate(() => openEx('duck-walk'));
  expect(await sheet(page)).toMatchObject({ head: ['Set', 'Weight', 'Metres ▾'], weight: true, locked: false });
  await expect(page.locator('.ex-mode-hint')).toContainText('A step here is about 31 cm for your height');
  await page.locator('#trk-dist-unit').click(); await page.waitForTimeout(SHEET); await page.locator('.choice-btn', { hasText: 'Steps' }).click();
  await expect(page.locator('#trk-dist-unit')).toHaveText('Steps ▾');
  await page.fill('#trk-sets-container [data-field="r"]', '20'); await page.evaluate(() => renderModal());
  expect(await page.evaluate(() => [pending.sets[0].u, isSetValid(pending.sets[0]), document.querySelector('.set-chip').textContent])).toEqual(['st', true, '120 steps≈ 6 m']);
  await page.evaluate(() => { saveSets(); });
  expect(await page.evaluate(() => state.sessions[0].exercises[0].sets.map(x => [x.w, x.r, x.u]))).toEqual([['', 20, 'st']]);
  await page.evaluate(() => openEx('farmers-walk')); await expect(page.locator('#trk-dist-unit'), 'a carry starts in the unit you last chose').toHaveText('Steps ▾');
  await page.evaluate(() => { delete state.distUnit; openEx('walking-lunge'); }); await expect(page.locator('#trk-dist-unit'), 'a lunge starts in steps').toHaveText('Steps ▾');
});

test('sets in steps and sets in metres compare, whichever unit the exercise is shown in', async ({ page }) => {
  const r = await page.evaluate(() => { const u = U('duck-walk'), day = n => new Date(Date.now() - n * 864e5).toISOString();
    state.sessions = [{ id: 'a', date: day(9), exercises: [{ varUuid: u, subUuid: null, sets: [{ w: '', r: 6.2, u: 'm' }] }] }, { id: 'b', date: day(2), exercises: [{ varUuid: u, subUuid: null, sets: [{ w: '', r: 30, u: 'st' }] }] }];
    const inSteps = getHistoryByKey(u, null).map(h => [h.topSet.r, h.topSet.u]), up = getOverloadScore(u, null, { w: null, r: 33 }, day(0)).level;
    state.sessions[1].exercises[0].sets.push({ w: '', r: 9, u: 'm' });   // the last set was measured, so the exercise shows in metres now
    const inMetres = getHistoryByKey(u, null).map(h => h.sets.map(x => [x.r, x.u]));
    const w = U('farmers-walk'), l = U('walking-lunge'); state.sessions = [{ id: 'c', date: day(3), exercises: [{ varUuid: w, subUuid: null, sets: [{ w: 100, r: 40 }] }, { varUuid: l, subUuid: null, sets: [{ w: '', r: 24 }] }] }];
    return { inSteps, up, inMetres, old: [getHistoryByKey(w, null)[0].topSet, getHistoryByKey(l, null)[0].topSet].map(x => [x.r, x.u]) }; });
  expect(r.inSteps).toEqual([[30, 'st'], [20, 'st']]); expect(r.up, '33 steps beats 30').toBe('pr');
  expect(r.inMetres).toEqual([[[9.3, 'm'], [9, 'm']], [[6.2, 'm']]]);
  expect(r.old, 'a set from before the units: a carry was in metres, a walking lunge was counted').toEqual([[40, 'm'], [24, 'st']]);
});

test('a step is sized by your height and the kind of movement, or by your own measurement', async ({ page }) => {
  const len = () => page.evaluate(() => ['duck-walk', 'bear-crawl', 'walking-lunge', 'farmers-walk', 'sled-push', 'kb-rack-walk'].map(id => stepLen(U(id))));
  expect(await len()).toEqual([0.31, 0.36, 0.9, 0.54, 0.59, 0.63]);
  await page.evaluate(() => { state.profile.heightCm = null; }); expect((await len())[2], 'no height yet: a typical 170 cm').toBe(0.85);
  await page.evaluate(() => { state.profile.heightCm = 180; openEx('farmers-walk'); });
  const set = async txt => { await page.locator('#trk-dist-unit').click(); await page.waitForTimeout(SHEET); await page.locator('.choice-btn', { hasText: 'Set my step length' }).click(); await page.waitForTimeout(SHEET); await page.fill('.choice-input', txt); await page.locator('[data-pd="ok"]').click(); await page.waitForTimeout(300); };
  await set('15 2000'); expect(await page.evaluate(() => [stepLen(pending.varUuid), document.getElementById('trk-toast').textContent])).toEqual([0.54, 'A step is between 5 cm and 3 m. Type the distance in metres, then the steps, like 15 22.']);
  await set('15 22'); expect(await page.evaluate(() => stepLen(pending.varUuid))).toBe(0.682); await expect(page.locator('.ex-mode-hint')).toContainText('68 cm, as you set it');
  await set('60'); expect(await page.evaluate(() => stepLen(pending.varUuid)), 'one number is centimetres').toBe(0.6);
  await page.locator('#trk-dist-unit').click(); await page.waitForTimeout(SHEET); await page.locator('.choice-btn', { hasText: 'Use the estimate again' }).click(); expect(await page.evaluate(() => stepLen(pending.varUuid))).toBe(0.54);
});

test('editing a logged exercise keeps each set\'s unit and effort rating', async ({ page }) => {
  const r = await page.evaluate(() => { const u = U('farmers-walk'), b = [...VAR_INDEX.keys()].find(k => exMode(k).mode === 'standard'), d = state.sessions[0].date;
    state.sessions[0].exercises = [{ varUuid: u, subUuid: null, sets: [{ w: 100, r: 40, ts: d }] }, { varUuid: b, subUuid: null, sets: [{ w: 100, r: 5, rpe: 8, ts: d }] }];
    _editExistingNow(d, b, null); const rpe = pending.sets[0].rpe; saveSets(); _editExistingNow(d, u, null); const unit = pending.sets[0].u; saveSets();
    return { rpe, unit, stored: state.sessions[0].exercises.map(e => e.sets.map(x => [x.r, x.rpe, x.u])) }; });
  expect(r).toEqual({ rpe: 8, unit: 'm', stored: [[[40, undefined, 'm']], [[5, 8, undefined]]] });
});

test('jumps and throws logged as sets count as power, and a carry says how far', async ({ page }) => {
  const r = await page.evaluate(() => { const u = U('farmers-walk'); state.distUnit = 'st';
    return { box: _varDimWeights(U('box-jump'), 5, 'bodyweight'), run: _varDimWeights(FAMILIES.find(f => f.id === 'treadmill').variations[0].uuid, 0, 'standard'),
      said: coachSetSpoken(u, 100, 40), txt: [fmtSetFor(u, 100, 40), fmtSetFor(u, 0, 1, 'st'), fmtSetFor(u, 100, 30, 'm')], score: [setScorer(u)(100, 40), setScorer(U('bear-crawl'))('', 30)] }; });
  expect(r).toEqual({ box: { power: 1 }, run: { endurance: 1 }, said: '100 for 40 steps', txt: ['100×40 steps', '1 step', '100×30 m'], score: [4000, 30] });
});
