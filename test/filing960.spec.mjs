import { test, expect } from '@playwright/test';
// feat 960 - doubles joined with all that was logged under them, the muscles compared like with like, links grouped by where an
// exercise comes from, and time instead of reps for whoever never counted them. All data here is made up.
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof joinCopies === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u)); if (!e) throw new Error('no exercise ' + id); return e[0]; }; window.N = u => VAR_INDEX.get(u).family.id + '/' + VAR_INDEX.get(u).variation.id;
    window.day = d => new Date(Date.now() - d * 864e5).toISOString(); window.PAIRS = VAR_DUP_RECONCILE.filter(p => VAR_INDEX.get(p.keep) && VAR_INDEX.get(p.drop)); });
});

test('what was logged under a double moves to the exercise it doubles: workouts, notes, videos, favourites, plans', async ({ page }) => {
  const r = await page.evaluate(() => { const own = PAIRS.filter(p => !p.solo), solo = PAIRS.find(p => p.solo), A = own[3], B = own[8], C = own[9], D = own[5], st = i => new Date(Date.UTC(2026, 0, 1 + i, 12)).toISOString();
    state.sessions = own.map((p, i) => ({ date: st(i), updatedAt: st(i), exercises: [{ varUuid: p.drop, subUuid: null, sets: [{ w: 10 + i, r: 5, ts: st(i) }] }] }));
    state.sessions.push({ date: st(300), updatedAt: st(300), exercises: [{ varUuid: D.drop, subUuid: null, sets: [{ w: 1, r: 1 }] }, { varUuid: D.keep, subUuid: null, sets: [{ w: 2, r: 2 }] }] }, { date: st(301), updatedAt: st(301), exercises: [{ varUuid: solo.drop, subUuid: null, sets: [{ w: 3, r: 3 }] }] });
    state.exerciseNotes = { [A.drop]: { text: 'old note', updatedAt: '2026-02-01' }, [keptVar(A.drop)]: { text: 'new note', updatedAt: '2026-01-01' } }; state.favoriteVars = { [B.drop]: true };
    state.exerciseMedia = { [C.drop]: [{ url: 'https://example.com/a' }], [keptVar(C.drop)]: [{ url: 'https://example.com/a' }, { url: 'https://example.com/b' }] };
    state.plans = [{ id: 'p1', name: 'x', steps: [{ sets: 3, options: [{ type: 'variation', uuid: A.drop }, { type: 'variation', uuid: keptVar(A.drop) }] }], rev: 1, revisions: [] }]; ensurePlanRevisioned(state.plans[0]);
    const sum = () => state.sessions.flatMap(s => s.exercises).flatMap(x => x.sets).reduce((a, q) => a + q.w * q.r, 0), n = sum(), stamps = JSON.stringify(state.sessions.map(s => s.updatedAt)), first = joinCopies(), again = joinCopies(), all = state.sessions.flatMap(s => s.exercises);
    return { moved: first > own.length, again, kept: sum() === n, stamps: stamps === JSON.stringify(state.sessions.map(s => s.updatedAt)), left: all.filter(x => _KEPT.has(x.varUuid)).length, solo: all.filter(x => x.varUuid === solo.drop).length, was: all[0].was === own[0].drop && all[0].varUuid === keptVar(own[0].drop),
      note: state.exerciseNotes[keptVar(A.drop)], notes: Object.keys(state.exerciseNotes).length, fav: Object.keys(state.favoriteVars), wantFav: [standIn(B.drop)], media: state.exerciseMedia[keptVar(C.drop)].map(m => m.url), steps: state.plans[0].steps[0].options.map(o => o.uuid), wantSteps: [standIn(A.drop)], dirty: planIsDirty(state.plans[0]) }; });
  expect(r.moved).toBe(true); expect(r.again, 'once is enough').toBe(0); expect(r.kept, 'every set is still there').toBe(true); expect(r.stamps, 'a join is no edit: an old copy must not win a sync').toBe(true); expect(r.left, 'only the workout that held both keeps them apart').toBe(1); expect(r.solo, 'an entry that was several exercises keeps its history').toBe(1); expect(r.was).toBe(true);
  expect(r.note).toEqual({ text: 'new note\nold note', updatedAt: '2026-02-01' }); expect(r.notes).toBe(1); expect(r.fav).toEqual(r.wantFav); expect(r.media).toEqual(['https://example.com/a', 'https://example.com/b']); expect(r.steps).toEqual(r.wantSteps); expect(r.dirty, 'the plan does not count as changed').toBe(false);
});

test('a device on the old version keeps sending doubles, and an old backup holds them: they join on arrival', async ({ page }) => {
  const r = await page.evaluate(() => { const p = PAIRS.find(x => !x.solo && !_KEPT.has(x.keep)), old = { savedAt: day(1), sessions: [{ date: day(9), updatedAt: day(1), exercises: [{ varUuid: p.drop, subUuid: null, sets: [{ w: 50, r: 5, ts: day(9) }] }] }] }, copy = () => JSON.parse(JSON.stringify(old)), ids = () => state.sessions.flatMap(s => s.exercises.map(x => x.varUuid)), out = [];
    state.sessions = [{ date: day(5), updatedAt: day(5), exercises: [{ varUuid: p.keep, subUuid: null, sets: [{ w: 40, r: 5, ts: day(5) }] }] }]; applyImport(copy(), 'merge'); out.push(ids()); applyImport(copy(), 'merge'); out.push(ids()); applyImport(copy(), 'overwrite'); out.push(ids());
    const T = { deletedAt: day(0) }; return { out, keep: p.keep, name: oldNames(p.keep).includes(VAR_INDEX.get(p.drop).variation.title), plans: SEED_PLANS.flatMap(q => q.steps.flatMap(s => (s.options || []).filter(o => o.uuid && isSuppressedVar(o.uuid)).map(() => q.id))), chain: [...VAR_INDEX.keys()].filter(u => isSuppressedVar(standIn(u))).length }; });
  expect(r.out).toEqual([[r.keep, r.keep], [r.keep, r.keep], [r.keep]]); expect(r.name, 'the double\'s own name still finds it').toBe(true); expect(r.plans, 'no built-in plan names a hidden exercise').toEqual([]); expect(r.chain).toBe(0);
});

test('an exercise that is timed now stays in reps for whoever counted them', async ({ page }) => {
  const r = await page.evaluate(() => { const L = ['mountain-climbers', 'mace-shovels', 'finger-extension-band'], ex = (id, sets) => ({ varUuid: U(id), subUuid: null, sets }), at = S => { state.sessions = S; joinCopies(); return L.map(id => { const m = exMode(U(id)); return m.mode + ' ' + (m.load || 'weight'); }); }, W = (d, ...e) => [{ date: day(d), exercises: e }];
    const old = () => JSON.parse(JSON.stringify({ sessions: W(20, ex('mace-shovels', [{ w: 10, r: 20, ts: day(20) }])) })), after = mode => { state.sessions = []; applyImport(old(), mode); return exMode(U('mace-shovels')).mode; };
    return { fresh: at([]), counted: at(W(3, ex('mountain-climbers', [{ w: '', r: 40, ts: day(3) }]), ex('mace-shovels', [{ w: 10, r: 20, ts: day(3) }]), ex('finger-extension-band', [{ w: 5, r: 20, ts: day(3) }]))),
      rounds: at(W(3, ex('mountain-climbers', [{ w: '', r: 40, ts: day(3), hiit: true }]))), noWeight: at(W(3, ex('finger-extension-band', [{ w: '', r: 20, ts: day(3) }]))), timed: at(W(9, ex('mountain-climbers', [{ w: '', r: 40, ts: day(9), u: 's' }]))), merge: after('merge'), over: after('overwrite') }; });
  const now = ['time none', 'time weight', 'bodyweight none'];
  expect(r.fresh).toEqual(now); expect(r.counted, 'forty climbers are never read as forty seconds, and a weight you typed keeps its field').toEqual(['bodyweight none', 'standard weight', 'standard weight']); expect(r.rounds, 'the interval timer always wrote seconds').toEqual(now); expect(r.noWeight).toEqual(now);
  expect(r.timed, 'a set that says it is a time').toEqual(now); expect(r.merge).toBe('standard'); expect(r.over).toBe('standard');
});

test('a time says it is one: typed, saved, corrected, exported and brought back, it never turns into reps, nor reps into a time', async ({ page }) => {
  const r = await page.evaluate(async () => { state.alwaysConfirm = false; const out = {}, jj = U('jumping-jacks'), sh = U('sledgehammer-swings'), wait = ms => new Promise(f => setTimeout(f, ms));
    const log = async (u, sets) => { openLogModal(); startExerciseFromSuggestion(u); sets.forEach(([w, x]) => { let i = pending.sets.findIndex(q => q.r === '' || q.r == null); if (i < 0) { pending.sets.push({ w: '', r: '' }); i = pending.sets.length - 1; } if (w !== '') commitSetField(i, 'w', w); commitSetField(i, 'r', String(x)); }); await saveSets(); closeLogModal(); };
    const say = u => { joinCopies(); return state.sessions.flatMap(s => s.exercises.filter(x => x.varUuid === u).flatMap(x => x.sets.map(q => fmtSetFor(u, q.w, q.r, q.u)))).join(' '); }, copy = x => JSON.parse(JSON.stringify(x)), old = r => ({ date: day(20), updatedAt: day(20), exercises: [{ varUuid: jj, subUuid: null, sets: [{ w: '', r, ts: day(20) }] }] });
    // whoever never did it: times, also through the file that holds only the workouts, and on a phone that knows nothing
    state.sessions = []; joinCopies(); await log(jj, [['', '40'], ['', '1:10']]); await log(sh, [[10, '45']]); out.times = [say(jj), say(sh)]; const file = copy(dataCats().find(c => c.key === 'workouts').json());
    applyImport(copy(file), 'overwrite'); out.over = [say(jj), say(sh)]; state.sessions = []; joinCopies(); applyImport(copy(file), 'merge'); out.fresh = [say(jj), say(sh)];
    // whoever counted: the first workout deleted, or corrected, leaves the later ones as they were
    state.sessions = [old(30)]; joinCopies(); await log(jj, [['', '35']]); removeExerciseFrom(state.sessions.find(s => s.exercises[0].sets[0].r === 30), jj, null); out.deleted = say(jj);
    state.sessions = [old(50)]; joinCopies(); editExisting(state.sessions[0].date, jj, null); await wait(200); commitSetField(0, 'r', '60'); await saveSets(); closeLogModal(); out.corrected = say(jj);
    // reps typed before the update and not saved yet
    state.sessions = []; pending = { varUuid: jj, subUuid: null, sets: [{ w: '', r: 30, ts: day(0) }, { w: '', r: '' }] }; joinCopies(); openLogModal(); await saveSets(); closeLogModal(); out.open = say(jj);
    // rounds of the interval timer stay rounds when the workout is edited
    state.sessions = [{ date: day(9), updatedAt: day(9), exercises: [{ varUuid: jj, subUuid: null, sets: [20, 21].map(x => ({ w: '', r: x, ts: day(9), hiit: true })) }] }]; joinCopies(); editExisting(state.sessions[0].date, jj, null); await wait(200); commitSetField(0, 'r', '25'); await saveSets(); closeLogModal(); out.rounds = say(jj);
    // a time from another device on an exercise you count: shown as a time, never compared with your reps
    state.sessions = [old(30), { date: day(2), updatedAt: day(2), exercises: [{ varUuid: jj, subUuid: null, sets: [{ w: '', r: 90, ts: day(2), u: 's' }] }] }]; out.both = say(jj); out.history = getHistoryByKey(jj, null).length; return out; });
  expect(r.times).toEqual(['0:40 1:10', '10×0:45']); expect(r.over).toEqual(r.times); expect(r.fresh).toEqual(r.times); expect(r.deleted).toBe('BW×35'); expect(r.corrected).toBe('BW×60'); expect(r.open).toBe('BW×30'); expect(r.rounds).toBe('0:25 0:21'); expect(r.both).toBe('BW×30 1:30'); expect(r.history).toBe(1);
});

test('seconds are no reps and no volume, and every list says a time as a time', async ({ page }) => {
  const r = await page.evaluate(() => { const sh = U('sledgehammer-swings'), bench = U('bb-flat-bench'), s = { id: 's1', date: day(1), updatedAt: day(1), endedAt: day(0.96), exercises: [{ varUuid: sh, subUuid: null, sets: [{ w: 10, r: 90, ts: day(1), u: 's' }] }, { varUuid: bench, subUuid: null, sets: [{ w: 100, r: 5, ts: day(0.99) }] }] };
    state.unit = 'lb'; state.sessions = [s]; joinCopies(); pending = { varUuid: sh, subUuid: null, sets: [{ w: '', r: '' }] }; const csv = csvWorkouts(), row = csv.find(l => l.join().includes('Sledgehammer')), at = k => row[csv[0].indexOf(k)];
    return { volume: s.exercises.map(exerciseVolume), tonnage: sessionTonnage(s), stats: computeSessionStats(s), strava: stravaDescriptionFor(s), csv: [at('reps'), at('e1RM'), at('seconds')], count: _repCountTarget(), clock: timedDrill(sh), hold: timedDrill(U('plank')) }; });
  expect(r.volume).toEqual([0, 500]); expect(r.tonnage).toBe(500); expect(r.stats.totalReps).toBe(5); expect(r.strava).toContain('10×1:30'); expect(r.strava).not.toMatch(/× ?90/); expect(r.csv).toEqual(['', '', 90]); expect(r.count, 'nobody counts seconds out loud as reps').toBe(-1); expect(r.clock).toBe(true); expect(r.hold).toBe(false);
});

test('a step for a muscle offers the exercises that train it', async ({ page }) => {
  const r = await page.evaluate(() => { const hit = (id, level, m, sec) => varHitsMuscle(U(id), m, level, !!sec), all = [...VAR_INDEX.keys()].filter(u => !isSuppressedVar(u)), count = (level, m, sec) => all.filter(u => varHitsMuscle(u, m, level, !!sec)).length;
    const bad = [], known = new Set(Object.keys(MUSCLE_INDEX)); all.forEach(u => { const c = muscleContribForVar(u) || {}, s = Object.values(c).reduce((a, b) => a + b, 0); if (Object.keys(c).length && Math.abs(s - 1) > 0.011) bad.push(N(u) + ' ' + s.toFixed(2)); Object.keys(c).forEach(k => { if (!known.has(k)) bad.push(N(u) + ' ' + k); }); });
    return { bad, quads: ['bb-back-squat', 'goblet-squat', 'walking-lunge', 'trx-squat'].map(id => hit(id, 'group', 'quads')), dips: ['triceps', 'chest'].map(g => hit('bodyweight-dip', 'group', g)), climbers: hit('mountain-climbers', 'group', 'quads', true), deadlift: hit('conventional-dl', 'group', 'chest', true), burpee: [hit('burpee', 'muscle', 'mid-lower-chest'), hit('burpee', 'group', 'chest')], carry: [hit('farmers-walk', 'group', 'forearms'), hit('farmers-walk', 'group', 'back'), hit('farmers-walk', 'muscle', 'traps', true)], n: Object.fromEntries(['quads', 'triceps', 'hamstrings', 'chest', 'glutes', 'back', 'biceps', 'shoulders', 'core', 'calves', 'forearms'].map(g => [g, count('group', g)])) }; });
  expect(r.bad).toEqual([]); expect(r.quads, 'a squat is quad work').toEqual([true, true, true, true]); expect(r.dips, 'a near tie counts for both').toEqual([true, true]); expect(r.climbers, 'a share of a few percent is no quad work').toBe(false); expect(r.deadlift).toBe(false);
  expect(r.burpee, 'a tenth of the work is no chest exercise').toEqual([false, false]); expect(r.carry).toEqual([true, false, true]);
  expect(r.n.quads).toBeGreaterThan(200); for (const g in r.n) expect(r.n[g], g).toBeGreaterThan(50);
});

test('credit guessed from a drawing agrees with the movement the exercise is also listed in, but for these', async ({ page }) => {
  const r = await page.evaluate(() => { const top = c => { const m = shareTables(c).muscle; return Object.keys(m).sort((a, b) => m[b] - m[a])[0]; }, out = [];
    VAR_INDEX.forEach((i, u) => { if (isSuppressedVar(u) || i.variation._custom) return; const c = muscleContribForVar(u); if (!c || !_rigContribs.has(c) || !Object.keys(c).length) return; const F = secondaryParentsOf(u).map(id => FAMILIES.find(f => f.id === id)).filter(f => f && Object.keys(MUSCLE_CONTRIB[f.id] || {}).length); if (F.length === 1 && top(c) !== top(MUSCLE_CONTRIB[F[0].id])) out.push(N(u)); }); return out.sort(); });
  // looked at one by one: swings and deadlifts lead with the hamstrings, get-ups with the legs, pullovers with the lats. A new name here is a drawing whose muscles need a look.
  expect(r).toEqual(('kettlebell-specific/kb-alt-swing kettlebell-specific/kb-american-swing kettlebell-specific/kb-bent-arm-getup kettlebell-specific/kb-dead-stop-swing kettlebell-specific/kb-deadlift kettlebell-specific/kb-double-deadlift kettlebell-specific/kb-double-swing kettlebell-specific/kb-half-getup kettlebell-specific/kb-one-arm-swing '
    + 'kettlebell-specific/kb-plank-drag kettlebell-specific/kb-seated-trident kettlebell-specific/kb-staggered-deadlift kettlebell-specific/kb-staggered-swing kettlebell-specific/kb-turkish-stand landmine-work/landmine-deadlift landmine-work/landmine-rdl mace-club-work/mace-deadlift mace-club-work/mace-get-up mace-club-work/mace-pullover '
    + 'olympic-lifts/clean-deadlift sandbag-work/sbag-around-world sandbag-work/sbag-bear-crawl-drag sandbag-work/sbag-deadlift sandbag-work/sbag-get-up sandbag-work/sbag-rdl sandbag-work/sbag-swing specialty-implements/power-twister-side-bend swiss-ball-work/sb-pullover swiss-ball-work/sb-tall-kneeling-balance trx-work/trx-single-leg-deadlift '
    + 'ybell-work/yb-alt-swing ybell-work/yb-deadlift ybell-work/yb-get-up ybell-work/yb-plank-drag ybell-work/yb-pullover ybell-work/yb-swing').split(' '));
});

test('linked exercises stand under the movement they come from, each once', async ({ page }) => {
  const r = await page.evaluate(() => { const byId = new Map(); FAMILIES.forEach(f => f.variations.forEach(v => byId.set(f.id + '/' + v.id, v.uuid))); const list = f => f.variations.concat(secondaryVarsForFamily(f.id).map(q => VAR_INDEX.get(q.uuid).variation)).filter(v => !isSuppressedVar(v.uuid));
    return { dangling: Object.entries(SECONDARY_PARENTS_BY_ID).flatMap(([b, l]) => l.filter(k => !byId.has(k) || isSuppressedVar(byId.get(k)) || k.split('/')[0] === resolveFamilyId(b)).map(k => b + ' < ' + k)), noFamily: Object.keys(SECONDARY_PARENTS_BY_ID).filter(b => !FAMILIES.some(f => f.id === resolveFamilyId(b))),
      uneven: FAMILIES.filter(f => { const L = list(f), G = bySection(f.id, L, v => v), flat = G.flatMap(g => g[1]); return flat.length !== L.length || new Set(flat.map(v => v.uuid)).size !== new Set(L.map(v => v.uuid)).size || G.some(g => !g[1].length); }).map(f => f.id), squat: bySection('squat', list(FAMILIES.find(f => f.id === 'squat')), v => v).map(g => g[0]) }; });
  expect(r.dangling).toEqual([]); expect(r.noFamily).toEqual([]); expect(r.uneven).toEqual([]); expect(r.squat[0]).toBe('Barbell squats'); expect(r.squat).toContain('Kettlebell Work'); expect(r.squat.at(-1), 'one or two from elsewhere stay together, at the end').toBe('');
});

test('alternatives work the same muscles, and are looked up when you open them', async ({ page }) => {
  const r = await page.evaluate(async () => { const alt = id => { const u = U(id), f = VAR_INDEX.get(u).family; return computeAlternatives(f.mega, f.sub, u); }, ids = id => alt(id).map(a => a.v.id), bad = [];
    for (const id of ['bb-back-squat', 'bb-flat-bench', 'bb-curl', 'plank', 'jaw-yawn-stretch', 'foam-lats', 'finger-lifts', 'pigeon-pose', 'kb-swing']) { const L = alt(id); if (!L.length || L.length > 6) bad.push(id + ' ' + L.length); L.forEach(a => { if (isSuppressedVar(a.v.uuid) || limbParent(a.v.uuid) || a.v.uuid === U(id)) bad.push(id + ' > ' + a.v.id); }); }
    pending = { varUuid: U('bb-flat-bench'), subUuid: null, sets: [{ w: '', r: '' }] }; openLogModal(); const s = () => document.querySelector('#trk-tips-section [data-excar-slide="alts"]'), before = s().childElementCount; document.querySelector('.excar-tab[data-excar="alts"]').click(); const rows = s().querySelectorAll('.excar-alt-row').length; closeLogModal();
    return { bad, jaw: ids('jaw-yawn-stretch'), squat: alt('bb-back-squat').map(a => varHitsMuscle(a.v.uuid, 'quads', 'group', false)), plank: alt('plank').map(a => exMode(a.v.uuid).mode), lats: ids('foam-lats'), before, rows, level: [...VAR_INDEX].filter(([u]) => !isSuppressedVar(u)).filter((x, i) => i % 9 === 0).flatMap(([u, i]) => computeAlternatives(i.family.mega, i.family.sub, u).map(a => [diffRank(a.v) - diffRank(i.variation), altCue(i.family.id, i.family.mega, a.fam, diffRank(a.v) > diffRank(i.variation)).label])) }; });
  expect(r.bad).toEqual([]); expect(r.jaw.every(x => /jaw/.test(x)), 'a jaw stretch is not answered with a hip stretch').toBe(true); expect(new Set(r.squat)).toEqual(new Set([true])); expect(new Set(r.plank), 'a hold for a hold').toEqual(new Set(['time'])); expect(r.lats.join(' ')).toMatch(/lat|overhead/); expect(r.before).toBe(0); expect(r.rows).toBeGreaterThan(3);
  expect(Math.max(...r.level.map(x => x[0])), 'one step harder at most').toBe(1); expect(r.level.filter(x => x[0] > 0 && x[1] === 'lighter option')).toEqual([]);
});

test('one list of other cardio machines, plainer movement names, and the old names still find them', async ({ page }) => {
  const r = await page.evaluate(() => { const vis = f => f.variations.filter(v => !isSuppressedVar(v.uuid)).map(v => v.id), F = FAMILIES.filter(f => /cardio-machine/.test(f.id)), list = vis(F[0]); state.customVariations = [{ id: 'custom-1', uuid: 'made-up-1', movementId: 'cardio-machine-extras', title: 'My Own Machine' }]; applyCustomVariations(); const own = VAR_INDEX.has('made-up-1');
    const found = q => { const Q = parsePickerQuery('f:"' + q + '"'); let n = 0; VAR_INDEX.forEach((i, u) => { if (!isSuppressedVar(u) && pickerQueryMatch(Q, i.variation, i.family, 'name')) n++; }); return n; };
    return { ids: F.map(f => f.id), list, own, titles: FAMILIES.filter(f => (exercises.find(e => e.id === f.id) || {}).title !== f.title).map(f => f.id), old: Object.values(FAM_WAS).map(found), re: titleHits(/Tibialis Anterior/i, { variation: { title: 'x', uuid: 'y' }, family: { id: 'tibialis', title: 'z' } }), card: (() => { navTo('reference'); state.refView = 'detailed'; setRefCat('all', 'all', 'all'); toggleEx('neck-training'); const x = document.querySelector('.exercise[data-id="ref-neck-training"]').textContent; return [x.includes(VAR_INDEX.get('c0ac0002-0002-4002-8002-000000000002').variation.title), x.includes('Plate on Forehead')]; })() }; });
  expect(r.ids).toEqual(['cardio-machines-extra']); expect(r.list).toEqual(expect.arrayContaining(['echo-bike', 'ski-erg', 'jacobs-ladder', 'versaclimber', 'arc-trainer', 'curve-tm'])); expect(r.list.length, 'nothing twice').toBe(6); expect(r.own, 'an exercise you made under the old movement').toBe(true); expect(r.titles, 'one name in both lists').toEqual([]); expect(Math.min(...r.old)).toBeGreaterThan(0); expect(r.re).toBe(true); expect(r.card, 'the Reference shows no double').toEqual([true, false]);
});

test('an entry of several exercises in one keeps its own history and name, and a plan step takes the sets of the exercise it names first', async ({ page }) => {
  const r = await page.evaluate(() => { const solo = PAIRS.filter(p => p.solo), fg = solo.find(p => /Fat-Grip Pull-Up or Curl/.test(VAR_INDEX.get(p.drop).variation.title)), st = o => ({ sets: 3, options: o }), mv = f => ({ type: 'movement', familyId: f });
    const alloc = (steps, sets) => _allocSetsToSteps(steps, sets.map(([id, count]) => ({ varUuid: U(id), count })));
    return { solo: solo.map(p => VAR_INDEX.get(p.drop).variation.title).sort(), names: solo.filter(p => oldNames(p.keep).includes(VAR_INDEX.get(p.drop).variation.title)).length, fg: !!fg,
      own: alloc([st([{ type: 'regex', pattern: 'press', flags: 'i' }]), st([{ type: 'variation', uuid: U('bb-flat-bench') }])], [['bb-flat-bench', 3], ['db-shoulder-press', 3]]), same: alloc([st([mv('row')]), st([mv('row')])], [['bb-bent-row', 6]]) }; });
  expect(r.solo).toEqual(['Chest-Supported Curls and Rows (Incline Bench)', 'Fat-Grip Pull-Up or Curl', 'Monster Walk and Lateral Band Walk', 'Trap Bar Deadlift, Carry or Press', 'Y-Bell Press, Snatch or Squat']); expect(r.names).toBe(0); expect(r.own).toEqual([3, 3]); expect(r.same).toEqual([3, 3]);
});

test('two entries of one exercise in the same workout stay two: deleting one takes one, and Undo brings it back', async ({ page }) => {
  const r = await page.evaluate(() => { const by = {}; PAIRS.filter(p => !p.solo).forEach(p => { (by[keptVar(p.drop)] = by[keptVar(p.drop)] || []).push(p.drop); }); const twoCopies = Object.values(by).find(L => L.length > 1), p = PAIRS.find(x => !x.solo && !_KEPT.has(x.keep)), D = '2026-03-04T10:00:00.000Z', out = [];
    const ex = (u, w) => ({ varUuid: u, subUuid: null, sets: [{ w, r: 5, ts: D }] }), say = () => state.sessions.flatMap(s => s.exercises.map(x => x.sets[0].w)).sort().join();
    for (const L of [[p.drop, p.keep], [p.keep, p.drop], twoCopies]) { state.trash = []; state.sessions = [{ id: 's', date: D, updatedAt: D, exercises: [...L.map((u, i) => ex(u, 10 + i)), ex(U('plank'), 99)] }]; joinCopies(); joinCopies(); const s = state.sessions[0], x = s.exercises[1], a = say(); removeExerciseFrom(s, x.varUuid, x.subUuid); const b = say(); restoreFromTrash(trashList()[0].id); out.push([a, b, say()]); }
    // logged alone and in a superset: two entries under one id since long ago; both come back
    state.trash = []; state.sessions = [{ id: 's', date: D, updatedAt: D, exercises: [ex(p.keep, 10), { ...ex(p.keep, 11), supersetId: 'z' }, ex(U('plank'), 99)] }]; removeExerciseFrom(state.sessions[0], p.keep, null); const b = say(); restoreFromTrash(trashList()[0].id); out.push([b, say()]);
    state.savedSupersets = [{ id: 'x', members: [{ varUuid: p.keep, subUuid: null }, { varUuid: p.drop, subUuid: null }] }]; joinCopies(); return { out, superset: new Set(state.savedSupersets[0].members.map(m => m.varUuid)).size }; });
  expect(r.out.slice(0, 3)).toEqual(Array(3).fill(['10,11,99', '10,99', '10,11,99'])); expect(r.out[3]).toEqual(['99', '10,11,99']); expect(r.superset).toBe(2);
});

test('a past entry that is open for correction: the sync waits, a redraw keeps it, and a new weight counts as a change', async ({ page }) => {
  const r = await page.evaluate(async () => { const p = PAIRS.find(x => !x.solo && !_KEPT.has(x.keep) && [x.keep, x.drop].every(u => exMode(u).mode === 'standard')), ex = (u, w) => ({ varUuid: u, subUuid: null, sets: [{ w, r: 5, ts: day(3) }] }), wait = ms => new Promise(f => setTimeout(f, ms)), out = {}, say = () => state.sessions.map(s => s.exercises.map(x => (x.varUuid === p.drop ? 'copy ' : x.varUuid === p.keep ? 'kept ' : '') + x.sets[0].w).join(' + ')).join(' | '); state.alwaysConfirm = false;
    state.sessions = [{ id: 's', date: day(3), updatedAt: day(3), endedAt: day(3), exercises: [ex(p.keep, 40), ex(p.drop, 24)] }]; const file = JSON.stringify(syncPayload(state)); let go; CLOUD_PROVIDERS.mem = { id: 'mem', pull: () => new Promise(f => { go = () => f(JSON.parse(file)); }), push: async () => {} }; state.cloudSync = { provider: 'mem', enabled: true };
    const pull = cloudPullNow(true); await wait(50); editExisting(state.sessions[0].date, p.drop, null); await wait(200); out.held = activityRunning(); go(); await pull; render(); await wait(200); joinCopies(); out.sheet = [modalState.isEditing, pending.varUuid === p.drop, pending.sets[0].w];
    commitSetField(0, 'w', 26); await saveSets(); out.after = say(); out.newer = state.sessions[0].updatedAt > day(1); out.free = activityRunning(); applyImport(JSON.parse(file), 'merge'); out.kept = say(); return out; });
  expect(r).toEqual({ held: true, sheet: [true, true, 24], after: 'kept 40 + copy 26', newer: true, free: false, kept: 'kept 40 + copy 26' });
});

test('hiding: a mark that only meant the double hides nothing, and an exercise stays on the list its copy was on', async ({ page }) => {
  const r = await page.evaluate(() => { const own = PAIRS.filter(x => !x.solo && !_KEPT.has(x.keep)), p = own.find(x => copiesOf(x.keep).length === 1), out = {}, seen = () => varVisibleInPicker(VAR_INDEX.get(p.keep).family, VAR_INDEX.get(p.keep).variation);
    state.hiddenVars = { [p.keep]: true }; out.one = [seen(), hiddenCount()]; state.hiddenVars = { [p.drop]: true }; out.other = seen(); state.hiddenVars = {}; toggleVarHidden(p.keep); out.both = [seen(), Object.keys(state.hiddenVars).length, hiddenCount()]; toggleVarHidden(p.keep); out.back = [seen(), Object.keys(state.hiddenVars).length];
    state.hiddenMovements = { 'cardio-machines-extra': true }; out.machines = isMovementHidden('cardio-machines-extra'); toggleMovementHidden('cardio-machines-extra'); out.machinesOff = isMovementHidden('cardio-machines-extra'); state.hiddenMovements = {};
    // the movement it is at home in hidden, or its whole category: it is listed where the copy was, and only there
    const q = own.find(x => !x.nolink && VAR_INDEX.get(x.keep).family.mega === 'recovery' && VAR_INDEX.get(x.drop).family.mega !== 'recovery'), K = VAR_INDEX.get(q.keep), D = VAR_INDEX.get(q.drop).family;
    const lists = () => { resetPickerNormalFilters(); const at = filterVariations().filter(g => g.variations.concat(g.secondaryVars.map(s => s.v)).some(v => v.uuid === q.keep)).map(g => g.family.id); return [at.includes(K.family.id), at.includes(D.id)]; };
    out.home = lists(); state.hiddenMovements = { [K.family.id]: true }; out.movement = lists(); state.hiddenMovements = {}; state.hiddenCategories = { recovery: true }; out.category = lists(); state.hiddenMovements = { [D.id]: true }; out.neither = varVisibleInPicker(K.family, K.variation); return out; });
  expect(r).toEqual({ one: [true, 0], other: true, both: [false, 2, 1], back: [true, 0], machines: false, machinesOff: true, home: [true, true], movement: [false, true], category: [false, true], neither: false });
});

test('what was reviewed, confirmed or earned stays so, and the old names find the workouts', async ({ page }) => {
  const r = await page.evaluate(() => { const T = u => VAR_INDEX.get(u).variation.title, p = PAIRS.find(x => !x.solo && !_KEPT.has(x.keep) && T(x.drop) !== T(x.keep) && [x.keep, x.drop].every(u => exMode(u).mode === 'standard')), ex = (u, w) => ({ varUuid: u, subUuid: null, sets: [{ w, r: 5, ts: day(3) }] }), out = {}, was = T(p.drop).toLowerCase();
    state.sessions = [9, 3].map((d, i) => ({ id: 's' + d, date: day(d), updatedAt: day(d), endedAt: day(d), exercises: [ex(p.drop, i ? 60 : 20)] })); const h = () => state.sessions.map(sessionSetsHash).join(), odd = () => findLogAnomalies().map(a => a.id).join(), a = h(), b = odd(); joinCopies(); out.moved = state.sessions[0].exercises[0].varUuid === p.keep; out.review = a === h(); out.confirmed = b.length > 0 && b === odd();
    const m = APP_MILESTONES.find(x => !appMilestonesEarned().includes(x.id)); state.appMilestones = { [m.id]: '2026-01-01' }; const box = document.createElement('div'); box.innerHTML = renderAppMilestones(); out.badge = box.querySelector('[data-am="' + m.id + '"]').classList.contains('on');
    const f = historyFilter(); f.varKey = trackingKey(p.drop, null); historyFilterBarHtml(); out.filter = historyFilter().varKey; out.search = exPassesHistoryFilter(state.sessions[0].exercises[0], { ...f, q: was }); out.reference = exerciseMatchesSearch(exercises.find(e => e.id === VAR_INDEX.get(p.keep).family.id), was); return out; });
  expect(r).toEqual({ moved: true, review: true, confirmed: true, badge: true, filter: '', search: true, reference: true });
});

test('a second look at the doubles: a step on a movement knows the weight, and each old name opens its exercise wherever you type it', async ({ page }) => {
  test.slow();
  const r = await page.evaluate(() => { const own = PAIRS.filter(p => !p.solo), T = u => VAR_INDEX.get(u).variation.title, F = u => VAR_INDEX.get(u).family, out = { go: [], plan: [], video: [], move: [] }, ex = (u, w, sub) => ({ varUuid: u, subUuid: sub || null, sets: [{ w, r: 5, ts: day(2) }] });
    // two grips of one copy move together: their history is one and the same exercise's
    const a = own.find(p => F(p.drop).id !== F(p.keep).id && !_KEPT.has(p.keep) && exMode(p.keep).mode === 'standard'); state.sessions = [{ id: 's', date: day(2), updatedAt: day(2), exercises: [ex(a.drop, 70, 'g1'), ex(a.drop, 60, 'g2')] }]; joinCopies(); out.grips = state.sessions[0].exercises.map(x => (x.varUuid === a.keep) + x.subUuid).join();
    out.weight = baselineWeightForOption({ type: 'movement', familyId: F(a.drop).id }); out.history = exPassesHistoryFilter(state.sessions[0].exercises[0], { ...historyFilter(), q: F(a.drop).title });
    // the plan editor, the video lists and the star map
    state.plans.push({ id: 'pe1', name: 'x', desc: '', steps: [{ id: 's1', sets: 3, options: [] }] }); const plan = state.plans.find(p => p.id === 'pe1'), body = document.createElement('div'); _plansAddOptStep = 0;
    own.forEach(p => { const to = keptVar(p.drop), q = T(p.drop); _plansOptSearch = q; renderOptionPicker(body, plan); const L = [...body.querySelectorAll('[data-pick-vr]')].map(b => b.dataset.pickVr); if (!L.includes(to) || L.some(isSuppressedVar)) out.plan.push(q);
      Object.assign(mediaWizardState, { search: q, withMediaOnly: false, uncoveredOnly: false, kind: 'variation' }); const V = mediaWizardRows().map(x => x.id); if (!V.includes(to) || V.some(isSuppressedVar)) out.video.push(q);
      mediaWizardState.reassign = { uuid: 'x', idx: 0 }; mediaWizardState.reassignSearch = q; if ([...mediaWizardReassignHtml().matchAll(/data-mw-to="([^"]+)"/g)].some(m => isSuppressedVar(m[1]))) out.move.push(q); });
    _plansOptSearch = 'core anti-movement'; renderOptionPicker(body, plan); out.oldMovement = !!body.querySelector('[data-pick-mv="core-stability"]'); _constSearch = 'core anti-movement'; const pl = VAR_INDEX.get(U('plank')); out.star = constNodeMatches({ uuid: U('plank'), title: pl.variation.title, famTitle: pl.family.title, fam: pl.family.id, mega: pl.family.mega }); _constSearch = '';
    // Go in the picker: the nine names that once opened another exercise, and a few more (each one draws the whole list)
    state.sessions = [{ id: 'now', date: new Date().toISOString(), exercises: [] }];
    const nine = own.filter(p => /^(Tibialis Raise \(Wall\)|Sandbag Carry|Push-Up|Kettlebell Clean|Jackknife|SkiErg|45° Hyperextension|Kettlebell Goblet Squat|Ball Hip Extension)$/.test(T(p.drop))); out.nine = nine.length >= 9;
    [...new Set(nine.concat(own.filter((p, i) => i % 25 === 0)))].forEach(p => { pending = { varUuid: null, subUuid: null, sets: [] }; openLogModal(); modalState.showPicker = true; modalState.open = true; modalState.pickerSearch = ''; renderModal(); const i = document.getElementById('trk-picker-input'); i.value = T(p.drop); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      if (T(p.drop) !== T(keptVar(p.drop)) && pending.varUuid !== keptVar(p.drop) && ![...VAR_INDEX].some(([u, x]) => u === pending.varUuid && x.variation.title === T(p.drop))) out.go.push(T(p.drop) + ' > ' + (pending.varUuid ? T(pending.varUuid) : 'nothing')); });
    return out; });
  expect(r).toEqual({ go: [], plan: [], video: [], move: [], grips: 'trueg1,trueg2', weight: 70, history: true, oldMovement: true, star: true, nine: true });
});

test('Import on the Settings page opens a file and asks beside its button', async ({ page }) => {
  await page.evaluate(() => { state.sessions = []; navTo('set-data'); }); const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('#drawer-import-btn').click()]);
  await chooser.setFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ sessions: [{ id: 'made-up', date: '2026-03-04T10:00:00.000Z', exercises: [{ varUuid: '239a5594-2c8b-40c8-a19c-dd8cfa8b58f8', subUuid: null, sets: [{ w: 50, r: 5 }] }] }] })) });
  await expect(page.locator('#import-dialog')).toBeInViewport(); await page.locator('#import-confirm-btn').click(); await expect.poll(() => page.evaluate(() => state.sessions.length)).toBe(1);
});

test('damaged data does not stop the app from starting', async ({ page }) => {
  const r = await page.evaluate(() => { const p = PAIRS.find(x => !x.solo), k = keptVar(p.drop); state.sessions = []; state.exerciseNotes = { [p.drop]: null, [k]: { text: 'a' } }; state.exerciseMedia = { [p.drop]: null, [k]: [null, { url: 'https://example.com/a' }] }; state.plans = [{ id: 'p1', name: 'x', steps: [null, { sets: 1 }], revisions: [null, { rev: 1 }] }]; state.savedSupersets = [{ id: 'x' }]; state.customVariations = [null];
    let e = ''; try { joinCopies(); } catch (x) { e = String(x); } return { e, media: state.exerciseMedia[k].length, note: state.exerciseNotes[k].text }; });
  expect(r).toEqual({ e: '', media: 1, note: 'a' });
});

test('an exercise shows under the step that names it, and the last set of a step is not announced as an extra one', async ({ page }) => {
  const r = await page.evaluate(() => { const mv = (f, n) => ({ id: 's-' + f, sets: n, options: [{ type: 'movement', familyId: f }] }), dip = U('bench-dip'), push = U('rope-pushdown'), home = VAR_INDEX.get(dip).family.id, other = VAR_INDEX.get(push).family.id, at = i => new Date(Date.now() - (20 - i) * 6e4).toISOString();
    const plan = { id: 'p1', name: 'x', steps: [mv(other, 2), mv(home, 2), mv('squat', 2)], rev: 1, revisions: [] }; state.plans = [plan]; ensurePlanRevisioned(plan); state.activePlanId = 'p1'; const s = { ...newSession(), planId: 'p1' }; state.sessions = [s];
    const one = _execStepOfVar(plan, dip); s.exercises = [{ varUuid: push, subUuid: null, sets: [0, 1].map(i => ({ w: 20, r: 10, ts: at(i) })) }]; const say = n => { pending = { varUuid: dip, subUuid: null, sets: Array.from({ length: n }, (_, i) => ({ w: '', r: 12, ts: at(3 + i) })).concat({ w: '', r: '' }) }; const q = getActivePlan(); return [planStepForVar(getActiveSession(), q, dip), setPositionInfo('end').x, setEndPhrase(setPositionInfo('end'), nextStepLabelAfterCurrent())]; };
    return { home: home !== other && optionMatchesVar({ type: 'movement', familyId: other }, dip), one, first: say(1), last: say(2), squat: optionLabel(plan.steps[2].options[0]) }; });
  expect(r.home, 'the dip is listed with the triceps work as well').toBe(true); expect(r.one).toBe(1); expect(r.first).toEqual([1, 1, 'One more, then ' + r.squat]); expect(r.last).toEqual([1, 2, 'All done. Time for ' + r.squat]);
});

test('a set without a weight counts as soon as it is typed: rest timer, plan step, current set, and a warning before two of them are lost', async ({ page }) => {
  const r = await page.evaluate(() => { const out = {}; for (const id of ['standard-push-up', 'plank', 'mountain-climbers', 'bb-flat-bench']) { const u = U(id), s = newSession(); state.sessions = [s]; const plan = { id: 'p1', name: 'x', steps: [{ id: 'a', sets: 3, options: [{ type: 'variation', uuid: u }] }], rev: 1, revisions: [] }; state.plans = [plan]; ensurePlanRevisioned(plan); state.activePlanId = s.planId = 'p1';
      pending = { varUuid: u, subUuid: null, sets: [{ w: '', r: '' }, { w: '', r: '' }, { w: '', r: '' }] }; commitSetField(0, 'r', '20'); commitSetField(1, 'r', '20'); const q = getActivePlan();
      out[id] = [computeRestState().mode, stepStatus(getActiveSession(), q.steps[0], q).logged, activeSetIndex(pending.sets), setPositionInfo('end').x, enteredPendingSets(), sessionSetsForExercise(getActiveSession(), pending, u, null).length]; s.exercises = [{ varUuid: u, subUuid: null, sets: pending.sets.slice(0, 2) }]; pending = { varUuid: null, subUuid: null, sets: [] }; out[id].push(computeRestState().mode); } return out; });
  const counted = ['resting', 2, 2, 2, 2, 2, 'resting']; expect(r['standard-push-up']).toEqual(counted); expect(r.plank).toEqual(counted); expect(r['mountain-climbers']).toEqual(counted);
  expect(r['bb-flat-bench'], 'a bench press still needs its weight').toEqual(['idle', 0, 0, 0, 0, 0, 'idle']);
});

test('steady progress reads as progress: a weighted pull-up, a heavier hammer for less time; and grades stored wrong are put right once', async ({ page }) => {
  const r = await page.evaluate(() => { state.bodyComp = [{ date: day(400), weightKg: 82, updatedAt: day(400) }]; const at = (i, u, w, r, unit, extra) => ({ id: 's' + i + u.slice(0, 4), date: day(i), endedAt: day(i), updatedAt: day(i), exercises: [{ varUuid: u, subUuid: null, sets: [{ w, r, ts: day(i), ...(unit ? { u: unit } : {}) }] }], ...extra });
    const live = (id, past, now, unit) => { const u = U(id); state.sessions = past.map(([w, r], i) => at((past.length - i) * 4, u, w, r, unit)).concat(newSession()); pending = { varUuid: u, subUuid: null, sets: [{ w: now[0], r: now[1], ts: day(0), ...(unit ? { u: unit } : {}) }] }; const g = exerciseLiveGrade(u, null); return [g.label, Math.abs(g.pct) < 35]; }, same = p => [p, p, p, p], up = [[10, 8], [15, 8], [20, 8], [25, 8]];
    const out = { pull: live('weighted-pull-up', up, [30, 8]), dip: live('weighted-dip', up, [30, 8]), less: live('weighted-pull-up', up, [25, 6]), hammer: live('sledgehammer-swings', same([10, 45]), [16, 30], 's'), mace: live('mace-flow', same([15, 60]), [20, 45], 's'), bench: live('bb-flat-bench', [[100, 5]], [110, 5]), }; const M = U('mace-flow'); state.sessions = [at(8, M, 15, 60, 's'), at(4, M, 15, 45, 's')]; out.words = getProgressionSuggestion(M, null).text;
    pending = { varUuid: null, subUuid: null, sets: [] }; const D = () => ({ finalScore: { points: 20, grade: 'D', breakdown: [] } }), t = d => Math.round((Date.now() - Date.parse(d + 'T12:00:00')) / 864e5), P = U('weighted-pull-up'), B = U('bb-flat-bench');
    state.sessions = [at(t('2026-10-10'), P, 10, 8, '', D()), at(t('2026-11-10'), P, 20, 8, '', D()), at(t('2026-11-12'), B, 100, 5, '', D()), at(t('2026-11-14'), P, 25, 8, '', D())]; const stamps = JSON.stringify(state.sessions.map(s => s.updatedAt));
    out.n = [joinCopies(), joinCopies()]; out.grades = state.sessions.map(s => s.finalScore.grade === 'D'); out.quiet = stamps === JSON.stringify(state.sessions.map(s => s.updatedAt)); return out; });
  for (const k of ['pull', 'dip', 'hammer', 'mace', 'bench']) expect(r[k], k).toEqual(['PR', true]); expect(r.less, 'two reps fewer is a step back, but a small one').toEqual(['down', true]); expect(r.words, 'nobody holds a mace flow').toMatch(/^Down(?!.*hold)/);
  expect(r.n, 'only the two that were graded that way').toEqual([2, 0]); expect(r.grades).toEqual([true, false, true, false]); expect(r.quiet).toBe(true);
});

test('Copy repeats a set without a weight, and another exercise takes over only what it can count', async ({ page }) => {
  const r = await page.evaluate(() => { const set = q => ({ w: q.w, r: q.r }), out = {}; let said = ''; const T = window.toast; window.toast = m => { said = m; }; const open = (id, sets) => { pending = { varUuid: U(id), subUuid: null, sets }; };
    state.sessions = [{ date: day(3), updatedAt: day(3), endedAt: day(3), exercises: [{ varUuid: U('standard-push-up'), subUuid: null, sets: [{ w: '', r: 22, ts: day(3) }] }] }];
    open('standard-push-up', [{ w: '', r: '' }]); copyWeightToNextSet(); out.history = pending.sets.map(set); out.said = said; open('plank', [{ w: '', r: 45, ts: day(0) }]); copyWeightToNextSet(); out.plank = pending.sets.map(set); out.plankSaid = said; open('bb-flat-bench', [{ w: 60, r: 8, ts: day(0) }]); copyWeightToNextSet(); out.bench = pending.sets.map(set);
    open('plank', [{ w: '', r: '' }]); commitSetField(0, 'r', '50'); commitSetField(0, 'w', '5'); commitSetField(0, 'w', ''); out.blank = [set(pending.sets[0]), !!pending.sets[0].ts, wFree(exMode(U('plank'))), isSetValid(pending.sets[0]), wFree(exMode(U('bb-flat-bench')))];
    const pick = (a, b, sets) => { open(a, sets); _applyPickedVar(U(b), VAR_INDEX.get(U(b))); return pending.sets.map(set); }; out.toTime = pick('bb-flat-bench', 'mace-flow', [{ w: 20, r: 8, ts: day(0) }]); out.toReps = pick('bb-flat-bench', 'db-flat-bench', [{ w: 20, r: 8, ts: day(0) }]);
    modalState.open = true; open('mace-flow', [{ w: 20, r: '' }]); _exVoiceHandle('20 reps'); out.voice = pending.sets.map(set); open('bb-flat-bench', [{ w: 20, r: '' }]); _exVoiceHandle('20 reps'); out.voiceReps = pending.sets.map(set); window.toast = T; return out; });
  expect(r.history).toEqual([{ w: '', r: 22 }]); expect(r.said).toContain('22'); expect(r.said).not.toContain('×  '); expect(r.plank).toEqual([{ w: '', r: 45 }, { w: '', r: 45 }]); expect(r.plankSaid).toContain('0:45'); expect(r.bench).toEqual([{ w: 60, r: 8 }, { w: 60, r: '' }]);
  expect(r.blank, 'the weight of a hold may stay blank, as its hint says').toEqual([{ w: '', r: 50 }, true, true, true, false]); expect(r.toTime, 'eight reps are not eight seconds').toEqual([{ w: 20, r: '' }]); expect(r.toReps).toEqual([{ w: 20, r: 8 }]); expect(r.voice).toEqual([{ w: 20, r: '' }]); expect(r.voiceReps).toEqual([{ w: 20, r: 20 }]);
});

test('a clock may run for longer than a quarter of an hour', async ({ page }) => {
  const r = await page.evaluate(() => { const ago = m => new Date(Date.now() - m * 6e4).toISOString(), run = (id, m) => { const s = newSession(); s.date = ago(m + 50); s.exercises = [{ varUuid: U('bb-flat-bench'), subUuid: null, sets: [{ w: 60, r: 5, ts: ago(m + 45) }] }]; state.sessions = [s]; pending = { varUuid: U(id), subUuid: null, sets: [{ w: 0, r: '', wTs: ago(m) }] }; return [reapAbandonedSet(), shouldAutoEnd(s)]; };
    return { sauna: run('sauna', 20), swings: run('mace-flow', 25), forgotten: run('sauna', 200), plank: run('plank', 20), bench: run('bb-flat-bench', 20) }; });
  expect(r).toEqual({ sauna: [false, false], swings: [false, false], forgotten: [true, true], plank: [true, true], bench: [true, true] });
});

test('Undo brings both back though the double took the free name meanwhile, timed circles stay times, a plan stays as written, a unit follows only a weight', async ({ page }) => {
  const r = await page.evaluate(() => { const p = PAIRS.find(x => !x.solo && !_KEPT.has(x.keep)), out = {}, ex = (u, ...q) => ({ varUuid: u, subUuid: null, sets: q.map(([w, r, t]) => ({ w, r, ts: day(3), ...(t ? { u: t } : {}) })) }), W = (d, ...e) => ({ id: 'w' + d, date: day(d), endedAt: day(d), updatedAt: day(d), exercises: e }), now = () => state.sessions[0].exercises.map(x => (x.varUuid === p.keep ? 'shown ' : 'copy ') + x.sets[0].w);
    state.unit = 'kg'; state.sessions = [W(3, ex(p.keep, [40, 8]), ex(p.drop, [24, 8]))]; joinCopies(); out.both = now(); removeExerciseFrom(state.sessions[0], p.keep, state.sessions[0].exercises[0].subUuid); joinCopies(); out.deleted = now(); restoreFromTrash(trashList()[0].id); out.undone = now();
    const C = PAIRS.find(q => VAR_INDEX.get(q.drop).variation.id === 'indian-club-circle'); state.sessions = [W(5, ex(C.drop, [1, 90])), W(9, ex(C.keep, [1, 20]))]; joinCopies(); out.circles = state.sessions.map(s => s.exercises[0]).map(x => fmtSetFor(x.varUuid, x.sets[0].w, x.sets[0].r, x.sets[0].u));
    const step = (id, o) => ({ id, sets: 1, options: [o] }), plan = { id: 'p1', name: 'x', steps: [step('a', { type: 'movement', familyId: 'cardio-machine-extras' }), step('b', { type: 'variation', uuid: U('plank') }), step('c', { type: 'variation', uuid: U('bb-flat-bench') })], rev: 1, revisions: [] }; state.plans = [plan]; ensurePlanRevisioned(plan); joinCopies(); const o = plan.steps[0].options[0]; out.plan = [o.familyId, optionLabel(o), optionMatchesVar(o, U('ski-erg')), optionDoableInGym(o)];
    const holds = { ...W(2, ex(U('plank'), ['', 45, 's'])), planId: 'p1' }, box = document.createElement('div'); state.sessions = [holds]; out.text = [stravaDescriptionFor(holds), buildWorkoutText([holds], {})]; holds.exercises.push(ex(U('bb-flat-bench'), [60, 5])); renderPlanExecutionView(box, plan, holds); out.used = [...box.querySelectorAll('.pexec-used-sets')].map(x => x.textContent.trim()); out.lift = stravaDescriptionFor(holds); return out; });
  expect(r.both).toEqual(['shown 40', 'copy 24']); expect(r.deleted).toEqual(['shown 24']); expect(r.undone).toEqual(['shown 40', 'copy 24']); expect(r.circles).toEqual(['1×1:30', '1×20']);
  expect(r.plan, 'a device on the old version reads the same step').toEqual(['cardio-machine-extras', 'Other Cardio Machines', true, true]); expect(r.text.join('\n'), 'no weight, no reps: no zeros').not.toMatch(/\b0 (kg|lb)|\b0 reps/); expect(r.text[0]).toContain('1 sets\nLogged'); expect(r.used).toEqual(['1 set · 0:45', '1 set · 60×5 kg']); expect(r.lift).toContain('300 kg volume · 2 sets · 5 reps');
});
