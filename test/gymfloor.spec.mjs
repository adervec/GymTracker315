// feat 912 — from the gym floor: gymnast core drills, the hanging hip thrust, brachioradialis curls, six named kettlebell and
// dumbbell moves, the rest of the tibialis work, the wheelbarrow sled, and the travelling lunges and crawls that had no entry.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof FLOOR_ROWS !== 'undefined' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX.entries()].filter(([, i]) => i.variation.id === id); return e.length === 1 ? e[0][0] : null; }; });
});

test('all 36 are in, once each, in their families, logged the way they are done', async ({ page }) => {
  const r = await page.evaluate(() => { const titles = new Map(); for (const [, i] of VAR_INDEX) titles.set(i.variation.title.toLowerCase(), (titles.get(i.variation.title.toLowerCase()) || 0) + 1);
    return FLOOR_ROWS.map(row => { const u = U(row[1]), i = u && VAR_INDEX.get(u), M = u ? exMode(u) : {};
      return { id: row[1], fam: i ? i.family.id === row[0] : false, titleOnce: titles.get(row[2].toLowerCase()) === 1, log: (isCardioVar(u) ? 'bout ' : '') + M.mode + (M.load ? '/' + M.load : '') + (M.du === 'st' ? ', steps' : ''),
        diff: !!difficultyOverrides[row[1]], rows: row.length, warn: row[10] }; }); });
  expect(r.length).toBe(36);
  r.forEach(x => { expect(x.fam, x.id + ' is in its family, once').toBe(true); expect(x.titleOnce, x.id + ' has a title of its own').toBe(true); expect(x.rows, x.id).toBe(x.warn ? 11 : 10); expect(x.diff, x.id + ' has a difficulty of its own').toBe(true); });
  const log = Object.fromEntries(r.map(x => [x.id, x.log]));
  expect(log).toMatchObject({
    'v-sit-balance': 'time', 'tuck-balance-hold': 'time', 'hanging-l-sit': 'time', 'tibialis-iso-hold': 'time', 'kb-titanic': 'time',
    'l-sit-scissors': 'bodyweight/none', 'l-sit-flutters': 'bodyweight/none', 'seated-straddle-lift': 'bodyweight/none', 'single-leg-tibialis-raise': 'bodyweight/none',
    'hanging-hip-thrust': 'bodyweight/vest', 'hanging-single-leg-hip-thrust': 'bodyweight/vest', 'feet-elevated-inverted-row': 'bodyweight/vest',
    'semi-pronated-curl': 'standard', 'leaning-hammer-curl': 'standard', 'hammer-row-curl': 'standard', 'kb-barbarian-clean-thrust': 'standard', 'kb-reaper': 'standard', 'kb-mother-ducker': 'standard',
    'kb-monkey-king': 'standard', 'db-death-frogs': 'standard', 'kb-tibialis-raise': 'standard', 'db-tibialis-raise': 'standard', 'tibialis-raise-machine': 'standard', 'solo-tib-bar': 'standard',
    'wheelbarrow-sled-push': 'distance', 'wheelbarrow-backward-drag': 'distance', 'tank-sled-push': 'distance', 'sled-treadmill-push': 'distance', 'wheelbarrow-carry': 'distance', 'goblet-duck-walk': 'distance', 'bear-crawl-sled-drag': 'distance',
    'db-walking-lunge': 'distance, steps', 'bb-walking-lunge': 'distance, steps', 'overhead-walking-lunge': 'distance, steps', 'kb-rack-walking-lunge': 'distance, steps', 'backward-bear-crawl': 'distance/none, steps',
  });
});

test('each one draws, with the hands on what they hold, and the loaders fit', async ({ page }) => {
  const r = await page.evaluate(() => FLOOR_ROWS.map(row => { const id = row[1]; let state = 'ok';
    try { const sp = rsRoutedSpec(id); if (!sp) state = 'no drawing'; else [0.05, 0.3, 0.55, 0.8].forEach(t => { const J = rsFrameAt(sp, t * rsTotal(sp)); if (J.reach === false) state = 'out of reach'; if (!rsStageSvg(sp, t * rsTotal(sp), 'three')) state = 'empty'; }); } catch (e) { state = 'error: ' + e.message; }
    return [id, state, autoSetupKind(U(id))]; }));
  r.forEach(([id, state]) => expect(state, id).toBe('ok'));
  const kit = Object.fromEntries(r.map(x => [x[0], x[2]]));
  expect(kit).toMatchObject({ 'hanging-hip-thrust': 'barbell', 'hanging-single-leg-hip-thrust': null, 'kb-tibialis-raise': 'kettlebell', 'db-tibialis-raise': 'dumbbell', 'wheelbarrow-sled-push': 'plate', 'wheelbarrow-carry': 'plate',
    'db-walking-lunge': 'dumbbell', 'bb-walking-lunge': 'barbell', 'kb-rack-walking-lunge': 'kettlebell', 'v-sit-balance': null, 'l-sit-scissors': null, 'backward-bear-crawl': null });
});

test('the hanging hip thrust hangs from a racked bar: no bench, straight arms, the shoulders where they were, a loaded bar on the hips', async ({ page }) => {
  const r = await page.evaluate(() => { const at = (id, t) => { const sp = rsRoutedSpec(id), J = rsFrameAt(sp, t * rsTotal(sp)), P = typeof sp.props === 'function' ? sp.props(J) : sp.props; return { J, P }; };
    const over = (id, f) => Array.from({ length: 30 }, (_, k) => f(at(id, k / 30))), hipY = x => x.J.hip[1], pick = (id, best) => over(id, x => x).reduce((b, x) => (best(hipY(x), hipY(b)) ? x : b));
    const lo = pick('hanging-hip-thrust', (p, q) => p < q), hi = pick('hanging-hip-thrust', (p, q) => p > q), bench = pick('bb-hip-thrust', (p, q) => p > q), one = pick('hanging-single-leg-hip-thrust', (p, q) => p > q);
    const bar = hi.P.find(p => p[0] === 'cap' && p[5] === 'steel' && Math.abs(p[1][2]) > 55 && p[1][1] > 90), hands = hi.J.arms.map(a => a.grip), el = hi.J.arms[0].el, sh = hi.J.arms[0].sh, g = hands[0];
    const straight = Math.hypot(g[0] - sh[0], g[1] - sh[1], g[2] - sh[2]) / (Math.hypot(el[0] - sh[0], el[1] - sh[1], el[2] - sh[2]) + Math.hypot(g[0] - el[0], g[1] - el[1], g[2] - el[2]));
    return { bar: !!bar, handsOnBar: bar ? hands.map(h => Math.round(Math.hypot(h[0] - bar[1][0], h[1] - bar[1][1]))) : null, straight: +straight.toFixed(2), pad: hi.P.some(p => p[0] === 'box'),
      hipRise: Math.round(hi.J.hip[1] - lo.J.hip[1]), sameAsBench: Math.round(Math.abs(hi.J.hip[1] - bench.J.hip[1])), shoulderStill: Math.round(Math.hypot(hi.J.shd[0] - lo.J.shd[0], hi.J.shd[1] - lo.J.shd[1])),
      plates: hi.P.filter(p => p[0] === 'disc').length, platesRide: Math.round(hi.P.find(p => p[0] === 'disc')[1][1] - lo.P.find(p => p[0] === 'disc')[1][1]), onePlates: one.P.filter(p => p[0] === 'disc').length,
      legsDiffer: Math.round(Math.abs(one.J.legs[0].ankle[1] - one.J.legs[1].ankle[1])) }; });
  expect(r.bar, 'a bar on posts above the shoulders').toBe(true); expect(Math.max(...r.handsOnBar), 'both hands on it').toBeLessThanOrEqual(2); expect(r.straight, 'arms straight, just short of locked').toBeGreaterThanOrEqual(0.96);
  expect(r.pad, 'no bench').toBe(false); expect(r.hipRise, 'the hips travel as on the bench').toBeGreaterThan(20); expect(r.sameAsBench).toBeLessThanOrEqual(1); expect(r.shoulderStill, 'the shoulders swing under the bar, they do not travel').toBeLessThanOrEqual(3);
  expect(r.plates, 'a plate each end of the bar on the hips').toBe(2); expect(r.platesRide, 'and it rides up with them').toBeGreaterThan(20); expect(r.onePlates, 'the one-leg version is unloaded').toBe(0); expect(r.legsDiffer, 'with one leg held out').toBeGreaterThan(15);
});

test('L-sit scissors switch the legs; the straddle lift is wide; the feet-up row is level; the hands-free V has the hands off the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const J = (id, t) => { const sp = rsRoutedSpec(id); return rsFrameAt(sp, t * rsTotal(sp)); }, tot = id => rsTotal(rsRoutedSpec(id));
    const a = J('l-sit-scissors', 0.1), gaps = Array.from({ length: 40 }, (_, k) => { const j = J('l-sit-scissors', k / 40); return Math.round(j.legs[0].ankle[1] - j.legs[1].ankle[1]); });
    const st = J('seated-straddle-lift', 0.8), row = J('feet-elevated-inverted-row', 0.8), row0 = J('inverted-row', 0.8), v = J('v-sit-balance', 0.6);
    return { split: a.legs.map(l => Math.round(l.ankle[1])), gapMax: Math.max(...gaps), gapMin: Math.min(...gaps), hands: a.arms.map(x => Math.round(x.grip[1])), fast: tot('l-sit-flutters') < tot('l-sit-scissors') / 2,
      wide: Math.round(Math.abs(st.legs[0].ankle[2] - st.legs[1].ankle[2])), up: Math.round(Math.min(st.legs[0].ankle[1], st.legs[1].ankle[1])),
      heels: Math.round(row.legs[0].ankle[1]), heels0: Math.round(row0.legs[0].ankle[1]), level: Math.round(Math.abs(row.shd[1] - row.legs[0].ankle[1])), level0: Math.round(Math.abs(row0.shd[1] - row0.legs[0].ankle[1])),
      vHands: Math.round(Math.min(...v.arms.map(x => x.grip[1]))), vFeet: Math.round(Math.min(...v.legs.map(l => l.ankle[1]))) }; });
  expect(Math.abs(r.split[0] - r.split[1]), 'one leg high, one low').toBeGreaterThan(20); expect(Math.min(...r.split), 'neither on the floor').toBeGreaterThan(8); expect(r.gapMax, 'over a rep each leg is the high one in turn').toBeGreaterThan(20); expect(r.gapMin).toBeLessThan(-20);
  expect(Math.max(...r.hands), 'hands on the floor').toBeLessThan(6); expect(r.fast, 'flutters are quick').toBe(true);
  expect(r.wide, 'legs wide').toBeGreaterThan(60); expect(r.up).toBeGreaterThan(12);
  expect(r.heels - r.heels0, 'heels up on a bench').toBeGreaterThan(35); expect(r.level, 'so the body is nearer level than with the heels on the floor').toBeLessThan(r.level0);
  expect(r.vHands, 'hands off the floor in the V').toBeGreaterThan(25); expect(r.vFeet).toBeGreaterThan(40);
});

test('the wheelbarrow sled has wheels, pushed on its skids and carried by its handles; the tib raises hang a bell or a dumbbell from the foot', async ({ page }) => {
  const r = await page.evaluate(() => { const P = (id, t) => { const sp = rsRoutedSpec(id), J = rsFrameAt(sp, t * rsTotal(sp)); return { J, P: typeof sp.props === 'function' ? sp.props(J) : sp.props }; };
    const wheels = x => x.P.filter(p => p[0] === 'disc' && p[4] === 'iron' && p[3] === 'z'), push = P('wheelbarrow-sled-push', 0.3), carry = P('wheelbarrow-carry', 0.3), plain = P('sled-push', 0.3);
    const bell = x => x.P.filter(p => p[0] === 'cap' && p[5] === 'iron' && p[3] > 6)[0], kb = P('kb-tibialis-raise', 0.2), db = P('db-tibialis-raise', 0.2), bar = P('tib-bar', 0.2), ys = Array.from({ length: 30 }, (_, k) => bell(P('kb-tibialis-raise', k / 30))[1][1]);
    return { pushWheels: wheels(push).length, carryWheels: wheels(carry).length, plainWheels: wheels(plain).length, wheelsAhead: Math.round(wheels(carry)[0][1][0] - carry.J.arms[0].grip[0]), wheelsOnFloor: Math.round(wheels(carry)[0][1][1] - wheels(carry)[0][2]),
      railsFromHands: carry.P.filter(p => p[0] === 'cap' && p[5] === 'machine').some(p => Math.hypot(p[1][0] - carry.J.arms[0].grip[0], p[1][1] - carry.J.arms[0].grip[1]) < 14),
      bell: !!bell(kb), bellUnderFoot: bell(kb) ? Math.round(kb.J.legs[0].ankle[1] - bell(kb)[1][1]) : null, bellRises: Math.round(Math.max(...ys) - Math.min(...ys)),
      dbHeads: db.P.filter(p => p[0] === 'cap' && p[5] === 'iron').length, barDisc: bar.P.filter(p => p[0] === 'disc').length, kbDisc: kb.P.filter(p => p[0] === 'disc').length }; });
  expect(r.pushWheels).toBe(2); expect(r.carryWheels).toBe(2); expect(r.plainWheels, 'a plain sled has none').toBe(0);
  expect(r.wheelsAhead, 'the wheels roll well in front of the hands').toBeGreaterThan(80); expect(Math.abs(r.wheelsOnFloor)).toBeLessThanOrEqual(3); expect(r.railsFromHands, 'and the rails start at them').toBe(true);
  expect(r.bell, 'a kettlebell').toBe(true); expect(r.bellUnderFoot, 'hanging below the foot').toBeGreaterThan(0); expect(r.bellRises, 'lifted as the toes come up').toBeGreaterThan(5);
  expect(r.dbHeads, 'a dumbbell has two heads').toBe(2); expect(r.barDisc, 'the tib bar keeps its plate').toBe(1); expect(r.kbDisc, 'and the bell has none').toBe(0);
});

test('sled work earns its muscles now that it is logged in sets, and the named moves say where they come from', async ({ page }) => {
  const r = await page.evaluate(() => ({ push: muscleContribForVar(U('sled-push')), drag: muscleContribForVar(U('sled-drag')), barrow: muscleContribForVar(U('wheelbarrow-carry')), titanic: muscleContribForVar(U('kb-titanic')),
    sums: FLOOR_ROWS.map(x => { const c = muscleContribForVar(U(x[1])); return c ? Math.round(Object.values(c).reduce((a, b) => a + b, 0) * 100) : -1; }).filter(n => n !== 100),
    origin: ['kb-titanic', 'kb-mother-ducker', 'db-death-frogs', 'kb-reaper'].map(id => { try { const i = VAR_INDEX.get(U(id)), o = exerciseOrigin(i.variation, i.family); return JSON.stringify(o).includes('Deravanesian'); } catch (e) { return 'no exerciseOrigin: ' + e.message; } }),
    steps: [stepLen(U('db-walking-lunge')), stepLen(U('goblet-duck-walk')), stepLen(U('wheelbarrow-sled-push')), stepLen(U('backward-bear-crawl'))] }));
  expect(Object.keys(r.push)[0]).toBe('quads'); expect(r.drag.quads).toBeGreaterThan(0.6); expect(r.barrow['forearm-flexors']).toBeGreaterThan(0.2); expect(r.titanic.obliques).toBeGreaterThan(0.4);
  expect(r.sums, 'every credit adds up to 1').toEqual([]);
  expect(r.origin).toEqual([true, true, true, true]);
  expect(r.steps, 'a lunge step is longer than a sled step, which is longer than a crawl or a duck walk (at 170 cm)').toEqual([0.85, 0.29, 0.56, 0.34]);
});
