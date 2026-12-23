import { test, expect } from '@playwright/test';
// feat 963 - the 79 exercises the gap audit found missing: found by the words people use, logged the way they are done, listed where you would look for them, with a set-up guide
// where one fits. That each has its text, its level, its credit and a drawing of its own is checked with the other new ones in neglect955.spec.mjs. All data here is made up.
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof EX_AKA === 'object' && typeof guideFix === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u)); if (!e) throw new Error('no exercise ' + id); return e[0]; };
    window.FIND = q => { resetPickerNormalFilters(); modalState.pickerSearch = q; return filterVariations().flatMap(g => g.variations); }; });
});

test('a complaint, a nickname or a piece of kit finds the exercise', async ({ page }) => {
  const W = { 'carpal tunnel': 'median-nerve-glide', 'frozen shoulder': 'finger-wall-walk', 'codman': 'shoulder-pendulum', 'pulled hamstring': 'askling-extender', "jumper's knee": 'single-leg-decline-squat', 'jumpers knee': 'leg-extension-hold', 'mckenzie': 'prone-press-up', 'sciatica': 'sciatic-nerve-glide', 'blood pressure': 'handgrip-for-blood-pressure', 'fall prevention': 'one-leg-stand', 'knee replacement': 'heel-slide',
    'rolling thunder': 'rolling-handle-deadlift', 'abrahangs': 'easy-feet-on-hangs', 'no hang': 'finger-edge-lift', 'hrpu': 'hand-release-push-up', 'chair stand': 'sit-to-stand', 'shin box': 'hip-switch-90-90', 'hatfield': 'ssb-split-squat', 'hackenschmidt': 'barbell-hack-squat', 'star excursion': 'clock-reach', 'skating': 'slide-board', 'shot put': 'med-ball-shot-put' };
  const r = await page.evaluate(W => Object.entries(W).filter(([q, id]) => !FIND(q).slice(0, 6).some(v => v.id === id)).map(([q]) => q), W); expect(r).toEqual([]);
});

test('an exercise typed by its exact name comes first, in the picker and in the Reference', async ({ page }) => {
  const r = await page.evaluate(() => { const bare = s => s.toLowerCase().replace(/\(.*/, '').replace(/[^a-z0-9]+/g, '').replace(/s$/, ''), all = [...VAR_INDEX].filter(([u, i]) => listedAtHome(i.family, i.variation)).filter((x, k) => k % 45 === 7), out = { n: all.length };
    out.later = all.map(([, i]) => i.variation.title.replace(/\s*\(.*/, '')).filter(q => { const L = FIND(q); return !L.length || bare(L[0].title) !== bare(q); }); out.first = ['sit up', 'situps', 'Sit-Up', 'monkey bars', 'hub lift'].map(q => FIND(q)[0].id); out.word = FIND('curl')[0].title;
    navTo('reference'); currentSearch = 'sit up'; renderRef(); out.ref = document.querySelector('#panel-reference .exercise[data-id^="ref-"]').dataset.id; return out; });
  expect(r.n).toBeGreaterThan(40); expect(r.later).toEqual([]); expect(r.first).toEqual(['sit-up', 'sit-up', 'sit-up', 'monkey-bars', 'hub-lift']); expect(r.word, 'one word alone still opens its own movement').toContain('Curl'); expect(r.ref).toBe('ref-abs-dynamic');
});

test('each is logged the way it is done, listed where you would look, and has a set-up guide where one fits', async ({ page }) => {
  const r = await page.evaluate(() => { const M = id => { const m = exMode(U(id)); return [m.mode, m.load, m.du].filter(Boolean).join(' '); }, G = id => positionForVar(U(id)), out = {};
    out.log = Object.fromEntries(['farmers-hold', 'one-leg-stand', 'tiptoe-walk', 'butt-walk', 'resisted-sled-sprint', 'monkey-bars', 'razor-curl', 'side-plank-row', 'bear-complex'].map(id => [id, M(id)])); out.free = ['one-leg-stand', 'monkey-bars', 'butt-walk'].map(id => wFree(exMode(U(id))));
    const also = id => FAMILIES.filter(f => secondaryVarsForFamily(f.id).some(x => x.uuid === U(id))).map(f => f.id); out.also = [also('shoulder-pendulum'), also('ring-support-hold'), also('sciatic-nerve-glide')];
    out.none = ['median-nerve-glide', 'shoulder-pendulum', 'ankle-pumps', 'heel-slide'].filter(id => G(id)); out.heavy = ['finger-wall-walk', 'wall-ball-circles', 'band-wall-walk', 'one-leg-stand', 'monkey-bars', 'butt-walk'].filter(id => /weights/.test(Object.values((G(id) || { body: {} }).body).join(' '))); out.guide = ['sit-up', 'reverse-shrug', 'one-leg-stand', 'ssb-split-squat', 'hub-lift'].filter(id => !G(id) || !Object.keys(G(id).body).length);
    const alt = id => { const f = VAR_INDEX.get(U(id)).family; return computeAlternatives(f.mega, f.sub, U(id)).map(a => a.v.title); }; out.alt = [alt('sit-up').length, alt('loaded-march').some(x => /Farmer/.test(x))]; return out; });
  expect(r.log).toEqual({ 'farmers-hold': 'time', 'one-leg-stand': 'time none', 'tiptoe-walk': 'distance st', 'butt-walk': 'distance none st', 'resisted-sled-sprint': 'distance m', 'monkey-bars': 'bodyweight none', 'razor-curl': 'bodyweight vest', 'side-plank-row': 'standard', 'bear-complex': 'standard' }); expect(r.free, 'no weight to type in').toEqual([true, true, true]);
  expect(r.also).toEqual([['corrective'], ['dips'], ['corrective']]); expect(r.none, 'a drill done sitting or lying as you like needs no guide').toEqual([]); expect(r.heavy, 'no weights in the guide of a drill without any').toEqual([]); expect(r.guide).toEqual([]); expect(r.alt[0]).toBeGreaterThan(2); expect(r.alt[1], 'two weights in the hands: a carry on the spot').toBe(true);
});

test('the drawings do what the texts say: the stick keeps its three points, the bar stays behind the legs, the hands leave the floor, one hand always holds a rung', async ({ page }) => {
  const r = await page.evaluate(() => { const L = Array.from({ length: 21 }, (_, k) => k / 20), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0)), all = (F, f) => F.every(f), span = (F, f) => { const v = F.map(f); return Math.max(...v) - Math.min(...v); }, still = (F, f) => all(F, q => d(f(q), f(F[0])) < 1);
    const see = id => { const sp = rsRoutedSpec(id); return L.map(s => { const J = rsFrame(sp, s), X = J.xf || (q => q); return { hip: X(J.hip), head: X(J.head), hand: J.arms.map(a => X(a.grip)), sh: J.arms.map(a => X(a.sh)), knee: J.legs.map(l => X(l.knee)), foot: J.legs.map(l => X(l.ankle)), props: (typeof sp.props === 'function' ? sp.props(J) : sp.props) || [] }; }); };
    const off = (p, a, b) => { const u = [b[0] - a[0], b[1] - a[1]]; return ((p[0] - a[0]) * u[1] - (p[1] - a[1]) * u[0]) / Math.hypot(u[0], u[1]); }, runs = (F, f) => F.filter((q, i) => f(q) && !(i && f(F[i - 1]))).length, arm = q => d(q.sh[0], q.hand[0]), o = {}; let F;
    F = see('hip-hinge-stick'); { const s = q => q.props.find(p => p[5] === 'wood'); o.stick = [span(F, q => off(q.head, s(q)[1], s(q)[2])), span(F, q => off(q.hip, s(q)[1], s(q)[2])), F[0].head[1] - F[20].head[1]]; }
    F = see('bridge-ball-squeeze'); o.ball = all(F, q => { const b = q.props.find(p => p[0] === 'ball'); return Math.abs(b[1][2]) < 1 && q.knee.every(k => d(k, b[1]) < 18); });
    F = see('barbell-hack-squat'); o.hack = [all(F, q => q.hand.every((h, i) => h[0] < q.foot[i][0] - 8 && h[0] < q.knee[i][0] - 8)), F[0].hand[0][1], F[20].hand[0][1]];
    F = see('hand-release-push-up'); o.release = [arm(F[0]), F[10].hand[0][1], F[20].hand[0][1], F[20].hand[0][2], F[20].hip[1] - F[10].hip[1]];
    F = see('side-plank-clamshell'); o.clam = [all(F, q => d(q.foot[0], q.foot[1]) < 12), span(F, q => q.knee[0][1]), span(F, q => q.knee[1][1]), F[0].props.some(p => p[5] === 'loop')];
    F = see('bear-complex'); o.bear = [F[0].hand[0][1], F[20].hand[0][1], runs(F, q => q.hand[0][1] > 195), runs(F, q => q.hip[1] < 60 && q.hand[0][1] > 85)];
    F = see('monkey-bars'); o.bars = Math.max(...F.map(q => Math.min(...q.hand.map(h => Math.min(...q.props.filter(p => p[5] === 'steel').map(p => Math.hypot(h[0] - p[1][0], h[1] - p[1][1])))))));
    F = see('one-leg-stand'); o.stand = [still(F, q => q.foot[0]), F[20].foot[1][1] - F[0].foot[1][1]]; F = see('razor-curl'); o.razor = [still(F, q => q.knee[0]), F[0].hip[0], F[20].hip[0]];
    F = see('heel-to-toe-walk').filter(q => q.foot.every(f => f[1] < 7.2)); o.line = [F.length, all(F, q => q.foot.every(f => Math.abs(f[2]) < 1) && Math.abs(Math.abs(q.foot[0][0] - q.foot[1][0]) - 35) < 2)];
    F = see('sit-to-stand'); o.sit = [still(F, q => q.foot[0]) && still(F, q => q.foot[1]), F[0].hip[1], F[20].hip[1]]; F = see('ring-support-hold'); o.rings = [F[20].foot[0][1], arm(F[20])];
    F = see('clock-reach'); o.clock = [still(F, q => q.foot[1]), Math.max(...F.map(q => q.foot[0][0])), Math.max(...F.map(q => q.foot[0][2])), Math.min(...F.map(q => q.foot[0][0]))]; F = see('ankle-pumps'); o.pumps = still(F, q => q.knee[0]);
    F = see('press-to-handstand'); o.press = [still(F, q => q.hand[0]), Math.min(...F.map(arm)), F[20].foot[0][1]]; return o; });
  expect(r.stick[0], 'the head stays on the stick').toBeLessThan(1); expect(r.stick[1], 'and so does the tailbone').toBeLessThan(1); expect(r.stick[2], 'while he bends').toBeGreaterThan(25);
  expect(r.ball, 'the ball stays between the knees').toBe(true); expect(r.hack[0], 'the bar behind the legs').toBe(true); expect(r.hack[1], 'the plates on the floor').toBeLessThan(24); expect(r.hack[2]).toBeGreaterThan(78);
  expect(r.release[0], 'elbows locked at the top').toBeGreaterThan(66); expect(r.release[1]).toBeLessThan(4); expect(r.release[2], 'the hands off the floor').toBeGreaterThan(12); expect(r.release[3], 'the arms out to the sides').toBeGreaterThan(75); expect(Math.abs(r.release[4]), 'while the body lies').toBeLessThan(1);
  expect(r.clam[0], 'the heels together').toBe(true); expect(r.clam[1]).toBeGreaterThan(20); expect(r.clam[2], 'only the top knee opens').toBeLessThan(1); expect(r.clam[3], 'the band is for later').toBe(false);
  expect(r.bear[0]).toBeLessThan(24); expect(r.bear[1], 'from the floor to the floor').toBeLessThan(24); expect(r.bear.slice(2), 'two presses, two squats').toEqual([2, 2]); expect(r.bars, 'one hand on a rung').toBeLessThan(3);
  expect(r.stand[0]).toBe(true); expect(r.stand[1]).toBeGreaterThan(8); expect(r.razor[0]).toBe(true); expect(r.razor[1], 'from behind the knees').toBeLessThan(-20); expect(r.razor[2], 'to in front of them').toBeGreaterThan(20); expect(r.line[0]).toBeGreaterThan(2); expect(r.line[1], 'heel against toes, on the line').toBe(true);
  expect(r.sit[0]).toBe(true); expect(r.sit[1]).toBeLessThan(55); expect(r.sit[2]).toBeGreaterThan(90); expect(r.rings[0], 'the feet off the floor').toBeGreaterThan(10); expect(r.rings[1]).toBeGreaterThan(66);
  expect(r.clock[0]).toBe(true); expect(r.clock[1], 'to 12').toBeGreaterThan(28); expect(r.clock[2], 'to the side').toBeGreaterThan(40); expect(r.clock[3], 'to 6').toBeLessThan(-40); expect(r.pumps, 'only the feet move').toBe(true); expect(r.press[0]).toBe(true); expect(r.press[1], 'straight arms').toBeGreaterThan(65); expect(r.press[2]).toBeGreaterThan(200);
});
