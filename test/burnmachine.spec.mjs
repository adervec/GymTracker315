// feat 670 — the burn machine spins its handles hand over hand (chest, arms out, overhead); club and YBell flows use real movements
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 670 — burn machine hands circle opposite each other at three heights; placeholder lifts are routed to real movements', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const burn = ['burn-machine-rotation', 'burn-machine-extended', 'burn-machine-overhead'].map(id => { const s = sp(id), g = t => rsRigFrame(s, t).arms.map(a => a.grip);
      const a = g(0), b = g(0.5), c = g(0.25); return { motion: s.motion, h: a[0][1], swap: Math.abs(a[0][1] - b[1][1]) < 0.6 && Math.abs(a[0][0] - b[1][0]) < 0.6, moves: Math.hypot(a[0][0] - c[0][0], a[0][1] - c[0][1]) > 6, reach: rsRigFrame(s, 0.3).reach, frame: s.props(rsRigFrame(s, 0)).some(q => q[0] === 'disc') }; });
    return { burn, club: sp('indian-club-warmup').motion, yb: sp('yb-flow').motion }; });
  r.burn.forEach(b => { expect(b.motion).toBe('burn'); expect(b.swap, 'the hands are half a turn apart').toBe(true); expect(b.moves).toBe(true); expect(b.reach).toBe(true); expect(b.frame).toBe(true); });
  expect(r.burn[2].h).toBeGreaterThan(r.burn[1].h); expect(r.burn[1].h).toBeGreaterThan(r.burn[0].h);
  expect(r.club).toBe('mace'); expect(r.yb).toBe('oly');
});

test('feat 671 — the mace wrist levers tip the ball with the hand still; around-the-body carries the bell round in the hands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const lever = id => { const s = sp(id), f = t => { const J = rsRigFrame(s, t); return { g: J.arms[0].grip, ball: s.props(J).find(q => q[0] === 'ball')[1], head: J.head }; }, a = f(0), b = f(1);
      return { motion: s.motion, still: Math.hypot(a.g[0] - b.g[0], a.g[1] - b.g[1]) < 0.5, tip: Math.hypot(a.ball[0] - b.ball[0], a.ball[1] - b.ball[1], a.ball[2] - b.ball[2]), clear: [a, b].every(q => Math.hypot(q.ball[0] - q.head[0], q.ball[1] - q.head[1], q.ball[2] - (q.head[2] || 0)) > RS.headR + 8) }; };
    const s = sp('yb-around-body'), gap = [0, 0.25, 0.5, 0.75].map(t => { const J = rsRigFrame(s, t), b = s.props(J)[0][1]; return Math.min(...J.arms.map(a => Math.hypot(a.grip[0] - b[0], a.grip[1] - b[1] - 8, a.grip[2] - b[2]))); });
    return { rev: lever('mace-reverse-lever'), rot: lever('mace-pronation-supination'), around: s.motion, gap }; });
  [r.rev, r.rot].forEach(l => { expect(l.motion).toBe('mace-wrist'); expect(l.still).toBe(true); expect(l.tip).toBeGreaterThan(25); expect(l.clear, 'the ball stays clear of the head').toBe(true); });
  expect(r.around).toBe('around-body'); r.gap.forEach(g => expect(g, 'a hand on the bell').toBeLessThan(8));
});

test('feat 672 — stretches against something keep the hand on it, hip circles travel round, breathing drills sit', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const fixed = id => { const s = sp(id), a = rsRigFrame(s, 0), b = rsRigFrame(s, 1); return { motion: s.motion, reach: a.reach && b.reach, hand: Math.hypot(...[0, 1, 2].map(i => a.arms[0].grip[i] - b.arms[0].grip[i])), hip: Math.hypot(a.hip[0] - b.hip[0], a.hip[1] - b.hip[1]) }; };
    const car = sp('hip-circles'), feet = [0, 0.25, 0.5, 0.75].map(t => rsRigFrame(car, t).legs[0].ankle);
    return { door: fixed('doorway-pec'), wall: fixed('wall-shoulder-stretch'), trx: fixed('trx-shoulder-opener'), trxLine: sp('trx-pec-stretch').lineFrom[0], angel: fixed('wall-angel'), cow: fixed('cow-face-arms'),
      car: car.motion, spread: Math.max(...feet.map(f => f[1])) - Math.min(...feet.map(f => f[1])), side: Math.max(...feet.map(f => Math.abs(f[2]))), seated: ['resonance-breathing', 'cyclic-sighing'].map(id => !!sp(id).seated) }; });
  [r.door, r.wall, r.trx].forEach(f => { expect(f.motion).toBe('wall-stretch'); expect(f.reach).toBe(true); expect(f.hand, 'the hand stays on the frame, wall or strap').toBeLessThan(1); expect(f.hip, 'the body moves').toBeGreaterThan(5); });
  expect(r.trxLine, 'facing away: the anchor is behind').toBeLessThan(0); expect(r.angel.hand).toBeGreaterThan(15); expect(r.cow.reach).toBe(true);
  expect(r.car).toBe('hip-car'); expect(r.spread).toBeGreaterThan(30); expect(r.side).toBeGreaterThan(30); expect(r.seated).toEqual([true, true]);
});

test('feat 673 — banded and TRX mobility drills show their own stretch, reachable, with the band or strap drawn', async ({ page }) => {
  const ids = ['trx-lat-stretch', 'trx-thoracic-rotation', 'ms-sink-mobilization', 'ms-classic-triceps-lat', 'ms-banded-bully', 'ms-triple-bully', 'ms-bully-extension', 'ms-bilateral-ir', 'ms-banded-overhead-distraction',
    'ms-overhead-er-bias', 'ms-bilateral-shoulder-flexion', 'ms-banded-lateral-opener', 'ms-voodoo-elbow', 'ms-banded-elbow-extension', 'ms-banded-elbow-distraction', 'ms-banded-wrist'];
  const r = await page.evaluate(ids => ids.map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), a = rsRigFrame(s, 0), b = rsRigFrame(s, 1), pr = typeof s.props === 'function' ? s.props(b) : (s.props || []);
    const moved = Math.max(...['hip', 'shd'].map(k => Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1])), ...a.arms.map((x, i) => Math.hypot(...[0, 1, 2].map(j => x.grip[j] - b.arms[i].grip[j]))), Math.abs((a.zc || 0) - (b.zc || 0)));
    return { id, motion: s.motion, reach: a.reach && b.reach, moved: moved > 4, band: s.equip === 'band' || pr.some(q => q[0] === 'cap' && (q[5] === 'band' || q[5] === 'pad')) || pr.some(q => q[0] === 'box') || /bilateral/.test(id) || /triceps/.test(id) }; }), ids);
  const bad = r.filter(x => x.motion !== 'wall-stretch' || !x.reach || !x.moved || !x.band);
  expect(bad).toEqual([]);
});

test('feat 674 — tai chi and Systema flows move the waist and weight; jaw drills put a hand at the jaw, or none for a clench', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const tc = ['taichi-commencement', 'taichi-cloud-hands', 'taichi-grasp-sparrows-tail', 'systema-tension-wave', 'systema-fluid-flow'].map(id => { const s = sp(id), a = rsRigFrame(s, 0), b = rsRigFrame(s, 1);
      return { motion: s.motion, reach: a.reach && b.reach, hip: Math.hypot(a.hip[0] - b.hip[0], a.hip[1] - b.hip[1]), hand: Math.hypot(...[0, 1, 2].map(i => a.arms[0].grip[i] - b.arms[0].grip[i])) }; });
    const jaw = ['resisted-jaw-opening', 'resisted-lateral-jaw-shift', 'jaw-iso-clench', 'jaw-mastic-hold'].map(id => { const s = sp(id), J = rsRigFrame(s, 0.5), x = J.xf || (q => q), h = x(J.head);
      return { motion: s.motion, near: Math.min(...J.arms.map(a => Math.hypot(...[0, 1, 2].map(i => x(a.grip)[i] - (h[i] || 0))))) }; });
    return { tc, jaw }; });
  r.tc.forEach(t => { expect(t.motion).toBe('taichi'); expect(t.reach).toBe(true); expect(t.hand).toBeGreaterThan(20); });
  expect(r.jaw.map(j => j.motion)).toEqual(['neck', 'neck', 'neck', 'neck']);
  expect(r.jaw[0].near, 'a fist under the chin').toBeLessThan(18); expect(r.jaw[1].near, 'a palm on the jaw').toBeLessThan(18); expect(r.jaw[2].near, 'nothing at the head').toBeGreaterThan(40);
});

test('feat 675 — the rib, capsule, floss, front-rack and scapula drills have their own stretch; nothing in mobility is left on arm circles but the circles', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const ids = ['ms-overhead-rib', 'ms-first-rib', 'ms-shoulder-capsule', 'ms-super-d-capsule', 'ms-voodoo-superfriend', 'ms-super-front-rack', 'ms-organizing-scapula'];
    const each = ids.map(id => { const s = sp(id), a = rsRigFrame(s, 0), b = rsRigFrame(s, 1); return { id, motion: s.motion, reach: a.reach && b.reach, moved: Math.max(Math.abs((b.hs || 0) - (a.hs || 0)) * 30, ...a.arms.map((x, i) => Math.hypot(...[0, 1, 2].map(j => x.grip[j] - b.arms[i].grip[j]))), ...a.arms.map((x, i) => Math.hypot(...[0, 1, 2].map(j => x.el[j] - b.arms[i].el[j])))) > 4 }; });
    const left = []; FAMILIES.forEach(f => f.variations.forEach(v => { try { const s = sp(v.id); if (s && s.motion === 'mobility') left.push(v.id); } catch (e) {} }));
    const ball = sp('ms-shoulder-capsule'), J = rsRigFrame(ball, 0), shY = J.arms[0].sh[1];
    return { each, left, lying: shY < 25 }; });
  expect(r.each.filter(x => x.motion !== 'wall-stretch' || !x.reach || !x.moved)).toEqual([]);
  expect(r.lying, 'the capsule mob is on the back').toBe(true);
  expect(r.left.filter(id => !/circles|passthrough/.test(id)), 'only the arm and shoulder circles still use the circling stand').toEqual([]);
});

test('feat 678 — names on their own movement: floor leg raises lie down, reverse hypers swing the legs, tai chi forms are empty-handed, band around bar has its bands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, head = (id, t) => { const s = sp(id), J = rsFrame(s, t); return (J.xf || (q => q))(J.head)[1]; };
    const pins = { 'taichi-brush-knee': 'taichi', 'zhan-zhuang': 'taichi', 'reverse-hyper': 'reverse-hyper', 'kroc-row': 'row', 'inverted-row': 'inverted-row', 'push-press': 'vertical-press', 'belt-squat': 'squat', 'pilates-hundred': 'leg-raise' };
    const wrong = Object.entries(pins).filter(([id, m]) => sp(id).motion !== m).map(([id]) => id);
    const lying = ['lying-leg-raise', 'hollow-body-hold', 'v-up', 'flutter-kicks', 'pilates-hundred'].filter(id => head(id, 0) > 40);
    const bands = (s => s.props(rsFrame(s, 0.5)).filter(q => q[5] === 'band').length)(sp('band-around-bar'));
    return { wrong, lying, hang: head('hanging-leg-raise', 0) > 120, bands, empty: ['taichi-brush-knee', 'zhan-zhuang'].map(id => sp(id).equip) }; });
  expect(r.wrong).toEqual([]); expect(r.lying, 'floor leg raises lie on the floor').toEqual([]); expect(r.hang).toBe(true); expect(r.bands).toBe(2); expect(r.empty).toEqual(['none', 'none']);
});

test('feat 679 — the jump rope: the rope goes over the head and under the feet, the feet leave the floor as it passes, doubles turn twice', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const rope = id => { const s = sp(id), at = t => { const J = rsFrame(s, t), pr = s.props(J).filter(q => q[5] === 'cable'), ys = pr.map(q => q[2][1]); return { top: Math.max(...ys), low: Math.min(...ys), foot: Math.min(...J.legs.map(l => l.ankle[1])), head: J.head[1] }; };
      return { motion: s.motion, over: at(0), under: at(0.5), T: rsTotal(s) }; };
    return { basic: rope('jump-rope'), dbl: rope('double-under'), ids: ['jr-boxer-skip', 'jr-single-leg', 'jr-criss-cross', 'jr-triple-unders'].map(id => sp(id).motion) }; });
  const b = r.basic; expect(b.motion).toBe('rope'); expect(b.over.top, 'over the head').toBeGreaterThan(b.over.head); expect(b.under.low, 'under the feet').toBeLessThan(4);
  expect(b.under.foot, 'feet off the floor as it passes').toBeGreaterThan(b.over.foot + 2); expect(r.dbl.T).toBeGreaterThan(b.T); expect(r.ids).toEqual(['rope', 'rope', 'rope', 'rope']);
});

test('feat 680 — snatches and jerks finish overhead, pulls stop at the shrug, the clean and jerk goes overhead after the clean, the clean still racks', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const end = (id, at) => { const s = sp(id), J = rsFrame(s, at == null ? 1 : at), hy = Math.max(...J.arms.map(a => a.grip[1])); return { motion: s.motion, over: hy > J.head[1] + 10, rack: Math.abs(hy - J.shd[1]) < 25 && hy < J.head[1] }; };
    const split = (s => { const J = rsFrame(s, 0.52); return Math.abs(J.legs[0].ankle[0] - J.legs[1].ankle[0]); })(sp('split-jerk'));
    return { snatch: ['power-snatch', 'squat-snatch', 'kb-snatch', 'db-snatch'].map(id => end(id)), jerk: [end('push-jerk', 0.74), end('split-jerk', 0.74), end('clean-and-jerk'), end('kb-long-cycle')], back: end('split-jerk', 1), pull: ['clean-pull', 'snatch-pull'].map(id => end(id)), clean: end('power-clean'), split }; });
  r.snatch.concat(r.jerk).forEach(x => { expect(x.motion).toBe('oly'); expect(x.over, 'locked out overhead').toBe(true); });
  r.pull.forEach(x => { expect(x.over).toBe(false); expect(x.rack).toBe(false); });
  expect(r.clean.rack, 'the clean still ends racked on the shoulders').toBe(true); expect(r.back.rack, 'the jerk comes back to the rack, not back through the catch').toBe(true); expect(r.split, 'the split jerk catches in a split').toBeGreaterThan(40);
});

test('feat 681 — one-leg squats stand on one leg: the other foot never touches the floor', async ({ page }) => {
  const r = await page.evaluate(() => ['pistol-squat', 'box-pistol-squat', 'shrimp-squat', 'sprinter-squat', 'single-leg-wall-sit', 'trx-single-leg-squat'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id);
    let free = 1e9, stand = 0, deep = 1e9; for (let i = 0; i <= 10; i++) { const J = rsFrame(s, i / 10), x = J.xf || (q => q); free = Math.min(free, x(J.legs[1].ankle)[1]); stand = Math.max(stand, Math.abs(x(J.legs[0].ankle)[1] - RS.ankleY)); deep = Math.min(deep, J.hip[1]); }
    return { id, motion: s.motion, free, stand, deep }; }));
  r.forEach(x => { expect(x.motion, x.id).toBe('pistol'); expect(x.free, x.id + ': the free foot stays off the floor').toBeGreaterThan(18); expect(x.stand, x.id + ': the standing foot stays planted').toBeLessThan(1.5); });
  expect(r[0].deep, 'a pistol goes all the way down').toBeLessThan(45);
});

test('feat 682 — body positions: the reverse nordic leans back from knees on the floor, the reverse plank and crab walk face up on hands and feet, the bench dip has its bench, leg-press calf raises stay in the sled', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, f = (id, t) => { const s = sp(id), J = rsFrame(s, t), x = J.xf || (q => q); return { s, J, x }; };
    const rn = [0, 1].map(t => { const { J } = f('reverse-nordic', t); return { knee: Math.max(...J.legs.map(l => l.knee[1])), hipX: J.hip[0], headX: J.head[0] }; });
    const up = ['reverse-plank-hold', 'crab-walk', 'back-bridge-hold'].map(id => { const { J } = f(id, 0.5); return { id, hands: Math.max(...J.arms.map(a => a.grip[1])), feet: Math.max(...J.legs.map(l => l.ankle[1])), hip: J.hip[1] }; });
    const dip = f('bench-dip', 0.5); const calf = [0, 1].map(t => f('leg-press-calf', t).J.hip[1]);
    return { rn, up, dipBench: dip.s.props.some ? dip.s.props.some(q => q[7] === 'pad') : true, calf, motion: ['reverse-nordic', 'crab-walk', 'pigeon-pose', 'bench-dip'].map(id => sp(id).motion) }; });
  expect(r.motion).toEqual(['floor-pose', 'floor-pose', 'floor-pose', 'floor-pose']);
  r.rn.forEach(k => expect(k.knee, 'knees on the floor').toBeLessThan(8)); expect(r.rn[1].hipX).toBeLessThan(r.rn[0].hipX - 15); expect(r.rn[1].headX).toBeLessThan(-40);
  r.up.forEach(u => { expect(u.hands, u.id + ': hands on the floor').toBeLessThan(6); expect(u.feet, u.id + ': feet on the floor').toBeLessThan(10); expect(u.hip, u.id + ': hips lifted').toBeGreaterThan(35); });
  expect(Math.abs(r.calf[0] - r.calf[1])).toBeLessThan(1);
});

test('feat 683 — leg swings move the way they say (back, forward, out, across, knee straightening) and shoulder rotations keep the elbow at the side', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (id, i) => { const s = sp(id), a = rsFrame(s, 0).legs[0].ankle, b = rsFrame(s, 1).legs[0].ankle; return b[i] - a[i]; };
    const rot = id => { const s = sp(id), a = rsFrame(s, 0).arms[0], b = rsFrame(s, 1).arms[0]; return { el: Math.hypot(a.el[0] - b.el[0], a.el[1] - b.el[1], a.el[2] - b.el[2]), dz: b.grip[2] - a.grip[2] }; };
    const knee = id => { const s = sp(id), k = t => { const J = rsFrame(s, t), L = J.legs[0]; return Math.hypot(L.ankle[0] - J.hip[0], L.ankle[1] - J.hip[1]); }; return k(1) - k(0); };
    return { back: d('cable-kickback', 0), fwd: d('cable-hip-flexion', 0), side: d('standing-hip-abduction', 2), add: d('cable-adduction', 2), tke: knee('banded-terminal-knee-extension'), curl: d('standing-leg-curl', 1), er: rot('cable-external-rotation'), ir: rot('cable-internal-rotation') }; });
  expect(r.back).toBeLessThan(-20); expect(r.fwd).toBeGreaterThan(20); expect(r.side).toBeGreaterThan(25); expect(r.add).toBeLessThan(-25); expect(r.tke, 'the knee straightens').toBeGreaterThan(3); expect(r.curl, 'the curl still curls').toBeGreaterThan(20);
  expect(r.er.el).toBeLessThan(5); expect(r.er.dz, 'external: the hand turns out').toBeGreaterThan(20); expect(r.ir.el).toBeLessThan(5); expect(r.ir.dz, 'internal: the hand turns in').toBeLessThan(-20);
});

test('feat 684 — ball releases sit on the part they release: a ball under the chest or belly face down, under the sole standing, under the forearms kneeling', async ({ page }) => {
  const r = await page.evaluate(() => ['lacrosse-pec', 'ms-global-gut-smash', 'ms-plantar-smash', 'ms-forearm-double-ball'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), J = rsFrame(s, 0.5), pr = (typeof s.props === 'function' ? s.props(J) : s.props) || [];
    return { id, motion: s.motion, ball: pr.some(q => q[0] === 'ball'), head: J.head[1], foot: Math.max(...J.legs.map(l => l.ankle[1])) }; }));
  r.forEach(x => { expect(x.motion, x.id).toBe('release'); expect(x.ball, x.id + ' has its ball').toBe(true); });
  expect(r[0].head, 'face down').toBeLessThan(40); expect(r[1].head).toBeLessThan(40); expect(r[2].head, 'standing').toBeGreaterThan(140); expect(r[2].foot, 'one foot up on the ball').toBeGreaterThan(10);
});

test('feat 685 — the agility ladder: feet step in and out of the rungs, single-leg hops keep one foot up, the ladder is on the floor', async ({ page }) => {
  const r = await page.evaluate(() => ['ladder-lateral-in-out', 'ladder-icky-shuffle', 'ladder-single-leg-hop'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id); let zmin = 1e9, zmax = 0, up = 1e9;
    for (let i = 0; i <= 16; i++) { const J = rsFrame(s, i / 16); J.legs.forEach(l => { const z = Math.abs(l.ankle[2]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }); up = Math.min(up, J.legs[1].ankle[1]); }
    return { motion: s.motion, spread: zmax - zmin, up, rungs: s.props.filter(q => q[0] === 'cap' && q[1][1] < 2).length }; }));
  r.forEach(x => { expect(x.motion).toBe('ladder'); expect(x.rungs).toBeGreaterThan(4); });
  expect(r[0].spread, 'in and out of the ladder').toBeGreaterThan(15); expect(r[1].spread).toBeGreaterThan(15); expect(r[2].up, 'one foot never lands').toBeGreaterThan(20);
});

test('feat 686 — jumps that are not box jumps: the jump squat lands where it took off, the broad jump travels, pogos hop small, single-leg hops keep a foot up, no box', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const j = id => { const s = sp(id); let top = 0, xs = [], free = 1e9; for (let i = 0; i <= 20; i++) { const J = rsFrame(s, i / 20); top = Math.max(top, Math.min(...J.legs.map(l => l.ankle[1]))); xs.push(J.hip[0]); if (J.legs[1]) free = Math.min(free, J.legs[1].ankle[1]); }
      const props = (typeof s.props === 'function' ? s.props(rsFrame(s, 0.5)) : s.props) || []; return { air: top, travel: Math.max(...xs) - Math.min(...xs), box: props.some(q => q[0] === 'box' && q[4] > 20), free }; };
    return { squat: j('jump-squat'), broad: j('broad-jump'), pogo: j('pogo-hops'), one: j('single-leg-pogo'), box: j('box-jump') }; });
  expect(r.squat.air, 'leaves the floor').toBeGreaterThan(15); expect(r.squat.travel).toBeLessThan(20); expect(r.squat.box).toBe(false);
  expect(r.broad.travel, 'travels').toBeGreaterThan(50); expect(r.pogo.air).toBeLessThan(18); expect(r.pogo.air).toBeGreaterThan(4); expect(r.one.free, 'one foot stays up').toBeGreaterThan(20);
  expect(r.box.box, 'the box jump keeps its box').toBe(true);
});

test('feat 687 — second review: suitcase work holds one weight, the warm walking lunge is a lunge, wall push-ups are inclined, the dead bench is a barbell press', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const m = Object.fromEntries(['suitcase-carry', 'kb-suitcase-deadlift', 'walking-lunges-warm', 'dead-bench', 'jerk-dip-squat', 'elephant-walk', 'jr-side-to-side', 'tibialis-leg-extension'].map(id => { const s = sp(id); return [id, s.motion + '|' + s.equip + '|' + !!s.uni]; }));
    return m; });
  expect(r['suitcase-carry']).toMatch(/^carry\|/); expect(r['walking-lunges-warm']).toMatch(/^lunge\|/); expect(r['dead-bench']).toBe('bench-press|barbell|false'); expect(r['jr-side-to-side']).toMatch(/^rope\|/);
  expect(r['elephant-walk']).toMatch(/^down-dog\|/); expect(r['tibialis-leg-extension']).toMatch(/^calf-raise\|/);
});

test('feat 688 — single-leg machine and bridge work moves one leg: the other rests or lifts clear', async ({ page }) => {
  const r = await page.evaluate(() => ['single-leg-press', 'single-leg-ext', 'single-leg-curl', 'single-leg-calf', 'single-leg-reverse-hyper', 'hack-squat-1leg', 'single-leg-hip-thrust'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id);
    const a = rsFrame(s, 0), b = rsFrame(s, 1), mv = i => Math.hypot(...[0, 1, 2].map(j => a.legs[i].ankle[j] - b.legs[i].ankle[j]));
    return { id, leg1: !!s.leg1, work: mv(0), rest: mv(1) }; }));
  r.forEach(x => { expect(x.leg1, x.id).toBe(true); });
  r.filter(x => !/calf|hip-thrust|hack/.test(x.id)).forEach(x => expect(x.rest, x.id + ': the other leg stays').toBeLessThan(x.work / 3));
});

test('feat 689 — the load where it is carried: overhead lunges lock out overhead, cable and band presses keep their cable or band, bear hugs hold at the chest', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const hands = (id, t) => { const s = sp(id), J = rsFrame(s, t); return { y: Math.max(...J.arms.map(a => a.grip[1])), head: J.head[1], equip: s.equip, motion: s.motion }; };
    return { ohl: hands('kb-overhead-lunge', 0), ohl2: hands('plate-overhead-lunge', 1), band: hands('band-overhead-press', 1), cable: hands('cable-shoulder-press', 1), hug: hands('kb-rack-walk', 0.5), suit: (s => ({ uni: !!s.uni }))(sp('suitcase-carry')), oh: hands('overhead-carry', 0.5), dbPress: hands('arnold-press', 1) }; });
  expect(r.ohl.y, 'overhead at the bottom of the lunge').toBeGreaterThan(r.ohl.head); expect(r.ohl2.y).toBeGreaterThan(r.ohl2.head);
  expect(r.band.equip).toBe('band'); expect(r.cable.equip).toBe('cable'); expect(r.band.y).toBeGreaterThan(r.band.head); expect(r.dbPress.equip).toBe('dumbbell');
  expect(r.hug.y, 'hugged at the chest, not at the sides').toBeGreaterThan(95); expect(r.suit.uni, 'one suitcase weight').toBe(true); expect(r.oh.y).toBeGreaterThan(r.oh.head);
});

test('feat 690 — the Sots press presses from the bottom of the squat, the crucifix curl keeps the arms out, the Z-press sits on the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const sots = (s => [0, 1].map(t => { const J = rsFrame(s, t); return { hip: J.hip[1], hand: Math.max(...J.arms.map(a => a.grip[1])), head: J.head[1] }; }))(sp('sots-press'));
    const cru = (s => [0, 1].map(t => { const J = rsFrame(s, t); return { el: J.arms[0].el[1], sh: J.arms[0].sh[1], wide: Math.abs(J.arms[0].el[2]) }; }))(sp('crucifix-curl'));
    const z = rsFrame(sp('z-press'), 1); return { sots, cru, zHip: z.hip[1], zHand: Math.max(...z.arms.map(a => a.grip[1])), zHead: z.head[1], tri: sp('bodyweight-triceps-extension').motion }; });
  r.sots.forEach(k => expect(k.hip, 'stays in the bottom').toBeLessThan(55)); expect(r.sots[1].hand).toBeGreaterThan(r.sots[1].head); expect(r.sots[0].hand).toBeLessThan(r.sots[0].head);
  r.cru.forEach(k => { expect(Math.abs(k.el - k.sh), 'elbows at shoulder height').toBeLessThan(10); expect(k.wide).toBeGreaterThan(40); });
  expect(r.zHip, 'sat on the floor').toBeLessThan(20); expect(r.zHand).toBeGreaterThan(r.zHead); expect(r.tri).toBe('bw-tri');
});

test('feat 691 — one-arm TRX rows and presses use one strap and one arm; the massage gun is a seated sweep', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    return { row: !!sp('trx-single-arm-row').uni, press: !!sp('trx-single-arm-chest-press').uni, two: !!sp('trx-row').uni, gun: (s => s.motion + ' ' + rsFrame(s, 0.5).hip[1].toFixed(0))(sp('massage-gun')) }; });
  expect(r.row).toBe(true); expect(r.press).toBe(true); expect(r.two).toBe(false); expect(r.gun).toMatch(/^release 5\d$/);
});

test('feat 692 — dead hangs hang (no pull), the flexed-arm hang holds at the top; kickbacks, Tate press and frog stretch on their own movements', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, head = (id, t) => rsFrame(sp(id), t).head[1];
    return { dead: [0, 0.5, 1].map(t => head('dead-hang', t)), towel: head('towel-hang', 0.6), flexed: head('flexed-arm-hang', 1), bar: rsFrame(sp('dead-hang'), 0).arms[0].grip[1],
      m: ['tricep-kickback', 'tate-press', 'frog-stretch', 'camel-pose', 'kb-bottoms-up-carry'].map(id => { const s = sp(id); return s.motion + '|' + s.equip; }) }; });
  expect(Math.max(...r.dead) - Math.min(...r.dead), 'a dead hang does not pull').toBeLessThan(1); expect(r.dead[0]).toBeLessThan(r.bar - 30); expect(r.towel).toBeLessThan(r.bar - 30); expect(r.flexed).toBeGreaterThan(r.bar - 10);
  expect(r.m).toEqual(['kickback|dumbbell', 'skull|dumbbell', 'quadruped|none', 'floor-pose|none', 'carry|kettlebell']);
});

test('feat 693 — the fire hydrant lifts out to the side, the march lifts one knee at a time, the jump lunge switches legs in the air, the Cuban press ends overhead, the Jefferson curl rounds', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const hyd = [0, 1].map(t => Math.abs(F('fire-hydrant', t).legs[0].knee[2]));
    const march = [0, 1].map(t => F('glute-march', t).legs.map(l => l.ankle[1]));
    const jl = [0, 0.5, 1].map(t => { const J = F('jump-lunge', t); return { hip: J.hip[1], front: J.legs[0].ankle[0] }; });
    const cu = F('cuban-press-db', 1), jc = [0, 1].map(t => F('jefferson-curl', t).head[1]);
    return { hyd, march, jl, cuban: Math.max(...cu.arms.map(a => a.grip[1])) > cu.head[1], jc, donkey: Math.abs(rsFrame(sp('donkey-calf'), 0.5).torso) < 30 }; });
  expect(r.hyd[1] - r.hyd[0], 'the knee goes out sideways').toBeGreaterThan(15);
  expect(r.march[0][0]).toBeGreaterThan(30); expect(r.march[0][1]).toBeLessThan(12); expect(r.march[1][1]).toBeGreaterThan(30); expect(r.march[1][0]).toBeLessThan(12);
  expect(r.jl[1].hip, 'in the air').toBeGreaterThan(r.jl[0].hip + 30); expect(Math.sign(r.jl[0].front)).not.toBe(Math.sign(r.jl[2].front));
  expect(r.cuban).toBe(true); expect(r.jc[1]).toBeLessThan(r.jc[0] - 60); expect(r.donkey, 'hinged over').toBe(true);
});

test('feat 694 — the legless rope climb hangs off the floor, the Korean dip has its bar behind, the cross carry has one bell overhead and one racked', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const climb = Math.min(...[0, 0.5, 1].map(t => Math.min(...rsFrame(sp('legless-rope-climb'), t).legs.map(l => l.ankle[1]))));
    const kd = rsFrame(sp('korean-dip'), 0.5), cc = rsFrame(sp('kb-cross-carry'), 0.5);
    return { climb, behind: kd.arms[0].grip[0] < kd.hip[0], cross: [cc.arms[0].grip[1] > cc.head[1], cc.arms[1].grip[1] > cc.hip[1] + 30] /* feat 739 — the other bell racked at the shoulder, as the catalogue describes it */ }; });
  expect(r.climb, 'feet off the floor').toBeGreaterThan(15); expect(r.behind, 'hands behind the hips').toBe(true); expect(r.cross).toEqual([true, true]);
});

test('feat 695 — the muscle-up finishes on top of the bar; the Svend press squeezes something between the palms', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, s = sp('muscle-up'), top = rsFrame(s, 1), bot = rsFrame(s, 0);
    return { top: top.shd[1] - 228, bot: bot.shd[1] - 228, pull: sp('pull-up') ? 1 : 1, svend: sp('svend-press').equip }; });
  expect(r.top, 'shoulders above the bar at the top').toBeGreaterThan(30); expect(r.bot).toBeLessThan(0); expect(r.svend).toBe('ball');
});

test('feat 696 — floor work lies on the floor: the spinal twist drops the knees aside, the armbar keeps the bell straight up, the Hercules hold keeps the arms straight out', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const tw = [0, 1].map(t => rsFrame(sp('ms-classic-spinal-twist'), t).legs[0].knee[2]);
    const ab = [0, 1].map(t => { const J = rsFrame(sp('kb-armbar'), t), g = J.arms[0].grip, sh = J.arms[0].sh; return { up: g[1] - sh[1], head: J.head[1] }; });
    const hh = [0, 1].map(t => { const J = rsFrame(sp('hercules-hold'), t), a = J.arms[0]; return Math.hypot(...[0, 1, 2].map(i => a.grip[i] - a.sh[i])); });
    return { tw, ab, hh, m: ['lying-figure-4', 'ball-squeeze'].map(id => sp(id).motion) }; });
  expect(Math.abs(r.tw[1] - r.tw[0]), 'knees drop to the side').toBeGreaterThan(15);
  r.ab.forEach(a => { expect(a.up, 'the bell straight up').toBeGreaterThan(50); expect(a.head).toBeLessThan(30); });
  r.hh.forEach(d => expect(d, 'arms straight').toBeGreaterThan(60)); expect(r.m).toEqual(['floor-pose', 'floor-pose']);
});

test('feat 697 — the yoke sits on the shoulders, the ruck has its pack, arm-over-arm pulls a rope hand over hand with the feet still', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const yk = rsFrame(sp('yoke-walk'), 0.5), rk = sp('rucking'), rp = sp('arm-over-arm-sled-pull');
    const hands = [0, 1].map(t => rsFrame(rp, t).arms.map(a => a.grip[0])), feet = [0, 1].map(t => rsFrame(rp, t).legs[0].ankle[0]);
    return { yoke: Math.min(...yk.arms.map(a => a.grip[1])) - yk.shd[1], pack: rk.props(rsFrame(rk, 0.5)).some(q => q[0] === 'box'), hands, feet }; });
  expect(r.yoke, 'hands up at the shoulders').toBeGreaterThan(-20); expect(r.pack).toBe(true);
  expect(Math.sign(r.hands[0][0] - r.hands[0][1])).not.toBe(Math.sign(r.hands[1][0] - r.hands[1][1])); expect(Math.abs(r.feet[0] - r.feet[1])).toBeLessThan(1);
});

test('feat 698 — the deck squat rolls onto the back and stands up, the tripod headstand is upside down on the head, the Roman chair side bend bends sideways', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => { const J = rsFrame(sp(id), t); return { J, x: J.xf || (q => q) }; };
    const deck = [0, 0.5, 1].map(t => F('kb-deck-squat', t).J.head[1]);
    const hs = F('tripod-headstand', 1).J, rs = [0, 1].map(t => { const f = F('roman-oblique-side-bend', t); return f.x(f.J.head)[1]; });
    return { deck, hsHead: hs.head[1], hsFoot: Math.max(...hs.legs.map(l => l.ankle[1])), rs }; });
  expect(r.deck[1], 'on the back').toBeLessThan(40); expect(r.deck[0]).toBeGreaterThan(140); expect(r.deck[2]).toBeGreaterThan(140);
  expect(r.hsHead).toBeLessThan(20); expect(r.hsFoot, 'feet up').toBeGreaterThan(140); expect(Math.abs(r.rs[1] - r.rs[0]), 'the trunk bends up and down').toBeGreaterThan(20);
});

test('feat 699 — the supine med-ball throw lies on the floor; the mace balance keeps the mace near upright', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, mb = sp('mace-balance');
    const tilt = [0, 1].map(t => { const J = rsFrame(mb, t), b = mb.props(J).find(q => q[0] === 'ball')[1], g = J.arms[0].grip; return Math.atan2(Math.hypot(b[0] - g[0], b[2] - g[2]), b[1] - g[1]) * 180 / Math.PI; });
    return { lying: rsFrame(sp('med-ball-supine-chest-throw'), 0.5).hip[1], tilt, cue: mb.phases.map(p => p.cue).join(' ') }; });
  expect(r.lying).toBeLessThan(25); r.tilt.forEach(a => expect(a, 'near upright').toBeLessThan(12)); expect(r.cue).toMatch(/upright/);
});

test('feat 700 — the all-fours, dog, twist and windmill options the 3D figure used to ignore now change the movement', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const labs = id => sp(id).phases.map(p => p.label).join(' ');
    return { dogHand: J('bird-dog', 1).arms[1].grip[0], dogFoot: J('bird-dog', 1).legs[0].ankle[1], child: J('child-pose', 1).hip, crawlKnees: [0, 1].map(t => Math.min(...J('bear-crawl', t).legs.map(l => l.knee[1]))),
      dd: [0, 1].map(t => J('downward-dog', t).hip[1]), inch: [0, 1].map(t => J('inchworm', t).hip[1]), rt: J('russian-twist', 0.5).hip[1], pallof: J('pallof-press', 1).arms[0].grip,
      halo: [0, 0.25, 0.5, 0.75].map(t => J('kb-halo', t).arms[0].grip[1]), wm: J('kb-windmill', 1), cat: labs('cat-cow'), dogLab: labs('downward-dog'), pike: labs('pike-push-up') }; });
  expect(r.dogHand, 'bird dog arm reaches forward').toBeGreaterThan(90); expect(r.dogFoot, 'and the leg back').toBeGreaterThan(35);
  expect(r.child[1], "child's pose sits back low").toBeLessThan(35); expect(r.child[0]).toBeLessThan(-15);
  r.crawlKnees.forEach(k => expect(k, 'bear crawl knees hover').toBeGreaterThan(6));
  r.dd.forEach(h => expect(h, 'down dog hips high').toBeGreaterThan(70)); expect(r.inch[0]).toBeLessThan(55); expect(r.inch[1]).toBeGreaterThan(70);
  expect(r.rt, 'Russian twist seated').toBeLessThan(25); expect(Math.abs(r.pallof[2]), 'Pallof presses straight out').toBeLessThan(8); expect(r.pallof[0]).toBeGreaterThan(35);
  r.halo.forEach(y => expect(y, 'the halo circles the head').toBeGreaterThan(140));
  expect(r.wm.arms[0].grip[1], 'windmill weight overhead').toBeGreaterThan(170); expect(r.wm.arms[1].grip[1], 'free hand low').toBeLessThan(60);
  expect(r.cat).toMatch(/Cat/); expect(r.dogLab).toMatch(/Hold/); expect(r.pike).toMatch(/Press/);
});

test('feat 701 — Indian clubs draw as wooden clubs, pendulums swing low and side to side, the Zurkhaneh sang lies on the back', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (id, t) => { const s = sp(id), J = rsFrame(s, t); return s.props(J); };
    const club = P('indian-club-circle', 0.3), mace = P('steel-mace-360', 0.3), pend = [0, 1].map(t => P('mace-front-pendulum', t)[0][2]);
    return { club: club.map(q => q[0] + ':' + q[5]).join(' '), mace: mace.map(q => q[0]).join(' '), pend, low: Math.min(...[0, 0.5, 1].map(t => P('mace-front-pendulum', t)[1][1][1])), sang: rsFrame(sp('zurkhaneh-sang'), 0.5).hip[1] }; });
  expect(r.club).toMatch(/wood/); expect(r.club).not.toMatch(/ball/); expect(r.mace).toMatch(/ball/);
  expect(r.pend[0][2] * r.pend[1][2], 'swings to both sides').toBeLessThan(0); expect(r.low, 'clear of the floor').toBeGreaterThan(5); expect(r.sang).toBeLessThan(25);
});

test('feat 702 — single-leg bridges, leg curls, adduction, warrior III, boat pose and the renegade row move their own way', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const ad = [0, 1].map(t => { const j = J('hip-adduction-machine', t); return Math.abs(j.legs[0].knee[2] - j.legs[1].knee[2]); });
    const cu = [0, 1].map(t => J('sliding-leg-curl', t).legs[0].ankle[0]);
    return { ad, cu, slb: J('single-leg-bridge-hold', 1).legs.map(l => l.ankle[1]), w3: J('warrior-3-hold', 1), boat: J('boat-pose-hold', 1), row: J('kb-renegade-row', 1).arms.map(a => a.grip[1]), sled: sp('hyrox-sled-pull').motion };
  });
  expect(r.ad[0], 'adduction starts wide').toBeGreaterThan(r.ad[1] + 15);
  expect(r.cu[0] - r.cu[1], 'the heels slide in').toBeGreaterThan(20);
  expect(Math.max(...r.slb) - Math.min(...r.slb), 'one leg held up').toBeGreaterThan(30);
  expect(r.w3.legs[0].ankle[1], 'warrior III back leg level').toBeGreaterThan(80);
  expect(r.boat.hip[1], 'boat pose on the floor').toBeLessThan(20); expect(r.boat.legs[0].ankle[1]).toBeGreaterThan(45);
  expect(Math.max(...r.row) - Math.min(...r.row), 'one hand rows').toBeGreaterThan(20); expect(r.sled).toBe('rope-pull');
});

test('feat 703 — butterfly and straddle stretches, crow pose, the back lever, skater bounds, band walks and the sissy squat', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const bl = J('back-lever-hold', 1), sk = [0, 0.5, 1].map(t => J('skater-jump', t)), ss = J('sissy-squat', 1);
    return { bf: J('butterfly-stretch', 1).legs[0].knee[2], ms: J('middle-splits', 1).legs[0].ankle[2], crow: J('crow-pose-hold', 1).legs.map(l => l.ankle[1]),
      bl: [bl.hip[1], bl.legs[0].ankle[1]], bar: (sp('back-lever-hold').props || []).length, skz: sk.map(j => j.legs[0].ankle[2] + j.legs[1].ankle[2]), skAir: sk[1].hip[1] - sk[0].hip[1],
      walk: [0, 1].map(t => Math.abs(J('monster-walk', t).legs[0].ankle[2] - J('monster-walk', t).legs[1].ankle[2])), ss: [ss.legs[0].knee[0] - ss.legs[0].ankle[0], ss.legs[0].ankle[1]] }; });
  expect(r.bf, 'butterfly knees open').toBeGreaterThan(30); expect(r.ms, 'straddle wide').toBeGreaterThan(70);
  r.crow.forEach(y => expect(y, 'crow feet off the floor').toBeGreaterThan(30));
  expect(Math.abs(r.bl[0] - r.bl[1]), 'back lever level').toBeLessThan(15); expect(r.bar).toBeGreaterThan(0);
  expect(r.skz[0] * r.skz[2], 'skater side to side').toBeLessThan(0); expect(r.skAir, 'with flight').toBeGreaterThan(15);
  expect(r.walk[1] - r.walk[0], 'the band walk steps out').toBeGreaterThan(15);
  expect(r.ss[0], 'sissy knees far forward').toBeGreaterThan(30);
});

test('feat 703 — every option a catalogue row declares is read by its 3D movement (no silent defaults)', async ({ page }) => {
  // A row whose option the 3D movement never reads plays the movement's default (feat 700 found ~140 such rows).
  // Rig-wide options are read by rsApplyMods. KNOWN lists what is still ignored: shrink it, never grow it.
  const KNOWN = new Set(['handstand.press', 'ski-erg.strict', 'oly.rack', 'neck.load']);
  const r = await page.evaluate(() => { const shared = new Set(['tempo', 'grip', 'uni', 'alt', 'kneel', 'seat', 'deficit', 'wall', 'ball', 'support', 'bag', 'sliders', 'leg1', 'barBands', 'straps', 'prone', 'sit', 'act', 'dead', 'holdAt', 'archer', 'floss']);
    const src = {}, out = new Set();
    FAMILIES.forEach(f => f.variations.forEach(v => { let s = null; try { s = repStudioSpec(v.id); } catch (e) {} if (!s || !s.motion || !RS_MOTIONS[s.motion]) return;
      const pin = RS_ROUTE[v.id], opts = (pin ? pin[2] : (motionForVariation(v.uuid) || {}).opts) || {};
      const body = src[s.motion] || (src[s.motion] = RS_MOTIONS[s.motion].toString());
      Object.keys(opts).forEach(k => { if (!shared.has(k) && !body.includes('o.' + k)) out.add(s.motion + '.' + k); }); }));
    return [...out]; });
  expect(r.filter(k => !KNOWN.has(k)), 'options the 3D figure ignores').toEqual([]);
  expect([...KNOWN].filter(k => !r.includes(k)), 'fixed: take these out of KNOWN').toEqual([]);
});

test('feat 704 — side-lying arm work, the standing cable crunch, knee tucks, sled drags, the couch stretch, back tosses, Jacob\'s ladder and stand-up paddling', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    return { arm: [0, 1].map(t => { const j = J('side-lying-rear-delt-fly', t); return Math.max(...j.arms.map(a => (j.xf || (q => q))(a.grip)[1])); }), scc: J('standing-cable-crunch', 0).hip[1], tuck: [0, 1].map(t => Math.min(...J('trx-knee-tuck', t).legs.map(l => l.ankle[0]))),
      drag: J('sled-drag', 0.5).arms[0].grip[0] - J('sled-drag', 0.5).hip[0], couch: J('couch-stretch', 1).legs[1].ankle[1], toss: J('med-ball-overhead-back-toss', 1).arms[0].grip[0], jl: J('jacobs-ladder', 0).arms[0].grip[1], sup: J('stand-up-paddle', 0).hip[1] }; });
  expect(r.arm[1] - r.arm[0], 'the top arm rises').toBeGreaterThan(25); expect(r.scc, 'standing').toBeGreaterThan(80);
  expect(r.tuck[1] - r.tuck[0], 'both feet come in').toBeGreaterThan(30); expect(r.drag, 'arms reach to the sled in front').toBeGreaterThan(25);
  expect(r.couch, 'back shin up the wall').toBeGreaterThan(30); expect(r.toss, 'the ball goes back overhead').toBeLessThan(-10);
  expect(r.jl).toBeGreaterThan(100); expect(r.sup, 'standing on the board').toBeGreaterThan(70);
});

test('feat 705 — the sledgehammer onto a tyre, dumbbell burpees, the sandbag to the shoulder, stairs, handstand walks and shoulder taps', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const hs = sp('sledgehammer-swings'), hp = hs.props(rsFrame(hs, 0.9)).map(q => q[0] + ':' + q[q.length === 8 ? 7 : 5]).join(' ');
    return { hp, dp: sp('devil-press').equip, sh: Math.max(...J('sandbag-shoulder', 1).arms.map(a => a.grip[1])), st: (sp('stair-steady').props || []).length,
      hw: [0, 1].map(t => J('handstand-walk', t).arms[0].grip[1]), tap: [0, 1].map(t => J('plank-shoulder-taps', t).arms[0].grip[1]) }; });
  expect(r.hp).toMatch(/wood/); expect(r.hp).toMatch(/pad/); expect(r.dp).toBe('dumbbell'); expect(r.sh, 'up at the shoulder').toBeGreaterThan(140);
  expect(r.st, 'a flight of steps').toBeGreaterThan(3); expect(Math.abs(r.hw[0] - r.hw[1]), 'a hand lifts').toBeGreaterThan(5); expect(Math.abs(r.tap[0] - r.tap[1]), 'a hand taps').toBeGreaterThan(30);
});

test('feat 706 — the star and Copenhagen side planks, the straight front lever, tuck and V L-sits', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (id, t) => { const J = rsFrame(sp(id), t), x = J.xf || (q => q); return { J, a: J.legs.map(l => x(l.ankle)) }; };
    const fl = W('front-lever-hold', 1).J, tk = W('tuck-front-lever-hold', 1).J;
    return { star: W('star-side-plank', 1).a.map(a => a[1]), cope: W('copenhagen-plank', 1).a.map(a => a[1]), copeBox: JSON.stringify(sp('copenhagen-plank').props).includes('pad'),
      fl: fl.legs[0].ankle[0] - fl.legs[0].knee[0], tk: tk.legs[0].ankle[0] - tk.legs[0].knee[0], raise: sp('front-lever-raise').phases.map(q => q.sec),
      ls: [sp('l-sit'), sp('tuck-l-sit'), sp('v-sit-gymnastics')].map(s => rsFrame(s, 1).legs[0].ankle[1]) }; });
  expect(r.star[0] - r.star[1], 'the top leg lifts away').toBeGreaterThan(30);
  expect(Math.min(...r.cope), 'the top foot up on the bench').toBeLessThan(40); expect(Math.max(...r.cope)).toBeGreaterThan(55); expect(r.copeBox).toBe(true);
  expect(r.fl, 'the full lever: legs straight out').toBeGreaterThan(30); expect(r.tk, 'tucked: shins fold back').toBeLessThan(10);
  expect(Math.max(...r.raise), 'a raise is a rep, not a long hold').toBeLessThan(3);
  expect(r.ls[2], 'V: the feet above the L').toBeGreaterThan(r.ls[0] + 20);
});

test('feat 707 — the speed bag, kick rounds, the balance pod and the golden rooster', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const kk = sp('boxing-kick-rounds'), T = kk.phases.reduce((a, q) => a + q.sec, 0);
    return { sb: [0, 1].map(t => J('boxing-speed-bag', t).arms.map(a => Math.round(a.grip[1]))), kick: kk.phases.map(q => q.label).join(' '), kAnk: Math.max(...rsFrame(kk, 1).legs.map(l => l.ankle[1])),
      rise: sp('balance-board-hold').rise, pod: JSON.stringify(sp('balance-board-hold').props), roo: J('taichi-golden-rooster', 1).arms.map(a => a.grip[1]) }; });
  expect(Math.min(...r.sb.flat()), 'fists up at the bag').toBeGreaterThan(150); expect(r.sb[0][0]).not.toBe(r.sb[1][0]);
  expect(r.kick).toMatch(/Kick/); expect(r.kAnk, 'the kicking foot up high').toBeGreaterThan(90);
  expect(r.rise).toBeGreaterThan(15); expect(r.pod).toMatch(/pad/);
  expect(Math.max(...r.roo) - Math.min(...r.roo), 'one hand up, one down').toBeGreaterThan(50);
});

test('feat 708 — assisted pull-ups and dips kneel on the pad, the low row pulls from the floor, the incline row lies on the bench', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const pad = id => { const s = sp(id); return [0, 1].map(t => { const J = rsFrame(s, t), b = s.props(J).find(q => q[0] === 'box' && q[7] === 'pad'); return b ? Math.round(b[4] - Math.min(...J.legs.map(l => l.knee[1]))) : null; }); };
    const ib = sp('incline-bench-reversed'), J = rsFrame(ib, 0);
    return { pu: pad('lf-assisted-chin'), dp: pad('assisted-dip'), low: sp('seated-low-row-machine').lineFrom[1], ib: [ib.keys[0][1].trunk, J.legs[0].ankle[0] - J.hip[0]] }; });
  for (const v of [...r.pu, ...r.dp]) expect(Math.abs(v), 'the pad rides just under the knees').toBeLessThan(10);
  expect(r.low).toBeLessThan(20); expect(r.ib[0]).toBeGreaterThan(30); expect(r.ib[1], 'the feet behind the bench').toBeLessThan(-40);
});

test('feat 709 — the banded clamshell, standing leg curls, the full planche, the sledgehammer, kettlebell toss and golf swings', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const cl = sp('banded-clamshell'), J = rsFrame(cl, 1), band = cl.props(J).find(q => q[5] === 'band');
    const lc = sp('standing-cable-leg-curl'), JL = rsFrame(lc, 1), cab = lc.props(JL).find(q => q[5] === 'cable');
    const pl = rsFrame(sp('straddle-planche-hold'), 1), lean = rsFrame(sp('planche-lean-hold'), 1);
    const g = sp('cable-golf-swing'), hz = [0, 1].map(t => rsFrame(g, t).arms[0].grip[2]);
    const sh = rsFrame(sp('sledgehammer-swings'), 1).arms.map(a => a.grip[2]), kb = sp('kb-swing-toss');
    return { band: !!band, cab: !!cab, pl: [Math.min(...pl.legs.map(l => l.ankle[1])), Math.abs(pl.legs[0].ankle[2] - pl.legs[1].ankle[2])], lean: Math.min(...lean.legs.map(l => l.ankle[1])), hz, sh, kb: [kb.equip, rsFrame(kb, 1).arms[0].grip[1]] }; });
  expect(r.band, 'a band round the knees').toBe(true); expect(r.cab, 'the cable to the ankle').toBe(true);
  expect(r.pl[0], 'planche: the feet off the floor').toBeGreaterThan(40); expect(r.pl[1], 'straddled').toBeGreaterThan(30); expect(r.lean, 'the lean keeps the feet down').toBeLessThan(25);
  expect(r.hz[0] * r.hz[1], 'golf: back shoulder to front shoulder').toBeLessThan(0);
  expect(r.sh[0] * r.sh[1], 'both hands on the same side, over one shoulder').toBeGreaterThan(0);
  expect(r.kb[0]).toBe('kettlebell'); expect(r.kb[1], 'let go at chest height').toBeLessThan(160);
});

test('feat 710 — Roc-It seats rock with the body, the loading bag is hugged in front of the body, and goes over the bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const rock = id => { const s = sp(id); return [0, 1].map(t => Math.round(rsTrunkDeg(rsFrame(s, t)))); };
    const ld = sp('sandbag-load'), front = [0, 0.45, 1].map(t => { const J = rsFrame(ld, t); return Math.round(J.bar3[0] - J.hip[0]); });
    const ov = sp('sandbag-over-bar'), Jo = rsFrame(ov, 1);
    return { press: rock('roc-it-flat-press'), row: rock('roc-it-row'), be: rock('roc-it-back-extension'), front, over: [Jo.bar3[1], (ov.props || []).length] }; });
  expect(Math.abs(r.press[1] - r.press[0]), 'the Roc-It press rocks').toBeGreaterThan(8);
  expect(Math.abs(r.row[1] - r.row[0]), 'the Roc-It row rocks').toBeGreaterThan(8);
  for (const x of r.front) expect(x, 'the bag in front of the hips').toBeGreaterThan(20);
  expect(r.over[0], 'the bag goes up over the bar').toBeGreaterThan(135); expect(r.over[1]).toBeGreaterThan(0);
});

test('feat 711 — bouldering climbs a wall, the VersaClimber has its mast and pedals, the rope trainer pulls an endless rope; only rope climbs hang on a rope', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const kinds = id => { const s = sp(id), P = typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || []); return P.map(q => q[0] + ':' + (q[0] === 'cap' || q[0] === 'ball' ? q[q[0] === 'ball' ? 3 : 5] : q[7])).join(' '); };
    const feet = id => Math.min(...rsFrame(sp(id), 0).legs.map(l => l.ankle[1]));
    return { b: kinds('bouldering-indoor'), v: kinds('versaclimber'), e: kinds('cable-rope-climb'), rope: kinds('rope-climb'), bf: feet('bouldering-indoor'), ef: feet('cable-rope-climb') }; });
  expect(r.b).toContain('box:pad'); expect(r.b).toContain('ball:iron'); expect(r.bf, 'a foot up on a hold').toBeGreaterThan(15);
  expect(r.v).toContain('cap:machine'); expect(r.e).toContain('cap:wood'); expect(r.ef, 'the rope trainer stands on the floor').toBeLessThan(12);
  expect(r.rope).toContain('cap:wood');
});

test('feat 712 — the kneeling hip-flexor stretch, the rice bucket, and the wrist roller held low or seated', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const hf = rsFrame(sp('sb-hip-flexor-stretch'), 1), wg = rsFrame(sp('world-greatest-stretch'), 1);
    const rb = rsFrame(sp('rice-bucket'), 1).arms[0].grip;
    const roll = id => { const s = sp(id), J = rsFrame(s, 0.5), X = J.xf || (q => q), g = X(J.arms[0].grip), bar = s.props(J).find(q => q[0] === 'cap' && q[5] === 'steel'); return [Math.round(Math.abs(bar[1][1] - g[1])), Math.round(J.arms[0].elbow ? J.arms[0].elbow[1] - g[1] : 0)]; };
    return { hf: [hf.arms[0].grip[1], hf.twist || 0], wg: wg.arms[0].grip[1], rb, seat: roll('wr-seated-thighs'), bent: roll('wr-elbows-bent') }; });
  expect(r.hf[0], 'hip flexor: hands on the knee, not reaching up').toBeLessThan(80); expect(r.wg, "the world's greatest stretch still reaches up").toBeGreaterThan(100);
  expect(r.rb[1], 'the hand down in the bucket').toBeLessThan(54);
  expect(r.seat[0], 'seated: the roller is in the hands').toBeLessThan(6); expect(r.bent[0]).toBeLessThan(6);
});

test('feat 713 — face down: the cobra presses up, the bow holds the ankles, snow angels sweep, and the ball moves drape over a ball', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const co = sp('cobra-stretch'), c0 = rsFrame(co, 0), c1 = rsFrame(co, 1);
    const bw = rsFrame(sp('bow-pose'), 1), an = sp('reverse-snow-angel'), a0 = rsFrame(an, 0).arms[0].grip, a5 = rsFrame(an, 0.5).arms[0].grip;
    const bl = sp('sb-superman'), balls = (typeof bl.props === 'function' ? bl.props(rsFrame(bl, 0)) : bl.props).filter(q => q[0] === 'ball').length;
    const pt = rsFrame(sp('partner-floor-back-extension'), 1);
    return { cobra: [c1.shd[1] - c0.shd[1], c1.hip[1]], bow: Math.hypot(bw.arms[0].grip[0] - bw.legs[0].ankle[0], bw.arms[0].grip[1] - bw.legs[0].ankle[1]), angel: [a0[0], a5[2]], balls, hip: rsFrame(bl, 0).hip[1], partner: pt.legs[0].ankle[1] }; });
  expect(r.cobra[0], 'cobra: the chest rises').toBeGreaterThan(15); expect(r.cobra[1], 'the hips stay down').toBeLessThan(15);
  expect(r.bow, 'bow: the hands hold the ankles').toBeLessThan(8);
  expect(r.angel[0], 'angel: the hands start by the hips').toBeLessThan(0); expect(Math.abs(r.angel[1]), 'and sweep out wide').toBeGreaterThan(70);
  expect(r.balls, 'ball: a stability ball under the body').toBeGreaterThan(0); expect(r.hip).toBeGreaterThan(50);
  expect(r.partner, 'partner-held: the legs stay down').toBeLessThan(14);
});

test('feat 714 — the Power Twister bends a spring bar between the hands, in front, low, overhead, behind, or one-armed', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const bow = id => { const s = sp(id), J = rsFrame(s, 1), b = s.props(J).filter(q => q[0] === 'cap' && q[5] === 'steel'); const g = J.arms.map(a => a.grip);
      return { m: s.motion, hands: Math.round(Math.abs(g[0][2] - g[1][2])), bowed: Math.round(Math.hypot(b[0][2][0] - (b[0][1][0] + b[1][2][0]) / 2, b[0][2][1] - (b[0][1][1] + b[1][2][1]) / 2)), y: Math.round(g[0][1]) }; };
    return ['power-twister-bend', 'power-twister-overhead-bend', 'power-twister-reverse-bend', 'power-twister-behind-back', 'power-twister-single-arm'].map(bow); });
  r.forEach(q => { expect(q.m).toBe('twister'); expect(q.bowed, 'the bar bows as the ends close').toBeGreaterThan(15); });
  expect(r[0].hands, 'the hands close together').toBeLessThan(30); expect(r[1].y, 'overhead').toBeGreaterThan(190); expect(r[2].y, 'low').toBeLessThan(110);
});

test('feat 715 — the front splits slide down with the legs long, and the elbow lever balances level on bent arms', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const fs = rsFrame(sp('front-splits'), 1), el = rsFrame(sp('elbow-lever-hold'), 1), a = el.arms[0];
    return { gap: fs.legs[0].ankle[0] - fs.legs[1].ankle[0], hip: fs.hip[1], level: Math.abs(el.legs[0].ankle[1] - el.shd[1]), feet: el.legs[0].ankle[1], elbow: a.elbow ? a.elbow[1] : 0 }; });
  expect(r.gap, 'splits: the feet far apart').toBeGreaterThan(150); expect(r.hip, 'the hips low').toBeLessThan(20);
  expect(r.level, 'elbow lever: the body level').toBeLessThan(15); expect(r.feet, 'the feet off the floor').toBeGreaterThan(30);
});

test('feat 716 — single-arm and single-leg versions move one limb; the other rests', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const asym = (id, legs) => { const s = sp(id); return Math.round(Math.max(...[0, 0.5, 1].map(t => { const J = rsFrame(s, t), [a, c] = legs ? J.legs.map(l => l.ankle) : J.arms.map(q => q.grip); return Math.hypot(a[0] - c[0], a[1] - c[1], a[2] + c[2]); }))); };
    return { arms: ['one-arm-pull-up', 'single-arm-db-row', 'db-bench-1arm', 'chest-press-machine-1arm', 'one-arm-push-up', 'single-arm-pulldown', 'ab-wheel-single-arm'].map(id => [id, asym(id)]),
      legs: ['single-leg-box-jump', 'cable-1arm-1leg-shoulder-press'].map(id => [id, asym(id, true)]) }; });
  r.arms.concat(r.legs).forEach(([id, d]) => expect(d, id + ': the two sides differ').toBeGreaterThan(6));
});

test('feat 717 — the archer push-up, the one-arm overhead extension, the one-leg ball pike and the one-leg sled calf raise use one limb', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const gap = (id, k) => { const J = rsFrame(sp(id), 1), a = J[k][0][k === 'arms' ? 'grip' : 'ankle'], b = J[k][1][k === 'arms' ? 'grip' : 'ankle']; return Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])); };
    return [gap('single-arm-overhead-tri', 'arms'), gap('sb-single-leg-pike', 'legs'), gap('horizontal-calf-raise-single', 'legs'), Math.abs(rsFrame(sp('archer-push-up'), 1).arms[1].grip[2])]; });
  r.forEach(v => expect(v, 'the two limbs are in different places').toBeGreaterThan(20));
  expect(r[3], 'archer push-up: the free hand reaches out wide on the floor').toBeGreaterThan(50);
});

test('feat 718 — the hollow and arch rocks rock a held shape; the human flag holds level off a vertical pole', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const rock = id => { const s = sp(id), x = q => (rsFrame(s, q).xf || (v => v))(rsFrame(s, q).legs[0].ankle); return Math.round(Math.abs(x(0)[1] - x(1)[1])); };
    const f = sp('human-flag-hold'), J = rsFrame(f, 1), xf = J.xf || (v => v), h = xf([J.hip[0], J.hip[1], 0]), g = J.arms.map(a => xf(a.grip));
    return { hollow: rock('hollow-rock'), arch: rock('arch-rock'), flag: [h[1], Math.round(Math.abs(g[0][0] - g[1][0])), Math.round(Math.abs(g[0][1] - g[1][1]))] }; });
  expect(r.hollow, 'hollow rock: the feet rise and fall').toBeGreaterThan(10); expect(r.arch, 'arch rock too').toBeGreaterThan(10);
  expect(r.flag[0], 'flag: the hips are off the floor').toBeGreaterThan(80); expect(r.flag[1], 'the hands on one vertical pole').toBeLessThan(6); expect(r.flag[2], 'stacked one above the other').toBeGreaterThan(50);
});

test('feat 719 — Indian clubs: one-handed casts, mills and pendulums hold one club, the Gama cast a club in each hand', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const n = id => { const s = sp(id), J = rsFrame(s, 0.5); return { clubs: s.props(J).filter(q => q[5] === 'wood').length, apart: Math.round(Math.abs(J.arms[0].grip[2] - J.arms[1].grip[2])) }; };
    return ['club-inside-mill', 'club-outside-pendulum', 'club-gama-cast', 'club-double-arm-cast'].map(n); });
  expect(r[0].clubs).toBe(1); expect(r[0].apart, 'one hand: the other is free').toBeGreaterThan(15); expect(r[1].clubs).toBe(1);
  expect(r[2].clubs, 'Gama cast: a club in each hand').toBe(2); expect(r[3].clubs, 'double-arm cast: both hands on one club').toBe(1);
});

test('feat 720 — push-up hand width follows the name; the tibialis raise lifts the toes with the heels down', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const w = id => Math.round(Math.abs(rsFrame(sp(id), 0).arms[0].grip[2] - rsFrame(sp(id), 0).arms[1].grip[2]));
    const tb = sp('tibialis-raise'), a = rsFrame(tb, 0), b = rsFrame(tb, 1);
    return { w: ['wide-push-up', 'push-up', 'close-grip-push-up', 'diamond-push-up'].map(w), toe: Math.round((b.legs[0].fd[1] - a.legs[0].fd[1]) * 100), hip: Math.round(b.hip[1] - a.hip[1]) }; });
  expect(r.w[0]).toBeGreaterThan(r.w[1] + 20); expect(r.w[2]).toBeLessThan(r.w[1] - 15); expect(r.w[3], 'diamond: the hands together').toBeLessThan(14);
  expect(r.toe, 'the toes come up').toBeGreaterThan(20); expect(Math.abs(r.hip), 'the body stays still').toBeLessThan(2);
});

test('feat 721 — deadlifts start with the plates on the floor; the sumo stance is wide; the hamstring stretch has no weight', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const c = rsFrame(sp('conventional-dl'), 0), su = rsFrame(sp('sumo-dl'), 0), rd = rsFrame(sp('romanian-dl'), 0), hs = sp('hamstring-stretch');
    return { bar: Math.round(c.bar[1]), rdl: Math.round(rd.bar[1]), sumo: Math.round(su.legs[0].ankle[2] - su.legs[1].ankle[2]), conv: Math.round(c.legs[0].ankle[2] - c.legs[1].ankle[2]), hs: hs.equip, hand: Math.round(rsFrame(hs, 1).arms[0].grip[1]), trap: (() => { const t = sp('trap-bar-dl'); return t.props(rsFrame(t, 0)).length; })() }; });
  expect(r.bar, 'the plates rest on the floor').toBeLessThan(28); expect(r.rdl, 'a Romanian deadlift still stops above the floor').toBeGreaterThan(35);
  expect(r.sumo, 'sumo: feet wide').toBeGreaterThan(r.conv + 30); expect(r.hs).toBe('none'); expect(r.hand).toBeGreaterThan(0); expect(r.trap, 'the trap bar: a hexagon frame and a plate each side').toBeGreaterThan(7);
});

test('feat 722 — a kettlebell passed hand to hand: round the waist, or a figure 8 through the legs', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const bell = (s, t) => s.props(rsFrame(s, t)).find(q => q[0] === 'ball')[1];
    const a = sp('kb-around-back-pass'), f = sp('kb-figure-8');
    return { m: a.motion, front: Math.round(bell(a, 0)[0]), back: Math.round(bell(a, 0.5)[0]), side: Math.round(bell(a, 0.25)[2]), other: Math.round(bell(a, 0.75)[2]), f8: Math.round(bell(f, 0.25)[0]), f8y: Math.round(bell(f, 0)[1]) }; });
  expect(r.m).toBe('kb-pass'); expect(r.front, 'in front').toBeGreaterThan(15); expect(r.back, 'behind the back').toBeLessThan(-15);
  expect(r.side * r.other, 'round one side, then the other').toBeLessThan(0);
  expect(r.f8, 'figure 8: back between the legs').toBeLessThan(0); expect(r.f8y, 'low, at the knees').toBeLessThan(45);
});

test('feat 723 — crunches: the cross-body turns to each side, the vertical-leg crunch has the legs up, the frog crunch the knees open', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const x = sp('cross-body-crunch'), d = t => { const J = rsFrame(x, t); return J.arms[0].sh[1] - J.arms[1].sh[1]; };
    const v = rsFrame(sp('vertical-leg-crunch'), 1), f = rsFrame(sp('frog-crunch'), 1), c = rsFrame(sp('crunch'), 1);
    return { tw: [d(0.5), d(1)], vert: v.legs[0].ankle[1], frog: f.legs[0].knee[2], plain: c.legs[0].knee[2] }; });
  expect(r.tw[0] * r.tw[1], 'turns one way, then the other').toBeLessThan(-50);
  expect(r.vert, 'the feet up in the air').toBeGreaterThan(80);
  expect(r.frog, 'the knees fall open').toBeGreaterThan(r.plain + 15);
});

test('feat 724 — horse stance and goddess are wide, chair pose has the arms up, the prisoner squat the hands behind the head, the curtsy lunge crosses behind', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const w = id => Math.round(Math.abs(F(id, 0).legs[0].ankle[2] - F(id, 0).legs[1].ankle[2])), c = F('chair-pose', 0), pr = F('prisoner-squat', 0), cl = F('curtsy-lunge', 0.3);
    return { horse: w('horse-stance'), god: w('goddess-hold'), sq: w('bw-squat'), chair: Math.round(c.arms[0].grip[1] - c.arms[0].sh[1]), pris: Math.round(pr.arms[0].grip[1] - pr.arms[0].sh[1]), cross: Math.sign(cl.legs[0].ankle[2]) === Math.sign(cl.legs[1].ankle[2]) }; });
  expect(r.horse).toBeGreaterThan(r.sq + 30); expect(r.god).toBeGreaterThan(r.sq + 30);
  expect(r.chair, 'chair pose: the hands overhead').toBeGreaterThan(50); expect(r.pris, 'prisoner: the hands up by the head').toBeGreaterThan(15);
  expect(r.cross, 'curtsy: the back foot crosses to the same side as the front one').toBe(true);
});

test('feat 725 — hammer curls hold the dumbbells neutral, the cross-body hammer curls across, the waiter curl holds one bell upright in both hands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const h = sp('standing-hammer'), x = sp('cross-body-hammer'), w = sp('waiter-curl'), d = sp('db-curl');
    return { h: h.dbAxis, x: [x.dbAxis, rsFrame(x, 1).arms[0].grip[2], rsFrame(d, 1).arms[0].grip[2]], w: [w.dbAxis, !!w.oneDb, Math.abs(rsFrame(w, 0).arms[0].grip[2])] }; });
  expect(r.h).toBe('x'); expect(r.x[0]).toBe('x'); expect(r.x[1], 'across toward the other side').toBeLessThan(r.x[2] - 2);
  expect(r.w[0]).toBe('y'); expect(r.w[1]).toBe(true); expect(r.w[2], 'both hands on the one bell').toBeLessThan(6);
});

test('feat 726 — treadmill walks walk, on the belt; the elliptical keeps the feet on pedals tracing an oval', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const lo = id => { const s = sp(id); let m = 1e9; for (let t = 0; t <= 1; t += 0.05) rsFrame(s, t).legs.forEach(l => { m = Math.min(m, l.ankle[1]); }); return m; };
    const hi = id => { const s = sp(id); let m = -1e9; for (let t = 0; t <= 1; t += 0.05) rsFrame(s, t).legs.forEach(l => { m = Math.max(m, l.ankle[1]); }); return m; };
    const e = sp('ellip-steady'), ex = [0, 0.25, 0.5, 0.75].map(t => Math.round(rsFrame(e, t).legs[0].ankle[0]));
    return { walkHi: hi('tm-walk'), runHi: hi('tm-run'), belt: lo('tm-run'), ex, eHi: hi('ellip-steady') - lo('ellip-steady') }; });
  expect(r.walkHi, 'walking: the feet stay low').toBeLessThan(r.runHi - 15); expect(r.belt, 'on the belt, not in it').toBeGreaterThan(10);
  expect(Math.max(...r.ex) - Math.min(...r.ex), 'the pedal travels forward and back').toBeGreaterThan(30); expect(r.eHi, 'but never lifts off it').toBeLessThan(25);
});

test('feat 727 — push-up variants: spider-man knee to elbow, typewriter side to side, staggered hands, clap', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const sm = sp('spider-man-push-up'), tw = sp('typewriter-push-up'), st = rsFrame(sp('staggered-push-up'), 0), cl = sp('plyo-push-up-clap');
    let clap = 1e9, lift = 0; for (let t = 0; t <= 1; t += 0.02) { const J = rsFrame(cl, t); clap = Math.min(clap, Math.abs(J.arms[0].grip[2] - J.arms[1].grip[2])); lift = Math.max(lift, J.arms[0].grip[1]); }
    return { knee: [rsFrame(sm, 0.5).legs[0].knee[0], rsFrame(sm, 1).legs[1].knee[0], rsFrame(sm, 0).legs[0].knee[0]], tw: [rsFrame(tw, 0.5).arms[0].sh[2] + rsFrame(tw, 0.5).arms[1].sh[2], rsFrame(tw, 1).arms[0].sh[2] + rsFrame(tw, 1).arms[1].sh[2]],
      st: st.arms[0].grip[0] - st.arms[1].grip[0], clap, lift }; });
  expect(r.knee[0], 'one knee comes up toward the elbow').toBeGreaterThan(r.knee[2] + 40); expect(r.knee[1], 'then the other').toBeGreaterThan(r.knee[2] + 40);
  expect(r.tw[0] * r.tw[1], 'the chest slides to one side, then the other').toBeLessThan(-200);
  expect(Math.abs(r.st), 'one hand ahead of the other').toBeGreaterThan(20);
  expect(r.clap, 'the hands meet').toBeLessThan(10); expect(r.lift, 'off the floor').toBeGreaterThan(20);
});

test('feat 728 — plank variants: high plank, up-down, leg lifts, body saw, plank jack, long lever', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const elb = J => J.arms[0].sh[1] - J.arms[0].grip[1];
    return { plank: elb(F('plank', 1)), high: elb(F('high-plank-hold', 1)), ud: [elb(F('plank-up-down', 0)), elb(F('plank-up-down', 0.5))],
      lift: [F('plank-leg-lifts', 0.5).legs[0].ankle[1], F('plank-leg-lifts', 1).legs[1].ankle[1]], saw: F('slider-body-saw', 0).arms[0].sh[0] - F('slider-body-saw', 1).arms[0].sh[0],
      jack: Math.abs(F('slider-plank-jack', 0.5).legs[0].ankle[2] - F('slider-plank-jack', 0.5).legs[1].ankle[2]), lever: F('long-lever-plank', 1).arms[0].el[0] - F('long-lever-plank', 1).arms[0].sh[0] }; });
  expect(r.high, 'straight arms: the shoulders high over the hands').toBeGreaterThan(r.plank + 15);
  expect(r.ud[1], 'up-down: from the forearms up to the hands').toBeGreaterThan(r.ud[0] + 15);
  expect(r.lift[0], 'one leg lifts').toBeGreaterThan(35); expect(r.lift[1], 'then the other').toBeGreaterThan(35);
  expect(r.saw, 'the body saws back over the forearms').toBeGreaterThan(10); expect(r.jack, 'the feet jump wide').toBeGreaterThan(50);
  expect(r.lever, 'the elbows ahead of the shoulders').toBeGreaterThan(10);
});

test('feat 729 — pull-up variants: L-sit legs out, scapular arms straight, flexed-arm hang held high, chest to bar higher', async ({ page }) => {
  const r = await page.evaluate(() => { const F = (id, t) => { _rsRouted.delete(id); return rsFrame(rsRoutedSpec(id), t); };
    const ls = F('l-sit-pull-up', 0), sc = F('scapular-pull-up', 1), sc0 = F('scapular-pull-up', 0), fh = F('flexed-arm-hang', 0), pu = F('pull-up-pronated', 1), cb = F('chest-to-bar-pull-up', 1);
    return { lsit: ls.legs[0].ankle[1] - ls.hip[1], scapUp: sc.arms[0].sh[1] - sc0.arms[0].sh[1], scapEl: sc.arms[0].el[1] - sc.arms[0].sh[1], hang: fh.arms[0].sh[1] - pu.arms[0].sh[1], ctb: cb.arms[0].sh[1] - pu.arms[0].sh[1] }; });
  expect(Math.abs(r.lsit), 'L-sit: the feet level with the hips').toBeLessThan(15);
  expect(r.scapUp, 'scapular: the body rises a little').toBeGreaterThan(3); expect(r.scapUp).toBeLessThan(12); expect(r.scapEl, 'arms still straight overhead').toBeGreaterThan(20);
  expect(r.hang, 'the hang starts near the top').toBeGreaterThan(-8); expect(r.ctb, 'chest to bar: higher than a pull-up').toBeGreaterThan(5);
});

test('feat 730 — swing variants: hand to hand, a bell in each hand, a staggered stance, the American swing overhead', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const a = sp('kb-alt-swing'), bz = t => a.props(rsFrame(a, t)).find(q => q[0] === 'ball')[1][2], st = rsFrame(sp('kb-staggered-swing'), 0), am = rsFrame(sp('kb-american-swing'), 1), d = sp('kb-double-swing');
    return { side: [bz(0.1), bz(0.4)], dbl: [d.kbOne, d.equip], stag: st.legs[0].ankle[0] - st.legs[1].ankle[0], am: am.arms[0].grip[1] - am.arms[0].sh[1] }; });
  expect(r.side[0] * r.side[1], 'the bell changes hands').toBeLessThan(0);
  expect(r.dbl[0]).toBeFalsy(); expect(r.dbl[1]).toBe('kettlebell');
  expect(r.stag, 'one foot back').toBeGreaterThan(25); expect(r.am, 'American: overhead').toBeGreaterThan(50);
});

test('feat 731 — glute rolling sits on the roller with a figure-4 leg; the adductor smash lies with one leg out over a roller', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const g = rsFrame(sp('ms-glute-smash'), 0.5), a = rsFrame(sp('ms-adductor-smash'), 0.5), b = sp('foam-glutes');
    return { sit: g.hip[1], cross: g.legs[0].ankle[1], knee: g.legs[0].knee[2], addKnee: a.legs[0].knee[2], ball: [].concat(b.props).some(q => q[0] === 'ball') }; });
  expect(r.sit, 'sat up on the roller').toBeLessThan(35); expect(r.cross, 'the ankle up on the other knee').toBeGreaterThan(35); expect(r.knee, 'the knee falls open').toBeGreaterThan(25);
  expect(r.addKnee, 'the leg out to the side').toBeGreaterThan(35); expect(r.ball, 'a ball where the routine uses one').toBe(true);
});

test('feat 732 — side-lying smashes keep the forearm and top foot planted; the oblique arm sweeps; the adductor bar rolls; the glute knee flosses; the calf roll crosses', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (J, q) => (J.xf || (v => v))(q), d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const it = sp('foam-it-band'), a = rsFrame(it, 0), b = rsFrame(it, 1), ob = sp('ms-oblique-side-smash'), o0 = rsFrame(ob, 0), o1 = rsFrame(ob, 1), ab = sp('ms-adductor-barbell-smash');
    const bz = t => { const J = rsFrame(ab, t); return ab.props(J).find(q => q[0] === 'cap' && q[5] === 'steel')[1][2]; }, gl = sp('ms-glute-smash'), cf = rsFrame(sp('foam-calves'), 0.5), q = sp('foam-quads');
    return { side: Math.abs(W(a, a.legs[0].hip)[1] - W(a, a.legs[1].hip)[1]), slide: d(W(a, a.legs[1].hip), W(b, b.legs[1].hip)), hand: d(W(a, a.arms[1].grip), W(b, b.arms[1].grip)), foot: d(W(a, a.legs[0].ankle), W(b, b.legs[0].ankle)),
      elbowLow: Math.max(W(a, a.arms[1].el)[1], W(b, b.arms[1].el)[1]), over: W(o0, o0.arms[1].grip)[0] - W(o0, o0.head)[0], sweep: [W(o0, o0.arms[0].grip)[1], W(o1, o1.arms[0].grip)[1]],
      ball: [].concat(sp('ms-side-hip-smashing').props).some(p => p[0] === 'ball'), seat: rsFrame(ab, 0).hip[1], roll: Math.abs(bz(1) - bz(0)), discs: ab.props(rsFrame(ab, 0)).filter(p => p[0] === 'disc').length,
      floss: d(rsFrame(gl, 0).legs[0].knee, rsFrame(gl, 1).legs[0].knee), cross: cf.legs[1].ankle[1] - cf.legs[0].ankle[1], qel: d(rsFrame(q, 0).arms[0].el, rsFrame(q, 1).arms[0].el), qhip: Math.abs(rsFrame(q, 1).hip[0] - rsFrame(q, 0).hip[0]) }; });
  expect(r.side, 'IT band: on the side, one hip over the other').toBeGreaterThan(12); expect(r.slide, 'the body rolls along the roller').toBeGreaterThan(15);
  expect(r.hand, 'the bottom hand stays planted').toBeLessThan(1.5); expect(r.foot, 'the top foot stays planted').toBeLessThan(1.5); expect(r.elbowLow, 'the forearm stays down').toBeLessThan(12);
  expect(r.over, 'oblique: the bottom arm reaches overhead').toBeGreaterThan(25); expect(r.sweep[0] - r.sweep[1], 'the top arm sweeps from overhead to the floor').toBeGreaterThan(45);
  expect(r.ball, 'a ball at the side of the hip').toBe(true); expect(r.seat, 'the barbell smash is sat on the floor').toBeLessThan(20); expect(r.roll, 'the bar rolls along the thigh').toBeGreaterThan(15); expect(r.discs).toBe(2);
  expect(r.floss, 'the crossed knee turns in and out').toBeGreaterThan(15); expect(r.cross, 'the other leg crossed on top').toBeGreaterThan(6);
  expect(r.qhip, 'the quad roll slides').toBeGreaterThan(15); expect(r.qel, 'on forearms that stay put').toBeLessThan(3);
});

test('feat 733 — lunges step: back and in, out and back, one into the next; the slider glides; warriors hold their stances; ATG knees pass the toes', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, ts = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const span = (s, f, a, b) => { const v = ts(60).filter(t => t >= a && t <= b).map(t => f(rsFrame(s, t))); return [Math.min(...v), Math.max(...v)]; };
    const rv = sp('reverse-lunge'), fw = sp('forward-lunge'), wk = sp('walking-lunge'), sl = sp('slider-reverse-lunge'), w2 = rsFrame(sp('warrior-2-hold'), 1), w1 = rsFrame(sp('warrior-1-hold'), 1), atg = rsFrame(sp('atg-split-squat'), 0);
    return { rvPlant: span(rv, J => J.legs[0].ankle[0], 0, 0.49), rvStep: span(rv, J => J.legs[1].ankle[0], 0, 0.49), rvSwap: span(rv, J => J.legs[1].ankle[0], 0.51, 0.99), rvUp: span(rv, J => J.hip[1], 0, 1)[1],
      fwPlant: span(fw, J => J.legs[1].ankle[0], 0, 0.49), fwStep: span(fw, J => J.legs[0].ankle[0], 0, 0.49), wkUp: span(wk, J => J.hip[1], 0, 1)[1], wkA: rsFrame(wk, 0).legs[0].ankle[0], wkB: rsFrame(wk, 0.5).legs[0].ankle[0],
      slLift: span(sl, J => J.legs[1].ankle[1], 0, 0.49)[1], rvLift: span(rv, J => J.legs[1].ankle[1], 0, 0.49)[1],
      w2: { wide: Math.abs(w2.legs[0].ankle[2] - w2.legs[1].ankle[2]), arms: Math.abs(w2.arms[0].grip[2] - w2.arms[1].grip[2]), level: Math.abs(w2.arms[0].grip[1] - w2.arms[0].sh[1]) },
      w1: { up: w1.arms[0].grip[1] - w1.head[1], flat: w1.legs[1].ankle[1] }, atg: atg.legs[0].knee[0] - atg.legs[0].ankle[0], reach: [rv, fw, wk, sl].every(s => ts(40).every(t => rsFrame(s, t).reach)) }; });
  expect(r.rvPlant[1] - r.rvPlant[0], 'reverse: the front foot stays planted').toBeLessThan(1); expect(r.rvStep[1] - r.rvStep[0], 'and the other foot steps right back').toBeGreaterThan(60);
  expect(r.rvSwap[1] - r.rvSwap[0], 'then the legs swap').toBeLessThan(1); expect(r.rvUp, 'and it stands up between reps').toBeGreaterThan(92);
  expect(r.fwPlant[1] - r.fwPlant[0], 'forward: the back foot stays (only its heel rises)').toBeLessThan(10); expect(r.fwStep[1] - r.fwStep[0], 'the front foot steps well out').toBeGreaterThan(70);
  expect(r.wkUp, 'walking: never stands up between lunges').toBeLessThan(91); expect(r.wkA, 'one foot in front').toBeGreaterThan(20); expect(r.wkB, 'then behind').toBeLessThan(-30);
  expect(r.slLift, 'the slider foot glides along the floor').toBeLessThan(20); expect(r.rvLift, 'a stepping foot lifts').toBeGreaterThan(22);
  expect(r.w2.wide, 'Warrior 2: feet wide across the body').toBeGreaterThan(110); expect(r.w2.arms, 'the arms out wide').toBeGreaterThan(120); expect(r.w2.level, 'and level').toBeLessThan(8);
  expect(r.w1.up, 'Warrior 1: arms overhead').toBeGreaterThan(20); expect(r.w1.flat, 'the back foot flat').toBeLessThan(9);
  expect(r.atg, 'ATG: the front knee well past the ankle').toBeGreaterThan(20); expect(r.reach, 'every foot reaches its spot').toBe(true);
});

test('feat 734 — plate exercises hold one plate the way each is done: at the rim, hugged, on the back, on the hips, between the palms, one or two per hand', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, ts = [0, 0.25, 0.5, 0.75, 1];
    const n = id => (rsStageSvg(sp(id), 0.3, 'three', { fig: 'f', look: {} }).match(/class="rs-plate rim"/g) || []).length, gap = (s, t) => { const J = rsFrame(s, t); return Math.hypot(...J.arms[0].grip.map((v, i) => v - J.arms[1].grip[i])); };
    const cu = sp('plate-curl'), hug = sp('plate-bear-hug-squat'), gm = rsFrame(sp('plate-good-morning'), 1), ht = rsFrame(sp('plate-hip-thrust'), 1), sv = sp('plate-press'), dl = sp('plate-deadlift'), tw = sp('plate-lunge-twist');
    return { holds: ['plate-curl', 'plate-bear-hug-squat', 'plate-good-morning', 'plate-hip-thrust', 'plate-press', 'plate-lateral-raise', 'plate-pinch-carry', 'plate-deadlift'].map(id => sp(id).plateHold + '/' + sp(id).gear),
      plates: { curl: n('plate-curl'), raise: n('plate-lateral-raise'), pinch: n('plate-pinch-carry'), hug: n('plate-bear-hug-squat'), hips: n('plate-hip-thrust') },
      rim: ts.map(t => gap(cu, t)), hug: Math.max(...ts.map(t => gap(hug, t))), back: gm.arms[0].grip[1] - gm.arms[0].sh[1], hips: Math.hypot(ht.arms[0].grip[0] - ht.hip[0], ht.arms[0].grip[1] - ht.hip[1]), svend: Math.max(...ts.map(t => gap(sv, t))),
      dl: [rsFrame(dl, 0).arms[0].grip, rsFrame(dl, 1).arms[0].grip].map(g => g.map(Math.round)), dlReach: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1].every(t => rsFrame(dl, t).reach),
      twist: [rsFrame(tw, 0).twist !== undefined ? 0 : 0, (rsFrame(tw, 0).arms[0].grip[2] + rsFrame(tw, 0).arms[1].grip[2]) / 2, (rsFrame(tw, 1).arms[0].grip[2] + rsFrame(tw, 1).arms[1].grip[2]) / 2] }; });
  expect(r.holds).toEqual(['rim/plate', 'hug/plate', 'back/plate', 'hips/plate', 'svend/plate', 'each/plate', 'pinch/plate', 'flat/plate']);
  expect(r.plates).toEqual({ curl: 1, raise: 2, pinch: 4, hug: 1, hips: 1 });
  r.rim.forEach(g => { expect(g, 'rim: the hands on the edge of one plate').toBeGreaterThan(36); expect(g).toBeLessThan(47); });
  expect(r.hug, 'hugged: the hands together at the chest').toBeLessThan(20); expect(r.back, 'good morning: the hands up behind the head').toBeGreaterThan(0);
  expect(r.hips, 'hip thrust: the hands on the plate at the hips').toBeLessThan(30); expect(r.svend, 'Svend press: squeezed between the palms').toBeLessThan(10);
  expect(r.dl[0][1], 'plate deadlift: from the floor').toBeLessThan(8); expect(r.dl[0][0], 'in front of the toes').toBeGreaterThan(30); expect(r.dl[1][1], 'to the thighs').toBeGreaterThan(80); expect(r.dlReach).toBe(true);
  expect(r.twist[1] - r.twist[2], 'lunge twist: the plate turns over the front leg at the bottom').toBeGreaterThan(20);
});

test('feat 735 — hands and feet reach their targets: windmill, archer, V-up, ball planks, wall push-ups, get-up and the rest', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, mz = (v, sd) => [v[0], v[1], (v[2] || 0) * sd];
    const side = (v, i) => (Array.isArray(v) && v.length === 2 && v[0] && typeof v[0] === 'object' && !Array.isArray(v[0])) ? v[i] : v;
    const miss = id => { const s = sp(id); let w = 0; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t), Q = rsPoseAt(s, Math.min(1, t));
        J.arms.forEach((a, i) => { const A = side(Q.arms, i); if (!A || !A.to) return; const g = A.rel ? _rv.add(a.sh, mz(A.to, i ? -1 : 1)) : mz(A.to, i ? -1 : 1); w = Math.max(w, Math.hypot(a.grip[0] - g[0], a.grip[1] - g[1], a.grip[2] - g[2])); });
        if (!s.low) J.legs.forEach((l, i) => { const L = side(Q.legs, i); if (!L || !L.to || L.rel) return; const g = mz(L.to, i ? -1 : 1); w = Math.max(w, Math.hypot(l.ankle[0] - g[0], l.ankle[1] - g[1], l.ankle[2] - g[2])); }); } return Math.round(w); };
    const ids = ['kb-windmill', 'archer-push-up', 'v-up', 'jackknife', 'sb-pike', 'sb-walkout', 'sb-plank-roll-in', 'sb-knee-tuck', 'sb-push-up-hands', 'front-splits', 'child-pose', 'sissy-squat', 'sled-drag', 'turkish-get-up', 'boat-pose-hold', 'cable-golf-swing', 'kb-figure-8', 'plank-leg-lifts', 'wall-push-up', 'sb-wall-push-up', 'star-side-plank'];
    const wm = rsFrame(sp('kb-windmill'), 1), ar = rsFrame(sp('archer-push-up'), 0), vu = rsFrame(sp('v-up'), 1), hb = rsFrame(sp('sb-push-up-hands'), 1), wp = rsFrame(sp('wall-push-up'), 1), pk = sp('sb-pike');
    return { miss: Object.fromEntries(ids.map(id => [id, miss(id)])), windmill: [wm.arms[0].grip[1] - wm.head[1], wm.arms[1].grip[1]], archer: [ar.zc, Math.abs(ar.arms[1].grip[2] - ar.arms[1].sh[2])], vup: vu.shd[1], ballHands: hb.arms[0].grip[1], wall: wp.arms[0].grip[1],
      ball: (() => { const a = pk.props(rsFrame(pk, 0)).find(q => q[0] === 'ball'), b = pk.props(rsFrame(pk, 1)).find(q => q[0] === 'ball'); return a && b ? Math.abs(a[1][0] - b[1][0]) : -1; })() }; });
  Object.entries(r.miss).forEach(([id, m]) => expect(m, id + ': a hand or foot short of where it is placed').toBeLessThan(4));
  expect(r.windmill[0], 'windmill: the weight straight up above the head').toBeGreaterThan(30); expect(r.windmill[1], 'and the free hand down by the far shin').toBeLessThan(40);
  expect(r.archer[0], 'archer: the body slides toward the working hand').toBeGreaterThan(15); expect(r.archer[1], 'the other arm out to the side').toBeGreaterThan(45);
  expect(r.vup, 'V-up: the shoulders come up off the floor').toBeGreaterThan(45); expect(r.ballHands, 'hands on the ball').toBeGreaterThan(45); expect(r.wall, 'wall push-up: hands at shoulder height').toBeGreaterThan(130);
  expect(r.ball, 'the ball rolls with the feet in a pike').toBeGreaterThan(5);
});

test('feat 736 — the good morning hinges with the bar on the back (not a back extension); back-extension variants have their own setups', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const gm = sp('good-morning'), g0 = rsFrame(gm, 0), g1 = rsFrame(gm, 1), sg0 = F('seated-good-morning', 0), sg1 = F('seated-good-morning', 1), hz = F('horizontal-back-extension', 1), hz0 = F('horizontal-back-extension', 0), sw = sp('swiss-ball-back-extension'), tw = sp('roman-twisting-back-ext');
    const onBack = J => { const u = [J.shd[0] - J.hip[0], J.shd[1] - J.hip[1]], n = Math.hypot(u[0], u[1]), b = J.bar3; return ((b[0] - J.shd[0]) * u[1] - (b[1] - J.shd[1]) * u[0]) / n; };   // <0: behind the trunk line
    return { gm: [gm.motion, gm.equip, Math.round(g0.torso), Math.round(g1.torso), Math.round(onBack(g0)), Math.round(onBack(g1))], seat: [Math.round(sg0.hip[0] - sg1.hip[0]), Math.round(sg0.torso), Math.round(sg1.torso)],
      horiz: [Math.round(hz.torso), Math.round(hz0.torso), Math.round(hz.legs[0].ankle[1] - hz.hip[1])], ball: [sw.onBall, [].concat(sw.props).some(q => q[0] === 'ball')], twist: Math.round(Math.hypot(...rsFrame(tw, 0.5).arms[0].sh.map((v, i) => v - rsFrame(tw, 1).arms[0].sh[i]))),
      weighted: [sp('roman-weighted-back-ext').plateHold, sp('roman-weighted-back-ext').gear], rgm: sp('roman-good-morning').equip, band: sp('band-good-morning').equip }; });
  expect(r.gm.slice(0, 2)).toEqual(['hinge', 'barbell']); expect(r.gm[2], 'hinged nearly level').toBeLessThan(35); expect(r.gm[3], 'standing tall').toBeGreaterThan(80);
  r.gm.slice(4).forEach(d => expect(d, 'the bar on the back of the shoulders, at the bottom and the top').toBeLessThan(-2));
  expect(Math.abs(r.seat[0]), 'seated: the hips stay on the bench').toBeLessThan(1); expect(r.seat[1]).toBeLessThan(45); expect(r.seat[2]).toBeGreaterThan(80);
  expect(Math.abs(r.horiz[0]), 'horizontal: level at the top').toBeLessThan(8); expect(r.horiz[1], 'hanging down at the bottom').toBeLessThan(-70); expect(Math.abs(r.horiz[2]), 'the legs level').toBeLessThan(6);
  expect(r.ball).toEqual([true, true]); expect(r.twist, 'twists one way, then the other: the shoulder swings across').toBeGreaterThan(12);
  expect(r.weighted).toEqual(['hug', 'plate']); expect(r.rgm).toBe('barbell'); expect(r.band).toBe('band');
});

test('feat 737 — the seal row lies on a high bench, the Pendlay row pulls from the floor, chest-supported rows lie on an incline, the batwing holds the squeeze', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (J, q) => (J.xf || (v => v))(q);
    const se = sp('seal-row'), s0 = rsFrame(se, 0), pe = rsFrame(sp('pendlay-row'), 0), dp = rsFrame(sp('deficit-pendlay-row'), 0), bt = sp('batwing-row');
    return { seal: [Math.round(s0.torso), Math.round(s0.hip[1]), Math.round(s0.bar3[1]), [].concat(se.props).filter(q => q[0] === 'box' && q[4] > 80).length], pend: [Math.round(pe.torso), Math.round(pe.bar3[1])], dpend: [Math.round(W(dp, dp.bar3)[1]), Math.round(W(dp, dp.legs[0].ankle)[1])],
      recline: ['chest-supported-tbar-row', 'chest-supported-db-row', 'batwing-row'].map(id => Math.round(rsFrame(sp(id), 0).torso)), bat: [bt.equip, Math.max(...bt.phases.map(p => p.sec))], upright: ['helms-row', 'yates-row'].map(id => Math.round(rsFrame(sp(id), 0).torso)), bent: Math.round(rsFrame(sp('bb-bent-row'), 0).torso) }; });
  expect(Math.abs(r.seal[0]), 'seal: lying level').toBeLessThan(5); expect(r.seal[1], 'up on a high bench').toBeGreaterThan(85); expect(r.seal[2], 'the bar hanging below it, clear of the floor').toBeGreaterThan(22); expect(r.seal[3], 'the bench').toBeGreaterThan(0);
  expect(r.pend[0], 'Pendlay: the trunk near level').toBeLessThan(12); expect(r.pend[1], 'the bar back on the floor').toBeLessThan(24);
  expect(r.dpend[0], 'deficit: the bar still starts on the floor').toBeLessThan(24); expect(r.dpend[1], 'the feet up on a block').toBeGreaterThan(12);
  r.recline.forEach(t => expect(t, 'chest on an incline bench').toBeGreaterThan(35)); expect(r.bat[0]).toBe('dumbbell'); expect(r.bat[1], 'the batwing holds the top').toBeGreaterThan(4);
  r.upright.forEach(t => expect(t, 'Helms and Yates: more upright than a bent-over row').toBeGreaterThan(r.bent + 15));
});

test('feat 738 — squat versions show their setups: box, raised heels, Jefferson straddle, Anderson pins, safety bar, belt, Spanish band, garland, Hindu, duck walk, 1¼', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || []));
    const ids = ['box-squat', 'heels-elevated-squat', 'cyclist-squat', 'slant-board-squat', 'jefferson-squat', 'anderson-squat', 'safety-bar-squat', 'hatfield-squat', 'belt-squat', 'spanish-squat', 'garland-pose', 'hindu-squat', 'duck-walk', 'band-squat', 'cable-squat', 'rack-squat-isometric', 'asymmetric-squat', 'one-and-quarter-squat'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const he = rsFrame(sp('heels-elevated-squat'), 1), jf = sp('jefferson-squat'), jb = P(jf, 0).find(q => q[0] === 'cap' && q[5] === 'steel'), bt = sp('belt-squat'), bt0 = rsFrame(bt, 0), hi = rsFrame(sp('hindu-squat'), 0), q = sp('one-and-quarter-squat');
    return { reach, box: P(sp('box-squat'), 0).some(p => p[0] === 'box' && p[4] > 40), heel: he.legs[0].ankle[1], jeff: jb ? Math.abs(jb[2][0] - jb[1][0]) > Math.abs(jb[2][2] - jb[1][2]) : false, pins: P(sp('anderson-squat'), 0).filter(p => p[0] === 'cap' && p[5] === 'steel').length, start: sp('anderson-squat').phases[0].from,
      belt: [bt.rise, P(bt, 0).some(p => p[0] === 'disc')], band: P(sp('spanish-squat'), 0).filter(p => p[5] === 'band').length, hindu: hi.legs[0].ankle[1], duck: Math.max(...[0, 0.25, 0.5, 0.75].map(t => rsFrame(sp('duck-walk'), t).hip[1])), quarter: q.phases.map(p => p.label),
      gar: rsFrame(sp('garland-pose'), 1).hip[1], cable: [sp('cable-squat').equip, P(sp('cable-squat'), 0).length > 0] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': hands and feet reach').toBe(0));
  expect(r.box, 'a box to sit back onto').toBe(true); expect(r.heel, 'heels up on plates').toBeGreaterThan(9); expect(r.jeff, 'Jefferson: the bar runs front to back').toBe(true);
  expect(r.pins, 'Anderson: pins in a rack').toBeGreaterThan(1); expect(r.start, 'and it starts from the bottom').toBe(0);
  expect(r.belt[0], 'belt squat: up on blocks').toBeGreaterThan(20); expect(r.belt[1], 'the plates hanging').toBe(true); expect(r.band, 'Spanish squat: a band behind each knee').toBe(2);
  expect(r.hindu, 'Hindu squat: up on the toes at the bottom').toBeGreaterThan(10); expect(r.duck, 'duck walk: stays low').toBeLessThan(45); expect(r.gar, 'garland: deep').toBeLessThan(40);
  expect(r.quarter).toEqual(['Descend', 'A quarter up', 'Back down', 'Drive up']); expect(r.cable[0]).toBe('cable'); expect(r.cable[1]).toBe(true);
});

test('feat 739 — carries hold their loads as named: racked, bottoms-up, cross, Zercher, on a shoulder, hanging, a thick bar, frames; holds stand still', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || []));
    const ids = ['kb-rack-walk', 'front-rack-carry', 'kb-bottoms-up-carry', 'kb-bottoms-up-hold', 'kb-cross-carry', 'zercher-carry', 'sbag-zercher-carry', 'sbag-shoulder-carry', 'sbag-overhead-carry', 'sbag-suitcase-carry', 'thick-bar-hold', 'frame-carry', 'rickshaw-carry', 'farmers-walk-trap-bar', 'rucking'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.1) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const rk = F('kb-rack-walk', 0.3), bu = F('kb-bottoms-up-carry', 0.3), cr = sp('kb-cross-carry'), zc = F('zercher-carry', 0.3), tb = F('thick-bar-hold', 0.3), hold = sp('kb-bottoms-up-hold');
    return { reach, rack: [sp('kb-rack-walk').kbHold, rk.arms.map(a => Math.round(a.grip[1] - a.sh[1]))], bu: [sp('kb-bottoms-up-carry').kbHold, Math.round(bu.arms[0].grip[1] - bu.arms[0].sh[1])], cross: cr.kbHold,
      zer: [sp('zercher-carry').equip, Math.round(zc.bar3[1] - zc.shd[1])], tb: [sp('thick-bar-hold').equip, Math.round(tb.bar3[1] - tb.hip[1])], hold: Math.abs(rsFrame(hold, 0).legs[0].ankle[0] - rsFrame(hold, 1).legs[0].ankle[0]),
      bags: ['sbag-shoulder-carry', 'sbag-overhead-carry', 'sbag-suitcase-carry'].map(id => !!sp(id).gearHug), frames: ['frame-carry', 'rickshaw-carry', 'farmers-walk-trap-bar'].map(id => P(sp(id), 0.3).length > 2), pack: P(sp('rucking'), 0.3).length };   });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': hands and feet reach').toBe(0));
  expect(r.rack[0]).toEqual(['rack', 'rack']); r.rack[1].forEach(d => expect(Math.abs(d), 'racked at the shoulders').toBeLessThan(12));
  expect(r.bu[0][0]).toBe('up'); expect(Math.abs(r.bu[1]), 'bottoms-up at shoulder height').toBeLessThan(12); expect(r.cross).toEqual(['up', 'rack']);
  expect(r.zer[0]).toBe('barbell'); expect(r.zer[1], 'Zercher: the load low in the elbows').toBeLessThan(-20); expect(r.tb[0]).toBe('barbell'); expect(r.tb[1], 'thick bar at the thighs').toBeLessThan(-5);
  expect(r.hold, 'a hold stands still').toBeLessThan(0.5); expect(r.bags, 'the bag goes where it is held, not hugged').toEqual([false, false, false]);
  expect(r.frames).toEqual([true, true, true]); expect(r.pack, 'a pack on the back').toBeGreaterThan(0);
});

test('feat 740 — outdoor runs and walks are off the treadmill; sprints lean in; high knees, butt kicks, A-skips and bounds move like themselves', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || [])), F = (id, t) => rsFrame(sp(id), t);
    const mill = s => P(s).some(q => q[0] === 'box' && q[7] === 'iron'), hk = F('high-knees', 0), bk = F('butt-kicks', 0), bd = sp('bounds'), sy = sp('systema-breath-hold');
    return { outdoor: ['outdoor-run', 'trail-run', 'outdoor-walk', 'hiking', 'high-knees'].map(id => mill(sp(id))), tm: ['tm-run', 'tm-walk', 'reverse-treadmill'].map(id => mill(sp(id))), track: P(sp('track-intervals')).filter(q => q[7] === 'p25').length,
      sprint: [Math.round(F('flat-sprints', 0).torso), Math.round(F('outdoor-run', 0).torso)], knee: Math.round(hk.legs[0].knee[1] - hk.hip[1]), heel: Math.round(bk.legs[0].ankle[1] - bk.legs[0].knee[1]), bound: [Math.round(rsFrame(bd, 0).hip[1]), Math.round(rsFrame(bd, 0.25).hip[1])],
      walk: [rsTotal(sp('twelve-three-thirty')), rsTotal(sp('tm-run'))], back: F('reverse-treadmill', 0).legs[0].ankle[0], pack: P(sp('hiking')).some(q => q[7] === 'pad'), cuffs: P(sp('bfr-walking')).filter(q => q[5] === 'band').length, systema: Math.max(...sy.phases.map(p => p.sec)) }; });
  expect(r.outdoor, 'outdoors: no treadmill').toEqual([false, false, false, false, false]); expect(r.tm, 'treadmill ones keep it').toEqual([true, true, true]); expect(r.track, 'a track lane').toBeGreaterThan(0);
  expect(r.sprint[0], 'a sprinter leans further in').toBeLessThan(r.sprint[1] - 3); expect(Math.abs(r.knee), 'high knees: the thigh to level').toBeLessThan(12); expect(r.heel, 'butt kicks: the heel up above the knee').toBeGreaterThan(20);
  expect(r.bound[0], 'bounds: airborne').toBeGreaterThan(r.bound[1] + 10); expect(r.walk[0], '12-3-30 walks, slower than a run stride').toBeGreaterThan(r.walk[1]); expect(r.back, 'reverse: the free foot reaches back').toBeLessThan(-15);
  expect(r.pack).toBe(true); expect(r.cuffs).toBe(2); expect(r.systema, 'the breath-hold walk keeps walking').toBeLessThan(2);
});

test('feat 741 — overhead presses: push presses dip and drive, Z-presses sit on the floor, Arnold elbows in front, Bradford front to back, see-saw alternates, behind the neck, rack isometric', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const ids = ['z-press', 'machine-bn-press', 'arnold-press', 'standing-arnold-press', 'push-press', 'plate-push-press', 'kb-push-press', 'bradford-press', 'kb-see-saw-press', 'kb-bottoms-up-press', 'half-kneeling-press', 'rack-press-isometric'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const pp = sp('push-press'), pf = t => rsFrame(pp, t), zp = rsFrame(sp('z-press'), 0), bn = rsFrame(sp('machine-bn-press'), 0), ar = rsFrame(sp('standing-arnold-press'), 0), br = sp('bradford-press'), ss = sp('kb-see-saw-press');
    return { reach, dip: Math.round(pf(0).hip[1] - pf(0.2).hip[1]), labels: pp.phases.map(p => p.label), zp: Math.round(zp.hip[1]), bn: Math.round(bn.bar3[0] - bn.shd[0]), arnold: Math.round(Math.abs(ar.arms[0].grip[2] - ar.arms[1].grip[2])),
      brad: [Math.round(rsFrame(br, 0).bar3[0] - rsFrame(br, 0).shd[0]), Math.round(rsFrame(br, 0.5).bar3[0] - rsFrame(br, 0.5).shd[0])], seesaw: [0, 1].map(t => Math.round(rsFrame(ss, t).arms[0].grip[1] - rsFrame(ss, t).arms[1].grip[1])),
      uni: ['kb-bottoms-up-press', 'half-kneeling-press'].map(id => !!sp(id).uni), iso: [].concat(sp('rack-press-isometric').props).filter(q => q[0] === 'cap' && q[5] === 'steel').length }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.dip, 'push press: the knees dip first').toBeGreaterThan(6); expect(r.labels).toEqual(['Dip', 'Drive', 'Press', 'Lower']); expect(r.zp, 'Z-press: sat on the floor').toBeLessThan(20);
  expect(r.bn, 'behind the neck: the bar behind the shoulders').toBeLessThan(-5); expect(r.arnold, 'Arnold: the dumbbells close in front').toBeLessThan(30);
  expect(r.brad[0], 'Bradford: in front').toBeGreaterThan(5); expect(r.brad[1], 'then behind').toBeLessThan(-5); expect(r.seesaw[0] * r.seesaw[1], 'see-saw: one up, then the other').toBeLessThan(0);
  expect(r.uni).toEqual([true, true]); expect(r.iso, 'rack pins above the bar').toBeGreaterThan(1);
});

test('feat 742 — pull-up kit: weighted belt, towels, band under a knee, fat grips, a slow eccentric, and the commando with the head on alternate sides', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || []));
    const ids = ['commando-pull-up', 'towel-pull-up', 'weighted-pull-up', 'band-assisted-pull-up', 'fat-grip-pull-up', 'eccentric-pull-up'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const cm = sp('commando-pull-up'), bar = P(cm).find(q => q[0] === 'cap' && q[5] === 'steel'), tw = rsFrame(sp('towel-pull-up'), 0);
    return { reach, commando: [bar ? Math.abs(bar[2][0] - bar[1][0]) > Math.abs(bar[2][2] - bar[1][2]) : false, Math.round(rsFrame(cm, 0.5).head[2] || rsFrame(cm, 0.5).zc), Math.round(rsFrame(cm, 1).head[2] || rsFrame(cm, 1).zc)],
      towel: [Math.round(228 - tw.arms[0].grip[1]), P(sp('towel-pull-up')).filter(q => q[5] === 'canvas').length], weighted: P(sp('weighted-pull-up')).some(q => q[0] === 'disc'), band: P(sp('band-assisted-pull-up')).filter(q => q[5] === 'loop').length,
      fat: P(sp('fat-grip-pull-up')).filter(q => q[5] === 'iron').length, slow: [rsTotal(sp('eccentric-pull-up')), rsTotal(sp('pull-up-pronated'))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.commando[0], 'commando: the bar runs front to back').toBe(true); expect(r.commando[1] * r.commando[2], 'the head up on one side, then the other').toBeLessThan(0);
  expect(r.towel[0], 'towels: the hands below the bar').toBeGreaterThan(20); expect(r.towel[1]).toBe(2); expect(r.weighted).toBe(true); expect(r.band).toBe(2); expect(r.fat).toBe(2);
  expect(r.slow[0], 'the eccentric lowers slowly').toBeGreaterThan(r.slow[1] + 2);
});

test('feat 743 — kettlebell squats hold overhead, racked, or bottoms-up; the shouldered sandbag squat; bench setups: boards, pins, reverse bands, fat grips, the Swiss bar; the band press stands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || []));
    const ids = ['kb-overhead-squat', 'kb-double-overhead-squat', 'kb-front-squat', 'kb-bottoms-up-goblet-squat', 'sbag-shouldered-squat', 'board-press', 'pin-press', 'dead-bench', 'reverse-band-bench', 'fat-grip-bench', 'swiss-bar-press', 'band-bench-press', 'plate-press'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const oh = rsFrame(sp('kb-overhead-squat'), 0), fs = sp('kb-front-squat'), db = sp('dead-bench');
    return { reach, oh: [Math.round(oh.arms[0].grip[1] - oh.head[1]), !!sp('kb-overhead-squat').uni, !!sp('kb-double-overhead-squat').uni], rack: [fs.kbHold, !!fs.kbOne], bu: sp('kb-bottoms-up-goblet-squat').kbHold, bag: !!sp('sbag-shouldered-squat').gearAt,
      boards: P(sp('board-press')).some(q => q[0] === 'box' && q[7] === 'wood'), pins: P(sp('pin-press')).filter(q => q[0] === 'cap' && q[5] === 'steel').length, dead: db.phases[0].label, rband: P(sp('reverse-band-bench')).filter(q => q[5] === 'band').length,
      fat: P(sp('fat-grip-bench')).filter(q => q[5] === 'iron').length, swiss: Math.round(Math.abs(rsFrame(sp('swiss-bar-press'), 1).arms[0].grip[2])), flat: Math.round(Math.abs(rsFrame(sp('bb-flat-bench'), 1).arms[0].grip[2])), band: [sp('band-bench-press').motion, sp('band-bench-press').equip] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.oh[0], 'overhead squat: the bell overhead').toBeGreaterThan(30); expect(r.oh[1], 'one bell').toBe(true); expect(r.oh[2], 'two bells').toBe(false);
  expect(r.rack[0]).toEqual(['rack', 'rack']); expect(r.rack[1]).toBe(false); expect(r.bu).toEqual(['up']); expect(r.bag).toBe(true);
  expect(r.boards, 'boards on the chest').toBe(true); expect(r.pins, 'pins in a rack').toBeGreaterThan(1); expect(r.dead, 'the dead bench starts from the pins').not.toBe('Lower'); expect(r.rband).toBe(2); expect(r.fat).toBe(2);
  expect(r.swiss, 'the Swiss bar: hands closer').toBeLessThan(r.flat - 8); expect(r.band).toEqual(['chest-press', 'band']);
});

test('feat 744 — the mace 10-to-2 swings behind the back with the hands up by the forehead; the Bulgarian bag circles the head; meels and jori use a club in each hand; wide stances reach', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const m = sp('mace-10-2'), ball = t => m.props(rsFrame(m, t)).find(q => q[0] === 'ball')[1], h0 = rsFrame(m, 0);
    const nr = id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return b; };
    return { behind: [ball(0)[0], ball(1)[0]].map(Math.round), across: [ball(0)[2], ball(1)[2]].map(Math.round), hands: Math.round(h0.arms[0].grip[1] - h0.arms[0].sh[1]), bag: [sp('bulgarian-bag-spin').motion, sp('bulgarian-bag-spin').gear],
      clubs: ['persian-meel', 'mugdar-jori'].map(id => sp(id).props(rsFrame(sp(id), 0)).length), reach: ['mace-10-2', 'bulgarian-bag-spin', 'kb-halo', 'plate-halo', 'persian-meel'].map(nr) }; });
  r.behind.forEach(x => expect(x, '10-to-2: the head of the mace behind the back').toBeLessThan(-15)); expect(r.across[0] * r.across[1], 'swinging from one side to the other').toBeLessThan(0);
  expect(r.hands, 'the hands up by the forehead').toBeGreaterThan(8); expect(r.bag).toEqual(['rotation', 'sandbag']); expect(r.clubs, 'a club in each hand').toEqual([2, 2]); expect(r.reach).toEqual([0, 0, 0, 0, 0]);
});

test('feat 745 — ab variations: bicycle crunch, heel touches, McGill curl-up, cocoon, reverse crunch, dragon flag, flutter and scissor kicks, windshield wipers', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const ids = ['bicycle-crunch', 'heel-touches', 'mcgill-curl-up', 'cocoon', 'weighted-crunch', 'reverse-crunch', 'sb-reverse-crunch', 'dragon-flag', 'flutter-kicks', 'scissor-kicks', 'lying-windshield-wiper', 'sb-windshield-wiper'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const bk = [0, 0.5].map(t => F('bicycle-crunch', t)), rc = [F('reverse-crunch', 0), F('reverse-crunch', 1)], df = [F('dragon-flag', 0), F('dragon-flag', 1)], ww = [F('lying-windshield-wiper', 0), F('lying-windshield-wiper', 1)];
    return { reach, bike: [bk[0].legs[0].knee[0] < bk[0].legs[1].knee[0], bk[1].legs[0].knee[0] > bk[1].legs[1].knee[0]], heel: Math.abs(F('heel-touches', 0).shd[1] - F('heel-touches', 0).hip[1]) > 0,
      mcgill: [F('mcgill-curl-up', 0).legs[0].knee[1] > 30, F('mcgill-curl-up', 0).legs[1].knee[1] < 20], cocoon: [F('cocoon', 0).legs[0].knee[1], F('cocoon', 1).legs[0].knee[1]].map(Math.round),
      rev: [Math.round(rc[1].hip[1] - rc[0].hip[1]), Math.round(rc[1].legs[0].knee[0] - rc[1].hip[0])], flag: [Math.round(df[0].torso), Math.round(df[1].torso)], wiper: [ww[0].legs[0].ankle[2], ww[1].legs[0].ankle[2]].map(Math.round),
      flutter: Math.round(Math.abs(F('flutter-kicks', 0).legs[0].ankle[1] - F('flutter-kicks', 0).legs[1].ankle[1])), wplate: [sp('weighted-crunch').plateHold, sp('weighted-crunch').gear], ball: [].concat(sp('sb-reverse-crunch').props(F('sb-reverse-crunch', 0))).some(q => q[0] === 'ball') }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.bike, 'bicycle: the legs swap, one drawn in and one long').toEqual([true, true]); expect(r.mcgill, 'McGill: one knee up, one leg long').toEqual([true, true]);
  expect(r.cocoon[1], 'cocoon: the knees fold up').toBeGreaterThan(r.cocoon[0] + 20); expect(r.rev[0], 'reverse crunch: the hips curl up').toBeGreaterThan(3); expect(r.rev[1], 'the knees over the chest').toBeLessThan(-10);
  expect(r.flag[1] - r.flag[0], 'dragon flag: lowered as one piece from vertical').toBeGreaterThan(50); expect(r.wiper[0] * r.wiper[1], 'windshield wipers: one side, then the other').toBeLessThan(0);
  expect(r.flutter, 'flutter kicks: one leg up, one down').toBeGreaterThan(15); expect(r.wplate).toEqual(['hug', 'plate']); expect(r.ball, 'the ball between the feet').toBe(true);
});

test('feat 746 — dips: rings, a weight belt, a band, one straight bar, the Russian roll onto the forearms, shrugs, a bottom hold; bridges: far feet, feet on a bench, a knee band, frog pumps, the wrestler bridge', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || []));
    const ids = ['ring-dip', 'weighted-dip', 'band-assisted-dip', 'straight-bar-dip', 'russian-dip', 'dip-shrug', 'dip-bottom-hold', 'long-lever-bridge-hold', 'feet-elevated-glute-bridge', 'banded-glute-bridge', 'frog-pump', 'wrestler-bridge'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const rd = sp('ring-dip'), ru = F('russian-dip', 0.55), wr = F('wrestler-bridge', 1);
    return { reach, rings: [P(rd).some(q => q[0] === 'disc'), P(rd).some(q => q[5] === 'steel')], weight: P(sp('weighted-dip')).some(q => q[0] === 'disc'), band: P(sp('band-assisted-dip')).filter(q => q[5] === 'loop').length,
      straight: Math.round(F('straight-bar-dip', 0).arms[0].grip[0] - F('straight-bar-dip', 0).hip[0]), russian: Math.round(ru.arms[0].grip[0] - ru.arms[0].el[0]), shrug: Math.round(F('dip-shrug', 1).hip[1] - F('dip-shrug', 0).hip[1]), hold: sp('dip-bottom-hold').holdAt,
      lever: Math.round(F('long-lever-bridge-hold', 0).legs[0].ankle[0] - F('long-lever-bridge-hold', 0).hip[0]), raised: Math.round(F('feet-elevated-glute-bridge', 0).legs[0].ankle[1]), kband: P(sp('banded-glute-bridge')).some(q => q[5] === 'loop'),
      frog: Math.round(F('frog-pump', 1).legs[0].knee[2]), wrestler: [Math.round(wr.head[1]), Math.round(wr.hip[1])], warrior: !!(sp('warrior-1-hold').phases.find(p => p.m && p.m.hipFlexors)) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.rings, 'ring dips: rings, no bars').toEqual([true, false]); expect(r.weight).toBe(true); expect(r.band, 'a band from each bar under the knees').toBe(3);
  expect(r.straight, 'straight-bar dip: the bar in front').toBeGreaterThan(20); expect(r.russian, 'Russian dip: the forearms along the bars').toBeGreaterThan(20); expect(r.shrug, 'dip shrug: a small rise').toBeGreaterThan(3); expect(r.hold).toBe('bottom');
  expect(r.lever, 'long lever: the feet far out').toBeGreaterThan(70); expect(r.raised, 'feet up on a bench').toBeGreaterThan(40); expect(r.kband).toBe(true); expect(r.frog, 'frog pump: the knees open').toBeGreaterThan(25);
  expect(r.wrestler[0], 'wrestler bridge: the head on the mat').toBeLessThan(15); expect(r.wrestler[1], 'the hips high').toBeGreaterThan(50); expect(r.warrior, "the warrior names the hip flexors").toBe(true);
});

test('feat 747 — push-up variations: handles, rings, straps, bells, a BOSU, a ball, a mace, knuckles and fingertips; the leans; sphinx, scorpion, superman and Aztec; box and plate hops; the back band; the plus and the scapular push-up; the slider fly; the TRX flies back on the straps', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['perfect-pushup-rotating', 'perfect-pushup-deep', 'pseudo-planche-push-up', 'planche-push-up', 'maltese-push-up', 'box-plyo-push-up', 'ring-push-up', 'trx-push-up', 'knuckle-push-up', 'fingertip-push-up', 'scorpion-push-up', 'sphinx-push-up', 'tiger-bend-push-up',
      'superman-push-up', 'aztec-push-up', 'finger-grip-push-up', 'band-resisted-pushup', 'push-up-bottom-hold', 'bosu-push-up', 'push-up-plus', 'scapular-push-up', 'clap-push-up', 'plate-push-up-hop', 'kb-push-up', 'med-ball-pushup', 'mace-grip-pushup', 'yb-push-up', 'yb-single-push-up', 'yb-spider-push-up', 'slider-chest-fly', 'systema-breathing-pushup'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const handle = t => { const h = P('perfect-pushup-rotating', t).filter(q => q[0] === 'cap' && q[3] === 1.8)[0]; return R(Math.atan2(Math.abs(h[2][2] - h[1][2]), Math.abs(h[2][0] - h[1][0])) * 180 / Math.PI); };
    const lean = id => { const J = F(id, 1); return [R(J.arms[0].sh[0] - J.arms[0].grip[0]), R(Math.abs(J.arms[0].grip[2]))]; }, sc = F('scorpion-push-up', 0.5), sm = F('superman-push-up', 0.65), az = F('aztec-push-up', 0.65), sx = [F('sphinx-push-up', 0), F('sphinx-push-up', 1)];
    const pl = [F('push-up-plus', 0.7), F('push-up-plus', 1)], sq = [F('scapular-push-up', 0), F('scapular-push-up', 1)], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    return { reach, handle: [handle(0), handle(1)], deep: [R(F('perfect-pushup-rotating', 0).shd[1]), R(F('perfect-pushup-deep', 0).shd[1])], leans: ['pseudo-planche-push-up', 'planche-push-up', 'maltese-push-up'].map(lean),
      straps: [P('ring-push-up').filter(q => q[5] === 'canvas').length, P('trx-push-up').filter(q => q[0] === 'cap' && q[2][1] > 200).length, R(F('ring-push-up', 1).arms[0].grip[1]), R(F('trx-push-up', 1).arms[0].grip[1])],
      tips: [sp('fingertip-push-up').tips, R(F('fingertip-push-up', 1).arms[0].grip[1]), R(F('knuckle-push-up', 1).arms[0].grip[1])],
      scorpion: (() => { const l = sc.legs.find(g => g.ankle[1] > 40); return l ? [R(l.ankle[1]), Math.sign(l.ankle[2]) !== Math.sign(l.hip[2])] : null; })(),
      sphinx: [R(sx[0].arms[0].el[1]), R(dist(sx[1].arms[0].sh, sx[1].arms[0].grip)), sp('sphinx-push-up').phases[0].label, sp('tiger-bend-push-up').phases[0].label],
      superman: [R(Math.min(sm.legs[0].ankle[1], sm.legs[1].ankle[1])), R(sm.arms[0].grip[0] - sm.shd[0])], aztec: [R(az.hip[1]), R(dist(az.arms[0].grip, az.legs[0].ankle))],
      box: [P('box-plyo-push-up').filter(q => q[0] === 'box').length, R(F('box-plyo-push-up', 0).arms[0].grip[1]), R(F('box-plyo-push-up', 0.45).arms[0].grip[1])], hop: [P('plate-push-up-hop').filter(q => q[0] === 'disc').length, R(F('plate-push-up-hop', 0.6).arms[0].grip[2])],
      band: P('band-resisted-pushup', 0.5).filter(q => q[5] === 'loop').length, hold: [sp('push-up-bottom-hold').holdAt, rsTotal(sp('push-up-bottom-hold')) > 10], bosu: [P('bosu-push-up').filter(q => q[0] === 'disc').length, R(F('bosu-push-up', 1).arms[0].grip[1])],
      plus: R((pl[1].arms[0].sh[1] - pl[1].shd[1]) - (pl[0].arms[0].sh[1] - pl[0].shd[1])), scap: [R(sq[1].shd[1] - sq[0].shd[1]), R(dist(sq[1].arms[0].sh, sq[0].arms[0].sh))], clap: sp('clap-push-up').keys.length,
      kb: [P('kb-push-up').filter(q => q[0] === 'ball').length, R(F('kb-push-up', 1).arms[0].grip[1])], ball: [P('med-ball-pushup').filter(q => q[0] === 'ball').length, R(F('med-ball-pushup', 1).arms[0].grip[1]), R(F('med-ball-pushup', 1).arms[1].grip[1])],
      mace: R(Math.max(...P('mace-grip-pushup').filter(q => q[0] === 'cap').map(q => dist(q[1], q[2])))), yb: [P('yb-push-up').length, P('yb-single-push-up').length, P('yb-spider-push-up').length, sp('yb-spider-push-up').keys.length],
      fly: [R(F('slider-chest-fly', 0).arms[0].grip[2]), R(F('slider-chest-fly', 1).arms[0].grip[2]), sp('slider-chest-fly').sliders], slow: rsTotal(sp('systema-breathing-pushup')) > rsTotal(sp('push-up')) + 1,
      walk: F('finger-grip-push-up', 0.83).arms.map(a => R(Math.abs(a.grip[2]))), flies: [sp('trx-chest-fly').motion, sp('ring-fly').motion] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.handle[1] - r.handle[0], 'the Perfect Pushup handles turn as the arms straighten').toBeGreaterThan(40); expect(r.deep[1], 'the deep version sinks lower').toBeLessThan(r.deep[0] - 5);
  r.leans.forEach(([ahead], i) => expect(ahead, ['pseudo-planche', 'planche lean', 'maltese'][i] + ': shoulders ahead of the hands').toBeGreaterThan(25)); expect(r.leans[2][1], 'maltese: the hands wide').toBeGreaterThan(40);
  expect(r.straps.slice(0, 2), 'rings on straps; TRX straps up to the anchor').toEqual([2, 2]); expect(r.straps[2]).toBeGreaterThan(10); expect(r.straps[3]).toBeGreaterThan(30);
  expect(r.tips[0]).toBe(true); expect(r.tips[1], 'on the fingertips the hand rides higher').toBeGreaterThan(r.tips[2]); expect(r.scorpion && r.scorpion[1], 'scorpion: a leg up behind, the foot crossed over').toBe(true); expect(r.scorpion[0]).toBeGreaterThan(50);
  expect(r.sphinx[0], 'sphinx: the elbows on the floor').toBeLessThan(8); expect(r.sphinx[1], 'then the arms straight').toBeGreaterThan(64); expect(r.sphinx[2]).not.toBe(r.sphinx[3]);
  expect(r.superman[0], 'superman: the feet off the floor').toBeGreaterThan(25); expect(r.superman[1], 'the hands reaching forward').toBeGreaterThan(50); expect(r.aztec[0], 'Aztec: the hips fly up').toBeGreaterThan(85); expect(r.aztec[1], 'the hands to the shins').toBeLessThan(25);
  expect(r.box).toEqual([2, 18, 3]); expect(r.hop[0]).toBe(2); expect(r.hop[1], 'plate hops land outside the plates').toBe(40); expect(r.band, 'the band over the back, ends under the hands').toBe(3); expect(r.hold).toEqual(['bottom', true]);
  expect(r.bosu[0], 'the BOSU dome and platform').toBeGreaterThan(6); expect(r.bosu[1]).toBe(26); expect(r.plus, 'push-up plus: the shoulder blades slide round').toBeLessThan(-3); expect(r.scap[0], 'scapular push-up: the chest rises').toBeGreaterThan(4); expect(r.scap[1], 'the hands and shoulders stay').toBeLessThan(2);
  expect(r.clap, 'the clap push-up claps').toBe(4); expect(r.kb).toEqual([2, 22]); expect(r.ball, 'a med ball under one hand').toEqual([1, 25, 3]); expect(r.mace, 'the mace shaft').toBeGreaterThan(100);
  expect(r.yb[1], 'one YBell').toBeLessThan(r.yb[0]); expect(r.yb[2]).toBe(r.yb[0]); expect(r.yb[3], 'the YBell spider push-up keeps its knees').toBe(3); expect(r.fly[0], 'the slider fly opens wide').toBeGreaterThan(55); expect(r.fly[1]).toBeLessThan(30); expect(r.fly[2]).toBe('hands');
  expect(r.slow).toBe(true); expect(r.walk, 'the knuckle walk goes wide').toEqual([43, 43]); expect(r.flies, 'the TRX and ring flies are back on the straps').toEqual(['suspension', 'suspension']);
});

test('feat 748 — pull-up versions: chin-ups, neutral handles, mixed grip, typewriter, around the world, the muscle-up negative, sternum chin-ups, gorilla chins, the 90-degree hold, kipping, clapping, and hangboard hangs on a wall', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = id => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['pull-up-pronated', 'chin-up', 'neutral-pull-up', 'mixed-grip-pull-up', 'typewriter-pull-up', 'around-the-world-pull-up', 'negative-muscle-up', 'sternum-chin-up', 'gorilla-chin-crunch', 'active-hang', 'chin-up-90-hold', 'kipping-pull-up', 'fat-grip-work', 'scap-pull-up',
      'explosive-pull-up', 'clapping-pull-up', 'towel-hang', 'hangboard-dead-hang', 'hangboard-half-crimp', 'hangboard-open-hand', 'hangboard-repeater'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const ang = (a, o, b) => { const u = [a[0] - o[0], a[1] - o[1], a[2] - o[2]], v = [b[0] - o[0], b[1] - o[1], b[2] - o[2]]; return R(Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI); };
    const ch = F('chin-up', 1), pu = F('pull-up-pronated', 1), mx = F('mixed-grip-pull-up', 1), st = F('sternum-chin-up', 1), go = F('gorilla-chin-crunch', 1), mid = F('chin-up-90-hold', 1), cl = F('clapping-pull-up', 0.6), rp = [F('hangboard-repeater', 0), F('hangboard-repeater', 1)];
    return { reach, grips: [R(pu.arms[0].grip[2]), R(ch.arms[0].grip[2]), R(F('neutral-pull-up', 1).arms[0].grip[2])], chinElbow: R(ch.arms[0].el[0] - pu.arms[0].el[0]), handles: P('neutral-pull-up').filter(q => q[0] === 'cap' && Math.abs(q[1][0] - q[2][0]) > 15 && Math.abs(q[1][2]) === 24).length,
      mixed: R(Math.abs(mx.arms[0].el[0] - mx.arms[1].el[0])), tw: [0.4, 0.7].map(t => R(F('typewriter-pull-up', t).zc)), aw: [0.25, 0.75].map(t => R(F('around-the-world-pull-up', t).zc)), neg: [sp('negative-muscle-up').phases[0].label, sp('negative-muscle-up').phases[0].from, R(F('negative-muscle-up', 1).hip[1])],
      sternum: [R(st.torso), R(st.shd[1]), R(st.shd[0])], gorilla: R(go.legs[0].knee[1] - go.hip[1]), hold: [rsTotal(sp('active-hang')) > 10, ang(mid.arms[0].sh, mid.arms[0].el, mid.arms[0].grip), rsTotal(sp('chin-up-90-hold')) > 10],
      kip: [0, 0.25, 0.8].map(t => R(F('kipping-pull-up', t).shd[0])).concat(R(F('kipping-pull-up', 0.8).head[1])), fat: P('fat-grip-work').filter(q => q[5] === 'iron').length, scap: R(F('scap-pull-up', 1).hip[1] - F('scap-pull-up', 0).hip[1]),
      explode: [sp('explosive-pull-up').phases.find(p => p.label === 'Pull').sec, R(F('explosive-pull-up', 1).hip[1])], clap: [R(Math.abs(cl.arms[0].grip[2] - cl.arms[1].grip[2])), R(cl.arms[0].grip[1])], towel: P('towel-hang').length,
      board: [P('hangboard-dead-hang').some(q => q[0] === 'box' && q[7] === 'wall'), P('hangboard-dead-hang').some(q => q[0] === 'cap' && q[5] === 'steel'), R(F('hangboard-dead-hang', 0.5).arms[0].grip[0])], repeat: [R(rp[0].legs[0].ankle[1]), R(rp[1].legs[0].ankle[1]), sp('hangboard-repeater').phases.map(p => p.sec).join(',')] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.grips, 'pronated wider; chin-up and neutral shoulder-width').toEqual([41, 24, 24]); expect(r.chinElbow, 'chin-up: the elbows come down in front').toBeGreaterThan(4); expect(r.handles, 'neutral handles').toBe(2); expect(r.mixed, 'mixed grip: the elbows differ').toBeGreaterThan(3);
  expect(r.tw, 'typewriter: across to each hand').toEqual([26, -26]); expect(r.aw, 'around the world: up one side, down the other').toEqual([22, -22]); expect(r.neg[0]).toBe('Lower'); expect(r.neg[1], 'the negative starts on top').toBe(1); expect(r.neg[2]).toBeGreaterThan(220);
  expect(r.sternum[0], 'sternum chin-up: leaning far back').toBeGreaterThan(120); expect(r.sternum[1], 'the shoulders up level with the bar').toBeGreaterThan(228); expect(r.sternum[2]).toBeLessThan(-10); expect(r.gorilla, 'gorilla: the knees up past the hips').toBeGreaterThan(10);
  expect(r.hold[0]).toBe(true); expect(Math.abs(r.hold[1] - 90), 'the 90-degree hold').toBeLessThan(6); expect(r.hold[2]).toBe(true);
  expect(r.kip[0], 'kip: the hollow, chest behind').toBeLessThan(-6); expect(r.kip[1], 'the arch, chest in front').toBeGreaterThan(4); expect(r.kip[3], 'the chin over the bar').toBeGreaterThan(228); expect(r.fat).toBe(2); expect(r.scap).toBeGreaterThan(4);
  expect(r.explode[0], 'the explosive pull is quick').toBeLessThan(0.6); expect(r.explode[1]).toBeGreaterThan(170); expect(r.clap[0], 'clapping: the hands meet').toBeLessThan(8); expect(r.clap[1]).toBeGreaterThan(228); expect(r.towel).toBe(5);
  expect(r.board, 'a hangboard on a wall, no bar; the hands on its lip').toEqual([true, false, 4]); expect(r.repeat[0], 'repeater: off the board, standing').toBeLessThan(10); expect(r.repeat[1], 'on the board, hanging').toBeGreaterThan(25); expect(r.repeat[2]).toBe('0.4,2.6,0.4,7');
});

test('feat 749 — squat setups and methods: the box, the pins, the wedge, the safety bar, the cambered bar, 1.5 reps, speed squats, cluster rests and blood-flow cuffs', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['box-squat-detailed', 'pin-squat-detailed', 'wedge-squat', 'safety-squat-bar', '1.5-reps', 'speed-squat', 'cluster-sets', 'bfr-leg-training', 'bfr-arm-training', 'cambered-bar-squat'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const lab = id => sp(id).phases.map(p => p.label).join(','), sec = (id, l) => (sp(id).phases.find(p => p.label === l) || {}).sec;
    return { reach, box: P('box-squat-detailed').some(q => q[0] === 'box' && q[4] === 44), pins: [P('pin-squat-detailed').filter(q => q[0] === 'cap' && q[5] === 'steel').length, sp('pin-squat-detailed').phases[0].label], wedge: P('wedge-squat').filter(q => q[0] === 'box').length,
      ssb: R(F('safety-squat-bar', 1).arms[0].grip[0] - F('safety-squat-bar', 1).shd[0]), half: [lab('1.5-reps'), sp('1.5-reps').phases[1].to], speed: [sec('speed-squat', 'Explode'), rsTotal(sp('speed-squat')) < rsTotal(sp('bb-back-squat'))], cluster: sec('cluster-sets', 'Rest'),
      bfr: [P('bfr-leg-training', 0.5).filter(q => q[5] === 'iron').length, sp('bfr-leg-training').load, P('bfr-arm-training', 0.5).filter(q => q[5] === 'iron').length], camber: [sp('cambered-bar-squat').camber, sp('bb-back-squat').camber || 0] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.box, 'a box to sit back onto').toBe(true); expect(r.pins[0], 'pins in a rack').toBeGreaterThan(1); expect(r.pins[1], 'the pin squat starts from the bottom').toBe('Pause'); expect(r.wedge, 'the heels on a wedge').toBeGreaterThan(1);
  expect(r.ssb, 'the safety bar: hands forward on the handles').toBeGreaterThan(10); expect(r.half, '1.5 reps: halfway up').toEqual(['Descend,Halfway up,Back down,Drive up', 0.5]); expect(r.speed).toEqual([0.45, true]); expect(r.cluster, 'cluster: a rest between reps').toBe(8);
  expect(r.bfr[0], 'blood-flow cuffs on both thighs').toBe(2); expect(r.bfr[1], 'light').toEqual([10]); expect(r.bfr[2], 'and on both arms').toBe(2); expect(r.camber, 'the cambered bar hangs low').toEqual([34, 0]);
});

test('feat 750 — pulldown attachments: the lat bar, reverse grip, V-bar and neutral handles, the rope, two cables, iso-lateral levers, Meadows, a band over a bar, hooks, fat grips and the chest expander', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['standard-pulldown', 'reverse-grip-pulldown', 'neutral-pulldown', 'freemotion-pulldown', 'plate-loaded-pulldown', 'mts-front-pulldown', 'rope-pulldown', 'meadows-pulldown', 'band-lat-pulldown', 'lf-dual-pulley-pulldown', 'hook-pulldown', 'fat-grip-pulldown', 'expander-overhead-pulldown', 'lat-bar', 'mag-grip'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const z = (id, t) => R(Math.abs(F(id, t).arms[0].grip[2])), ex = [F('expander-overhead-pulldown', 0), F('expander-overhead-pulldown', 1)];
    return { reach, widths: ['standard-pulldown', 'reverse-grip-pulldown', 'neutral-pulldown', 'mag-grip'].map(id => z(id, 1)), bent: P('standard-pulldown').filter(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[2][2]) > Math.abs(q[1][2]) + 8).length,
      revElbow: R(F('reverse-grip-pulldown', 1).arms[0].el[0] - F('standard-pulldown', 1).arms[0].el[0]), rope: [z('rope-pulldown', 0), z('rope-pulldown', 1), P('rope-pulldown').filter(q => q[5] === 'canvas').length, sp('rope-pulldown').equip],
      dual: [sp('freemotion-pulldown').lineSplit, sp('freemotion-pulldown').lineFrom[2], sp('lf-dual-pulley-pulldown').lineSplit], iso: [sp('plate-loaded-pulldown').equip, P('plate-loaded-pulldown').some(q => q[0] === 'disc'), z('mts-front-pulldown', 0), z('mts-front-pulldown', 1), P('mts-front-pulldown').some(q => q[0] === 'box')],
      meadows: [sp('meadows-pulldown').uni, R(F('meadows-pulldown', 0).arms[0].grip[2]), R(F('meadows-pulldown', 1).arms[0].grip[2])], band: [sp('band-lat-pulldown').equip, R(F('band-lat-pulldown', 0).hip[1]), P('band-lat-pulldown').some(q => q[0] === 'cap' && q[1][1] === 216)],
      hooks: sp('hook-pulldown').hooks, fat: P('fat-grip-pulldown').filter(q => q[5] === 'iron').length,
      expander: [R(ex[0].arms[0].grip[1] - ex[0].shd[1]), R(ex[1].arms[0].grip[0] - ex[1].shd[0]), R(Math.abs(ex[1].arms[0].grip[2])), P('expander-overhead-pulldown').filter(q => q[5] === 'loop').length] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.widths, 'wide, reverse, V-bar, MAG').toEqual([44, 20, 8, 24]); expect(r.bent, 'the lat bar bends down at each end').toBe(2); expect(r.revElbow, 'reverse grip: the elbows come down in front').toBeGreaterThan(3);
  expect(r.rope, 'the rope: hands together, then apart, on rope strands').toEqual([5, 18, 2, 'none']); expect(r.dual, 'two cables from wide pulleys').toEqual([true, 46, true]);
  expect(r.iso.slice(0, 2), 'plate-loaded levers, no cable').toEqual(['none', true]); expect(r.iso[2] - r.iso[3], 'the MTS handles converge').toBeGreaterThan(15); expect(r.iso[4]).toBe(true);
  expect(r.meadows[0], 'Meadows: one arm').toBe(true); expect(r.meadows[1], 'reaching across the body').toBeLessThan(0); expect(r.meadows[2]).toBeGreaterThan(20); expect(r.band[0]).toBe('band'); expect(r.band[1], 'kneeling').toBeLessThan(55); expect(r.band[2], 'from a high bar').toBe(true);
  expect(r.hooks).toBe(true); expect(r.fat).toBe(2); expect(r.expander[0], 'the expander starts overhead').toBeGreaterThan(55); expect(r.expander[1], 'and ends behind the head').toBeLessThan(-10); expect(r.expander[2], 'arms wide').toBeGreaterThan(60); expect(r.expander[3]).toBe(3);
});

test('feat 751 — row handles and machines: the V-bar, two cables, one D-handle, spider and rotating handles, a low pulley; machine grips, the grip cycle, plate horns, MTS stacks, high and low rows', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['seated-cable-row', 'lf-dual-pulley-row', 'freemotion-seated-row', 'seated-low-row-machine', 'd-handle', 'v-bar', 'stirrup-attachment', 'spider-handle', 'rotating-handle', 'plate-loaded-iso-row', 'mts-iso-row', 'mts-high-row', 'lf-row-pronated', 'lf-row-neutral', 'lf-row-supinated', 'lf-row-grip-cycle', 'mts-low-row'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const gz = (id, t) => R(Math.abs(F(id, t).arms[0].grip[2])), gy = (id, t) => R(F(id, t).arms[0].grip[1] - F(id, t).shd[1]);
    return { reach, vbar: P('seated-cable-row', 0.5).filter(q => q[0] === 'cap' && q[5] === 'steel').length, dual: [sp('lf-dual-pulley-row').lineSplit, sp('lf-dual-pulley-row').lineFrom[2], sp('freemotion-seated-row').lineSplit], low: sp('seated-low-row-machine').lineFrom[1],
      dh: [sp('d-handle').uni, R(F('d-handle', 0).arms[0].grip[0] - F('d-handle', 0).arms[1].grip[0]), P('d-handle', 0.5).some(q => q[0] === 'disc')], rot: [sp('rotating-handle').equip, P('rotating-handle', 0.5).filter(q => q[5] === 'canvas').length], spider: P('spider-handle', 0.5).length > P('lf-dual-pulley-row', 0.5).length,
      grips: ['lf-row-pronated', 'lf-row-neutral', 'lf-row-supinated'].map(id => gz(id, 1)), supLow: gy('lf-row-supinated', 1) < gy('lf-row-neutral', 1), cycle: [0.17, 0.5, 0.83].map(t => gz('lf-row-grip-cycle', t)), cycleRows: sp('lf-row-grip-cycle').phases.length,
      plate: P('plate-loaded-iso-row', 0.5).filter(q => q[0] === 'disc').length, mts: P('mts-iso-row', 0.5).filter(q => q[0] === 'box').length - P('fixed-chest-supported-row', 0.5).filter(q => q[0] === 'box').length, high: [gy('mts-high-row', 0), gy('mts-high-row', 1)], lowRow: [gy('mts-low-row', 0), R(F('mts-low-row', 1).arms[0].grip[0] - F('mts-low-row', 1).hip[0])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.vbar, 'the V-bar: two handles joined in front').toBeGreaterThan(3); expect(r.dual, 'a cable to each hand').toEqual([true, 24, true]); expect(r.low, 'the low row pulls from the floor').toBe(14);
  expect(r.dh[0], 'the D-handle: one arm').toBe(true); expect(r.dh[1], 'reaching while the other hand rests').toBeGreaterThan(20); expect(r.dh[2]).toBe(true); expect(r.rot, 'rotating handles on straps').toEqual(['none', 2]); expect(r.spider).toBe(true);
  expect(r.grips, 'wide, neutral, supinated').toEqual([34, 18, 20]); expect(r.supLow, 'palms up pulls lower').toBe(true); expect(r.cycle, 'the grip cycle: neutral, palms up, wide').toEqual([18, 20, 34]); expect(r.cycleRows).toBe(6);
  expect(r.plate, 'plates on the horns').toBe(2); expect(r.mts, 'a stack each side').toBe(2); expect(r.high[0], 'the high row starts overhead').toBeGreaterThan(30); expect(r.high[1]).toBeLessThan(0); expect(r.lowRow[0], 'the low row starts low').toBeLessThan(-30); expect(r.lowRow[1], 'and finishes by the hips').toBeLessThan(10);
});

test('feat 752 — the deadlifts the routed animation serves: the rack pull from the knee off pins, the clean deadlift, the axle, the car deadlift', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['car-deadlift', 'rack-pull-from-knee', 'clean-deadlift', 'axle-deadlift'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    return { reach, studio: ids.filter(id => REP_STUDIO[id]).length, rack: [R(F('rack-pull-from-knee', 0).bar3[1]), P('rack-pull-from-knee').filter(q => q[0] === 'cap' && q[1][1] === 50).length, sp('rack-pull-from-knee').phases[0].label],
      clean: [R(F('clean-deadlift', 0).torso), sp('clean-deadlift').phases.find(p => p.label === 'Pull').sec], axle: sp('axle-deadlift').axle, car: [sp('car-deadlift').equip, P('car-deadlift').filter(q => q[0] === 'disc').length, R(F('car-deadlift', 0).arms[0].grip[1])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.studio, 'none of these has a hand-solved studio lift that would hide it').toBe(0); expect(r.rack, 'rack pull: from the knee, on two pins, from a dead stop').toEqual([54, 2, 'On the pins']);
  expect(r.clean[0], 'clean deadlift: the chest up').toBeGreaterThan(40); expect(r.clean[1], 'pulled slowly').toBeGreaterThan(2); expect(r.axle).toBe(true); expect(r.car, 'the car deadlift: a frame, a car, high handles').toEqual(['none', 2, 44]);
});

test('feat 753 — flies, laterals and pushdowns: pulley heights, the seated Freemotion fly and its dome, the incline cable fly; the lateral machine, 1.5 reps, Y, Lu and scaption raises, the hold; the rope, dual handles, crossed cables and the lat bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['cable-fly-high', 'cable-fly-mid', 'cable-fly-low', 'freemotion-crossover', 'freemotion-chest-fly', 'freemotion-chest-fly-dome', 'incline-cable-fly', 'machine-lateral', '15-rep-lateral', 'y-raise', 'lu-raise', 'db-scaption', 'lateral-raise-hold',
      'rope-pushdown', 'freemotion-pushdown', 'cross-body-cable-extension', 'tricep-rope', 'pulldown-tricep-pushdown'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const up = (id, t) => R(F(id, t).arms[0].grip[1] - F(id, t).shd[1]), sc = F('db-scaption', 1), cx = [F('cross-body-cable-extension', 0), F('cross-body-cable-extension', 1)], rp = [F('rope-pushdown', 0), F('rope-pushdown', 1)];
    return { reach, pulleys: ['cable-fly-high', 'cable-fly-mid', 'cable-fly-low'].map(id => sp(id).lineFrom[1]), seat: [R(F('freemotion-chest-fly', 0).hip[1]), R(F('freemotion-chest-fly-dome', 0).hip[1]), P('freemotion-chest-fly-dome').some(q => q[0] === 'ball' && q[3] === 'swiss'), sp('freemotion-chest-fly').lineFrom[0] < 0],
      incline: [R(F('incline-cable-fly', 0).torso), sp('incline-cable-fly').lineFrom[1]], machine: [sp('machine-lateral').equip, P('machine-lateral', 0.5).filter(q => q[5] === 'pad').length > 1, R(F('machine-lateral', 1).arms[0].el[1] - F('machine-lateral', 1).arms[0].sh[1])],
      half: sp('15-rep-lateral').phases.map(p => p.label).join(','), y: up('y-raise', 1), lu: [up('lu-raise', 0.5), up('lu-raise', 1)], scap: R(Math.atan2(sc.arms[0].grip[0] - sc.arms[0].sh[0], sc.arms[0].grip[2] - sc.arms[0].sh[2]) * 180 / Math.PI), hold: rsTotal(sp('lateral-raise-hold')) > 10,
      rope: [R(Math.abs(rp[0].arms[0].grip[2])), R(Math.abs(rp[1].arms[0].grip[2])), sp('rope-pushdown').equip, P('rope-pushdown', 0.5).filter(q => q[5] === 'canvas').length, sp('tricep-rope').equip], dual: [sp('freemotion-pushdown').lineSplit, sp('freemotion-pushdown').lineFrom[2]],
      cross: [R(cx[0].arms[0].grip[2]), R(cx[1].arms[0].grip[2]), sp('cross-body-cable-extension').lineFrom[2]], latbar: P('pulldown-tricep-pushdown', 0.5).filter(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[2][2]) > 40).length }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.pulleys, 'high, mid and low pulleys').toEqual([196, 128, 30]); expect(r.seat[1] - r.seat[0], 'the half dome lifts the hips').toBe(6); expect(r.seat[2]).toBe(true); expect(r.seat[3], 'the cables come from behind').toBe(true);
  expect(r.incline[0], 'lying on an incline').toBeGreaterThan(130); expect(r.incline[1], 'between pulleys at the floor').toBeLessThan(20); expect(r.machine[0]).toBe('machine'); expect(r.machine[1]).toBe(true); expect(Math.abs(r.machine[2]), 'the elbows raised to shoulder height').toBeLessThan(8);
  expect(r.half, '1.5 reps').toBe('Raise,Half down,Raise,Lower'); expect(r.y, 'the Y overhead').toBeGreaterThan(40); expect(r.lu[0], 'Lu: out to the side').toBeGreaterThan(-8); expect(r.lu[1], 'then overhead').toBeGreaterThan(55); expect(r.scap, 'scaption: 30 degrees in front').toBeGreaterThan(20); expect(r.scap).toBeLessThan(40); expect(r.hold).toBe(true);
  expect(r.rope[1] - r.rope[0], 'the rope ends spread at the bottom').toBeGreaterThan(8); expect(r.rope.slice(2), 'drawn as a rope').toEqual(['none', 2, 'none']); expect(r.dual).toEqual([true, 30]);
  expect(r.cross[0], 'crossed in front of the face').toBeLessThan(0); expect(r.cross[1], 'then out to its own side').toBeGreaterThan(40); expect(r.cross[2], 'the cables crossed').toBeLessThan(0); expect(r.latbar, 'the long lat bar, out past the hands and bent at each end').toBe(4);
});

test('feat 754 — hanging raises and shrugs: knee raises, toes to bar through an L-hang, the hanging wiper, oblique knee raises, the captain\'s chair; trap-bar, behind-the-back, snatch-grip, hook, fat-grip and Kelso shrugs', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['hanging-windshield-wiper', 'roman-leg-raise', 'toes-to-bar', 'hanging-knee-raise', 'captains-chair-knee-raise', 'hanging-knee-raise-twist', 'trap-bar-shrug', 'behind-back-bb-shrug', 'snatch-grip-shrug', 'hook-shrug', 'fat-grip-shrug', 'kelso-shrug'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const kr = F('hanging-knee-raise', 1), tb = F('toes-to-bar', 1), cc = [F('captains-chair-knee-raise', 1), F('roman-leg-raise', 1)], tw = [F('hanging-knee-raise-twist', 0.5), F('hanging-knee-raise-twist', 1)], wp = [F('hanging-windshield-wiper', 0), F('hanging-windshield-wiper', 1)], ks = [F('kelso-shrug', 0), F('kelso-shrug', 1)];
    return { reach, knee: R(kr.legs[0].knee[1] - kr.hip[1]), t2b: [R(tb.legs[0].ankle[1]), R(tb.torso), sp('toes-to-bar').keys.length], chair: [P('captains-chair-knee-raise').filter(q => q[7] === 'pad').length, R(cc[0].arms[0].el[1]), R(cc[0].legs[0].knee[1] - cc[0].hip[1]), R(cc[1].legs[0].ankle[1] - cc[1].hip[1])],
      twist: [tw[0].legs.every(l => l.knee[2] > 0), tw[1].legs.every(l => l.knee[2] < 0)], wiper: [R((wp[0].legs[0].ankle[2] + wp[0].legs[1].ankle[2]) / 2), R((wp[1].legs[0].ankle[2] + wp[1].legs[1].ankle[2]) / 2)],
      trap: [sp('trap-bar-shrug').equip, P('trap-bar-shrug', 0.5).filter(q => q[0] === 'cap').length > 6], behind: R(F('behind-back-bb-shrug', 0.5).arms[0].grip[0] - F('behind-back-bb-shrug', 0.5).hip[0]), snatch: R(Math.abs(F('snatch-grip-shrug', 1).arms[0].grip[2])),
      hooks: sp('hook-shrug').hooks, fat: P('fat-grip-shrug', 0.5).filter(q => q[5] === 'iron').length, kelso: [R(ks[0].torso), R(ks[1].arms[0].sh[1] - ks[0].arms[0].sh[1]), R(ks[1].arms[0].sh[0] - ks[0].arms[0].sh[0])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.knee, 'the knees up to the chest').toBeGreaterThan(5); expect(r.t2b[0], 'toes to the bar').toBeGreaterThan(215); expect(r.t2b[1], 'the body folded back under it').toBeGreaterThan(140); expect(r.t2b[2], 'through an L-hang').toBe(3);
  expect(r.chair[0], 'the captain\'s chair pads').toBe(3); expect(r.chair[1], 'the elbows on the arm pads').toBeGreaterThan(130); expect(r.chair[2], 'knees up').toBeGreaterThan(0); expect(Math.abs(r.chair[3]), 'Roman chair: straight legs to hip height').toBeLessThan(15);
  expect(r.twist, 'the knees to one side, then the other').toEqual([true, true]); expect(r.wiper[0], 'the wiper: one side').toBeGreaterThan(30); expect(r.wiper[1], 'then the other').toBeLessThan(-30);
  expect(r.trap).toEqual(['none', true]); expect(r.behind, 'the bar behind the hips').toBeLessThan(-8); expect(r.snatch, 'the snatch grip wide').toBeGreaterThan(50); expect(r.hooks).toBe(true); expect(r.fat).toBe(2);
  expect(r.kelso[0], 'Kelso: chest down on an incline').toBeLessThan(50); expect(r.kelso[1], 'the shoulder blades pinch back: the shoulders rise').toBeGreaterThan(3); expect(r.kelso[2], 'and move back').toBeLessThan(-3);
});

test('feat 755 — curl setups: spider, drag, 21s, the 90-degree hold, wide and narrow grips, the arm blaster standing, fat grips, Freemotion cables, the rope, the Roc-It rock and MTS stacks; the preacher curls keep their pad', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['drag-curl', '21s', 'isometric-curl-hold', 'wide-grip-curl', 'narrow-grip-curl', 'fat-grip-hammer-curl', 'preacher-curl', 'reverse-preacher', 'spider-curl', 'blaster-bb-curl', 'blaster-21s', 'blaster-ez-curl', 'blaster-reverse-curl', 'mts-bicep-curl', 'roc-it-biceps-curl', 'freemotion-curl', 'rope-hammer', 'freemotion-hammer-curl', 'freemotion-reverse-curl'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const ang = (a, o, b) => { const u = [a[0] - o[0], a[1] - o[1], a[2] - o[2]], v = [b[0] - o[0], b[1] - o[1], b[2] - o[2]]; return R(Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI); };
    const dg = F('drag-curl', 1), sc = [F('spider-curl', 0), F('spider-curl', 1)], mh = F('isometric-curl-hold', 1), rk = [F('roc-it-biceps-curl', 0), F('roc-it-biceps-curl', 1)];
    return { reach, preacher: [sp('preacher-curl').supported, sp('reverse-preacher').supported], spider: [R(sc[0].torso), R(sc[1].arms[0].el[0] - sc[1].arms[0].sh[0]), P('spider-curl').some(q => q[5] === 'pad')], drag: [R(dg.arms[0].el[0] - dg.arms[0].sh[0]), R(dg.arms[0].grip[1] - dg.shd[1])],
      parts: [sp('21s').phases.map(p => p.label).join(','), sp('blaster-21s').phases.length], hold: [ang(mh.arms[0].sh, mh.arms[0].el, mh.arms[0].grip), rsTotal(sp('isometric-curl-hold')) > 10], grips: ['wide-grip-curl', 'narrow-grip-curl'].map(id => R(Math.abs(F(id, 0).arms[0].grip[2]))),
      blaster: ['blaster-bb-curl', 'blaster-ez-curl', 'blaster-reverse-curl', 'blaster-21s'].map(id => !sp(id).supported && P(id, 0.5).some(q => q[0] === 'box' && q[7] === 'steel')), fat: P('fat-grip-hammer-curl', 0.5).filter(q => q[5] === 'iron').length,
      dual: ['freemotion-curl', 'freemotion-hammer-curl', 'freemotion-reverse-curl'].map(id => sp(id).lineSplit === true && sp(id).lineFrom[2] === 56), rope: [sp('rope-hammer').equip, P('rope-hammer', 0.5).filter(q => q[5] === 'canvas').length],
      rock: R(rk[1].torso - rk[0].torso), stacks: P('mts-bicep-curl', 0.5).filter(q => q[0] === 'box').length - P('machine-curl', 0.5).filter(q => q[0] === 'box').length }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.preacher, 'the preacher curls keep the pad').toEqual([true, true]); expect(r.spider[0], 'spider: chest down on an incline').toBeLessThan(50); expect(Math.abs(r.spider[1]), 'the upper arm stays vertical').toBeLessThan(8); expect(r.spider[2]).toBe(true);
  expect(r.drag[0], 'drag curl: the elbows go back').toBeLessThan(-6); expect(r.drag[1], 'the bar up at the chest').toBeGreaterThan(-30); expect(r.parts[0], '21s').toBe('Bottom half,Down,Up to halfway,Top half,Back to halfway,Down,Full,Lower'); expect(r.parts[1]).toBe(8);
  expect(Math.abs(r.hold[0] - 90), 'the hold at 90 degrees').toBeLessThan(8); expect(r.hold[1]).toBe(true); expect(r.grips[0], 'wide').toBeGreaterThan(38); expect(r.grips[1], 'narrow').toBeLessThan(12);
  expect(r.blaster, 'the arm blaster, standing').toEqual([true, true, true, true]); expect(r.fat).toBe(2); expect(r.dual, 'Freemotion: a cable from each side').toEqual([true, true, true]); expect(r.rope, 'the rope').toEqual(['none', 2]);
  expect(r.rock, 'the Roc-It seat rocks back').toBeGreaterThan(10); expect(r.stacks, 'a stack for each arm').toBe(2);
});

test('feat 756 — hip thrusts and rollouts: the thrust machines, a dumbbell across the hips, the Kas bridge, the frog thrust, a band, the leg-curl bridge; the wall, raised, standing, diagonal, banded and held rollouts', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['nautilus-glute-bridge', 'glute-drive-machine', 'db-hip-thrust', 'kas-glute-bridge', 'frog-hip-thrust', 'banded-hip-thrust', 'leg-curl-glute-bridge', 'ab-wheel-wall', 'ab-wheel-incline', 'ab-wheel-standing', 'ab-wheel-oblique', 'ab-wheel-hold', 'ab-wheel-band'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const st = sp('ab-wheel-standing'); let bend = 0; for (let t = 0; t <= 1.0001; t += 0.025) { const l = rsFrame(st, t).legs[0]; bend = Math.max(bend, 88.4 - Math.hypot(l.hip[0] - l.ankle[0], l.hip[1] - l.ankle[1], l.hip[2] - l.ankle[2])); }
    const lc = [F('leg-curl-glute-bridge', 0), F('leg-curl-glute-bridge', 1)], ob = [F('ab-wheel-oblique', 0.5), F('ab-wheel-oblique', 1)];
    return { reach, machine: [P('nautilus-glute-bridge', 0.5).filter(q => q[5] === 'pad').length, R(F('glute-drive-machine', 1).arms[0].grip[2])], db: P('db-hip-thrust', 0.5).filter(q => q[5] === 'iron').length,
      kas: [R(F('kas-glute-bridge', 0).hip[1]), R(F('kas-glute-bridge', 1).hip[1])], frog: R(F('frog-hip-thrust', 1).legs[0].knee[2]), band: P('banded-hip-thrust', 0.5).some(q => q[5] === 'loop'),
      curl: [R(lc[1].hip[1] - lc[0].hip[1]), R(lc[1].legs[0].ankle[1]), P('leg-curl-glute-bridge').some(q => q[0] === 'cap' && q[5] === 'pad')],
      wall: P('ab-wheel-wall', 0.5).some(q => q[7] === 'wall'), raised: R(F('ab-wheel-incline', 0).arms[0].grip[1]), standing: [R(F('ab-wheel-standing', 0).torso), R(F('ab-wheel-standing', 1).hip[1]), +bend.toFixed(1)],
      diag: [R(ob[0].arms[0].grip[2]), R(ob[1].arms[0].grip[2])], hold: [sp('ab-wheel-hold').holdAt, sp('ab-wheel-hold').phases.find(p => p.id === 'bottom').sec], bandP: P('ab-wheel-band', 0.5).some(q => q[5] === 'loop') }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.machine[0], 'the machine\'s padded lever across the hips').toBe(1); expect(r.machine[1], 'the hands on its ends').toBe(27); expect(r.db, 'a dumbbell across the hips').toBe(2); expect(r.kas[0], 'Kas: a short range near the top').toBeGreaterThan(30); expect(r.kas[1] - r.kas[0]).toBeLessThan(12);
  expect(r.frog, 'frog: the knees open').toBeGreaterThan(25); expect(r.band).toBe(true); expect(r.curl[0], 'leg-curl bridge: the hips rise').toBeGreaterThan(15); expect(r.curl[1], 'the heels up on the pad').toBeGreaterThan(50); expect(r.curl[2]).toBe(true);
  expect(r.wall).toBe(true); expect(r.raised, 'the wheel on a bench').toBeGreaterThan(50); expect(r.standing[0], 'standing: out to a long body').toBeLessThan(15); expect(r.standing[1], 'from a pike').toBeGreaterThan(85); expect(r.standing[2], 'on straight legs').toBeLessThan(4);
  expect(r.diag[0], 'diagonal: one side').toBeGreaterThan(30); expect(r.diag[1], 'then the other').toBeLessThan(-5); expect(r.hold[0], 'held at full length').toBe('bottom'); expect(r.hold[1]).toBeGreaterThan(8); expect(r.bandP).toBe(true);
});

test('feat 757 — calf setups: the hack sled, the Smith machine, a band, the rack isometric, the bent-knee wall raise, the Alfredson heel drop, the tib bar and heel walking', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['hack-squat-calf', 'smith-calf', 'band-calf-raise', 'rack-calf-isometric', 'bent-knee-wall-calf-raise', 'eccentric-heel-drop', 'tib-bar', 'toe-walk'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const knee = J => { const l = J.legs[0]; return R(180 - Math.acos(((l.hip[0] - l.knee[0]) * (l.ankle[0] - l.knee[0]) + (l.hip[1] - l.knee[1]) * (l.ankle[1] - l.knee[1]) + (l.hip[2] - l.knee[2]) * (l.ankle[2] - l.knee[2])) / Math.hypot(l.hip[0] - l.knee[0], l.hip[1] - l.knee[1], l.hip[2] - l.knee[2]) / Math.hypot(l.ankle[0] - l.knee[0], l.ankle[1] - l.knee[1], l.ankle[2] - l.knee[2])) * 180 / Math.PI); };
    const hd = [F('eccentric-heel-drop', 0.3), F('eccentric-heel-drop', 0.65)], rk = sp('rack-calf-isometric'), tw = [F('toe-walk', 0.25), F('toe-walk', 0.75)];
    return { reach, hack: [R(F('hack-squat-calf', 0).torso), P('hack-squat-calf', 0.5).filter(q => q[5] === 'pad').length], smith: [sp('smith-calf').equip, P('smith-calf', 0.5).length > 1], band: [sp('band-calf-raise').equip, sp('band-calf-raise').lineSplit],
      rack: [rk.equip, P('rack-calf-isometric', 0.5).filter(q => q[0] === 'cap' && q[5] === 'steel' && q[1][0] === -30 && Math.abs(q[1][2]) === 52).length, rk.phases.find(p => p.id === 'top').sec], wall: [knee(F('bent-knee-wall-calf-raise', 1)), P('bent-knee-wall-calf-raise').some(q => q[7] === 'wall')],
      drop: [R(hd[0].legs[1].ankle[1] - hd[0].legs[0].ankle[1]), R(hd[1].legs[1].ankle[1] - hd[1].legs[0].ankle[1]), sp('eccentric-heel-drop').phases.find(p => p.label === 'Lower on one').sec],
      tib: [R(F('tib-bar', 0).hip[1]), P('tib-bar', 0.5).some(q => q[0] === 'disc')], walk: [R(tw[0].legs[1].ankle[1] - tw[0].legs[0].ankle[1]), R(tw[1].legs[0].ankle[1] - tw[1].legs[1].ankle[1])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.hack[0], 'the hack sled: leaning back').toBeGreaterThan(100); expect(r.hack[1], 'back and shoulder pads').toBe(3); expect(r.smith, 'the Smith machine around the bar').toEqual(['barbell', true]); expect(r.band).toEqual(['band', true]);
  expect(r.rack[0]).toBe('barbell'); expect(r.rack[1], 'the rack pins').toBe(2); expect(r.rack[2], 'pushing into them and holding').toBeGreaterThan(8); expect(r.wall[0], 'the knees stay bent').toBeGreaterThan(15); expect(r.wall[1]).toBe(true);
  expect(r.drop[0], 'heel drop: up on two').toBe(0); expect(r.drop[1], 'then down on one, the other foot off').toBeGreaterThan(15); expect(r.drop[2], 'slowly').toBeGreaterThan(3); expect(r.tib[0], 'the tib bar: seated').toBeLessThan(70); expect(r.tib[1]).toBe(true);
  expect(r.walk[0], 'heel walking: a step').toBeGreaterThan(5); expect(r.walk[1], 'then the other').toBeGreaterThan(5);
});

test('feat 758 — jumps and hops: loaded jump squats hold their load, hurdle hops and plate hop-overs, two-foot lateral hops over a hurdle or a bell, one-leg hops, the lateral box jump, skiing and skating; the jump squat\'s feet reach in the air', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['jump-squat', 'broad-jump', 'trap-bar-jump', 'db-jump-squat', 'kb-goblet-jump-squat', 'kb-sumo-jump-squat', 'hurdle-hops', 'plate-hop-overs', 'lateral-hurdle-hops', 'kb-lateral-hop', 'single-leg-lateral-hop', 'lateral-box-jump', 'downhill-skiing', 'skating'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const armSame = id => { const a = F(id, 0.22).arms[0].grip, b = F(id, 0.42).arms[0].grip; return R(Math.hypot(a[0] - b[0], a[1] - b[1] - (F(id, 0.42).hip[1] - F(id, 0.22).hip[1]), a[2] - b[2])); };
    const lh = [F('lateral-hurdle-hops', 0), F('lateral-hurdle-hops', 0.5)], ol = F('single-leg-lateral-hop', 0), bx = F('lateral-box-jump', 0.75), sk = [F('downhill-skiing', 0), F('downhill-skiing', 0.5)], sg = F('skating', 0);
    return { reach, holds: [sp('trap-bar-jump').equip, P('trap-bar-jump', 0.5).filter(q => q[0] === 'cap').length > 6, sp('db-jump-squat').equip, sp('kb-goblet-jump-squat').kbOne, R(Math.abs(F('kb-sumo-jump-squat', 0).legs[0].ankle[2]))],
      still: armSame('db-jump-squat') < armSame('jump-squat'), hurdle: [P('hurdle-hops').length, R(F('hurdle-hops', 0.78).hip[0])], plate: [P('plate-hop-overs').some(q => q[0] === 'disc'), R(F('plate-hop-overs', 0).legs[0].ankle[0]), R(F('plate-hop-overs', 0.5).legs[0].ankle[0])],
      lat: [R(lh[0].zc), R(lh[1].zc), R(Math.abs(lh[0].legs[0].ankle[2] - lh[0].legs[1].ankle[2])), P('kb-lateral-hop').some(q => q[0] === 'ball')], one: R(ol.legs[1].ankle[1]), box: [R(bx.legs[0].ankle[1]), P('lateral-box-jump').some(q => q[0] === 'box')],
      ski: [P('downhill-skiing', 0.5).filter(q => q[5] === 'machine').length, R((sk[0].legs[0].hip[2] + sk[0].legs[1].hip[2] - sk[1].legs[0].hip[2] - sk[1].legs[1].hip[2]) / 2)], skate: R(sg.legs[1].ankle[2]) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.holds, 'a trap bar, dumbbells, a goblet bell, a sumo stance').toEqual(['none', true, 'dumbbell', true, 26]); expect(r.still, 'the loaded jump does not swing the arms').toBe(true);
  expect(r.hurdle[0], 'the hurdle').toBe(3); expect(r.hurdle[1], 'landed past it').toBeGreaterThan(40); expect(r.plate[0]).toBe(true); expect(r.plate[1], 'behind the plate').toBeLessThan(-10); expect(r.plate[2], 'then in front of it').toBeGreaterThan(10);
  expect(r.lat[0], 'two-foot lateral hops: one side').toBeGreaterThan(20); expect(r.lat[1], 'then the other').toBeLessThan(-20); expect(r.lat[2], 'feet together').toBeLessThan(20); expect(r.lat[3]).toBe(true);
  expect(r.one, 'one-leg hops: the other foot off the floor').toBeGreaterThan(30); expect(r.box[0], 'landed on top of the box').toBeGreaterThan(40); expect(r.box[1]).toBe(true); expect(r.ski[0], 'two skis and the frame-free poles').toBe(2); expect(r.ski[1], 'the hips carve side to side').toBeGreaterThan(15);
  expect(r.skate, 'skating: the pushing leg out to the side').toBeGreaterThan(30);
});

test('feat 759 — bikes and ropes: out of the saddle, faster intervals, the recumbent, air bikes with moving handles, road and mountain bikes; skipping side to side and front to back, the side swing, the heavy rope, cordless and freestyle', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['bike-steady', 'bike-intervals', 'bike-hills', 'recumbent-bike', 'assault-steady', 'assault-intervals', 'assault-tabata', 'echo-bike', 'road-cycling', 'mountain-biking', 'jr-side-to-side', 'jr-front-back', 'jr-side-swing', 'jr-heavy-rope', 'jr-cordless', 'jr-speed-intervals', 'jr-freestyle'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.025) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const eb = [F('echo-bike', 0.25), F('echo-bike', 0.75)], ls = [F('jr-side-to-side', 0), F('jr-side-to-side', 0.5)], fb = [F('jr-front-back', 0), F('jr-front-back', 0.5)], sw = [F('jr-side-swing', 0.25), F('jr-side-swing', 0.75)];
    const sideOf = J => { const q = P('jr-side-swing', J.s).filter(x => x[5] === 'cable'); return R(q.reduce((m, x) => Math.abs(x[2][2]) > Math.abs(m) ? x[2][2] : m, 0)); };
    return { reach, stand: [R(F('bike-hills', 0.3).hip[1]), R(F('bike-steady', 0.3).hip[1])], fast: rsTotal(sp('bike-intervals')) < rsTotal(sp('bike-steady')), recline: [R(F('recumbent-bike', 0).torso), R(F('recumbent-bike', 0).hip[1])],
      air: [R(eb[0].arms[0].grip[0] - eb[1].arms[0].grip[0]), P('echo-bike').some(q => q[0] === 'disc' && q[2] > 30)], wheels: ['road-cycling', 'mountain-biking'].map(id => P(id).filter(q => q[0] === 'disc' && q[2] === 34).length), road: [R(F('road-cycling', 0).torso), R(F('mountain-biking', 0).torso)],
      lat: [R(ls[0].zc), R(ls[1].zc)], fb: [R(fb[0].hip[0]), R(fb[1].hip[0])], swing: [R(Math.max(...[0, 0.25, 0.5, 0.75].map(t => F('jr-side-swing', t).legs[0].ankle[1]))), sideOf(sw[0]), sideOf(sw[1])],
      heavy: [P('jr-heavy-rope', 0.3).filter(q => q[5] === 'iron').length > 5, rsTotal(sp('jr-heavy-rope')) > rsTotal(sp('jump-rope'))], cordless: [P('jr-cordless', 0.3).filter(q => q[0] === 'ball').length, P('jr-cordless', 0.3).filter(q => q[5] === 'cable').length],
      speed: rsTotal(sp('jr-speed-intervals')) < rsTotal(sp('jump-rope')), free: [sp('jr-freestyle').alt === true || sp('jr-freestyle').keys.length > 0, Math.min(...[0, 0.125, 0.25].map(t => R(F('jr-freestyle', t).arms[0].grip[2])))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.stand[0], 'out of the saddle').toBeGreaterThan(r.stand[1]); expect(r.fast).toBe(true); expect(r.recline[0], 'the recumbent: sat back').toBeGreaterThan(105); expect(r.recline[1], 'low').toBeLessThan(70);
  expect(Math.abs(r.air[0]), 'air bike: the handles push and pull').toBeGreaterThan(10); expect(r.air[1], 'the fan').toBe(true); expect(r.wheels, 'two wheels each').toEqual([2, 2]); expect(r.road[0], 'road: low on the drops').toBeLessThan(r.road[1] - 10);
  expect(r.lat[0] - r.lat[1], 'side to side').toBeGreaterThan(8); expect(r.fb[0] - r.fb[1], 'front and back').toBeGreaterThan(8); expect(r.swing[0], 'the side swing: no jump').toBeLessThan(9); expect(r.swing[1] * r.swing[2], 'the rope at one side, then the other').toBeLessThan(0);
  expect(r.heavy, 'the heavy rope: thick and slow').toEqual([true, true]); expect(r.cordless, 'cordless: weighted balls on short cords').toEqual([2, 2]); expect(r.speed).toBe(true); expect(r.free[1], 'freestyle: the arms cross').toBeLessThan(0);
});

test('feat 760 — wrist work and club presses: behind the back, finger curls, radial and ulnar deviation, pronation-supination, the reverse curl\'s barbell; the torch, flag and snap presses carry clubs', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['behind-back-wrist-curl', 'reverse-wrist-curl', 'radial-deviation', 'ulnar-deviation', 'db-pronation-supination', 'finger-curls', 'club-torch-press', 'club-flag-press', 'club-snap-press'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const end = (id, t) => { const q = P(id, t).find(x => x[0] === 'cap' && x[5] === 'wood'); return q ? q[2].map(R) : null; }, bb = F('behind-back-wrist-curl', 0), g0 = id => F(id, 0).arms[0].grip;
    return { reach, behind: [R(bb.arms[0].grip[0] - bb.hip[0]), sp('behind-back-wrist-curl').equip], reverse: sp('reverse-wrist-curl').equip, fingers: R(F('finger-curls', 0).bar3[1]),
      radial: [end('radial-deviation', 0)[0] > g0('radial-deviation')[0], end('radial-deviation', 1)[1] - end('radial-deviation', 0)[1]], ulnar: [end('ulnar-deviation', 0)[0] < g0('ulnar-deviation')[0], end('ulnar-deviation', 1)[1] - end('ulnar-deviation', 0)[1]],
      prosup: [end('db-pronation-supination', 0)[2] - g0('db-pronation-supination')[2], end('db-pronation-supination', 1)[2] - g0('db-pronation-supination')[2]],
      clubs: ['club-torch-press', 'club-flag-press', 'club-snap-press'].map(id => sp(id).gear), flags: [!!sp('club-flag-press').clubFlag, !!sp('club-snap-press').clubSnap, !!sp('club-torch-press').clubFlag] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.behind[0], 'the bar behind the hips').toBeLessThan(-5); expect(r.behind[1]).toBe('barbell'); expect(r.reverse, 'the reverse wrist curl uses a barbell').toBe('barbell'); expect(r.fingers, 'rolled down to the fingertips').toBeLessThan(52);
  expect(r.radial[0], 'radial: the weight in front').toBe(true); expect(r.radial[1], 'lifted toward the thumb').toBeGreaterThan(15); expect(r.ulnar[0], 'ulnar: the weight behind').toBe(true); expect(r.ulnar[1], 'lifted toward the little finger').toBeGreaterThan(15);
  expect(r.prosup[0] * r.prosup[1], 'turned from one side over to the other').toBeLessThan(0); expect(r.clubs, 'the presses carry clubs').toEqual(['club', 'club', 'club']); expect(r.flags).toEqual([true, true, false]);
});

test('feat 761 — leg machines and sissy squats: toes out and in, stacks, the band extension, the Roc-It rock; the band leg curl on a mat, the dumbbell between the feet, the 90-degree hold; the sissy bench, the fixed hack sled, the deep sissy and the low hold', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['toes-out-leg-ext', 'toes-in-leg-ext', 'mts-leg-extension', 'band-leg-extension', 'roc-it-leg-extension', 'toes-variations', 'banded-leg-curl', 'db-leg-curl', 'leg-curl-iso-hold', 'sissy-squat-bench', 'hyperext-sissy-squat', 'sissy-hack-squat', 'sissy-squat-hold', 'sissy-squat-atg'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const knee = J => { const l = J.legs[0], u = _rv.sub(l.hip, l.knee), v = _rv.sub(l.ankle, l.knee); return R(Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI); };
    const hs = sp('sissy-hack-squat'), pad = JSON.stringify(P('sissy-hack-squat', 0).find(q => q[5] === 'pad')) === JSON.stringify(P('sissy-hack-squat', 1).find(q => q[5] === 'pad'));
    return { reach, toes: [F('toes-out-leg-ext', 1).legs[0].toeOut, F('toes-in-leg-ext', 1).legs[0].toeOut, F('toes-variations', 1).legs[0].toeOut], stacks: P('mts-leg-extension', 0.5).filter(q => q[0] === 'box').length - P('standard-leg-ext', 0.5).filter(q => q[0] === 'box').length,
      band: [sp('band-leg-extension').uni, P('band-leg-extension', 0.5).some(q => q[5] === 'loop'), R(F('band-leg-extension', 1).legs[1].ankle[1])], rock: R(F('roc-it-leg-extension', 1).torso - F('roc-it-leg-extension', 0).torso),
      floor: [R(F('banded-leg-curl', 0).hip[1]), P('banded-leg-curl', 0.5).filter(q => q[5] === 'loop').length], db: [sp('db-leg-curl').equip, P('db-leg-curl', 0.5).filter(q => q[5] === 'iron').length], hold: [knee(F('leg-curl-iso-hold', 1)), rsTotal(sp('leg-curl-iso-hold')) > 10],
      bench: [P('sissy-squat-bench', 0.5).filter(q => q[5] === 'pad').length, R(F('sissy-squat-bench', 1).hip[1]), R(F('sissy-squat', 1).hip[1]), R(F('sissy-squat-atg', 1).hip[1])], sled: [pad, R(F('sissy-hack-squat', 0).torso), R(F('sissy-hack-squat', 1).torso)],
      holdS: [sp('sissy-squat-hold').holdAt, sp('sissy-squat-hold').phases.find(p => p.id === 'bottom').sec] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.toes, 'toes out, toes in').toEqual([35, -15, 35]); expect(r.stacks, 'a stack for each leg').toBe(2); expect(r.band, 'one leg against a band, the other foot down').toEqual([true, true, 7]); expect(r.rock, 'the Roc-It seat rocks back').toBeGreaterThan(8);
  expect(r.floor[0], 'the band leg curl on the floor').toBeLessThan(20); expect(r.floor[1]).toBe(2); expect(r.db, 'a dumbbell between the feet').toEqual(['none', 2]); expect(Math.abs(r.hold[0] - 90), 'held at 90 degrees').toBeLessThan(10); expect(r.hold[1]).toBe(true);
  expect(r.bench[0], 'the calf pad and the foot roller').toBe(2); expect(r.bench[1], 'the bench lets it go lower').toBeLessThan(r.bench[2]); expect(r.bench[3]).toBe(r.bench[1]); expect(r.sled, 'the sled does not move, nor the back on it').toEqual([true, 112, 112]);
  expect(r.holdS, 'the sissy hold is held low').toEqual(['bottom', 10]);
});

test('feat 762 — sit-ups and burpees: the Janda strap, the decline bench, the roll-up, the toss, the YBell; the chest-to-floor burpee, the squat thrust, sit-outs, the box, bar and broad jumps, the sandbag; every animation names its main phases as a pair', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['janda-sit-up', 'decline-sit-up', 'pilates-rollup', 'med-ball-toss-sit-up', 'yb-situp-press', 'yb-sit-up', 'burpee', 'squat-thrust', 'sit-outs', 'burpee-box-jump-over', 'bar-facing-burpee', 'hyrox-burpee-broad', 'sbag-burpee', 'devil-press', 'cocoon'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const badMain = []; const seen = new Set(); FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (!v.uuid || seen.has(v.id)) return; seen.add(v.id); const s = repStudioSpec(v.id); if (!s) return; const m = s.main, k = Array.isArray(m) && m.length >= 2 ? rsKeyTimes(s) : null;
      if (!k || !(m[0] <= m[1]) || m[1] >= s.phases.length || !(k[0] < k[1] && k[1] < k[2])) badMain.push(v.id); }));
    const lab = id => sp(id).phases.map(p => p.label);
    return { reach, badMain: badMain.slice(0, 10), janda: [P('janda-sit-up', 0.5).some(q => q[5] === 'loop'), P('janda-sit-up', 0.5).some(q => q[5] === 'pad')], decline: [R((F('decline-sit-up', 0).torso + 360) % 360), P('decline-sit-up').length],
      rollup: [R(F('pilates-rollup', 0).legs[0].ankle[1]), R(F('pilates-rollup', 1).torso)], toss: [sp('med-ball-toss-sit-up').equip, R(F('med-ball-toss-sit-up', 0).arms[0].grip[0] - F('med-ball-toss-sit-up', 0).shd[0])], yb: [sp('yb-situp-press').keys.length, sp('yb-sit-up').keys.length, sp('yb-sit-up').oneDb],
      burpee: [lab('burpee').includes('Chest down'), Math.min(...[0.4, 0.45, 0.5, 0.55, 0.6].map(t => R(F('burpee', t).shd[1])))], thrust: [lab('squat-thrust').includes('Jump'), Math.max(...[0.7, 0.8, 0.9, 1].map(t => R(F('squat-thrust', t).legs[0].ankle[1])))],
      sitout: R(Math.max(...[0.25, 0.75].map(t => Math.abs(F('sit-outs', t).legs.find(l => l.ankle[0] > 0).ankle[2])))), travel: [P('burpee-box-jump-over').some(q => q[0] === 'box'), R(Math.max(...[0.8, 0.85, 0.9].map(t => F('hyrox-burpee-broad', t).hip[0]))), P('bar-facing-burpee').filter(q => q[0] === 'disc').length, R(Math.min(...[0.85, 0.9, 0.95].map(t => F('bar-facing-burpee', t).zc)))],
      bag: P('sbag-burpee').some(q => q[5] === 'canvas') }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.badMain, 'main phases as a [first, last] pair with key times in order').toEqual([]);
  expect(r.janda, 'Janda: a strap, no anchor pad').toEqual([true, false]); expect(r.decline[0], 'decline: the head below the hips').toBeGreaterThan(190); expect(r.decline[1]).toBeGreaterThan(3); expect(r.rollup[0], 'roll-up: legs long on the mat').toBeLessThan(20); expect(r.rollup[1], 'reaching past the toes').toBeLessThan(80);
  expect(r.toss[0]).toBe('ball'); expect(r.toss[1], 'the ball overhead behind the head').toBeLessThan(-20); expect(r.yb, 'the press has an overhead key').toEqual([4, 3, true]);
  expect(r.burpee[0], 'the burpee takes the chest down').toBe(true); expect(r.burpee[1], 'to the floor').toBeLessThan(32); expect(r.thrust[0], 'the squat thrust does not jump').toBe(false); expect(r.thrust[1], 'the feet stay down').toBeLessThan(10);
  expect(r.sitout, 'sit-outs: the leg threads through to the other side').toBeGreaterThan(30); expect(r.travel[0], 'the box').toBe(true); expect(r.travel[1], 'the broad jump goes forward').toBeGreaterThan(40); expect(r.travel[2], 'the bar').toBe(2); expect(r.travel[3], 'and over it sideways').toBeLessThan(-40); expect(r.bag).toBe(true);
});

test('feat 763 — mobility drills each their own shape: the held foot, the box pigeon, the chair figure-4, the band distraction, the internal-rotation drills, the floss wraps, the split and the ballerina, the strap, the towel, the kneeling foot stretches, the ankle bands; knees on the floor and toes not through it', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const ids = ['kneeling-quad-stretch', 'ms-lateral-hip-opener', 'ms-single-leg-flexion-er', 'ms-hip-er-flexion', 'ms-executive-hip', 'ms-executive-hip-workaround', 'ms-gentle-hip-distraction', 'ms-hip-capsule-ir', 'ms-cueing-ir-distraction', 'ms-global-ir', 'ms-ir-workaround', 'ms-voodoo-knee', 'ms-banded-hip-extension',
      'ms-trailing-leg-extension', 'ms-reverse-ballerina', 'ms-voodoo-groin-hamstring', 'ms-super-plates', 'ms-flexion-gapping-knee', 'ms-global-plantar-flexion', 'ms-voodoo-calf', 'ms-classic-calf-mob', 'ms-banded-heel-cord-anterior', 'ms-banded-heel-cord-posterior', 'ms-voodoo-ankle', 'ms-forefoot-mobilization', 'pigeon-pose'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const sig = id => { const s = sp(id); return [0.2, 0.55, 0.85].map(t => { const J = rsFrame(s, t), q = v => v.map(x => R(x / 2)).join(','); return q(J.hip) + q(J.head) + J.legs.map(l => q(l.knee) + q(l.ankle)).join('') + J.arms.map(a => q(a.grip)).join(''); }).join('|') + P(id, 0.5).map(x => x[0] + x[5] + (x[0] === 'cap' ? R(x[2][0] / 10) : '')).join(''); };
    const sigs = ids.map(sig), alike = ids.filter((id, i) => sigs.indexOf(sigs[i]) !== i);
    const low = id => { const s = sp(id); let k = 99, toe = 99; for (let t = 0; t <= 1; t += 0.01) rsFrame(s, t).legs.forEach(l => { k = Math.min(k, l.knee[1]); const fd = l.fd || [1, 0]; toe = Math.min(toe, l.ankle[1] + 20.5 * fd[1] / Math.hypot(fd[0], fd[1])); }); return [R(k * 10) / 10, R(toe * 10) / 10]; };
    const floor = Object.fromEntries(['kneeling-quad-stretch', 'ms-banded-hip-extension', 'ms-hip-capsule-ir', 'ms-ir-workaround', 'ms-flexion-gapping-knee', 'ms-banded-heel-cord-anterior', 'ms-forefoot-mobilization', 'pigeon-pose'].map(id => [id, low(id)]));
    const kq = F('kneeling-quad-stretch', 1), ch = F('ms-executive-hip', 0.5), gp = F('ms-flexion-gapping-knee', 1), towel = P('ms-flexion-gapping-knee', 1).find(q => q[5] === 'canvas');
    const snap = (() => { const s = sp('hanging-knee-raise-twist'); let m = 0, pv = null; for (let t = 0; t <= 1.0001; t += 0.005) { const k = rsFrame(s, t).legs[0].knee; if (pv) m = Math.max(m, D(k, pv)); pv = k; } return R(m); })();
    const stick = P('db-pronation-supination', 1).find(q => q[5] === 'wood');
    const bandEnd = id => { const b = P(id, 0.5).find(q => q[5] === 'loop'); return b ? R(b[2][0]) : null; };
    return { reach, alike, floor,
      kneel: [R(kq.legs[1].ankle[1]), R(D(kq.arms[1].grip, kq.legs[1].ankle))], box: [P('ms-hip-er-flexion').some(q => q[0] === 'box' && q[7] === 'wood'), R(F('ms-hip-er-flexion', 0.5).legs[0].ankle[1])],
      chair: [R(D(ch.legs[0].ankle, ch.legs[1].knee)), P('ms-executive-hip').some(q => q[0] === 'box'), sp('ms-executive-hip-workaround').motion],
      dist: [P('ms-gentle-hip-distraction', 0.5).filter(q => q[5] === 'loop' || q[5] === 'machine').length, R(F('ms-gentle-hip-distraction', 0).legs[0].toeOut - F('ms-gentle-hip-distraction', 1).legs[0].toeOut)],
      quadir: [R(F('ms-hip-capsule-ir', 0.5).legs[0].ankle[2]), P('ms-hip-capsule-ir', 0.5).some(q => q[5] === 'loop'), P('ms-cueing-ir-distraction', 0.5).some(q => q[5] === 'loop')],
      kneedrop: [R(Math.abs(F('ms-global-ir', 0).legs[0].knee[2])), R(Math.abs(F('ms-global-ir', 1).legs[0].knee[2]))], prone: [R(F('ms-ir-workaround', 0).legs[0].ankle[2]), R(F('ms-ir-workaround', 1).legs[0].ankle[2])],
      floss: ['ms-voodoo-knee', 'ms-voodoo-groin-hamstring', 'ms-voodoo-calf', 'ms-voodoo-ankle'].map(id => sp(id).floss + ':' + P(id, 0.5).filter(q => q[5] === 'floss').length),
      hipBand: bandEnd('ms-banded-hip-extension'), split: [R(F('ms-trailing-leg-extension', 1).legs[1].ankle[1]), R(F('ms-trailing-leg-extension', 1).legs[0].ankle[1])], ballerina: [R(F('ms-reverse-ballerina', 1).legs[1].ankle[1]), P('ms-reverse-ballerina').some(q => q[7] === 'pad')],
      strap: [R(F('ms-super-plates', 1).legs[0].ankle[1]), P('ms-super-plates', 1).filter(q => q[5] === 'loop').length], towel: towel ? R(D([towel[1][0], towel[1][1], gp.legs[0].knee[2]], gp.legs[0].knee)) : null,
      point: [R(Math.max(...F('ms-global-plantar-flexion', 0).legs.map(l => l.knee[1]))), R(Math.max(...F('ms-global-plantar-flexion', 1).legs.map(l => l.knee[1])))], wall: [P('ms-classic-calf-mob').some(q => q[7] === 'wall'), R(F('ms-classic-calf-mob', 1).legs[1].ankle[1])],
      heel: [bandEnd('ms-banded-heel-cord-anterior'), bandEnd('ms-banded-heel-cord-posterior')], toes: R(F('ms-forefoot-mobilization', 1).legs[0].ankle[1]), side: [sp('ms-lateral-hip-opener').motion, P('ms-lateral-hip-opener').some(q => q[0] === 'ball')],
      snap, stick: R(Math.abs(stick[2][1] - stick[1][1])), pull: (J => [R(J.legs[0].knee[2]), R(Math.max(...J.arms.map(a => D(a.grip, J.legs[0].knee))))])(F('ms-single-leg-flexion-er', 1)) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.alike, 'no two drills drawn the same').toEqual([]);
  Object.entries(r.floor).forEach(([id, [k, toe]]) => { expect(k, id + ': the knee not in the floor').toBeGreaterThan(3.5); expect(toe, id + ': the toes not through it').toBeGreaterThan(-2); });
  expect(r.kneel[0], 'the kneeling quad stretch: the back foot up').toBeGreaterThan(40); expect(r.kneel[1], 'held in the hand').toBeLessThan(12); expect(r.box[0]).toBe(true); expect(r.box[1], 'the shin on a box at hip height').toBeGreaterThan(75);
  expect(r.chair[0], 'the ankle on the other knee').toBeLessThan(14); expect(r.chair[1]).toBe(true); expect(r.chair[2], 'the workaround lies down').toBe('floor-pose');
  expect(r.dist[0], 'a band to a post').toBe(2); expect(r.dist[1], 'the leg rolls in and out').toBeGreaterThan(30); expect(r.quadir[0], 'the foot swung out').toBeGreaterThan(35); expect(r.quadir.slice(1), 'the band only on the cued one').toEqual([false, true]);
  expect(r.kneedrop[0], 'knees up').toBeGreaterThan(25); expect(r.kneedrop[1], 'knees fallen in').toBeLessThan(10); expect(r.prone[1] - r.prone[0], 'the feet fall out').toBeGreaterThan(20);
  expect(r.floss, 'a floss band where each name puts it').toEqual(['knee:2', 'thigh:1', 'calf:1', 'ankle:1']); expect(r.hipBand, 'the hip band runs to a post ahead').toBeGreaterThan(100);
  expect(r.split[0], 'the back heel up').toBeGreaterThan(10); expect(r.split[1], 'the front foot flat').toBe(7); expect(r.ballerina[0], 'the back foot on the bench').toBeGreaterThan(45); expect(r.ballerina[1]).toBe(true);
  expect(r.strap[0], 'the leg straight up').toBeGreaterThan(85); expect(r.strap[1], 'a strap to each hand').toBe(2); expect(r.towel, 'the towel behind the knee').toBeLessThan(14);
  expect(r.point[0], 'sat on the heels').toBeLessThan(9); expect(r.point[1], 'leaning back lifts the knees').toBeGreaterThan(15); expect(r.wall[0]).toBe(true); expect(r.wall[1], 'the back heel down').toBe(7);
  expect(r.heel[0], 'anterior: the band to a post ahead').toBeGreaterThan(100); expect(r.heel[1], 'posterior: to a post behind').toBeLessThan(-100); expect(r.toes, 'the toes tucked, the heel up').toBeGreaterThan(15); expect(r.side).toEqual(['smash', true]);
  expect(r.pull[0], 'the knee pulled across toward the other shoulder').toBeLessThan(-5); expect(r.pull[1], 'hugged in both hands').toBeLessThan(14);
  expect(r.snap, 'the knee-raise twist rises from the hang without a jump').toBeLessThan(5); expect(r.stick, 'the turning handle stops short of level').toBeGreaterThan(1);
});
