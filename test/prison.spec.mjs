// feat 913 — prison and cell training: the prisoner push-up, the missing steps of the six ten-step ladders, two burpee
// variants, the named workouts (a family of their own, logged like the benchmark WODs) and improvised weights.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof PRISON_ROWS !== 'undefined' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX.entries()].filter(([, i]) => i.variation.id === id); return e.length === 1 ? e[0][0] : null; };
    window.NEW = [...PRISON_ROWS.map(r => [r[0], r[1], r[2], r.slice(1)]), ...PRISON_WOD_ROWS.map(r => ['prison-workouts', r[0], r[1], r]), ...IMPROV_ROWS.map(r => ['improvised-weights', r[0], r[1], r])];   // [family, id, title, [id, title, best, cue, setup, movement, mistakes, programming, tip]]
    window.ROW = id => NEW.find(x => x[1] === id)[3]; });
});

test('all 66 are in, once each, in their families, logged the way they are done', async ({ page }) => {
  const r = await page.evaluate(() => { const titles = new Map(); for (const [, i] of VAR_INDEX) titles.set(i.variation.title.toLowerCase(), (titles.get(i.variation.title.toLowerCase()) || 0) + 1);
    return NEW.map(([fam, id, title, row]) => { const u = U(id), i = u && VAR_INDEX.get(u), M = u ? exMode(u) : {};
      return { id, fam: i ? i.family.id === fam : false, titleOnce: titles.get(title.toLowerCase()) === 1, log: (isCardioVar(u) ? 'bout ' : '') + M.mode + (M.load ? '/' + M.load : ''),
        diff: !!difficultyOverrides[id], kit: u ? autoSetupKind(u) : 'missing', words: (row.length === 9 || row.length === 10) && row[3].length > 20 && [row[8], row[9]].every(x => !x || x.length > 20)   // a tip and a warning are optional
          && [[row[4], 5], [row[5], 6], [row[6], 4]].every(([a, max]) => { const s = a.split('|'); return s.length <= max && s.every(x => x.trim().length > 5); }) && row[7].split(';').every(p => p.split(':').length === 2) }; }); });
  expect(r.length).toBe(66);
  r.forEach(x => { expect(x.fam, x.id + ' is in its family, once').toBe(true); expect(x.titleOnce, x.id + ' has a title of its own').toBe(true); expect(x.diff, x.id + ' has a difficulty of its own').toBe(true);
    expect(x.kit, x.id + ' has nothing to load plates on').toBe(null); expect(x.words, x.id + ' has its cue, one to five setup steps, one to six movement steps, one to four mistakes, and programming the app can read').toBe(true); });
  const log = Object.fromEntries(r.map(x => [x.id, x.log]));
  expect(log).toMatchObject({
    'prisoner-push-up': 'bodyweight/vest', 'kneeling-push-up': 'bodyweight/vest', 'half-push-up': 'bodyweight/vest', 'lever-push-up': 'bodyweight/vest', 'one-arm-handstand-push-up': 'bodyweight/vest',
    'shoulderstand-squat': 'bodyweight/none', 'jackknife-squat': 'bodyweight/vest', 'close-squat': 'bodyweight/vest', 'half-one-leg-squat': 'bodyweight/vest',
    'vertical-pull': 'bodyweight/none', 'jackknife-pull-up': 'bodyweight/assist', 'half-pull-up': 'bodyweight/assist', 'uneven-pull-up': 'bodyweight/assist', 'assisted-one-arm-pull-up': 'bodyweight/vest',
    'lying-knee-raise': 'bodyweight/none', 'hanging-frog-raise': 'bodyweight/none', 'partial-hanging-leg-raise': 'bodyweight/none',
    'straight-bridge': 'bodyweight/none', 'bridge-push-up': 'bodyweight/none', 'stand-to-stand-bridge': 'bodyweight/none', 'wall-headstand': 'time/none',
    'burpee-pull-up': 'bodyweight/none', 'eight-count-push-up': 'bodyweight/none',
    'juarez-valley-10': 'time/none', 'juarez-valley-20': 'time/none', 'jailhouse-20': 'time/none', 'deck-of-pain': 'time/none', 'card-squats': 'time/none', 'pull-push-ladder': 'time/none', 'pyramid-1-10-1': 'time/none',
    'five-hundred-in-an-hour': 'time/none', 'prison-murph': 'time/none', 'squat-wall-sit-rounds': 'bodyweight/none',
    'water-bag-curl': 'standard', 'water-bag-row': 'standard', 'book-goblet-squat': 'standard', 'broomstick-bag-squat': 'standard', 'water-bag-press': 'standard', 'piggyback-squat': 'standard',
    'water-bag-carry': 'distance', 'table-inverted-row': 'bodyweight/vest', 'loaded-bench-dip': 'bodyweight/assist', 'partner-resisted-push-up': 'bodyweight/none', 'partner-towel-curl': 'bodyweight/none',
  });
});

test('every exercise draws; the named workouts are logged, not drawn', async ({ page }) => {
  const r = await page.evaluate(() => NEW.map(([fam, id]) => { let state = 'ok';
    try { const sp = rsRoutedSpec(id); if (!sp) state = 'no drawing'; else [0.05, 0.3, 0.55, 0.8].forEach(t => { const J = rsFrameAt(sp, t * rsTotal(sp)); if (J.reach === false) state = 'out of reach'; if (!rsStageSvg(sp, t * rsTotal(sp), 'three')) state = 'empty'; }); } catch (e) { state = 'error: ' + e.message; }
    return [fam, id, state, !!motionForVariation(U(id))]; }));
  r.filter(x => x[0] !== 'prison-workouts').forEach(([, id, state, flat]) => { expect(state, id).toBe('ok'); expect(flat, id + ' has a flat figure too').toBe(true); });
  expect(r.filter(x => x[0] === 'prison-workouts' && x[2] === 'ok').map(x => x[1]), 'only the wall-sit rounds have a figure').toEqual(['squat-wall-sit-rounds']);
});

test('a part-range exercise stays in its part of the range', async ({ page }) => {
  const r = await page.evaluate(() => { const W = (id, f) => { const sp = rsRoutedSpec(id), T = rsTotal(sp); return Array.from({ length: 40 }, (_, k) => { const J = rsFrameAt(sp, k / 40 * T); return f(J, J.xf || (q => q)); }); };
    const rng = a => [Math.round(Math.min(...a)), Math.round(Math.max(...a))], shY = id => rng(W(id, (J, x) => x(J.shd)[1])), hipY = id => rng(W(id, (J, x) => x(J.hip)[1])), ankY = id => rng(W(id, (J, x) => Math.max(...J.legs.map(l => x(l.ankle)[1]))));
    const labels = id => rsRoutedSpec(id).phases.map(p => p.label);
    return { push: shY('standard-push-up'), prisoner: shY('prisoner-push-up'), half: shY('half-push-up'), hspu: shY('handstand-push-up'), halfHspu: shY('half-handstand-push-up'),
      squat: hipY('bw-squat'), halfSquat: hipY('half-squat-bw'), pistol: hipY('pistol-squat'), halfPistol: hipY('half-one-leg-squat'), pull: shY('pull-up-pronated'), halfPull: shY('half-pull-up'),
      raise: ankY('hanging-leg-raise'), partial: ankY('partial-hanging-leg-raise'), hang: hipY('hanging-leg-raise'),
      labels: { prisoner: labels('prisoner-push-up'), half: labels('half-push-up'), halfPistol: labels('half-one-leg-squat'), full: labels('standard-push-up') } }; });
  const mid = a => (a[0] + a[1]) / 2;
  expect(r.prisoner[0], 'the prisoner push-up goes all the way down').toBe(r.push[0]); expect(r.prisoner[1], 'and comes only halfway up').toBeLessThanOrEqual(mid(r.push) + 1);
  expect(r.half[1], 'the half push-up goes all the way up').toBe(r.push[1]); expect(r.half[0], 'and only halfway down').toBeGreaterThanOrEqual(mid(r.push) - 1);
  expect(r.halfHspu[1]).toBe(r.hspu[1]); expect(r.halfHspu[0]).toBeGreaterThanOrEqual(mid(r.hspu) - 1);
  expect(r.halfSquat[1]).toBe(r.squat[1]); expect(r.halfSquat[0], 'the half squat stops with the thighs level, as its text says (feat 965)').toBeGreaterThan(45);
  expect(r.halfPistol[1]).toBe(r.pistol[1]); expect(r.halfPistol[0], 'the half one-leg squat stops well above the pistol').toBeGreaterThan(r.pistol[0] + 20);
  expect(r.halfPull[1]).toBe(r.pull[1]); expect(r.halfPull[0], 'the half pull-up starts halfway up').toBeGreaterThanOrEqual(mid(r.pull) - 1);
  expect(r.partial[1], 'the partial leg raise keeps the feet well below the hips').toBeLessThan(r.hang[0] - 40); expect(r.raise[1], 'where the full one brings them level').toBeGreaterThan(r.hang[0]);
  expect(r.labels.prisoner).toEqual(['Lower', 'Bottom', 'Press', 'Partway']); expect(r.labels.half).toEqual(['Lower', 'Partway', 'Press', 'Top']); expect(r.labels.full).toEqual(['Lower', 'Bottom', 'Press', 'Top']);
  expect(r.labels.halfPistol, 'a drawing whose keys run top first is cut at the right end').toEqual(['Top', 'Lower', 'Partway', 'Stand']);
});

test('the details that make each one itself are drawn', async ({ page }) => {
  const r = await page.evaluate(() => { const P = (id, t) => { const sp = rsRoutedSpec(id), J = rsFrameAt(sp, t * rsTotal(sp)); return { sp, J, x: J.xf || (q => q), P: (typeof sp.props === 'function' ? sp.props(J) : sp.props) || [] }; };
    const k = P('kneeling-push-up', 0.3), s = P('standard-push-up', 0.3), cs = P('close-squat', 0.5), bs = P('bw-squat', 0.5), up = P('uneven-push-up', 0.3), wh = P('wall-headstand', 0.5), th = P('tripod-headstand', 0.5), ab = P('angled-bridge', 0.5), hb = P('half-bridge', 0.5);
    const gap = q => Math.round(Math.abs(q.x(q.J.legs[0].ankle)[2] - q.x(q.J.legs[1].ankle)[2])), has = (q, kind, mat) => q.P.some(p => p[0] === kind && (!mat || p.includes(mat)));
    return { knee: k.J.legs.map(l => Math.round(k.x(l.knee)[1])), stdKnee: s.J.legs.map(l => Math.round(s.x(l.knee)[1])), close: gap(cs), bw: gap(bs), ball: has(up, 'ball'), hands: up.J.arms.map(a => Math.round(up.x(a.grip)[1])),
      wall: has(wh, 'box', 'wall'), noWall: has(th, 'box', 'wall'), bed: ab.P.length > 0, halfBall: has(hb, 'ball'),
      gear: ['water-bag-curl', 'water-bag-row', 'water-bag-press', 'water-bag-carry', 'book-goblet-squat'].map(id => rsRoutedSpec(id).gear),
      flat: ['jackknife-squat', 'jackknife-pull-up', 'half-handstand-push-up', 'burpee-pull-up', 'straight-bridge'].map(id => motionForVariation(U(id)).motion) }; });
  expect(Math.max(...r.knee), 'the kneeling push-up has its knees on the floor').toBeLessThan(6); expect(Math.min(...r.stdKnee), 'the full one has them well off it').toBeGreaterThan(15);
  expect(r.close, 'the close squat has the heels together').toBeLessThan(14); expect(r.bw).toBeGreaterThan(30);
  expect(r.ball, 'the uneven push-up has a ball').toBe(true); expect(Math.abs(r.hands[0] - r.hands[1]), 'under one hand only').toBeGreaterThan(15);
  expect(r.wall, 'the wall headstand has its wall').toBe(true); expect(r.noWall, 'the tripod headstand has none').toBe(false); expect(r.bed, 'the angled bridge has something to put the hands on').toBe(true); expect(r.halfBall, 'the half bridge starts over a ball').toBe(true);
  expect(r.gear, 'the bags are bags').toEqual(['sandbag', 'sandbag', 'sandbag', 'sandbag', 'sandbag']);
  expect(r.flat, 'a jackknife squat is a squat and a jackknife pull-up is a pull-up, not the sit-up of that name').toEqual(['squat', 'pull-up', 'handstand', 'burpee', 'bridge']);
});

test('the six ten-step ladders are complete, in order', async ({ page }) => {
  const LADDERS = {
    'the One-Arm Push-Up': ['wall-push-up', 'incline-push-up', 'kneeling-push-up', 'half-push-up', 'standard-push-up', 'close-grip-push-up', 'uneven-push-up', 'half-one-arm-push-up', 'lever-push-up', 'one-arm-push-up'],
    'the One-Leg Squat': ['shoulderstand-squat', 'jackknife-squat', 'supported-squat', 'half-squat-bw', 'bw-squat', 'close-squat', 'uneven-squat', 'half-one-leg-squat', 'assisted-one-leg-squat', 'pistol-squat'],
    'the One-Arm Pull-Up': ['vertical-pull', 'inverted-row', 'jackknife-pull-up', 'half-pull-up', 'pull-up-pronated', 'close-grip-pull-up', 'uneven-pull-up', 'half-one-arm-pull-up', 'assisted-one-arm-pull-up', 'one-arm-pull-up'],
    'the Hanging Leg Raise': ['seated-leg-tuck', 'lying-knee-raise', 'lying-bent-leg-raise', 'lying-frog-raise', 'lying-leg-raise', 'hanging-knee-raise', 'hanging-bent-leg-raise', 'hanging-frog-raise', 'partial-hanging-leg-raise', 'hanging-leg-raise'],
    'the Stand-to-Stand Bridge': ['bw-glute-bridge', 'straight-bridge', 'angled-bridge', 'head-bridge', 'half-bridge', 'bridge-push-up', 'wall-walk-bridge-down', 'wall-walk-bridge-up', 'closing-bridge', 'stand-to-stand-bridge'],
    'the One-Arm Handstand Push-Up': ['wall-headstand', 'crow-pose-hold', 'wall-handstand-hold', 'half-handstand-push-up', 'handstand-push-up', 'close-handstand-push-up', 'uneven-handstand-push-up', 'half-one-arm-handstand-push-up', 'lever-handstand-push-up', 'one-arm-handstand-push-up'],
  };
  const r = await page.evaluate(L => Object.fromEntries(Object.entries(L).map(([goal, ids]) => [goal, ids.map(id => { const u = U(id), i = u && VAR_INDEX.get(u); return i ? (PRISON_ROWS.some(x => x[1] === id) ? i.variation.best : 'there') : 'MISSING'; })])), LADDERS);
  for (const [goal, steps] of Object.entries(r)) { expect(steps.length, goal).toBe(10);
    steps.forEach((best, k) => { expect(best, goal + ', step ' + (k + 1)).not.toBe('MISSING');
      if (best !== 'there') expect(best, goal + ', step ' + (k + 1)).toBe(k === 9 ? 'Step 10 of 10: the Master Step' : 'Step ' + (k + 1) + ' of 10 to ' + goal); }); }
  const gl = await page.evaluate(() => (glossary.find(g => g.term === 'Ten Steps') || {}).def || '');
  ['wall, incline, kneeling, half, full, close, uneven, half one-arm, lever, one-arm', 'shoulderstand, jackknife, supported', 'wall headstand, crow stand, wall handstand'].forEach(s => expect(gl, 'the glossary lists the ladders').toContain(s));
});

test('the workout totals add up', async ({ page }) => {
  const r = await page.evaluate(() => { const nums = s => (s.match(/\d+/g) || []).map(Number), sets = (id, steps = 1) => nums(ROW(id)[5].split('|').slice(0, steps).join(' '));
    return { jv10: sets('juarez-valley-10'), jv20: sets('juarez-valley-20', 2), total: Object.fromEntries(['juarez-valley-10', 'juarez-valley-20', 'jailhouse-20', 'deck-of-pain', 'pull-push-ladder', 'pyramid-1-10-1'].map(id => [id, ROW(id)[7]])) }; });
  const sum = a => a.reduce((x, y) => x + y, 0), run = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  expect(r.jv10).toEqual([10, 1, 9, 2, 8, 3, 7, 4, 6, 5]); expect(sum(r.jv10)).toBe(55); expect(r.total['juarez-valley-10']).toContain('55 reps');
  expect(r.jv20.length).toBe(20); expect(sum(r.jv20)).toBe(210); expect([...r.jv20].sort((a, b) => a - b)).toEqual(run(1, 20)); expect(r.total['juarez-valley-20']).toContain('210 reps');
  expect(sum(run(1, 20))).toBe(210); expect(sum(run(1, 10))).toBe(55); expect(sum(run(1, 30))).toBe(465); expect(r.total['jailhouse-20']).toContain('210'); expect(r.total['jailhouse-20']).toContain('465');
  const suit = sum(run(2, 10)) + 30 + 11; expect(suit).toBe(95); expect(suit * 4).toBe(380); expect(r.total['deck-of-pain']).toContain('95 reps a suit, 380');
  expect(sum(run(1, 10))).toBe(55); expect(sum(run(1, 10).map(n => 2 * n))).toBe(110); expect(r.total['pull-push-ladder']).toContain('55 pull-ups, 110 push-ups');
  expect(2 * sum(run(1, 9)) + 10).toBe(100); expect(2 * sum(run(1, 4)) + 5).toBe(25); expect(2 * sum(run(1, 14)) + 15).toBe(225); expect(r.total['pyramid-1-10-1']).toContain('100 reps');
});

test('each says where it comes from, the glossary knows the words, and the muscles are credited', async ({ page }) => {
  const r = await page.evaluate(() => { const o = id => { const i = VAR_INDEX.get(U(id)); return JSON.stringify(exerciseOrigin(i.variation, i.family)); }, mc = id => muscleContribForVar(U(id));
    const terms = ['Prison Workout', 'Prisoner Push-Up', 'Juarez Valley Method', 'Deck of Pain', 'Jailhouse Method', 'Card Squats', 'Convict Conditioning', 'Big Six', 'Ten Steps', 'Jailhouse Strong', 'Solitary Fitness', 'Cell Workout', 'ConBody',
      'Weight Pile', 'Zimmer Amendment', 'The Yard', 'Cellie', 'Water Bag', 'Hoods and Back Arms', 'Burpee Test', 'Total-Reps Target', 'One Exercise a Day', 'Cell-Length Rest', 'Manual Resistance', 'Prisoner Position'];
    return { origin: { prisoner: o('prisoner-push-up'), step: o('kneeling-push-up'), master: o('stand-to-stand-bridge'), jv: o('juarez-valley-20'), jail: o('jailhouse-20'), murph: o('prison-murph'), burpee: o('burpee'), bag: o('water-bag-curl'), plain: o('standard-push-up') },
      terms: terms.map(t => glossary.filter(g => g.term === t).length), cats: [...new Set(glossary.filter(g => terms.includes(g.term)).map(g => g.cat))].sort(),
      hspu: Object.keys(mc('handstand-push-up'))[0], pike: Object.keys(mc('pike-push-up-v'))[0], bridge: Object.keys(mc('back-bridge-hold'))[0], raise: Object.keys(mc('hanging-frog-raise'))[0],
      sums: NEW.map(([, id]) => { const c = mc(id); return c ? Math.round(Object.values(c).reduce((a, b) => a + b, 0) * 100) : 100; }).filter(n => n !== 100) }; });
  expect(r.origin.prisoner, 'the name is credited to where it spread from, and the prison link is not claimed').toContain('No earlier source'); expect(r.origin.step).toContain('Convict Conditioning'); expect(r.origin.master).toContain('Convict Conditioning'); expect(r.origin.step, 'and it says the story is unconfirmed').toContain('not been independently confirmed');
  expect(r.origin.jv).toContain('Jailhouse Strong'); expect(r.origin.jail, 'a burpee countdown is not credited to Mr Burpee').not.toContain('Royal'); expect(r.origin.murph).toContain('Murphy'); expect(r.origin.burpee, 'the burpee keeps its own').toContain('Royal H. Burpee');
  expect(r.origin.bag).toContain('Improvised'); expect(r.origin.plain, 'an old exercise that happens to be a step is not re-credited').not.toContain('Convict');
  expect(r.terms, 'each term once').toEqual(r.terms.map(() => 1)); expect(r.cats).toEqual(['equipment', 'lore', 'programming', 'slang', 'technique']);
  expect(r.hspu, 'a handstand push-up is shoulder work').toBe('front-delt'); expect(r.pike).toBe('front-delt'); expect(r.bridge, 'a back bridge is the back of the body').toBe('erectors'); expect(r.raise).toBe('rectus-abdominis');
  expect(r.sums, 'every credit adds up to 1').toEqual([]);
});
