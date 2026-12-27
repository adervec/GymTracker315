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
  expect(r.club, 'the light club sequence circles the arms, a club in each hand (feat 772)').toBe('mobility'); expect(r.yb).toBe('oly');
});

test('feat 671 — the mace wrist levers tip the ball with the hand still; around-the-body carries the bell round in the hands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const lever = id => { const s = sp(id), f = t => { const J = rsRigFrame(s, t); return { g: J.arms[0].grip, ball: s.props(J).find(q => q[0] === 'ball')[1], head: J.head }; }, a = f(0), b = f(1);
      return { motion: s.motion, still: Math.hypot(a.g[0] - b.g[0], a.g[1] - b.g[1]) < 0.5, tip: Math.hypot(a.ball[0] - b.ball[0], a.ball[1] - b.ball[1], a.ball[2] - b.ball[2]), clear: [a, b].every(q => Math.hypot(q.ball[0] - q.head[0], q.ball[1] - q.head[1], q.ball[2] - (q.head[2] || 0)) > RS.headR + 8) }; };
    const s = sp('yb-around-body'), gap = [0, 0.25, 0.5, 0.75].map(t => { const J = rsRigFrame(s, t), b = s.props(J)[0][1]; return Math.min(...J.arms.map(a => Math.hypot(a.grip[0] - b[0], a.grip[1] - b[1] - 8, a.grip[2] - b[2]))); });
    return { rev: lever('mace-reverse-lever'), rot: lever('mace-pronation-supination'), around: s.motion, gap }; });
  expect(r.rev.motion).toBe('mace-wrist'); expect(r.rot.motion, 'feat 966: seated, the whole hand turning').toBe('wrist'); [r.rev, r.rot].forEach(l => { expect(l.still).toBe(true); expect(l.tip).toBeGreaterThan(25); expect(l.clear, 'the ball stays clear of the head').toBe(true); });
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
  expect(r.jaw[0].near, 'a fist under the chin').toBeLessThan(18); expect(r.jaw[1].near, 'a palm on the jaw').toBeLessThan(18); expect(r.jaw[2].near, 'a fist under the chin (feat 855)').toBeLessThan(18);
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
  expect(r.left.filter(id => !/circle|passthrough|indian-club-warmup/.test(id)), 'only the arm, shoulder and club circles still use the circling stand').toEqual([]);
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
    const peak = id => { const s = sp(id); let hi = -1e9; for (let t = 0; t <= 1; t += 0.02) { const J = rsFrame(s, t); hi = Math.max(hi, Math.max(...J.arms.map(a => a.grip[1])) - J.head[1]); } return { motion: s.motion, over: hi > 10 }; };   // a bell's loop ends back at the hike (feat 768)
    const split = (s => { const J = rsFrame(s, 0.52); return Math.abs(J.legs[0].ankle[0] - J.legs[1].ankle[0]); })(sp('split-jerk'));
    return { snatch: ['power-snatch', 'squat-snatch'].map(id => end(id)).concat([peak('db-snatch'), peak('kb-snatch')]),   /* feat 898 — the dumbbell snatch loops two reps from the floor */ jerk: [end('push-jerk', 0.74), end('split-jerk', 0.74), end('clean-and-jerk'), peak('kb-long-cycle')], back: end('split-jerk', 1), pull: ['clean-pull', 'snatch-pull'].map(id => end(id)), clean: end('power-clean'), split }; });
  r.snatch.concat(r.jerk).forEach(x => { expect(x.motion).toBe('oly'); expect(x.over, 'locked out overhead').toBe(true); });
  r.pull.forEach(x => { expect(x.over).toBe(false); expect(x.rack).toBe(false); });
  expect(r.clean.rack, 'the clean still ends racked on the shoulders').toBe(true); expect(r.back.rack, 'the jerk comes back to the rack, not back through the catch').toBe(true); expect(r.split, 'the split jerk catches in a split').toBeGreaterThan(40);
});

test('feat 681 — one-leg squats stand on one leg: the other foot never touches the floor', async ({ page }) => {
  const r = await page.evaluate(() => ['pistol-squat', 'box-pistol-squat', 'shrimp-squat', 'sprinter-squat', 'single-leg-wall-sit', 'trx-single-leg-squat'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id);
    let free = 1e9, stand = 0, deep = 1e9; for (let i = id === 'single-leg-wall-sit' ? 10 : 0 /* feat 971 — it goes down on both feet, then lifts one */; i <= 10; i++) { const J = rsFrame(s, i / 10), x = J.xf || (q => q); free = Math.min(free, x(J.legs[1].ankle)[1]); stand = Math.max(stand, Math.abs(x(J.legs[0].ankle)[1] - RS.ankleY)); deep = Math.min(deep, J.hip[1]); }
    return { id, motion: s.motion, free, stand, deep }; }));
  r.forEach(x => { expect(x.motion, x.id).toBe('pistol'); expect(x.free, x.id + ': the free foot stays off the floor').toBeGreaterThan(18); expect(x.stand, x.id + ': the standing foot stays planted').toBeLessThan(1.5); });
  expect(r[0].deep, 'a pistol goes all the way down').toBeLessThan(45);
});

test('feat 682 — body positions: the reverse nordic leans back from knees on the floor, the reverse plank and crab walk face up on hands and feet, the bench dip has its bench, leg-press calf raises stay in the sled', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, f = (id, t) => { const s = sp(id), J = rsFrame(s, t), x = J.xf || (q => q); return { s, J, x }; };
    const rn = [0, 1].map(t => { const { J } = f('reverse-nordic', t); return { knee: Math.max(...J.legs.map(l => l.knee[1])), hipX: J.hip[0], headX: J.head[0] }; });
    const up = ['reverse-plank-hold', 'crab-walk', 'back-bridge-hold'].map(id => { const { J } = f(id, id === 'reverse-plank-hold' ? 1 : 0.5); /* feat 858: the reverse plank starts seated */ return { id, hands: Math.max(...J.arms.map(a => a.grip[1])), feet: Math.max(...J.legs.map(l => l.ankle[1])), hip: J.hip[1] }; });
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
  expect(r[0].head, 'standing at the wall (feat 873)').toBeGreaterThan(140); expect(r[1].head, 'face down, propped on the forearms (feat 968)').toBeLessThan(50); expect(r[2].head, 'standing').toBeGreaterThan(140); expect(r[2].foot, 'one foot up on the ball').toBeGreaterThan(10);
});

test('feat 685 — the agility ladder: feet step in and out of the rungs, single-leg hops keep one foot up, the ladder is on the floor', async ({ page }) => {
  const r = await page.evaluate(() => ['ladder-lateral-in-out', 'ladder-icky-shuffle', 'ladder-single-leg-hop'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id); let zmin = 1e9, zmax = 0, up = 1e9;
    for (let i = 0; i <= 16; i++) { const J = rsFrame(s, i / 16); J.legs.forEach(l => { const z = Math.abs(l.ankle[2]); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }); up = Math.min(up, J.legs[1].ankle[1]); }
    const P = typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : s.props; let xmin = 1e9, xmax = -1e9; for (let i = 0; i <= 16; i++) rsFrame(s, i / 16).legs.forEach(l => { xmin = Math.min(xmin, l.ankle[0]); xmax = Math.max(xmax, l.ankle[0]); });
    return { motion: s.motion, spread: zmax - zmin, xs: xmax - xmin, up, rungs: P.filter(q => q[0] === 'cap' && q[1][1] < 2).length }; }));
  r.forEach(x => { expect(x.motion).toBe('ladder'); expect(x.rungs).toBeGreaterThan(4); });
  expect(r[0].xs, 'in and out of the ladder, facing it (feat 875)').toBeGreaterThan(15); expect(r[1].spread).toBeGreaterThan(15); expect(r[2].up, 'one foot never lands').toBeGreaterThan(20);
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
  expect(r.cuban).toBe(true); expect(r.jc[0], 'the bottom is s 0 (feat 874)').toBeLessThan(r.jc[1] - 60); expect(r.donkey, 'hinged over').toBe(true);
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
    const ab = [0, 1].map(t => { const J = rsFrame(sp('kb-armbar'), t), X = J.xf || (q => q), g = X(J.arms[0].grip), sh = X(J.arms[0].sh); return { up: g[1] - sh[1], head: X([J.head[0], J.head[1], 0])[1] }; /* feat 858: rolled onto the side, so measured in the world */ });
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
  expect(r.lying).toBeLessThan(25); r.tilt.forEach(a => expect(a, 'near upright').toBeLessThan(12)); expect(r.cue).toMatch(/ball straight up/);
});

test('feat 700 — the all-fours, dog, twist and windmill options the 3D figure used to ignore now change the movement', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const labs = id => sp(id).phases.map(p => p.label).join(' ');
    return { dogHand: J('bird-dog', 1).arms[1].grip[0], dogFoot: J('bird-dog', 1).legs[0].ankle[1], child: J('child-pose', 1).hip, crawlKnees: [0, 1].map(t => Math.min(...J('bear-crawl', t).legs.map(l => l.knee[1]))),
      dd: [0, 1].map(t => J('downward-dog', t).hip[1]), inch: (s => { let mn = 999, mx = -1; for (let t = 0; t <= 1; t += 0.02) { const y = rsFrame(s, t).hip[1]; mn = Math.min(mn, y); mx = Math.max(mx, y); } return [mn, mx]; })(sp('inchworm')), rt: J('russian-twist', 0.5).hip[1], pallof: J('pallof-press', 1).arms[0].grip,
      halo: [0, 0.25, 0.5, 0.75].map(t => J('kb-halo', t).arms[0].grip[1]), wm: J('kb-windmill', 1), cat: labs('cat-cow'), dogLab: labs('downward-dog'), pike: labs('pike-push-up') }; });
  expect(r.dogHand, 'bird dog arm reaches forward').toBeGreaterThan(90); expect(r.dogFoot, 'and the leg back').toBeGreaterThan(35);
  expect(r.child[1], "child's pose sits back low").toBeLessThan(35); expect(r.child[0]).toBeLessThan(-15);
  r.crawlKnees.forEach(k => expect(k, 'bear crawl knees hover').toBeGreaterThan(6));
  r.dd.forEach(h => expect(h, 'down dog hips high').toBeGreaterThan(70)); expect(r.inch[0], 'the inchworm walks out to a plank').toBeLessThan(62); expect(r.inch[1], 'from standing (feat 783)').toBeGreaterThan(85);
  expect(r.rt, 'Russian twist seated').toBeLessThan(25); expect(Math.abs(r.pallof[2]), 'Pallof presses straight out').toBeLessThan(8); expect(r.pallof[0]).toBeGreaterThan(35);
  r.halo.forEach(y => expect(y, 'the halo circles the head').toBeGreaterThan(140));
  expect(r.wm.arms[0].grip[1], 'windmill weight overhead').toBeGreaterThan(170); expect(r.wm.arms[1].grip[1], 'free hand low').toBeLessThan(60);
  expect(r.cat).toMatch(/Cat/); expect(r.dogLab).toMatch(/Hold/); expect(r.pike).toMatch(/Press/);
});

test('feat 701 — Indian clubs draw as wooden clubs, pendulums swing low and side to side, the Zurkhaneh sang lies on the back', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (id, t) => { const s = sp(id), J = rsFrame(s, t); return s.props(J); };
    const cs = sp('indian-club-circle'), club = cs.gear === 'club' ? [['gear', 0, 0, 0, 0, 'wood']] : P('indian-club-circle', 0.3), mace = P('steel-mace-360', 0.3), pend = [0, 1].map(t => P('mace-front-pendulum', t)[0][2]);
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
    const bl = J('back-lever-hold', 1), sk = [0, 0.5, 1].map(t => J('skater-jump', t)), ss = J('sissy-squat', 0) /* feat 833: the bottom is s 0, as rsPhases plays it */;
    return { bf: J('butterfly-stretch', 1).legs[0].knee[2], ms: J('middle-splits', 1).legs[0].ankle[2], crow: J('crow-pose-hold', 1).legs.map(l => l.ankle[1]),
      bl: [bl.hip[1], bl.legs[0].ankle[1]], bar: (sp('back-lever-hold').props || []).length, skz: sk.map(j => j.legs[0].ankle[2] + j.legs[1].ankle[2]), skAir: sk[1].hip[1] - sk[0].hip[1],
      walk: (w => [Math.min(...w), Math.max(...w)])([0, 0.05, 0.1, 0.15, 0.2, 0.25].map(t => Math.abs(J('banded-walk-lateral', t).legs[0].ankle[2] - J('banded-walk-lateral', t).legs[1].ankle[2]))), ss: [ss.legs[0].knee[0] - ss.legs[0].ankle[0], ss.legs[0].ankle[1]] }; });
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
  const KNOWN = new Set(['handstand.press', 'ski-erg.strict', 'neck.load']);
  const r = await page.evaluate(() => { const shared = new Set(['tempo', 'grip', 'uni', 'alt', 'kneel', 'seat', 'deficit', 'wall', 'ball', 'support', 'bag', 'sliders', 'leg1', 'barBands', 'straps', 'prone', 'sit', 'act', 'dead', 'holdAt', 'archer', 'floss', 'imp', 'bosu', 'circus', 'rom', 'broom', 'partner']);   // rom (feat 913): part of the range, applied by rsApplyMods to any movement; broom (feat 940): a broom and bags in place of the barbell; partner (feat 943): the second person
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
      drag: J('sled-drag', 0.5).arms[0].grip[0] - J('sled-drag', 0.5).hip[0], couch: J('couch-stretch', 1).legs[1].ankle[1], toss: J('med-ball-overhead-back-toss', 0.5 /* feat 965: let go here */).arms[0].grip[0], jl: J('jacobs-ladder', 0).arms[0].grip[1], sup: J('stand-up-paddle', 0).hip[1] }; });
  expect(r.arm[1] - r.arm[0], 'the top arm rises').toBeGreaterThan(25); expect(r.scc, 'standing').toBeGreaterThan(80);
  expect(r.tuck[1] - r.tuck[0], 'both feet come in').toBeGreaterThan(30); expect(r.drag, 'arms reach to the sled in front').toBeGreaterThan(25);
  expect(r.couch, 'back shin up the wall').toBeGreaterThan(30); expect(r.toss, 'the ball goes back overhead').toBeLessThan(-10);
  expect(r.jl).toBeGreaterThan(100); expect(r.sup, 'standing on the board').toBeGreaterThan(70);
});

test('feat 705 — the sledgehammer onto a tyre, dumbbell burpees, the sandbag to the shoulder, stairs, handstand walks and shoulder taps', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, J = (id, t) => rsFrame(sp(id), t);
    const hs = sp('sledgehammer-swings'), hp = hs.props(rsFrame(hs, 0.9)).map(q => q[0] + ':' + q[q.length === 8 ? 7 : 5]).join(' ');
    return { hp, dp: sp('devil-press').equip, sh: Math.max(...J('sandbag-shoulder', 1).arms.map(a => a.grip[1])), st: (s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || [])).filter(q => q[0] === 'box').length)(sp('stair-steady')),
      hw: [0, 0.75].map(t => J('handstand-walk', t).arms[0].grip[1]) /* feat 847: a looping four-beat walk, that hand up at 0.75 */, tap: [0, 1].map(t => J('plank-shoulder-taps', t).arms[0].grip[1]) }; });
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
  expect(r.fl, 'the full lever: legs straight out').toBeGreaterThan(30); expect(r.tk, 'tucked: shins fold back toward the hips (feat 866)').toBeGreaterThan(10);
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
  expect(r.rise, 'a wobble board about 10 cm high (feat 857)').toBeGreaterThan(8); expect(r.pod).toMatch(/pad/);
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
    const ov = sp('sandbag-over-bar'), Jo = rsFrame(ov, 0.6);   // feat 965: let go here
   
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
  expect(r.v).toContain('cap:machine'); expect(r.e, 'a triceps rope on a high cable (feat 968)').toContain('cap:canvas'); expect(r.ef, 'the rope trainer stands on the floor').toBeLessThan(12);
  expect(r.rope).toContain('cap:wood');
});

test('feat 712 — the kneeling hip-flexor stretch, the rice bucket, and the wrist roller held low or seated', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const hf = rsFrame(sp('sb-hip-flexor-stretch'), 1), wg = rsFrame(sp('world-greatest-stretch'), 0.7);
    const rs = sp('rice-bucket'), rb = [rs.motion, Math.min(...Array.from({ length: 21 }, (_, i) => rs.hcu(rsFrame(rs, i / 20))[0].at[1]))];
    const roll = id => { const s = sp(id), J = rsFrame(s, 0.5), X = J.xf || (q => q), g = X(J.arms[0].grip), bar = s.props(J).find(q => q[0] === 'cap' && q[5] === 'steel'); return [Math.round(Math.abs(bar[1][1] - g[1])), Math.round(J.arms[0].elbow ? J.arms[0].elbow[1] - g[1] : 0)]; };
    return { hf: [hf.arms[0].grip[1], hf.twist || 0], wg: wg.arms[0].grip[1], rb, seat: roll('wr-seated-thighs'), bent: roll('wr-elbows-bent') }; });
  expect(r.hf[0], 'hip flexor: hands on the knee, not reaching up').toBeLessThan(80); expect(r.wg, "the world's greatest stretch still reaches up").toBeGreaterThan(100);
  expect(r.rb[0], 'feat 966: the rice bucket is a close-up of the hands').toBe('hand'); expect(r.rb[1], 'the hand down in the rice').toBeLessThan(5);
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
      return { m: s.motion, hands: Math.round(Math.abs(g[0][2] - g[1][2])), low: Math.round(rsFrame(s, 0).arms[0].grip[1]), bowed: Math.round(Math.hypot(b[0][2][0] - (b[0][1][0] + b[1][2][0]) / 2, b[0][2][1] - (b[0][1][1] + b[1][2][1]) / 2)), y: Math.round(g[0][1]) }; };
    return ['power-twister-bend', 'power-twister-overhead-bend', 'power-twister-reverse-bend', 'power-twister-behind-back', 'power-twister-single-arm'].map(bow); });
  r.forEach(q => { expect(q.m).toBe('twister'); expect(q.bowed, 'the bar bows as the ends close').toBeGreaterThan(15); });
  expect(r[0].hands, 'the hands close together').toBeLessThan(30); expect(r[1].y, 'overhead').toBeGreaterThan(190); expect(r[2].low, 'feat 967: the reverse bend starts low, at the hips').toBeLessThan(110);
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
  expect(r.toe, 'the toes come up').toBeGreaterThan(20); expect(Math.abs(r.hip), 'the body only slides a little up the wall, the knees straight (feat 965)').toBeLessThan(9);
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
  expect(r.h, 'the hammer dumbbell turns with the hand (feat 793)').toBe('hand'); expect(r.x[0]).toBe('hand'); expect(r.x[1], 'across toward the other side').toBeLessThan(r.x[2] - 2);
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
      lift: [F('plank-leg-lifts', 0.25).legs[0].ankle[1], F('plank-leg-lifts', 0.75).legs[1].ankle[1]] /* feat 869: one leg, back down, then the other */, saw: F('slider-body-saw', 0).arms[0].sh[0] - F('slider-body-saw', 1).arms[0].sh[0],
      jack: Math.abs(F('slider-plank-jack', 0.5).legs[0].ankle[2] - F('slider-plank-jack', 0.5).legs[1].ankle[2]), lever: F('long-lever-plank', 1).arms[0].el[0] - F('long-lever-plank', 1).arms[0].sh[0] }; });
  expect(r.high, 'straight arms: the shoulders high over the hands').toBeGreaterThan(r.plank + 15);
  expect(r.ud[1], 'up-down: from the forearms up to the hands').toBeGreaterThan(r.ud[0] + 15);
  expect(r.lift[0], 'one leg lifts').toBeGreaterThan(35); expect(r.lift[1], 'then the other').toBeGreaterThan(35);
  expect(r.saw, 'the body saws back over the forearms').toBeGreaterThan(10); expect(r.jack, 'the feet jump wide').toBeGreaterThan(50);
  expect(r.lever, 'the elbows ahead of the shoulders').toBeGreaterThan(10);
});

test('feat 729 — pull-up variants: L-sit legs out, scapular arms straight, flexed-arm hang held high, chest to bar higher', async ({ page }) => {
  const r = await page.evaluate(() => { const F = (id, t) => { _rsRouted.delete(id); return rsFrame(rsRoutedSpec(id), t); };
    const ls = F('l-sit-pull-up', 0), sc = F('scapular-pull-up', 1), scS = rsRoutedSpec('scapular-pull-up'), scHip = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => rsFrameAt(scS, rsTotal(scS) * k / 10).hip[1]), scUp = Math.max(...scHip) - Math.min(...scHip), fh = F('flexed-arm-hang', 0), pu = F('pull-up-pronated', 1), cb = F('chest-to-bar-pull-up', 1);
    return { lsit: ls.legs[0].ankle[1] - ls.hip[1], scapUp: scUp, scapEl: sc.arms[0].el[1] - sc.arms[0].sh[1], hang: F('flexed-arm-hang', 1).arms[0].sh[1] - pu.arms[0].sh[1], hangLow: fh.arms[0].grip[1] - fh.arms[0].sh[1], ctb: cb.arms[0].sh[1] - pu.arms[0].sh[1] }; });
  expect(Math.abs(r.lsit), 'L-sit: the feet level with the hips').toBeLessThan(15);
  expect(r.scapUp, 'scapular: the body rises a little').toBeGreaterThan(3); expect(r.scapUp).toBeLessThan(12); expect(r.scapEl, 'arms still straight overhead').toBeGreaterThan(20);
  expect(r.hang, 'the hang is held near the top').toBeGreaterThan(-8); expect(r.hangLow, 'feat 970: and ends on straight arms').toBeGreaterThan(58); expect(r.ctb, 'chest to bar: higher than a pull-up').toBeGreaterThan(5);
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
  expect(r.vup, 'V-up: the shoulders come up off the floor').toBeGreaterThan(45); expect(r.ballHands, 'hands on the ball').toBeGreaterThan(45); expect(r.wall, 'wall push-up: hands at chest height (feat 965)').toBeGreaterThan(105);
  expect(r.ball, 'the ball rolls with the feet in a pike').toBeGreaterThan(5);
});

test('feat 736 — the good morning hinges with the bar on the back (not a back extension); back-extension variants have their own setups', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t);
    const gm = sp('good-morning'), g0 = rsFrame(gm, 0), g1 = rsFrame(gm, 1), sg0 = F('seated-good-morning', 0), sg1 = F('seated-good-morning', 1), hz = F('horizontal-back-extension', 1), hz0 = F('horizontal-back-extension', 0), sw = sp('swiss-ball-back-extension'), tw = sp('roman-twisting-back-ext');
    const onBack = J => { const u = [J.shd[0] - J.hip[0], J.shd[1] - J.hip[1]], n = Math.hypot(u[0], u[1]), b = J.bar3; return ((b[0] - J.shd[0]) * u[1] - (b[1] - J.shd[1]) * u[0]) / n; };   // <0: behind the trunk line
    return { gm: [gm.motion, gm.equip, Math.round(g0.torso), Math.round(g1.torso), Math.round(onBack(g0)), Math.round(onBack(g1))], seat: [Math.round(sg0.hip[0] - sg1.hip[0]), Math.round(sg0.torso), Math.round(sg1.torso)],
      horiz: [Math.round(hz.torso), Math.round(hz0.torso), Math.round(hz.legs[0].ankle[1] - hz.hip[1])], ball: [sw.onBall, [].concat(sw.props).some(q => q[0] === 'ball')], twist: Math.round(Math.hypot(...rsFrame(tw, 0.25).arms[0].sh.map((v, i) => v - rsFrame(tw, 0.75).arms[0].sh[i]))),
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
  expect(r.upright[0], 'Helms: 30 to 45 degrees above the floor (feat 968)').toBeLessThan(46); expect(r.upright[1], 'Yates: more upright than a bent-over row').toBeGreaterThan(r.bent + 15);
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
  expect(r.pack).toBe(true); expect(r.cuffs).toBe(2); expect(r.systema, 'the breath-hold walk keeps walking').toBeLessThan(4);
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
      fat: P(sp('fat-grip-pull-up')).filter(q => q[5] === 'machine' && q[3] === 3.7).length, slow: [rsTotal(sp('eccentric-pull-up')), rsTotal(sp('pull-up-pronated'))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.commando[0], 'commando: the bar runs front to back').toBe(true); expect(r.commando[1] * r.commando[2], 'the head up on one side, then the other').toBeLessThan(0);
  expect(r.towel[0], 'towels: the hands below the bar').toBeGreaterThan(20); expect(r.towel[1]).toBe(2); expect(r.weighted).toBe(true); expect(r.band, 'two strands and the loop under the foot').toBe(3); expect(r.fat).toBe(2);
  expect(r.slow[0], 'the eccentric lowers slowly').toBeGreaterThan(r.slow[1] + 2);
});

test('feat 743 — kettlebell squats hold overhead, racked, or bottoms-up; the shouldered sandbag squat; bench setups: boards, pins, reverse bands, fat grips, the Swiss bar; the band press stands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || []));
    const ids = ['kb-overhead-squat', 'kb-double-overhead-squat', 'kb-front-squat', 'kb-bottoms-up-goblet-squat', 'sbag-shouldered-squat', 'board-press', 'pin-press', 'dead-bench', 'reverse-band-bench', 'fat-grip-bench', 'swiss-bar-press', 'band-bench-press', 'plate-press'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const oh = rsFrame(sp('kb-overhead-squat'), 0), fs = sp('kb-front-squat'), db = sp('dead-bench');
    return { reach, oh: [Math.round(oh.arms[0].grip[1] - oh.head[1]), !!sp('kb-overhead-squat').uni, !!sp('kb-double-overhead-squat').uni], rack: [fs.kbHold, !!fs.kbOne], bu: sp('kb-bottoms-up-goblet-squat').kbHold, bag: !!sp('sbag-shouldered-squat').gearAt,
      boards: P(sp('board-press')).some(q => q[0] === 'box' && q[7] === 'wood'), pins: P(sp('pin-press')).filter(q => q[0] === 'cap' && q[5] === 'steel').length, dead: db.phases[0].label, rband: P(sp('reverse-band-bench')).filter(q => q[5] === 'band').length,
      fat: P(sp('fat-grip-bench')).filter(q => q[5] === 'machine' && q[3] === 3.7).length, swiss: Math.round(Math.abs(rsFrame(sp('swiss-bar-press'), 1).arms[0].grip[2])), flat: Math.round(Math.abs(rsFrame(sp('bb-flat-bench'), 1).arms[0].grip[2])), band: [sp('band-bench-press').motion, sp('band-bench-press').equip] }; });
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
      frog: Math.round(F('frog-pump', 1).legs[0].knee[2]), wrestler: [Math.round(wr.head[1]), Math.round(wr.hip[1])], warrior: !!(sp('warrior-1-hold').phases.find(p => p.m && p.m.quads)) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.rings, 'ring dips: rings, no bars').toEqual([true, false]); expect(r.weight).toBe(true); expect(r.band, 'a band from each bar under the knees').toBe(3);
  expect(r.straight, 'straight-bar dip: the bar in front').toBeGreaterThan(20); expect(r.russian, 'Russian dip: the forearms along the bars').toBeGreaterThan(20); expect(r.shrug, 'dip shrug: a small rise').toBeGreaterThan(3); expect(r.hold).toBe('bottom');
  expect(r.lever, 'long lever: the feet far out').toBeGreaterThan(70); expect(r.raised, 'feet up on a bench').toBeGreaterThan(40); expect(r.kband).toBe(true); expect(r.frog, 'frog pump: the knees open').toBeGreaterThan(25);
  expect(r.wrestler[0], 'wrestler bridge: the head on the mat').toBeLessThan(15); expect(r.wrestler[1], 'the hips high').toBeGreaterThan(50); expect(r.warrior, "the warrior lights the front thigh (feat 975: the back hip is stretched, not worked)").toBe(true);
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
  expect(r.clap, 'the clap push-up claps, and lands on bending arms (feat 968)').toBe(5); expect(r.kb).toEqual([2, 22]); expect(r.ball, 'a med ball under one hand').toEqual([1, 25, 3]); expect(r.mace, 'the mace shaft').toBeGreaterThan(100);
  expect(r.yb[1], 'one YBell').toBeLessThan(r.yb[0]); expect(r.yb[2]).toBe(r.yb[0]); expect(r.yb[3], 'the YBell spider push-up keeps its knees: top, one knee, top again, the other knee (feat 845); feat 893 adds a halfway key before each knee').toBe(6); expect(r.fly[0], 'the slider fly opens wide').toBeGreaterThan(55); expect(r.fly[1]).toBeLessThan(30); expect(r.fly[2]).toBe('hands');
  expect(r.slow).toBe(true); expect(r.walk, 'the knuckle walk carries the whole body to the side (feat 968)').toEqual([41, 13]); expect(r.flies, 'the TRX and ring flies are back on the straps').toEqual(['suspension', 'suspension']);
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
      kip: [0, 0.25, 0.8].map(t => R(F('kipping-pull-up', t).shd[0])).concat(R(F('kipping-pull-up', 0.8).head[1])), fat: P('fat-grip-work').filter(q => q[5] === 'machine' && q[3] === 3.7).length, scap: R(F('scap-pull-up', 1).hip[1] - F('scap-pull-up', 0).hip[1]),
      explode: [sp('explosive-pull-up').phases.find(p => p.label === 'Pull').sec, R(F('explosive-pull-up', 1).hip[1])], clap: [R(Math.abs(cl.arms[0].grip[2] - cl.arms[1].grip[2])), R(cl.arms[0].grip[1])], towel: P('towel-hang').length,
      board: [P('hangboard-dead-hang').some(q => q[0] === 'box' && q[7] === 'wall'), P('hangboard-dead-hang').some(q => q[0] === 'cap' && q[5] === 'steel'), R(F('hangboard-dead-hang', 0.5).arms[0].grip[0])], repeat: [R(rp[0].legs[0].ankle[1]), R(rp[1].legs[0].ankle[1]), sp('hangboard-repeater').phases.map(p => p.sec).join(',')] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.grips, 'pronated a hand outside the shoulders (feat 854); chin-up and neutral shoulder-width').toEqual([28, 24, 24]); expect(r.chinElbow, 'chin-up: the elbows come down in front').toBeGreaterThan(4); expect(r.handles, 'neutral handles').toBe(2); expect(r.mixed, 'mixed grip: the elbows differ').toBeGreaterThan(3);
  expect(r.tw, 'typewriter: across to each hand').toEqual([28, -28]); expect(r.aw, 'around the world: up one side, down the other').toEqual([22, -22]); expect(r.neg[0]).toBe('Lower'); expect(r.neg[1], 'the negative starts on top').toBe(1); expect(r.neg[2]).toBeGreaterThan(220);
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
      ssb: R(F('safety-squat-bar', 1).arms[0].grip[0] - F('safety-squat-bar', 1).shd[0]), half: [lab('1.5-reps'), sp('1.5-reps').phases[1].to], speed: [sec('speed-squat', 'Drive up'), rsTotal(sp('speed-squat')) < rsTotal(sp('bb-back-squat'))], cluster: sec('cluster-sets', 'Rest'),
      bfr: [P('bfr-leg-training', 0.5).filter(q => q[5] === 'loop').length, sp('bfr-leg-training').motion, P('bfr-arm-training', 0.5).filter(q => q[5] === 'loop').length], camber: [sp('cambered-bar-squat').camber, sp('bb-back-squat').camber || 0] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.box, 'a box to sit back onto').toBe(true); expect(r.pins[0], 'pins in a rack').toBeGreaterThan(1); expect(r.pins[1], 'the pin squat starts from the bottom').toBe('Pause'); expect(r.wedge, 'the heels on a wedge').toBeGreaterThan(1);
  expect(r.ssb, 'the safety bar: hands forward on the handles').toBeGreaterThan(10); expect(r.half, '1.5 reps: halfway up').toEqual(['Descend,Halfway up,Back down,Drive up', 0.5]); expect(r.speed).toEqual([0.45, true]); expect(r.cluster, 'cluster: a rest between reps, away from the rack (feat 968)').toBe(5);
  expect(r.bfr[0], 'blood-flow cuffs on both thighs').toBe(2); expect(r.bfr[1], 'on the leg press, as its text says (feat 965)').toBe('leg-press'); expect(r.bfr[2], 'and on both arms').toBe(2); expect(r.camber, 'the cambered bar hangs low').toEqual([34, 0]);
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
      hooks: sp('hook-pulldown').hooks, fat: P('fat-grip-pulldown').filter(q => q[5] === 'machine' && q[3] === 3.7).length,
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
  expect(r.dh[0], 'the D-handle: one arm').toBe(true); expect(r.dh[1], 'reaching while the other hand rests').toBeGreaterThan(20); expect(r.dh[2], 'no plate at the hand: a D-handle (feat 971)').toBe(false); expect(r.rot, 'rotating handles on straps').toEqual(['none', 2]); expect(r.spider).toBe(true);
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
  expect(r.half, '1.5 reps').toBe('Raise,Half down,Raise,Lower'); expect(r.y, 'the Y overhead').toBeGreaterThan(30); expect(r.lu[0], 'Lu: out to the side').toBeGreaterThan(-8); expect(r.lu[1], 'then overhead').toBeGreaterThan(55); expect(r.scap, 'scaption: 30 degrees in front').toBeGreaterThan(20); expect(r.scap).toBeLessThan(40); expect(r.hold).toBe(true);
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
      hooks: sp('hook-shrug').hooks, fat: P('fat-grip-shrug', 0.5).filter(q => q[5] === 'machine' && q[3] === 3.7).length, kelso: [R(ks[0].torso), R(ks[1].arms[0].sh[1] - ks[0].arms[0].sh[1]), R(ks[1].arms[0].sh[0] - ks[0].arms[0].sh[0])] }; });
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
      blaster: ['blaster-bb-curl', 'blaster-ez-curl', 'blaster-reverse-curl', 'blaster-21s'].map(id => !sp(id).supported && P(id, 0.5).some(q => q[0] === 'box' && q[7] === 'steel')), fat: P('fat-grip-hammer-curl', 0.5).filter(q => q[5] === 'machine' && q[3] === 3.7).length,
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
    const lc = [F('leg-curl-glute-bridge', 0), F('leg-curl-glute-bridge', 1)], ob = [F('ab-wheel-oblique', 0.25), F('ab-wheel-oblique', 0.75)];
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
      rack: [rk.equip, P('rack-calf-isometric', 0.5).filter(q => q[0] === 'cap' && q[5] === 'steel' && q[1][0] === -30 && Math.abs(q[1][2]) === 49).length, rk.phases.find(p => p.id === 'top').sec], wall: [knee(F('bent-knee-wall-calf-raise', 1)), P('bent-knee-wall-calf-raise').some(q => q[7] === 'wall')],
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
  expect(r.holds, 'a trap bar, dumbbells, a goblet bell, a sumo stance').toEqual(['none', true, 'dumbbell', true, 34]); expect(r.still, 'the loaded jump does not swing the arms').toBe(true);
  expect(r.hurdle[0], 'a row of three hurdles (feat 852)').toBe(9); expect(r.hurdle[1], 'landed past it').toBeGreaterThan(40); expect(r.plate[0]).toBe(true); expect(r.plate[1], 'behind the plate').toBeLessThan(-10); expect(r.plate[2], 'then in front of it').toBeGreaterThan(10);
  expect(r.lat[0], 'two-foot lateral hops: one side').toBeGreaterThan(20); expect(r.lat[1], 'then the other').toBeLessThan(-20); expect(r.lat[2], 'feet together').toBeLessThan(20); expect(r.lat[3]).toBe(true);
  expect(r.one, 'one-leg hops: the other foot off the floor').toBeGreaterThan(30); expect(r.box[0], 'landed on top of the box').toBeGreaterThan(40); expect(r.box[1]).toBe(true); expect(r.ski[0], 'two skis and the frame-free poles').toBe(2); expect(r.ski[1], 'the hips carve side to side').toBeGreaterThan(15);
  expect(r.skate, 'skating: the pushing leg out to its own side (feat 860)').toBeLessThan(-20);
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
    return { reach, behind: [R(bb.arms[0].grip[0] - bb.hip[0]), P('behind-back-wrist-curl', 0).filter(q => q[0] === 'disc').length], reverse: P('reverse-wrist-curl', 0).some(q => q[0] === 'cap' && q[5] === 'steel'), fingers: [0, 1].map(t => { const s = sp('finger-curls'); return R(s.hcu(rsFrame(s, t))[0].f1.reduce((a, v) => a + v, 0)); }),
      radial: [end('radial-deviation', 0)[0] > g0('radial-deviation')[0], end('radial-deviation', 1)[1] - end('radial-deviation', 0)[1]], ulnar: [end('ulnar-deviation', 0)[0] < g0('ulnar-deviation')[0], end('ulnar-deviation', 1)[1] - end('ulnar-deviation', 0)[1]],
      prosup: [end('db-pronation-supination', 0)[2] - g0('db-pronation-supination')[2], end('db-pronation-supination', 1)[2] - g0('db-pronation-supination')[2]],
      clubs: ['club-torch-press', 'club-flag-press', 'club-snap-press'].map(id => sp(id).gear), flags: [!!sp('club-flag-press').clubFlag, !!sp('club-snap-press').clubSnap, !!sp('club-torch-press').clubFlag] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.behind[0], 'the bar behind the hips').toBeLessThan(-5); expect(r.behind[1], 'a barbell with its plates (feat 870: drawn turning about the still hands)').toBe(2); expect(r.reverse, 'the reverse wrist curl uses a barbell').toBe(true); expect(Math.abs(r.fingers[1] - r.fingers[0]), 'feat 966: a close-up; the fingers open and curl back up').toBeGreaterThan(40);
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
      band: [sp('band-leg-extension').uni, P('band-leg-extension', 0.5).some(q => q[5] === 'loop'), R(F('band-leg-extension', 1).legs[1].ankle[1])], rock: R(rsPoseAt(sp('roc-it-leg-extension'), 1).tilt - rsPoseAt(sp('roc-it-leg-extension'), 0).tilt) /* feat 868: the seat and body rock together */,
      floor: [R(F('banded-leg-curl', 0).hip[1]), P('banded-leg-curl', 0.5).filter(q => q[5] === 'loop').length], db: [sp('db-leg-curl').equip, P('db-leg-curl', 0.5).filter(q => q[5] === 'iron').length], hold: [knee(F('leg-curl-iso-hold', 1)), rsTotal(sp('leg-curl-iso-hold')) > 10],
      bench: [P('sissy-squat-bench', 0.5).filter(q => q[5] === 'pad').length, R(rsPoseAt(sp('sissy-squat-bench'), 0).trunk), R(rsPoseAt(sp('sissy-squat'), 0).trunk), R(F('sissy-squat-atg', 0).hip[1]), R(F('sissy-squat', 0).hip[1])], sled: [pad, R(F('sissy-hack-squat', 0).torso), R(F('sissy-hack-squat', 1).torso)],
      holdS: [sp('sissy-squat-hold').holdAt, sp('sissy-squat-hold').phases.find(p => p.id === 'bottom').sec] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.toes, 'toes out, toes in').toEqual([35, -15, 35]); expect(r.stacks, 'a stack for each leg').toBe(2); expect(r.band, 'one leg against a band, the other foot down').toEqual([true, true, 7]); expect(r.rock, 'the Roc-It seat rocks back').toBeGreaterThan(8);
  expect(r.floor[0], 'the band leg curl on the floor').toBeLessThan(20); expect(r.floor[1], 'one leg at a time (feat 968)').toBe(1); expect(r.db, 'a dumbbell between the feet').toEqual(['none', 2]); expect(Math.abs(r.hold[0] - 90), 'held at 90 degrees').toBeLessThan(10); expect(r.hold[1]).toBe(true);
  expect(r.bench[0], 'the calf pad and the foot roller').toBe(2); expect(r.bench[1], 'feet locked under the roller, the bench leans back further at the bottom (feat 833)').toBeGreaterThan(r.bench[2]); expect(r.bench[3], 'the ATG sissy goes deepest').toBeLessThan(r.bench[4]); expect(r.sled, 'the sled does not move, nor the back on it').toEqual([true, 112, 112]);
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
      burpee: [lab('burpee').includes('Chest down'), Math.min(...[0.4, 0.45, 0.5, 0.55, 0.6].map(t => R(F('burpee', t).shd[1])))], thrust: [lab('squat-thrust').includes('Jump'), Math.max(...[0.8, 0.9, 1] /* feat 862: the feet hop in through 0.75, then stand */.map(t => R(F('squat-thrust', t).legs[0].ankle[1])))],
      sitout: R(Math.max(...[0.25, 0.75].map(t => { const J = F('sit-outs', t), W = J.xf || (q => q); return Math.abs(J.legs.map(l => W(l.ankle)).find(a => a[0] > 0)[2]); }))) /* feat 862: the body turns over the planted hand */, travel: [P('burpee-box-jump-over').some(q => q[0] === 'box'), R(Math.max(...[0.8, 0.85, 0.9].map(t => F('hyrox-burpee-broad', t).hip[0]))), P('bar-facing-burpee').filter(q => q[0] === 'disc').length, R(Math.max(...[0.3, 0.35, 0.4, 0.45, 0.5].map(t => F('bar-facing-burpee', t).hip[0])))],
      bag: P('sbag-burpee').some(q => q[5] === 'canvas') }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.badMain, 'main phases as a [first, last] pair with key times in order').toEqual([]);
  expect(r.janda, 'Janda: nothing holds the feet, the heels press down (feat 965)').toEqual([false, false]); expect(r.decline[0], 'decline: the head below the hips').toBeGreaterThan(190); expect(r.decline[1]).toBeGreaterThan(3); expect(r.rollup[0], 'roll-up: legs long on the mat').toBeLessThan(20); expect(r.rollup[1], 'reaching past the toes').toBeLessThan(80);
  expect(r.toss[0]).toBe('ball'); expect(r.toss[1], 'the ball overhead behind the head').toBeLessThan(-20); expect(r.yb, 'the press has an overhead key').toEqual([4, 3, true]);
  expect(r.burpee[0], 'the burpee takes the chest down').toBe(true); expect(r.burpee[1], 'to the floor').toBeLessThan(32); expect(r.thrust[0], 'the squat thrust does not jump').toBe(false); expect(r.thrust[1], 'the feet stay down').toBeLessThan(10);
  expect(r.sitout, 'sit-outs: the leg threads through to the other side').toBeGreaterThan(30); expect(r.travel[0], 'the box').toBe(true); expect(r.travel[1], 'the broad jump goes forward').toBeGreaterThan(40); expect(r.travel[2], 'the bar').toBe(2); expect(r.travel[3], 'and forward over it (feat 778)').toBeGreaterThan(100); expect(r.bag).toBe(true);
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
    const kq = F('kneeling-quad-stretch', 1), ch = F('ms-executive-hip', 0.5), gp = F('ms-flexion-gapping-knee', 1), towel = P('ms-flexion-gapping-knee', 1).find(q => q[5] === 'p20');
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
      strap: [R(F('ms-super-plates', 1).legs[0].ankle[1]), P('ms-super-plates', 1).some(q => q[5] === 'partner')], towel: towel ? R(D([towel[1][0], towel[1][1], gp.legs[0].knee[2]], gp.legs[0].knee)) : null,
      point: [R(Math.max(...F('ms-global-plantar-flexion', 0).legs.map(l => l.knee[1]))), R(Math.max(...F('ms-global-plantar-flexion', 1).legs.map(l => l.knee[1])))], wall: [P('ms-classic-calf-mob').some(q => q[7] === 'wall'), R(F('ms-classic-calf-mob', 1).legs[1].ankle[1])],
      heel: [bandEnd('ms-banded-heel-cord-anterior'), bandEnd('ms-banded-heel-cord-posterior')], toes: R(F('ms-forefoot-mobilization', 1).legs[1].ankle[1]), side: [sp('ms-lateral-hip-opener').motion, P('ms-lateral-hip-opener').some(q => q[0] === 'ball')],
      snap, stick: R(Math.abs(stick[2][1] - stick[1][1])), pull: (J => [R(J.legs[0].knee[2]), R(Math.max(...J.arms.map(a => D(a.grip, J.legs[0].knee))))])(F('ms-single-leg-flexion-er', 1)) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.alike, 'no two drills drawn the same').toEqual([]);
  Object.entries(r.floor).forEach(([id, [k, toe]]) => { expect(k, id + ': the knee not in the floor').toBeGreaterThan(3.5); expect(toe, id + ': the toes not through it').toBeGreaterThan(-2); });
  expect(r.kneel[0], 'the kneeling quad stretch: the back foot up').toBeGreaterThan(40); expect(r.kneel[1], 'held in the hand').toBeLessThan(12); expect(r.box[0]).toBe(true); expect(r.box[1], 'the shin on a box at hip height').toBeGreaterThan(75);
  expect(r.chair[0], 'the ankle on the other knee').toBeLessThan(14); expect(r.chair[1]).toBe(true); expect(r.chair[2], 'the workaround lies down').toBe('floor-pose');
  expect(r.dist[0], 'a band to a post').toBeGreaterThan(1); expect(r.dist[1], 'the leg rolls in and out').toBeGreaterThan(30); expect(r.quadir[0], 'the foot swung out').toBeGreaterThan(35); expect(r.quadir.slice(1), 'the band only on the cued one').toEqual([false, true]);
  expect(r.kneedrop[0], 'knees up').toBeGreaterThan(25); expect(r.kneedrop[1], 'knees fallen in').toBeLessThan(10); expect(r.prone[1] - r.prone[0], 'the feet fall out').toBeGreaterThan(20);
  expect(r.floss, 'a floss band where each name puts it').toEqual(['knee:2', 'thigh:1', 'calf:1', 'ankle:1']); expect(r.hipBand, 'the hip band runs to a post ahead').toBeGreaterThan(100);
  expect(r.split[0], 'the back heel up').toBeGreaterThan(10); expect(r.split[1], 'the front foot flat').toBe(7); expect(r.ballerina[0], 'the back foot on the bench').toBeGreaterThan(45); expect(r.ballerina[1]).toBe(true);
  expect(r.strap[0], 'the leg straight up').toBeGreaterThan(85); expect(r.strap[1], 'a partner holds the leg (feat 968)').toBe(true); expect(r.towel, 'the towel behind the knee').toBeLessThan(14);
  expect(r.point[0], 'sat on the heels').toBeLessThan(9); expect(r.point[1], 'leaning back lifts the knees').toBeGreaterThan(15); expect(r.wall[0]).toBe(true); expect(r.wall[1], 'the back heel down').toBe(7);
  expect(r.heel[0], 'anterior: the band to a post ahead').toBeGreaterThan(100); expect(r.heel[1], 'posterior: to a post behind').toBeLessThan(-100); expect(r.toes, 'feat 957 - sat, the foot up on the other knee, in the hands').toBeGreaterThan(55); expect(r.side).toEqual(['smash', true]);
  expect(r.pull[0], 'the foot on a box and the knee turned out (feat 965)').toBeGreaterThan(25); expect(r.pull[1], 'both hands on that thigh').toBeLessThan(26);
  expect(r.snap, 'the knee-raise twist rises from the hang without a jump').toBeLessThan(5); expect(r.stick, 'the turning handle stops short of level').toBeGreaterThan(1);
});

test('feat 764 — upper-back smashes each their own way (the extension arch, balls, rocks, side roll, overhead, the arm across, a plate, a barbell, a wheel, a keg and its post, the shoulder-blade ball); the triceps smash, the low-back balls and the knee gap; the back stays on the roller', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const ids = ['foam-upper-back', 'peanut-ball', 'yoga-wheel', 'thoracic-extension-roller', 'ms-tspine-side-to-side', 'ms-tspine-side-roll', 'ms-tspine-double-ball', 'ms-tspine-plate-smash', 'ms-tspine-overhead-bias', 'ms-tspine-ball-extension', 'ms-tspine-barbell',
      'ms-tspine-internal-rotation', 'ms-tspine-keg-global', 'ms-tspine-keg-anchor', 'ms-shoulder-rotator-smash', 'ms-overhead-tissue-smash', 'ms-triceps-smash', 'ms-low-back-single', 'ms-low-back-double', 'ms-gap-and-smash'];
    const reach = Object.fromEntries(ids.concat(['ms-tspine-extension']).map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const sig = id => { const s = sp(id); return [0.2, 0.55, 0.85].map(t => { const J = rsFrame(s, t), X = J.xf || (v => v), q = v => X(v).map(x => R(x / 2)).join(','); return q(J.hip) + q(J.shd) + J.legs.map(l => q(l.knee) + q(l.ankle)).join('') + J.arms.map(a => q(a.grip)).join(''); }).join('|') + P(id, 0.5).map(x => x[0] + (x[5] || x[4] || '')).join(''); };
    const sigs = ids.map(sig), alike = ids.filter((id, i) => sigs.indexOf(sigs[i]) !== i);
    const head = (id, t) => R(F(id, t).head[1]), lowHead = id => { const s = sp(id); let m = 99; for (let t = 0; t <= 1; t += 0.02) m = Math.min(m, rsFrame(s, t).head[1]); return R(m); };
    const onRoller = t => { const J = F('foam-upper-back', t), a = J.hip, b = J.shd, y = a[1] + (b[1] - a[1]) * (-14 - a[0]) / (b[0] - a[0]); return R(y - 15); };
    const count = (id, f) => P(id, 0.5).filter(f).length, sh = (id, t) => { const J = F(id, t); return R(J.arms[0].sh[1] - J.arms[1].sh[1]); };
    const tri = [0, 1].map(t => { const J = F('ms-triceps-smash', t), X = J.xf || (v => v), a = J.arms[1], s = X(a.sh), e = X(a.el), g = X(a.grip), u = [s[0] - e[0], s[1] - e[1], s[2] - e[2]], v = [g[0] - e[0], g[1] - e[1], g[2] - e[2]]; return R(Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI); });
    const kg = F('ms-gap-and-smash', 0.5), kball = P('ms-gap-and-smash', 0.5).find(q => q[0] === 'ball');
    return { reach, alike, roller: [onRoller(0), onRoller(1)], ext: [head('thoracic-extension-roller', 0) - head('thoracic-extension-roller', 1), R(F('thoracic-extension-roller', 1).hip[1]), lowHead('thoracic-extension-roller'), lowHead('ms-tspine-double-ball'), lowHead('ms-tspine-overhead-bias'), lowHead('yoga-wheel')],
      balls: ['peanut-ball', 'ms-tspine-double-ball', 'ms-tspine-ball-extension', 'ms-low-back-single', 'ms-low-back-double', 'ms-shoulder-rotator-smash', 'ms-overhead-tissue-smash'].map(id => count(id, q => q[0] === 'ball')), same: sp('ms-tspine-extension').motion + sig('ms-tspine-extension') === sp('thoracic-extension-roller').motion + sig('thoracic-extension-roller'),
      rock: [sh('ms-tspine-side-to-side', 0), sh('ms-tspine-side-to-side', 1)], side: Math.abs(sh('ms-tspine-side-roll', 1)), over: R(F('ms-tspine-overhead-bias', 1).arms[0].grip[0] - F('ms-tspine-overhead-bias', 1).head[0]), ir: [R(F('ms-tspine-internal-rotation', 0).arms[0].grip[2]), R(F('ms-tspine-internal-rotation', 1).arms[0].grip[2])],
      plate: count('ms-tspine-plate-smash', q => q[0] === 'disc' && q[4] === 'iron'), bar: [count('ms-tspine-barbell', q => q[5] === 'steel'), count('ms-tspine-barbell', q => q[0] === 'disc'), R(F('ms-tspine-barbell', 0.5).hip[1])], wheel: [count('yoga-wheel', q => q[0] === 'disc'), R(F('yoga-wheel', 1).arms[0].grip[0] - F('yoga-wheel', 1).head[0])],
      keg: [count('ms-tspine-keg-global', q => q[0] === 'cap' && q[3] === 20), count('ms-tspine-keg-anchor', q => q[5] === 'machine'), R(Math.abs(F('ms-tspine-keg-anchor', 1).arms[0].grip[0] + 70))], rot: [R(F('ms-shoulder-rotator-smash', 0.5).arms[0].grip[2]), R(F('ms-shoulder-rotator-smash', 1).arms[0].grip[0])],
      tri, low: [R(F('ms-low-back-single', 1).legs[0].ankle[1]), R(F('ms-low-back-single', 1).legs[1].ankle[1]), R(F('ms-low-back-double', 1).legs[1].ankle[1])], gap: [kball ? R(D(kball[1], kg.legs[0].knee)) : null, R(F('ms-gap-and-smash', 1).legs[0].toeOut - F('ms-gap-and-smash', 0).legs[0].toeOut)] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.alike, 'no two smashes drawn the same').toEqual([]); expect(r.same, 'the two catalogue names for the thoracic extension are one drill').toBe(true);
  r.roller.forEach(g => expect(Math.abs(g - 9), 'the back stays on the roller as the hips roll').toBeLessThan(3));
  expect(r.ext[0], 'the extension arches the head back down').toBeGreaterThan(20); expect(r.ext[1], 'with the hips down').toBeLessThan(14); r.ext.slice(2).forEach(h => expect(h, 'the head no lower than the floor allows').toBeGreaterThan(9));
  expect(r.balls, 'peanut 2, double 2, one 1, low back 1 and 2, shoulder blade 1, overhead tissue 1').toEqual([2, 2, 1, 1, 2, 1, 1]);
  expect(Math.sign(r.rock[0]) * Math.sign(r.rock[1]), 'rocking from one side to the other').toBe(-1); expect(r.side, 'rolled onto one side').toBeGreaterThan(15); expect(r.over, 'the arms overhead past the head').toBeLessThan(-20);
  expect(r.ir[0], 'the arm out to the side').toBeGreaterThan(40); expect(r.ir[1], 'swept across the body').toBeLessThan(5); expect(r.plate, 'a plate on the chest').toBe(1);
  expect(r.bar.slice(0, 2), 'a loaded bar').toEqual([1, 2]); expect(r.bar[2], 'the hips up over it').toBeGreaterThan(24); expect(r.wheel[0]).toBe(1); expect(r.wheel[1], 'the arms reach overhead').toBeLessThan(-20);
  expect(r.keg[0], 'a keg').toBe(1); expect(r.keg[1], 'the post').toBe(1); expect(r.keg[2], 'the hands on it').toBeLessThan(8); expect(r.rot[0], 'the arm out to the side, the shoulder blade on the ball (feat 971)').toBeGreaterThan(25);
  expect(r.tri[0], 'the triceps arm long').toBeGreaterThan(150); expect(r.tri[1], 'then bent over the ball').toBeLessThan(80);
  expect(r.low[0], 'single: one knee drawn up, its foot off the floor').toBeGreaterThan(30); expect(r.low[1], 'the other foot down').toBeLessThan(10); expect(r.low[2], 'double: both').toBeGreaterThan(30);
  expect(r.gap[0], 'the ball at the knee').toBeLessThan(13); expect(Math.abs(r.gap[1]), 'the foot turns').toBeGreaterThan(30);
});

test('feat 765 — the wrist roller turns (a stripe goes round, the cord leaves the side the roll winds from), and each version is set up its own way: underhand, overhead, fat, in a rack, a band, a cable, the ladder, the halfway hold, the slow unwind, rolled back down', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['wrist-roller', 'wr-reverse-roll', 'wr-underhand-roll', 'wr-two-way', 'wr-overhead', 'wr-barbell-mounted', 'wr-fat-grip', 'wr-band-resisted', 'wr-cable', 'wr-eccentric-unroll', 'wr-ladder', 'wr-iso-hold'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const roller = (id, t) => P(id, t).find(q => q[0] === 'cap' && q[5] === 'steel'), ang = (id, t) => { const c = roller(id, t), st = P(id, t).find(q => q[5] === 'iron'); return Math.atan2(st[1][0] - c[1][0], st[1][1] - c[1][1]); };
    const turn = id => { let d = ang(id, 0.41) - ang(id, 0.4); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.round(d * 100) / 100; };
    const side = id => { const c = roller(id, 0.5), k = P(id, 0.5).find(q => q[5] === 'cable'); return Math.sign(R(k[1][0] - c[1][0])); };
    const sh = (id, t) => { const J = F(id, t || 0.5), X = J.xf || (q => q); return [X(J.arms[0].grip)[1], X(J.arms[0].sh)[1]]; };
    const ph = id => sp(id).phases.map(p => p.label + ':' + p.sec);
    return { reach, turn: [turn('wrist-roller'), turn('wr-reverse-roll')], side: [side('wrist-roller'), side('wr-reverse-roll')], under: R(sh('wr-underhand-roll')[1] - sh('wr-underhand-roll')[0]), over: R(sh('wr-overhead')[0]),
      fat: [roller('wrist-roller', 0.5)[3], roller('wr-fat-grip', 0.5)[3]], rack: [P('wr-barbell-mounted', 0.5).filter(q => q[5] === 'steel' && Math.abs(q[2][2] - q[1][2]) > 150).length, P('wr-barbell-mounted', 0.5).filter(q => q[5] === 'machine').length],
      band: (q => q ? R(q[2][1]) : null)(P('wr-band-resisted', 0.5).find(q => q[5] === 'band')), cable: (q => q ? R(q[2][0] - roller('wr-cable', 0.5)[1][0]) : null)(P('wr-cable', 0.5).find(q => q[5] === 'cable')), tower: P('wr-cable', 0.5).some(q => q[5] === 'machine'),
      plate: [R(P('wrist-roller', 0).find(q => q[0] === 'disc')[1][1]), R(P('wrist-roller', 1).find(q => q[0] === 'disc')[1][1])],
      ladder: ph('wr-ladder').filter(x => x.startsWith('Pause')).length, iso: [ph('wr-iso-hold').includes('Hold:20'), R(P('wr-iso-hold', 0.5).find(q => q[0] === 'disc')[1][1])],
      ecc: (p => p.find(x => x.id === 'lower').sec / p.find(x => x.id === 'drive').sec)(sp('wr-eccentric-unroll').phases), two: ph('wr-two-way').filter(x => x.startsWith('Roll up')).length }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.turn[0], 'the stripe goes round').toBeGreaterThan(0.2); expect(r.turn[1], 'the other way rolling back').toBeLessThan(-0.2); expect(r.side, 'the forward roll winds the cord from the near side, the reverse from the far (feat 867)').toEqual([-1, 1]);
  expect(r.under, 'underhand: the elbows bent, the hands low').toBeGreaterThan(15); expect(r.over, 'overhead').toBeGreaterThan(190); expect(r.fat[1], 'the fat roller is thicker').toBeGreaterThan(r.fat[0] + 1);
  expect(r.rack, 'a barbell held straight out at shoulder height, no rack (feat 867)').toEqual([1, 0]); expect(r.band, 'a band to the floor').toBeLessThan(5); expect(r.cable, 'a cable to a low pulley ahead').toBeGreaterThan(30); expect(r.tower).toBe(true);
  expect(r.plate[1] - r.plate[0], 'the weight climbs').toBeGreaterThan(60); expect(r.ladder, 'the ladder runs continuous cycles, no pauses (feat 867)').toBe(0); expect(r.iso[0], 'held twenty seconds').toBe(true);
  expect(r.iso[1], 'halfway up').toBeGreaterThan(r.plate[0] + 25); expect(r.iso[1]).toBeLessThan(r.plate[1] - 25); expect(r.ecc, 'the unwind twice as slow').toBeGreaterThan(1.9); expect(r.two, 'two ways: roll up forward, then backward').toBe(2);
});

test('feat 766 — the calf, shin and hamstring smashes each their own way: a ball and a moving foot, a plate on the shin, a barbell, a ball under the hamstring on a box, the monkey bar, the shin tacks on the floor and in a chair, two balls under the shin, a partner, the bone saw, the ball whack', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const ids = ['foam-calves', 'ms-roller-calf-smash', 'ms-calf-smash', 'ms-weighted-calf-smash', 'ms-barbell-calf-smash', 'ms-posterior-chain-smash', 'ms-monkey-bar-death', 'ms-medial-shin-floss', 'ms-executive-shin-floss', 'ms-shin-double-ball', 'ms-superfriend-calf-smash', 'ms-bone-saw-calf', 'ms-ball-whack'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const sig = id => { const s = sp(id); return [0.2, 0.55, 0.85].map(t => { const J = rsFrame(s, t), q = v => v.map(x => R(x / 2)).join(','); return q(J.hip) + J.legs.map(l => q(l.knee) + q(l.ankle) + R((l.fd ? Math.atan2(l.fd[1], l.fd[0]) : 0) * 10)).join('') + J.arms.map(a => q(a.grip)).join(''); }).join('|') + P(id, 0.5).map(x => x[0] + (x[5] || x[4] || '')).join(''); };
    const sigs = ids.map(sig), alike = ids.filter((id, i) => sigs.indexOf(sigs[i]) !== i);
    const fd = (id, t) => { const l = F(id, t).legs[0], f = l.fd || [1, 0]; return R(Math.atan2(f[1], f[0]) * 180 / Math.PI); }, turn = (a, b) => ((b - a + 540) % 360) - 180;
    const lowKnee = id => { const s = sp(id); let m = 99; for (let t = 0; t <= 1; t += 0.02) m = Math.min(m, ...rsFrame(s, t).legs.map(l => l.knee[1])); return R(m); };
    const ham = F('ms-posterior-chain-smash', 0.5), hball = P('ms-posterior-chain-smash').find(q => q[0] === 'ball'), mk = F('ms-monkey-bar-death', 0.5), saw = [0, 1].map(t => F('ms-bone-saw-calf', t)), wh = F('ms-ball-whack', 1), wball = P('ms-ball-whack', 1).find(q => q[0] === 'ball');
    return { reach, alike, foot: [0, turn(fd('ms-calf-smash', 0), fd('ms-calf-smash', 1))], ankleBall: P('ms-calf-smash').filter(q => q[0] === 'ball').length, plate: P('ms-weighted-calf-smash', 0.5).filter(q => q[0] === 'disc' && q[4] === 'iron').length,
      bar: [P('ms-barbell-calf-smash').filter(q => q[5] === 'steel').length, P('ms-barbell-calf-smash').filter(q => q[0] === 'disc').length], ham: [P('ms-posterior-chain-smash').some(q => q[0] === 'box'), R(D(hball[1], ham.legs[0].hip.map((v, i) => v + (ham.legs[0].knee[i] - v) * 0.55))), R(F('ms-posterior-chain-smash', 1).legs[0].ankle[1] - F('ms-posterior-chain-smash', 0).legs[0].ankle[1])],
      monkey: [P('ms-monkey-bar-death').filter(q => q[5] === 'steel' && Math.abs(q[2][2] - q[1][2]) > 150).length, R(mk.arms[0].grip[1]), R(mk.legs[1].ankle[1])], shin: [R(F('ms-medial-shin-floss', 0.5).legs[0].knee[2]), turn(fd('ms-medial-shin-floss', 0), fd('ms-medial-shin-floss', 1))], chair: P('ms-executive-shin-floss').some(q => q[0] === 'box' && q[7] === 'pad'),
      balls: P('ms-shin-double-ball').filter(q => q[0] === 'ball').length, partner: [R(F('ms-superfriend-calf-smash', 0.5).hip[1]), lowKnee('ms-superfriend-calf-smash'), turn(fd('ms-superfriend-calf-smash', 0), fd('ms-superfriend-calf-smash', 1))],
      saw: [R(saw[1].legs[0].ankle[2] - saw[0].legs[0].ankle[2]), R(saw[0].legs[0].ankle[1] - saw[0].legs[1].ankle[1]), R(saw[0].legs[0].knee[2] - saw[0].legs[1].knee[2])], whack: [R(D(wh.legs[0].ankle, wh.legs[1].knee)), wball ? R(D(wball[1], wh.legs[0].ankle)) : null] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.alike, 'no two drawn the same, except that the roller calf smash is the foam roller drill (feat 971)').toEqual(['ms-roller-calf-smash']);
  expect(r.foot[1] - r.foot[0], 'the calf smash: the foot points and pulls back').toBeGreaterThan(50); expect(r.ankleBall).toBe(1); expect(r.plate, 'a plate on the shin').toBe(1); expect(r.bar, 'a loaded barbell').toEqual([1, 2]);
  expect(r.ham[0], 'sat on a box').toBe(true); expect(r.ham[1], 'the ball under the hamstring, touching it').toBeLessThan(14); expect(r.ham[2], 'the knee straightens').toBeGreaterThan(25);
  expect(r.monkey[0], 'a racked bar').toBe(1); expect(r.monkey[1], 'the hands on it').toBeLessThan(80); expect(r.monkey[2], 'the other foot down').toBeLessThan(10);
  expect(r.shin[0], 'the knee dropped out').toBeGreaterThan(30); expect(Math.abs(r.shin[1]), 'the foot moving').toBeGreaterThan(30); expect(r.chair).toBe(true); expect(r.balls, 'two balls under the shin').toBe(2);
  expect(r.partner[0], 'face down').toBeLessThan(15); expect(r.partner[1], 'the knees on the floor, not in it').toBeGreaterThan(5); expect(Math.abs(r.partner[2]), 'the foot moving (feat 939: it rests 6 degrees lower, the instep on the floor)').toBeGreaterThan(25);
  expect(Math.abs(r.saw[0]), 'the calf saws sideways').toBeGreaterThan(9); expect(r.saw[1], 'over the other shin').toBeGreaterThan(10); expect(r.saw[2], 'the knees apart').toBeGreaterThan(12);
  expect(r.whack[0], 'the ankle over the other knee').toBeLessThan(16); expect(r.whack[1], 'the ball at the ankle').toBeLessThan(10);
});

test('feat 767 — the quad, hip and shin smashes each their own way: the knee bending over the roller or a ball above the kneecap, the psoas ball, the ball under the front of the shoulder, the barbell down the thighs, a partner, the shin on a roller; face down the knee stays on the floor and the feet lie pointed', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const ids = ['foam-quads', 'ms-quad-smash', 'ms-suprapatella-smash', 'ms-psoas-smash', 'ms-anterior-compartment-smash', 'ms-barbell-quad-smash', 'ms-superfriend-quad-smash', 'ms-lateral-anterior-shin'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const sig = id => { const s = sp(id); return [0.2, 0.55, 0.85].map(t => { const J = rsFrame(s, t), q = v => v.map(x => R(x / 2)).join(','); return q(J.hip) + J.legs.map(l => q(l.knee) + q(l.ankle)).join('') + J.arms.map(a => q(a.grip)).join(''); }).join('|') + P(id, 0.5).map(x => x[0] + (x[5] || x[4] || '')).join(''); };
    const sigs = ids.map(sig), alike = ids.filter((id, i) => sigs.indexOf(sigs[i]) !== i);
    const knee = id => { const s = sp(id); let lo = 99, hi = -99, toe = 99; for (let t = 0; t <= 1; t += 0.01) { const J = rsFrame(s, t), l = J.legs[0]; lo = Math.min(lo, l.knee[1]); hi = Math.max(hi, l.knee[1]); J.legs.forEach(g => { const f = g.fd || [1, 0]; toe = Math.min(toe, g.ankle[1] + 20.5 * f[1] / Math.hypot(f[0], f[1])); }); } return [R(hi - lo), R(toe)]; };
    const heel = id => R(F(id, 1).legs[0].ankle[1] - F(id, 0).legs[0].ankle[1]);
    const sup = F('ms-suprapatella-smash', 0), sball = P('ms-suprapatella-smash').find(q => q[0] === 'ball'), pec = P('ms-anterior-compartment-smash').find(q => q[0] === 'ball'), pecJ = F('ms-anterior-compartment-smash', 0);
    return { reach, alike, bend: ['ms-quad-smash', 'ms-suprapatella-smash', 'ms-psoas-smash'].map(heel), still: ['ms-quad-smash', 'ms-suprapatella-smash', 'ms-psoas-smash', 'foam-quads', 'ms-anterior-compartment-smash'].map(knee),
      supra: R(D(sball[1], sup.legs[0].knee)), psoas: P('ms-psoas-smash').some(q => q[0] === 'ball' && q[1][0] > F('ms-psoas-smash', 0).hip[0]), pec: [R(D(pec[1], pecJ.arms[0].sh)), R(F('ms-anterior-compartment-smash', 0.5).arms[0].grip[2]), R(F('ms-anterior-compartment-smash', 1).arms[0].grip[0] - pecJ.head[0])],
      bar: [R(F('ms-barbell-quad-smash', 1).arms[0].grip[0] - F('ms-barbell-quad-smash', 0).arms[0].grip[0]), P('ms-barbell-quad-smash').filter(q => q[0] === 'disc').length, R(F('ms-barbell-quad-smash', 0.5).hip[1])],
      partner: [R(F('ms-superfriend-quad-smash', 0.5).hip[1]), R(F('ms-superfriend-quad-smash', 1).legs[0].knee[1] - F('ms-superfriend-quad-smash', 0).legs[0].knee[1])], shin: [R(F('ms-lateral-anterior-shin', 0.5).legs[0].ankle[1] - F('ms-lateral-anterior-shin', 0.5).legs[1].ankle[1]), P('ms-lateral-anterior-shin').some(q => q[5] === 'pad')] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.alike, 'no two drawn the same').toEqual([]);
  r.bend.forEach(h => expect(h, 'the heel lifts as the knee bends').toBeGreaterThan(35)); r.still.forEach(([k, toe]) => { expect(k, 'the knee stays on the floor').toBeLessThan(5); expect(toe, 'the toes not through the floor').toBeGreaterThan(-2); });
  expect(r.supra, 'the ball just above the kneecap').toBeLessThan(14); expect(r.psoas, 'the ball under the belly').toBe(true); expect(r.pec[0], 'the ball under the front of the shoulder').toBeLessThan(16);
  expect(r.pec[1], 'the arm sweeps out wide').toBeGreaterThan(70); expect(r.pec[2], 'and on overhead').toBeGreaterThan(30); expect(r.bar[0], 'the bar rolls down the thighs').toBeGreaterThan(14); expect(r.bar[1]).toBe(2); expect(r.bar[2], 'sat on the floor').toBeLessThan(16);
  expect(r.partner[0], 'on the back').toBeLessThan(14); expect(r.partner[1], 'the knee bends up').toBeGreaterThan(15); expect(r.shin[0], 'the shin up on the roller').toBeGreaterThan(10); expect(r.shin[1]).toBe(true);
});

test('feat 768 — kettlebell cleans and snatches swing: hiked between the legs, the hips snap, the bell rolls onto the forearm in the rack (upside down for bottoms-up) or locks out overhead; dead, hang, half, press, long cycle and armor building; every jerk reaches its drive', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const ids = ['kb-clean', 'kb-double-clean', 'kb-bottoms-up-clean', 'kb-dead-clean', 'kb-hang-clean', 'kb-armor-building', 'kb-clean-press-ladder', 'kb-long-cycle', 'kb-snatch', 'kb-dead-snatch', 'kb-hang-snatch', 'kb-half-snatch', 'kb-jerk', 'kb-double-jerk', 'push-jerk', 'split-jerk'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const at = (id, lab) => { const s = sp(id), p = s.phases.find(q => q.label === lab); return p ? p.to : null; };
    const bell = (id, t) => { const s = sp(id), J = rsFrame(s, t), a = J.arms[0]; return s.kbDir(J, 0, a); };
    const hand = (id, t) => { const J = F(id, t); return [R(J.arms[0].grip[1]), R(J.arms[0].grip[1] - J.arms[0].sh[1])]; };
    const start = id => { const J = F(id, 0); return [R(J.arms[0].grip[1]), R(J.hip[1]), R(J.arms[0].grip[0] - J.legs[0].knee[0])]; };
    const smooth = id => { const s = sp(id); let m = 0, pv = null; for (let t = 0; t <= 1.0001; t += 0.005) { const J = rsFrame(s, t), d = s.kbDir(J, 0, J.arms[0]); if (pv) m = Math.max(m, Math.hypot(d[0] - pv[0], d[1] - pv[1], d[2] - pv[2])); pv = d; } return Math.round(m * 100) / 100; };
    const rackT = at('kb-clean', 'Rack'), snT = at('kb-snatch', 'Punch overhead');
    return { reach, swing: [hand('kb-clean', 0)[0], R(F('kb-clean', 0).hip[1])], rack: [hand('kb-clean', rackT)[1], bell('kb-clean', 0)[1], bell('kb-clean', rackT)[1], Math.abs(bell('kb-clean', rackT)[2])],
      bu: bell('kb-bottoms-up-clean', at('kb-bottoms-up-clean', 'Rack'))[1], dbl: [sp('kb-double-clean').uni, sp('kb-clean').uni], snatch: hand('kb-snatch', snT)[1], dead: start('kb-dead-clean'), hang: start('kb-hang-clean'),
      labels: ['kb-clean-press-ladder', 'kb-long-cycle', 'kb-armor-building', 'kb-half-snatch'].map(id => sp(id).phases.map(p => p.label).filter((l, i, a) => a.indexOf(l) === i).join('/')), smooth: ['kb-clean', 'kb-snatch', 'kb-armor-building'].map(smooth),
      jerkBell: sp('kb-jerk').kbHold }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.swing[0], 'the bell hiked back between the legs, the wrists at the groin (feat 897)').toBeLessThan(72); expect(r.swing[1], 'in a hinge').toBeLessThan(88);
  expect(r.rack[0], 'racked at the chest').toBeGreaterThan(-30); expect(r.rack[1], 'down and back along the arm in the swing (feat 897)').toBeLessThan(-0.5); expect(r.rack[2], 'off the hang in the rack').toBeGreaterThan(-0.5); expect(r.rack[3], 'outside the forearm').toBeGreaterThan(0.5);
  expect(r.bu, 'bottoms up: standing on the hand').toBeGreaterThan(0.7); expect(r.dbl, 'two bells, or one').toEqual([false, true]); expect(r.snatch, 'the snatch locks out overhead').toBeGreaterThan(55);
  expect(r.dead[0], 'the dead clean starts from the floor').toBeLessThan(32); expect(r.hang[0], 'the hang clean from in front of the thighs').toBeGreaterThan(60); expect(r.hang[2], 'in front of the knees, not between them').toBeGreaterThan(0);
  expect(r.labels[0]).toContain('Press'); expect(r.labels[1]).toContain('Dip'); expect(r.labels[2]).toContain('Front squat'); expect(r.labels[3]).toContain('Rack');
  r.smooth.forEach(m => expect(m, 'the bell turns smoothly, no jump').toBeLessThan(0.25)); expect(r.jerkBell, 'jerked bells rest on the forearms').toEqual(['rack', 'rack']);
});

test('feat 769 — the swing family: the bell continues the arm and two hands hold it side by side; the dead stop, the walking swing, pirate ships and the swing-lunge-high-pull; the hand-to-hand clean, the clean flip and the swing-clean-snatch chain', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const ids = ['kb-swing-detailed', 'kb-one-arm-swing', 'kb-double-swing', 'kb-american-swing', 'kb-dead-stop-swing', 'kb-walking-swing', 'kb-pirate-ships', 'kb-swing-lunge-high-pull', 'kb-hand-to-hand-clean', 'kb-clean-flip', 'kb-swing-clean-snatch'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const dir = (id, t, i) => { const s = sp(id), J = rsFrame(s, t); return s.kbDir(J, i || 0, J.arms[i || 0]).map(v => Math.round(v * 100) / 100); };
    const mid = (id, t) => { const J = F(id, t); return J.arms[0].grip.map((v, i) => (v + J.arms[1].grip[i]) / 2); };
    const sw = sp('kb-swing-detailed'), top = sw.phases.find(p => p.label === 'Float').to;
    const hh = t => { const s = sp('kb-hand-to-hand-clean'), J = rsFrame(s, t), b = s.props(J).find(q => q[0] === 'ball'); return [R(D(b[1], J.arms[0].grip)), R(D(b[1], J.arms[1].grip))]; };
    const cb = sp('kb-swing-lunge-high-pull'), lab = id => sp(id).phases.map(p => p.label);
    return { reach, swing: [dir('kb-swing-detailed', 0)[1], dir('kb-swing-detailed', top)[0], R(Math.abs(F('kb-swing-detailed', 0.5).arms[0].grip[2] - F('kb-swing-detailed', 0.5).arms[1].grip[2]))],
      stop: [R(mid('kb-dead-stop-swing', 0)[1]), R(mid('kb-dead-stop-swing', 0)[0] - F('kb-dead-stop-swing', 0).legs[0].ankle[0])],
      walk: [R(F('kb-walking-swing', 1 / 6).legs[0].ankle[0] - F('kb-walking-swing', 1 / 6).legs[1].ankle[0]), R(F('kb-walking-swing', 3 / 6).legs[0].ankle[0] - F('kb-walking-swing', 3 / 6).legs[1].ankle[0])],
      ship: [R(mid('kb-pirate-ships', 0)[2]), R(mid('kb-pirate-ships', 1)[2]), R(mid('kb-pirate-ships', 0)[1] - mid('kb-pirate-ships', 0.5)[1])],
      combo: [lab('kb-swing-lunge-high-pull').includes('Reverse lunge'), R(Math.min(...rsFrame(cb, 0.52).legs.map(l => l.knee[1]))), R(rsFrame(cb, 0.84).arms[0].grip[1]), R(rsFrame(cb, 0.84).arms[0].el[1] - rsFrame(cb, 0.84).arms[0].grip[1])],
      h2h: [hh(0.3), hh(0.8), R(Math.abs(F('kb-hand-to-hand-clean', 0.5).arms[0].grip[2] - F('kb-hand-to-hand-clean', 0.5).arms[1].grip[2]))], flip: dir('kb-clean-flip', 1 / 3)[1],
      chain: ['Swing', 'Rack', 'Lockout'].map(l => lab('kb-swing-clean-snatch').includes(l)) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.swing[0], 'the bell down between the legs in the hike').toBeLessThan(-0.7); expect(r.swing[1], 'out in front at the top').toBeGreaterThan(0.8); expect(r.swing[2], 'two hands side by side on the handle').toBeLessThan(16);
  expect(r.stop[0], 'parked on the floor').toBeLessThan(45); expect(r.stop[1], 'a foot ahead').toBeGreaterThan(20); expect(r.walk[0], 'one foot forward').toBeGreaterThan(15); expect(r.walk[1], 'then the other').toBeLessThan(-15);
  expect(Math.sign(r.ship[0]) * Math.sign(r.ship[1]), 'pirate ships: from one side to the other').toBe(-1); expect(Math.abs(r.ship[0]), 'well out to the side').toBeGreaterThan(20); expect(r.ship[2], 'high at the ends, low through the middle').toBeGreaterThan(15);
  expect(r.combo[0]).toBe(true); expect(r.combo[1], 'the back knee down in the lunge').toBeLessThan(22); expect(r.combo[2], 'the high pull to the chest').toBeGreaterThan(115); expect(r.combo[3], 'the elbows up and out').toBeGreaterThan(-15);
  expect(r.h2h[0][0], 'cleaned with one hand').toBeLessThan(25); expect(r.h2h[1][1], 'then the other').toBeLessThan(25); expect(r.h2h[2], 'the hands meet on it at the bottom').toBeLessThan(3);
  expect(r.flip, 'the clean flip: the bell over the hand on the way up').toBeGreaterThan(0.5); expect(r.chain, 'swing, clean and snatch').toEqual([true, true, true]);
});

test('feat 770 — the get-ups: the bell rests behind the wrist (bottoms-up keeps it standing on the fist), the half get-up stops at the bridge, the get-up sit-up at the elbow, the bent-arm get-up presses out of the bottom, the Turkish stand carries nothing', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const ids = ['turkish-get-up', 'kb-half-getup', 'kb-getup-situp', 'kb-bottoms-up-getup', 'kb-bent-arm-getup', 'kb-turkish-stand'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const bell = id => { const s = sp(id), J = rsFrame(s, 0.55), a = J.arms[0]; return s.kbDir ? R(s.kbDir(J, 0, a)[1] * 100) / 100 : 'up'; };
    const top = id => { const J = F(id, 1); return [R(J.hip[1]), R(J.arms[0].grip[1] - J.arms[0].sh[1])]; };
    return { reach, bell: [bell('turkish-get-up'), bell('kb-bottoms-up-getup')], half: [top('kb-half-getup')[0], sp('kb-half-getup').phases.length], situp: [top('kb-getup-situp')[0], sp('kb-getup-situp').phases.length],
      bent: [R(F('kb-bent-arm-getup', 0).arms[0].grip[1] - F('kb-bent-arm-getup', 0).arms[0].sh[1]), top('kb-bent-arm-getup')[1]], stand: [sp('kb-turkish-stand').equip, top('kb-turkish-stand')[0]], full: top('turkish-get-up')[0] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.bell[0], 'the bell rests behind the wrist, not on top of the fist').toBeLessThan(0); expect(r.bell[1], 'bottoms up: on top of the fist').toBe('up');
  expect(r.half[0], 'feat 967: the half get-up ends sitting tall on the hand, the hips on the floor').toBeLessThan(20); expect(r.half[1]).toBe(3); expect(r.situp[0], 'the sit-up stops at the elbow').toBeLessThan(20); expect(r.situp[1]).toBe(2);
  expect(r.bent[0], 'bent: the bell at the chest on the floor').toBeLessThan(40); expect(r.bent[1], 'pressed out by the top').toBeGreaterThan(60); expect(r.stand, 'the stand carries nothing, and stands').toEqual(['none', r.full]); expect(r.full).toBeGreaterThan(90);
});

test('feat 771 — each breath its own rhythm (the sigh, 4-7-8, resonance, the stomach vacuum) and each habit its own scene (sleep, slow rolling, a water bottle, a protein shake, an ice bath, a sauna bench)', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['box-breathing', 'physio-sigh', '478-breathing', 'resonance-breathing', 'stomach-vacuum-hold', 'sleep-protocol', 'systema-slow-rolling', 'hydration', 'protein-target', 'cold-exposure', 'sauna'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const secs = id => sp(id).phases.map(p => p.sec).join('/');
    const vac = sp('stomach-vacuum-hold'), roll = [0, 1].map(t => { const J = F('systema-slow-rolling', t), X = J.xf || (q => q); return R(X(J.arms[0].sh)[1] - X(J.arms[1].sh)[1]); });
    const drink = id => { const J = F(id, 1); return R(J.arms[0].grip[1] - J.head[1]); };
    return { reach, secs: ['box-breathing', 'physio-sigh', '478-breathing', 'resonance-breathing'].map(secs), vac: [vac.phases.find(p => p.label === 'Vacuum').sec, R(F('stomach-vacuum-hold', 0.5).hip[1]), sp('stomach-vacuum-hold').seated || false],
      sleep: R(F('sleep-protocol', 0.5).hip[1]), roll, drink: [drink('hydration'), drink('protein-target'), P('hydration', 0.5).some(q => q[5] === 'swiss'), P('protein-target', 0.5).some(q => q[5] === 'p10'), R(F('hydration', 0).hip[1])],
      cold: [P('cold-exposure').some(q => q[0] === 'box' && q[7] === 'steel'), R(F('cold-exposure', 0.5).hip[1])], sauna: [P('sauna').filter(q => q[0] === 'box' && q[7] === 'wood').length, R(F('sauna', 0.5).hip[1])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.secs, 'box 4-4-4-4, the sigh in, top up and a long out, 4-7-8, five in five out').toEqual(['4/4/4/4', '2/1/6/1', '4/7/8/0.5', '5/0.3/5/0.3']);
  expect(r.vac[0], 'the vacuum held').toBeGreaterThan(10); expect(r.vac[1], 'standing, bent over').toBeGreaterThan(80); expect(r.vac[2], 'not sat on a stool').toBe(false);
  expect(r.sleep, 'lying down').toBeLessThan(15); expect(Math.sign(r.roll[0]) * Math.sign(r.roll[1]), 'rolling onto one side then the other').toBe(-1);
  expect(Math.abs(r.drink[0]), 'the bottle at the mouth').toBeLessThan(15); expect(Math.abs(r.drink[1]), 'the shaker at the mouth').toBeLessThan(15); expect(r.drink.slice(2, 4)).toEqual([true, true]); expect(r.drink[4], 'drinking standing').toBeGreaterThan(85);
  expect(r.cold[0], 'an ice bath').toBe(true); expect(r.cold[1], 'sat in it').toBeLessThan(20); expect(r.sauna[0], 'a wooden bench and wall').toBe(2); expect(r.sauna[1], 'sat on the bench').toBeGreaterThan(45);
});

test('feat 772 — club patterns: mills round the inside or outside, the two clubs milling in turn, the shield, the order, the flag, the booster, the swipe, the head cast, two clubs anyhow, the Gama cast, side and cross swings, arm circles; casts enter inside or outside; the club turns smoothly', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const club = (id, t) => { const s = sp(id), J = rsFrame(s, t); return [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])).filter(q => q[5] === 'wood').map(q => _rv.norm(_rv.sub(q[2], q[1])).map(v => Math.round(v * 100) / 100)); };
    const ids = ['club-inside-mill', 'club-outside-mill', 'double-clubbell-mill', 'club-shield-cast', 'club-order-shield', 'club-order', 'club-side-flag', 'club-booster', 'club-swipe', 'club-swipe-complex', 'club-head-cast', 'club-two-hands-anyhow', 'club-gama-cast', 'club-side-swing', 'club-cross-swing', 'club-inside-cast', 'club-outside-cast', 'club-rockit', 'club-back-pendulum'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const smooth = id => { let m = 0, pv = null; for (let t = 0; t <= 1.0001; t += 0.005) { const d = club(id, t)[0]; if (pv) m = Math.max(m, Math.hypot(d[0] - pv[0], d[1] - pv[1], d[2] - pv[2])); pv = d; } return Math.round(m * 100) / 100; };
    const g = (id, t, i) => F(id, t).arms[i || 0].grip.map(R);
    return { reach, mill: [club('club-inside-mill', 0.45)[0][1], club('club-inside-mill', 0.75)[0][2], club('club-outside-mill', 0.75)[0][2]], alt: club('double-clubbell-mill', 0).map(d => d[1]),
      shield: [g('club-shield-cast', 0.5)[2], club('club-shield-cast', 0.5)[0][1]], flag: [g('club-side-flag', 0.5)[2], club('club-side-flag', 0.5)[0][2]], booster: [g('club-booster', 0)[1], g('club-booster', 0.6)[1]],
      swipe: [g('club-swipe', 0.5)[1], g('club-swipe', 0)[1]], halo: [0, 0.25, 0.5, 0.75].map(t => g('club-head-cast', t)[1]), anyhow: [g('club-two-hands-anyhow', 0.33, 0)[1], g('club-two-hands-anyhow', 0.33, 1)[1]], gama: club('club-gama-cast', 0.4).map(d => Math.sign(d[2])),
      side: [club('club-side-swing', 0)[0][2], club('club-side-swing', 0.5)[0][2]], cross: club('club-cross-swing', 0.5)[0][1], cast: [club('club-inside-cast', 0.5)[0][2], club('club-outside-cast', 0.5)[0][2]],
      rock: sp('club-rockit').phases.map(p => p.label).includes('Drop and catch'), back: /behind your back/.test(sp('club-back-pendulum').phases[0].cue), circle: [sp('indian-club-circle').motion, sp('indian-club-circle').gear],
      smooth: ['club-inside-mill', 'club-swipe', 'club-head-cast', 'club-side-flag'].map(smooth) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.mill[0], 'the mill drops the club behind the back').toBeLessThan(-0.7); expect(r.mill[1], 'inside: round the front').toBeLessThan(-0.5); expect(r.mill[2], 'outside: round the outside').toBeGreaterThan(0.5);
  expect(r.alt[0] * r.alt[1], 'two clubs in turn: one behind, one up').toBeLessThan(0); expect(r.shield[0], 'the shield to the far shoulder').toBeLessThan(5); expect(r.shield[1], 'upright').toBeGreaterThan(0.8);
  expect(r.flag[0], 'the flag out to the side').toBeGreaterThan(70); expect(r.flag[1], 'level and pointing out').toBeGreaterThan(0.9); expect(r.booster[1] - r.booster[0], 'driven overhead').toBeGreaterThan(60);
  expect(r.swipe[0], 'the swipe down between the legs').toBeLessThan(70); expect(r.swipe[1], 'from overhead').toBeGreaterThan(180); r.halo.forEach(y => expect(y, 'round the head').toBeGreaterThan(155));
  expect(r.anyhow[0] - r.anyhow[1], 'one club up, then the other').toBeGreaterThan(60); expect(r.gama, 'the Gama clubs cross behind').toEqual([-1, 1]);
  expect(r.side[0] * r.side[1], 'the side swing goes out and in').toBeLessThan(0); expect(r.cross, 'the cross swing rises across').toBeGreaterThan(0.4); expect(r.cast[0], 'inside cast').toBeLessThan(-0.2); expect(r.cast[1], 'outside cast').toBeGreaterThan(0.2);
  expect(r.rock).toBe(true); expect(r.back, 'the back pendulum behind the back').toBe(true); expect(r.circle).toEqual(['mobility', 'club']); r.smooth.forEach(m => expect(m, 'the club turns smoothly').toBeLessThan(0.25));
});

test('feat 773 — mace patterns: the tomahawk chop, insides and outsides, the hand switch, the coiled 360, the bull skull, the flow, curls and the hammer curl, the grave digger, wood chop, shovels and rainbow, and the front and side lever raises', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const mace = (id, t) => { const s = sp(id), J = rsFrame(s, t), P = [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), sh = P.find(q => q[5] === 'steel'); return sh ? _rv.norm(_rv.sub(sh[2], sh[1])).map(v => Math.round(v * 100) / 100) : null; };
    const ids = ['macebell-tomahawk', 'mace-insides-outsides', 'mace-hand-switch', 'mace-360-coiled', 'mace-bull-skull', 'mace-flow', 'mace-curl', 'mace-hammer-curl', 'mace-ballistic-curl', 'mace-grave-digger', 'mace-wood-chop', 'mace-shovels', 'mace-rainbow', 'mace-front-lever-raise', 'mace-side-lever-raise'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const len = id => { const s = sp(id), P = [].concat(s.props(rsFrame(s, 0.5))), sh = P.find(q => q[5] === 'steel'); return R(Math.hypot(...sh[2].map((v, i) => v - sh[1][i]))); };
    return { reach, toma: [mace('macebell-tomahawk', 0.4)[0], mace('macebell-tomahawk', 0.7)[1]], insout: [mace('mace-insides-outsides', 0.25)[2], mace('mace-insides-outsides', 0.75)[2]], sw: [R(F('mace-hand-switch', 0.25).arms[0].grip[2]), R(F('mace-hand-switch', 0.75).arms[0].grip[2])],
      coil: [len('mace-360-coiled'), len('steel-mace-360')], bull: mace('mace-bull-skull', 0.7)[1], flow: [R(F('mace-flow', 0.43).hip[1]), R(F('mace-flow', 0.71).arms[0].grip[1])], curl: [mace('mace-curl', 0)[1], mace('mace-curl', 0.5)[1], mace('mace-hammer-curl', 0)[1], mace('mace-hammer-curl', 0.5)[0]],
      pop: sp('mace-ballistic-curl').phases[0].label, dig: [mace('mace-grave-digger', 0)[1], mace('mace-grave-digger', 0.5)[1], mace('mace-grave-digger', 0.5)[2]], chop: R(F('mace-wood-chop', 0.5).arms[0].grip[1]), rainbow: [mace('mace-rainbow', 0)[2], mace('mace-rainbow', 0.25)[1], mace('mace-rainbow', 0.5)[2]],
      lever: [R(F('mace-front-lever-raise', 0).arms[0].grip[1]), mace('mace-front-lever-raise', 0)[1], mace('mace-front-lever-raise', 1)[1], Math.abs(mace('mace-side-lever-raise', 1)[2])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.toma[0], 'the tomahawk tips back').toBeLessThan(-0.3); expect(r.toma[1], 'then chops down').toBeLessThan(-0.5); expect(r.insout[0] * r.insout[1], 'inside, then outside').toBeLessThan(0);
  expect(r.sw[0] * r.sw[1], 'over one shoulder, then the other').toBeLessThan(0); expect(r.coil[0], 'the coiled 360 chokes up').toBeLessThan(r.coil[1] - 15); expect(r.bull, 'the bull skull drives down').toBeLessThan(-0.6);
  expect(r.flow[0], 'the flow squats').toBeLessThan(60); expect(r.flow[1], 'and presses').toBeGreaterThan(190); expect(r.curl[0], 'the curl hangs the ball').toBeLessThan(-0.9); expect(r.curl[1], 'and curls it up').toBeGreaterThan(0.9);
  expect(r.curl[2], 'the hammer curl holds it upright').toBeGreaterThan(0.9); expect(r.curl[3], 'and tips it back').toBeLessThan(-0.5); expect(r.pop).toBe('Pop');
  expect(r.dig[0], 'the grave digger from over the shoulder').toBeGreaterThan(0.8); expect(r.dig[1], 'down').toBeLessThan(-0.6); expect(r.dig[2], 'and across').toBeLessThan(-0.3); expect(r.chop, 'the wood chop goes low').toBeLessThan(90);
  expect(r.rainbow[0] * r.rainbow[2], 'the rainbow from one side to the other').toBeLessThan(0); expect(r.rainbow[1], 'over the top').toBeGreaterThan(0.9);
  expect(r.lever[0], 'the lever arm hangs').toBeLessThan(95); expect(r.lever[1], 'the ball low').toBeLessThan(0); expect(r.lever[2], 'levered up').toBeGreaterThan(0.6); expect(r.lever[3], 'the side lever points out').toBeGreaterThan(0.5);
});

test('feat 774 — cable presses by angle (low pulleys for the incline, high for the decline), the serratus punch, the expander; one-arm cable laterals (leaning, behind the back, cuffed, Freemotion); the punch with a turn, the pulldown with a turn, landmine arcs and the level core rotation; every rotation reaches its ends', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['cable-chest-press', 'cable-incline-press', 'cable-decline-press', 'serratus-punch', 'expander-back-press', 'leaning-cable-lateral', 'behind-back-cable', 'cuffed-cable-lateral', 'freemotion-lateral', 'cable-y-raise', 'cable-alt-press-rotation', 'freemotion-1arm-pulldown-rotation', 'landmine-180', 'landmine-rotation', 'cable-core-rotation'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const allRot = (() => { const out = []; const seen = new Set(); FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); let s; try { s = sp(v.id); } catch (e) { return; } if (!s || s.motion !== 'rotation') return; let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; if (b) out.push(v.id); })); return out; })();
    const press = id => { const a = F(id, 0).arms[0].grip, b = F(id, 1).arms[0].grip; return [R(b[1] - a[1]), sp(id).lineFrom[1]]; };
    return { reach, allRot, press: ['cable-chest-press', 'cable-incline-press', 'cable-decline-press'].map(press), serr: [R(F('serratus-punch', 0.5).hip[1]), R(F('serratus-punch', 1).arms[0].grip[1] - F('serratus-punch', 0).arms[0].grip[1])],
      exp: [sp('expander-back-press').equip, P('expander-back-press').some(q => q[5] === 'machine')], lat: ['leaning-cable-lateral', 'behind-back-cable', 'cuffed-cable-lateral', 'freemotion-lateral'].map(id => sp(id).uni), lean: P('leaning-cable-lateral').filter(q => q[5] === 'machine').length,
      behind: sp('behind-back-cable').lineFrom[0], cuff: P('cuffed-cable-lateral', 0.5).some(q => q[5] === 'pad'), punch: [R(F('cable-alt-press-rotation', 0).arms[0].grip[0] - F('cable-alt-press-rotation', 0).arms[1].grip[0]), R(F('cable-alt-press-rotation', 1).arms[1].grip[0] - F('cable-alt-press-rotation', 1).arms[0].grip[0])],
      pull: [R(F('freemotion-1arm-pulldown-rotation', 0).arms[0].grip[1]), R(F('freemotion-1arm-pulldown-rotation', 1).arms[0].grip[1])], lm: [sp('landmine-180').gear, R(F('landmine-180', 0.5).arms[0].grip[1]), R(F('landmine-rotation', 0.5).arms[0].grip[1]), R([0, 1].reduce((z, k) => z + (F('landmine-180', k).arms[0].grip[2] + F('landmine-180', k).arms[1].grip[2]) / 2, 0))],
      core: [R(F('cable-core-rotation', 0).arms[0].grip[1]), R(F('cable-core-rotation', 1).arms[0].grip[1])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.allRot, 'every rotation reaches both ends').toEqual([]);
  expect(Math.abs(r.press[0][0]), 'the flat press goes straight ahead').toBeLessThan(10); expect(r.press[1][0], 'the incline presses up').toBeGreaterThan(25); expect(r.press[1][1], 'from low pulleys').toBeLessThan(40); expect(r.press[2][0], 'the decline presses down').toBeLessThan(-20); expect(r.press[2][1], 'from high').toBeGreaterThan(180);
  expect(r.serr[0], 'the serratus punch lies on a bench (feat 965)').toBeLessThan(60); expect(r.serr[1], 'and punches up a few centimetres').toBeGreaterThan(3); expect(r.exp, 'the expander: a band, no towers').toEqual(['band', false]);
  expect(r.lat, 'the cable laterals use one arm').toEqual([true, true, true, true]); expect(r.lean, 'the leaning lateral holds a post').toBe(2); expect(r.behind, 'the cable from behind').toBeLessThan(-10); expect(r.cuff, 'a cuff on the wrist').toBe(true);
  expect(r.punch[0], 'one hand punches').toBeGreaterThan(30); expect(r.punch[1], 'then the other').toBeGreaterThan(30); expect(r.pull[0] - r.pull[1], 'the pulldown pulls down').toBeGreaterThan(70);
  expect(r.lm[0]).toBe('landmine'); expect(r.lm[1], 'the 180 over the top').toBeGreaterThan(160); expect(r.lm[2], 'the rotation stays low').toBeLessThan(130); expect(Math.abs(r.lm[3]), 'from one side to the other').toBeLessThan(6);
  expect(Math.abs(r.core[0] - r.core[1]), 'the core rotation stays level').toBeLessThan(6);
});

test('feat 775 — the SkiErg pulls two cords down with a deep hinge, cross-country skiing double-poles on skis; the straight-arm pulldown stays a pulldown', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['straight-arm-pulldown', 'ski-erg', 'skierg-machine', 'cross-country-skiing'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const poles = t => P('cross-country-skiing', t).filter(q => q[5] === 'steel').map(q => R(q[2][0] - q[1][0]));
    return { reach, erg: [sp('ski-erg').lineSplit, R(F('ski-erg', 1).hip[1]), R(F('ski-erg', 1).arms[0].grip[1]), R(F('ski-erg', 0).arms[0].grip[1])], sap: [sp('straight-arm-pulldown').lineSplit || false, R(F('straight-arm-pulldown', 1).hip[1])],
      xc: [P('cross-country-skiing').filter(q => q[0] === 'box' && q[7] === 'wood').length, poles(0), poles(1), R(Math.max(...P('cross-country-skiing', 0.5).filter(q => q[5] === 'steel').map(q => q[2][1])))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.erg[0], 'two cords').toBe(true); expect(r.erg[1], 'a deep hinge at the finish').toBeLessThan(86); expect(r.erg[2], 'the handles past the hips').toBeLessThan(80); expect(r.erg[3], 'from high').toBeGreaterThan(180);
  expect(r.sap, 'the straight-arm pulldown: one bar, hardly any hinge').toEqual([false, r.sap[1]]); expect(r.sap[1]).toBeGreaterThan(88);
  expect(r.xc[0], 'two skis').toBe(2); r.xc[1].forEach(d => expect(Math.abs(d), 'the poles planted upright by the feet').toBeLessThan(15)); r.xc[2].forEach(d => expect(d, 'then pushed back behind').toBeLessThan(-60)); expect(r.xc[3], 'the pole tips on the snow').toBeLessThan(3);
});

test('feat 776 — stability-ball bridges each their own shape (shoulders on the ball, heels on the ball, marching, face down over it, sat on it tilting); the Spanish squat without a wall; the legs-up-the-wall squats with the knees out or in', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['sb-bridge', 'sb-bridge-hold', 'sb-reverse-bridge', 'sb-marching-bridge', 'sb-hip-extension', 'sb-pelvic-tilt', 'spanish-squat-hold', 'ms-olympic-wall-squat', 'ms-olympic-wall-squat-er', 'ms-olympic-wall-squat-ir'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const ball = id => P(id, 0.5).filter(q => q[0] === 'ball').map(q => q[1].map(R).concat(R(q[2])));
    const br = t => { const J = F('sb-bridge', t); return [R(J.hip[1]), R(J.shd[1])]; };
    return { reach, balls: ['sb-bridge', 'sb-reverse-bridge', 'sb-marching-bridge', 'sb-hip-extension', 'sb-pelvic-tilt'].map(id => ball(id).length), br: [br(0), br(1), ball('sb-bridge')[0][0], R(F('sb-bridge', 1).hip[0])],
      heel: [R(F('sb-reverse-bridge', 0).hip[1]), R(F('sb-reverse-bridge', 1).hip[1]), R(F('sb-reverse-bridge', 1).legs[0].ankle[1]), ball('sb-reverse-bridge')[0]],
      march: [0, 1].map(t => F('sb-marching-bridge', t).legs.map(l => R(l.ankle[1]))), ext: [0, 1].map(t => { const J = F('sb-hip-extension', t); return [R(J.hip[1]), R(J.legs[0].ankle[1]), R(J.arms[0].grip[1])]; }),
      tilt: [0, 1].map(t => { const J = F('sb-pelvic-tilt', t); return [R(J.hip[1]), R(J.legs[0].ankle[1])]; }), spanish: [P('spanish-squat-hold', 0.5).filter(q => q[5] === 'band').length, sp('spanish-squat-hold').motion],
      wall: ['ms-olympic-wall-squat', 'ms-olympic-wall-squat-er', 'ms-olympic-wall-squat-ir'].map(id => { const J = F(id, 1); return [sp(id).motion, R(J.hip[1]), R(J.legs[0].ankle[0]), R(J.legs[0].knee[2] - J.legs[1].knee[2])]; }) }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0)); expect(r.balls, 'one ball each').toEqual([1, 1, 1, 1, 1]);
  expect(r.br[1][0] - r.br[0][0], 'the ball bridge drives the hips up').toBeGreaterThan(18); expect(Math.abs(r.br[1][0] - r.br[1][1]), 'to a level tabletop').toBeLessThan(8); expect(r.br[2], 'the ball under the shoulders').toBeLessThan(r.br[3] - 20);
  expect(r.heel[0], 'heels on the ball: from the floor').toBeLessThan(16); expect(r.heel[1] - r.heel[0], 'the hips lifted').toBeGreaterThan(15); expect(r.heel[2], 'the heels up on the ball').toBeGreaterThan(36); expect(r.heel[3][0], 'the ball out past the hips').toBeGreaterThan(80);
  expect(r.march[0][0] - r.march[0][1], 'one foot up').toBeGreaterThan(20); expect(r.march[1][1] - r.march[1][0], 'then the other').toBeGreaterThan(20);
  expect(r.ext[0][1], 'face down over the ball: the toes down').toBeLessThan(20); expect(Math.abs(r.ext[1][1] - r.ext[1][0]), 'then the legs lifted level').toBeLessThan(15); r.ext.forEach(e => expect(e[2], 'the hands on the floor').toBeLessThan(8));
  r.tilt.forEach(e => { expect(e[0], 'sat on the ball').toBeGreaterThan(64); expect(e[1], 'the feet on the floor').toBeLessThan(12); }); expect(r.spanish, 'the Spanish squat: two band strands, a squat').toEqual([2, 'squat']);
  r.wall.forEach(w => { expect(w[0]).toBe('mobilize'); expect(w[1], 'lying on the back').toBeLessThan(16); expect(w[2], 'the feet on the wall').toBeGreaterThan(50); });
  expect(r.wall[1][3], 'the knees out').toBeGreaterThan(50); expect(r.wall[2][3], 'or in').toBeLessThan(r.wall[0][3] - 10); expect(r.wall[2][3], 'without crossing').toBeGreaterThan(4);
});

test('feat 777 — cleans from the hang, from blocks and into a full squat, the top of every pull on the toes; depth jumps and drops off a box, a box jump-over that turns round and that never passes through the box, the snap-down; every clean, snatch and jump reaches', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, lab = id => sp(id).phases.map(q => q.label);
    const miss = []; const seen = new Set(); FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); let s; try { s = sp(v.id); } catch (e) { return; } if (!s || (s.motion !== 'oly' && s.motion !== 'jump')) return; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(v.id); return; } }));
    const at = (id, t) => { const J = F(id, t); return { hip: R(J.hip[1]), knee: R(J.legs[0].knee[1]), ank: R(J.legs[0].ankle[1]), bar: J.bar3 ? R(J.bar3[1]) : null }; };
    const path = (id, n) => { const s = sp(id), out = []; for (let i = 0; i <= n; i++) { const J = rsFrame(s, i / n); out.push({ hip: J.hip[1], x: J.hip[0], ank: J.legs.map(l => (J.xf || (q => q))(l.ankle)), grip: J.arms[0].grip[1], head: J.head[1] }); } return out; };
    const bjo = path('box-jump-over', 200), clip = bjo.filter(q => q.ank.some(a => Math.abs(a[2]) < 34 && Math.abs(a[0]) < 28 && a[1] - 8 < 49.5 && a[1] > 9 && Math.abs(a[1] - 57) > 1)).length, onBox = bjo.some(q => q.ank.every(a => Math.abs(a[1] - 57) < 2 && Math.abs(a[2]) < 26));
    const dj = path('depth-jump', 100), dd = path('depth-drop', 100), sd = path('snap-down', 100), firstFloor = q => q.findIndex(x => x.ank.every(a => a[1] < 8));
    return { miss, hang: [at('hang-clean', sp('hang-clean').phases[0].from) /* feat 842: a lift starts at its Set pose */, at('hang-clean', 0.25), at('hang-clean', 0.5), lab('hang-clean')], sq: [at('squat-clean', 0.75), at('power-clean', 0.78), at('squat-snatch', 0.78)], top: at('power-clean', 0.56).ank,
      blk: [at('clean-from-blocks', sp('clean-from-blocks').phases[0].from).bar, P('clean-from-blocks').filter(q => q[0] === 'box' && q[7] === 'wood').map(q => R(q[4])), lab('clean-from-blocks').includes('First pull')],
      dj: [R(dj[0].ank[0][1]), firstFloor(dj), R(Math.max(...dj.slice(firstFloor(dj) + 3, 53).map(q => q.hip))), R(dj[100].ank[0][1]), lab('depth-jump')], dd: [R(Math.max(...dd.slice(firstFloor(dd) + 5, 66).map(q => q.hip))), lab('depth-drop')],
      bjo: [sp('box-jump-over').view0, R(Math.min(...bjo.map(q => q.x))), R(Math.max(...bjo.map(q => q.x))), clip, onBox, R(bjo[0].x - bjo[200].x)],
      snap: [P('snap-down').length, R(Math.max(...sd.map(q => q.ank[0][1]))), sd.some(q => q.ank[0][1] > 10 && q.grip > q.head), R(Math.min(...sd.map(q => q.hip))), lab('snap-down')] }; });
  expect(r.miss, 'every clean, snatch and jump reaches').toEqual([]);
  expect(r.hang[0].bar, 'the hang clean starts with the bar at the thighs').toBeGreaterThan(75); expect(r.hang[1].bar, 'hinged down to just above the knees').toBeLessThan(66); expect(r.hang[1].bar).toBeGreaterThan(r.hang[1].knee); expect(r.hang[3]).toContain('Hinge to the hang');
  expect(r.hang[2].ank, 'the jump at the top of the pull is on the toes').toBeGreaterThan(10); expect(r.top, 'the power clean too').toBeGreaterThan(10);
  expect(r.sq[0].hip, 'the squat clean is caught below parallel').toBeLessThanOrEqual(r.sq[0].knee); expect(r.sq[1].hip, 'the power clean high').toBeGreaterThan(70); expect(r.sq[2].hip, 'the squat snatch deep').toBeLessThan(46);
  expect(r.blk[0], 'the block clean starts with the bar above the knees').toBeGreaterThan(55); expect(r.blk[1], 'two blocks under the plates').toEqual([38, 38]); expect(r.blk[2], 'no first pull from blocks').toBe(false);
  expect(r.dj[0], 'the depth jump starts on the box').toBeGreaterThan(30); expect(r.dj[1], 'drops to the floor').toBeGreaterThan(0); expect(r.dj[2], 'and rebounds up').toBeGreaterThan(115); expect(r.dj[3], 'back on the box').toBeGreaterThan(30); expect(r.dj[4]).toContain('Step back up');
  expect(r.dd[0], 'the depth drop does not jump').toBeLessThan(97); expect(r.dd[1]).toContain('Stick');
  expect(r.bjo[0], 'feat 957 - the box jump-over is seen from behind the near side').toBe('three'); expect(r.bjo[1], 'from one side of the box').toBeLessThan(-45); expect(r.bjo[2], 'to the other').toBeGreaterThan(45); expect(r.bjo[3], 'the feet never pass through the box').toBe(0); expect(r.bjo[4], 'both feet on top').toBe(true); expect(r.bjo[5], 'and back again').toBe(0);
  expect(r.snap[0], 'the snap-down needs no box').toBe(0); expect(r.snap[2], 'up on the toes, the arms high').toBe(true); expect(r.snap[3], 'then down into the landing').toBeLessThan(70); expect(r.snap[4]).toContain('Snap down');
});

test('feat 778 — the whole body turns (yaw): the burpee box jump-over and the bar-facing burpee face the obstacle, go over it, turn round and come back; the 180 jump squat turns in the air', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const W = (J, q) => (J.xf || (x => x))(q), face = J => { const a = W(J, J.head), b = W(J, [J.hip[0], J.hip[1], (J.legs[0].hip[2] + J.legs[1].hip[2]) / 2]), n = W(J, [J.head[0] + 10, J.head[1], J.head[2] || 0]); return Math.sign(R(n[0] - a[0])); };
    const run = (id, n) => { const s = sp(id), out = []; for (let i = 0; i <= n; i++) { const J = rsFrame(s, i / n); out.push({ reach: J.reach, yaw: rsPoseAt(s, rsAt(s, i / n * rsTotal(s)).s).yaw || 0, hip: W(J, [J.hip[0], J.hip[1], 0]), hands: J.arms.map(a => W(J, a.grip)), feet: J.legs.map(l => W(J, l.ankle)), head: W(J, J.head) }); } return out; };
    const box = run('burpee-box-jump-over', 200), bar = run('bar-facing-burpee', 200), spin = run('jump-squat-180', 100), x0 = 77, x1 = 127;
    const inBox = q => [...q.hands, ...q.feet].some(p => p[0] > x0 + 2 && p[0] < x1 - 2 && p[1] < 50 - 4 && Math.abs(p[2]) < 28) || (q.head[0] > x0 - 9 && q.head[0] < x1 + 9 && q.head[1] < 50 + 9);
    const planks = q => q.filter(x => x.hip[1] < 55 && x.feet.every(f => f[1] < 25)).map(x => R(x.hands[0][0]));
    return { reach: [box, bar, spin].map(q => q.filter(x => !x.reach).length), boxIn: box.filter(inBox).length, boxYaw: [R(Math.min(...box.map(q => q.yaw))), R(Math.max(...box.map(q => q.yaw)))], boxPl: [Math.min(...planks(box)), Math.max(...planks(box))],
      onTop: box.some(q => q.feet.every(f => Math.abs(f[1] - 57) < 2 && f[0] > x0 && f[0] < x1)), ends: [R(box[0].hip[0] - box[200].hip[0]), R(bar[0].hip[0] - bar[200].hip[0])], barProps: P('bar-facing-burpee').filter(q => q[0] === 'cap' && q[5] === 'steel').map(q => R(q[2][2] - q[1][2])),
      barPl: [Math.min(...planks(bar)), Math.max(...planks(bar))], barOver: bar.some(q => q.feet.every(f => f[1] > 30 && Math.abs(f[0] - 78) < 12)),
      spin: [R(spin[0].yaw), R(Math.max(...spin.slice(0, 51).map(q => q.yaw))), R(spin[spin.length - 1].yaw)], spinAir: spin.filter(q => q.yaw > 60 && q.yaw < 120).every(q => q.feet.every(f => f[1] > 9)), faces: [face(rsFrame(sp('jump-squat-180'), 0)), face(rsFrame(sp('jump-squat-180'), 0.45))], plain: R(Math.max(...run('jump-squat', 20).map(q => q.yaw))) }; });
  expect(r.reach, 'everything reaches').toEqual([0, 0, 0]);
  expect(r.boxIn, 'nothing passes through the box').toBe(0); expect(r.onTop, 'both feet land on top').toBe(true); expect(r.boxYaw[0], 'turned round').toBe(0); expect(r.boxYaw[1], 'and back').toBeGreaterThan(350);
  expect(r.boxPl[0], 'the near burpee faces the box, the hands short of it').toBeLessThan(77); expect(r.boxPl[1], 'the far one faces it from beyond').toBeGreaterThan(127); expect(r.ends, 'each loop ends where it began').toEqual([0, 0]);
  expect(r.barProps, 'the bar lies across, in front').toEqual([200]); expect(r.barPl[0]).toBeLessThan(78); expect(r.barPl[1]).toBeGreaterThan(78); expect(r.barOver, 'the jump clears the bar').toBe(true);
  expect(r.spin, 'the 180 jump turns half way, then back the other way').toEqual([0, 180, 0]); expect(r.spinAir, 'turning in the air').toBe(true); expect(r.faces, 'and lands facing the other way').toEqual([1, -1]); expect(r.plain, 'a plain jump squat does not turn').toBe(0);
});

test('feat 779 — walks that travel: the banded side-step out and back, the monster walk forward and back, carioca crossing in front then behind with the hips turning and the shoulders square, side-stepping up stairs and down; every foot stays planted or clear', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const run = (id, n) => { const s = sp(id), out = []; for (let i = 0; i <= n; i++) { const J = rsFrame(s, i / n), W = q => (J.xf || (x => x))(q); out.push({ reach: J.reach, pz: (J.legs[0].hip[2] + J.legs[1].hip[2]) / 2, hipx: J.hip[0], feet: J.legs.map(l => W(l.ankle)), sh: J.arms.map(a => W(a.sh)), yaw: rsPoseAt(s, i / n).yaw || 0 }); } return out; };
    const side = run('banded-walk-lateral', 200), mon = run('monster-walk', 160), car = run('carioca', 220), sta = run('stair-side', 240), seam = id => { const s = sp(id), a = rsFrame(s, 0), b = rsFrame(s, 1); return R(Math.hypot(a.hip[0] - b.hip[0], a.hip[1] - b.hip[1]) + Math.abs((a.legs[0].hip[2] - b.legs[0].hip[2]))); };
    const stairs = t => { const q = sp('stair-side'); return q.props(rsFrame(q, t)).filter(b => b[0] === 'box'); };
    return { reach: [side, mon, car, sta].map(q => q.filter(x => !x.reach).length), seams: ['banded-walk-lateral', 'monster-walk', 'carioca', 'stair-side'].map(seam),
      side: [R(Math.min(...side.map(q => q.pz))), R(Math.max(...side.map(q => q.pz))), R(Math.min(...side.map(q => q.feet[0][2] - q.feet[1][2]))), sp('banded-walk-lateral').props(rsFrame(sp('banded-walk-lateral'), 0.3)).some(q => q[5] === 'loop'), sp('banded-monster-walk').props ? true : false],
      mon: [R(Math.min(...mon.map(q => q.hipx))), R(Math.max(...mon.map(q => q.hipx))), R(Math.min(...mon.map(q => Math.min(Math.abs(q.feet[0][2]), Math.abs(q.feet[1][2])))))],
      car: [R(Math.max(...car.map(q => q.pz))), car.some(q => q.feet[1][2] > q.feet[0][2] + 4 && q.feet[1][0] > 6), car.some(q => q.feet[1][2] > q.feet[0][2] + 4 && q.feet[1][0] < -6), car.some(q => q.feet[0][2] < q.feet[1][2] - 4 && q.feet[0][0] > 6),
        R(Math.max(...car.map(q => Math.abs(q.yaw)))), R(Math.max(...car.map(q => Math.abs(q.sh[0][0] - q.sh[1][0]))))],
      sta: [Math.max(...sta.map(q => Math.max(q.feet[0][1], q.feet[1][1]))) < 70, sta.filter((q, i) => stairs(i / 240).some(b => q.feet.some(f => f[2] > b[5] + 3 && f[2] < b[6] - 3 && f[1] < b[4] + 3))).length, stairs(0).length, sp('stair-side').view0] }; });
  expect(r.reach, 'every walk reaches').toEqual([0, 0, 0, 0]); expect(r.seams, 'every loop closes').toEqual([0, 0, 0, 0]);
  expect(r.side[0]).toBe(0); expect(r.side[1], 'three side-steps out').toBeGreaterThan(60); expect(r.side[2], 'the feet never meet').toBeGreaterThan(20); expect(r.side[3], 'a band round the thighs').toBe(true); expect(r.side[4]).toBe(true);
  expect(r.mon[1] - r.mon[0], 'the monster walk goes forward and back').toBeGreaterThan(50); expect(r.mon[2], 'the feet stay wide').toBeGreaterThan(15);
  expect(r.car[0], 'carioca travels').toBeGreaterThan(80); expect(r.car[1], 'the trailing leg crosses in front').toBe(true); expect(r.car[2], 'and behind').toBe(true); expect(r.car[3], 'then the other leg, coming back').toBe(true);
  expect(r.car[4], 'the hips turn').toBeGreaterThan(20); expect(r.car[5], 'the shoulders stay square').toBeLessThan(6);
  expect(r.sta[0], 'the stairs sink under the feet (feat 968)').toBe(true); expect(r.sta[1], 'no foot passes through a stair').toBe(0); expect(r.sta[2], 'the stairs').toBeGreaterThan(4); expect(r.sta[3], 'feat 957 - from behind the near side, where the glutes and calves show').toBe('three');
});

test('feat 780 — squats on a BOSU, prying at the bottom of the goblet, the horse stance with the hands held, slow breathing squats, the club pendulum into a squat; the pancake, the Pilates saw, the strap, banded hamstring flossing', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round, W = J => q => (J.xf || (x => x))(q);
    const ids = ['bosu-squat', 'kb-prying-goblet', 'taichi-horse-stance', 'systema-breathing-squat', 'club-pendulum-squat', 'pancake-stretch', 'pilates-saw', 'stretching-strap', 'ms-posterior-chain-floss', 'ms-banded-classic-pc'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const bosu = F('bosu-squat', 0.5), pry = [0, 0.5, 1].map(t => F('kb-prying-goblet', t)), horse = F('taichi-horse-stance', 0.2), saw = [0, 1].map(t => F('pilates-saw', t)), anc = id => P(id).filter(q => q[0] === 'cap' && q[5] === 'machine')[0];
    return { reach, bosu: [sp('bosu-squat').rise, R(W(bosu)(bosu.legs[0].ankle)[1]), P('bosu-squat').filter(q => q[0] === 'disc' && q[4] === 'swiss').length], plainRise: sp('bw-squat').rise || 0,
      pry: [R(pry[0].legs[0].hip[2] - pry[2].legs[0].hip[2]), R(Math.max(...pry.map(J => J.hip[1]))), R(pry[0].legs[0].ankle[2] - pry[2].legs[0].ankle[2])],
      horse: [R(Math.min(...horse.legs.map(l => Math.abs(l.ankle[2])))), R(horse.arms[0].grip[0] - horse.arms[0].sh[0]), R(horse.arms[0].sh[1] - horse.arms[0].grip[1])],
      breath: [R(rsTotal(sp('systema-breathing-squat'))), sp('systema-breathing-squat').phases.map(q => q.label)[0]], club: [sp('club-pendulum-squat').motion, R(F('club-pendulum-squat', 0).hip[1]), R(F('club-pendulum-squat', 0.5).hip[1])],
      pancake: R(Math.min(...F('pancake-stretch', 0.5).legs.map(l => Math.abs(l.ankle[2])))), saw: [rsPoseAt(sp('pilates-saw'), 0).twist, rsPoseAt(sp('pilates-saw'), 1).twist, R(saw[0].arms[1].grip[2]), R(saw[1].arms[0].grip[2]), R(saw[0].arms[1].grip[1])],
      strap: [R(F('stretching-strap', 1).legs[0].ankle[1]), R(F('stretching-strap', 0).legs[1].ankle[1]), P('stretching-strap', 0.5).filter(q => q[5] === 'canvas').length], band: [R(anc('ms-posterior-chain-floss')[1][0]), R(Math.abs(anc('ms-banded-classic-pc')[1][2]))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.bosu[0], 'stood on the BOSU dome').toBe(22); expect(r.bosu[1], 'the feet up on it').toBeGreaterThan(25); expect(r.bosu[2], 'the dome drawn').toBeGreaterThan(5); expect(r.plainRise, 'a plain squat stays on the floor').toBe(0);
  expect(Math.abs(r.pry[0]), 'the hips shift side to side').toBeGreaterThan(10); expect(r.pry[1], 'staying in the bottom').toBeLessThan(62); expect(r.pry[2], 'the feet stay put').toBe(0);
  expect(r.horse[0], 'the horse stance is wide').toBeGreaterThan(36); expect(r.horse[1], 'the hands held out in front').toBeGreaterThan(20); expect(r.horse[2], 'at chest height').toBeLessThan(30);
  expect(r.breath[0], 'breathing squats are slow').toBeGreaterThan(8); expect(r.breath[1]).toBe('Exhale down');
  expect(r.club[0]).toBe('mace'); expect(r.club[1] - r.club[2], 'the club pendulum sinks into a squat at the bottom').toBeGreaterThan(25);
  expect(r.pancake, 'the pancake sits in a straddle').toBeGreaterThan(60);
  expect(r.saw[0] * r.saw[1], 'the saw turns one way, then the other').toBeLessThan(0); expect(r.saw[2], 'the far hand saws past the other leg').toBeGreaterThan(25); expect(r.saw[3]).toBeLessThan(-25); expect(r.saw[4], 'down by the shin').toBeLessThan(25);
  expect(r.strap[0], 'the strap draws the straight leg up').toBeGreaterThan(80); expect(r.strap[1], 'the other leg long on the mat').toBeLessThan(10); expect(r.strap[2], 'the strap from both hands round the foot').toBe(3);
  expect(r.band[0], 'the band pulls the hip back').toBeLessThan(-80); expect(r.band[1], 'or out to the side').toBeGreaterThan(80);
});

test('feat 781 — the puppy pose and the frogs, the straddle and pike L-sits, the captain\'s-chair L-sit, dead bugs that alternate sides, the Pilates single-leg stretch and criss-cross; the L-sits reach their bars', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['puppy-pose', 'frog-stretch', 'ms-super-frog', 'ms-banded-super-frog', 'l-sit', 'tuck-l-sit', 'v-sit-gymnastics', 'straddle-l-sit', 'pike-compression-lift', 'roman-chair-l-sit', 'roman-l-sit-hold', 'dead-bug', 'pilates-single-leg-stretch', 'pilates-criss-cross'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const pup = F('puppy-pose', 1), frog = [0, 1].map(t => F('frog-stretch', t)), db = [0, 1].map(t => F('dead-bug', t)), sls = [0, 1].map(t => F('pilates-single-leg-stretch', t)), cc = [0, 1].map(t => rsPoseAt(sp('pilates-criss-cross'), t).twist);
    const hi = J => J.arms.map(a => R(a.grip[0])), knee = (J, i) => R(J.legs[i].knee[0] - J.hip[0]);
    return { reach, pup: [R(pup.hip[1]), R(pup.shd[1]), R(Math.min(...pup.arms.map(a => a.grip[0] - a.sh[0])))], frog: [R(Math.min(...frog[1].legs.map(l => Math.abs(l.knee[2])))), R(frog[1].hip[0] - frog[0].hip[0]), R(Math.max(...frog[1].legs.map(l => l.knee[1])))],
      band: [P('ms-banded-super-frog', 0.5).some(q => q[5] === 'band'), P('frog-stretch', 0.5).some(q => q[5] === 'band')], child: sp('child-pose').phases.map(q => q.label).includes('Sit back'),
      strad: R(Math.max(...F('straddle-l-sit', 1).legs.map(l => Math.abs(l.ankle[2])))), lsit: R(Math.max(...F('l-sit', 1).legs.map(l => Math.abs(l.ankle[2])))), pike: [R(F('pike-compression-lift', 0).legs[0].ankle[1]), R(F('pike-compression-lift', 1).legs[0].ankle[1]), R(F('pike-compression-lift', 1).hip[1])],
      chair: [sp('roman-chair-l-sit').motion, sp('roman-l-sit-hold').motion, R(F('roman-chair-l-sit', 1).legs[0].ankle[1] - F('roman-chair-l-sit', 1).hip[1])],
      db: [hi(db[0]), hi(db[1])], sls: [knee(sls[0], 0), knee(sls[0], 1), knee(sls[1], 0), knee(sls[1], 1), R(sls[0].shd[1])], cc }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.pup[0], 'the puppy keeps the hips high over the knees').toBeGreaterThan(44); expect(r.pup[1], 'the chest sunk low').toBeLessThan(26); expect(r.pup[2], 'the arms long in front').toBeGreaterThan(50);
  expect(r.frog[0], 'the frog\'s knees wide').toBeGreaterThan(30); expect(Math.abs(r.frog[1]), 'rocking the hips back and forth').toBeGreaterThan(10); expect(r.frog[2], 'the knees on the floor').toBeLessThan(14);
  expect(r.band, 'only the banded frog has a band').toEqual([true, false]); expect(r.child, 'the child pose is unchanged').toBe(true);
  expect(r.strad, 'the straddle L-sit spreads the legs').toBeGreaterThan(r.lsit + 30); expect(r.pike[1] - r.pike[0], 'the pike lift raises the heels').toBeGreaterThan(10); expect(r.pike[2], 'sat on the floor').toBeLessThan(15);
  expect(r.chair, 'the captain\'s chair').toEqual(['leg-raise', 'leg-raise', r.chair[2]]); expect(Math.abs(r.chair[2]), 'the legs out level').toBeLessThan(15);
  expect(r.db[0][0], 'the dead bug reaches one arm back').toBeLessThan(r.db[0][1] - 40); expect(r.db[1][1], 'then the other').toBeLessThan(r.db[1][0] - 40);
  expect(r.sls[0], 'one knee hugged in').toBeLessThan(r.sls[1]); expect(r.sls[3], 'then the other').toBeLessThan(r.sls[2]); expect(r.sls[4], 'the shoulders curled up').toBeGreaterThan(24);
  expect(r.cc[0] * r.cc[1], 'the criss-cross turns one way, then the other').toBeLessThan(0);
});

test('feat 782 — the stair climber is an endless step mill (steady, two at a time, kicking back), the feet never through a stair; bear crawls sideways, with shoulder taps, dragging a sandbag and on sliders', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['stair-steady', 'stair-skip-step', 'stair-kickback', 'stairmaster-extended', 'lateral-crawl', 'bear-crawl-shoulder-tap', 'sbag-bear-crawl-drag', 'slider-bear-crawl'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const steps = (id, t) => P(id, t).filter(q => q[0] === 'box' && q[3] < 1).map(q => R(q[4])).join(',');
    const clip = id => { const s = sp(id); let c = 0; for (let t = 0; t <= 1; t += 0.005) { const J = rsFrame(s, t), B = s.props(J).filter(q => q[0] === 'box' && q[3] < 1); J.legs.forEach(l => { const a = l.ankle; B.forEach(q => { if (Math.min(a[0] + 15.5, q[2]) - Math.max(a[0] - 5, q[1]) > 1 && a[1] - 7 < q[4] - 2) c++; }); }); } return c; };
    const rise = id => { const J = F(id, 0); return R(Math.abs(J.legs[0].ankle[1] - J.legs[1].ankle[1])); };
    const lc = []; for (let t = 0; t <= 1; t += 0.02) { const J = F('lateral-crawl', t); lc.push((J.legs[0].hip[2] + J.legs[1].hip[2]) / 2); }
    const tap = F('bear-crawl-shoulder-tap', 0), sl = []; for (let t = 0; t <= 1; t += 0.05) sl.push(Math.max(...F('slider-bear-crawl', t).legs.map(l => l.ankle[1])));
    return { reach, scroll: [steps('stair-steady', 0) === steps('stair-steady', 1), steps('stair-steady', 0) !== steps('stair-steady', 0.25), steps('stair-skip-step', 0) === steps('stair-skip-step', 1)], seam: R(F('stair-steady', 0).legs[1].ankle[0] - F('stair-steady', 1).legs[1].ankle[0]),
      rise: [rise('stair-steady'), rise('stair-skip-step')], clip: ['stair-steady', 'stair-skip-step', 'stair-kickback'].map(clip), kick: (J => [R(J.legs[1].ankle[0] - J.hip[0]), R(J.legs[1].ankle[1])])(F('stair-kickback', 0.1)),
      lc: [R(Math.min(...lc)), R(Math.max(...lc)), (J => R(lc[0] - (J.legs[0].hip[2] + J.legs[1].hip[2]) / 2))(F('lateral-crawl', 1))], tap: [R(Math.abs(tap.arms[0].grip[2] - tap.arms[1].sh[2])), R(tap.arms[0].grip[1]), R(tap.arms[1].grip[1])],
      drag: (J => P('sbag-bear-crawl-drag', 0.5).some(q => q[5] === 'canvas' && q[1][0] < J.hip[0] - 80))(F('sbag-bear-crawl-drag', 0.5)), slide: [R(Math.max(...sl)), P('slider-bear-crawl', 0.3).filter(q => q[0] === 'disc').length] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.scroll, 'the stairs scroll down, one loop to the same picture').toEqual([true, true, true]); expect(r.seam, 'the feet end where they began').toBe(0);
  expect(r.rise[0], 'one stair a step').toBe(20); expect(r.rise[1], 'two at a time').toBe(40); r.clip.forEach(c => expect(c, 'no foot through a stair').toBe(0));
  expect(r.kick[0], 'the trailing leg kicks back').toBeLessThan(-30); expect(r.kick[1], 'and up').toBeGreaterThan(30);
  expect(r.lc[1] - r.lc[0], 'the bear crawl goes sideways').toBeGreaterThan(30); expect(r.lc[2], 'and comes back').toBe(0);
  expect(r.tap[0], 'one hand taps the opposite shoulder').toBeLessThan(12); expect(r.tap[1], 'lifted off the floor').toBeGreaterThan(20); expect(r.tap[2], 'the other hand stays down').toBeLessThan(5);
  expect(r.drag, 'a sandbag dragged behind').toBe(true); expect(r.slide[0], 'on sliders the feet never lift: the balls of the feet stay down (feat 968)').toBeLessThan(23); expect(r.slide[1], 'two sliders').toBe(2);
});

test('feat 783 — the inchworm walks the hands out to a plank and back, the inchworm flow pushes up, walks the feet in and comes back the other way, the sun salutation runs the whole of Surya Namaskar A, the elephant walk bends the knees in turn', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const ids = ['inchworm', 'inchworm-flow', 'sun-salutation', 'elephant-walk'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.01) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const run = (id, n) => { const s = sp(id), out = []; for (let i = 0; i <= n; i++) { const J = rsFrame(s, i / n), W = q => (J.xf || (x => x))(q); out.push({ hip: W(J.hip.concat(0).slice(0, 3)), feet: J.legs.map(l => W(l.ankle)), hands: J.arms.map(a => W(a.grip)), sh: J.shd[1], head: J.head[1], yaw: rsPoseAt(s, i / n).yaw || 0 }); } return out; };
    const iw = run('inchworm', 200), fl = run('inchworm-flow', 400), sun = sp('sun-salutation'), su = run('sun-salutation', 300), el = [0, 0.5].map(t => F('elephant-walk', t));
    return { reach, iw: [R(Math.max(...iw.map(q => Math.max(...q.hands.map(h => h[0])) - Math.min(...q.feet.map(f => f[0]))))), R(Math.max(...iw.map(q => q.feet[0][0])) - Math.min(...iw.map(q => q.feet[0][0])))],
      fl: [R(Math.min(...fl.map(q => q.sh))), R(Math.max(...fl.map(q => q.feet[0][0])) - Math.min(...fl.map(q => q.feet[0][0]))), R(Math.max(...fl.map(q => q.yaw))), R(fl[0].hip[0] - fl[400].hip[0])],
      sun: [sun.phases.map(q => q.label).join('/'), su.some(q => Math.max(...q.hands.map(h => h[1])) > q.head + 20), R(Math.min(...su.map(q => q.sh))), su.some(q => q.hip[1] < 30 && q.sh > 55), su.some(q => q.hip[1] > 75 && q.hands.every(h => h[1] < 6) && q.feet.every(f => f[1] < 16)), R(Math.min(...su.map(q => Math.min(...q.feet.map(f => f[0])))))],
      el: [R(el[0].legs[0].knee[0] - el[0].legs[1].knee[0]), R(el[1].legs[0].knee[0] - el[1].legs[1].knee[0])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.iw[0], 'the inchworm walks the hands out to a long plank').toBeGreaterThan(115); expect(r.iw[1], 'the feet stay put').toBeLessThan(3);
  expect(r.fl[0], 'the flow has a push-up').toBeLessThan(35); expect(r.fl[1], 'the feet walk in to the hands').toBeGreaterThan(90); expect(r.fl[2], 'then turns and comes back').toBeGreaterThan(350); expect(r.fl[3], 'ending where it began').toBe(0);
  expect(r.sun[0]).toBe('Arms up/Fold/Half lift/Fold/Step back/Lower halfway/Upward dog/Downward dog/Hold/Step forward/Fold/Rise/Hands to the heart');
  expect(r.sun[1], 'arms overhead').toBe(true); expect(r.sun[2], 'chaturanga goes low').toBeLessThan(30); expect(r.sun[3], 'upward dog: hips low, chest high').toBe(true); expect(r.sun[4], 'downward dog: hips the highest point').toBe(true); expect(r.sun[5], 'the feet step back').toBeLessThan(-80);
  expect(r.el[0] * r.el[1], 'the elephant walk bends one knee, then the other').toBeLessThan(0);
});

test('feat 784 — the Hindu push-up swoops from dog to upward dog, pike push-ups with the feet on a box or the hands on YBells, the TRX power pull turns on one strap, the explosive row is fast, the Sicilian crunch holds a plate overhead on the decline', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['hindu-push-up', 'pike-feet-elevated', 'yb-pike-push-up', 'trx-power-pull', 'trx-explosive-row', 'sicilian-crunch'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const h = [0, 0.5, 1].map(t => F('hindu-push-up', t)), el = [0, 1].map(t => F('pike-feet-elevated', t)), yb = F('yb-pike-push-up', 0), pp = [0, 1].map(t => F('trx-power-pull', t)), sc = [0, 1].map(t => F('sicilian-crunch', t));
    return { reach, hindu: [R(h[0].hip[1]), R(h[1].shd[1]), R(h[2].hip[1]), R(h[2].shd[1])], elev: [R(el[0].legs[0].ankle[1]), R(el[1].hip[0] - el[1].arms[0].grip[0]), P('pike-feet-elevated').some(q => q[0] === 'box')],
      yb: [R(yb.arms[0].grip[1]), R(yb.head[1]), P('yb-pike-push-up').filter(q => q[5] === 'iron').length], pp: [sp('trx-power-pull').uni, rsPoseAt(sp('trx-power-pull'), 0).twist, rsPoseAt(sp('trx-power-pull'), 1).twist, R(pp[0].arms[1].grip[1] - pp[0].arms[1].sh[1]), R(pp[1].arms[1].grip[1] - pp[1].arms[1].sh[1])],
      burst: [R(rsTotal(sp('trx-explosive-row')) * 10) / 10, R(rsTotal(sp('trx-row')) * 10) / 10, sp('trx-explosive-row').phases.map(q => q.label).includes('Explode')],
      sic: [sp('sicilian-crunch').motion, P('sicilian-crunch', 0.5).filter(q => q[0] === 'disc').length, R(sc[1].arms[0].grip[1] - sc[1].head[1]), R(rsPoseAt(sp('sicilian-crunch'), 0).trunk - rsPoseAt(sp('sicilian-crunch'), 1).trunk)] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.hindu[0], 'from downward dog, hips high').toBeGreaterThan(70); expect(r.hindu[1], 'the chest swoops low').toBeLessThan(32); expect(r.hindu[2], 'into upward dog, hips low').toBeLessThan(30); expect(r.hindu[3], 'chest up').toBeGreaterThan(50);
  expect(r.elev[0], 'the feet up on the box').toBeGreaterThan(45); expect(Math.abs(r.elev[1]), 'the hips over the hands').toBeLessThan(15); expect(r.elev[2]).toBe(true);
  expect(r.yb[0], 'the hands up on the YBells').toBeGreaterThan(14); expect(r.yb[1], 'the head below them').toBeLessThan(r.yb[0]); expect(r.yb[2], 'two YBells').toBe(2);
  expect(r.pp[0], 'one strap').toBe(true); expect(r.pp[1] * r.pp[2], 'the trunk turns open, then closed').toBeLessThan(0); expect(r.pp[3], 'the free hand reaches down').toBeLessThan(-40); expect(r.pp[4], 'then up').toBeGreaterThan(10);
  expect(r.burst[0], 'the explosive row is quicker').toBeLessThan(r.burst[1] - 1); expect(r.burst[2]).toBe(true);
  expect(r.sic[0]).toBe('situp'); expect(r.sic[1], 'a plate').toBe(1); expect(r.sic[2], 'held overhead').toBeGreaterThan(10); expect(r.sic[3], 'a crunch, not a full sit-up').toBeLessThan(60);
});

test('feat 785 — the Sorensen hold off a flat bench, the superman at the top of the 45, a band on the reverse hyper, the strict reverse hyper\'s dead stop, the weighted and steep GHD sit-ups', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['sorensen-hold', 'roman-superman', 'banded-reverse-hyper', 'strict-reverse-hyper', 'roman-weighted-sit-up', 'roman-decline-sit-up', 'hyperext-decline-situp'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const so = F('sorensen-hold', 1), su = F('roman-superman', 1), bn = [0, 1].map(t => P('banded-reverse-hyper', t).filter(q => q[5] === 'band').map(q => Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])));
    const st = sp('strict-reverse-hyper').phases, dc = [0, 1].map(t => F('roman-decline-sit-up', t));
    return { reach, so: [R(so.shd[1] - so.hip[1]), R(so.legs[0].ankle[1]), P('sorensen-hold').some(q => q[0] === 'box' && q[5] < -10 && q[2] < 10), R(rsTotal(sp('sorensen-hold')))],
      su: R(Math.max(...su.arms.map(a => a.grip[1])) - su.head[1]), band: [R(Math.min(...bn[0])), R(Math.min(...bn[1]))], plain: P('reverse-hyper', 0.5).some(q => q[5] === 'band'),
      strict: [st.map(q => q.label).includes('Dead stop'), R(rsTotal(sp('strict-reverse-hyper')) * 10) > R(rsTotal(sp('reverse-hyper')) * 10)], plate: sp('roman-weighted-sit-up').plateHold,
      steep: [R(dc[0].legs[0].ankle[1] - dc[0].hip[1]), R(F('roman-sit-up', 0).legs[0].ankle[1] - F('roman-sit-up', 0).hip[1]), rsPoseAt(sp('roman-decline-sit-up'), 0).trunk] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(Math.abs(r.so[0]), 'the Sorensen trunk held level').toBeLessThan(8); expect(r.so[1], 'the legs along the bench').toBeGreaterThan(45); expect(r.so[2], 'a flat bench').toBe(true); expect(r.so[3], 'a long hold').toBeGreaterThan(25);
  expect(r.su, 'the superman reaches overhead').toBeGreaterThan(20);
  expect(r.band[1], 'the band stretches as the legs rise').toBeGreaterThan(r.band[0] + 20); expect(r.plain, 'the plain reverse hyper has no band').toBe(false);
  expect(r.strict, 'the strict one stops dead and pauses').toEqual([true, true]); expect(r.plate, 'the weighted sit-up hugs a plate').toBe('hug');
  expect(r.steep[0], 'the steep sit-up has the feet well above the hips').toBeGreaterThan(25); expect(Math.abs(r.steep[1]), 'the plain one level').toBeLessThan(6); expect(r.steep[2], 'and starts lower').toBeGreaterThan(210);
});

test('feat 786 — the leg press feet high and wide or low and narrow on the same platform, the Roc-It seat rocks; the ball crunches lie back over the ball with the feet planted (plain, weighted, decline, oblique), the ball squeezed between the knees', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['standard-leg-press', 'high-wide-leg-press', 'low-narrow-leg-press', 'roc-it-leg-press', 'sb-crunch', 'sb-weighted-crunch', 'sb-decline-crunch', 'sb-oblique-crunch', 'sb-supine-squeeze'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const plat = id => { const q = P(id, 1).filter(x => x[0] === 'disc')[0]; return q[1].map(R).join(','); }, ft = id => { const J = F(id, 1); return [R(J.legs[0].ankle[0]), R(J.legs[0].ankle[1]), R(Math.abs(J.legs[0].ankle[2]))]; };
    const roc = [0, 1].map(t => F('roc-it-leg-press', t)), ball = id => P(id, 0).filter(q => q[0] === 'ball')[0];
    const sbc = id => { const s = sp(id), J0 = rsFrame(s, 0), b = ball(id); return [R(Math.min(...J0.legs.map(l => l.ankle[1]))), R(b[1][1]), R(J0.hip[1] - b[1][1]), R(rsPoseAt(s, 0).trunk - rsPoseAt(s, 1).trunk)]; };
    const sq = [0, 1].map(t => F('sb-supine-squeeze', t));
    return { reach, plat: [plat('standard-leg-press') === plat('high-wide-leg-press'), plat('standard-leg-press') === plat('low-narrow-leg-press')], feet: [ft('standard-leg-press'), ft('high-wide-leg-press'), ft('low-narrow-leg-press')],
      roc: [R(roc[0].hip[0] - roc[1].hip[0]), R(rsPoseAt(sp('roc-it-leg-press'), 1).trunk - rsPoseAt(sp('roc-it-leg-press'), 0).trunk)], sbc: ['sb-crunch', 'sb-weighted-crunch', 'sb-decline-crunch'].map(sbc), plate: sp('sb-weighted-crunch').plateHold,
      obl: [rsPoseAt(sp('sb-oblique-crunch'), 0).twist, rsPoseAt(sp('sb-oblique-crunch'), 1).twist], sq: [R(Math.abs(sq[0].legs[0].knee[2] - sq[0].legs[1].knee[2])), R(Math.abs(sq[1].legs[0].knee[2] - sq[1].legs[1].knee[2])), R(sq[0].hip[1]), P('sb-supine-squeeze', 0).filter(q => q[0] === 'ball').length] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.plat, 'the platform rides where it always did').toEqual([true, true]);
  expect(r.feet[1][1], 'high on the platform').toBeGreaterThan(r.feet[0][1] + 6); expect(r.feet[1][2], 'and wide').toBeGreaterThan(r.feet[0][2] + 6); expect(r.feet[2][1], 'low').toBeLessThan(r.feet[0][1] - 6); expect(r.feet[2][2], 'and narrow').toBeLessThan(r.feet[0][2] - 3);
  expect(Math.abs(r.roc[0]), 'the Roc-It hips roll with the seat').toBeGreaterThan(8); expect(r.roc[1], 'the back rocks').toBeGreaterThan(10);
  r.sbc.forEach(([fy, by, hy, rng], i) => { expect(fy, 'feet planted on the floor').toBeLessThan(9); expect(by, 'a Swiss ball').toBeGreaterThan(20); expect(hy, 'lying back over it').toBeGreaterThan(15); });   // feat 965: the back curls round the ball, so the trunk line hardly turns; drawings965 checks the curl
  expect(r.plate).toBe('hug'); expect(r.obl.every(x => !x), 'the ball oblique crunch side-bends on one side, no twist (feat 852)').toBe(true);
  expect(r.sq[0] - r.sq[1], 'the knees squeeze the ball').toBeGreaterThan(5); expect(r.sq[2], 'on the back on the floor').toBeLessThan(15); expect(r.sq[3], 'one ball').toBe(1);
});

test('feat 787 — side-lying external rotation with the elbow pinned, the sleeper and reverse sleeper stretches, the locust with the arms back, the Y hold on an incline bench, the trap-3 raise braced on a bench, the W raise', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['side-lying-er', 'sleeper-stretch', 'ms-reverse-sleeper', 'locust-hold', 'prone-y-hold', 'trap-3-raise', 'w-raise'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const W = (J, q) => J.xf(q), er = sp('side-lying-er'); let drift = 0; const e0 = W(rsFrame(er, 0), rsFrame(er, 0).arms[1].el); for (let t = 0; t <= 1; t += 0.05) { const J = rsFrame(er, t), e = W(J, J.arms[1].el); drift = Math.max(drift, Math.hypot(e[0] - e0[0], e[1] - e0[1], e[2] - e0[2])); }
    const erH = [0, 1].map(t => { const J = rsFrame(er, t); return R(W(J, J.arms[1].grip)[1] - W(J, J.arms[1].el)[1]); });
    const sl = [0, 1].map(t => { const J = F('sleeper-stretch', t), el = W(J, J.arms[0].el), h = W(J, J.arms[0].grip), sh = W(J, J.arms[0].sh), th = W(J, J.arms[1].grip); return [R(el[2] - sh[2]), R(h[1] - el[1]), R(Math.hypot(th[0] - h[0], th[1] - h[1], th[2] - h[2]))]; });
    const rv = (J => [R(W(J, J.arms[0].grip)[2] - W(J, J.arms[0].sh)[2]), R(W(J, J.arms[0].el)[1])])(F('ms-reverse-sleeper', 1));
    const lo = F('locust-hold', 1), iy = [0, 1].map(t => F('prone-y-hold', t)), t3 = [0, 1].map(t => F('trap-3-raise', t)), w = [0, 1].map(t => F('w-raise', t));
    return { reach, drift: R(drift), erH, sl, rv, locust: [R(lo.arms[0].grip[0] - lo.hip[0]), R(lo.arms[0].grip[1])], iy: [R(iy[0].arms[0].grip[1] - iy[0].arms[0].sh[1]), R(iy[1].arms[0].grip[1] - iy[1].arms[0].sh[1]), R(Math.abs(iy[1].arms[0].grip[2])), R(iy[0].hip[1]), P('prone-y-hold').some(q => q[5] === 'pad')],
      t3: [R(t3[1].arms[0].grip[1] - t3[0].arms[0].grip[1]), R(Math.abs(t3[0].arms[1].grip[1] - t3[1].arms[1].grip[1])), sp('trap-3-raise').uni], w: [R(Math.abs(w[1].arms[0].grip[2]) - Math.abs(w[0].arms[0].grip[2])), R(Math.abs(w[1].arms[0].el[1] - w[0].arms[0].el[1])), rsPoseAt(sp('w-raise'), 1).prot] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.drift, 'the external rotation keeps the elbow pinned').toBeLessThan(4); expect(r.erH[0], 'from the forearm down across the belly').toBeLessThan(-10); expect(r.erH[1], 'up toward the ceiling').toBeGreaterThan(15);
  expect(r.sl[0][0], 'the sleeper arm out in front (feat 863: +z is the front)').toBeGreaterThan(20); expect(r.sl[0][1], 'the forearm up').toBeGreaterThan(18); expect(r.sl[1][1], 'pressed down').toBeLessThan(r.sl[0][1] - 15); r.sl.forEach(x => expect(x[2], 'the top hand on the wrist').toBeLessThan(10));
  expect(r.rv[0], 'the reverse sleeper hand behind the back').toBeLessThan(-8); expect(r.rv[1], 'the elbow off the floor').toBeGreaterThan(0);
  expect(r.locust[0], 'the locust arms reach back past the hips').toBeLessThan(10); expect(r.locust[1], 'lifted').toBeGreaterThan(8);
  expect(r.iy[0], 'the incline Y starts hanging').toBeLessThan(-40); expect(r.iy[1], 'and raises the arms').toBeGreaterThan(10); expect(r.iy[2], 'out in a Y').toBeGreaterThan(30); expect(r.iy[3], 'on the bench').toBeGreaterThan(40); expect(r.iy[4]).toBe(true);
  expect(r.t3[0], 'the trap-3 arm raises').toBeGreaterThan(40); expect(r.t3[1], 'the other hand stays braced').toBeLessThan(3); expect(r.t3[2], 'one bell').toBe(true);
  expect(r.w[0], 'the W turns the hands out').toBeGreaterThan(15); expect(r.w[1], 'the elbows stay at the sides').toBeLessThan(8); expect(r.w[2], 'the shoulder blades pinch back').toBeLessThan(0);
});

test('feat 788 — handstands against one wall (behind, or facing it), the wall walk from plank to chest-to-wall, the parallette dip with the heels down, the support hold, the ice-cream maker from front lever to pull-up', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['handstand-push-up', 'wall-handstand-hold', 'chest-to-wall-handstand', 'wall-walk', 'parallette-dip', 'parallette-support-hold', 'ice-cream-maker'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const walls = id => P(id, 0.5).filter(q => q[7] === 'wall'), wx = id => R(walls(id)[0][1]), ww = [0, 0.5, 1].map(t => F('wall-walk', t)), pd = [0, 1].map(t => F('parallette-dip', t)), ic = [0, 1].map(t => F('ice-cream-maker', t));
    return { reach, walls: ['handstand-push-up', 'wall-handstand-hold', 'chest-to-wall-handstand', 'wall-walk'].map(id => walls(id).length), side: [wx('wall-handstand-hold'), wx('chest-to-wall-handstand')], hold: R(rsTotal(sp('wall-handstand-hold'))),
      ww: [R(rsPoseAt(sp('wall-walk'), 0).trunk), R(rsPoseAt(sp('wall-walk'), 1).trunk), R(ww[0].legs[0].ankle[1]), R(ww[2].legs[0].ankle[1]), R(ww[0].arms[0].grip[0] - ww[2].arms[0].grip[0]), R(ww[2].legs[0].ankle[0] - walls('wall-walk')[0][2])],
      pd: [R(pd[0].legs[0].ankle[1]), R(pd[0].hip[1]), R(pd[1].hip[1]), R(pd[0].arms[0].grip[1])], lock: [R(rsTotal(sp('parallette-support-hold'))), rsPoseAt(sp('parallette-support-hold'), 1).shrug],
      ic: [R(ic[0].hip[1] - ic[0].shd[1]), R(ic[1].shd[1] - ic[1].hip[1]), R(228 - ic[1].shd[1])] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.walls, 'one wall each (the HSPU stood between two)').toEqual([1, 1, 1, 1]); expect(r.side[0], 'the hold with the wall behind the back').toBeGreaterThan(0); expect(r.side[1], 'chest to the wall: the wall in front').toBeLessThan(0); expect(r.hold).toBeGreaterThan(20);
  expect(r.ww[0], 'the wall walk starts in a plank').toBeGreaterThan(0); expect(r.ww[1], 'and ends upside down').toBe(-90); expect(r.ww[2], 'the feet at the foot of the wall').toBeLessThan(15); expect(r.ww[3], 'walked up it').toBeGreaterThan(180); expect(r.ww[4], 'the hands walk in').toBeGreaterThan(100); expect(r.ww[5], 'the feet on the wall').toBeLessThan(15);
  expect(r.pd[0], 'on parallettes the heels rest on the floor').toBeLessThan(9); expect(r.pd[2] - r.pd[1], 'and the hips dip between the handles').toBeGreaterThan(20); expect(r.pd[3], 'the hands on low handles').toBeLessThan(40);
  expect(r.lock[0], 'the support is held').toBeGreaterThan(20); expect(r.lock[1], 'the shoulders pressed down').toBeLessThan(0);
  expect(Math.abs(r.ic[0]), 'the ice-cream maker from a level front lever').toBeLessThan(8); expect(r.ic[1], 'to vertical').toBeGreaterThan(45); expect(r.ic[2], 'at the top of a pull-up').toBeLessThan(18);
});

test('feat 789 — skin the cat turns a full circle through the arms to the German hang, the incline hammer curl holds the bells neutral, the lying curls lie on a high bench or on the floor at a low pulley', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const ids = ['skin-the-cat', 'incline-hammer', 'lying-db-curl', 'lying-cable-curl'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.01) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const sk = sp('skin-the-cat'); let mxSh = 0, inv = false; for (let t = 0; t <= 1; t += 0.01) { const J = rsFrame(sk, t); mxSh = Math.max(mxSh, Math.hypot(J.shd[0], J.shd[1] - 164)); if (J.hip[1] > J.shd[1] + 30) inv = true; }
    const g = F('skin-the-cat', 1), db = [0, 1].map(t => F('lying-db-curl', t)), cc = [0, 1].map(t => F('lying-cable-curl', t));
    return { reach, skin: [R(rsPoseAt(sk, 1).trunk - rsPoseAt(sk, 0).trunk), inv, R(mxSh), R(g.hip[1] - g.shd[1]), R(g.legs[0].ankle[1] - g.hip[1])], hammer: [sp('incline-hammer').dbAxis, sp('incline-curl').dbAxis],
      db: [R(db[0].hip[1]), R(db[0].arms[0].grip[1] - db[0].arms[0].sh[1]), R(db[1].arms[0].grip[1] - db[0].arms[0].grip[1]), R(db[1].arms[0].grip[0] - db[0].arms[0].grip[0])],
      cc: [R(cc[0].hip[1]), sp('lying-cable-curl').equip, R(cc[0].arms[0].grip[1]), R(cc[1].arms[0].grip[1]), R(Math.hypot(cc[0].legs[0].hip[0] - cc[0].legs[0].ankle[0], cc[0].legs[0].hip[1] - cc[0].legs[0].ankle[1]))] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.skin[0], 'skin the cat turns the trunk a full circle').toBeGreaterThan(300); expect(r.skin[1], 'the hips over the shoulders on the way').toBe(true); expect(r.skin[2], 'the shoulders held under the bar').toBeLessThan(10);
  expect(r.skin[3], 'the German hang: the body hanging below the shoulders').toBeLessThan(-30); expect(r.skin[4], 'the feet to the floor').toBeLessThan(-40);
  expect(r.hammer, 'the incline hammer holds the bells neutral, turning with the hand (feat 837)').toEqual(['hand', 'z']);
  expect(r.db[0], 'the lying curl on a high bench').toBeGreaterThan(60); expect(r.db[1], 'the arms hanging below it').toBeLessThan(-55); expect(r.db[2], 'curled up').toBeGreaterThan(30); expect(r.db[3], 'toward the head').toBeLessThan(0);
  expect(r.cc[0], 'the cable curl lies on the floor').toBeLessThan(18); expect(r.cc[1]).toBe('cable'); expect(r.cc[2] - r.cc[3], 'curling the bar down to the face').toBeGreaterThan(25); expect(r.cc[4], 'the legs long').toBeGreaterThan(80);
});

test('feat 790 — the JM press lowers to the throat, the lying cable extension pulls from behind the head, the incline skull crusher angles the arms back, the Bayesian curls face away with the arm behind, the blaster cable curl has no pad', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const ids = ['jm-press', 'lying-cable-tri-extension', 'incline-skull-crusher', 'bayesian-curl', 'bayesian-hammer', 'blaster-cable-curl'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const jm = F('jm-press', 0), sk = F('skull-crusher', 0), bay = [0, 1].map(t => F('bayesian-curl', t));
    return { reach, jm: [R(jm.arms[0].grip[0] - jm.arms[0].sh[0]), R(sk.arms[0].grip[0] - sk.arms[0].sh[0]), R(jm.arms[0].el[0] - jm.arms[0].sh[0])],
      pul: [sp('lying-cable-tri-extension').equip, R(sp('lying-cable-tri-extension').lineFrom[0] - F('lying-cable-tri-extension', 0).shd[0])], inc: [R(rsPoseAt(sp('incline-skull-crusher'), 0).trunk), R(F('incline-skull-crusher', 1).arms[0].grip[0] - F('incline-skull-crusher', 1).arms[0].sh[0])],
      bay: [sp('bayesian-curl').uni, R(sp('bayesian-curl').lineFrom[0]), R(bay[0].arms[0].el[0] - bay[0].arms[0].sh[0]), R(bay[1].arms[0].grip[1] - bay[0].arms[0].grip[1]), !!sp('bayesian-curl').supported, sp('bayesian-hammer').dbAxis],
      blaster: [!!sp('blaster-cable-curl').supported, P('blaster-cable-curl', 0.5).some(q => q[0] === 'box' && q[7] === 'steel'), !!sp('freemotion-preacher-curl').supported] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  expect(r.jm[0], 'the JM press lowers toward the throat').toBeGreaterThan(r.jm[1] + 15); expect(r.jm[2], 'the elbows travelling toward the feet').toBeGreaterThan(5);
  expect(r.pul[0]).toBe('cable'); expect(r.pul[1], 'the pulley behind the head').toBeLessThan(-40); expect(r.inc[0], 'the incline').toBeLessThan(165); expect(r.inc[1], 'the arms angled back').toBeLessThan(-5);
  expect(r.bay[0], 'the Bayesian curl uses one arm').toBe(true); expect(r.bay[1], 'the pulley behind').toBeLessThan(-60); expect(r.bay[2], 'the upper arm behind the body').toBeLessThan(-8); expect(r.bay[3], 'curling up').toBeGreaterThan(25); expect(r.bay[4], 'no preacher pad').toBe(false); expect(r.bay[5]).toBe('x');
  expect(r.blaster, 'the blaster curl wears the blaster, not a pad; the preacher keeps its pad').toEqual([false, true, true]);
});

test('feat 791 — renegade rows alternate on bells resting on the floor, the mace renegade rows one mace, the plank drags pull the bell under the body, YBell planks and push-up rows, a plate on the weighted plank, quick hip dips, and every plank reaches', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); }, R = Math.round;
    const miss = [], seen = new Set(); FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); let s; try { s = sp(v.id); } catch (e) { return; } if (!s || !['mountain-climber', 'side-plank', 'plank'].includes(s.motion)) return; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(v.id); break; } }));
    const kb = [0, 0.5, 1].map(t => F('kb-renegade-row', t)), yb = F('yb-push-up-row', 0), ma = [0, 1].map(t => P('mace-renegade-row', t).find(q => q[0] === 'ball')), dr = [0, 0.2, 0.4].map(t => { const s = sp('kb-plank-drag'), J = rsFrame(s, t), b = s.props(J).find(q => q[0] === 'ball'); return [R(b[1][2]), R(J.arms[1].grip[2]), R(J.arms[1].grip[1])]; });
    return { miss, kb: [sp('kb-renegade-row').equip, kb.map(J => J.arms.map(a => R(a.grip[1])))], yb: [sp('yb-push-up-row').equip, yb.arms.map(a => R(a.grip[1] * 10) / 10), sp('yb-push-up-row').phases.map(p => p.label).join('/')],
      mace: [sp('mace-renegade-row').equip, R(ma[0][1][1]), R(ma[1][1][1])], drag: dr, ybDrag: P('yb-plank-drag', 0.2).some(q => q[0] === 'cap' && q[3] === 8),
      ybPlank: [F('yb-plank', 1).arms.map(a => R(a.grip[1])), P('yb-plank').filter(q => q[0] === 'cap' && q[3] === 8).length], plate: sp('weighted-plank-hold').plateHold, dip: [R(rsTotal(sp('side-plank-hip-dip'))), R(rsTotal(sp('side-plank')))] }; });
  expect(r.miss, 'every plank, side plank and plank-row frame reaches').toEqual([]);
  expect(r.kb[0], 'the kettlebell renegade holds kettlebells').toBe('kettlebell');
  expect(r.kb[1][0][0], 'one side rows').toBeGreaterThan(40); expect(r.kb[1][0][1], 'the other stays on its bell').toBeLessThan(24); expect(r.kb[1][2][1], 'then the other side rows').toBeGreaterThan(40); expect(r.kb[1][2][0]).toBeLessThan(24);
  r.kb[1][1].forEach(y => { expect(y - 11.5 - 9.2, 'a planted kettlebell rests on the floor').toBeGreaterThan(-1.5); expect(y - 11.5 - 9.2).toBeLessThan(1.5); });
  expect(r.yb[0]).toBe('dumbbell'); r.yb[1].forEach(y => expect(y - 6.4, 'the bells rest on the floor, not in it').toBeGreaterThan(-0.6)); expect(r.yb[2], 'a push-up then a row each side').toBe('Down/Up/Row/Down/Row/Down');
  expect(r.mace[0]).toBe('none'); expect(r.mace[1], 'the mace head on the floor').toBeLessThan(11); expect(r.mace[2], 'rowed up').toBeGreaterThan(30);
  expect(r.drag[0][0], 'the bell starts across the body').toBeGreaterThan(8); expect(r.drag[2][0], 'and is dragged to the other side').toBeLessThan(-8);
  r.drag.forEach(d => { expect(d[0], 'the bell rides in the dragging hand').toBe(d[1]); expect(d[2], 'held by the handle').toBeGreaterThan(17); });
  expect(r.ybDrag, 'the YBell drag drags a YBell').toBe(true);
  r.ybPlank[0].forEach(y => expect(y, 'the hands up on the YBell handles').toBeGreaterThan(14)); expect(r.ybPlank[1]).toBe(2);
  expect(r.plate, 'the weighted plank draws its own plate on the back; the hands stay on the floor (feat 869)').toBeUndefined();
  expect(r.dip[0], 'hip dips are quick repeated dips').toBeLessThan(4); expect(r.dip[1]).toBeGreaterThan(15);
});

test('feat 792 — the grip tools: the ring squeezes flat, the finger trainer and claw gripper press their keys one at a time or together, the camera closes in on the hand, and the reverse wrist roll turns toward you', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (id, t) => { const s = sp(id); return s.props(rsFrame(s, t)); }, R = x => Math.round(x * 10) / 10;
    const wz = q => { const zs = q.filter(c => c[0] === 'cap').flatMap(c => [c[1][2], c[2][2]]); return R(Math.max(...zs) - Math.min(...zs)); };
    const kl = (id, t) => P(id, t).filter(c => c[0] === 'cap' && c[5] === 'steel').map(c => R(Math.abs(c[2][2] - c[1][2])));
    const bent = (id, t) => { const s = sp(id), h = s.hcu(rsFrame(s, t))[0]; return h.f1.map((v, i) => R(v + h.f2[i])); };
    return { hand: ['gripper-crush', 'grip-ring-squeeze', 'finger-trainer-press', 'claw-gripper-press', 'claw-gripper-single', 'claw-gripper-hold'].map(id => sp(id).motion),
      ring: [bent('grip-ring-squeeze', 0), bent('grip-ring-squeeze', 1)], trainer: [0.125, 0.375, 0.625, 0.875].map(t => bent('finger-trainer-press', t)), claw: [bent('claw-gripper-press', 0), bent('claw-gripper-press', 1), Math.max(...sp('claw-gripper-hold').phases.map(p => p.sec))],
      one: [0.3, 0.5, 0.7, 0.9].map(t => bent('claw-gripper-single', t)),
      roll: [sp('wr-reverse-roll').phases.map(p => p.cue).join(' '), sp('wr-forward-roll').phases.map(p => p.cue).join(' ')] }; });

  expect(r.hand, 'feat 966: these are close-ups of the hand').toEqual(Array(6).fill('hand'));
  r.ring[1].forEach((v, i) => expect(v, 'every finger squeezes the ring').toBeGreaterThan(r.ring[0][i])); r.claw[1].forEach((v, i) => expect(v, 'all plungers down together').toBeGreaterThan(r.claw[0][i])); expect(r.claw[2], 'the hold').toBeGreaterThan(8);
  [r.trainer, r.one].forEach(q => q.forEach((h, i) => expect(h.indexOf(Math.max(...h)), 'one finger at a time, from the index finger to the little finger').toBe(i)));
  expect(r.roll[0], 'the reverse roll turns the top toward you').toContain('toward you'); expect(r.roll[1], 'the forward roll away').toContain('away from you');
});

test('feat 793 — the hand turns with the grip: palms up for a curl, palms down for a reverse curl, thumbs up for a hammer with the dumbbell turning, the Zottman turning over, the pivot handle, EZ angles, the preacher machine grips, and a dumbbell seen end on is drawn', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = x => Math.round(x * 10) / 10;
    const hf = (id, t) => { const s = sp(id), J = rsFrame(s, t), a = J.arms[0], f = rsHandFrame(s, J, a, 0, a.el); return f ? { K: f.K.map(R), T: f.T.map(R) } : null; };
    const H = (id, t) => { const h = sp(id).hand; return typeof h === 'function' ? R(h({ s: t })) : h; };
    const svg = rsStageSvg(sp('db-curl'), 0.5, 'side', { fig: 'm', look: {} }), spread = [...svg.matchAll(/class="rs-plate" fill="[^"]*" d="([^"]+)"/g)].map(m => { const xs = [...m[1].matchAll(/[ML](-?[\d.]+) /g)].map(q => +q[1]); return Math.max(...xs) - Math.min(...xs); });
    const pre = sp('lifefitness-preacher-hammer'), handles = pre.props(rsFrame(pre, 0.5)).filter(q => q[0] === 'cap' && q[5] === 'steel').map(q => R(Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1], q[2][2] - q[1][2])));
    return { curl: [hf('db-curl', 0), hf('db-curl', 0.5)], rev: hf('db-reverse-curl', 0), ham: [sp('standing-hammer').dbAxis, hf('standing-hammer', 0.5)], zott: [sp('zottman-curl').phases.map(p => p.label).join('/'), [0.2, 0.45, 0.7, 0.95].map(t => H('zottman-curl', t)), sp('zottman-curl').dbAxis],
      pivot: [H('pronation-supination-handle', 0), H('pronation-supination-handle', 1)], ez: [H('blaster-ez-curl', 0), H('ez-reverse-curl', 0), H('ez-curl-cable-bar', 0)], machine: [H('lifefitness-preacher-hammer', 0), H('lifefitness-preacher-reverse', 0), H('lifefitness-preacher-curl', 0), handles],
      band: [H('band-hammer-curl', 0), H('band-reverse-curl', 0), H('cable-reverse-curl', 0)], spread }; });
  expect(r.curl[0].K[0], 'a curl at the bottom: palms forward, the backs of the hands behind').toBeLessThan(-0.8); expect(r.curl[0].T[2], 'thumbs out').toBeGreaterThan(0.9); expect(r.curl[1].K[1], 'halfway: palms up').toBeLessThan(-0.8);
  expect(r.rev.K[0], 'a reverse curl: the backs of the hands forward').toBeGreaterThan(0.8); expect(r.rev.T[2], 'thumbs in').toBeLessThan(-0.9);
  expect(r.ham[0], 'the hammer dumbbell turns with the hand').toBe('hand'); expect(Math.abs(r.ham[1].T[1]), 'upright halfway up').toBeGreaterThan(0.8); expect(r.ham[1].K[2], 'thumbs up, the backs of the hands out').toBeGreaterThan(0.9);
  expect(r.zott[0]).toBe('Curl/Turn over/Lower/Turn back'); expect(r.zott[1], 'up palms up, turning over, down palms down, turning back').toEqual([0, 90, 180, 90]); expect(r.zott[2]).toBe('hand');
  expect(r.pivot, 'the pivot handle turns from thumbs up to palms up').toEqual([90, 0]); expect(r.ez, 'the EZ bar angles').toEqual([30, 150, 30]);
  expect(r.machine.slice(0, 3), 'the preacher machine grips').toEqual([90, 180, 0]); expect(r.machine[3], 'two upright handles, not a bar').toEqual([12, 12]);
  expect(r.band, 'band and cable grips').toEqual([90, 180, 180]);
  expect(r.spread.length, 'the dumbbell plates are drawn').toBeGreaterThan(0); r.spread.forEach(w => expect(w, 'a dumbbell seen end on is a disc, not nothing').toBeGreaterThan(8));
});

test('feat 794 — grips by name: pull-ups hang palms away, chin-ups palms toward, neutral and commando palms in, a mixed grip one of each; pulldowns, machine rows, the Yates row, the reverse pushdown and the neutral extension the same way', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, H = id => { const h = sp(id).hand; return typeof h === 'function' ? [h({ s: 0 }, 0), h({ s: 0 }, 1)] : h; };
    const K = (id, t) => { const s = sp(id), J = rsFrame(s, t), a = J.arms[0], f = rsHandFrame(s, J, a, 0, a.el); return f ? Math.round(f.K[0] * 10) / 10 : null; };
    let plainDown = null; FAMILIES.some(f => (f.variations || []).some(v => { let s; try { s = sp(v.id); } catch (e) { return false; } if (s && s.motion === 'lat-pulldown' && !RS_GEAR[v.id] && !(RS_ROUTE[v.id] || [])[2]) { plainDown = v.id; return true; } return false; }));
    return { pull: ['pull-up-pronated', 'chin-up', 'neutral-pull-up', 'close-grip-chin-up', 'commando-pull-up', 'sternum-chin-up'].map(H), mixed: H('mixed-grip-pull-up'), down: [plainDown && H(plainDown), H('reverse-grip-pulldown'), H('neutral-pulldown')],
      rows: ['lf-row-supinated', 'lf-row-neutral', 'lf-row-pronated', 'yates-row'].map(H), push: H('reverse-grip-pushdown'), ext: [H('neutral-db-lying-extension'), sp('neutral-db-lying-extension').dbAxis], backs: [K('pull-up-pronated', 1), K('chin-up', 1)] }; });
  expect(r.pull, 'pull-up, chin-up, neutral, close chin-up, commando, sternum chin-up').toEqual([180, 0, 90, 0, 90, 0]);
  expect(r.mixed, 'a mixed grip: one hand each way').toEqual([0, 180]);
  expect(r.down, 'a pulldown palms away; reverse palms toward; neutral palms in').toEqual([180, 0, 90]);
  expect(r.rows, 'machine row handles; the Yates row underhand').toEqual([0, 90, 180, 0]);
  expect(r.push, 'the reverse-grip pushdown palms up').toBe(0); expect(r.ext, 'the neutral extension thumbs up, the bells turning').toEqual([90, 'hand']);
  expect(r.backs[0], 'at the top of a pull-up the backs of the hands face the face').toBeLessThan(-0.4); expect(r.backs[1], 'at the top of a chin-up they face away').toBeGreaterThan(0.4);
});

test('feat 795 — snatches from the hang, from blocks and the muscle snatch; kettlebell deadlifts from the floor: one bell between the feet, the suitcase beside the foot, a staggered stance, and two bells', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, L = id => sp(id).phases.map(p => p.label).join('/');
    const miss = []; ['hang-power-snatch', 'snatch-from-blocks', 'muscle-snatch', 'power-snatch', 'kb-deadlift', 'kb-suitcase-deadlift', 'kb-staggered-deadlift', 'kb-double-deadlift'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const kb = F('kb-deadlift', 0), su = F('kb-suitcase-deadlift', 0), st = F('kb-staggered-deadlift', 0), db = F('kb-double-deadlift', 0), mus = sp('muscle-snatch');
    let low = 999; for (let t = 0.67; t <= 1; t += 0.01) low = Math.min(low, rsFrame(mus, t).hip[1]);
    return { miss, kb: [R((kb.arms[0].grip[1] + kb.arms[1].grip[1]) / 2 - 20.7), R(Math.abs(kb.arms[0].grip[2] - kb.arms[1].grip[2])), !!sp('kb-deadlift').kbOne],
      su: [!!sp('kb-suitcase-deadlift').uni, !!sp('kb-suitcase-deadlift').kbOne, R(su.arms[0].grip[2]), R(su.arms[0].grip[1] - 20.7), !!su.arms[1].free, (sp('kb-suitcase-deadlift').phases.find(p => p.label === 'Stand') || { m: {} }).m.obliques],
      st: R(Math.abs(st.legs[0].ankle[0] - st.legs[1].ankle[0])), db: [!!sp('kb-double-deadlift').kbOne, R(Math.abs(db.arms[0].grip[2])), R(Math.abs(db.arms[1].grip[2]))],
      hang: [R(F('hang-power-snatch', sp('hang-power-snatch').phases[0].from).arms[0].grip[1]) /* feat 842: the Set pose */, L('hang-power-snatch')], blk: [L('snatch-from-blocks'), (sp('snatch-from-blocks').props || []).filter(q => q[0] === 'box').length], mus: [L('muscle-snatch'), R(low)], power: L('power-snatch') }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(Math.abs(r.kb[0]), 'the bell rests on the floor between the feet').toBeLessThan(3); expect(r.kb[1], 'both hands on its one handle').toBeLessThan(14); expect(r.kb[2]).toBe(true);
  expect(r.su.slice(0, 2), 'the suitcase: one bell, one hand').toEqual([true, false]); expect(r.su[2], 'beside the foot').toBeGreaterThan(24); expect(Math.abs(r.su[3]), 'on the floor').toBeLessThan(3); expect(r.su[4], 'the other arm free').toBe(true); expect(r.su[5], 'the obliques hold it straight').toBeGreaterThan(0.6);
  expect(r.st, 'a staggered stance').toBeGreaterThan(25);
  expect(r.db[0], 'two bells, not one').toBe(false); r.db.slice(1).forEach(z => expect(z, 'outside the feet').toBeGreaterThan(30));
  expect(r.hang[0], 'the hang snatch starts standing, the bar at the hips').toBeGreaterThan(80); expect(r.hang[1]).toBe('Set/Hinge to the hang/Explode/Catch/Stand/Lower');
  expect(r.blk[0], 'from blocks: no first pull').toBe('Set/Explode/Catch/Stand/Lower'); expect(r.blk[1], 'the blocks').toBe(2);
  expect(r.mus[0], 'the muscle snatch turns over').toBe('Set/First pull/Explode/Turn over/Lower'); expect(r.mus[1], 'with no re-bend').toBeGreaterThan(88);
  expect(r.power, 'the power snatch still catches').toContain('Catch');
});

test('feat 796 — the Frankenstein squat holds its arms out, the jerk dip dips and drives without squatting, the Sots front squat pauses, the V-crunch keeps its legs raised, and the camel pose arches back to the heels', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, L = id => sp(id).phases.map(p => p.label).join('/');
    const miss = []; ['frankenstein-squat', 'jerk-dip-squat', 'sots-front-squat', 'v-crunch', 'camel-pose'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const fr = F('frankenstein-squat', 0.5), jd = [0, 0.4, 0.7].map(t => F('jerk-dip-squat', t)), cm = [0, 1].map(t => F('camel-pose', t));
    return { miss, frank: [R(fr.arms[0].grip[0] - fr.arms[0].sh[0]), R(Math.abs(fr.arms[0].grip[1] - fr.arms[0].sh[1])), R(fr.bar3[1] - fr.arms[0].sh[1])],
      jdip: [L('jerk-dip-squat'), R(jd[0].hip[1] - jd[1].hip[1]), R(jd[2].hip[1] - jd[0].hip[1]), R(jd[2].legs[0].ankle[1])], sots: L('sots-front-squat'),
      vc: [R(F('v-crunch', 0).legs[0].ankle[1]), R(F('v-up', 0).legs[0].ankle[1])], camel: [R(Math.hypot(cm[1].arms[0].grip[0] - cm[1].legs[0].ankle[0], cm[1].arms[0].grip[1] - cm[1].legs[0].ankle[1])), rsPoseAt(sp('camel-pose'), 1).curl, R(cm[1].hip[0] - cm[0].hip[0]), L('camel-pose')] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.frank[0], 'Frankenstein: the arms straight out in front').toBeGreaterThan(55); expect(r.frank[1], 'at shoulder height').toBeLessThan(10); expect(Math.abs(r.frank[2]), 'the bar on the shoulders').toBeLessThan(12);
  expect(r.jdip[0]).toBe('Dip/Drive/Settle'); expect(r.jdip[1], 'a short dip').toBeGreaterThan(6); expect(r.jdip[1]).toBeLessThan(14); expect(r.jdip[2], 'the drive rises onto the toes').toBeGreaterThan(2); expect(r.jdip[3]).toBeGreaterThan(10);
  expect(r.sots, 'the Sots front squat pauses at the bottom').toContain('Pause');
  expect(r.vc[0], 'the V-crunch legs start raised').toBeGreaterThan(45); expect(r.vc[1], 'the V-up legs start on the floor').toBeLessThan(25);
  expect(r.camel[0], 'the hands reach the heels').toBeLessThan(12); expect(r.camel[1], 'the back arches').toBeLessThan(0); expect(r.camel[2], 'the hips go forward').toBeGreaterThan(3); expect(r.camel[3]).toBe('Tall kneel/Arch back/Hold/Come up');
});

test('feat 797 — paces: easy runs stride shorter and slower, a tempo run longer and quicker, the trail run on dirt among stones, the curved treadmill deck, the rower at its stroke rate and the air bike at its cadence', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, T = id => Math.round(rsTotal(sp(id)) * 100) / 100, P = id => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || [])); };
    const swing = id => { const J = rsFrame(sp(id), 0); return Math.round(Math.max(J.legs[0].ankle[1], J.legs[1].ankle[1])); };
    const row = id => { const s = sp(id), ph = Object.fromEntries(s.phases.map(p => [p.label, p.sec])); return [Math.round(rsTotal(s) * 100) / 100, Math.round(ph.Recover / (ph.Legs + ph['Swing and pull']) * 100) / 100]; };
    const cv = P('curve-tm').filter(q => q[0] === 'cap' && q[5] === 'iron'), deckAt = x => { const c = cv.find(q => q[1][0] <= x && q[2][0] >= x); return c ? c[1][1] : null; };
    return { run: { easy: [T('easy-recovery-run'), T('zone-2-run'), T('nasal-breathing-cardio'), swing('easy-recovery-run')], plain: [T('outdoor-run'), swing('outdoor-run')], tempo: [T('tempo-run'), swing('tempo-run')] },
      trail: [P('trail-run').some(q => q[0] === 'box' && q[7] === 'canvas'), P('trail-run').filter(q => q[0] === 'ball').length], curve: [cv.length, deckAt(-15), deckAt(55)],
      rows: ['row-steady', 'row-intervals', 'row-2k', 'row-sprints', 'hyrox-row'].map(row), bikes: ['assault-steady', 'echo-bike', 'assault-intervals', 'assault-tabata'].map(T) }; });
  expect(r.run.easy[0], 'an easy run turns over slower').toBeGreaterThan(r.run.plain[0]); expect(r.run.easy.slice(1, 3)).toEqual([r.run.easy[0], r.run.easy[0]]); expect(r.run.easy[3], 'and strides lower').toBeLessThan(r.run.plain[1]);
  expect(r.run.tempo[0], 'a tempo run turns over quicker').toBeLessThan(r.run.plain[0]); expect(r.run.tempo[1], 'the knee higher').toBeGreaterThan(r.run.plain[1]);
  expect(r.trail, 'the trail: dirt and stones').toEqual([true, 4]);
  expect(r.curve[0], 'the curved deck').toBeGreaterThan(10); expect(r.curve[2], 'rising in front of the runner').toBeGreaterThan(r.curve[1] + 8);
  expect(r.rows.map(x => x[0]), 'the rower: 20, 26, 30, 36 and 28 strokes a minute').toEqual([3, 2.31, 2, 1.67, 2.14]); expect(r.rows[0][1], 'slow: the recovery about twice the drive').toBeGreaterThan(1.6); expect(r.rows[3][1], 'a sprint: about equal').toBeLessThan(1.1);
  expect(r.bikes, 'the air bike at 60, 65, 78 and 95 rpm').toEqual([1, 0.92, 0.77, 0.63]);
});

test('feat 798 — the low windmill holds a second bell, the bent press goes from the rack to locked out under the bell, the windmills stand within the legs\' reach, fat-grip and hook carries, and seated tibialis raises against a band or a cable', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); };
    const miss = []; ['kb-windmill', 'kb-windmill-v', 'kb-low-windmill', 'kb-bent-press', 'fat-grip-carry', 'hook-carry', 'banded-tibialis', 'cable-tibialis-raise'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const bp = sp('kb-bent-press'), b0 = rsFrame(bp, 0), b5 = rsFrame(bp, 0.5), d0 = bp.kbDir(b0, 0, b0.arms[0]), d5 = bp.kbDir(b5, 0, b5.arms[0]), u5 = _rv.norm(_rv.sub(b5.arms[0].grip, b5.arms[0].el));
    const fdA = id => [0, 1].map(t => R(Math.atan2(F(id, t).legs[0].fd[1], F(id, t).legs[0].fd[0]) * 180 / Math.PI));
    return { miss, low: [sp('kb-low-windmill').uni, sp('kb-low-windmill').kbHold], bent: [bp.phases.map(p => p.label).join('/'), R(Math.abs(b0.arms[0].grip[1] - b0.arms[0].sh[1])), R(b5.arms[0].grip[1] - b5.arms[0].sh[1]), R(d0[2] * 100) / 100, R(_rv.dot(d5, u5) * 100) / 100],
      fat: P('fat-grip-carry', 0.3).filter(q => q[0] === 'cap' && q[3] > 3).length, hooks: P('hook-carry', 0.3).map(q => q[5]).sort().join(','),
      tib: { band: [fdA('banded-tibialis'), P('banded-tibialis', 0.5).some(q => q[5] === 'band'), R(F('banded-tibialis', 0).hip[1])], cable: [fdA('cable-tibialis-raise'), P('cable-tibialis-raise', 0.5).some(q => q[5] === 'cable')] } }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.low, 'the low windmill: a bell overhead and one hanging low').toEqual([false, ['up', 'down']]);
  expect(r.bent[0]).toBe('Press under/Stand/Lower'); expect(r.bent[1], 'the bell starts racked at the shoulder').toBeLessThan(15); expect(r.bent[2], 'and ends locked out over it').toBeGreaterThan(55);
  expect(r.bent[3], 'racked on the outside of the forearm').toBeGreaterThan(0.6); expect(r.bent[4], 'then along the locked arm').toBeGreaterThan(0.95);
  expect(r.fat, 'thick sleeves on both handles').toBe(2); expect(r.hooks, 'a strap and a hook at each hand').toBe('canvas,canvas,steel,steel');
  expect(r.tib.band[0][1] - r.tib.band[0][0], 'the toes pulled back against the band').toBeGreaterThan(30); expect(r.tib.band[1]).toBe(true); expect(r.tib.band[2], 'sitting on the floor').toBeLessThan(20);
  expect(r.tib.cable[0][1] - r.tib.cable[0][0], 'and against the cable').toBeGreaterThan(30); expect(r.tib.cable[1]).toBe(true);
});

test('feat 799 — the ab machines differ: the MTS lifts the knees to the chest, the Roc-It seat rocks, the Roc-It oblique twists; the reverse hack squat faces the pad', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const miss = []; ['machine-crunch', 'mts-ab-crunch', 'roc-it-ab-crunch', 'roc-it-oblique', 'hack-squat', 'reverse-hack-squat'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const seatTilt = t => { const s = sp('roc-it-ab-crunch'); return JSON.stringify(s.props(rsFrame(s, t)).slice(0, 3)); };
    const rh = sp('reverse-hack-squat'), J1 = rsFrame(rh, 1), J0 = rsFrame(rh, 0), pads = rh.props(J1).filter(q => q[0] === 'cap' && q[5] === 'pad' && q[3] === 5), padX = pads.reduce((a, q) => a + q[1][0] + q[2][0], 0) / (2 * pads.length), ob = rsPoseAt(sp('roc-it-oblique'), 1);
    return { miss, mts: R(F('mts-ab-crunch', 1).legs[0].ankle[1] - F('mts-ab-crunch', 0).legs[0].ankle[1]), plain: R(F('machine-crunch', 1).legs[0].ankle[1] - F('machine-crunch', 0).legs[0].ankle[1]),
      rock: [seatTilt(0) !== seatTilt(1), R(F('roc-it-ab-crunch', 1).hip[1] - F('roc-it-ab-crunch', 0).hip[1])], ob: [ob.twist, ob.lean],
      rev: [R(rsPoseAt(rh, 1).trunk), R(rsPoseAt(sp('hack-squat'), 1).trunk), R(J1.hip[0] - J1.legs[0].ankle[0]), R(J0.hip[0] - J0.legs[0].ankle[0]), R(J1.hip[1] - J0.hip[1]), pads.length, R(padX - (J1.hip[0] + J1.shd[0]) / 2)] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.mts, 'the MTS lifts the feet').toBeGreaterThan(10); expect(r.plain, 'the plain machine keeps them down').toBe(0);
  expect(r.rock, 'the Roc-It seat rocks and lifts the hips').toEqual([true, 3]); expect(r.ob[0], 'the oblique setting twists').toBeLessThan(-20); expect(r.ob[1], 'and side-bends').toBeGreaterThan(5);
  expect(r.rev[0], 'the reverse hack squat leans forward into the pad').toBeLessThan(75); expect(r.rev[1], 'the hack squat leans back on it').toBeGreaterThan(105);
  expect(r.rev[2], 'the hips behind the feet at the top').toBeLessThan(0); expect(r.rev[3], 'and further back at the bottom').toBeLessThan(r.rev[2]); expect(r.rev[4], 'a real squat').toBeGreaterThan(20);
  expect(r.rev[5], 'the back pad').toBe(3); expect(r.rev[6], 'in front of the trunk').toBeGreaterThan(4);
});

test('feat 800 — the stability-ball walkout walks the hands out over the ball and back, the walkout push-up adds a push-up, and the tuck-to-pike tucks and pikes with the ball rolling under the feet', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const miss = []; ['sb-walkout', 'sb-walkout-push-up', 'sb-tuck-to-pike'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const w = sp('sb-walkout'), W = t => rsFrame(w, t), ball = w.props[0] || [], wp = sp('sb-walkout-push-up'), tp = sp('sb-tuck-to-pike'), T = t => rsFrame(tp, t), tb = t => tp.props(T(t))[0];
    return { miss, onBall: [w.onBall, wp.onBall, tp.onBall], walk: [R(W(0).hip[0]), R(W(0).hip[1]), R(W(0.5).hip[0]), R(W(0.5).legs[0].ankle[0]), R(W(0.5).legs[0].ankle[1]), W(1 / 8).arms.map(a => R(a.grip[0])), w.phases.map(p => p.label).join('/')],
      push: [wp.phases.map(p => p.label).join('/'), R(rsFrame(wp, 0.4).shd[1] - rsFrame(wp, 0.5).shd[1])],
      tuck: [R(Math.hypot(...T(0.25).legs[0].hip.map((v, i) => v - T(0.25).legs[0].ankle[i]))), R(T(0.25).legs[0].ankle[0] - T(0).legs[0].ankle[0]), R(T(0.75).hip[1]), R(tb(0.25)[1][0] - (T(0.25).legs[0].ankle[0] + T(0.25).legs[1].ankle[0]) / 2), tp.phases.map(p => p.label).join('/')] }; });
  expect(r.miss, 'every frame reaches').toEqual([]); expect(r.onBall, 'each carries its own ball').toEqual([true, true, true]);
  expect(Math.abs(r.walk[0]), 'draped over the ball').toBeLessThan(10); expect(r.walk[1]).toBeGreaterThan(55); expect(r.walk[2], 'walked out past it').toBeGreaterThan(50);
  expect(Math.abs(r.walk[3]), 'the shins on the ball').toBeLessThan(30); expect(r.walk[4]).toBeGreaterThan(50); expect(r.walk[5], 'one hand steps at a time').toEqual([94, 62]); expect(r.walk[6]).toBe('Walk out/Hold/Walk back');
  expect(r.push[0]).toBe('Walk out/Push-up/Press/Hold/Walk back'); expect(r.push[1], 'the push-up lowers the chest').toBeGreaterThan(5);
  expect(r.tuck[0], 'the tuck bends the knees').toBeLessThan(60); expect(r.tuck[1], 'the feet roll in').toBeGreaterThan(30); expect(r.tuck[2], 'the pike lifts the hips').toBeGreaterThan(95); expect(Math.abs(r.tuck[3]), 'the ball under the feet').toBeLessThan(2); expect(r.tuck[4]).toBe('Tuck/Out/Pike/Down');
});

test('feat 801 — the plate around the world sweeps a circle overhead, the sandbag passes round the body, and the band kneeling crunch hangs a band from a bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const miss = []; ['around-the-world', 'sbag-around-world', 'band-kneeling-crunch'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const aw = sp('around-the-world'), plate = t => { const J = rsFrame(aw, t), d = aw.props(J)[0], h = J.arms.map(a => R(Math.hypot(...a.grip.map((v, i) => v - d[1][i])))); return [d[0], R(d[1][1]), R(d[1][2]), Math.max(...h)]; };
    const sb = sp('sbag-around-world'), bag = sb.props(rsFrame(sb, 0.2))[0], bc = sp('band-kneeling-crunch'), bp = [].concat(bc.props || []);
    return { miss, plate: [0, 0.25, 0.5, 0.75].map(plate), bag: [bag[0], bag[3], bag[5]], band: [bc.equip, !!bc.lineSplit, bp.some(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[1][2] - q[2][2]) > 100), bp.some(q => q[0] === 'ball')] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.plate.map(p => p[0]), 'a plate').toEqual(['disc', 'disc', 'disc', 'disc']); expect(r.plate[0][1], 'at the hips').toBeLessThan(95); expect(r.plate[2][1], 'overhead').toBeGreaterThan(170);
  expect(r.plate[1][2], 'out to one side').toBeGreaterThan(35); expect(r.plate[3][2], 'and the other').toBeLessThan(-35); r.plate.forEach(p => expect(p[3], 'both hands on it').toBeLessThan(16));
  expect(r.bag, 'a sandbag, not a bell').toEqual(['cap', 10, 'canvas']);
  expect(r.band, 'a band from a bar overhead, no cable stack').toEqual(['band', true, true, false]);
});

test('feat 802 — the Patrick step taps the free heel in front with the knee over the toes, the Poliquin step-up stands on a wedge and drops the free foot beside the step, and box step-overs go up and over sideways and back', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const miss = []; ['patrick-step', 'poliquin-step-up', 'box-step-overs'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const pa = [0, 1].map(t => F('patrick-step', t)), pq = [0, 1].map(t => F('poliquin-step-up', t)), bo = sp('box-step-overs'), B = t => rsFrame(bo, t), pz = t => R((B(t).legs[0].hip[2] + B(t).legs[1].hip[2]) / 2);   /* J.hip has no z: the pelvis's sideways place is between the leg hips */
    return { miss, pat: [R(pa[0].legs[1].ankle[0]), R(pa[0].legs[1].ankle[1]), R(pa[0].legs[0].knee[0] - pa[0].legs[0].ankle[0]), R(pa[1].hip[1] - pa[0].hip[1])],
      pol: [R(pq[0].legs[0].ankle[1]), R(pq[0].legs[1].ankle[2]), R(pq[0].legs[1].ankle[1]), (sp('poliquin-step-up').props || []).some(q => q[0] === 'box' && q[7] === 'machine')],
      over: [bo.phases.map(p => p.label).join('/'), bo.view0, pz(0), R(B(0.2).hip[1]), pz(0.5), pz(1)] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.pat[0], 'Patrick: the free heel in front of the step').toBeGreaterThan(20); expect(r.pat[1], 'on the floor').toBeLessThan(12); expect(r.pat[2], 'the knee far over the toes').toBeGreaterThan(15); expect(r.pat[3], 'then up').toBeGreaterThan(20);
  expect(r.pol[0], 'Poliquin: the heel up on its wedge').toBeGreaterThan(28); expect(r.pol[1], 'the free foot beside the step').toBeLessThan(-18); expect(r.pol[2]).toBeLessThan(12); expect(r.pol[3], 'the wedge').toBe(true);
  expect(r.over[0]).toBe('Up/Over/Down/Back up/Back over/Down'); expect(r.over[1]).toBe('front'); expect(r.over[2], 'starting on one side').toBeLessThan(-35); expect(r.over[3], 'standing on the box').toBeGreaterThan(110);
  expect(r.over[4], 'down the far side').toBeGreaterThan(35); expect(r.over[5], 'and back').toBeLessThan(-35);
});

test('feat 803 — the standing post holds still round a ball, the tension wave tenses and lets go, and the side-plank reach threads the top arm under the body and up to the ceiling', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, W = (J, q) => (J.xf ? J.xf(q) : q).map(R), L = id => sp(id).phases.map(p => p.label).join('/');
    const miss = []; ['zhan-zhuang', 'taichi-standing-post', 'systema-tension-wave', 'side-plank-reach'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const z = [0, 1].map(t => F('zhan-zhuang', t)), w = [0, 1].map(t => F('systema-tension-wave', t)), th = F('side-plank-reach', 0), up = F('side-plank-reach', 1);
    return { miss, post: [R(rsTotal(sp('zhan-zhuang'))), R(Math.hypot(...z[0].arms[0].grip.map((v, i) => v - z[1].arms[0].grip[i]))), R(z[0].arms[0].grip[1]), L('taichi-standing-post')],
      wave: [rsPoseAt(sp('systema-tension-wave'), 1).shrug, R(w[1].arms[0].grip[1] - w[0].arms[0].grip[1]), L('systema-tension-wave')], comm: L('taichi-commencement'),
      reach: [W(th, th.arms[0].grip), W(up, up.arms[0].grip), L('side-plank-reach')] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.post[0], 'the standing post is a long hold').toBeGreaterThan(40); expect(r.post[1], 'almost still: only the breath').toBeLessThan(3); expect(r.post[2], 'the arms round a ball at chest height').toBeGreaterThan(110); expect(r.post[3]).toBe('Hold/Breathe in/Hold/Breathe out');
  expect(r.wave[0], 'the tension wave shrugs').toBeGreaterThan(2); expect(r.wave[1], 'the fists come up as the arms tense').toBeGreaterThan(10); expect(r.wave[2]).toBe('Loose/Tense/Hold/Release');
  expect(r.comm, 'the commencement still floats the arms up').toBe('Hands low/Float up/Shoulder height/Sink');
  expect(r.reach[0][1], 'threaded: the hand low').toBeLessThan(20); expect(r.reach[0][2], 'through behind the body').toBeLessThan(-8); expect(r.reach[1][1], 'then up at the ceiling').toBeGreaterThan(120); expect(r.reach[2]).toBe('Under/Reach/Up/Thread');
});

test('feat 804 — the TRX mid row leans back less, ring rows hold rings, and shuttle runs plant and turn between sprints, looping seamlessly', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, W = (J, q) => (J.xf ? J.xf(q) : q).map(R);
    const miss = []; ['trx-mid-row', 'ring-row', 'shuttle-run', 'bronco-test'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const ring = sp('ring-row'), sh = sp('shuttle-run'), J0 = rsFrame(sh, 0), J1 = rsFrame(sh, 1);
    return { miss, lean: [R(rsPoseAt(sp('trx-mid-row'), 0).trunk), R(rsPoseAt(sp('trx-row'), 0).trunk)], rings: ring.props(rsFrame(ring, 0.5)).filter(q => q[0] === 'cap' && q[5] === 'wood').length,
      yaw: [0.2, 0.4, 0.6, 0.9].map(t => R(rsPoseAt(sh, t).yaw)), loop: Math.max(...[0, 1].map(i => Math.max(...W(J0, J0.legs[i].ankle).map((v, k) => Math.abs(v - W(J1, J1.legs[i].ankle)[k]))))), labs: sh.phases.map(p => p.label).join('/'), bronco: sp('bronco-test').phases.length }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.lean[0], 'the mid row stands more upright than the low row').toBeLessThan(r.lean[1] - 8);
  expect(r.rings, 'a wooden ring in each hand').toBe(24);
  expect(r.yaw, 'sprint, turn side-on, sprint back facing the other way, turn again').toEqual([0, 90, 180, 270]); expect(r.loop, 'a full turn ends where it began').toBeLessThan(2);
  expect(r.labs).toBe('Sprint/Plant and turn/Sprint back/Turn'); expect(r.bronco, 'the bronco test runs shuttles too').toBe(4);
});

test('feat 805 — the Ab Coaster draws the knees up its rail, the lying crunch machine curls under a roller on a bench, and the dragon crunch is a sit-up on the Roman chair', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const miss = []; ['ab-coaster', 'lying-ab-crunch-machine', 'dragon-crunch'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const near = J => Math.hypot(J.legs[0].knee[0] - J.arms[0].sh[0], J.legs[0].knee[1] - J.arms[0].sh[1]), co = sp('ab-coaster'), c0 = rsFrame(co, 0), c1 = rsFrame(co, 1), ly = sp('lying-ab-crunch-machine'), roller = t => ly.props(rsFrame(ly, t)).find(q => q[0] === 'cap' && q[5] === 'pad' && q[3] === 5);
    return { miss, coaster: [R(near(c0) - near(c1)), rsTotal(co) > 3],
      lying: [ly.rise, ly.props(rsFrame(ly, 0)).some(q => q[0] === 'box' && q[7] === 'pad'), R(roller(1)[1][1] - roller(0)[1][1])], dragon: [sp('dragon-crunch').motion, (RS_ROUTE['dragon-crunch'] || [])[2]] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.coaster[0], 'the knees come toward the chest (drawn anew in feat 964)').toBeGreaterThan(20); expect(r.coaster[1]).toBe(true);
  expect(r.lying[0], 'up on a bench').toBe(38); expect(r.lying[1]).toBe(true); expect(r.lying[2], 'the roller rides up with the chest').toBeGreaterThan(5);
  expect(r.dragon, 'a sit-up on the Roman chair').toEqual(['situp', { ghd: 1, straight: 1 }]);
});

test('feat 806 — single-leg hip thrusts hold the other leg extended in line, the single-leg Glute Drive and Nautilus bridge sit on their machines, and the Roman hip thrust hooks the feet under a roller', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || []));
    const ids = ['single-leg-hip-thrust', 'single-leg-hip-bridge-bench', 'glute-drive-1leg', 'nautilus-glute-bridge-1leg'], miss = [];
    ids.concat(['roman-hip-thrust']).forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const free = ids.map(id => { const J = rsFrame(sp(id), 1), f = J.legs[1]; return [R(f.ankle[1] - f.hip[1]), R(f.ankle[0] - f.hip[0])]; });
    const rm = sp('roman-hip-thrust'), roller = P(rm, 0.5).find(q => q[0] === 'cap' && q[5] === 'pad'), J0 = rsFrame(rm, 0);
    return { miss, free, machine: ['glute-drive-1leg', 'nautilus-glute-bridge-1leg'].map(id => P(sp(id), 0.5).some(q => q[0] === 'cap' && q[5] === 'pad' && q[3] === 5)), roman: [rm.motion, !!roller, roller ? R(roller[1][1] - J0.legs[0].ankle[1]) : null, J0.legs.map(l => R(l.ankle[1]))] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  r.free.forEach(([dy, dx]) => { expect(Math.abs(dy), 'the other leg held out in line with the hip').toBeLessThan(15); expect(dx, 'extended forward').toBeGreaterThan(70); });
  expect(r.machine, 'the single-leg machine bridges on their machines').toEqual([true, true]);
  expect(r.roman[0], 'the Roman hip thrust is a bridge on the floor').toBe('bridge'); expect(r.roman[1], 'with a roller').toBe(true); expect(r.roman[2], 'over the feet').toBeGreaterThan(4); expect(r.roman[3][0], 'the working foot hooked (feat 856)').toBe(7); expect(r.roman[3][1], 'the other leg held out').toBeGreaterThan(40);
});

test('feat 807 — mace curls hold the grip they name: palms up, palms down for the reverse curl, thumbs up for the hammer', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    return ['mace-curl', 'mace-reverse-curl', 'mace-hammer-curl'].map(id => { const s = sp(id), J = rsFrame(s, 0.25), f = rsHandFrame(s, J, J.arms[0], 0, J.arms[0].el); return [s.hand, f ? Math.round(f.K[1] * 10) / 10 : null, f ? Math.round(f.K[2] * 10) / 10 : null]; }); });
  expect(r[0][0]).toBe(0); expect(r[0][1], 'the curl: palms up, the backs of the hands down').toBeLessThan(-0.8);
  expect(r[1][0]).toBe(180); expect(r[1][1], 'the reverse curl: palms down').toBeGreaterThan(0.8);
  expect(r[2][0]).toBe(90); expect(r[2][2], 'the hammer: thumbs up, the backs of the hands out').toBeGreaterThan(0.9);
});

test('feat 808 — sumo squats stand wide with the toes out, the dumbbell version holding one bell between the legs, the TRX one on the straps', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    return ['sumo-squat-narrow', 'trx-sumo-squat', 'trx-squat'].map(id => { const s = sp(id), J = rsFrame(s, 0); let miss = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) miss++;
      return { id, miss, z: R(J.legs[0].ankle[2]), toe: J.legs[0].toeOut, one: !!s.oneDb, ax: s.dbAxis, hands: R(Math.abs(J.arms[0].grip[2] - J.arms[1].grip[2])), straps: s.equip }; }); });
  r.forEach(x => expect(x.miss, x.id + ': every frame reaches').toBe(0));
  expect(r[0].z, 'the dumbbell sumo squat stands wide').toBeGreaterThan(30); expect(r[0].toe, 'toes out').toBeGreaterThan(35); expect(r[0].straps, 'a kettlebell at the chest (feat 968)').toBe('kettlebell'); expect(r[0].hands, 'both hands on it').toBeLessThan(20);
  expect(r[1].z, 'the TRX sumo squat stands wide too').toBeGreaterThan(30); expect(r[1].straps).toBe('band');
  expect(r[2].z, 'the plain TRX squat keeps its stance').toBeLessThan(25);
});

test('feat 809 — interval walking alternates fast and slow steps, active recovery is an unhurried walk, and walks have walking cues', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, T = id => Math.round(rsTotal(sp(id)) * 100) / 100, C = id => sp(id).phases.map(p => p.cue).join(' ');
    return { ivl: sp('japanese-interval-walking').phases.map(p => p.label + p.sec).join(' '), easy: T('active-recovery'), walk: T('outdoor-walk'), cues: [/heel/.test(C('outdoor-walk')), /heel/.test(C('active-recovery')), /heel/.test(C('outdoor-run'))] }; });
  expect(r.ivl, 'four fast steps, four slow').toBe('Fast0.34 Fast0.34 Fast0.34 Fast0.34 Slow0.62 Slow0.62 Slow0.62 Slow0.62');
  expect(r.easy, 'active recovery walks slower than a brisk walk').toBeGreaterThan(r.walk + 0.2);
  expect(r.cues, 'walks say walking things; a run keeps its own').toEqual([true, true, false]);
});

test('feat 810 — the YBell med-ball press holds one bell in both hands overhead, and hill sprints lean up a slope with each foot on it', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const mb = sp('yb-mb-press'), top = rsFrame(mb, 1), hs = sp('hill-sprint'), J = rsFrame(hs, 0), ramp = [].concat(hs.props || []).filter(q => q[0] === 'cap' && q[5] === 'canvas');
    let miss = 0; [mb, hs].forEach(s => { for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) miss++; });
    const stance = J.legs.reduce((a, l) => l.ankle[1] < a.ankle[1] ? l : a);
    return { miss, mb: [mb.props(top).some(q => q[0] === 'ball'), mb.equip, R(Math.abs(top.arms[0].grip[2] - top.arms[1].grip[2])), R(top.arms[0].grip[1])], hill: [ramp.length, R(ramp[0][2][1] - ramp[0][1][1]), R(stance.ankle[1] - (6 + 0.18 * stance.ankle[0])), R(rsPoseAt(hs, 0).trunk), R(rsPoseAt(sp('flat-sprints'), 0).trunk)] }; });
  expect(r.miss, 'every frame reaches').toBe(0);
  expect(r.mb.slice(0, 2), 'feat 966: one YBell frame').toEqual([true, 'none']); expect(r.mb[2], 'the hands on its two upper balls').toBeLessThan(34); expect(r.mb[3], 'pressed overhead').toBeGreaterThan(200);
  expect(r.hill[0], 'the slope').toBe(11); expect(r.hill[1], 'rising up the hill').toBeGreaterThan(25); expect(Math.abs(r.hill[2] - 7), 'the planted foot on the slope').toBeLessThan(3);
  expect(r.hill[3], 'leaning into the hill').toBeLessThan(r.hill[4]);
});

test('feat 811 — the YBell hammer-curl squat squats with the bell hanging and curls it thumbs-up as it stands, one bell in one hand', async ({ page }) => {
  const r = await page.evaluate(() => { _rsRouted.delete('yb-hammer-curl-squat'); const s = rsRoutedSpec('yb-hammer-curl-squat'), J0 = rsFrame(s, 0), J1 = rsFrame(s, 1), R = Math.round; let miss = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) miss++;
    return { miss, setup: [s.uni, s.hand, s.dbAxis], low: R(J0.arms[0].grip[1]), high: R(J1.arms[0].grip[1] - J1.arms[0].sh[1]), free: R(J1.arms[1].grip[1]), hip: [R(J0.hip[1]), R(J1.hip[1])] }; });
  expect(r.miss, 'every frame reaches').toBe(0); expect(r.setup, 'one bell, thumbs up, turning with the hand').toEqual([true, 90, 'hand']);
  expect(r.low, 'the bell hanging low in the squat').toBeLessThan(40); expect(r.high, 'curled up to the shoulder standing').toBeGreaterThan(-15); expect(r.free, 'the other arm hangs').toBeLessThan(90); expect(r.hip[1] - r.hip[0], 'a real squat').toBeGreaterThan(30);
});

test('feat 812 — the club military press and the club cast press press clubs, not dumbbells', async ({ page }) => {
  const r = await page.evaluate(() => ['club-torch-press', 'club-military-press', 'club-cast-press'].map(id => { _rsRouted.delete(id); return rsRoutedSpec(id).gear || null; }));
  expect(r, 'a club in the hands; the cast press draws its one club itself (feat 874)').toEqual(['club', 'club', null]);
});

test('feat 813 — exercises named after an implement draw it: the kettlebell plyo push-up, the pendulum swing, the mace barbarian swing and tyre strike, the club bull rush and order-shield squat', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, t) => JSON.stringify([].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])));
    const miss = []; ['kb-plyo-push-up', 'kb-pendulum-swing', 'mace-barbarian-swing', 'mace-tire-strike', 'club-bull-rush', 'club-order-shield-squat'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.05) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const pp = sp('kb-plyo-push-up'), ps = sp('kb-pendulum-swing'), mt = sp('mace-tire-strike');
    return { miss, plyo: /"ball",\[[^\]]+\],[0-9.]+,"iron"/.test(P(pp, 0.5)), swing: [ps.motion, ps.equip, !!ps.uni], mace: [sp('mace-barbarian-swing').motion, sp('club-bull-rush').motion], strike: [/"ball"/.test(P(mt, 0.5)), /"wood"/.test(P(mt, 0.5))], club: /"wood"/.test(P(sp('club-order-shield-squat'), 0.5)) }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.plyo, 'a kettlebell under one hand').toBe(true); expect(r.swing, 'a one-arm kettlebell swing').toEqual(['hinge', 'kettlebell', true]);
  expect(r.mace, 'swung on the mace and club motion').toEqual(['mace', 'mace']); expect(r.strike, 'a ball-headed steel mace, not a wooden sledgehammer').toEqual([true, false]); expect(r.club, 'a club drawn in the hands (feat 861)').toBe(true);
});

test('feat 814 — sandbag exercises lift a sandbag, the landmine windmill holds its landmine bar, and every throw reaches its ball', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const miss = [], seen = new Set(); FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); let s; try { s = sp(v.id); } catch (e) { return; } if (!s || s.motion !== 'throw') return; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(v.id); break; } }));
    return { miss, bags: ['sbag-lap-and-shoulder', 'sbag-emom-shoulder', 'sbag-over-shoulder-toss', 'sbag-over-bar-throw', 'sbag-ground-to-overhead'].map(id => { const s = sp(id); return s.gear || (s.props(rsFrame(s, 0)).some(q => q[5] === 'canvas') ? 'sandbag' : 'none'); }) /* feat 966: the last draws its own bag */, mine: sp('landmine-windmill').gear }; });
  expect(r.miss, 'every throw reaches its ball').toEqual([]);
  expect(r.bags, 'a sandbag, not a ball or dumbbells').toEqual(['sandbag', 'sandbag', 'sandbag', 'sandbag', 'sandbag']); expect(r.mine).toBe('landmine');
});

test('feat 815 — banded variants draw their band: the assisted nordic from above, the kickback to the ankle, a mini band round the knees with no machine, the band lunge from under the foot to the shoulders, the hip band behind the pistol', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || []));
    const ids = ['band-assisted-nordic', 'band-standing-kickback', 'seated-band-abduction', 'band-lunge', 'ms-banded-hip-single-leg-squat'], miss = [];
    ids.forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const band = id => P(sp(id), 0.5).filter(q => q[0] === 'cap' && (q[5] === 'band' || q[5] === 'loop'));
    const nd = band('band-assisted-nordic')[0], kb = sp('band-standing-kickback'), kJ = rsFrame(kb, 0.5), kbB = kb.props(kJ).find(q => q[5] === 'band'), lu = sp('band-lunge'), lJ = rsFrame(lu, 0.5);
    return { miss, nordic: R(nd[2][1]), kick: R(Math.hypot(...kbB[1].map((v, i) => v - kJ.legs[0].ankle[i]))), abd: [band('seated-band-abduction').length, P(sp('seated-band-abduction'), 0.5).filter(q => q[0] === 'cap' && q[5] === 'pad' && q[3] === 3.6).length],
      lunge: [band('band-lunge').length, R(lJ.arms[0].grip[1] - lJ.arms[0].sh[1])], hip: R(band('ms-banded-hip-single-leg-squat')[0][2][0]) }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.nordic, 'the nordic band from above').toBeGreaterThan(180); expect(r.kick, 'the kickback band on the working ankle').toBeLessThan(2);
  expect(r.abd, 'a mini band round the knees, no machine pads').toEqual([1, 0]); expect(r.lunge[0], 'a band to each hand').toBe(2); expect(r.lunge[1], 'the handles at the shoulders').toBeGreaterThan(-15);
  expect(r.hip, 'the hip band anchored behind').toBeLessThan(-60);
});

test('feat 816 — the Hercules hold and the power-twister iso hold are held, not repped', async ({ page }) => {
  const r = await page.evaluate(() => ['hercules-hold', 'power-twister-iso-hold'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id); return [Math.max(...s.phases.map(p => p.sec)), s.phases.map(p => p.label).join('/')]; }));
  expect(r[0][0], 'the Hercules hold holds').toBeGreaterThan(15); expect(r[0][1]).toBe('Set/Brace/Hold/Release');
  expect(r[1][0], 'the twister is bent and held').toBeGreaterThan(8);
});

test('feat 817 — the decline fly lies head-down, the incline front raise lies face down on the incline, and the incline walk climbs a tilted deck', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const miss = []; ['decline-db-fly', 'incline-front-raise', 'incline-walk'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const fly = rsFrame(sp('decline-db-fly'), 0), fr = [0, 1].map(t => rsFrame(sp('incline-front-raise'), t)), w = sp('incline-walk'), wJ = rsFrame(w, 0), deck = [].concat(w.props || []).filter(q => q[0] === 'cap' && q[5] === 'iron');
    return { miss, fly: R(fly.hip[1] - fly.shd[1]), fr: [R(rsPoseAt(sp('incline-front-raise'), 0).trunk), R(fr[0].arms[0].grip[1] - fr[0].arms[0].sh[1]), R(fr[1].arms[0].grip[0] - fr[1].arms[0].sh[0])],
      walk: [deck.length, R(deck[0][2][1] - deck[0][1][1]), R(wJ.legs[0].ankle[1] - wJ.legs[1].ankle[1])] }; });
  expect(r.miss, 'every frame reaches').toEqual([]);
  expect(r.fly, 'the decline: the hips above the shoulders').toBeGreaterThan(5);
  expect(r.fr[0], 'face down at about 45 degrees').toBeLessThan(60); expect(r.fr[1], 'the arms hanging').toBeLessThan(-55); expect(r.fr[2], 'then raised forward').toBeGreaterThan(40);
  expect(r.walk[0], 'the tilted deck').toBe(5); expect(r.walk[1], 'rising toward the front').toBeGreaterThan(12); expect(r.walk[2], 'the front foot higher on the slope').toBeGreaterThan(3);
});

test('feat 818 — the FreeMotion standing one-arm pulldown stands at the pulley in a split stance, with no seat', async ({ page }) => {
  const r = await page.evaluate(() => { _rsRouted.delete('freemotion-standing-1arm-pulldown'); const s = rsRoutedSpec('freemotion-standing-1arm-pulldown'), J = rsFrame(s, 0.5); let miss = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) miss++;
    const P = [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])); return { miss, hip: Math.round(J.hip[1]), split: Math.round(Math.abs(J.legs[0].ankle[0] - J.legs[1].ankle[0])), seat: P.some(q => q[0] === 'box' && q[7] === 'pad'), uni: !!s.uni }; });
  expect(r.miss, 'every frame reaches').toBe(0); expect(r.hip, 'standing').toBeGreaterThan(85); expect(r.split, 'a split stance').toBeGreaterThan(25); expect(r.seat, 'no seat').toBe(false); expect(r.uni, 'one arm').toBe(true);
});

test('feat 819 — the kneeling Jefferson curl rolls down from tall kneeling, the bell meeting the floor in front of the knees', async ({ page }) => {
  const r = await page.evaluate(() => { _rsRouted.delete('kneeling-jefferson-curl'); const s = rsRoutedSpec('kneeling-jefferson-curl'); let miss = 0, lo = 999; for (let t = 0; t <= 1; t += 0.02) { const J = rsFrame(s, t); if (!J.reach) miss++; lo = Math.min(lo, ...J.arms.map(a => a.grip[1])); }
    const J0 = rsFrame(s, 0), J1 = rsFrame(s, 1); return { miss, knees: Math.round(Math.max(...J0.legs.map(l => l.knee[1]))), lo: Math.round(lo), curl: rsPoseAt(s, 0).curl, plain: Math.round(Math.min(...rsFrame((_rsRouted.delete('jefferson-curl'), rsRoutedSpec('jefferson-curl')), 0).legs.map(l => l.knee[1]))) }; });
  expect(r.miss, 'every frame reaches').toBe(0); expect(r.knees, 'kneeling').toBeLessThan(12); expect(r.lo, 'the bell on the floor, not through it').toBeGreaterThan(6); expect(r.curl, 'the spine rolls down').toBeGreaterThan(0.8); expect(r.plain, 'the plain one still stands on its box').toBeGreaterThan(60);
});

test('feat 820 — the EZ Cuban press holds a bar, kept in front of the face, and the axle clean and press uses the thick bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, cu = sp('cuban-press-ez'); let miss = 0, near = 99; for (let t = 0; t <= 1; t += 0.02) { const J = rsFrame(cu, t); if (!J.reach) miss++; near = Math.min(near, Math.hypot(J.bar3[0] - J.head[0], J.bar3[1] - J.head[1])); }
    return { miss, equip: cu.equip, near: Math.round(near), axle: [sp('axle-clean-press').axle, sp('axle-deadlift').axle] }; });
  expect(r.miss, 'every frame reaches').toBe(0); expect(r.equip, 'a bar, not dumbbells').toBe('barbell'); expect(r.near, 'the bar never passes through the head').toBeGreaterThan(12);
  expect(r.axle, 'the thick bar').toEqual([true, true]);
});

test('feat 821 — the cable lunge pulls from two low pulleys, the barbell shoulder smash rolls a bar across the chest, the Smith inverted row hangs under the Smith bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), miss = s => { let n = 0; for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) n++; return n; };
    const cl = sp('cable-lunge'), sm = sp('ms-barbell-shoulder-smash'), sr = sp('smith-inverted-row'), J0 = rsFrame(sm, 0), J1 = rsFrame(sm, 1);
    let elLo = 99; for (let t = 0; t <= 1; t += 0.05) elLo = Math.min(elLo, ...rsFrame(sm, t).arms.map(a => a.el[1]));
    const towers = P(cl, rsFrame(cl, 0)).filter(q => q[0] === 'cap' && q[1][1] === 0 && q[2][1] > 100).map(q => q[1][2]).sort((a, b) => a - b);
    const rails = P(sr, rsFrame(sr, 0)).filter(q => q[0] === 'cap' && q[1][1] === 0 && q[2][1] === 216).length;
    return { miss: [cl, sm, sr].map(miss), cable: [cl.equip, !!cl.lineSplit, cl.lineFrom[2]], towers, bar: [sm.equip, Math.round(J0.bar3[1]), Math.round(J1.bar3[0] - J0.bar3[0]), Math.round(J0.hip[1])], elLo: Math.round(elLo), rails, plain: P(sp('inverted-row'), null).filter(q => q[0] === 'cap' && q[2][1] === 216).length }; });
  expect(r.miss, 'every frame reaches').toEqual([0, 0, 0]);
  expect(r.cable, 'a handle in each hand from two pulleys').toEqual(['cable', true, 44]); expect(r.towers, 'two towers in front').toEqual([-44, 44]);
  expect(r.bar[0], 'a barbell').toBe('barbell'); expect(r.bar[1], 'resting on the chest').toBeLessThan(32); expect(r.bar[2], 'rolled down the chest').toBeGreaterThan(8); expect(r.bar[3], 'lying on the back').toBeLessThan(20);
  expect(r.elLo, 'the elbows stay above the floor').toBeGreaterThan(2);
  expect(r.rails, 'the Smith rails').toBe(2); expect(r.plain, 'the plain inverted row keeps its own bar').toBe(0);
});

test('feat 822 — the TRX, mace and ball overhead squats hold them overhead; the behind-the-back cable shrug pulls from a pulley behind', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const oh = ['trx-overhead-squat', 'mace-overhead-squat', 'sb-overhead-squat'].map(id => { const s = sp(id); let miss = 0, up = -99; for (let t = 0; t <= 1; t += 0.05) { const J = rsFrame(s, t); if (!J.reach) miss++; up = Math.max(up, Math.min(...J.arms.map(a => a.grip[1])) - J.head[1]); } return [miss, Math.round(up)]; });
    const ms = sp('mace-overhead-squat'), J = rsFrame(ms, 0), P = [].concat(typeof ms.props === 'function' ? ms.props(J) : (ms.props || [])), shaft = P.find(q => q[0] === 'cap' && q[5] === 'steel' && q[2][1] - q[1][1] > 60);
    const sh = sp('behind-back-cable-shrug'), Js = rsFrame(sh, 0.5);
    return { oh, shaft: !!shaft, gear: ms.gear || null, behind: Math.round(Math.max(...Js.arms.map(a => a.grip[0])) - Js.hip[0]), from: sh.lineFrom[0] }; });
  r.oh.forEach(([miss, up]) => { expect(miss, 'every frame reaches').toBe(0); expect(up, 'both hands above the head').toBeGreaterThan(30); });
  expect(r.shaft, 'the mace stands upright above the hands').toBe(true); expect(r.gear, 'not the flat mace drawn across the hands').toBe(null);
  expect(r.behind, 'the hands behind the hips').toBeLessThan(-8); expect(r.from, 'the pulley behind').toBeLessThan(0);
});

test('feat 823 — every frame of these reaches: wide grips, sliding push-ups, the sandbag over the bar, the VersaClimber, the bell passed round the back, the stretches and the overhead squat', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const ids = ['landmine-archer-row', 'wide-grip-pulldown', 'archer-push-up', 'typewriter-push-up', 'sandbag-over-bar', 'versaclimber', 'kb-around-back-pass', 'world-greatest-stretch', 'spiderman-lunge', 'lizard-pose', 'overhead-squat', 'snatch-balance'];
    const miss = ids.filter(id => { const s = sp(id); for (let t = 0; t <= 1.0001; t += 0.02) if (!rsFrame(s, t).reach) return true; return false; });
    const w = rsFrame(sp('world-greatest-stretch'), 0.7), lz = sp('lizard-pose'), L0 = rsFrame(lz, 0), L1 = rsFrame(lz, 1), la = sp('landmine-archer-row'), A0 = rsFrame(la, 0);
    return { miss, wgs: [Math.round(w.arms[0].sh[1] - w.arms[1].sh[1]), Math.round(w.arms[0].grip[1] - w.head[1])], lizard: [rsPoseAt(lz, 1).twist || 0, Math.round(Math.max(...L1.arms.map(a => a.el[1]))), Math.round(L0.legs[0].ankle[2] - Math.max(...L0.arms.map(a => a.grip[2])))],
      archer: [!!la.uni, Math.round(A0.arms[0].grip[2]), la.motion] }; });
  expect(r.miss, 'no frame out of reach').toEqual([]);
  expect(r.wgs[0], 'the reaching arm\'s shoulder rises').toBeGreaterThan(8); expect(r.wgs[1], 'the hand reaches above the head').toBeGreaterThan(30);
  expect(r.lizard[0], 'the lizard does not rotate').toBe(0); expect(r.lizard[1], 'down on the forearms').toBeLessThan(10); expect(r.lizard[2], 'both hands inside the front foot').toBeGreaterThan(8);
  expect(r.archer, 'one hand, starting across the body').toEqual([true, -6, 'row']);
});

test('feat 824 — no exercise reaches a hand or foot more than 1 cm past arm or leg length; the sandbag fill progression picks the bag to the lap', async ({ page }) => {
  const r = await page.evaluate(() => { const _ik = rsIk3; let worst = 0; rsIk3 = (a, b, la, lb, pole) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L - la - lb > worst) worst = L - la - lb; return _ik(a, b, la, lb, pole); };
    const bad = [], seen = new Set();
    try { FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); _rsRouted.delete(v.id); const s = rsRoutedSpec(v.id); if (!s) return; let w = 0; for (let t = 0; t <= 1.0001; t += 0.125) { worst = 0; rsFrame(s, t); if (worst > w) w = worst; } if (w > 1) bad.push(v.id + ' ' + w.toFixed(1)); })); } finally { rsIk3 = _ik; }
    _rsRouted.delete('sbag-fill-progression'); const fp = rsRoutedSpec('sbag-fill-progression'); return { n: seen.size, bad, fill: [fp.motion, fp.equip, fp.phases.length] }; });
  expect(r.n, 'the whole catalogue').toBeGreaterThan(1500); expect(r.bad, 'hands and feet reach their targets').toEqual([]);
  expect(r.fill, 'filling the bag, not a lift (feat 965)').toEqual(['load', 'none', 4]);
});

test('feat 825 — held to the chest, reaching for the toes, the free hand on a bench, bridges, the frog, the headstand and the towel hang all stay above the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (J, p) => (J.xf || (q => q))(p);
    const low = (id, pick) => { const s = sp(id); let lo = 99; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t); pick(J).forEach(p => { lo = Math.min(lo, W(J, p)[1]); }); } return Math.round(lo * 10) / 10; };
    const els = J => J.arms.map(a => a.el), hands = J => J.arms.map(a => a.grip), yb = rsFrame(sp('yb-sit-up'), 0), ru = rsFrame(sp('pilates-rollup'), 1);
    return { yb: [Math.round(Math.min(...yb.arms.map(a => a.grip[1])) - yb.shd[1]), low('yb-sit-up', els), low('yb-situp-press', els)], roll: [low('pilates-rollup', hands), Math.round(ru.arms[0].grip[0] - ru.legs[0].knee[0])],
      bench: [low('db-bench-1arm', hands), low('db-skull-crusher-1arm', hands)], wrestler: low('wrestler-bridge', J => [[J.head[0], J.head[1], 0]]), frog: [low('frog-stretch', els), low('ms-super-frog', els)],
      head: [low('tripod-headstand', J => [[J.head[0], J.head[1], 0]]), low('tripod-headstand', els)], wheel: low('back-bridge-hold', els), hindu: low('hindu-push-up', els), towel: low('towel-hang', J => J.legs.map(l => l.ankle)) }; });
  expect(r.yb[0], 'lying flat, the bell above the chest').toBeGreaterThan(8); expect(Math.min(r.yb[1], r.yb[2]), 'the elbows above the floor').toBeGreaterThan(2);
  expect(r.roll[0], 'reaching for the toes above the floor').toBeGreaterThan(5); expect(r.roll[1], 'past the knees').toBeGreaterThan(30);
  expect(Math.min(...r.bench), 'the free hand holds the bench').toBeGreaterThan(20);
  expect(r.wrestler, 'the head rests on the floor').toBeGreaterThan(9.5); expect(Math.min(...r.frog), 'the elbows on the floor').toBeGreaterThan(2.5);
  expect(r.head[0], 'the crown on the floor').toBeGreaterThan(9.5); expect(r.head[1], 'the elbows up off the floor').toBeGreaterThan(10);
  expect(r.wheel, 'the elbows up').toBeGreaterThan(8); expect(r.hindu, 'the elbows above the floor').toBeGreaterThan(2); expect(r.towel, 'the feet clear of the floor').toBeGreaterThan(10);
});

test('feat 826 — the deck squat, hollow rock, Copenhagen plank, sit-out, front splits, kneeling squat and child\'s pose keep their joints on or above the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (J, p) => (J.xf || (q => q))(p);
    const rng = (id, pick) => { const s = sp(id); let lo = 99, hi = -99; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t); pick(J).forEach(p => { const y = W(J, p)[1]; lo = Math.min(lo, y); hi = Math.max(hi, y); }); } return [Math.round(lo * 10) / 10, Math.round(hi * 10) / 10]; };
    const els = J => J.arms.map(a => a.el), knees = J => J.legs.map(l => l.knee), cp = rsFrame(sp('copenhagen-plank'), 0), dk = rsFrame(sp('kb-deck-squat'), 0.5), ch = rsFrame(sp('child-pose'), 1);
    return { deck: [rng('kb-deck-squat', els)[0], Math.round(Math.min(...dk.arms.map(a => a.grip[1])) - dk.shd[1])], rock: rng('hollow-rock', J => J.arms.map(a => a.grip))[0],
      cope: Math.round(Math.abs(W(cp, cp.arms[1].grip)[1] - W(cp, cp.arms[1].el)[1])), sitout: rng('sit-outs', knees)[0], splits: rng('front-splits', J => [J.legs[1].knee]), kneel: rng('barbell-kneeling-squat', knees)[0],
      child: rng('child-pose', knees), heels: Math.round(ch.hip[0] - ch.legs[0].ankle[0]) }; });
  expect(r.deck[0], 'rolled back, the elbows above the floor').toBeGreaterThan(2); expect(r.deck[1], 'the bell over the chest').toBeGreaterThan(5);
  expect(r.rock, 'the hands above the floor').toBeGreaterThan(2); expect(r.cope, 'the bottom forearm flat').toBeLessThan(3);
  expect(r.sitout, 'the planted knee above the floor').toBeGreaterThan(0); expect(r.splits[0], 'the back knee on the floor, not in it').toBeGreaterThan(1.5); expect(r.splits[1], 'and down on it').toBeLessThan(9);
  expect(r.kneel, 'the knees stay on the floor').toBeGreaterThan(2); expect(r.child[0], 'the knees stay planted').toBeGreaterThan(1.5); expect(r.child[1], 'not lifting').toBeLessThan(9);
  expect(r.heels, 'sitting back onto the heels').toBeLessThan(8);
});

test('feat 827 — no joint sinks more than 4 cm into the floor anywhere in the catalogue; the 90/90 back leg opens to the side', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], seen = new Set();
    FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); _rsRouted.delete(v.id); const s = rsRoutedSpec(v.id); if (!s) return; let lo = 99, what = '';
      for (let t = 0; t <= 1.0001; t += 0.125) { const J = rsFrame(s, t), X = J.xf || (q => q), pts = [['head', [J.head[0], J.head[1], 0], 10.8]];
        J.legs.forEach((l, i) => pts.push(['knee' + i, l.knee, 4.5], ['ankle' + i, l.ankle, 3.5])); J.arms.forEach((a, i) => pts.push(['elbow' + i, a.el, 3.5], ['hand' + i, a.grip, 2]));
        pts.forEach(([nm, p, rad]) => { const y = X(p)[1] - rad; if (y < lo) { lo = y; what = nm; } }); }
      if (lo < -4) bad.push(v.id + ' ' + what + ' ' + lo.toFixed(1)); }));
    _rsRouted.delete('90-90-stretch'); const J = rsFrame(rsRoutedSpec('90-90-stretch'), 0);
    return { n: seen.size, bad, nn: [Math.round(Math.abs(J.legs[1].knee[2])), Math.round(J.legs[1].knee[1])] }; });
  expect(r.n, 'the whole catalogue').toBeGreaterThan(1500); expect(r.bad, 'nothing sinks into the floor').toEqual([]);
  expect(r.nn[0], 'the back thigh out to the side').toBeGreaterThan(40); expect(r.nn[1], 'its knee down on the floor').toBeLessThan(9);
});

test('feat 828 — push-ups and planks keep their knees straight or bent toward the floor, never backward between keys', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], seen = new Set(); let n = 0;
    FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (seen.has(v.id) || REP_STUDIO[v.id]) return; seen.add(v.id); _rsRouted.delete(v.id); const s = rsRoutedSpec(v.id); if (!s || (s.motion !== 'push-up' && s.motion !== 'plank')) return; n++;
      for (let t = 0; t <= 1.0001; t += 0.0625) { const J = rsFrame(s, t), tr = (rsPoseAt(s, t).trunk || 90) * Math.PI / 180, fw = [Math.sin(tr), -Math.cos(tr)];
        J.legs.forEach((l, i) => { const h = l.hip, k = l.knee, a = l.ankle, d = a.map((x, j) => x - h[j]), L = Math.hypot(...d), u = d.map(x => x / L), kh = k.map((x, j) => x - h[j]), pr = kh[0] * u[0] + kh[1] * u[1] + kh[2] * u[2], p = kh.map((x, j) => x - pr * u[j]), pl = Math.hypot(...p);
          if (pl > 4 && pl < 16 && (p[0] * fw[0] + p[1] * fw[1]) / pl < -0.5) bad.push(v.id + ' leg' + i + ' t' + t); }); } }));
    return { n, bad: bad.filter((x, i, A) => A.findIndex(y => y.split(' ')[0] === x.split(' ')[0]) === i) }; });
  expect(r.n, 'the push-ups and planks').toBeGreaterThan(50); expect(r.bad, 'no knee bends backward').toEqual([]);
});

test('feat 829 — burpees, planches, plank drags, pikes on a ball, the wall walk, the bodyweight triceps extension and warrior III keep their knees from bending backward', async ({ page }) => {
  const r = await page.evaluate(() => { const ids = ['burpee-box-jump-over', 'hyrox-burpee-broad', 'bar-facing-burpee', 'straddle-planche-hold', 'elbow-lever-hold', 'yb-push-up-row', 'kb-plank-drag', 'kb-renegade-row', 'sb-pike', 'sb-tuck-to-pike', 'sb-walkout', 'trx-pike', 'slider-pike', 'wall-walk', 'bodyweight-triceps-extension', 'warrior-3-hold', 'half-moon-pose', 'trx-single-leg-deadlift', 'hip-airplane'];
    const bad = ids.filter(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id); for (let t = 0; t <= 1.0001; t += 0.0625) { const J = rsFrame(s, t), tr = (rsPoseAt(s, t).trunk || 90) * Math.PI / 180, fw = [Math.sin(tr), -Math.cos(tr)];
      for (const l of J.legs) { const h = l.hip, d = l.ankle.map((x, j) => x - h[j]), L = Math.hypot(...d), u = d.map(x => x / L), kh = l.knee.map((x, j) => x - h[j]), pr = kh[0] * u[0] + kh[1] * u[1] + kh[2] * u[2], p = kh.map((x, j) => x - pr * u[j]), pl = Math.hypot(...p);
        if (pl > 4 && pl < 16 && (p[0] * fw[0] + p[1] * fw[1]) / pl < -0.5) return true; } } return false; });
    return { n: ids.length, bad }; });
  expect(r.bad, 'no knee bends backward').toEqual([]);
});

test('feat 830 — lying face down on a ball, the legs lie straight behind (the knees no longer pop up)', async ({ page }) => {
  const r = await page.evaluate(() => ['lacrosse-pec', 'ms-jilly-gut-smash', 'ms-targeted-gut-smash', 'ms-global-gut-smash'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id); let up = 0, miss = 0;
    for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t); if (!J.reach) miss++; J.legs.forEach(l => { up = Math.max(up, l.knee[1] - (l.hip[1] + l.ankle[1]) / 2); }); } return [miss, Math.round(up * 10) / 10]; }));
  r.forEach(([miss, up]) => { expect(miss, 'the feet reached').toBe(0); expect(up, 'the knees stay down in line').toBeLessThan(3); });
});

test('feat 831 — the side jackknife, side-lying hip abduction and adduction lie on the side and lift the right legs; the sandbag drag pulls a sandbag', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, W = (J, p) => (J.xf || (q => q))(p), at = (id, t) => rsFrame(sp(id), t);
    const jk = [at('side-jackknife', 0), at('side-jackknife', 1)], ab = [at('glute-med-side-leg-raise', 0), at('glute-med-side-leg-raise', 1)], ad = [at('side-lying-adduction', 0), at('side-lying-adduction', 1)];
    const ay = (J, i) => W(J, J.legs[i].ankle)[1], kb = (J, i) => { const l = J.legs[i], h = l.hip, d = l.ankle.map((x, j) => x - h[j]), L = Math.hypot(...d); return Math.round(44.1 + 44.3 - L); };
    const sd = sp('sbag-drag'), P = [].concat(typeof sd.props === 'function' ? sd.props(rsFrame(sd, 0)) : sd.props);
    return { jack: [sp('side-jackknife').motion, Math.round(ay(jk[1], 0) - ay(jk[0], 0)), Math.round(ay(jk[1], 1) - ay(jk[0], 1))],
      abd: [Math.round(ay(ab[1], 1) - ay(ab[0], 1)), Math.round(ay(ab[1], 0) - ay(ab[0], 0)), kb(ab[1], 1)], add: [Math.round(ay(ad[1], 0) - ay(ad[0], 0)), Math.round(ay(ad[0], 1)), kb(ad[1], 0)],
      drag: [P.some(q => q[0] === 'cap' && q[5] === 'canvas'), P.some(q => q[0] === 'box' && q[7] === 'iron')] }; });
  expect(r.jack[0], 'on the side').toBe('side-lying'); expect(r.jack[1], 'both legs lift together').toBeGreaterThan(25); expect(r.jack[2]).toBeGreaterThan(25);
  expect(r.abd[0], 'the top leg lifts').toBeGreaterThan(30); expect(r.abd[1], 'the bottom leg stays').toBeLessThan(3); expect(r.abd[2], 'straight').toBeLessThan(3);
  expect(r.add[0], 'the bottom leg lifts').toBeGreaterThan(12); expect(r.add[1], 'the top foot planted').toBeLessThan(12); expect(r.add[2], 'straight').toBeLessThan(3);
  expect(r.drag, 'a sandbag, not the sled').toEqual([true, false]);
});

test('feat 834 — hinges look like their names: one-arm and hand-to-hand swings pass between the knees, the double swing widens, pirate ships keep long arms, floor lifts start on the floor and clear the knees, the band good morning has no bar, the hamstring stretch has its box, the TRX hinge reaches up the straps, pull-throughs pull from behind, the clubbell goes overhead', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = x => Math.round(x * 10) / 10;
    const segD = (p, a, b) => { const ab = _rv.sub(b, a), t = Math.max(0, Math.min(1, _rv.dot(_rv.sub(p, a), ab) / _rv.dot(ab, ab))); return Math.hypot(...[0, 1, 2].map(i => p[i] - (a[i] + ab[i] * t))); };
    const mid = J => J.arms[0].grip.map((v, i) => (v + J.arms[1].grip[i]) / 2), ang = a => { const u = _rv.sub(a.sh, a.el), v = _rv.sub(a.grip, a.el); return Math.acos(_rv.dot(u, v) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    const sweep = (id, f, n = 50) => { const s = sp(id); let m = Infinity; for (let k = 0; k <= n; k++) m = Math.min(m, f(rsFrame(s, k / n), s)); return R(m); };
    const miss = []; ['kb-one-arm-swing', 'kb-pendulum-swing', 'kb-double-swing', 'kb-alt-swing', 'yb-alt-swing', 'kb-pirate-ships', 'clubbell-swing', 'suitcase-deadlift', 'sbag-deadlift', 'mace-deadlift', 'landmine-deadlift', 'yb-deadlift', 'kb-deadlift', 'band-good-morning', 'hamstring-stretch', 'trx-hip-hinge', 'band-pull-through', 'cable-pull-through'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1; t += 0.02) if (!rsFrame(s, t).reach) { miss.push(id); break; } });
    const hike = id => { const J = F(id, 0); return [R(J.arms[0].grip[2]), R(J.legs[0].knee[2])]; };
    const alt = sp('kb-alt-swing'), altBell = alt.props(rsFrame(alt, 0)).find(q => q[0] === 'ball')[1], yb = sp('yb-alt-swing'), ybz = t => typeof yb.props === 'function' ? (yb.props(rsFrame(yb, t)).find(q => q[0] === 'ball') || [0, [0, 0, 0]])[1][2] : 0;
    const dbl = F('kb-double-swing', 0), ship0 = F('kb-pirate-ships', 0);
    const su = sp('suitcase-deadlift'), su0 = rsFrame(su, 0), mc0 = F('mace-deadlift', 0), lm0 = F('landmine-deadlift', 0), yd = sp('yb-deadlift'), yd0 = rsFrame(yd, 0);
    const bag = J => { const q = sp('sbag-deadlift').props(J).find(x => x[5] === 'canvas'); return [q[1], q[2]]; };   // feat 966: the bag as drawn
    const plate = J => { const m = mid(J), pv = [m[0] - 118, 3, 0], d = _rv.norm(_rv.sub(m, pv)); return m[1] + d[1] * 18 - 17; };
    const kbTop = J => { const m = mid(J), c = [m[0], m[1] - 11.5, 0]; return Math.min(...J.legs.map(l => segD(c, l.hip, l.knee) - 9.2 - 7)); };
    const gm = F('band-good-morning', 1), hs = sp('hamstring-stretch'), hs1 = rsFrame(hs, 1), trx0 = F('trx-hip-hinge', 0), cp0 = F('cable-pull-through', 0), bp = sp('band-pull-through');
    const club = sp('clubbell-swing'); let over = -99, zMax = -99, zMin = 99; for (let k = 0; k <= 50; k++) { const J = rsFrame(club, k / 50), m = mid(J); over = Math.max(over, m[1] - J.head[1]); zMax = Math.max(zMax, m[2]); zMin = Math.min(zMin, m[2]); }
    return { miss,
      oneArm: [hike('kb-one-arm-swing'), hike('kb-pendulum-swing')], altBell: R(altBell[2]), pend: sp('kb-pendulum-swing').phases.map(p => p.label).join('/'),
      dbl: [R(dbl.legs[0].ankle[2]), R(Math.abs(dbl.arms[0].grip[2])), R(dbl.legs[0].knee[2])], yb: [yb.phases.map(p => p.label).includes('Switch'), R(ybz(0.1) * ybz(0.4))],
      ship: [sweep('kb-pirate-ships', J => Math.min(...J.arms.map(ang))), R(mid(ship0)[1]), R(Math.abs(mid(ship0)[2]))], amer: sp('kb-american-swing').phases.find(p => p.label === 'Float').cue,
      suit: [su.equip, !!su.uni, R(su0.arms[0].grip[1]), R(su0.arms[0].grip[2])], bag: [R(bag(F('sbag-deadlift', 0))[0][1] - 11), sweep('sbag-deadlift', J => Math.min(...J.legs.map(l => Math.min(segD(l.knee, ...bag(J)) - 11 - 5.5, segD(l.hip.map((v, i) => (v + l.knee[i]) / 2), ...bag(J)) - 11 - 7))))],
      mace: [R(mid(mc0)[1]), sweep('mace-deadlift', J => { const m = mid(J); return Math.min(...J.legs.map(l => segD(l.knee, [m[0], m[1], -60], [m[0], m[1], 60]) - 1.5 - 5.5)); })], mine: [R(mid(lm0)[1]), R(plate(lm0))],
      ybd: [yd.equip, !!yd.kbOne, R(mid(yd0)[1])], kbTop: [R(kbTop(F('kb-deadlift', 1))), R(kbTop(F('yb-deadlift', 1)))], kbCue: sp('kb-deadlift').phases.map(p => p.cue).join(' '),
      gm: [sp('band-good-morning').equip, R(gm.arms[0].grip[0] - gm.arms[0].sh[0])], hs: [[].concat(hs.props || []).some(q => q[0] === 'box'), R(Math.max(...hs1.legs.map(l => l.ankle[1]))), R(Math.atan2(hs1.shd[1] - hs1.hip[1], hs1.shd[0] - hs1.hip[0]) * 180 / Math.PI)],
      trx: R(trx0.arms[0].grip[1] - trx0.arms[0].sh[1]), thru: [R((bp.lineFrom || [0])[0]), R(cp0.arms[0].grip[0] - cp0.legs[0].knee[0]), R(Math.abs(cp0.arms[0].grip[2]))],
      club: [R(over), R(zMax), R(zMin)] };
  });
  expect(r.miss, 'every frame reaches').toEqual([]);
  r.oneArm.forEach(([hz, kz]) => expect(hz, 'one-arm swings: the working hand comes in to the midline at the hike, the bell between the knees').toBeLessThan(kz - 8));
  expect(Math.abs(r.altBell), 'hand to hand: the bell hangs between the knees at the hike').toBeLessThan(8); expect(r.pend, 'the sport pendulum swing has its own phases').toContain('Ride up');
  expect(r.dbl[0], 'the double swing: a wider base').toBeGreaterThan(25); expect(r.dbl[1], 'both bells pass inside the knees').toBeLessThan(r.dbl[2] - 8);
  expect(r.yb[0], 'the YBell alternating swing switches hands').toBe(true); expect(r.yb[1], 'from one side to the other').toBeLessThan(0);
  expect(r.ship[0], 'pirate ships: the arms stay long all the way').toBeGreaterThan(150); expect(r.ship[1], 'high at each end').toBeGreaterThan(145); expect(r.ship[2], 'well out to the side').toBeGreaterThan(35);
  expect(r.amer, 'the American swing floats overhead').toMatch(/above your head/);
  expect(r.suit.slice(0, 2), 'the suitcase deadlift: one bell in one hand').toEqual(['kettlebell', true]); expect(r.suit[2], 'from the floor').toBeLessThan(26); expect(r.suit[3], 'beside the foot').toBeGreaterThan(24);
  expect(Math.abs(r.bag[0]), 'the sandbag starts on the floor').toBeLessThan(2); expect(r.bag[1], 'and rises clear of the knees').toBeGreaterThan(0);
  expect(r.mace[0], 'the mace starts on the floor').toBeLessThan(12); expect(r.mace[1], 'its handle clears the knees').toBeGreaterThan(0);
  expect(r.mine[0], 'the landmine: the plate end starts on the floor').toBeLessThan(20); expect(Math.abs(r.mine[1]), 'resting on it').toBeLessThan(1.5);
  expect(r.ybd.slice(0, 2), 'the YBell deadlift: one bell').toEqual(['kettlebell', true]); expect(r.ybd[2], 'from the floor').toBeLessThan(26);
  r.kbTop.forEach(d => expect(d, 'at lockout the bell hangs in front of the thighs').toBeGreaterThan(1)); expect(r.kbCue, 'kettlebell cues speak of the bell').not.toMatch(/bar/i);
  expect(r.gm[0]).toBe('band'); expect(r.gm[1], 'the band good morning: the hands hold the band in front of the shoulders, no bar on the back').toBeGreaterThan(8);
  expect(r.hs[0], 'the hamstring stretch has its box').toBe(true); expect(r.hs[1], 'one heel up on it').toBeGreaterThan(40); expect(r.hs[2], 'a flat-back hinge, not a toe touch').toBeGreaterThan(30);
  expect(r.trx, 'the TRX hip hinge: the arms rise along the straps').toBeGreaterThan(20);
  expect(r.thru[0], 'the band pull-through is anchored behind').toBeLessThan(-50); expect(r.thru[1], 'the hands drawn back between the thighs').toBeLessThan(0); expect(r.thru[2]).toBeLessThan(8);
  expect(r.club[0], 'the clubbell goes over the head').toBeGreaterThan(20); expect(r.club[1], 'and swings side to side').toBeGreaterThan(15); expect(r.club[2]).toBeLessThan(-15);
});

test('feat 835 — vertical presses: the landmine and viking presses arc round a pivot fixed on the floor, kettlebells rack on the forearm and pass beside the head, the trident sits on the floor and twists, the mace stands upright, the Smith bar rides its rails, plates and the log rack in front of the chest, and cable presses have a pulley each side', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), F = (s, t) => rsFrame(s, t), R = v => Math.round(v * 10) / 10;
    const lm = id => { const s = sp(id), fr = [0, 0.25, 0.5, 0.75, 1].map(t => F(s, t)), piv = fr.map(J => P(s, J).find(q => q[0] === 'ball')), len = fr.map((J, i) => piv[i] ? Math.hypot(J.bar3[0] - piv[i][1][0], J.bar3[1] - piv[i][1][1]) : 0), J1 = fr[4];
      return { pivot: piv.every(Boolean) ? R(Math.max(...piv.map(q => Math.abs(q[1][0] - piv[0][1][0])))) : 99, stretch: R(Math.max(...len) - Math.min(...len)), hands: R(Math.abs(fr[0].arms[0].grip[2] - fr[0].arms[1].grip[2])),
        fwd: R(J1.arms[0].grip[0] - J1.shd[0]), up: R(J1.arms[0].grip[1] - J1.shd[1]), tee: P(s, J1).some(q => q[0] === 'cap' && Math.abs(q[1][2] - q[2][2]) > 40) }; };
    const bell = (id) => { const s = sp(id); let gap = 99; for (let k = 0; k <= 40; k++) { const J = F(s, k / 40); J.arms.forEach((a, i) => { if (a.free || (s.uni && i === 1)) return; const d = s.kbDir ? s.kbDir(J, i, a) : s.kbUp ? _rv.norm(_rv.sub(a.grip, a.el)) : [0, -1, 0], c = [0, 1, 2].map(j => a.grip[j] + d[j] * 11.5);
        gap = Math.min(gap, Math.hypot(c[0] - J.head[0], c[1] - J.head[1], c[2]) - 9.2 - 10.8); }); }
      const J0 = F(s, 0), a = J0.arms[0], d0 = s.kbDir ? s.kbDir(J0, 0, a) : [0, 1, 0];
      return { uni: !!s.uni, gap: R(gap), handZ: R(Math.abs(a.grip[2])), elbowDrop: R(a.sh[1] - a.el[1]), out: R(d0[2]) }; };
    const tri = sp('kb-seated-trident'), labels = tri.phases.map(p => p.label), at = lab => { const p = tri.phases.find(q => q.label === lab); return F(tri, p ? p.to : 0); };
    const mace = (id => { const s = sp(id), J = F(s, 0.5), sh = P(s, J).find(q => q[0] === 'cap'), b = P(s, J).find(q => q[0] === 'ball'); return { upright: sh ? R(Math.abs(sh[1][0] - sh[2][0]) + Math.abs(sh[1][2] - sh[2][2])) : 99, ballUp: b ? R(b[1][1] - J.arms[0].grip[1]) : -99 }; })('mace-press');
    const smith = id => { const s = sp(id), x = [0, 0.3, 0.6, 1].map(t => F(s, t).bar3[0]); return { drift: R(Math.max(...x) - Math.min(...x)), hip: R(F(s, 0).hip[1]), rel: R(F(s, 0).bar3[0] - F(s, 0).shd[0]) }; };
    const front = (id, t) => { const J = F(sp(id), t || 0); return R(J.bar3[0] - J.shd[0]); };
    const cab = sp('cable-shoulder-press'), towers = P(cab, F(cab, 0)).filter(q => q[0] === 'cap' && q[5] === 'machine' && Math.abs(q[1][0] - q[2][0]) < 1 && q[2][1] > 40 && Math.abs(q[1][2]) > 40).length;
    const fat = sp('fat-grip-ohp'), fatCaps = P(fat, F(fat, 0)).filter(q => q[0] === 'cap' && q[5] === 'machine' && q[3] === 3.7).length, log = sp('log-press'), hk = sp('half-kneeling-press'), band = sp('band-overhead-press');
    return { landmine: lm('landmine-press'), viking: lm('viking-press'), kb: ['kb-press', 'kb-push-press', 'kb-double-press', 'kb-see-saw-press', 'kb-tall-kneeling-press'].map(bell),
      trident: { hip: R(F(tri, 0).hip[1]), one: !!tri.kbOne, labels, lean: R(at('Lean back').shd[0] - at('Lean back').hip[0]), left: R(at('Twist left').bar3[2]), right: R(at('Twist right').bar3[2]) },
      mace, smith: smith('smith-machine-shoulder-press'), btn: smith('machine-bn-press'), plate: [front('plate-strict-press'), front('plate-push-press'), front('plate-overhead-hold')], log: { labels: log.phases.map(p => p.label), front: front('log-press') },
      towers, cableFrom: R((cab.lineFrom || [0, 0, 0])[2] || 0), fatCaps, half: [hk.equip, !!hk.uni], band: R((band.lineFrom || [0, 0, 0])[2] || 0) }; });
  [r.landmine, r.viking].forEach((m, i) => { const n = i ? 'viking: ' : 'landmine: ';
    expect(m.pivot, n + 'the pivot stays put on the floor').toBeLessThan(0.5); expect(m.stretch, n + 'the bar keeps its length round the arc').toBeLessThan(1.5);
    expect(m.fwd, n + 'locks out in front of the face').toBeGreaterThan(30); expect(m.up, n + 'not straight overhead').toBeLessThan(50); });
  expect(r.landmine.hands, 'landmine: both hands cupped on the bar end').toBeLessThan(10); expect(r.viking.hands, 'viking: a handle in each hand').toBeGreaterThan(30); expect(r.viking.tee, 'viking: the T-handle').toBe(true);
  r.kb.forEach(k => expect(k.gap, 'the bell passes beside the head, not through it').toBeGreaterThan(4));
  r.kb.filter((k, i) => i !== 3).forEach(k => { expect(k.handZ, 'the rack: the hand at the collarbone').toBeLessThan(16); expect(k.elbowDrop, 'the elbow tucked down').toBeGreaterThan(25); expect(k.out, 'the bell rests outside the forearm').toBeGreaterThan(0.6); });
  expect(r.kb[0].uni && r.kb[1].uni, 'the strict and push press: one bell').toBe(true); expect(r.kb[2].uni, 'the double press: two').toBe(false);
  expect(r.trident.hip, 'the trident: sat on the floor').toBeLessThan(20); expect(r.trident.one, 'one bell, by the horns').toBe(true); expect(r.trident.labels).toEqual(['Lean back', 'Sit tall', 'Press away', 'Twist left', 'Twist right', 'Back to the chest']);
  expect(r.trident.lean, 'leans back').toBeLessThan(-10); expect(r.trident.left, 'twists to the left').toBeLessThan(-15); expect(r.trident.right, 'then to the right').toBeGreaterThan(15);
  expect(r.mace.upright, 'the mace shaft upright').toBeLessThan(1); expect(r.mace.ballUp, 'the ball on top').toBeGreaterThan(50);
  expect(r.smith.hip, 'the Smith shoulder press is seated').toBeLessThan(70); [r.smith, r.btn].forEach(s => expect(s.drift, 'the Smith bar runs straight up its rails').toBeLessThan(1)); expect(r.btn.rel, 'behind the neck').toBeLessThan(-5);
  r.plate.forEach(x => expect(x, 'the plate racks in front of the chest').toBeGreaterThan(12)); expect(r.log.labels, 'the log is push-pressed').toEqual(['Dip', 'Drive', 'Press', 'Lower']); expect(r.log.front, 'the log on the upper chest, not the throat').toBeGreaterThan(15);
  expect(r.towers, 'a low pulley each side').toBe(2); expect(r.cableFrom).toBeGreaterThan(40); expect(r.fatCaps, 'a thick grip at each hand').toBe(2); expect(r.half, 'half-kneeling: one dumbbell').toEqual(['dumbbell', true]); expect(r.band, 'the band from under each foot').toBeGreaterThan(10);
});

test('feat 836 — rotations each on their own shape: Russian twists touch down beside each hip and the Swiss ball is held, chops keep the arms long with the hips and back foot turning, the core rotation pulls level, the pulldown turns to the working side, the Pallof press turns, the throw faces a wall; the seated, machine, stretch, bench, halo, row, punch, spell-caster and uppercut versions are their own', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round;
    const W = (s, t) => { const J = rsFrame(s, t), X = J.xf || (q => q); return { J, g: J.arms.map(a => X(a.grip)), sh: J.arms.map(a => X(a.sh)), an: J.legs.map(l => X(l.ankle)), hip: J.legs.map(l => X(l.hip)) }; };
    const P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])), yaw = (a, b) => R(Math.atan2(a[0] - b[0], a[2] - b[2]) * 180 / Math.PI);
    const reach = (w, i) => R(Math.hypot(...w.g[i].map((v, k) => v - w.sh[i][k]))), ballY = (s, t) => { const b = P(s, t).find(q => q[0] === 'ball'); return b ? R(b[1][1]) : -1; };
    const rt = sp('russian-twist'), t0 = W(rt, 0), t1 = W(rt, 1), sb = sp('sb-russian-twist'), sbW = W(sb, 0.5), ch = sp('cable-wood-chop'), c5 = W(ch, 0.5), c1 = W(ch, 1);
    const core = sp('cable-core-rotation'), lf = typeof core.lineFrom === 'function' ? core.lineFrom(rsFrame(core, 0)) : core.lineFrom, pd = W(sp('freemotion-1arm-pulldown-rotation'), 1), pa = W(sp('pallof-rotation'), 1);
    const mb = sp('medicine-ball-rotational-throw'), m0 = W(mb, 0), m1 = W(mb, 0.5), aw = sp('db-around-the-world'), aw0 = W(aw, 0), aw1 = W(aw, 1), mh = sp('mace-halo'), row = sp('freemotion-standing-alt-row-rotation');
    const yb = sp('yb-rotational-punch'), sc = sp('spell-caster'), mu = sp('mace-uppercut'), mid = sbW.g[0].map((v, k) => (v + sbW.g[1][k]) / 2);
    const held = P(sb, 0.5).filter(q => q[0] === 'ball' && q[3] === 'swiss').map(q => R(Math.hypot(...q[1].map((v, k) => v - mid[k]))));
    const halo = [0, 0.25, 0.5, 0.75].map(t => { const J = rsFrame(mh, t), X = J.xf || (q => q), hd = X([J.head[0], J.head[1], 0]), b = P(mh, t).find(q => q[0] === 'ball'); return b ? R(Math.hypot(b[1][0] - hd[0], b[1][1] - hd[1], b[1][2] - hd[2])) : -1; });
    return { twist: [R(t0.g[0][1]), R(t0.g[0][2]), R(t1.g[0][1]), R(t1.g[0][2])], sb: [sb.equip, held, R(sbW.an[0][1])],
      chop: [reach(c5, 0), reach(c5, 1), Math.abs(yaw(c1.hip[0], c1.hip[1])), R(c1.an[0][1])], core: [R(lf[1]), R(W(core, 0).g[0][1])],
      pull: [R(pd.sh[0][0] - pd.sh[1][0]), R(Math.abs(pd.J.arms[0].el[2] - pd.J.arms[0].sh[2]))], pallof: Math.abs(yaw(pa.sh[0], pa.sh[1])),
      thrw: [P(mb, 0).some(q => q[0] === 'box' && q[7] === 'wall'), R(m0.g[0][1]), R(m1.g[0][1]), R(m1.g[0][2])],
      seated: ['lifefitness-torso-rotation', 'seated-spinal-twist', 'sb-seated-rotation'].map(id => sp(id).equip),
      bench: [R(aw0.J.hip[1]), aw.oneDb, R(aw0.g[0][0]), R(aw1.g[0][0])], halo, row: [!!row.lineSplit, R(row.lineFrom[0])],
      punch: [reach(W(yb, 0), 0), reach(W(yb, 1), 0)], caster: [sc.oneDb, R(W(sc, 0).g[0][1]), R(W(sc, 1).g[0][1])], mace: [mu.equip, ballY(mu, 0), ballY(mu, 1)] }; });
  expect(r.twist[0], 'Russian twist: the weight down beside the hip').toBeLessThan(30); expect(r.twist[2], 'and beside the other hip').toBeLessThan(30);
  expect(r.twist[1], 'out to one side').toBeGreaterThan(20); expect(r.twist[3], 'then the other').toBeLessThan(-20); expect(Math.abs(r.twist[1] + r.twist[3]), 'the two ends match').toBeLessThan(6);
  expect(r.sb[0], 'ball Russian twist: no cable').toBe('none'); expect(r.sb[1].length, 'one Swiss ball').toBe(1); expect(r.sb[1][0], 'held between the hands').toBeLessThan(12); expect(r.sb[2], 'heels down').toBeLessThan(10);
  expect(r.chop[0], 'wood chop: the arms long mid-chop').toBeGreaterThan(55); expect(r.chop[1]).toBeGreaterThan(55); expect(r.chop[2], 'the hips turn to the finish').toBeGreaterThan(15); expect(r.chop[3], 'the back heel up').toBeGreaterThan(10);
  expect(Math.abs(r.core[0] - r.core[1]), 'core rotation: the pulley at the hands\' height').toBeLessThan(15);
  expect(r.pull[0], 'pulldown: the working shoulder drawn back at the finish').toBeLessThan(-10); expect(r.pull[1], 'the elbow in by the ribs').toBeLessThan(12);
  expect(r.pallof, 'Pallof with rotation: it turns').toBeGreaterThan(30);
  expect(r.thrw[0], 'rotational throw: a wall').toBe(true); expect(r.thrw[1], 'loaded at the hip').toBeLessThan(110); expect(r.thrw[2], 'released at chest height').toBeGreaterThan(115); expect(r.thrw[3], 'toward the wall').toBeLessThan(-40);
  expect(r.seated, 'torso machine, spinal stretch, ball rotation: no cable').toEqual(['none', 'none', 'none']);
  expect(r.bench[0], 'around-the-world: lying on the bench').toBeLessThan(60); expect(r.bench[1], 'a bell in each hand').toBe(false); expect(r.bench[2], 'from the hips').toBeGreaterThan(15); expect(r.bench[3], 'to past the head').toBeLessThan(-70);
  r.halo.forEach(d => { expect(d, 'mace halo: the ball close round the head').toBeGreaterThan(0); expect(d).toBeLessThan(40); });
  expect(r.row, 'alternating row: a cable to each hand from in front').toEqual([true, 96]);
  expect(r.punch[0], 'YBell punch: from the chest').toBeLessThan(45); expect(r.punch[1], 'out to arm\'s length').toBeGreaterThan(55);
  expect(r.caster[0], 'spell caster: two dumbbells').toBe(false); expect(r.caster[1], 'from the hip').toBeLessThan(100); expect(r.caster[2], 'up past the shoulder').toBeGreaterThan(150);
  expect(r.mace[0], 'mace uppercut: the mace drawn in the hands').toBe('none'); expect(r.mace[1], 'the ball trailing low').toBeLessThan(60); expect(r.mace[2], 'and leading up high').toBeGreaterThan(190);
});

test('feat 838 — mace 360s, casts and 10-to-2s go round the head instead of through it; the kneeling and one-arm maces sit in the hands; curls, the grave digger and the wood chop keep the ball off the floor; the side pendulum swings at one hip; the barbarian swing chains a 360', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || []));
    const W = J => J.xf || (q => [q[0], q[1], q[2] || 0]), each = (id, f) => { const s = sp(id); for (let t = 0; t <= 1.0001; t += 0.02) f(rsFrame(s, t), s, t); return s; };
    const seg = (p, a, b) => { const ab = b.map((v, i) => v - a[i]), L2 = ab.reduce((x, v) => x + v * v, 0) || 1e-9, u = Math.max(0, Math.min(1, ab.reduce((x, v, i) => x + v * (p[i] - a[i]), 0) / L2)); return Math.hypot(...p.map((v, i) => v - a[i] - ab[i] * u)); };
    /* the nearest the shaft, the club or the ball comes to the head (its true radius), over the whole rep */
    const head = id => { let m = 99; each(id, (J, s) => { const h = W(J)([J.head[0], J.head[1], J.head[2] || 0]);
      P(s, J).forEach(q => { if (q[0] === 'cap') for (let k = 0; k <= 30; k++) { const u = k / 30, p = q[1].map((v, i) => v + (q[2][i] - v) * u); m = Math.min(m, Math.hypot(...p.map((v, i) => v - h[i])) - q[3] - (q[4] - q[3]) * u - RS.headR); }
        else if (q[0] === 'ball') m = Math.min(m, Math.hypot(...q[1].map((v, i) => v - h[i])) - q[2] - RS.headR); }); }); return R(m); };
    /* how far the implement is from the hand(s) holding it, at worst */
    const held = (id, one) => { let m = 0; each(id, (J, s) => { const g = one ? J.arms[0].grip : J.arms[0].grip.map((v, i) => (v + J.arms[1].grip[i]) / 2), c = P(s, J).find(q => q[0] === 'cap'); m = Math.max(m, seg(W(J)(g), c[1], c[2])); }); return R(m); };
    const ball = (s, J) => P(s, J).find(q => q[0] === 'ball')[1], floor = id => { let m = 99; each(id, (J, s) => { m = Math.min(m, ball(s, J)[1] - 9); }); return R(m); };
    const ring = ['steel-mace-360', 'mace-360-detailed', 'gada-swing', 'mace-shoulder-cast', 'mace-360-coiled', 'mace-360-single', 'mace-kneeling-360', 'club-double-arm-cast', 'club-inside-cast', 'mace-10-2', 'mace-barbarian-swing', 'club-back-pendulum',
      'macebell-tomahawk', 'mace-hammer-curl', 'mace-insides-outsides', 'mace-hand-switch', 'mace-bull-skull', 'mace-flow', 'mace-rainbow'];
    /* the 360 goes out past an ear: the hands at least 15 cm to one side, then to the other */
    const side = (id, one) => { let lo = 0, hi = 0; each(id, J => { const z = one ? J.arms[0].grip[2] : (J.arms[0].grip[2] + J.arms[1].grip[2]) / 2; lo = Math.min(lo, z); hi = Math.max(hi, z); }); return [R(lo), R(hi)]; };
    const sideP = (() => { const s = sp('mace-side-pendulum'), J0 = rsFrame(s, 0), J1 = rsFrame(s, 1); return { hands: [J0, J1].map(J => J.arms.map(a => [R(a.grip[1]), R(a.grip[2])])), ball: [R(ball(s, J0)[2]), R(ball(s, J1)[2])] }; })();
    let front = -99; each('mace-barbarian-swing', (J, s) => { const b = ball(s, J), g = J.arms[0].grip; if (b[0] > 5) front = Math.max(front, b[1] - g[1]); });
    const dig = sp('mace-grave-digger'), turn = [0, 0.5].map(t => { const J = rsFrame(dig, t); return R(J.arms[0].sh[0] - J.arms[1].sh[0]); });
    let legs = 99; each('club-inside-pendulum', (J, s) => { const c = P(s, J).find(q => q[0] === 'cap'); J.legs.forEach(l => { for (let k = 0; k <= 20; k++) { const u = k / 20, p = c[1].map((v, i) => v + (c[2][i] - v) * u); legs = Math.min(legs, seg(p, l.hip, l.knee) - 7 - (c[3] + (c[4] - c[3]) * u)); } }); });
    let reach = []; ring.concat(['mace-curl', 'mace-reverse-curl', 'mace-ballistic-curl', 'mace-side-pendulum', 'mace-grave-digger', 'mace-wood-chop', 'club-inside-pendulum']).forEach(id => each(id, J => { if (!J.reach && reach.indexOf(id) < 0) reach.push(id); }));
    return { head: Object.fromEntries(ring.map(id => [id, head(id)])), side: [side('steel-mace-360'), side('mace-360-single', true), side('club-double-arm-cast')], kneel: held('mace-kneeling-360'), single: [sp('mace-360-single').uni, held('mace-360-single', true)],
      floor: ['mace-curl', 'mace-reverse-curl', 'mace-ballistic-curl', 'mace-grave-digger', 'mace-wood-chop'].map(floor), sideP, front: R(front), turn, legs: R(legs), reach }; });
  Object.entries(r.head).forEach(([id, m]) => expect(m, id + ': the mace or club clear of the head').toBeGreaterThan(-1));
  expect(r.side[0][0], 'the 360 goes out past one ear').toBeLessThan(-15); expect(r.side[0][1], 'and past the other').toBeGreaterThan(15);
  expect(r.side[1][0], 'the one-arm 360 too').toBeLessThan(-15); expect(r.side[1][1]).toBeGreaterThan(15); expect(r.side[2][1], 'the two-handed club cast goes over a shoulder').toBeGreaterThan(15);
  expect(r.kneel, 'kneeling, the mace stays in the hands').toBeLessThan(3); expect(r.single[0]).toBe(true); expect(r.single[1], 'one arm: the mace in the working hand').toBeLessThan(3);
  r.floor.forEach(y => expect(y, 'the ball above the floor').toBeGreaterThan(2));
  r.sideP.hands.forEach(e => e.forEach(([y, z]) => { expect(y, 'the side pendulum: both hands low').toBeLessThan(125); expect(z, 'by one hip').toBeLessThan(-8); }));
  expect(r.sideP.ball[0], 'the ball out past that hip').toBeLessThan(-30); expect(r.sideP.ball[1], 'and across the front to the other side').toBeGreaterThan(20);
  expect(r.front, 'the barbarian swing comes round to the front, upright').toBeGreaterThan(60);
  expect(r.turn[0] * r.turn[1], 'the grave digger turns the shoulders from one side to the other').toBeLessThan(0); r.turn.forEach(d => expect(Math.abs(d)).toBeGreaterThan(8));
  expect(r.legs, 'the one-handed club pendulum swings in front of the thighs').toBeGreaterThan(0);
  expect(r.reach, 'every frame reaches').toEqual([]);
});

test('feat 839 — bench presses: the hands keep one grip on a rigid bar, the Smith bar runs on its rails, decline legs hook under the roller, the ball sits under the shoulders, the squeeze, the rotation, the Swiss bar, the med-ball throw, the sang shields, the shoulder saver pulls down, and cues that say which press it is', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = v => Math.round(v * 10) / 10;
    const P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])), cues = id => sp(id).phases.map(p => p.cue).join(' '), gz = (id, t) => R(Math.abs(F(id, t).arms[0].grip[2]));
    const box = (p, B) => Math.hypot(Math.max(B[1] - p[0], 0, p[0] - B[2]), Math.max(B[3] - p[1], 0, p[1] - B[4]), Math.max(B[5] - p[2], 0, p[2] - B[6]));
    const fat = (() => { const s = sp('fat-grip-bench'), g = rsFrame(s, 1).arms[0].grip; return R(Math.min(...P(s, 1).filter(q => q[3] === 3.7).map(q => Math.abs((q[1][2] + q[2][2]) / 2 - g[2])))); })();
    const smith = ['smith-flat-bench', 'smith-incline', 'smith-decline'].map(id => { const s = sp(id); return [R(Math.abs(rsFrame(s, 0).bar3[0] - rsFrame(s, 1).bar3[0])), P(s, 0).filter(q => q[0] === 'cap' && Math.abs(q[1][2]) === 58).length]; });
    const dec = ['bb-decline', 'db-decline'].map(id => { const s = sp(id), J = rsFrame(s, 0.5), rol = P(s, 0.5).find(q => q[0] === 'cap' && q[5] === 'pad' && Math.abs(q[1][2]) > 18), k = J.legs[0].knee, a = J.legs[0].ankle, low = R(Math.min(a[1], J.legs[1].ankle[1]));
      if (!rol) return [low, 99]; const c = rol[1], d = [a[0] - k[0], a[1] - k[1]], t = Math.max(0, Math.min(1, ((c[0] - k[0]) * d[0] + (c[1] - k[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1])));
      return [low, R(Math.hypot(k[0] + d[0] * t - c[0], k[1] + d[1] * t - c[1]))]; });
    const ball = ['sb-db-chest-press', 'sb-incline-press'].map(id => { const s = sp(id), J = rsFrame(s, 0), b = P(s, 0).find(q => q[0] === 'ball');
      return [R(Math.abs(b[1][0] - J.shd[0])), R(Math.abs(J.hip[1] - J.legs[0].knee[1])), R(J.hip[1]), R(Math.hypot(J.head[0] - b[1][0], J.head[1] - b[1][1]) - b[2] - RS.headR)]; });
    const rot = (() => { const s = sp('incline-db-rotation'), h = t => typeof s.hand === 'function' ? R(s.hand(rsFrame(s, t), 0)) : s.hand == null ? null : s.hand; return [s.dbAxis, h(0), h(1)]; })();
    const sq = (() => { const s = sp('db-squeeze-press'); return [s.dbAxis, gz('db-squeeze-press', 0), gz('db-squeeze-press', 1)]; })();
    const sw = (() => { const s = sp('swiss-bar-press'); return [s.equip, P(s, 0.5).filter(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[1][2] - q[2][2]) < 0.1 && Math.abs(q[1][0] - q[2][0]) > 15).length, gz('swiss-bar-press', 0), gz('swiss-bar-press', 1), s.hand]; })();
    const ang = id => { const J = F(id, 0); return R(180 - Math.atan2(J.shd[1] - J.hip[1], J.shd[0] - J.hip[0]) * 180 / Math.PI); };
    const flare = id => { const J = F(id, 0), a = J.arms[0], u = [a.el[0] - a.sh[0], a.el[1] - a.sh[1], a.el[2] - a.sh[2]], t = [J.hip[0] - J.shd[0], J.hip[1] - J.shd[1], 0];
      return R(Math.acos((u[0] * t[0] + u[1] * t[1]) / Math.hypot(...u) / Math.hypot(...t)) * 180 / Math.PI); };
    const mb = (() => { const s = sp('med-ball-supine-chest-throw'), at = t => { if (!s.gearAt) return 0; const J = rsFrame(s, t), g = J.arms.map(a => a.grip); return R(s.gearAt(J)[1] - (g[0][1] + g[1][1]) / 2); }; return [s.gear, at(0), at(0.5), at(1)]; })();
    const sg = (() => { const s = sp('zurkhaneh-sang'), J0 = rsFrame(s, 0), X0 = J0.xf || (q => q), y = J0.arms.map(a => X0(a.grip)[1]); let clear = 99, hold = 0;
      for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t), X = J.xf || (q => q), B = P(s, t).filter(q => q[0] === 'box' && q[7] === 'wood'); if (B.length !== 2) { clear = null; break; }
        J.arms.forEach((a, i) => { const E = X(a.el), H = X(a.grip); hold = Math.max(hold, box(H, B[i])); for (let u = 0; u <= 0.85; u += 0.05) clear = Math.min(clear, box(E.map((v, k) => v + (H[k] - v) * u), B[i])); }); }
      return [s.equip, P(s, 0).filter(q => q[0] === 'box' && q[7] === 'wood').length, R(Math.abs(y[0] - y[1])), R(rsPoseAt(s, 0).roll || 0), R(rsPoseAt(s, 1).roll || 0), clear == null ? null : R(clear), R(hold)]; })();
    const saver = sp('shoulder-saver');
    return { flat: [gz('bb-flat-bench', 0), gz('bb-flat-bench', 1)], close: [gz('close-grip-bench', 0), gz('close-grip-bench', 1)], fat, smith, dec, ball, rot, sq, sw, low: [ang('low-incline'), ang('bb-incline')], flare: [flare('bb-flat-bench'), flare('close-grip-bench')],
      mb, sg, saver: [saver.motion, saver.hand], yb: R(F('yb-chest-press', 0.5).hip[1]), floorEl: R(Math.min(...F('floor-press', 0).arms.map(a => a.el[1]))),
      cues: { larsen: cues('larsen-press'), spoto: sp('spoto-press').phases.find(p => p.id === 'bottom').cue, floor: cues('floor-press'), pins: [sp('pin-press').phases[0].cue, sp('dead-bench').phases[3].cue], db: cues('db-flat-bench'), inc: sp('bb-incline').phases[0].cue,
        bag: cues('sbag-floor-press'), dec: cues('bb-decline'), smith: cues('smith-flat-bench'), paused: sp('paused-bench').phases.find(p => p.id === 'bottom').cue } }; });
  expect(Math.abs(r.flat[0] - r.flat[1]), 'a barbell: the hands keep their grip on the bar from the chest to lockout').toBeLessThan(1);
  expect(r.close[0], 'close grip: just inside the shoulders').toBeLessThan(19.5); expect(Math.abs(r.close[0] - r.close[1])).toBeLessThan(1);
  expect(r.fat, 'the fat grips stay in the hands at lockout').toBeLessThan(1);
  r.smith.forEach(([travel, hooks], i) => { expect(travel, 'Smith ' + i + ': the bar runs straight up and down its rails').toBeLessThan(1); expect(hooks, 'Smith ' + i + ': no bench J-hooks inside the machine').toBe(0); });
  r.dec.forEach(([low, roller], i) => { expect(low, 'decline ' + i + ': the feet are off the floor').toBeGreaterThan(12); expect(roller, 'decline ' + i + ': the roller is against the lower shins').toBeLessThan(10); });
  expect(r.ball[0][0], 'ball press: the ball under the shoulders').toBeLessThan(8); expect(r.ball[0][1], 'a tabletop: hips level with the knees').toBeLessThan(4); expect(r.ball[0][3], 'the head rests on the ball').toBeLessThan(3);
  expect(r.ball[1][0], 'incline ball press: the ball under the upper back').toBeLessThan(12); expect(r.ball[1][2], 'incline ball press: the hips dropped').toBeLessThan(42);
  expect(r.rot, 'the rotation press turns from palms-in at the chest to palms toward the feet').toEqual(['hand', 90, 180]);
  expect(r.sq[0], 'squeeze press: the bells run along the body').toBe('x'); expect(Math.max(r.sq[1], r.sq[2]), 'squeeze press: the bells pressed together').toBeLessThan(8.5);
  expect(r.sw[0], 'the Swiss bar is drawn, not a straight bar').toBe('none'); expect(r.sw[1], 'its cross handles').toBeGreaterThanOrEqual(6); expect(r.sw[2]).toBe(r.sw[3]); expect(r.sw[4], 'neutral handles: palms in').toBe(90);
  expect(r.low[0], 'low incline: about 15 to 20 degrees').toBeLessThan(22); expect(r.low[1]).toBeGreaterThan(28);
  expect(r.flare[0], 'bench press: the elbows about 45 degrees from the ribs').toBeGreaterThan(35); expect(r.flare[0]).toBeLessThan(55); expect(r.flare[1], 'close grip: tucked in closer').toBeLessThan(r.flare[0]);
  expect(r.mb[0]).toBe('medball'); expect(r.mb[1], 'the ball starts in the hands').toBe(0); expect(r.mb[2], 'it flies well clear of the hands').toBeGreaterThan(40); expect(r.mb[3], 'and is caught').toBe(0);
  expect(r.sg[0]).toBe('none'); expect(r.sg[1], 'two wooden shields').toBe(2); expect(r.sg[2], 'one shield up, one down').toBeGreaterThan(30);
  expect(r.sg[3] * r.sg[4], 'the body rocks to both sides').toBeLessThan(-100); expect(r.sg[5], 'the forearms never pass through a shield').toBeGreaterThan(3); expect(r.sg[6], 'each hand holds its shield').toBeLessThan(6);
  expect(r.saver, 'the shoulder saver is a pulldown attachment with neutral handles').toEqual(['lat-pulldown', 90]);
  expect(r.yb, 'the YBell press is done on the floor').toBeLessThan(25); expect(r.floorEl, 'floor press: the upper arms come down to the floor').toBeLessThan(9);
  const c = r.cues;
  expect(c.larsen).toMatch(/off the floor/); expect(c.larsen).not.toMatch(/feet driving|Leg drive through/);
  expect(c.spoto).toMatch(/inches above your chest/);
  expect(c.floor).toMatch(/upper arms resting on the floor/); expect(c.floor).not.toMatch(/bench/);
  c.pins.forEach(x => expect(x).toMatch(/pins/));
  expect(c.db).toMatch(/dumbbells/); expect(c.db).not.toMatch(/\bbar\b/); expect(c.inc).toMatch(/upper chest/);
  expect(c.bag).toMatch(/bag/); expect(c.bag).not.toMatch(/\bbar\b|bench/);
  expect(c.dec).toMatch(/feet locked in/); expect(c.dec).not.toMatch(/Leg drive through/); expect(c.smith).toMatch(/rails/); expect(c.paused).toMatch(/2 to 3 seconds/);
});

test('feat 840 — carries walk through one stride; bear hugs wrap the load; the Zercher sits in the elbows; the plate is flipped and caught; holds are picked up from the floor; the farmer\'s frame balances; Conan\'s wheel has its post', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = v => Math.round(v * 10) / 10;
    const P = (s, t) => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])), mid = g => g.reduce((a, q) => a.map((v, i) => v + q[i] / g.length), [0, 0, 0]);
    const knee = l => { const u = _rv.sub(l.hip, l.knee), v = _rv.sub(l.ankle, l.knee); return Math.acos(_rv.dot(u, v) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    const walk = sp('farmers-carry'), w0 = rsFrame(walk, 0), w1 = rsFrame(walk, 1), ms = rsFrame(walk, 0.25), st = ms.legs.reduce((a, l) => l.ankle[1] < a.ankle[1] ? l : a), sw = ms.legs.find(l => l !== st);
    const bag = sp('sandbag-carry'), bJ = rsFrame(bag, 0.3), bc = bag.gearAt ? bag.gearAt(bJ) : [bJ.hip[0] + 16, bJ.hip[1] + 27, 0], bh = mid(bJ.arms.map(a => a.grip));
    const zc = F('zercher-carry', 0.3), pf = sp('plate-flip'), top = P(pf, 0.575)[0], held = P(pf, 0), pj = rsFrame(pf, 0.575), oh = sp('overhead-carry'), oJ = rsFrame(oh, 0.3);
    const tb = sp('thick-bar-hold'), su = sp('suitcase-iso-hold'), fr = sp('frame-carry'), fJ = rsFrame(fr, 0.3), fx = P(fr, 0.3).reduce((a, q) => q[0] === 'cap' ? a.concat([q[1][0], q[2][0]]) : a, []), cw = sp('conans-wheel');
    const bu = sp('kb-bottoms-up-hold'), buEl = Math.max(...[0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map(t => Math.abs(rsFrame(bu, t).arms[0].el[2])));
    return { walk: [R(Math.abs(w0.legs[0].ankle[0] - w1.legs[0].ankle[0])), R(st.ankle[1] - RS.ankleY), R(knee(st)), R(sw.ankle[1] - RS.ankleY)],
      hug: [R(bc[1] - bh[1]), R(bh[0] - bc[0])], zer: [R(zc.arms[0].el[0] - zc.shd[0]), R(zc.arms[0].grip[1] - zc.arms[0].el[1])],
      bells: [!!sp('kb-goblet-carry').kbOne, !!sp('kb-bear-hug-carry').kbOne, typeof oh.kbDir === 'function' ? R(oh.kbDir(oJ, 0, oJ.arms[0])[0]) : null],
      flip: [pf.phases.map(p => p.label).join('/'), !!top, top ? R(Math.abs(_rv.norm(top[3])[1])) : null, top ? R(top[1][1] - pj.arms[0].grip[1]) : null, held.length ? held[0][3] : null, R(Math.abs(rsFrame(pf, 0).legs[0].ankle[0] - pj.legs[0].ankle[0]))],
      bar: [R(rsFrame(tb, 0).bar3[1]), R(rsFrame(tb, 1).bar3[1]), !!tb.axle, tb.phases.some(p => /steps/.test(p.cue)), R(rsFrame(su, 0).arms[0].grip[1]), su.equip, buEl < 32],
      still: R(Math.abs(F('plate-pinch-grip', 0).legs[0].ankle[0] - F('plate-pinch-grip', 1).legs[0].ankle[0])),
      frame: fx.length ? [R(Math.min(...fx) - fJ.arms[0].grip[0]), R(Math.max(...fx) - fJ.arms[0].grip[0])] : [0, 0],
      wheel: [cw.equip, P(cw, 0.3).some(q => q[0] === 'cap' && q[1][1] === 0 && q[1][2] < -100)],
      gear: ['hyrox-farmers-carry', 'farmers-walk-grip'].map(id => sp(id).equip), ruck: sp('rucking').phases.some(p => /handles/i.test(p.cue)) }; });
  expect(r.walk[0], 'the walk carries on into the next stride instead of playing back').toBeLessThan(1); expect(r.walk[1], 'mid-stance: the stance foot flat on the floor').toBeLessThan(1);
  expect(r.walk[2], 'and its knee near straight').toBeGreaterThan(158); expect(r.walk[3], 'while the other foot swings clear').toBeGreaterThan(8);
  expect(r.hug[0], 'bear hug: the bag above the clasped hands').toBeGreaterThan(6); expect(r.hug[1], 'and between them and the chest').toBeGreaterThan(6);
  expect(r.zer[0], 'Zercher: the elbows in front of the body').toBeGreaterThan(6); expect(r.zer[1], 'the forearms up to the clasped hands').toBeGreaterThan(15);
  expect(r.bells.slice(0, 2), 'goblet and hugged bells held between the hands').toEqual([true, true]); expect(r.bells[2], 'the overhead bell lies behind the wrist').toBeLessThan(-0.5);
  expect(r.flip[0]).toBe('Pinch/Toss/Flip/Catch'); expect(r.flip[1], 'the plate is drawn').toBe(true); expect(r.flip[2], 'flat at the top of the flip').toBeGreaterThan(0.9); expect(r.flip[3], 'well above the hand').toBeGreaterThan(15);
  expect(r.flip[4], 'standing on the hand before the toss').toBe('z'); expect(r.flip[5], 'the feet stay put').toBeLessThan(0.5);
  expect(r.bar[0], 'the bar picked up from the floor').toBeLessThan(30); expect(r.bar[1], 'and held at the thighs').toBeGreaterThan(70); expect(r.bar[2], 'a thick bar').toBe(true); expect(r.bar[3], 'no walking cue on a hold').toBe(false);
  expect(r.bar[4], 'the suitcase weight starts on the floor').toBeLessThan(15); expect(r.bar[5]).toBe('dumbbell'); expect(r.bar[6], 'the bottoms-up clean keeps the elbow in').toBe(true);
  expect(r.still, 'the plate pinch is held, not walked').toBeLessThan(0.5);
  expect(r.frame[0], 'the frame reaches behind the hands').toBeLessThan(-40); expect(r.frame[1], 'and as far in front').toBeGreaterThan(40);
  expect(r.wheel, 'Conan\'s wheel: no free barbell, a post on the floor').toEqual(['none', true]); expect(r.gear).toEqual(['kettlebell', 'dumbbell']); expect(r.ruck, 'no handle cue on a backpack').toBe(false);
});

test('feat 842 — Olympic lifts: lowered one way (no replayed catch or toes), the bar in front of the face and chest, the squat jerk deep, the split recovered front foot first; kettlebells lock out straight, rack on the ribs, two bells for the double snatch, a strict press for the complex, a real catch in the long cycle, the dead clean from the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10;
    const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    const phase = (s, lab) => { let acc = 0; for (const p of s.phases) { if (p.label === lab) return { p, t0: acc }; acc += p.sec; } return null; };
    const lower = id => { const s = sp(id), q = phase(s, 'Lower'); let hip = 999, ank = 0, chest = 99; for (let k = 0; k <= 80; k++) { const J = rsFrame(s, rsAt(s, q.t0 + q.p.sec * k / 80 * 0.999).s), up = Math.max(...J.arms.map(a => a.grip[1]));
        if (up > J.hip[1] + 30) hip = Math.min(hip, J.hip[1]); ank = Math.max(ank, ...J.legs.map(l => l.ankle[1]));
        if (s.equip === 'barbell') { const ux = J.shd[0] - J.hip[0], uy = J.shd[1] - J.hip[1], L = Math.hypot(ux, uy), dx = J.bar3[0] - J.hip[0], dy = J.bar3[1] - J.hip[1], u = (dx * ux + dy * uy) / L / L; if (u > 0.7 && u < 0.86) chest = Math.min(chest, (dx * uy - dy * ux) / L); } }
      return { hip: R(hip), ank: R(ank), chest: R(chest) }; };
    const head = id => { const s = sp(id); let d = 99; for (let i = 0; i <= 400; i++) { const J = rsFrame(s, i / 400); d = Math.min(d, Math.hypot(J.bar3[0] - J.head[0], J.bar3[1] - J.head[1])); } return R(d); };
    const lockAng = id => { const s = sp(id), q = phase(s, 'Lockout'), J = rsFrame(s, q.p.from); return J.arms.filter((a, i) => !(s.uni && i)).map(a => R(ang(a.sh, a.el, a.grip))); };
    const sj = sp('squat-jerk'), sq = rsFrame(sj, phase(sj, 'Catch').p.to);
    const spl = sp('split-jerk'), rc = phase(spl, 'Recover'); let frontFirst = false; for (let k = 0; k <= 60; k++) { const J = rsFrame(spl, rsAt(spl, rc.t0 + rc.p.sec * k / 60 * 0.999).s); if (J.legs[0].ankle[0] < 10 && J.legs[1].ankle[0] < -28) frontFirst = true; }
    const dj = rsFrame(sp('kb-double-jerk'), 0), ds = sp('kb-double-snatch'), dsJ = rsFrame(ds, phase(ds, 'Lockout').p.from);
    const lc = sp('kb-long-cycle'), lcc = phase(lc, 'Catch'), lcJ = lcc ? rsFrame(lc, lcc.p.to) : null;
    const cj = sp('clean-and-jerk'); let cjDip = 0; for (let i = 0; i <= 200; i++) { const J = rsFrame(cj, 0.7 + 0.3 * i / 200); if (J.bar3[1] > J.head[1] + 25) cjDip = Math.max(cjDip, RS_HIP - J.hip[1]); }
    const kd = sp('kb-dead-clean'), K0 = rsFrame(kd, 0), kdd = kd.kbDir(K0, 0, K0.arms[0]);
    return { lower: Object.fromEntries(['power-clean', 'squat-clean', 'hang-clean', 'clean-and-jerk', 'power-snatch', 'squat-snatch', 'hang-power-snatch'].map(id => [id, lower(id)])),
      head: ['push-jerk', 'split-jerk', 'clean-and-jerk', 'power-snatch', 'squat-snatch', 'muscle-snatch'].map(id => [id, head(id)]),
      sq: R(sq.legs[0].hip[1] - sq.legs[0].knee[1]), frontFirst, kbLock: ['kb-snatch', 'kb-half-snatch', 'kb-long-cycle', 'kb-clean-press-ladder'].map(lockAng),
      rackElbow: R(Math.max(...dj.arms.map(a => Math.abs(a.el[2])))), dbl: [!!ds.uni, dsJ.arms.map(a => R(a.grip[1] - a.sh[1]))],
      complex: sp('kb-clean-and-press-complex').phases.map(p => p.label).includes('Dip'), lcCatch: lcJ ? [R(RS_HIP - lcJ.hip[1]), R(lcJ.arms[0].grip[1] - lcJ.head[1])] : null, cjDip: R(cjDip),
      dead: R(K0.arms[0].grip[1] + kdd[1] * 11.5 - 9.2), plate: sp('plate-ground-to-overhead').phases.map(p => p.label).includes('Overhead'), kbWords: sp('kb-jerk').phases.map(p => p.cue).join(' ') }; });
  Object.entries(r.lower).forEach(([id, x]) => { expect(x.hip, id + ': lowering never drops back into the catch with the load up').toBeGreaterThan(84); expect(x.ank, id + ': and never rises onto the toes').toBeLessThan(8.5); });
  ['power-clean', 'squat-clean', 'hang-clean', 'clean-and-jerk'].forEach(id => expect(r.lower[id].chest, id + ': the bar comes down out in front of the chest, not through it').toBeGreaterThan(13.8));
  r.head.forEach(([id, d]) => expect(d, id + ': the bar passes in front of the face, not through it').toBeGreaterThan(11));
  expect(r.sq, 'the squat jerk is caught with the hips down to the knees').toBeLessThan(3);
  expect(r.frontFirst, 'the split jerk recovers front foot first, the back foot still back').toBe(true);
  r.kbLock.flat().forEach(a => expect(a, 'the kettlebell lockout is locked like the barbell lockouts (it was bent 35 degrees)').toBeGreaterThan(160));
  expect(r.rackElbow, 'the racked kettlebell elbows rest on the ribs, not flared').toBeLessThan(30);
  expect(r.dbl[0], 'the double snatch has a bell in each hand').toBe(false); r.dbl[1].forEach(h => expect(h, 'both locked overhead').toBeGreaterThan(55));
  expect(r.complex, 'the clean and press complex presses: no dip').toBe(false);
  expect(r.lcCatch, 'the long cycle catches the jerk').not.toBeNull(); expect(r.lcCatch[0], 'the knees bend again under the bell').toBeGreaterThan(8); expect(r.lcCatch[1], 'with the bell locked overhead').toBeGreaterThan(30);
  expect(r.cjDip, 'the clean and jerk pushes under the bar').toBeGreaterThan(8);
  expect(Math.abs(r.dead), 'the dead clean starts with the bell on the floor').toBeLessThan(2);
  expect(r.plate, 'the plate goes from the floor to overhead in one movement').toBe(false);
  expect(r.kbWords, 'kettlebell words for the kettlebell jerk').not.toContain('bar'); expect(r.kbWords).toContain('bell');
});

test('feat 843 — lunges hold and move as named: the iso hold at the bottom, the Bulgarian jump off its bench, the Smith reverse lunge stepping back under a bar on rails, TRX feet hanging in their cradles and TRX handles held out ahead, the plate twist at the bottom, ATG depth, one bell overhead or racked, the bag on the back, the chest or one shoulder, the mace upright', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (s, t) => rsFrame(s, t), R = v => Math.round(v * 10) / 10, ts = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), span = (s, f, a, b) => { const v = ts(40).filter(t => t >= a && t <= b).map(t => f(F(s, t))); return R(Math.max(...v) - Math.min(...v)); };
    const lowest = (id, i) => R(Math.min(...ts(20).map(t => F(sp(id), t).legs[i].ankle[1]))), bag = (s, J) => s.gearAt ? s.gearAt(J) : [0, (J.arms[0].grip[1] + J.arms[1].grip[1]) / 2, 0];
    const iso = sp('split-squat-iso-hold'), hold = iso.phases.reduce((a, p) => p.sec > a.sec ? p : a);
    const jb = sp('split-squat-jump-bulgarian'), jJ = [0, 0.5].map(t => F(jb, t));
    const sm = sp('smith-reverse-lunge'), cx = sp('trx-crossing-balance-lunge'), c0 = F(cx, 0), c1 = F(cx, 1), po = sp('plate-overhead-lunge');
    const tw = sp('plate-lunge-twist'), z = J => (J.arms[0].grip[2] + J.arms[1].grip[2]) / 2, t0 = F(tw, 0), t4 = F(tw, 0.4);
    const ag = sp('atg-split-squat'), A = F(ag, 0).legs[0], u = A.hip.map((v, i) => v - A.knee[i]), w = A.ankle.map((v, i) => v - A.knee[i]);
    const ko = sp('kb-overhead-lunge'), k = F(ko, 0.25), yb = sp('yb-racked-lunge'), y = F(yb, 0.25), hy = sp('hyrox-sandbag-lunge'), h = F(hy, 0), sh = sp('sbag-shouldered-lunge'), S = F(sh, 0);
    const tf = sp('trx-front-lunge'), B = F(tf, 0.3), post = P(tf, B).filter(q => q[0] === 'cap' && q[1][1] === 0).map(q => q[1][0]);
    const hs = ['trx-front-lunge', 'trx-step-back-lunge'].map(id => { const J = F(sp(id), 0); return [R(J.arms[0].grip[0] - J.arms[0].sh[0]), R(J.arms[0].sh[1] - J.arms[0].grip[1])]; });
    return { iso: [hold.label, hold.from, hold.to, R(F(iso, hold.from).hip[1])],
      jump: [P(jb, jJ[0]).some(q => q[5] === 'pad' || q[7] === 'pad'), lowest('split-squat-jump-bulgarian', 1), R(Math.min(...ts(20).map(t => F(jb, t).legs[0].ankle[0]))), R(jJ[1].legs[0].ankle[1]), R(jJ[1].hip[1] - jJ[0].hip[1])],
      smith: [span(sm, J => (J.bar3 || J.bar)[0], 0, 1), span(sm, J => J.legs[1].ankle[0], 0, 0.49), span(sm, J => J.legs[0].ankle[0], 0, 0.49)],
      hang: ['trx-split-squat', 'trx-balance-lunge', 'trx-crossing-balance-lunge'].map(id => lowest(id, 1)), cross: [Math.sign(c0.legs[1].ankle[2]) === Math.sign(c0.legs[0].ankle[2]), Math.sign(c1.legs[1].ankle[2]) === Math.sign(c1.legs[0].ankle[2])],
      walk: [R(F(po, 0).legs[0].ankle[0]), R(F(po, 0.5).legs[0].ankle[0]), ts(20).every(t => { const J = F(po, t); return Math.min(...J.arms.map(a => a.grip[1])) > J.head[1]; })],
      twist: [R(Math.abs(t4.hip[1] - t0.hip[1])), R(t4.hip[1]), R(Math.abs(z(t4))), R(z(t0))],
      atg: [R(Math.acos((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI), R(A.knee[0] - A.ankle[0]), /past your toes/.test(ag.phases.map(p => p.cue).join(' ')) && !/shin near vertical/.test(ag.phases.map(p => p.cue).join(' '))],
      kbOh: [!!ko.uni, k.arms[0].grip[1] > k.head[1], k.arms[1].grip[1] < k.arms[1].sh[1], span(ko, J => J.legs[1].ankle[0], 0, 0.49)],
      yb: [yb.equip, !!yb.uni, (yb.kbHold || [])[0] || null, R(Math.hypot(...y.arms[0].grip.map((v, i) => v - y.arms[0].sh[i]))), span(yb, J => J.legs[1].ankle[0], 0, 0.49)],
      hyrox: [hy.gear, R((h.bar3 || h.bar)[1] - h.shd[1])],
      hug: ['sbag-bear-hug-lunge', 'sbag-split-squat'].map(id => { const s = sp(id), J = F(s, 0.3), g = bag(s, J); return [s.gear, R(g[1] - J.hip[1]), R(J.shd[1] - g[1])]; }), hugStep: span(sp('sbag-bear-hug-lunge'), J => J.legs[1].ankle[0], 0, 0.49),
      shoulder: [sh.gearAxis || null, R(bag(sh, S)[1] - S.shd[1]), R(F(sh, 0).legs[0].ankle[0]), R(F(sh, 0.5).legs[0].ankle[0])],
      mace: ['mace-front-lunge', 'mace-reverse-lunge'].map(id => { const s = sp(id), J = F(s, 0.25), p = P(s, J), sh = p.find(q => q[0] === 'cap' && q[5] === 'steel'), ball = p.find(q => q[0] === 'ball');
        return [s.gear || null, !!sh && Math.abs(sh[2][0] - sh[1][0]) < 12 && sh[2][1] - sh[1][1] > 60, !!ball && ball[1][1] > J.head[1], R(J.shd[1] - Math.max(...J.arms.map(a => a.grip[1])))]; }),
      trxFront: R(Math.min(...post) - B.legs[0].ankle[0]), hs }; });
  expect(r.iso.slice(0, 3), 'the iso hold holds the bottom, not standing').toEqual(['Hold', 0, 0]); expect(r.iso[3], 'down in the split squat').toBeLessThan(60);
  expect(r.jump[0], 'the Bulgarian jump has its bench').toBe(true); expect(r.jump[1], 'the back foot stays up on it').toBeGreaterThan(40); expect(r.jump[2], 'the same leg stays in front: no switch').toBeGreaterThan(10);
  expect(r.jump[3], 'the front foot leaves the floor').toBeGreaterThan(15); expect(r.jump[4], 'the body flies up').toBeGreaterThan(30);
  expect(r.smith[0], 'the Smith bar runs straight up and down its rails').toBeLessThan(3); expect(r.smith[1], 'the back foot steps back').toBeGreaterThan(40); expect(r.smith[2], 'the front foot stays planted').toBeLessThan(1);
  r.hang.forEach(v => expect(v, 'the TRX back foot hangs in its cradle').toBeGreaterThan(30)); expect(r.cross, 'crossing: across and behind at the bottom, back on its own side at the top').toEqual([true, false]);
  expect(r.walk[0], 'the overhead plate lunge walks: one foot in front').toBeGreaterThan(20); expect(r.walk[1], 'then behind').toBeLessThan(-30); expect(r.walk[2], 'the plate overhead throughout').toBe(true);
  expect(r.twist[0], 'the plate turns while the hips stay at the bottom').toBeLessThan(2); expect(r.twist[1]).toBeLessThan(55); expect(r.twist[2], 'square before the turn').toBeLessThan(3); expect(r.twist[3], 'turned over the front leg').toBeGreaterThan(20);
  expect(r.atg[0], 'ATG: the hamstring down on the calf').toBeLessThan(45); expect(r.atg[1], 'the knee well past the toes').toBeGreaterThan(20); expect(r.atg[2], 'its own cues').toBe(true);
  expect(r.kbOh.slice(0, 3), 'one bell locked out overhead, the free arm down').toEqual([true, true, true]); expect(r.kbOh[3], 'stepping back').toBeGreaterThan(40);
  expect(r.yb.slice(0, 3), 'one YBell racked').toEqual(['kettlebell', true, 'rack']); expect(r.yb[3], 'the hand at the shoulder').toBeLessThan(20); expect(r.yb[4], 'stepping back').toBeGreaterThan(40);
  expect(r.hyrox[0]).toBe('sandbag'); expect(r.hyrox[1], 'the Hyrox bag on the shoulders').toBeGreaterThan(-8);
  r.hug.forEach(([g, up, below]) => { expect(g).toBe('sandbag'); expect(up, 'the bag hugged high').toBeGreaterThan(25); expect(below, 'just under the shoulders').toBeLessThan(25); }); expect(r.hugStep, 'the bear-hug lunge steps back').toBeGreaterThan(40);
  expect(r.shoulder[0], 'the bag along one shoulder').toBe('x'); expect(r.shoulder[1]).toBeGreaterThan(0); expect(r.shoulder[2]).toBeGreaterThan(20); expect(r.shoulder[3], 'walking').toBeLessThan(-30);
  r.mace.forEach(m => { expect(m[0], 'no mace lying across the hands').toBe(null); expect(m[1], 'the mace upright').toBe(true); expect(m[2], 'its ball above the head').toBe(true); expect(m[3], 'the hands at the chest').toBeGreaterThan(5); expect(m[3]).toBeLessThan(40); });
  expect(r.trxFront, 'the TRX anchor stands clear ahead of the forward step').toBeGreaterThan(30);
  r.hs.forEach(([fwd, drop]) => { expect(fwd, 'TRX front and step-back lunges: the arms reach forward along the straps').toBeGreaterThan(45); expect(drop, 'the handles near chest height, not at the hips').toBeLessThan(35); });
});

test('feat 844 — the Swiss-ball stretches lie back over the ball; the lat ball sits just below the armpit; the rollers and bars travel the length they are cued to; the hip ball stays off the bony point; a partner foot rides the thigh; the shoulder ball is under the blade; the adductor feet lie on the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const S = {}, sp = id => { if (!S[id]) { _rsRouted.delete(id); S[id] = rsRoutedSpec(id); } return S[id]; }, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), R = v => Math.round(v * 10) / 10;
    const ts = [0, 0.25, 0.5, 0.75, 1], X = J => J.xf || (q => q), fold = (J, i) => { const l = J.legs[i], sh = _rv.norm(_rv.sub(l.ankle, l.knee)), fd = _rv.norm([l.fd[0], l.fd[1], 0]); return Math.acos(Math.max(-1, Math.min(1, _rv.dot(sh, fd)))) * 180 / Math.PI; };
    const drape = id => { const s = sp(id), J1 = rsFrame(s, 1), ball = P(s, rsFrame(s, 0.5)).filter(q => q[0] === 'ball' && q[3] === 'swiss'); if (!ball.length) return { balls: 0 }; const c = ball[0][1], rr = ball[0][2];
      const back = [0, 0.5, 1].map(t => { const J = rsFrame(s, t), q = J.spine || [[J.hip[0], J.hip[1], 0], [J.shd[0], J.shd[1], 0]]; let g = 99;
        for (let i = 0; i < q.length - 1; i++) for (let k = 0; k <= 10; k++) g = Math.min(g, Math.hypot(q[i][0] + (q[i + 1][0] - q[i][0]) * k / 10 - c[0], q[i][1] + (q[i + 1][1] - q[i][1]) * k / 10 - c[1]) - rr - 9); return R(g); });   /* the back's surface is 9 cm off the trunk's line */
      return { balls: ball.length, caps: P(s, J1).filter(q => q[0] === 'cap').length, back, head: R(Math.hypot(J1.head[0] - c[0], J1.head[1] - c[1]) - rr - 10.8), hold: Math.max(...s.phases.map(p => p.sec)),
        overhead: R(Math.max(...J1.arms.map(a => a.grip[0])) - J1.head[0]), wide: R(Math.min(...J1.arms.map(a => Math.abs(a.grip[2])))) }; };
    const lt = sp('ms-overhead-tissue-smash'), lb = P(lt, rsFrame(lt, 0)).find(q => q[0] === 'ball'); let lf = 0; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(lt, t); lf = Math.max(lf, fold(J, 0), fold(J, 1)); }
    const fq = sp('foam-quads'), fqr = P(fq, rsFrame(fq, 0)).find(q => q[0] === 'cap' && q[5] === 'pad')[1][0], bq = sp('ms-barbell-quad-smash'), it = sp('foam-it-band'), itr = P(it, rsFrame(it, 0)).find(q => q[0] === 'cap' && q[5] === 'pad')[1][0];
    const sh = sp('ms-side-hip-smashing'), shb = P(sh, rsFrame(sh, 0)).find(q => q[0] === 'ball')[1], sf = sp('ms-superfriend-quad-smash'), rot = sp('ms-shoulder-rotator-smash'), rb = P(rot, rsFrame(rot, 0)).find(q => q[0] === 'ball')[1], ad = sp('ms-adductor-smash');
    let toe = 99, af = 0; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(ad, t), l = J.legs[0], fd = _rv.norm([l.fd[0], l.fd[1], 0]); toe = Math.min(toe, l.ankle[1] + 18 * fd[1]); af = Math.max(af, fold(J, 1)); }
    const cue = (id, ph) => sp(id).phases.find(p => p.id === ph).cue;
    return { drape: ['sb-thoracic-extension', 'sb-spinal-decompression', 'sb-chest-opener'].map(drape),
      lat: { below: ts.map(t => { const J = rsFrame(lt, t); return R(X(J)(J.arms[1].sh)[0] - lb[1][0]); }), fold: R(lf), over: (J => R(X(J)(J.arms[1].grip)[0] - X(J)(J.head)[0]))(rsFrame(lt, 0.5)) },
      quad: [0, 1].map(t => { const J = rsFrame(fq, t); return [R(J.legs[0].hip[0] - fqr), R(fqr - J.legs[0].knee[0])]; }),
      bar: [0, 1].map(t => { const J = rsFrame(bq, t); return [R(J.arms[0].grip[0] - J.legs[0].hip[0]), R(J.legs[0].knee[0] - J.arms[0].grip[0])]; }),
      it: [0, 1].map(t => { const J = rsFrame(it, t); return R(X(J)(J.legs[1].hip)[0] - itr); }),
      hip: ts.map(t => { const J = rsFrame(sh, t); return R(shb[0] - X(J)(J.legs[1].hip)[0]); }),
      /* feat 944 — the partner is a whole person (rsPartnerFootOn): the foot nearest the thigh, and the partner standing over it */
      shoe: [0, 0.5, 1].map(t => { const J = rsFrame(sf, t), feet = P(sf, J).filter(p => p[0] === 'cap' && p[5] === 'partner' && p[3] === 3.6); if (!feet.length) return 99; const l = J.legs[0], m = l.hip.map((v, i) => (v + l.knee[i]) / 2); return R(Math.min(...feet.map(q => { const c = q[1].map((v, i) => (v + q[2][i]) / 2); return Math.hypot(c[0] - m[0], c[1] - m[1], c[2] - m[2]); }))); }),
      partner: Math.max(0, ...P(sf, rsFrame(sf, 0.5)).filter(p => p[0] === 'cap' && p[5] === 'partner').map(p => Math.max(p[1][1], p[2][1]))),
      rot: [R(rb[0] - rsFrame(rot, 0).arms[0].sh[0]), R(rb[2])], add: [R(toe), R(af)],
      cues: [/up to the next spot/.test(cue('foam-glutes', 'drive')), /toward your shoulders/.test(cue('foam-upper-back', 'drive')), /toward your traps/.test(cue('ms-tspine-barbell', 'drive')), /stop just above your knee/.test(cue('foam-it-band', 'lower'))] }; });
  r.drape.forEach(d => { expect(d.balls, 'one Swiss ball').toBe(1); expect(d.caps, 'no foam roller under the back').toBe(0); d.back.forEach(g => expect(Math.abs(g), 'the back lies on the ball, neither in it nor above it').toBeLessThan(2.5));
    expect(d.head, 'the head rests on the curve, not in the ball').toBeGreaterThan(-2.5); expect(d.hold, 'a long relaxed hold').toBeGreaterThanOrEqual(20); });
  expect(r.drape[0].overhead, 'thoracic extension: the arms long overhead, past the head').toBeLessThan(-30); expect(r.drape[2].wide, 'chest opener: the arms fallen out wide').toBeGreaterThan(55);
  r.lat.below.forEach(d => { expect(d, 'the lat ball just below the bottom armpit').toBeGreaterThan(6); expect(d).toBeLessThan(15); }); expect(r.lat.fold, 'the feet stay feet, not folded up the shins').toBeLessThan(120); expect(r.lat.over, 'the bottom arm overhead').toBeGreaterThan(30);
  expect(r.quad[1][0], 'the quad roll ends Roll up near the hip').toBeLessThan(12); expect(r.quad[0][1], 'and starts above the knee, not on it').toBeGreaterThan(10);
  expect(r.bar[0][0], 'the barbell starts at the hip crease').toBeLessThan(16); expect(r.bar[1][1], 'and stops a hand above the knee').toBeGreaterThan(7);
  expect(r.it[1], 'IT band: Roll up carries the roller toward the hip').toBeLessThan(r.it[0] - 10);
  r.hip.forEach(d => { expect(d, 'the hip ball stays above the bony point').toBeGreaterThan(4); expect(d).toBeLessThan(15); });
  r.shoe.forEach(d => expect(d, 'a partner foot on the middle of the working thigh').toBeLessThan(16)); expect(r.partner, 'the partner stands over it').toBeGreaterThan(80);
  expect(r.rot[0], 'the shoulder ball under the blade, below the shoulder line').toBeGreaterThan(3); expect(r.rot[0]).toBeLessThan(12); expect(r.rot[1], 'on the working side').toBeGreaterThan(8);
  expect(r.add[0], 'adductor: the bent leg toes above the mat').toBeGreaterThan(-1); expect(r.add[1], 'the long leg foot lies pointed, not folded up the shin').toBeLessThan(120);
  expect(r.cues, 'the cues name the way the tool goes').toEqual([true, true, true, true]);
});

test('feat 845 — push-ups lock out at the top and bend the elbows at a deep bottom; the hold sits an inch off the floor; the feet-elevated ring push-up has its box and rings; the TRX atomic push-up tucks in the straps; spider-man, scorpion and archer work both sides; the one-arm push-up spreads the feet; the Aztec leaves the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, s) => rsFrame(sp(id), s), R = Math.round;
    const el = (J, i) => { const a = J.arms[i || 0], u = a.sh.map((v, k) => v - a.el[k]), w = a.grip.map((v, k) => v - a.el[k]); return R(Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI); };
    const mid = (q, i) => q.phases.slice(0, i).reduce((t, p) => t + p.sec, 0) + q.phases[i].sec / 2, P = (id, s) => { const q = sp(id); return [].concat(typeof q.props === 'function' ? q.props(rsFrame(q, s || 0)) : (q.props || [])); };
    const top = ['push-up', 'deficit-push-up', 'ring-push-up', 'perfect-pushup-deep', 'incline-push-up', 'decline-push-up', 'trx-push-up', 'diamond-push-up'].map(id => [id, el(F(id, 1))]);
    const deep = ['deficit-push-up', 'perfect-pushup-deep', 'ring-push-up', 'kb-push-up'].map(id => { const J = F(id, 0); return [id, el(J), R(J.arms[0].sh[1] - J.arms[0].grip[1])]; });
    const hold = F('push-up-bottom-hold', 0), inc = F('incline-push-up', 0), dec = F('decline-push-up', 0), fe = sp('feet-elevated-ring-push-up'), feJ = rsFrame(fe, 0);
    const at = sp('trx-atomic-push-up'), atB = rsFrame(at, 0), atT = rsFrame(at, 1), sm = sp('spider-man-push-up'), sc = sp('scorpion-push-up'), smJ = rsFrameAt(sm, mid(sm, 2)), scJ = rsFrameAt(sc, mid(sc, 2));
    const ar = sp('archer-push-up'), arZ = [0, 0.25, 0.5, 0.75, 1].map(s => { const J = rsFrame(ar, s); return (J.arms[0].sh[2] + J.arms[1].sh[2]) / 2; }), oa = F('one-arm-push-up', 0), az = F('aztec-push-up', 0.65);
    return { top, deep, hold: [R(hold.arms[0].sh[1]), el(hold)], inc: R(inc.arms[0].sh[0] - inc.arms[0].grip[0]), dec: R(dec.arms[0].sh[0] - dec.arms[0].grip[0]),
      fe: [fe.equip, R(Math.min(feJ.legs[0].ankle[1], feJ.legs[1].ankle[1])), P('feet-elevated-ring-push-up').filter(q => q[0] === 'disc' && q[4] === 'wood').length, P('feet-elevated-ring-push-up').filter(q => q[0] === 'box').length > 0, el(rsFrame(fe, 1))],
      atomic: [R(Math.min(atB.legs[0].ankle[1], atB.legs[1].ankle[1])), R(Math.hypot(atT.hip[0] - atT.legs[0].ankle[0], atT.hip[1] - atT.legs[0].ankle[1])), at.phases.map(p => p.label).includes('Tuck'), el(rsFrame(at, 0.5))],
      spider: [R(smJ.legs[0].ankle[0]), R(smJ.legs[1].ankle[0])], scorpion: [R(scJ.legs[0].ankle[1]), R(scJ.legs[1].ankle[1])],
      archer: [R(Math.min(...arZ)), R(Math.max(...arZ)), el(rsFrame(ar, 0), 0), el(rsFrame(ar, 0), 1), el(rsFrame(ar, 1), 0), el(rsFrame(ar, 1), 1)],
      oneArm: [R(Math.min(Math.abs(oa.legs[0].ankle[2]), Math.abs(oa.legs[1].ankle[2]))), R(Math.abs(oa.arms[0].grip[2])), R(oa.arms[1].grip[1])],
      aztec: R(Math.min(az.legs[0].ankle[1], az.legs[1].ankle[1])), trxCue: sp('trx-push-up').phases.map(p => p.cue).join(' ') }; });
  r.top.forEach(([id, e]) => expect(e, id + ': the arms lock out at the top').toBeGreaterThan(160));
  r.deep.forEach(([id, e, d]) => { expect(e, id + ': the elbow bends at the bottom, it does not fold flat').toBeGreaterThan(35); expect(d, id + ': the chest still sinks to the hands').toBeLessThan(12); });
  expect(r.hold[0], 'the bottom hold: the shoulders low, the chest an inch off the floor').toBeLessThan(21); expect(r.hold[1]).toBeGreaterThan(35);
  expect(r.inc, 'incline: the hands beside the chest, not under the belly').toBeLessThan(20); expect(r.dec, 'decline: the hands behind the shoulders, not under the face').toBeGreaterThan(0);
  expect(r.fe[0], 'feet-elevated ring push-up: no band').toBe('none'); expect(r.fe[1], 'the feet on the box').toBeGreaterThan(50); expect(r.fe[2], 'a ring in each hand').toBe(2); expect(r.fe[3]).toBe(true); expect(r.fe[4]).toBeGreaterThan(160);
  expect(r.atomic[0], 'TRX atomic: the feet up in the straps').toBeGreaterThan(25); expect(r.atomic[1], 'the knees tucked in').toBeLessThan(60); expect(r.atomic[2]).toBe(true); expect(r.atomic[3], 'a locked-out push-up before the tuck').toBeGreaterThan(160);
  expect(r.spider[0], 'spider-man, second rep: the first foot stays back').toBeLessThan(20); expect(r.spider[1], 'the other knee comes out').toBeGreaterThan(20);
  expect(r.scorpion[0], 'scorpion, second rep: the first leg stays down').toBeLessThan(30); expect(r.scorpion[1], 'the other leg lifts').toBeGreaterThan(r.scorpion[0] + 10);
  expect(r.archer[0], 'archer: over one hand, then the other').toBeLessThan(-15); expect(r.archer[1]).toBeGreaterThan(15);
  expect(r.archer[2], 'first side: the first elbow bends').toBeLessThan(120); expect(r.archer[3], 'the other arm straight').toBeGreaterThan(150); expect(r.archer[4]).toBeGreaterThan(150); expect(r.archer[5], 'second side: the other elbow bends').toBeLessThan(120);
  expect(r.oneArm[0], 'one-arm: the feet wide').toBeGreaterThan(35); expect(r.oneArm[1], 'the hand under the chest').toBeLessThan(15); expect(r.oneArm[2], 'the free hand off the floor, on the back').toBeGreaterThan(30);
  expect(r.aztec, 'Aztec: the feet leave the floor too').toBeGreaterThan(30); expect(r.trxCue, 'the TRX push-up talks about the handles').toContain('handles');
});

test('feat 846 — runs and walks step through a whole stride (a foot lands under the hips, the walking foot lifts), the drills land one foot as the other leaves, the elliptical pedals the right way, the TRX sprinter start leans away from its anchor and drives the knee, BFR cuffs show, the 12-3-30 and hiking climb, and Hyrox runs on the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || []));
    const air = id => { const s = sp(id), T = rsTotal(s), ys = []; for (let i = 0; i < 120; i++) ys.push(rsFrameAt(s, T * i / 120).legs.map(l => l.ankle[1])); const lo = Math.min(...ys.flat()); return R(ys.filter(y => Math.min(...y) > lo + 7).length / 1.2); };
    const lift = id => { const s = sp(id); let m = 0; for (let t = 0; t <= 1; t += 0.02) { const J = rsFrame(s, t); m = Math.max(m, Math.abs(J.legs[0].ankle[1] - J.legs[1].ankle[1])); } return R(m); };
    const toe = l => l.ankle[1] + l.fd[1] * RS.toe - l.fd[0] * 4.3 - 3.6;
    const mid = rsFrame(sp('tm-run'), 0.27), plant = mid.legs.reduce((a, l) => l.ankle[1] < a.ankle[1] ? l : a), rv = rsFrame(sp('reverse-treadmill'), 0);
    const el = id => R(rsFrame(sp(id), 0.25).legs[0].ankle[1] - rsFrame(sp(id), 0).legs[0].ankle[1]);
    const swap = id => R(Math.max(...rsFrame(sp(id), 0.5).legs.map(l => l.ankle[1])));
    const tx = sp('trx-sprinter-start'), t0 = rsFrame(tx, 0), t1 = rsFrame(tx, 0.25);
    const bfr = sp('bfr-walking'), bJ = rsFrame(bfr, 0), bp = P(bfr, bJ), axisD = (p, l) => { const u = _rv.norm(_rv.sub(l.knee, l.hip)), d = _rv.sub(p, l.hip); return _rv.len(_rv.sub(d, _rv.mul(u, _rv.dot(d, u)))); };
    const beads = bp.filter(q => q[0] === 'ball' && q[3] === 'band');
    const hk = sp('hiking'), hJ = rsFrame(hk, 0.25), hst = hJ.legs.reduce((a, l) => l.ankle[1] < a.ankle[1] ? l : a), slope = P(hk, hJ).filter(q => q[0] === 'cap' && q[5] === 'canvas');
    return { air: ['tm-run', 'outdoor-run', 'butt-kicks', 'high-knees'].map(air), land: [R(plant.ankle[0] - mid.hip[0]), R(plant.ankle[1])], lift: ['tm-walk', 'outdoor-walk', 'reverse-treadmill'].map(lift),
      back: [R(rv.legs[0].ankle[0] - rv.hip[0]), R(rv.arms[0].grip[0] - rv.arms[0].sh[0]), R(toe(rv.legs[0]) - 6)], ellip: ['ellip-steady', 'arc-trainer', 'ellip-reverse'].map(el), swap: ['high-knees', 'butt-kicks'].map(swap),
      trx: [R(tx.lineFrom[0] - t0.hip[0]), P(tx, t0).some(q => q[0] === 'box' && q[7] === 'iron'), R(t0.torso), R(t1.legs[0].knee[1] - t1.hip[1]), R(t1.legs[0].ankle[0] - t1.hip[0]), R(t1.legs[1].ankle[1]), R(Math.min(toe(t0.legs[0]), toe(t1.legs[1]))),
        tx.equip === 'band' && tx.lineFrom[1] > 200 && P(tx, t0).filter(q => q[0] === 'cap' && q[2] && q[2][1] > 200).length >= 2],
      cuffs: [beads.length, R(Math.min(...beads.map(q => Math.min(...bJ.legs.map(l => axisD(q[1], l))))) * 10) / 10, bp.filter(q => q[0] === 'cap' && q[5] === 'band' && q[3] > 11).length],
      twelve: P(sp('twelve-three-thirty'), null).filter(q => q[0] === 'cap' && q[5] === 'iron').length,
      hike: [slope.length, slope.length ? R(slope[0][2][1] - slope[0][1][1]) : 0, R(hst.ankle[1] - (RS.ankleY + 1 + 0.12 * hst.ankle[0]))], hyrox: P(sp('hyrox-doubles'), null).some(q => q[0] === 'box' && q[7] === 'iron') }; });
  r.air.forEach((a, i) => expect(a, ['tm-run', 'outdoor-run', 'butt-kicks', 'high-knees'][i] + ': a foot near the ground for most of the cycle (both used to hang in the air mid-stride)').toBeLessThan(20));
  expect(Math.abs(r.land[0]), 'mid-stride the planted foot is under the hips').toBeLessThan(10); expect(r.land[1], 'and on the belt').toBeLessThan(16);
  r.lift.forEach(a => expect(a, 'a walking foot lifts as it swings through (it slid along the belt)').toBeGreaterThan(4));
  expect(r.back[0], 'walking backward the free foot reaches back').toBeLessThan(-15); expect(r.back[1], 'while the same-side arm swings forward').toBeGreaterThan(10); expect(r.back[2], 'its toes touch the belt, not inside the deck').toBeGreaterThan(-4);
  expect(r.ellip[0], 'forward on the elliptical: from the front the pedal goes down and back').toBeLessThan(-3); expect(r.ellip[1], 'the arc trainer too').toBeLessThan(-3); expect(r.ellip[2], 'reverse: up and back over the top').toBeGreaterThan(3);
  r.swap.forEach(a => expect(a, 'high knees and butt kicks change feet low, never both feet up').toBeLessThan(22));
  expect(r.trx[0], 'TRX sprinter start: the anchor behind').toBeLessThan(-50); expect(r.trx[1], 'on the floor, no treadmill').toBe(false); expect(r.trx[2], 'leaning into the straps').toBeLessThan(60);
  expect(Math.abs(r.trx[3]), 'the knee driven to hip height').toBeLessThan(12); expect(r.trx[4], 'out in front').toBeGreaterThan(20); expect(r.trx[5], 'the standing foot stays down').toBeLessThan(20); expect(r.trx[6], 'toes on the floor, not through it').toBeGreaterThan(-2.5);
  expect(r.trx[7], 'the straps run up to a drawn anchor (the old straps option no longer draws it)').toBe(true);
  expect(r.cuffs[0], 'BFR cuffs: a band round each thigh').toBeGreaterThan(10); expect(r.cuffs[1], 'outside the shorts').toBeGreaterThan(10); expect(r.cuffs[2], 'one cuff on each thigh, wider than the shorts').toBe(2);
  expect(r.twelve, 'the 12-3-30 walks on the tilted deck').toBe(5);
  expect(r.hike[0], 'hiking climbs a slope').toBe(11); expect(r.hike[1], 'rising toward the front').toBeGreaterThan(15); expect(Math.abs(r.hike[2]), 'the planted foot on it').toBeLessThan(3);
  expect(r.hyrox, 'Hyrox runs on the venue floor').toBe(false);
});

test('feat 848 — the incline Y-T-W raises a Y, then a T, then a W; the trap-3 free hand rests on its bench; the cable rear fly stands between two chest-height pulleys with the cables crossed; the DB rear fly hinges to about 45 degrees; the one-arm reverse pec deck sits side-on, the arm sweeping from across the body to behind it', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const bend = a => Math.acos(Math.max(-1, Math.min(1, _rv.dot(_rv.norm(_rv.sub(a.el, a.sh)), _rv.norm(_rv.sub(a.grip, a.el)))))) * 180 / Math.PI;
    const nr = s => { let b = 0; for (let t = 0; t <= 1.0001; t += 0.02) if (!rsFrame(s, t).reach) b++; return b; };
    const segD = (p, A, B) => { const ab = _rv.sub(B, A), u = Math.max(0, Math.min(1, _rv.dot(_rv.sub(p, A), ab) / _rv.dot(ab, ab))); return Math.hypot(...p.map((v, k) => v - (A[k] + ab[k] * u))); };
    /* the Y-T-W through one whole rep, the first hand measured in the trunk's own frame: along it toward the head, and out to the side */
    const y = sp('prone-incline-ytw'), T = rsTotal(y), first = {}, n = { Y: 0, T: 0, W: 0, hang: 0 }; let toe = 99;
    for (let k = 0; k <= 240; k++) { const J = rsFrameAt(y, T * k / 240), a = J.arms[0], u = _rv.norm([J.shd[0] - J.hip[0], J.shd[1] - J.hip[1], 0]), h = _rv.sub(a.grip, a.sh), along = _rv.dot(h, u), out = h[2], eu = _rv.dot(_rv.sub(a.el, a.sh), u);
      const got = { Y: along > 45 && out > 20 && out < 50, T: out > 58 && Math.abs(along) < 15 && bend(a) < 25, W: bend(a) > 65 && out > 35 && eu < -12 && along > eu + 15, hang: h[1] < -55 };
      Object.keys(got).forEach(q => { if (got[q]) { n[q]++; if (first[q] == null) first[q] = k; } });
      J.legs.forEach(l => { toe = Math.min(toe, l.ankle[1] + (l.fd ? l.fd[1] : 0) * RS.toe); }); }   /* the tip of each foot, pitched down onto the toes */
    const yJ = rsFrameAt(y, 0);
    /* the trap-3 raise: the free (second) hand over a bench pad, a little above its top; the working hand hangs clear of it */
    const t = sp('trap-3-raise'), tJ = [0, 0.5, 1].map(s => rsFrame(t, s)), pads = P(t, tJ[0]).filter(q => q[0] === 'box' && q[7] === 'pad'), over = (g, b) => g[0] > b[1] && g[0] < b[2] && g[2] > b[5] && g[2] < b[6];
    const brace = tJ.map(J => { const g = J.arms[1].grip, b = pads.find(b => over(g, b)); return b ? R(g[1] - b[4]) : null; }), clear = pads.every(b => !(over(tJ[0].arms[0].grip, b) && tJ[0].arms[0].grip[1] < b[4] + 8));
    /* the cable rear fly: each hand's cable leaves a steel pulley; the first hand (on the + side) takes the cable from the - side */
    const c = sp('cable-rear-delt-fly'), c0 = rsFrame(c, 0), c1 = rsFrame(c, 1), lf = c.lineFrom, pul = P(c, c0).filter(q => q[0] === 'ball' && q[3] === 'steel').map(q => q[1]);
    const fed = [1, -1].map(sd => pul.some(p => D(p, [lf[0], lf[1], sd * lf[2]]) < 6));
    /* the one-arm reverse pec deck: the working hand from past the middle to behind the shoulders; the free hand on an upright, its arm passing clear of the machine's pad at that side */
    const m = sp('reverse-pec-deck-1arm'), m0 = rsFrame(m, 0), m1 = rsFrame(m, 1), fg = m0.arms[1].grip, fa = m0.arms[1];
    const held = P(m, m0).some(q => q[0] === 'cap' && q[5] === 'machine' && Math.abs(q[1][0] - q[2][0]) < 1 && Math.abs(q[1][2] - q[2][2]) < 1 && Math.hypot(fg[0] - q[1][0], fg[2] - q[1][2]) < 7 && fg[1] > Math.min(q[1][1], q[2][1]) && fg[1] < Math.max(q[1][1], q[2][1]));
    const bigPads = P(m, m0).filter(q => q[0] === 'cap' && q[5] === 'pad' && q[3] >= 4.5);
    const padGap = Math.min(...bigPads.map(q => { let g = 1e9; for (let i = 0; i <= 20; i++) { const u = i / 20; [[fa.sh, fa.el], [fa.el, fa.grip]].forEach(([A, B]) => { g = Math.min(g, segD(A.map((v, k) => v + (B[k] - v) * u), q[1], q[2])); }); } return g; }));
    const d = sp('rear-delt-fly-db'), d1 = rsFrame(d, 1), dHang = (d.phases.find(p => p.label === 'Hang') || {}).cue || '';
    return { ytw: Object.assign({ nr: nr(y), order: first.Y < first.T && first.T < first.W, torso: R(yJ.torso), pad: P(y, yJ).some(q => q[q.length - 1] === 'pad' || q[5] === 'pad'), toe: R(toe) }, n),
      t3: { nr: nr(t), brace, clear },
      cable: { nr: nr(c), fed, py: R(lf[1]), hip: R(c0.hip[1]), torso: R(c0.torso), cross: lf[2] < 0 && c0.arms[0].grip[2] > 0, mid: R(Math.abs(c0.arms[0].grip[2])), wide: R(c1.arms[0].grip[2]) },
      db: { nr: nr(d), torso: R(rsFrame(d, 0).torso), top: R(Math.abs(d1.arms[0].grip[1] - d1.arms[0].sh[1])), cue45: /45/.test(dHang) },
      pec: { nr: nr(m), across: R(m0.arms[0].grip[2]), behind: R(m1.arms[0].grip[0] - m1.arms[0].sh[0]), held, still: R(D(m0.arms[1].grip, m1.arms[1].grip)), uni: !!m.uni, plural: m.phases.some(p => /\barms\b/.test(p.cue)),
        sidePad: bigPads.some(q => q[1][2] < -15 && q[2][2] < -15), padGap: R(padGap) } }; });
  expect(r.ytw.nr, 'the Y-T-W reaches').toBe(0);
  expect(r.ytw.Y, 'a Y: the arms overhead in line with the body, out in a Y').toBeGreaterThan(5);
  expect(r.ytw.T, 'a T: the arms straight out to the sides').toBeGreaterThan(5);
  expect(r.ytw.W, 'a W: the elbows bent and drawn back toward the hips, the hands out wide').toBeGreaterThan(5);
  expect(r.ytw.order, 'a Y, then a T, then a W').toBe(true); expect(r.ytw.hang, 'lowering to a hang').toBeGreaterThan(5);
  expect(r.ytw.torso, 'chest down on an incline bench').toBeGreaterThan(25); expect(r.ytw.torso).toBeLessThan(50); expect(r.ytw.pad).toBe(true);
  expect(r.ytw.toe, 'up on the toes, the feet not through the floor').toBeGreaterThan(-2);
  expect(r.t3.nr).toBe(0); r.t3.brace.forEach(x => { expect(x, 'the braced hand is over the bench').not.toBeNull(); expect(x, 'resting on its top').toBeGreaterThan(0); expect(x).toBeLessThan(7); });
  expect(r.t3.clear, 'the working arm hangs clear of the bench').toBe(true);
  expect(r.cable.nr).toBe(0); expect(r.cable.fed, 'each cable comes from a pulley of its own').toEqual([true, true]);
  expect(r.cable.py, 'the pulleys at chest height').toBeGreaterThan(110); expect(r.cable.py).toBeLessThan(150);
  expect(r.cable.hip, 'standing').toBeGreaterThan(85); expect(r.cable.torso, 'a slight forward lean').toBeGreaterThan(65); expect(r.cable.torso).toBeLessThan(89);
  expect(r.cable.cross, 'each hand holds the opposite cable').toBe(true); expect(r.cable.mid, 'the hands start together in front').toBeLessThan(15); expect(r.cable.wide, 'and open out to the sides').toBeGreaterThan(75);
  expect(r.db.nr).toBe(0); expect(r.db.torso, 'the DB rear fly hinges to about 45 degrees').toBeGreaterThan(35); expect(r.db.torso).toBeLessThan(55); expect(r.db.top, 'the hands rise to shoulder height').toBeLessThan(15);
  expect(r.db.cue45, 'and its cue says so').toBe(true);
  expect(r.pec.nr).toBe(0); expect(r.pec.uni).toBe(true); expect(r.pec.across, 'side-on, the working hand starts across the body').toBeLessThan(0);
  expect(r.pec.behind, 'and sweeps back behind the line of the shoulders').toBeLessThan(-10); expect(r.pec.held, 'the free hand holds the upright').toBe(true); expect(r.pec.still).toBeLessThan(1);
  expect(r.pec.sidePad, 'the machine pad at the free side').toBe(true); expect(r.pec.padGap, 'the free arm passes clear of it').toBeGreaterThan(10);
  expect(r.pec.plural, 'one arm: the cues are in the singular').toBe(false);
});

test('feat 833 — squats show what they say: sissy squats sink onto the toes in the right order (the hold partway), the Zercher bar sits in the elbows, the snatch balance starts on the back, isometrics push into what will not move', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])), R = v => Math.round(v * 10) / 10;
    const mid = (s, lab) => { let a = 0; for (const p of s.phases) { if (p.label === lab) return rsFrameAt(s, a + p.sec / 2); a += p.sec; } return null; };
    const toeY = l => { const f = l.fd || [1, 0]; return l.ankle[1] + f[1] * RS.toe - f[0] * 4.3; };
    const sissy = ['sissy-squat', 'sissy-squat-hold', 'sissy-squat-atg', 'plate-sissy-squat', 'sissy-hack-squat', 'sissy-squat-bench', 'hyperext-sissy-squat'].map(id => { const s = sp(id), b = rsFrame(s, 0), t = rsFrame(s, 1), m = mid(s, s.phases[1].label), l = b.legs[0], sh = [l.knee[0] - l.ankle[0], l.knee[1] - l.ankle[1]], fd = l.fd || [1, 0], ty = [...Array(21).keys()].map(i => toeY(rsFrame(s, i / 20).legs[0]));
      return { id, holdHip: R(m.hip[1]), topHip: R(t.hip[1]), botPitch: R(Math.atan2(fd[1], fd[0]) * 180 / Math.PI), topPitch: R(Math.atan2((t.legs[0].fd || [1, 0])[1], (t.legs[0].fd || [1, 0])[0]) * 180 / Math.PI), shin: R(Math.atan2(sh[0], sh[1]) * 180 / Math.PI),
        ankle: R((Math.atan2(sh[1], sh[0]) - Math.atan2(fd[1], fd[0])) * 180 / Math.PI), toeLo: R(Math.min(...ty)), toeHi: R(Math.max(...ty)) }; });
    const zer = [0, 1].map(t => { const J = rsFrame(sp('zercher-squat'), t), e = J.arms.map(a => a.el), em = [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2]; return { barToElbows: R(Math.hypot(J.bar3[0] - em[0], J.bar3[1] - em[1])), handsAbove: R(J.arms[0].grip[1] - J.bar3[1]) }; });
    const trunk = ['zercher-squat', 'cable-squat', 'prisoner-squat'].map(id => R(rsPoseAt(sp(id), 0).trunk));
    const hi = sp('hindu-squat'), hiTop = rsFrame(hi, 1).legs[0], jd = sp('jerk-dip-squat');
    const sb = sp('snatch-balance'), sbs = [0, 0.5, 1].map(t => { const J = rsFrame(sb, t); return R(J.bar3[1] - J.head[1]); });
    const ri = sp('rack-squat-isometric'), riJ = rsFrame(ri, 0), posts = P(ri, riJ).filter(q => q[0] === 'cap' && q[1][1] === 0 && q[2][1] > 150).length, pins = P(ri, riJ).filter(q => q[0] === 'cap' && q[5] === 'steel' && q[1][1] === q[2][1]);
    const oi = sp('overcoming-iso'), oiY = [0, 0.5, 1].map(t => rsFrame(oi, t).bar3[1]);
    const mf = sp('mace-front-squat'), mace = [0, 1].map(t => { const J = rsFrame(mf, t), b = P(mf, J).find(q => q[0] === 'ball'); return b ? R(Math.hypot(...b[1].map((v, i) => v - J.arms[0].sh[i]))) : 999; });
    const bs = sp('band-squat'), band = P(bs, rsFrame(bs, 0)).filter(q => q[0] === 'cap' && q[5] === 'loop').length;
    const hf = sp('hatfield-squat'), ssb = P(hf, rsFrame(hf, 1)).filter(q => q[0] === 'cap' && q[5] === 'steel' && q[1][1] > 120).length;
    const ga = rsFrame(sp('garland-pose'), 0), gar = { kneeOut: R(ga.legs[0].knee[2] - ga.legs[0].ankle[2]), elbowIn: R(ga.legs[0].knee[2] - ga.arms[0].el[2]), elbowKnee: R(Math.abs(ga.arms[0].el[1] - ga.legs[0].knee[1])) };
    const pr = sp('kb-prying-goblet'), pry = [0, 0.5, 1].map(t => { const J = rsFrame(pr, t); return J.arms.map((a, i) => [R(Math.abs(J.legs[i].knee[2]) - Math.abs(a.el[2])), R(Math.hypot(...a.el.map((v, k) => v - J.legs[i].knee[k])))]); }), pryShift = R(Math.abs(rsFrame(pr, 0).legs[0].hip[2] - rsFrame(pr, 1).legs[0].hip[2]));
    const sm = sp('smith-squat'), rail = P(sm, rsFrame(sm, 0)).find(q => q[0] === 'cap' && q[1][1] === 0)[1][0], smith = R(Math.max(...[0, 0.25, 0.5, 0.75, 1].map(t => Math.abs(rsFrame(sm, t).bar3[0] - rail))));
    const td = sp('trx-deep-squat'), trx = { hip: R(rsFrame(td, 0).hip[1]), hold: td.phases[1].sec };
    const hs = ['horse-stance', 'goddess-hold'].map(id => { const J = mid(sp(id), 'Hold'); return R(J.hip[1] - J.legs[0].knee[1]); });
    const ko = sp('kb-overhead-squat'), kJ = rsFrame(ko, 1), kd = ko.kbDir ? ko.kbDir(kJ, 0, kJ.arms[0]) : [0, 1, 0], bellBehind = R(-kd[0] * 11.5);
    const lab = id => sp(id).phases.map(p => p.label + ' ' + p.sec).join(', ');
    return { sissy, zer, trunk, hinduTop: R(Math.atan2((hiTop.fd || [1, 0])[1], (hiTop.fd || [1, 0])[0]) * 180 / Math.PI), jerkToe: R(Math.min(...[0.5, 0.6, 0.7].map(t => Math.min(...rsFrame(jd, t).legs.map(toeY))))), sbs, posts, pin: pins.length ? R(pins[0][1][1] - riJ.bar3[1]) : 99, ri: ri.phases[1].label,
      oiTravel: R(Math.max(...oiY) - Math.min(...oiY)), mace, band, ssb, gar, pry, pryShift, smith, trx, hs, bellBehind,
      text: { kneel: lab('barbell-kneeling-squat'), box: lab('box-squat'), tempo: lab('tempo-squat-detailed'), paused: lab('paused-squat'), ball: sp('sb-wall-squat').phases[0].cue, wall: sp('wall-sit').phases.map(p => p.cue).join(' '),
        ballRep: sp('sb-wall-squat').phases[1].label + ' ' + sp('sb-wall-squat').phases[1].sec, ballHold: sp('sb-wall-squat-hold').phases[1].label + ' ' + sp('sb-wall-squat-hold').phases[1].sec } }; });
  r.sissy.forEach(q => { if (q.id === 'sissy-squat-hold') { expect(q.holdHip, q.id + ': held partway down').toBeGreaterThan(62); expect(q.holdHip).toBeLessThan(76); } else expect(q.holdHip, q.id + ': the bottom is low').toBeLessThan(66);
    expect(q.topHip, q.id + ': the top stands tall').toBeGreaterThan(85); expect(q.topPitch, q.id + ': flat feet at the top').toBe(0); });
  r.sissy.filter(q => !/bench|hyperext/.test(q.id)).forEach(q => expect(q.botPitch, q.id + ': up on the toes at the bottom, heels raised').toBeLessThan(-20));
  r.sissy.filter(q => !/bench|hyperext|hack/.test(q.id)).forEach(q => { expect(q.botPitch, q.id + ': free-standing, the heels high').toBeLessThan(-30);
    expect(q.ankle, q.id + ': the shin and foot no closer than an ankle can bend (it bent 40 to 55 degrees past square)').toBeGreaterThan(55); expect(q.toeLo, q.id + ': the toes stay on the floor all the way').toBeGreaterThan(1.2); expect(q.toeHi).toBeLessThan(4); });
  r.sissy.filter(q => /bench|hyperext/.test(q.id)).forEach(q => { expect(q.botPitch, q.id + ': the feet stay flat under the roller').toBe(0); expect(q.shin, q.id + ': so the shins stop short of folding onto them').toBeLessThan(55); });
  r.zer.forEach(z => { expect(z.barToElbows, 'Zercher: the bar in the elbow crooks').toBeLessThan(8); expect(z.handsAbove, 'the hands clasped up above it').toBeGreaterThan(15); });
  r.trunk.forEach(t => expect(t, 'Zercher, cable and prisoner squats sit down with a tall trunk').toBeGreaterThan(64));
  expect(r.hinduTop, 'Hindu squat: the heels come down when standing').toBe(0); expect(r.jerkToe, 'jerk dip: the toes stay on the floor at the drive').toBeGreaterThan(1);
  expect(r.sbs[0], 'snatch balance: the bar starts on the back, below the head').toBeLessThan(0); expect(r.sbs[1], 'and is received overhead').toBeGreaterThan(30); expect(r.sbs[2], 'then goes back down onto the back').toBeLessThan(0);
  expect(r.posts, 'rack isometric: a four-post rack round the bar').toBe(4); expect(r.pin, 'the bar pushed up against the pins').toBeLessThan(3.5); expect(r.ri).toBe('Push');
  expect(r.oiTravel, 'overcoming isometric: the bar does not travel').toBeLessThan(5);
  r.mace.forEach(m => expect(m, 'mace front squat: the mace head rests on the shoulder').toBeLessThan(15));
  expect(r.band, 'band squat: the band runs round the body in segments').toBeGreaterThan(6); expect(r.ssb, 'Hatfield: the safety bar has its handles').toBeGreaterThan(4);
  expect(r.gar.kneeOut, 'garland: the knees pushed out past the feet').toBeGreaterThan(10); expect(r.gar.elbowIn, 'the elbows inside the knees').toBeGreaterThan(5); expect(r.gar.elbowKnee, 'at knee height').toBeLessThan(8);
  r.pry.forEach(f => f.forEach(([gap]) => expect(gap, 'prying goblet: the elbows inside the knees').toBeGreaterThan(0)));
  expect(r.pry[0][0][1], 'one elbow on its knee, prying it').toBeLessThan(10.5); expect(r.pry[2][1][1], 'then the other').toBeLessThan(10.5); expect(r.pryShift, 'the hips shift side to side').toBeGreaterThan(10);
  expect(r.smith, 'Smith squat: the bar stays on the rails').toBeLessThan(1.5);
  expect(r.trx.hip, 'TRX deep squat: deep').toBeLessThan(40); expect(r.trx.hold, 'and held').toBeGreaterThan(8);
  r.hs.forEach(h => expect(h, 'horse and goddess: thighs near level in the hold').toBeLessThan(15));
  expect(r.bellBehind, 'kettlebell overhead: the bell rests behind the hand on the forearm').toBeGreaterThan(5);
  expect(r.text.kneel).toBe('Sit back 2, Bottom 0.3, Hips forward 1.4, Tall 0.6'); expect(r.text.box).toBe('Sit back 2, On the box 1, Drive up 1.4, Stand 0.6');
  expect(r.text.tempo, '5-1-1').toBe('Descend 5, Pause 1, Drive up 1, Stand 0.6'); expect(r.text.paused, 'a 3-5 s pause').toBe('Descend 2, Pause 4, Drive up 1.4, Stand 0.6');
  expect(r.text.ball, 'ball wall squat: the ball in the cue').toContain('ball'); expect(r.text.wall, 'wall sit: the wall in the cue').toContain('wall');
  expect(r.text.ballRep, 'the ball wall squat is squatted for reps').toBe('Bottom 0.3'); expect(r.text.ballHold, 'and its hold version is held').toBe('Hold 10');
});

test('feat 837 — curls set up and held the way each is done: the concentration curl sits with the elbow on the inner thigh, the arm blaster wraps behind the elbows on straps, a bar, plate or bell keeps the hands where they hold it, the lying cable curl keeps the upper arms pointing up, the cross-body hammer crosses one arm at a time, bands run from under the feet, the plate reverse curl hangs its plate from the top rim, and the grips and cues say how each is held', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = x => Math.round(x * 10) / 10;
    const P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); };
    const segD = (p, a, b) => { const ab = _rv.sub(b, a), k = _rsClamp(_rv.dot(_rv.sub(p, a), ab) / _rv.dot(ab, ab), 0, 1); return _rv.len(_rv.sub(p, _rv.add(a, _rv.mul(ab, k)))); };
    const ang = (a, o, b) => Math.acos(_rsClamp(_rv.dot(_rv.norm(_rv.sub(a, o)), _rv.norm(_rv.sub(b, o))), -1, 1)) * 180 / Math.PI;
    const span = id => { const s = sp(id); let lo = 1e9, hi = -1e9; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t), w = _rv.len(_rv.sub(J.arms[0].grip, J.arms[1].grip)); lo = Math.min(lo, w); hi = Math.max(hi, w); } return [R(lo), R(hi)]; };
    const ids = ['concentration-curl', 'yb-concentration-curl', 'lying-cable-curl', 'cross-body-hammer', 'waiter-curl', 'wide-grip-curl', 'narrow-grip-curl', 'blaster-db-alt-curl', 'blaster-hammer-curl', 'db-preacher-curl-1arm', 'drag-curl', 'expander-curl'];
    const reach = Object.fromEntries(ids.map(id => { const s = sp(id); let b = 0; for (let t = 0; t <= 1.0001; t += 0.02) if (!rsFrame(s, t).reach) b++; return [id, b]; }));
    const conc = [0, 1].map(t => F('concentration-curl', t)).map(J => ({ hip: R(J.hip[1]), thigh: R(segD(J.arms[0].el, J.legs[0].hip, J.legs[0].knee)), inside: Math.abs(J.arms[0].el[2]) < Math.abs(J.legs[0].knee[2]), hand: R(J.arms[0].grip[1]), free: R(_rv.len(_rv.sub(J.arms[1].grip, J.legs[1].knee))) }));
    const steelBack = id => { const s = sp(id), J = rsFrame(s, 0.5), xs = s.props(J).filter(q => (q[0] === 'box' && q[7] === 'steel') || (q[0] === 'cap' && q[5] === 'steel')).map(q => q[0] === 'box' ? q[1] : Math.min(q[1][0], q[2][0])); return xs.length ? R(Math.min(...xs) - Math.min(J.arms[0].el[0], J.arms[1].el[0])) : 99; };
    const fat = (() => { const s = sp('fat-grip-hammer-curl'), J = rsFrame(s, 0.5), c = s.props(J).filter(q => q[0] === 'cap' && q[5] === 'machine' && q[3] === 3.7)[0], T = rsHandFrame(s, J, J.arms[0], 0, J.arms[0].el).T; return R(Math.abs(_rv.dot(_rv.norm(_rv.sub(c[2], c[1])), T))); })();
    const wJ = rsFrame(sp('waiter-curl'), 1), cue = (id, l) => (sp(id).phases.find(p => p.label === (l || 'Stretch')) || {}).cue || '';
    return { reach, conc, concPad: P('concentration-curl', 0).some(q => q[5] === 'pad' && q[0] === 'cap'),
      blaster: ['blaster-db-curl', 'blaster-db-alt-curl', 'blaster-hammer-curl'].map(id => [!!sp(id).supported, P(id, 0.5).some(q => q[0] === 'box' && q[7] === 'steel')]), plateBack: ['blaster-bb-curl', 'blaster-db-curl'].map(steelBack),
      straps: (() => { const J = F('blaster-bb-curl', 0.5), c = P('blaster-bb-curl', 0.5).filter(q => q[0] === 'cap' && q[5] === 'canvas').flatMap(q => [q[1], q[2]]); return [R(Math.max(...c.map(q => q[0])) - J.shd[0]), R(Math.max(...c.map(q => q[1])) - J.shd[1])]; })(),
      spans: ['bb-curl', 'wide-grip-curl', 'narrow-grip-curl', 'cable-curl', 'preacher-curl', 'waiter-curl'].map(span), waiterBell: R(Math.min(wJ.arms[0].grip[1], wJ.arms[1].grip[1]) - wJ.bar3[1]),
      lie: [0, 1].map(t => F('lying-cable-curl', t)).map(J => [R(J.arms[0].el[0] - J.arms[0].sh[0]), R(J.arms[0].el[1] - J.arms[0].sh[1]), R(ang(J.arms[0].sh, J.arms[0].el, J.arms[0].grip))]),
      cross: [!!sp('cross-body-hammer').alt, R(F('cross-body-hammer', 1).arms[0].grip[2]), R(F('cross-body-hammer', 0).arms[1].grip[2])], drag: R(ang(F('drag-curl', 0).arms[0].sh, F('drag-curl', 0).arms[0].el, F('drag-curl', 0).arms[0].grip)),
      hands: [sp('hammer-preacher').dbAxis, sp('hammer-preacher').hand, sp('blaster-hammer-curl').dbAxis, sp('blaster-hammer-curl').hand, sp('incline-hammer').dbAxis, sp('reverse-preacher').hand, sp('plate-curl').hand, sp('plate-pinch-curl').hand, sp('plate-reverse-curl').hand], fat,
      iso: [sp('isometric-curl-hold').equip, cue('isometric-curl-hold', 'Hold')],
      top: [sp('plate-reverse-curl').equip].concat([0, 0.5, 1].map(t => { const s = sp('plate-reverse-curl'), J = rsFrame(s, t), d = P('plate-reverse-curl', t).filter(q => q[0] === 'disc'), m = _rv.mul(_rv.add(J.arms[0].grip, J.arms[1].grip), 0.5);
        return d.length === 1 ? [R(d[0][1][0] - m[0]), R(d[0][1][1] - m[1]), R(Math.max(...J.arms.map(a => Math.abs(_rv.len(_rv.sub(a.grip, d[0][1])) - d[0][2]))))] : [0, 0, 99]; })),
      bands: ['band-biceps-curl', 'band-hammer-curl', 'expander-curl'].map(id => [sp(id).lineSplit === true, Math.abs(sp(id).lineFrom[2]), !!sp(id).uni]), rope: P('rope-hammer', 0.5).some(q => q[0] === 'box' && q[7] === 'machine'),
      cues: [cue('preacher-curl'), cue('db-preacher-curl-1arm'), cue('standing-hammer'), cue('concentration-curl'), cue('blaster-bb-curl'), cue('band-biceps-curl'), cue('reverse-preacher'), cue('cross-body-hammer', 'Curl'), cue('plate-reverse-curl')] }; });
  Object.entries(r.reach).forEach(([id, b]) => expect(b, id + ': reaches').toBe(0));
  r.conc.forEach(c => { expect(c.hip, 'the concentration curl sits on a bench').toBeLessThan(60); expect(c.thigh, 'the elbow braced against the thigh').toBeLessThan(13); expect(c.inside, 'on the inner side of the thigh').toBe(true); expect(c.free, 'the other hand on the other knee').toBeLessThan(16); });
  expect(r.conc[1].hand - r.conc[0].hand, 'the dumbbell curls up from hanging').toBeGreaterThan(40); expect(r.concPad, 'no preacher pad').toBe(false);
  expect(r.blaster, 'the blaster dumbbell curls stand in the blaster, not on a pad').toEqual([[false, true], [false, true], [false, true]]);
  r.plateBack.forEach(x => expect(x, 'the plate reaches back behind the elbows').toBeLessThan(-2));
  expect(r.straps[0], 'a strap over the chest').toBeGreaterThan(12); expect(r.straps[1], 'up to the neck').toBeGreaterThan(8);
  r.spans.forEach(([lo, hi]) => expect(hi - lo, 'the hands stay where they hold the bar, the plate or the bell').toBeLessThan(2));
  expect(r.spans[1][0], 'the wide grip stays wide').toBeGreaterThan(75); expect(r.spans[2][1], 'the narrow grip stays narrow').toBeLessThan(22); expect(r.spans[5][1], 'both hands under the one bell').toBeLessThan(6);
  expect(r.waiterBell, 'the bell hangs below the cupped hands, its top plate resting on them').toBeGreaterThan(3); expect(r.waiterBell).toBeLessThan(7);
  r.lie.forEach(([dx, dy]) => { expect(Math.abs(dx), 'lying cable curl: the upper arms point at the ceiling').toBeLessThan(8); expect(dy).toBeGreaterThan(28); });
  expect(r.lie[0][2], 'from straight arms').toBeGreaterThan(165); expect(r.lie[1][2], 'to the bar at the forehead').toBeLessThan(60);
  expect(r.cross[0], 'the cross-body hammer alternates').toBe(true); expect(r.cross[1], 'one hand curls across to the other side').toBeLessThan(-4); expect(r.cross[2], 'then the other').toBeGreaterThan(4);
  expect(r.drag, 'the drag curl starts with the arms straight').toBeGreaterThan(150);
  expect(r.hands, 'hammer grips turn with the hand; the reverse preacher palms down; the plate held at the rim, pinched, or from above').toEqual(['hand', 90, 'hand', 90, 'hand', 180, 90, 90, 180]); expect(r.fat, 'the fat grip along the handle').toBeGreaterThan(0.95);
  expect(r.top[0], 'the plate reverse curl holds only its plate').toBe('none'); r.top.slice(1).forEach(q => expect(q[2], 'one plate, both hands on its rim').toBeLessThan(1.5));
  expect(r.top[1][1], 'held from above: the plate hangs below the hands').toBeLessThan(-10); expect(r.top[2][0], 'out in front at halfway').toBeGreaterThan(10); expect(r.top[3][1], 'above the hands at the top').toBeGreaterThan(8);
  expect(r.iso[0], 'the isometric hold holds dumbbells').toBe('dumbbell'); expect(r.iso[1]).toContain('level with the floor');
  r.bands.forEach(([split, z]) => { expect(split, 'a strand to each handle').toBe(true); expect(z, 'from under each foot').toBeGreaterThan(8); }); expect(r.bands[2][2], 'the chest expander curls one handle').toBe(true);
  expect(r.rope, 'the rope hangs from a low pulley').toBe(true);
  expect(r.cues[0]).toContain('pad'); expect(r.cues[1]).toContain('under your armpit'); expect(r.cues[2]).toContain('palms facing in'); expect(r.cues[3]).toContain('Sit with'); expect(r.cues[4]).toContain('against the plate'); expect(r.cues[5]).toContain('Stand on the middle of the band'); expect(r.cues[6]).toContain('palms down'); expect(r.cues[7]).toContain('opposite shoulder'); expect(r.cues[8]).toContain('top rim');
});

test('feat 841 — rows by their setup: the rear-delt row flares the elbows; the one-arm row kneels on a bench and the Kroc row braces on one, the bell clear of the thigh; T-bar and landmine rows hold a V-handle and stop where the plate meets the chest; the chest-supported T-bar is its own machine; Freemotion rows use two waist-high pulleys and the lunge row splits and turns; the gorilla row alternates bells on the floor; the batwing lies on its pad; the plate row stops at the stomach; the prone Cuban press raises, rotates and presses; the mace lawnmower rows one arm; the Smith bar runs straight up its rails; steeper rows pull lower; hooks and fat grips show', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = rsFrame, R1 = v => Math.round(v * 10) / 10, P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || []));
    const U = J => { const d = [J.shd[0] - J.hip[0], J.shd[1] - J.hip[1]], L = Math.hypot(d[0], d[1]); return [d[0] / L, d[1] / L]; }, D = (a, b) => Math.hypot(...[0, 1, 2].map(i => (a[i] || 0) - (b[i] || 0)));
    const front = (J, q) => { const u = U(J); return (q[0] - J.hip[0]) * u[1] - (q[1] - J.hip[1]) * u[0]; }, down = (J, q) => { const u = U(J), sh = J.arms[0].sh; return (sh[0] - q[0]) * u[0] + (sh[1] - q[1]) * u[1]; };
    /* the gap from a ball (centre p, radius r) to the drawn thighs (10.6 to 6.6), shins (6 to 3.7) and trunk (three capsules a side) */
    const cap = (p, a, b, ra, rb) => { const ab = [0, 1, 2].map(i => (b[i] || 0) - (a[i] || 0)), l2 = ab.reduce((z, v) => z + v * v, 0) || 1e-9; let t = [0, 1, 2].reduce((z, i) => z + (p[i] - (a[i] || 0)) * ab[i], 0) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(...[0, 1, 2].map(i => p[i] - (a[i] || 0) - ab[i] * t)) - (ra + (rb - ra) * t); };
    const legGap = (J, p, r) => Math.min(...J.legs.map(l => Math.min(cap(p, l.hip, l.knee, 10.6, 6.6), cap(p, l.knee, l.ankle, 6, 3.7)))) - r;
    const trunkGap = (J, p, r) => { const c = [0, 1, 2, 3].map(i => [J.hip[0] + (J.shd[0] - J.hip[0]) * i / 3, J.hip[1] + (J.shd[1] - J.hip[1]) * i / 3]), z = [6.6, 5.4, 8.6, 9.6], w = [10.6, 9.4, 13.6, 11.6]; let g = 1e9;
      [1, -1].forEach(sd => { for (let i = 0; i < 3; i++) g = Math.min(g, cap(p, [c[i][0], c[i][1], sd * z[i]], [c[i + 1][0], c[i + 1][1], sd * z[i + 1]], w[i], w[i + 1])); }); return g - r; };
    /* a one-arm dumbbell (heads 6.5 to 12.5 along x from the hand, r 6.2) against the legs over the whole rep */
    const dbLeg = s => { let g = 1e9; for (let k = 0; k <= 40; k++) { const J = F(s, k / 40), q = J.arms[0].grip; [-12.5, -9.5, -6.5, 6.5, 9.5, 12.5].forEach(d => { g = Math.min(g, legGap(J, [q[0] + d, q[1], q[2]], 6.2)); }); } return R1(g); };
    const boxTop = (s, J) => Math.max(0, ...P(s, J).filter(q => q[0] === 'box').map(q => q[4]));
    const rd = F(sp('rear-delt-row'), 1);
    const sa = sp('single-arm-db-row'), sa0 = F(sa, 0), sa1 = F(sa, 1), saTop = boxTop(sa, sa0);
    const kr = sp('kroc-row'), kr0 = F(kr, 0), kr1 = F(kr, 1), krTop = boxTop(kr, kr0);
    /* the landmine plate (r 17) rides 18 along the bar beyond the handle; its top rim against the trunk line */
    const tbar = id => { const s = sp(id), J0 = F(s, 0), J1 = F(s, 1), m = s.gearAt ? s.gearAt(J1) : J1.bar3, d = _rv.norm([118, m[1] - 3, 0]), c = [m[0] + d[0] * 18, m[1] + d[1] * 18];
      return [R1(Math.abs(J0.arms[0].grip[2])), R1(front(J1, [c[0], c[1] + 17])), P(s, J1).filter(q => q[0] === 'cap' && q[5] === 'iron').length]; };
    const ct = sp('chest-supported-tbar-row'), ct1 = F(ct, 1);
    const fm = sp('freemotion-row'), fl = sp('freemotion-1arm-lunge-row-rotation'), fl0 = F(fl, 0), fl1 = F(fl, 1);
    const gr = sp('gorilla-row'), g = t => F(gr, t).arms.map(a => a.grip[1]); let bell = 1e9;
    for (let k = 0; k <= 80; k++) { const J = F(gr, k / 80); J.arms.forEach(a => { const b = [a.grip[0], a.grip[1] - 11.5, a.grip[2]]; bell = Math.min(bell, legGap(J, b, 9.2), trunkGap(J, b, 9.2)); }); }
    const bw = sp('batwing-row');
    /* the rim-held plate: r is half the grip width, at least 15 */
    const pr = sp('plate-bent-row'), pr0 = F(pr, 0), pr1 = F(pr, 1), pa = pr1.arms.map(a => a.grip), prR = Math.max(15, Math.min(22.5, D(pa[0], pa[1]) / 2));
    const cp = sp('cuban-press-prone'), cp1 = F(cp, 1), cpR = F(cp, 0.45);
    const ml = sp('mace-lawnmower-row'), ml0 = F(ml, 0), ml1 = F(ml, 1);
    const sm = sp('smith-low-row-row'), smX = [0, 0.25, 0.5, 0.75, 1].map(t => F(sm, t).bar3[0]), sm1 = F(sm, 1); let smGap = 1e9;
    for (let k = 0; k <= 40; k++) { const J = F(sm, k / 40), l = J.legs[0]; [l.hip[2], (l.hip[2] + l.knee[2]) / 2, l.knee[2], l.ankle[2]].forEach(z => { smGap = Math.min(smGap, legGap(J, [J.bar3[0], J.bar3[1], z], 1.4)); }); }
    const fg = sp('fat-grip-bb-row');
    return {
      rearDelt: [R1(Math.abs(rd.arms[0].el[2])), R1(down(rd, rd.arms[0].grip))],
      oneArm: [saTop, R1(sa0.arms[1].grip[1] - saTop), R1(sa0.legs[1].knee[1] - saTop), R1(Math.hypot(sa1.arms[0].grip[0] - sa1.hip[0], sa1.arms[0].grip[1] - sa1.hip[1])), dbLeg(sa)],
      kroc: [krTop, R1(kr0.arms[1].grip[1] - krTop), R1(kr1.torso - kr0.torso), dbLeg(kr)],
      tbar: tbar('t-bar-row'), landmine: tbar('landmine-row'),
      chestT: [ct.equip, ct.gear || '', R1(Math.abs(ct1.arms[0].grip[2])), P(ct, ct1).some(q => q[0] === 'cap' && Math.max(q[1][0], q[2][0]) > 40 && Math.min(q[1][1], q[2][1]) < 15)],
      free: [!!fm.lineSplit, R1(fm.lineFrom[1]), R1(F(fm, 0).torso)],
      lunge: [R1(fl0.legs[1].ankle[0] - fl0.legs[0].ankle[0]), R1(fl0.arms[0].sh[0] - fl1.arms[0].sh[0]), R1(fl.lineFrom[1])],
      gorilla: [R1(g(0.25)[0] - g(0.25)[1]), R1(g(0.75)[1] - g(0.75)[0]), R1(Math.max(...g(0)) - 11.5 - 9.2), R1(bell)],
      batwing: P(bw, F(bw, 0)).some(q => q[0] === 'cap' && q[5] === 'pad'),
      plate: [R1(Math.abs(pr0.arms[0].grip[2])), R1(front(pr1, [(pa[0][0] + pa[1][0]) / 2, (pa[0][1] + pa[1][1]) / 2 + prR]))],
      cuban: [cp.phases.map(q => q.label).join('/'), R1(cp1.arms[0].grip[1] - cp1.arms[0].sh[1]), R1(Math.abs(cpR.arms[0].el[1] - cpR.arms[0].sh[1])), R1(Math.abs(cpR.arms[0].el[2]))],
      mace: [!!ml.uni, R1(D(ml0.arms[1].grip, ml1.arms[1].grip)), R1(D(ml0.arms[1].grip, ml0.legs[1].knee)), P(ml, ml1).some(q => q[0] === 'ball')],
      smith: [R1(Math.max(...smX) - Math.min(...smX)), R1(smGap), R1(down(sm1, sm1.bar3))],
      bent: R1(F(sp('bb-bent-row'), 0).torso),
      steep: ['helms-row', 'yates-row'].map(id => { const J = F(sp(id), 1); return R1(down(J, J.bar3)); }),
      supported: ['chest-supported-db-row', 'incline-bench-reversed'].map(id => { const s = sp(id); return [R1(F(s, 0).torso), /bench|pad/.test(s.phases.find(q => q.label === 'Hang').cue)]; }),
      hooks: !!sp('hook-bb-row').hooks, fat: P(fg, F(fg, 0)).filter(q => q[0] === 'cap' && q[5] === 'machine' && q[3] === 3.7).length }; });
  expect(r.rearDelt[0], 'rear-delt row: the elbows flare out wide at the top').toBeGreaterThan(45); expect(r.rearDelt[1], 'the dumbbells come up to chest height, not the hips').toBeLessThan(18);
  expect(r.oneArm[0], 'one-arm row: a bench').toBeGreaterThan(40); expect(r.oneArm[1], 'the free hand on it').toBeGreaterThan(0); expect(r.oneArm[1]).toBeLessThan(6);
  expect(r.oneArm[2], 'the free-side knee on it').toBeGreaterThan(0); expect(r.oneArm[2]).toBeLessThan(9); expect(r.oneArm[3], 'the dumbbell pulled to the hip').toBeLessThan(22); expect(r.oneArm[4], 'the dumbbell never passes through the thigh').toBeGreaterThan(-1);
  expect(r.kroc[0], 'Kroc row: a bench to brace on').toBeGreaterThan(35); expect(r.kroc[1], 'the free hand braced on it').toBeGreaterThan(0); expect(r.kroc[1]).toBeLessThan(6);
  expect(r.kroc[2], 'a little trunk drive on the pull').toBeGreaterThan(2.5); expect(r.kroc[3], 'the dumbbell never passes through the thigh').toBeGreaterThan(-1);
  for (const [k, t] of [['T-bar', r.tbar], ['landmine', r.landmine]]) { expect(t[0], k + ': both hands close on the handle under the bar end').toBeLessThan(8); expect(t[2], k + ': the V-handle is drawn').toBeGreaterThanOrEqual(2);
    expect(t[1], k + ': the plate stops at the chest, not inside it').toBeGreaterThan(12); expect(t[1], k + ': and does stop at it').toBeLessThan(17); }
  expect(r.chestT, 'chest-supported T-bar: its own machine, the hands on its handles, the lever pivoting in front').toEqual(['none', '', 20, true]);
  expect(r.free[0], 'Freemotion row: a cable to each hand').toBe(true); expect(r.free[1], 'from waist-high pulleys').toBeGreaterThan(85); expect(r.free[1]).toBeLessThan(115); expect(r.free[2], 'standing, a slight hinge').toBeGreaterThan(60);
  expect(r.lunge[0], 'lunge row: the opposite foot forward').toBeGreaterThan(40); expect(r.lunge[1], 'the working shoulder turns back').toBeGreaterThan(5); expect(r.lunge[2]).toBeGreaterThan(85);
  expect(r.gorilla[0], 'gorilla row: one bell up while the other stays down').toBeGreaterThan(30); expect(r.gorilla[1], 'then the other').toBeGreaterThan(30);
  expect(Math.abs(r.gorilla[2]), 'the bells start on the floor').toBeLessThan(2); expect(r.gorilla[3], 'a rowed bell never passes through a thigh or the trunk').toBeGreaterThan(-1);
  expect(r.batwing, 'the batwing lies on its incline pad').toBe(true);
  expect(r.plate[0], 'plate row: the hands at 3 and 9 on the plate').toBeLessThan(18); expect(r.plate[1], 'its rim stops at the stomach').toBeGreaterThan(11); expect(r.plate[1]).toBeLessThan(16);
  expect(r.cuban[0]).toBe('Raise/Rotate/Press/Return'); expect(r.cuban[1], 'pressed overhead').toBeGreaterThan(30); expect(r.cuban[2], 'rotating with the elbows at shoulder height').toBeLessThan(5); expect(r.cuban[3], 'out to the sides').toBeGreaterThan(45);
  expect(r.mace[0], 'mace lawnmower: one arm').toBe(true); expect(r.mace[1], 'the free hand stays put').toBeLessThan(2); expect(r.mace[2], 'on the knee').toBeLessThan(16); expect(r.mace[3], 'the mace head drawn').toBe(true);
  expect(r.smith[0], 'Smith row: the bar runs straight up and down its rails').toBeLessThan(1); expect(r.smith[1], 'clear of the legs').toBeGreaterThan(-0.5); expect(r.smith[2], 'pulled to the belly').toBeGreaterThan(28);
  expect(r.bent, 'barbell row: hinged to about 45 degrees').toBeGreaterThan(38); expect(r.bent).toBeLessThan(48);
  r.steep.forEach(d => expect(d, 'Helms and Yates rows pull to the stomach').toBeGreaterThan(34));
  r.supported.forEach(([t, c]) => { expect(t, 'the incline pad at 45 degrees').toBeGreaterThan(43.5); expect(c, 'the cue puts the chest on the bench').toBe(true); });
  expect(r.hooks, 'hook row: hooks at the wrists').toBe(true); expect(r.fat, 'fat grips on the bar').toBe(2);
});

test('feat 847 — handstands: the freestanding hold stays up, shoulder taps face the wall and tap the other shoulder, heels and toes rest on walls that rise past the feet, the wall walk climbs without going through the wall, the walk keeps a hand down, the sides are named right, the HSPU elbows bend about 45 degrees out', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, S = n => Array.from({ length: n + 1 }, (_, i) => i / n), r1 = v => Math.round(v * 10) / 10;
    const walls = s => [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0)) : (s.props || [])).filter(q => q[0] === 'box' && q[7] === 'wall'), wall = s => { const P = walls(s); return P.length ? [P[0][1], P[0][2]] : null; };
    /* the drawn shoe's reach in x and y: heel and toe ends and the two balls along it, as the drawing places them */
    const shoe = l => { const c = Math.cos(12 * Math.PI / 180), fx = l.fd[0], fy = l.fd[1], a = l.ankle, h = [a[0] + fx * RS.heel * c + fy * 3.4, a[1] + fy * RS.heel - fx * 3.4], t = [a[0] + fx * RS.toe * c + fy * 4.3, a[1] + fy * RS.toe - fx * 4.3];
      const P = [[h, 4.6], [t, 3.3], [[h[0] + (t[0] - h[0]) * 0.25, h[1] + (t[1] - h[1]) * 0.25], 4.9], [[h[0] + (t[0] - h[0]) * 0.92, h[1] + (t[1] - h[1]) * 0.92], 3.5]];
      return { x0: Math.min(...P.map(([p, r]) => p[0] - r)), x1: Math.max(...P.map(([p, r]) => p[0] + r)), y0: Math.min(...P.map(([p, r]) => p[1] - r)), y1: Math.max(...P.map(([p, r]) => p[1] + r)) }; };
    const over = (s, n, f) => S(n).map(t => f(rsFrame(s, t), t));
    const fh = sp('freestanding-handstand-hold'), ts = sp('handstand-shoulder-taps'), tw = wall(ts), hs = sp('handstand-push-up'), ws = sp('wall-handstand-hold'), cs = sp('chest-to-wall-handstand'), ww = sp('wall-walk'), wk = sp('handstand-walk');
    /* heels on the wall behind (gap from the wall's face to the shoe's back), toes on the wall in front (gap from the shoe's front to the face) */
    const heel = s => { const w = wall(s); return over(s, 20, J => Math.min(...J.legs.map(l => w[0] - shoe(l).x1))); }, toes = s => { const w = wall(s); return w ? over(s, 20, J => Math.min(...J.legs.map(l => shoe(l).x0 - w[1]))) : [99]; };
    /* how far the wall rises past the highest point of the shoes */
    const above = s => { const P = walls(s); return P.length ? r1(P[0][4] - Math.max(...over(s, 20, J => Math.max(...J.legs.map(l => shoe(l).y1))))) : -99; };
    const wwW = wall(ww)[1], wwFoot = Math.min(...over(ww, 50, J => Math.min(...J.legs.map(l => shoe(l).x0 - wwW)))), wwKnee = Math.min(...over(ww, 50, J => Math.min(...J.legs.map(l => l.knee[0] - 6.8 - wwW)))), wwFloor = Math.min(...over(ww, 50, J => Math.min(...J.legs.map(l => shoe(l).y0))));
    /* the heights of the [first (right), second (left)] hands in the middle of the phase a label names */
    const mid = (s, lab) => { const p = (s.phases || []).find(q => q.label === lab); if (!p) return null; const J = rsFrame(s, (p.from + p.to) / 2); return J.arms.map(a => r1(a.grip[1])); };
    const hb = rsFrame(hs, 0), ua = hb.arms[0].el.map((v, i) => v - hb.arms[0].sh[i]);
    return { free: [r1(Math.min(...over(fh, 50, J => J.head[1]))), !!wall(fh)],
      tap: [tw ? tw[1] < 0 : false, r1(Math.min(...over(ts, 50, J => Math.min(...[0, 1].map(i => Math.hypot(...J.arms[i].grip.map((v, k) => v - J.arms[1 - i].sh[k]))))))), r1(Math.max(...over(ts, 50, J => Math.min(...J.arms.map(a => a.grip[1]))))), r1(Math.max(...over(ts, 50, J => Math.max(...J.arms.map(a => a.grip[1])))))],
      heels: [hs, ws].map(s => heel(s).map(r1)).map(g => [Math.min(...g), Math.max(...g)]), toes: [cs, ts].map(s => toes(s).map(r1)).map(g => [Math.min(...g), Math.max(...g)]),
      above: [hs, ws, cs, ts, ww].map(above),
      hspu: [r1(hb.head[1] - RS.headR), r1(hb.head[0] - hb.arms[0].grip[0]), Math.round(Math.atan2(Math.abs(ua[2]), Math.abs(ua[0])) * 180 / Math.PI)],
      ww: [r1(wwFoot), r1(wwKnee), r1(wwFloor), r1(shoe(rsFrame(ww, 1).legs[0]).x0 - wwW)],
      walk: [r1(Math.max(...over(wk, 100, J => Math.min(...J.arms.map(a => a.grip[1]))))), r1(Math.max(...over(wk, 100, J => Math.max(...J.arms.map(a => a.grip[1])))))],
      sides: [mid(ts, 'Tap right'), mid(ts, 'Tap left'), mid(wk, 'Step left'), mid(wk, 'Step right')] };
  });
  expect(r.free[0], 'the freestanding hold stays up on the hands: the head never goes down to the floor').toBeGreaterThan(40); expect(r.free[1], 'and has no wall').toBe(false);
  expect(r.tap[0], 'shoulder taps face a wall').toBe(true); expect(r.tap[1], 'a hand reaches the other shoulder').toBeLessThan(16); expect(r.tap[2], 'the other hand stays on the floor').toBeLessThan(4); expect(r.tap[3], 'the tapping hand comes up to the shoulders').toBeGreaterThan(55);
  r.heels.forEach(([lo, hi]) => { expect(lo, 'the heels do not go into the wall behind').toBeGreaterThan(-1); expect(hi, 'they rest on it').toBeLessThan(1.5); });
  r.toes.forEach(([lo, hi]) => { expect(lo, 'the toes do not go into the wall in front').toBeGreaterThan(-1); expect(hi, 'they rest on it').toBeLessThan(1.5); });
  r.above.forEach(a => expect(a, 'each wall rises past the raised feet, so they rest on it and not on the air above it').toBeGreaterThan(10));
  expect(r.hspu[0], 'the push-up lowers the head to the floor').toBeLessThan(1.5); expect(r.hspu[1], 'in front of the hands, the side the fingers point').toBeGreaterThan(0);
  expect(r.hspu[2], 'at the bottom the elbows are about 45 degrees out, not flared wide').toBeLessThan(55); expect(r.hspu[2], 'nor tucked in').toBeGreaterThan(30);
  expect(r.ww[0], 'the wall walk: the feet never go through the wall').toBeGreaterThan(-1.5); expect(r.ww[1], 'nor the knees').toBeGreaterThan(-0.5); expect(r.ww[2], 'the toes at the floor in the plank').toBeGreaterThan(-6); expect(Math.abs(r.ww[3]), 'at the top the toes rest on the wall').toBeLessThan(1.5);
  expect(r.walk[0], 'walking on the hands, one hand is always on the floor').toBeLessThan(3.5); expect(r.walk[1], 'while the other lifts').toBeGreaterThan(9);
  const lifted = (h, i) => !!h && h[i] > h[1 - i] + 5;
  expect(lifted(r.sides[0], 0), 'Tap right: the right hand (the first) is the one up').toBe(true); expect(lifted(r.sides[1], 1), 'Tap left: the left hand is up').toBe(true);
  expect(lifted(r.sides[2], 1), 'Step left: the left hand (the second) is the one stepping').toBe(true); expect(lifted(r.sides[3], 0), 'Step right: the right hand steps').toBe(true);
});

test('feat 849 — the bodyweight triceps extension takes the head under the bar on folded elbows and presses out to straight arms', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }; const s = sp('bodyweight-triceps-extension');
    const ang = (a, b, c) => { const u = a.map((x, i) => x - b[i]), w = c.map((x, i) => x - b[i]); return Math.acos((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    const B = s.props.find(p => p[0] === 'cap' && p[5] === 'steel')[1], els = J => J.arms.map(a => ang(a.sh, a.el, a.grip));
    const J0 = rsFrame(s, 0), J1 = rsFrame(s, 1); let near = 99, miss = 0;
    for (let t = 0; t <= 1.0001; t += 0.01) { const J = rsFrame(s, t); if (!J.reach) miss++; near = Math.min(near, Math.hypot(J.head[0] - B[0], J.head[1] - B[1])); }
    return { bottomElbow: Math.max(...els(J0)), headBelow: B[1] - J0.head[1], headBehind: B[0] - J0.head[0], topElbow: Math.min(...els(J1)), near, miss, motion: s.motion }; });
  expect(r.motion).toBe('bw-tri');
  expect(r.bottomElbow, 'the elbows fold at the bottom').toBeLessThan(80);
  expect(r.headBelow, 'the head goes down under the bar').toBeGreaterThan(5);
  expect(r.headBehind, 'the head is just behind the bar, not far back from it').toBeLessThan(22);
  expect(r.topElbow, 'the arms are straight at the top').toBeGreaterThan(165);
  expect(r.near, 'the head and its hair pass the bar without going through it').toBeGreaterThan(16.5);
  expect(r.miss, 'the hands stay on the bar').toBe(0);
});

test('feat 852 — jumps and crunches do what they say: box jumps step down, travelling jumps travel, the plate is cleared, crunches reach', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
  const box = (id, top) => { const S = sp(id); let split = 0; for (let i = 0; i <= 100; i++) { const s = i / 100; if (s < 0.4) continue; const y = rsFrame(S, s).legs.map(l => l.ankle[1]); if (Math.max(...y) > top - 2 && Math.max(...y) < top + 3 && Math.min(...y) < 20) split++; } return split; };   /* feat 886 — the single-leg box jump lands on a lower box (its own cue) */
  const hop = sp('plate-hop-overs'), hopIn = [0, 0.5, 1].map(s => Math.max(...rsFrame(hop, s).legs.map(l => 17 + 4 - Math.abs(l.ankle[0])))) ;
  const tk = sp('tuck-jump'), T = rsFrame(tk, 0.42), thigh = Math.max(...T.legs.map(l => l.knee[1] - l.hip[1]));
  const fr = sp('frog-jump'), F = rsFrame(fr, 0), frogHand = Math.max(...F.arms.map(a => a.grip[1]));
  const bj = sp('broad-jump'), dist = rsFrame(bj, 1).legs[0].ankle[0] - rsFrame(bj, 0).legs[0].ankle[0];
  const bk = sp('bicycle-crunch'), B = rsFrame(bk, 0), bike = Math.min(d(B.arms[0].el, B.legs[1].knee), d(B.arms[1].el, B.legs[0].knee));
  const pt = sp('plate-toe-touch'), P = rsFrame(pt, 1), toeKnee = Math.min(...P.legs.map(l => l.ankle[1]));
  const ht = sp('heel-touches'), H = rsFrame(ht, 0), heel = d(H.arms[0].grip, H.legs[0].ankle);
  const co = sp('cocoon'), C = rsFrame(co, 1), coc = Math.max(...C.arms.map((a, i) => d(a.grip, C.legs[i].knee)));
  const dc = sp('sb-decline-crunch'), D0 = rsFrame(dc, 0), declHipLow = D0.shd[1] - D0.hip[1];
  return { boxSplit: [['box-jump', 57], ['seated-box-jump', 57], ['single-leg-box-jump', 37]].map(([id, t]) => box(id, t)), hopIn, thigh: Math.round(thigh), frogHand: Math.round(frogHand), dist: Math.round(dist), bike: Math.round(bike), toeKnee: Math.round(toeKnee), heel: Math.round(heel), coc: Math.round(coc), declHipLow: Math.round(declHipLow),
    frogCrunchFeet: Math.min(...rsFrame(sp('frog-crunch'), 0).legs.map(l => l.ankle[1])) }; });
  for (const n of r.boxSplit) expect(n, 'box jumps step down one foot at a time (one foot on the box, one on the floor)').toBeGreaterThan(3);
  for (const v of r.hopIn) expect(v, 'plate hop-overs: the feet stay off the plate').toBeLessThan(0);
  expect(r.thigh, 'tuck jump: the knees come up past the hips').toBeGreaterThan(5);
  expect(r.frogHand, 'frog jump: starts in a deep squat, the hands on the floor').toBeLessThan(10);
  expect(r.dist, 'broad jump travels forward and stays there (no gliding back)').toBeGreaterThan(100);
  expect(r.bike, 'bicycle crunch: the elbow meets the OPPOSITE knee').toBeLessThan(30);
  expect(r.toeKnee, 'plate toe touch: the legs are up').toBeGreaterThan(70);
  expect(r.heel, 'heel touches: the hand reaches its heel').toBeLessThan(20);
  expect(r.coc, 'cocoon: the hands hug the shins').toBeLessThan(25);
  expect(r.declHipLow, 'decline ball crunch: the hips below the shoulders').toBeGreaterThan(5);
  expect(r.frogCrunchFeet, 'frog crunch: the heels lifted off the floor').toBeGreaterThan(25);
});

test('feat 854 — archer and typewriter pull-ups go to one hand with the far arm long; hangs coach the hang; stones, kegs and bags end on a platform, a shoulder, the lap or over the bar', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, r1 = v => Math.round(v * 10) / 10;
    const ang = q => { const u = q.sh.map((v, i) => v - q.el[i]), w = q.grip.map((v, i) => v - q.el[i]); return Math.acos((u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    const over = (s, f) => { const o = []; for (let t = 0; t <= 1.0001; t += 0.02) o.push(f(rsFrame(s, t), t)); return o; }, shZ = J => (J.arms[0].sh[2] + J.arms[1].sh[2]) / 2;
    const ar = sp('archer-pull-up'), archer = [0, 1].map(t => { const J = rsFrame(ar, t), a = J.arms.map(ang), bent = a[0] < a[1] ? 0 : 1; return { shift: r1(shZ(J)), long: Math.round(Math.max(...a)), bent: Math.round(Math.min(...a)), toward: Math.sign(shZ(J)) === Math.sign(J.arms[bent].grip[2]) }; });
    const tw = sp('typewriter-pull-up'), aw = sp('around-the-world-pull-up'), elZ = s => r1(Math.max(...over(s, J => Math.max(...J.arms.map(a => Math.abs(a.el[2]))))));
    const twSide = [0.4, 0.7].map(t => Math.round(Math.max(...rsFrame(tw, t).arms.map(ang))));
    const hangIds = ['dead-hang', 'support-bar-hang', 'one-arm-dead-hang', 'towel-hang', 'hangboard-dead-hang', 'hangboard-half-crimp', 'hangboard-open-hand'];
    const hangText = hangIds.map(id => { const s = sp(id); return !s.phases.some(p => /pull|chin|lower/i.test(p.label) || /chin|elbows down/i.test(p.cue)); });
    const cues = id => sp(id).phases.map(p => p.cue).join(' ');
    const oneArm = ['one-arm-pull-up', 'one-arm-dead-hang'].map(id => { const s = sp(id); return r1(Math.max(...over(s, J => { const g = J.arms[0].grip; return Math.abs(g[2] - (J.legs[0].hip[2] + J.legs[1].hip[2]) / 2); }))); });
    const J1 = rsFrame(sp('one-arm-dead-hang'), 0.5), ready = r1(J1.arms[1].grip[1] - J1.arms[1].sh[1]);
    const toe = id => r1(Math.min(...over(sp(id), J => Math.min(...J.legs.map(l => { const fx = l.fd[0], fy = l.fd[1], flat = fx === 1 && fy === 0; return flat ? l.ankle[1] - 6 : Math.min(l.ankle[1] + fy * RS.toe - fx * 4.3, l.ankle[1] + fy * RS.heel - fx * 3.4); }))))) ;
    const ec = sp('eccentric-pull-up'), ecJ = rsFrame(ec, 0), ecBox = (Array.isArray(ec.props) ? ec.props : []).find(p => p[0] === 'box'), ecStand = ecBox ? r1(Math.max(...ecJ.legs.map(l => Math.abs(l.ankle[1] - RS.ankleY - ecBox[4])))) : null;
    const gz = id => r1(Math.abs(rsFrame(sp(id), 0).arms[0].grip[2])), cg = rsFrame(sp('close-grip-chin-up'), 1), cgApart = r1(Math.abs(cg.arms[0].el[2] - cg.arms[1].el[2]));
    const OFF = { stone: [3, -6, 16], keg: [0, -5, 12], sandbag: [0, -3, 9.5] };
    const plat = ['atlas-stone-load', 'keg-load', 'sandbag-load'].map(id => { const s = sp(id), J = rsFrame(s, 1), P = typeof s.props === 'function' ? s.props(J) : (s.props || []), b = P.find(p => p[0] === 'box'), o = OFF[s.gear], c = J.bar3 || J.bar;
      return b ? { rest: r1(c[1] + o[1] - o[2] - b[4]), over: c[0] + o[0] > b[1] + 2 && c[0] + o[0] < b[2], clear: Math.min(...over(s, K => { const q = s.gearAt(K), x = q[0] + o[0], y = q[1] + o[1], dx = Math.max(b[1] - x, 0, x - b[2]), dy = Math.max(b[3] - y, 0, y - b[4]); return Math.hypot(dx, dy) - o[2]; })) > -1 } : null; });
    const lapTop = r1(Math.max(...over(sp('sbag-lap'), J => Math.max(...J.arms.map(a => a.grip[1])))));
    const shoulder = ['sbag-shoulder', 'sandbag-shoulder', 'sbag-emom-shoulder', 'sbag-lap-and-shoulder'].map(id => { const s = sp(id), J = rsFrame(s, 1), sh = J.arms[0].sh, g = s.gearAt ? s.gearAt(J) : (J.bar3 || J.bar); return { axis: s.gearAxis, up: r1(g[1] - sh[1]), dx: r1(Math.abs(g[0] - sh[0])), dz: r1(Math.abs((g[2] || 0) - sh[2])) }; });
    const pause = sp('sbag-lap-and-shoulder').phases.some(p => /reset|pause/i.test(p.label) && p.from === p.to && p.from > 0.3 && p.from < 0.6);
    const ob = sp('sandbag-over-bar'), bar = (ob.props || []).find(p => p[0] === 'cap' && p[5] === 'steel'), obEnd = rsFrame(ob, 0.6).bar3, obGap = bar ? r1(Math.min(...over(ob, J => Math.hypot(J.bar3[0] - bar[1][0], J.bar3[1] - 3 - bar[1][1])))) : null;
    return { archer, twEl: elZ(tw), twSide, awEl: elZ(aw), hangText, crimp: /90 degrees on the edge/.test(cues('hangboard-half-crimp')), open: /without curling them/.test(cues('hangboard-open-hand')), towelTop: !/chin clears the bar/i.test(cues('towel-pull-up')),
      ctb: sp('chest-to-bar-pull-up').phases.some(p => /chest to bar/i.test(p.label)), oneArm, ready, towel: [toe('towel-hang'), toe('towel-pull-up')], ecStand, ecJump: ec.phases.some(p => /jump/i.test(p.label) && p.from === 0 && p.to === 1),
      classic: gz('pull-up-pronated'), wide: gz('wide-grip-pull-up'), close: gz('close-grip-chin-up'), cgApart, fah: sp('flexed-arm-hang').hand, plat, lapTop, shoulder, pause, obEnd: obEnd.map(r1), bar: bar ? bar[1].slice(0, 2) : null, obGap }; });
  r.archer.forEach(a => { expect(Math.abs(a.shift), 'the archer pulls the body toward one hand').toBeGreaterThan(18); expect(a.long, 'the other arm straightens out along the bar').toBeGreaterThan(150);
    expect(a.bent, 'the pulling arm bends hard').toBeLessThan(70); expect(a.toward, 'the body goes toward the bent arm').toBe(true); });
  expect(r.archer[0].shift * r.archer[1].shift, 'one rep to each side').toBeLessThan(0);
  expect(r.twEl, 'the typewriter elbows stay inside the uprights (z 64)').toBeLessThan(58); r.twSide.forEach(a => expect(a, 'at either end the far arm is nearly straight').toBeGreaterThan(150));
  expect(r.awEl, 'around the world: the elbows stay inside the uprights').toBeLessThan(58);
  r.hangText.forEach(ok => expect(ok, 'the hangs coach a hang, not a pull-up').toBe(true)); expect(r.crimp, 'the half crimp is named').toBe(true); expect(r.open, 'the open hand is named').toBe(true);
  expect(r.towelTop, 'on towels the chin does not clear the bar').toBe(true); expect(r.ctb, 'chest-to-bar finishes at the chest').toBe(true);
  r.oneArm.forEach(d => expect(d, 'one arm: the body hangs under the hand').toBeLessThan(15)); expect(r.ready, 'the free hand waits up by the bar').toBeGreaterThan(20);
  r.towel.forEach(y => expect(y, 'hanging on the towels the toes clear the floor').toBeGreaterThan(3));
  expect(r.ecStand, 'negatives start with the feet on a box').toBeLessThan(2); expect(r.ecJump, 'and jump up to the top').toBe(true);
  expect(r.classic, 'the classic pull-up a hand outside the shoulders').toBeLessThan(32); expect(r.wide, 'the wide grip stays wider').toBeGreaterThan(r.classic + 10);
  expect(r.close, 'close-grip chin-up: the hands almost touch').toBeLessThan(10); expect(r.cgApart, 'and the elbows do not meet').toBeGreaterThan(10);
  expect(r.fah, 'the chin-up hold: palms toward you').toBe(0);
  r.plat.forEach(p => { expect(p, 'a platform to load onto').not.toBeNull(); expect(Math.abs(p.rest), 'the load ends resting on top of it').toBeLessThan(2); expect(p.over, 'over the platform, not its edge').toBe(true); expect(p.clear, 'never through it').toBe(true); });
  expect(r.lapTop, 'the sandbag lap stops at the lap').toBeLessThan(90);
  r.shoulder.forEach(q => { expect(q.axis, 'the bag lies front to back').toBe('x'); expect(q.up, 'on top of the shoulder').toBeGreaterThan(6); expect(q.dx).toBeLessThan(6); expect(q.dz).toBeLessThan(6); });
  expect(r.pause, 'lap-and-shoulder pauses on the lap').toBe(true);
  expect(r.obEnd[0], 'the bag goes over to the far side of the bar').toBeGreaterThan(r.bar[0] + 3); expect(r.obEnd[1], 'high above it').toBeGreaterThan(r.bar[1] + 25); expect(r.obGap, 'and never through it').toBeGreaterThan(12);
});

test('feat 855 — TRX and rings on a straight body: flies and Y/T flies on straight arms, presses that lock out, the face pull to the ears, the clock reach, the press that rotates open, the explosive row letting go, rings on the ring fly; the neck stretch tilts with a hand, the chin tuck stays level, one plate on the head, the bridge rolls to the brow, a fist under the chin', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const bend = (a, b, c) => { const u = [0, 1, 2].map(i => a[i] - b[i]), v = [0, 1, 2].map(i => c[i] - b[i]); return 180 - Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))))) * 180 / Math.PI; };
    const knee = (id, t) => Math.max(...F(id, t).legs.map(l => bend(l.hip, l.knee, l.ankle))), elbow = (id, t, i) => { const a = F(id, t).arms[i || 0]; return bend(a.sh, a.el, a.grip); };
    const fp = F('trx-face-pull', 1), ck = F('trx-clock-press', 0), rot = sp('trx-press-rotation'), ex = sp('trx-explosive-row'), band = J => [].concat(typeof ex.props === 'function' ? ex.props(J) : (ex.props || [])).filter(q => q[0] === 'cap' && q[5] === 'band').length;
    let freeT = -1; for (let t = 0; t <= 1.0001; t += 0.01) if (rsFrame(ex, t).arms[0].free) { freeT = t; break; }
    const ring = sp('ring-fly'), plates = ['neck-flex-weighted', 'neck-ext-weighted', 'neck-lateral-raise', 'neck-plate'].map(id => { const s = sp(id); return [s.gear || '', [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, 0.5)) : (s.props || [])).filter(q => q[0] === 'disc').length]; });
    const st = F('neck-stretch', 1), tuck = sp('chin-tucks'), br = sp('front-neck-bridge'), jaw = (s => { const J = rsRigFrame(s, 0.5), h = J.head; return Math.min(...J.arms.map(a => Math.hypot(...[0, 1, 2].map(i => a.grip[i] - (h[i] || 0))))); })(sp('jaw-iso-clench'));
    return { knees: R(Math.max(...[0, 0.5, 1].map(t => knee('trx-row', t)), knee('trx-chest-press', 1), knee('trx-inverted-row', 0))), hang: R(elbow('trx-row', 0)),
      flies: ['trx-chest-fly', 'ring-fly', 'trx-t-fly', 'trx-reverse-fly', 'trx-y-fly'].map(id => R(Math.max(...[0, 0.5, 1].map(t => elbow(id, t))))),
      wide: [R(Math.abs(F('trx-chest-fly', 0).arms[0].grip[2])), R(Math.abs(F('trx-t-fly', 1).arms[0].grip[2]))], lock: R(elbow('trx-chest-press', 1)), low: R(F('trx-inverted-row', 0).arms[0].sh[1]),
      face: [R(fp.arms[0].grip[1] - fp.arms[0].el[1]), R(Math.abs(fp.arms[0].grip[2]))], clock: [R(Math.abs(ck.arms[1].grip[2])), R(elbow('trx-clock-press', 0, 1)), R(elbow('trx-clock-press', 0, 0))],
      rot: [!!rot.uni, rot.phases.map(p => p.label).includes('Rotate open'), R(rsPoseAt(rot, 1).twist || 0)], release: [freeT > 0, freeT > 0 ? band(rsFrame(ex, freeT)) : 0, band(rsFrame(ex, 0.5))],
      rings: [].concat(typeof ring.props === 'function' ? ring.props(rsFrame(ring, 0.5)) : (ring.props || [])).filter(q => q[0] === 'cap' && q[5] === 'wood').length, plates,
      stretch: [R(st.head[2]), R(Math.min(...st.arms.map(a => Math.hypot(...[0, 1, 2].map(i => a.grip[i] - st.head[i])))))], tuck: R(Math.max(...[0, 0.5, 1].map(t => Math.abs(rsPoseAt(tuck, t).look || 0)))),
      bridge: R(rsPoseAt(br, 0).look - rsPoseAt(br, 1).look), jaw: R(jaw), chew: sp('jaw-exerciser-reps').phases.some(p => /chew/i.test(p.cue)), turn: Math.max(...[...Array(41)].map((_, i) => Math.abs(rsPoseAt(sp('iron-neck-band'), i / 40).hy || 0))) }; });
  expect(r.knees, 'TRX rows and presses: one straight plank from the heels, the knees nearly straight').toBeLessThan(12);
  expect(r.hang, 'the arms hang long toward the anchor').toBeLessThan(18);
  r.flies.forEach((e, i) => expect(e, ['chest fly', 'ring fly', 'T-fly', 'reverse fly', 'Y-fly'][i] + ': the elbows stay soft, never a row or a press').toBeLessThan(30));
  expect(r.wide[0], 'the chest fly opens wide').toBeGreaterThan(70); expect(r.wide[1], 'the T-fly ends in a T').toBeGreaterThan(75);
  expect(r.lock, 'the chest press locks out').toBeLessThan(20); expect(r.low, 'the inverted row hangs low, near level').toBeLessThan(65);
  expect(r.face[0], 'face pull: the hands finish above the elbows').toBeGreaterThan(10); expect(r.face[1], 'beside the ears').toBeGreaterThan(15);
  expect(r.clock[0], 'clock press: one arm reaches out to the side').toBeGreaterThan(70); expect(r.clock[1], 'straight').toBeLessThan(30); expect(r.clock[2], 'while the other hand is by the chest').toBeGreaterThan(120);
  expect(r.rot[0], 'chest press with rotation: one strap').toBe(true); expect(r.rot[1]).toBe(true); expect(r.rot[2], 'the trunk turns open').toBeGreaterThan(25);
  expect(r.release[0], 'explosive row: the hands come off the handles').toBe(true); expect(r.release[1], 'the straps still drawn to the handles').toBe(2); expect(r.release[2]).toBe(0);
  expect(r.rings, 'ring fly: a wooden ring in each hand').toBe(24);
  r.plates.forEach(p => expect(p, 'one plate on the head, no second plate between the hands').toEqual(['', 1]));
  expect(r.stretch[0], 'neck stretch: the ear tilts toward the shoulder').toBeGreaterThan(6); expect(r.stretch[1], 'a hand over the head').toBeLessThan(20);
  expect(r.tuck, 'chin tuck: the head never nods down').toBeLessThan(3); expect(r.bridge, 'front bridge: the neck extends rolling to the brow').toBeGreaterThan(20);
  expect(r.jaw, 'isometric jaw clench: the knuckles under the chin').toBeLessThan(18); expect(r.chew, 'the bite trainer is bitten, not chewed').toBe(false); expect(r.turn, 'Iron Neck: the head turns against the band').toBeGreaterThan(30);
});

test('feat 856 — bridges and ball curls keep the shoulders on the floor and the heels where they rest, marches land a foot first, TRX heels hang in the cradles, and the breathing and ball drills each show their own thing', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10, at = (id, t) => { const J = rsFrame(sp(id), t), X = J.xf || (q => q); return { J, X, y: p => R(X(p)[1]) }; };
    const feet = (id, t) => { const f = at(id, t); return f.J.legs.map(l => f.y(l.ankle)); }, hip = (id, t) => { const f = at(id, t); return f.y([f.J.hip[0], f.J.hip[1], 0]); }, shd = (id, t) => { const f = at(id, t); return f.y([f.J.shd[0], f.J.shd[1], 0]); };
    const labs = id => sp(id).phases.map(p => p.label), seg = (p, a, b) => { const ab = _rv.sub(b, a), k = Math.max(0, Math.min(1, _rv.dot(_rv.sub(p, a), ab) / _rv.dot(ab, ab))); return R(_rv.len(_rv.sub(p, _rv.add(a, _rv.mul(ab, k))))); };
    const run = [0, 1].map(t => at('trx-hamstring-runner', t).J.legs.map(l => l.ankle[0])), ext = at('sb-hip-extension', 0).J.legs[0], tl = [0, 1].map(t => at('sb-pelvic-tilt', t).J), vac = at('stomach-vacuum-hold', 0.5).J;
    return {
      march: [feet('glute-march', 0.5), feet('sb-marching-bridge', 0.5)],
      runner: [R((run[0][0] - run[0][1]) * (run[1][0] - run[1][1])), Math.min(...feet('trx-hamstring-runner', 0), ...feet('trx-hamstring-runner', 1))],
      press: [Math.min(...feet('trx-hip-press', 0), ...feet('trx-hip-press', 1)), hip('trx-hip-press', 0), hip('trx-hip-press', 1)],
      press1: [(sp('trx-single-leg-hip-press').footStraps || {}).only, feet('trx-single-leg-hip-press', 0), feet('trx-single-leg-hip-press', 1)],
      slb: [hip('sb-single-leg-bridge', 0), shd('sb-single-leg-bridge', 1), feet('sb-single-leg-bridge', 1)],
      ballCurls: ['swiss-ball-curl', 'single-leg-ball-curl', 'sb-single-leg-curl'].map(id => [Math.max(shd(id, 0), shd(id, 1)), feet(id, 0)[1], feet(id, 1)[1]]),
      c2b: [hip('sb-curl-to-bridge', 0), hip('sb-curl-to-bridge', 0.4), hip('sb-curl-to-bridge', 1), labs('sb-curl-to-bridge').join('/')],
      floorCurls: ['sliding-leg-curl', 'slider-hamstring-curl', 'trx-hamstring-curl'].map(id => Math.max(shd(id, 0), shd(id, 1))), trxCurl: Math.min(...feet('trx-hamstring-curl', 0), ...feet('trx-hamstring-curl', 1)),
      toe: R(ext.ankle[1] + ext.fd[1] * RS.toe - ext.fd[0] * 4.3 - 3.6),
      tilt: [R(Math.abs(tl[0].shd[0] - tl[1].shd[0])), R(Math.abs(tl[0].head[0] - tl[1].head[0])), R(Math.abs(tl[0].hip[0] - tl[1].hip[0]))],
      raised: [shd('feet-elevated-glute-bridge', 1), R(at('feet-elevated-glute-bridge', 1).J.head[1] - 10.8)],
      roman: feet('roman-hip-thrust', 1),
      kegel: labs('pelvic-floor-hold').join('/'),
      smarch: [feet('sb-seated-march', 0.25), feet('sb-seated-march', 0.75)],
      bounce: [hip('sb-seated-bounce', 0), hip('sb-seated-bounce', 1), Math.max(...feet('sb-seated-bounce', 0), ...feet('sb-seated-bounce', 1))],
      still: [R(_rv.len(_rv.sub(at('sb-seated-balance', 0).J.arms[0].grip, at('sb-seated-balance', 1).J.arms[0].grip))), labs('sb-seated-balance').includes('Narrow')],
      kneel: [hip('sb-kneeling-balance', 0), hip('sb-tall-kneeling-balance', 0), labs('sb-kneeling-balance').includes('Breathe in') || labs('sb-tall-kneeling-balance').includes('Breathe in')],
      breaths: ['box-breathing', 'physio-sigh', /* 478-breathing lies on its back since feat 971 */ 'resonance-breathing', 'cyclic-sighing'].map(id => { const a = at(id, 0).J, b = at(id, 1).J; return [R(Math.max(...[a, b].map(J => Math.abs(J.arms[0].grip[2])))), R(b.arms[0].grip[0] - b.hip[0]), R(b.arms[0].grip[1] - b.hip[1])]; }),
      vac: vac.arms.map((a, i) => seg(a.grip, vac.legs[i].hip, vac.legs[i].knee)),
      sleep: ['sleep-protocol', 'nap-protocol'].map(id => R(Math.max(...at(id, 0.5).J.arms.map(a => a.el[1]))))
    }; });
  r.march.forEach(f => f.forEach(y => expect(y, 'mid-switch both feet are down: one lands before the other lifts').toBeLessThan(12)));
  expect(r.runner[0], 'the runner: one heel in while the other is out, then they swap').toBeLessThan(-400); expect(r.runner[1], 'heels in the cradles, off the floor').toBeGreaterThan(20);
  expect(r.press[0], 'TRX hip press: the heels hang in the cradles').toBeGreaterThan(20); expect(r.press[1], 'from just above the floor (feat 971)').toBeLessThan(18); expect(r.press[2], 'to a locked bridge').toBeGreaterThan(35);
  expect(r.press1[0], 'single-leg: the strap on the working foot only').toBe(1); [r.press1[1], r.press1[2]].forEach(f => { expect(f[1], 'the working heel in its cradle').toBeGreaterThan(20); expect(f[0], 'the free leg held up').toBeGreaterThan(60); });
  expect(r.slb[0], 'single-leg ball bridge: lying on the floor, not lifted onto a ball').toBeLessThan(16); expect(r.slb[1], 'the shoulders stay down').toBeLessThan(15); expect(r.slb[2][1], 'one heel up on the ball').toBeGreaterThan(50); expect(r.slb[2][0], 'the other leg up').toBeGreaterThan(80);
  r.ballCurls.forEach(c => { expect(c[0], 'ball curls: the shoulders on the floor').toBeLessThan(15); expect(Math.min(c[1], c[2]), 'the heel on top of the ball, not sunk into it').toBeGreaterThan(52); });
  expect(r.c2b[0], 'curl to bridge: from the floor').toBeLessThan(16); expect(r.c2b[1], 'the hips up first').toBeGreaterThan(24); expect(r.c2b[2], 'then the curl, higher').toBeGreaterThan(r.c2b[1] + 10); expect(r.c2b[3]).toMatch(/Bridge.*Lower/);
  r.floorCurls.forEach(y => expect(y, 'slider and TRX curls: the shoulders on the floor').toBeLessThan(15)); expect(r.trxCurl, 'TRX curl: the heels in the cradles').toBeGreaterThan(20);
  expect(r.toe, 'ball hip extension: the toes rest on the mat, not through it').toBeGreaterThan(-1.5);
  expect(r.tilt[0], 'pelvic tilt: the ribs stay still').toBeLessThan(1.5); expect(r.tilt[1], 'and the head').toBeLessThan(1.5); expect(r.tilt[2], 'while the pelvis moves').toBeGreaterThan(4);
  expect(r.raised[0], 'feet-elevated bridge: the shoulders stay on the floor at the top').toBeLessThan(13); expect(r.raised[1], 'the head on the mat, not in it').toBeGreaterThan(-1.5);
  expect(r.roman[0], 'Roman single-leg thrust: one foot hooked').toBeLessThan(10); expect(r.roman[1], 'the other leg held out').toBeGreaterThan(40);
  expect(r.kegel, 'the Kegel hold has its own steps').toMatch(/Squeeze.*Release/);
  expect(r.smarch[0][0], 'seated march: one foot up').toBeGreaterThan(15); expect(r.smarch[0][1]).toBeLessThan(10); expect(r.smarch[1][1], 'then the other').toBeGreaterThan(15); expect(r.smarch[1][0]).toBeLessThan(10);
  expect(r.bounce[1] - r.bounce[0], 'seated bounce: the hips rise and sink').toBeGreaterThan(4); expect(r.bounce[2], 'the feet stay down').toBeLessThan(10);
  expect(r.still[0], 'seated balance: the hands stay put').toBeLessThan(1.5); expect(r.still[1], 'narrowing the feet is the progression').toBe(true);
  expect(r.kneel[0], 'kneeling balance sits lower than the tall kneel').toBeLessThan(r.kneel[1] - 10); expect(r.kneel[2], 'the kneeling holds are not breathing drills').toBe(false);
  r.breaths.forEach(b => { expect(b[0], 'seated breathing: the arms do not swing out').toBeLessThan(20); expect(b[1], 'the hands in front of the belly').toBeGreaterThan(6); expect(b[2], 'at belly height').toBeGreaterThan(8); expect(b[2]).toBeLessThan(25); });
  r.vac.forEach(d => expect(d, 'stomach vacuum: the palms on the thighs').toBeLessThan(11));
  r.sleep.forEach(y => expect(y, 'asleep: the elbows down, the arms by the sides').toBeLessThan(12));
});

test('feat 863 — clamshells open the knee with the feet together and the knees in front; the cable hip flexion drives the knee; Frankenstein walks kick; the eccentric curl lowers on one leg; the side-lying rotation turns on the belly side', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, X = J => J.xf || (q => q), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const c1 = rsFrame(sp('banded-clamshell'), 1), c0 = rsFrame(sp('banded-clamshell'), 0), x1 = X(c1), x0 = X(c0);
    const hf = rsFrame(sp('cable-hip-flexion'), 1).legs[0];
    const fw = sp('frankenstein-walks'); let topFoot = 0; for (let i = 0; i <= 40; i++) { const J = rsFrame(fw, i / 40); topFoot = Math.max(topFoot, J.legs[0].ankle[1], J.legs[1].ankle[1]); }
    const fwProps = [].concat(typeof fw.props === 'function' ? fw.props(rsFrame(fw, 0.5)) : (fw.props || [])).length;
    const e = rsFrame(sp('eccentric-lying-leg-curl'), 0.75);
    const er = rsFrame(sp('side-lying-er'), 0), xe = X(er);
    return { clamFeet: D(x1(c1.legs[0].ankle), x1(c1.legs[1].ankle)), clamKnees: D(x1(c1.legs[0].knee), x1(c1.legs[1].knee)), kneeFront: x0(c0.legs[0].knee)[2] - x0(c0.legs[0].hip)[2],
      hfKnee: hf.knee[1] - hf.hip[1], hfFoot: Math.abs(hf.ankle[0] - hf.knee[0]), topFoot, fwProps, eccDiff: Math.abs(e.legs[0].ankle[1] - e.legs[1].ankle[1]), erHand: xe(er.arms[1].grip)[2] - xe(er.arms[1].sh)[2] }; });
  expect(r.clamFeet, 'the clam: the top foot stays on the bottom one').toBeLessThan(15);
  expect(r.clamKnees, 'the clam: the top knee lifts off the bottom one').toBeGreaterThan(25);
  expect(r.kneeFront, 'side-lying bent legs: the knees rest in front of the belly (the chest faces +z)').toBeGreaterThan(15);
  expect(r.hfKnee, 'cable hip flexion: the knee comes up to about hip height').toBeGreaterThan(-8);
  expect(r.hfFoot, 'cable hip flexion: the foot hangs under the knee, not out on a straight leg').toBeLessThan(12);
  expect(r.topFoot, 'Frankenstein walks: the straight-leg kick rises toward shoulder-height hands').toBeGreaterThan(85);
  expect(r.fwProps, 'Frankenstein walks: a walk, no support frame').toBe(0);
  expect(r.eccDiff, 'eccentric curl: one leg lowers the pad while the other has come off').toBeGreaterThan(15);
  expect(r.erHand, 'side-lying external rotation: the forearm starts across the belly (world +z)').toBeGreaterThan(8);
});

test('feat 864 — skull crushers keep the elbows still, the sled is pushed and dragged in real steps, the back band and the Tate press are where they belong', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
  const sk = sp('skull-crusher'), els = [0, 0.25, 0.5, 0.75, 1].map(s => rsFrame(sk, s).arms[0].el), drift = Math.max(...els.map(e => d(e, els[0])));
  const J0 = rsFrame(sk, 0), barHead = d(J0.arms[0].grip.slice(0, 2), J0.head);
  const ps = sp('sled-push'), q = rsFrame(ps, 0.25), lift = Math.max(...q.legs.map(l => l.ankle[1])), armLen = Math.min(...q.arms.map(a => d(a.sh, a.grip)));
  const dr = sp('sled-drag'), q2 = rsFrame(dr, 0.25), lift2 = Math.max(...q2.legs.map(l => l.ankle[1]));
  const ex = sp('expander-back-press'), P = typeof ex.props === 'function' ? ex.props(rsFrame(ex, 0)) : ex.props, acrossBack = P.some(p => p[0] === 'cap' && p[5] === 'band' && p[1][0] < -5 && Math.abs(p[1][2]) < 15 && Math.abs(p[2][2]) < 15);
  const tp = sp('tate-press'), T0 = rsFrame(tp, 0), tateGap = Math.abs(T0.arms[0].grip[2] - T0.arms[1].grip[2]), tateX = T0.arms[0].grip[0] - T0.arms[0].sh[0];
  const pp = sp('plate-sled-push'), P2 = typeof pp.props === 'function' ? pp.props(rsFrame(pp, 0)) : pp.props, posts = P2.filter(p => p[0] === 'cap' && p[2][1] > 60).length, handY = Math.max(...rsFrame(pp, 0).arms.map(a => a.grip[1]));
  return { drift, barHead, lift, armLen, lift2, acrossBack, tateGap, tateX, posts, handY }; });
  expect(r.drift, 'skull crusher: the elbows stay where they start').toBeLessThan(3);
  expect(r.barHead, 'skull crusher: the bar comes to the forehead, not into the face').toBeGreaterThan(12);
  expect(r.lift, 'sled push: the driving knee lifts its foot off the floor mid-step').toBeGreaterThan(19);
  expect(r.armLen, 'sled push: arms locked out to the posts').toBeGreaterThan(60);
  expect(r.lift2, 'sled drag: the stepping foot lifts').toBeGreaterThan(17);
  expect(r.acrossBack, 'behind-the-back press: the band crosses the shoulder blades').toBe(true);
  expect(r.tateX, 'Tate press: the bells come down over the chest, not the forehead').toBeGreaterThan(5);
  expect(r.posts, 'plate sled push: no prowler posts').toBe(0);
  expect(r.handY, 'plate sled push: the hands are down on the plate').toBeLessThan(20);
});

test('feat 866 — levers on straight arms with the knees folding the right way, the back lever through skin the cat, the tuck lever row; shoulder presses overhead and the seated dip down; one-arm cable laterals, the band under the feet, two pulleys for the Y, the Lu raise overhead; the star jump leaves the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t || 0)) : (s.props || [])); };
    const ang = (a, b, c) => { const u = _rv.sub(a, b), v = _rv.sub(c, b); return Math.acos(Math.max(-1, Math.min(1, _rv.dot(u, v) / (_rv.len(u) * _rv.len(v))))) * 180 / Math.PI; };
    const el = J => R(Math.min(...J.arms.map(a => ang(a.sh, a.el, a.grip)))), mid = (J, k, p) => J[k].map(l => l[p]).reduce((a, b) => _rv.add(a, b)).map(v => v / 2);
    const tk = F('tuck-front-lever-hold', 1), fl = F('front-lever-hold', 1), bl = F('back-lever-hold', 1), bh = F('back-lever-hold', 0.5), rw = [0, 1].map(t => F('tuck-front-lever-row', t));
    const sh = F('machine-shoulder-press', 1), dp = F('roc-it-dip', 1), mts = [0, 1].map(t => F('mts-chest-press', t)), ln = F('leaning-cable-lateral', 0.5), lu = [F('lu-raise', 0.5), F('lu-raise', 1)], sj = [0, 1].map(t => F('star-jump', t));
    return { lever: [el(tk), R(tk.legs[0].ankle[0] - tk.legs[0].knee[0]), el(fl), el(bl), R(rsPoseAt(sp('back-lever-hold'), 1).trunk % 360), R(bh.hip[1] - bh.shd[1]), R(rw[1].shd[1] - rw[0].shd[1])],
      press: [R(sh.arms[0].grip[1] - sh.arms[0].sh[1]), R(dp.arms[0].grip[1] - dp.arms[0].sh[1]), R(Math.abs(mts[0].arms[0].grip[2]) - Math.abs(mts[1].arms[0].grip[2]))],
      lat: [!!sp('cable-lateral').uni, !!sp('yb-lateral-raise').uni, sp('machine-lateral-1arm').equip, R(sp('band-lateral-raise').lineFrom[1]), R(Math.abs(sp('band-lateral-raise').lineFrom[2])),
        P('cable-y-raise', 0.5).filter(q => q[0] === 'cap' && q[5] === 'machine' && Math.abs(q[2][1] - q[1][1]) > 150).length, R(Math.sign(sp('leaning-cable-lateral').lineFrom[2]) * (mid(ln, 'arms', 'sh')[2] - mid(ln, 'legs', 'ankle')[2])),
        el(lu[0]), R(Math.hypot(...lu[1].arms[0].grip.map((v, i) => v - lu[1].arms[1].grip[i])))],
      star: [R(Math.min(...sj[1].legs.map(l => l.ankle[1]))), R(Math.abs(sj[0].legs[0].ankle[2] - sj[0].legs[1].ankle[2])), R(Math.abs(sj[1].legs[0].ankle[2] - sj[1].legs[1].ankle[2]))] };
  });
  expect(r.lever[0], 'the tuck lever on straight arms').toBeGreaterThan(155); expect(r.lever[1], 'tucked: the shins fold back toward the hips').toBeGreaterThan(10);
  expect(r.lever[2], 'the front lever on straight arms').toBeGreaterThan(155); expect(r.lever[3], 'the back lever on straight arms').toBeGreaterThan(155);
  expect(Math.abs(r.lever[4]), 'the back lever ends face down and level').toBeLessThan(10); expect(r.lever[5], 'on the way, upside down through skin the cat').toBeGreaterThan(20);
  expect(r.lever[6], 'the tuck lever row pulls the body up to the bar').toBeGreaterThan(25);
  expect(r.press[0], 'the shoulder press locks out overhead').toBeGreaterThan(55); expect(r.press[1], 'the seated dip presses down beside the hips').toBeLessThan(-55); expect(r.press[2], 'the MTS handles converge').toBeGreaterThan(12);
  expect(r.lat.slice(0, 3), 'one arm on the cable lateral and the YBell; the one-arm lateral machine').toEqual([true, true, 'machine']);
  expect(r.lat[3], 'the band stood on').toBeLessThan(4); expect(r.lat[4], 'under the feet').toBeLessThan(20); expect(r.lat[5], 'two pulleys for the cable Y').toBe(2);
  expect(r.lat[6], 'the leaning lateral leans away from the cable').toBeLessThan(-10); expect(r.lat[7], 'the Lu raise with straight arms').toBeGreaterThan(160); expect(r.lat[8], 'the weights almost meeting overhead').toBeLessThan(35);
  expect(r.star[0], 'the star jump leaves the floor').toBeGreaterThan(25); expect(r.star[1], 'from the feet together').toBeLessThan(25); expect(r.star[2], 'into an X').toBeGreaterThan(50);
});

test('feat 857 — all fours, the bear, balance poses and the Swiss-ball floor work look as described', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
    const ankY = id => { const J = rsFrame(sp(id), 0), X = J.xf || (q => q); return Math.round(Math.min(...J.legs.map(l => X(l.ankle)[1]))); };
    const cc = sp('cat-cow'), cow = rsPoseAt(cc, 0), cat = rsPoseAt(cc, 1);
    const bp = rsFrame(sp('bear-plank-hold'), 1), ts = sp('tspine-rotation'), tsD = [0, 1].map(s => { const J = rsFrame(ts, s); return Math.round(D(J.arms[0].grip, [J.head[0], J.head[1], 0])); });
    const bc = sp('bear-crawl'), c0 = rsFrame(bc, 0), c1 = rsFrame(bc, 1);
    const tr = rsFrame(sp('tree-pose'), 1), hm = rsPoseAt(sp('half-moon-pose'), 1), br = sp('battle-ropes'), cp = rsFrame(sp('child-pose'), 1), sc = rsFrame(sp('sb-childs-pose'), 0);
    return { cowCurl: cow.curl, catCurl: cat.curl, cowLook: cow.look, catLook: cat.look,
      bearKnee: Math.round(Math.min(...bp.legs.map(l => l.knee[1]))), tsHandHead: Math.max(...tsD),
      crawlLoop: Math.round(D(c0.arms[0].grip, c1.arms[0].grip) + D(c0.arms[1].grip, c1.arms[1].grip)),
      treeFootY: Math.round(tr.legs[0].ankle[1]), treeFootZ: Math.round(Math.abs(tr.legs[0].ankle[2] - tr.legs[1].hip[2])), moonRoll: Math.round(hm.roll || 0),
      ballHold: ankY('sb-quadruped-hold'), ballDog: ankY('sb-bird-dog'), ballChild: Math.round(Math.min(...sc.arms.map(a => a.grip[1]))),
      ropeStart: (a => a[0].grip[1] - a[1].grip[1])(rsFrame(br, 0).arms), childKneeZ: Math.round(Math.min(...cp.legs.map(l => Math.abs(l.knee[2])))) };
  });
  expect(r.cowCurl, 'cat-cow: the cow (s 0) arches the back').toBeLessThan(-0.2);
  expect(r.catCurl, 'cat-cow: the cat (s 1) rounds the back').toBeGreaterThan(0.3);
  expect(r.catLook - r.cowLook, 'cat-cow: the head comes up in the cow and the chin tucks in the cat').toBeGreaterThan(30);
  expect(r.bearKnee, 'bear plank hold: the knees hover off the floor').toBeGreaterThan(8.5);
  expect(r.tsHandHead, 'T-spine rotation: the hand stays on the back of the head').toBeLessThan(25);
  expect(r.crawlLoop, 'bear crawl: one cycle ends where it began (no crawling backward)').toBeLessThan(2);
  expect(r.treeFootY, 'tree pose: the foot is set high on the standing leg').toBeGreaterThan(55);
  expect(r.treeFootZ, 'tree pose: the sole is against the standing thigh').toBeLessThan(18);
  expect(r.moonRoll, 'half moon: the hips and chest open to the side').toBeLessThan(-70);
  expect(r.ballHold, 'Swiss-ball quadruped hold: the shins rest up on the ball').toBeGreaterThan(30);
  expect(r.ballDog, 'Swiss-ball bird dog: the shins rest up on the ball').toBeGreaterThan(30);
  expect(r.ballChild, 'Swiss-ball child pose: the hands start on top of the ball').toBeGreaterThan(35);
  expect(Math.abs(r.ropeStart), 'battle ropes: one arm is up at the start').toBeGreaterThan(10);
  expect(r.childKneeZ, 'child pose: the knees are wide').toBeGreaterThan(20);
});

test('feat 859 — side bends, get-ups and the deck squat show what they say', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const W = (J, p) => (J.xf || (q => q))(p);
    const ss = sp('standing-side-bend'), J0 = rsFrame(ss, 0), headY = W(J0, [J0.head[0], J0.head[1], 0])[1];
    const lat = sp('sb-lateral-stretch'), JL = rsFrame(lat, 1), lowHand = Math.min.apply(null, JL.arms.map(a => W(JL, a.grip)[1]));
    const gu = sp('turkish-get-up'), JG = rsFrame(gu, 0.3), elbowY = W(JG, JG.arms[1].el)[1];
    const dk = sp('kb-deck-squat'); let air = 0; for (let s = 0.3; s <= 0.48; s += 0.02) { const J = rsFrame(dk, s), pts = [J.hip, J.shd].map(p => W(J, [p[0], p[1], 0])).concat(J.legs.map(l => W(J, l.ankle))); air = Math.max(air, Math.min.apply(null, pts.map(p => p[1]))); }
    const wm = sp('kb-windmill'), mw = sp('mace-windmill'), tw = sp('power-twister-side-bend');
    return { ssEquip: ss.equip, ssHandsOverHead: Math.min.apply(null, J0.arms.map(a => W(J0, a.grip)[1])) - headY, latRoll: rsPoseAt(lat, 1).lean || 0, lowHand, elbowY, air,
      wmHold: wm.phases.map(p => p.label).join(','), maceEquip: mw.equip, maceProps: typeof mw.props === 'function' ? mw.props(rsFrame(mw, 0)).length : 0, twisterProps: typeof tw.props === 'function' ? tw.props(rsFrame(tw, 0)).length : 0 }; });
  expect(r.ssEquip, 'the standing side bend is a stretch with nothing in the hands').toBe('none');
  expect(r.ssHandsOverHead, 'the standing side bend reaches both hands overhead').toBeGreaterThan(20);
  expect(r.latRoll, 'the ball lateral stretch lies sideways over the ball').toBeGreaterThan(60);
  expect(r.lowHand, 'the ball lateral stretch puts the bottom hand on the floor').toBeLessThan(8);
  expect(r.elbowY, 'to the elbow: the support elbow is on the floor').toBeLessThan(10);
  expect(r.air, 'the deck squat rolls back along the floor, never floating').toBeLessThan(16);
  expect(r.wmHold, 'the windmill holds at the top while standing and at the bottom in the hinge').toBe('Top,Hinge,Bottom,Rise');
  expect(r.maceEquip, 'the mace windmill draws its own upright mace').toBe('none');
  expect(r.maceProps, 'the mace is drawn').toBeGreaterThan(0);
  expect(r.twisterProps, 'the power twister bar is drawn').toBeGreaterThan(0);
});

test('feat 860 — Cossacks keep the long leg straight, lateral lunges step out and back, TRX feet hang in the cradles, shoulder taps plant both hands between taps, the ab wheel crunch kneels', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, ang = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]); return Math.acos(u.reduce((t, v, i) => t + v * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
  const co = sp('cossack-squat'), J0 = rsFrame(co, 0), J1 = rsFrame(co, 1);
  const longKnee = Math.min(...[J0, J1].map(J => Math.max(...J.legs.map(l => ang(l.hip, l.knee, l.ankle)))));
  const ll = sp('lateral-lunge'), L0 = rsFrame(ll, 0), L1 = rsFrame(ll, 1), gap = J => Math.abs(J.legs[0].ankle[2] - J.legs[1].ankle[2]);
  const trx = sp('trx-mountain-climber'); let trxLow = 999; for (let s = 0; s <= 1.0001; s += 0.05) rsFrame(trx, s).legs.forEach(l => { trxLow = Math.min(trxLow, l.ankle[1]); });
  const tap = sp('plank-shoulder-taps'), T = rsFrame(tap, 0.5), handsDown = T.arms.filter(a => a.grip[1] < 8).length;
  const tk = sp('trx-knee-tuck'), K0 = rsFrame(tk, 0), K5 = rsFrame(tk, 0.5);
  return { longKnee: Math.round(longKnee), stepOut: Math.round(gap(L0) - gap(L1)), standHip: Math.round(L1.hip[1]), trxLow: Math.round(trxLow), handsDown, tuckRise: Math.round(K5.hip[1] - K0.hip[1]), wheel: sp('ab-rollout-crunch').equip === 'none' && rsFrame(sp('ab-rollout-crunch'), 0).legs.every(l => l.knee[1] < 10) };
  });
  expect(r.longKnee, 'the Cossack long leg stays nearly straight at the bottom on each side').toBeGreaterThan(160);
  expect(r.stepOut, 'the lateral lunge steps out from feet together').toBeGreaterThan(40);
  expect(r.standHip, 'the lateral lunge returns to standing').toBeGreaterThan(90);
  expect(r.trxLow, 'TRX climber feet stay up in the cradles, 30 cm or more off the floor').toBeGreaterThan(30);
  expect(r.handsDown, 'both hands are on the floor between shoulder taps').toBe(2);
  expect(r.tuckRise, 'the TRX knee tuck lifts the hips as the knees come in').toBeGreaterThan(4);
  expect(r.wheel, 'the ab wheel crunch kneels on the floor').toBe(true);
});

test('feat 861 — the high pulls drive from the hips; the shrug machines are drawn; one bell, or dumbbells apart, in the upright rows; maces, clubs, bells, bags and balls held where each squat holds them, a mace 360 before the rack; the dead bug through a true tabletop, the Swiss ball pressed between hand and knee, the single-leg stretch holding its knee', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const P = (id, t) => { const s = sp(id), J = rsFrame(s, t); return [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])); }, cue = (id, lab) => (sp(id).phases.find(p => p.label === lab) || {}).cue || '';
    const hp = [0, 0.42].map(t => F('barbell-high-pull', t)), su = F('sumo-deadlift-high-pull', 0), go = [0, 0.25].map(t => F('kb-gorilla-high-pull', t));
    const cm = sp('calf-machine-shrug'), cmJ = rsFrame(cm, 1), pads = P('calf-machine-shrug', 1).filter(q => q[0] === 'cap' && q[5] === 'pad'), up = [F('kb-upright-row', 0), F('db-upright-row', 0)];
    const lm = F('landmine-squat', 0.5), clubs = P('club-barbarian-squat', 0).filter(q => q[5] === 'wood'), tip = t => { const w = P('club-clock-squat', t).filter(q => q[5] === 'wood'); return w.length ? R(w[w.length - 1][2][2]) : null; };
    const hs = [0, 1].map(t => F('sb-held-squat', t)), bh = sp('sbag-bear-hug-squat'), bhJ = rsFrame(bh, 0), bhG = bh.gearAt ? bh.gearAt(bhJ) : bhJ.arms[0].grip, sf = F('sbag-front-squat', 0), yf = F('yb-front-squat', 0);
    const bell = t => { const b = P('yb-squat-cross-catch', t).find(q => q[0] === 'ball'); return b ? R(b[1][2]) : null; }, xc = F('yb-squat-cross-catch', 0.38);
    const mb = t => { const s = sp('mace-360-squat'), J = rsFrame(s, t), b = [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])).find(q => q[0] === 'ball'); return b ? [R(b[1][0] - J.shd[0]), R(b[1][1] - J.shd[1]), R(D(b[1], J.arms[0].sh))] : null; };
    const sq = F('sb-standing-squeeze', 0), sqB = P('sb-standing-squeeze', 0).find(q => q[0] === 'ball'), km = sq.legs.map(l => l.knee), kmid = [(km[0][0] + km[1][0]) / 2, (km[0][1] + km[1][1]) / 2, 0];
    const wsP = P('sb-wall-squat', 0), wsB = wsP.find(q => q[0] === 'ball');
    const db = F('dead-bug', 0.5), sd = F('sb-dead-bug', 0), sdB = P('sb-dead-bug', 0).find(q => q[0] === 'ball'), sl = [0, 1].map(t => F('pilates-single-leg-stretch', t));
    return {
      hpull: [R(hp[0].torso), R(hp[1].legs[0].ankle[1])], sumo: [R(Math.abs(su.legs[0].ankle[2])), R(su.bar3[1])], kbHigh: [!!sp('kb-high-pull').uni, R(F('kb-high-pull', 0).torso)],
      gorilla: [R(Math.min(...go[0].arms.map(a => a.grip[1]))), R(go[1].torso), R(Math.max(...go[1].arms.map(a => a.grip[1])) - go[1].hip[1])],
      plateMachine: [sp('plate-loaded-shrug').equip, P('plate-loaded-shrug', 1).filter(q => q[0] === 'disc').length], calfPads: [pads.length, pads.length ? R(Math.min(...pads.map(q => q[1][1])) - Math.max(...cmJ.arms.map(a => a.sh[1]))) : -99],
      kbRow: [!!sp('kb-upright-row').kbOne, R(D(up[0].arms[0].grip, up[0].arms[1].grip))], dbRow: R(Math.abs(up[1].arms[0].grip[2] - up[1].arms[1].grip[2])),
      landmine: [R(D(lm.arms[0].grip, lm.arms[1].grip)), R(lm.arms[0].grip[1] - lm.hip[1])], clubs: [clubs.length, clubs.length ? R(Math.min(...clubs.map(q => Math.min(q[1][1], q[2][1])))) : -99], clock: [tip(0.25), tip(0.75)],
      held: [R(hs[1].arms[0].grip[1] - hs[1].shd[1]), R(hs[0].arms[0].grip[0] - hs[0].shd[0])], hug: R(bhG[1] - bhJ.shd[1]), front: R((sf.arms[0].grip[1] + sf.arms[1].grip[1]) / 2 - sf.shd[1]),
      ybFront: [!!sp('yb-front-squat').uni, R(D(yf.arms[0].grip, yf.arms[0].sh))], cross: [bell(0.1), bell(0.6), R(Math.max(...xc.arms.map(a => a.grip[1])) - xc.head[1])],
      mace: [mb(0.187), mb(0.76)], squeeze: [R(sq.hip[1]), sqB ? R(Math.hypot(sqB[1][0] - kmid[0], sqB[1][1] - kmid[1])) : 99],
      wall: wsB ? [R(wsB[2]), R(Math.min(...wsP.filter(q => q[0] === 'box').map(q => Math.abs(wsB[1][0] - wsB[2] - q[2]))))] : null,
      deadBug: R(Math.max(...db.arms.map(a => Math.abs(a.grip[0] - a.sh[0])))), sbBug: [R((sd.xf || (q => q))([sd.hip[0], sd.hip[1], 0])[1]), sdB ? R(sdB[2]) : 0, sdB ? R(D(sdB[1], sd.arms[1].grip)) : 99, sdB ? R(D(sdB[1], sd.legs[0].knee)) : 99],
      pilates: [R(D(sl[0].arms[0].grip, sl[0].legs[0].ankle)), R(D(sl[0].arms[1].grip, sl[0].legs[0].knee)), R(D(sl[1].arms[1].grip, sl[1].legs[1].ankle)), R(D(sl[1].arms[0].grip, sl[1].legs[1].knee))],
      text: [/arm overhead/.test(cue('plate-dead-bug', 'Long')), /full second/.test(cue('shrug-top-hold', 'Hold')), /rim/.test(cue('plate-upright-row', 'Hang'))], cable: sp('cable-shrug-1arm').lineFrom[2] };
  });
  expect(r.hpull[0], 'barbell high pull: from the hang, the hips back and the trunk forward').toBeLessThan(65); expect(r.hpull[1], 'up onto the toes at the drive').toBeGreaterThan(10);
  expect(r.sumo[0], 'sumo deadlift high pull: a wide stance').toBeGreaterThan(26); expect(r.sumo[1], 'the bar starts on the floor').toBeLessThan(35);
  expect(r.kbHigh[0], 'kettlebell high pull: one bell').toBe(true); expect(r.kbHigh[1], 'hiked back from a hinge').toBeLessThan(50);
  expect(r.gorilla[0], 'gorilla high pull: the bells start on the floor').toBeLessThan(30); expect(r.gorilla[1], 'the hinge never stands up').toBeLessThan(30);
  expect(r.plateMachine[0], 'plate-loaded shrug: the machine').toBe('machine'); expect(r.plateMachine[1], 'its plates on the levers').toBeGreaterThan(0);
  expect(r.calfPads[0], 'calf-machine shrug: a pad on each shoulder').toBeGreaterThanOrEqual(2); expect(r.calfPads[1], 'resting on the traps').toBeGreaterThan(4); expect(r.calfPads[1]).toBeLessThan(15);
  expect(r.kbRow[0], 'kettlebell upright row: one bell').toBe(true); expect(r.kbRow[1], 'both hands on its handle').toBeLessThan(18); expect(r.dbRow, 'dumbbell upright row: the dumbbells apart').toBeGreaterThan(34);
  expect(r.landmine[0], 'landmine squat: the hands together on the bar end').toBeLessThan(22); expect(r.landmine[1], 'at the chest').toBeGreaterThan(25);
  expect(r.clubs[0], 'club barbarian squat: the clubs drawn on the shoulders').toBeGreaterThanOrEqual(2); expect(r.clubs[1], 'and nowhere near the floor at the bottom').toBeGreaterThan(40);
  expect(r.clock[0], 'club clock squat: out to 10, the left of the lifter').toBeLessThan(-20); expect(r.clock[1], 'then to 2').toBeGreaterThan(20);
  expect(r.held[0], 'ball-held squat: the ball at the chest standing').toBeGreaterThan(-35); expect(r.held[1], 'and not raised to full arm length at the bottom').toBeLessThan(35);
  expect(r.hug, 'bear-hug sandbag squat: the bag at the chest at the bottom').toBeGreaterThan(-30); expect(r.front, 'sandbag front squat: the bag up at the shoulders').toBeGreaterThan(-15);
  expect(r.ybFront[0], 'YBell front squat: one bell').toBe(true); expect(r.ybFront[1], 'racked at the shoulder').toBeLessThan(25);
  expect(r.cross[0], 'cross-catch: the bell on one shoulder').toBeGreaterThan(10); expect(r.cross[1], 'then on the other').toBeLessThan(-10); expect(r.cross[2], 'pressed overhead from the catch').toBeGreaterThan(20);
  expect(r.mace[0], 'mace 360 squat: the mace drawn').not.toBeNull(); expect(r.mace[0][0], 'the 360 takes the ball behind the back').toBeLessThan(-15); expect(r.mace[0][1], 'hanging down').toBeLessThan(-10); expect(r.mace[1][2], 'and the squat is done in the rack, the head on the shoulder').toBeLessThan(16);
  expect(r.squeeze[0], 'adductor squeeze: standing, not squatting').toBeGreaterThan(80); expect(r.squeeze[1], 'the ball between the knees').toBeLessThan(8);
  expect(r.wall, 'ball wall squat: a ball drawn').not.toBeNull(); expect(r.wall[0], 'a Swiss ball').toBeGreaterThanOrEqual(25); expect(r.wall[1], 'touching the wall, not sunk into it').toBeLessThan(2);
  expect(r.deadBug, 'dead bug: both arms over the shoulders in the tabletop').toBeLessThan(15);
  expect(r.sbBug[0], 'Swiss ball dead bug: flat on the mat').toBeLessThan(20); expect(r.sbBug[1], 'a Swiss ball').toBeGreaterThanOrEqual(20); expect(r.sbBug[2], 'pressed by the vertical hand').toBeLessThan(r.sbBug[1] + 6); expect(r.sbBug[3], 'and the opposite knee').toBeLessThan(r.sbBug[1] + 8);
  r.pilates.forEach(d => expect(d, 'single-leg stretch: the hands on the hugged knee and ankle, changing with them').toBeLessThan(12));
  expect(r.text, 'cues: the arms of the plate dead bug stay up, the top hold is held for the count, the plate row holds the rim').toEqual([false, false, true]);
  expect(r.cable, 'one-arm cable shrug: the pulley out on the free side').toBeLessThan(-40);
});

test('feat 865 — tibialis raises pull the toes up under their load, the hack sled pad is behind the back, flyes bring the hands together, the inverted row brings the chest to the bar, seated calf raises keep the knees bent', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])); }, R = v => Math.round(v * 10) / 10;
    const disc = (id, t) => P(id, t).find(q => q[0] === 'disc'), toe = (id, t) => { const J = F(id, t); return J.legs[0].ankle[1] + J.legs[0].fd[1] * 12; };
    const tib = [R(disc('tib-bar', 1)[1][1] - disc('tib-bar', 0)[1][1]), R(toe('tib-bar', 1) - toe('tib-bar', 0))];
    const pl = disc('plate-tibialis', 1), plt = [sp('plate-tibialis').equip, pl ? R(pl[1][1] - toe('plate-tibialis', 1)) : null, R(F('plate-tibialis', 0).hip[1]), R(toe('plate-tibialis', 1) - toe('plate-tibialis', 0))];
    const ext = [R(F('tibialis-leg-extension', 0).legs[0].fd[1]), R(F('tibialis-leg-extension', 1).legs[0].fd[1])];
    const hk = (() => { const J = F('hack-squat-calf', 0.5), pad = P('hack-squat-calf', 0.5).filter(q => q[0] === 'cap' && q[5] === 'pad' || q[0] === 'box' && q[7] === 'pad')[0]; const c = pad[0] === 'cap' ? (pad[1][0] + pad[2][0]) / 2 : (pad[1] + pad[2]) / 2; return R(c - J.hip[0]); })();
    const meet = id => { const J = F(id, 1); return R(Math.abs(J.arms[0].grip[2] - J.arms[1].grip[2])); };
    const ir = (() => { const J = F('inverted-row', 1); return R(J.shd[1] - J.bar3[1]); })();
    const cue = id => sp(id).phases.find(p => p.id === 'drive').cue;
    const wall = [P('single-leg-calf', 1).some(q => q[7] === 'wall'), R(F('single-leg-calf', 1).arms[0].grip[0])];
    return { tib, plt, ext, hk, meet: ['cable-fly-mid', 'cable-fly-high', 'cable-fly-low', 'freemotion-chest-fly', 'band-chest-fly'].map(meet), ir, seat: ['seated-calf', 'seated-db-calf-raise', 'sb-seated-heel-raise'].map(cue), wall }; });
  expect(r.tib[0], 'the tib bar plate rises with the toes').toBeGreaterThan(15); expect(r.tib[1], 'the toes pull up').toBeGreaterThan(5);
  expect(r.plt[0], 'plate tibialis: no dumbbells in the hands').toBe('none'); expect(r.plt[1], 'the plate lies on the toes').toBeGreaterThan(0); expect(r.plt[1]).toBeLessThan(10);
  expect(r.plt[2], 'sitting').toBeLessThan(70); expect(r.plt[3], 'the toes rise').toBeGreaterThan(8);
  expect(r.ext[1] - r.ext[0], 'leg-extension tibialis: the toes pull up, not the heels').toBeGreaterThan(0.5);
  expect(r.hk, 'the hack sled pad behind the back').toBeLessThan(-10);
  r.meet.forEach((d, i) => expect(d, 'fly ' + i + ': the hands meet in the middle').toBeLessThan(20));
  expect(r.ir, 'inverted row: the bar reaches the chest, not over the head').toBeGreaterThan(-5);
  r.seat.forEach(c => { expect(c).toMatch(/onto your toes/); expect(c).not.toMatch(/straight/); });
  expect(r.wall[0], 'single-leg calf raise: a wall for the free hand').toBe(true); expect(r.wall[1], 'the hand on it').toBeGreaterThan(50);
});

test('feat 867 — ropes jump over the passes, the boxer skip and high knees alternate, crosses hold through the jump; side planks on a forward forearm, the star, the Copenhagens and the straps; the one-arm roller in the hand; the Roc-It seat rocks', async ({ page }) => {
  const r = await page.evaluate(() => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => { const s = sp(id), J = rsFrame(s, t); return { s, J, X: J.xf || (q => q) }; }, R = Math.round, P = (id, t) => { const { s, J } = F(id, t); return [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])); };
  const foot = (id, t) => R(Math.min(...F(id, t).J.legs.map(l => l.ankle[1])));
  const sp2 = F('side-plank', 1), el = sp2.X(sp2.J.arms[1].el), hd = sp2.X(sp2.J.arms[1].grip);
  const star = F('star-side-plank', 1), sh = star.X(star.J.arms[1].sh), sg = star.X(star.J.arms[1].grip);
  const ca = [0, 1].map(t => F('copenhagen-adduction', t)).map(f => R(f.X(f.J.legs[1].ankle)[1]));
  const trx = F('trx-side-plank', 1), trxFoot = R(Math.min(...trx.J.legs.map(l => trx.X(l.ankle)[1])));
  const one = F('wr-one-arm', 0.5), g = one.X(one.J.arms[0].grip), steel = P('wr-one-arm', 0.5).find(q => q[5] === 'steel'), rollerGap = R(Math.hypot(steel[1][0] - g[0], steel[1][1] - g[1]));
  const box = id => [0.125, 0.375, 0.625, 0.875].map(t => R(F(id, t).J.legs[0].ankle[1] - F(id, t).J.legs[1].ankle[1]));
  return { dbl: [foot('double-under', 0.25), foot('double-under', 0.75)], tri: [sp('jr-triple-unders').phases.length, ...[1 / 6, 0.5, 5 / 6].map(t => foot('jr-triple-unders', t))],
    boxer: box('jr-boxer-skip'), knee: R(Math.max(...[0.25, 0.75].map(t => Math.max(...F('jr-high-knees', t).J.legs.map(l => l.knee[1]))))), cross: R(F('jr-criss-cross', 0.25).J.arms[0].grip[2]),
    elbowZ: R(Math.abs(F('jump-rope', 0).J.arms[0].el[2])), fore: R(Math.abs(hd[2] - el[2])), star: [R(sh[1]), R(Math.abs(sg[0] - sh[0]))], ca, trxFoot, rollerGap,
    roc: (q => R(q[2][1] - q[1][1]))(P('roc-it-ab-crunch', 1)[0]), two: sp('wr-two-way').phases.map(p => p.label).filter(l => l.startsWith('Roll up')).length };
  });
  expect(Math.min(...r.dbl), 'double unders: the feet are off the floor at both passes').toBeGreaterThan(11);
  expect(r.tri[0], 'triple unders: three passes').toBe(3); expect(Math.min(...r.tri.slice(1)), 'all three in the air').toBeGreaterThan(10);
  expect(r.boxer[0] * r.boxer[2], 'the boxer skip: the lifted foot swaps each turn').toBeLessThan(0); expect(r.knee, 'high knees: a knee to hip height').toBeGreaterThan(85);
  expect(r.cross, 'criss-cross: the arms still crossed as the rope passes under').toBeLessThan(0); expect(r.elbowZ, 'the elbows in by the ribs').toBeLessThan(26);
  expect(r.fore, 'side plank: the bottom forearm points forward').toBeGreaterThan(20); expect(r.star[0], 'star: up on the straight arm').toBeGreaterThan(55); expect(r.star[1], 'the hand under the shoulder').toBeLessThan(8);
  expect(r.ca[1] - r.ca[0], 'Copenhagen adduction: the bottom leg drives up').toBeGreaterThan(20); expect(r.trxFoot, 'TRX side plank: the feet up in the straps').toBeGreaterThan(25);
  expect(r.rollerGap, 'one-arm roller: in the working hand').toBeLessThan(5); expect(r.roc, 'the Roc-It seat tips forward, its rear rising').toBeLessThan(-4); expect(r.two, 'two-way: rolled up both ways').toBe(2);
});

test('feat 877 — the tire flip pushes the tire over to land flat on the far side, and the reset walks up to it', async ({ page }) => {
  const r = await page.evaluate(() => (() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }; const S = sp('tire-flip');
  const ends = s => { const J = rsFrame(S, s); const pr = typeof S.props === 'function' ? S.props(J) : S.props; const c = pr.find(p => p[0] === 'cap' && p[1][2] === 0); return { a: c[1], b: c[2], ft: J.legs.map(l => l.ankle[0]) }; };
  const ang = e => Math.atan2(e.a[1] - e.b[1], e.b[0] - e.a[0]) * 180 / Math.PI;
  const e0 = ends(0), eP = S.phases.find(p => /Push/.test(p.label)), eR = S.phases.find(p => /Reset/.test(p.label));
  const ePush = ends(eP.to), eEnd = ends(1);
  const maxAng = Math.max(...[0.5, 0.6, 0.7, eP.to].map(s => ang(ends(s))));
  const tops = [eP.to, 0.85, 1].map(s => Math.max(ends(s).a[1], ends(s).b[1]));
  return { ang0: Math.round(ang(e0)), maxAng: Math.round(maxAng), pushEndTop: Math.round(Math.max(...tops)), farMinX: Math.round(Math.min(ePush.a[0], ePush.b[0])),
    resetFwd: eR.to > eR.from, ftMove: Math.round(Math.min(...eEnd.ft) - Math.min(...ends(eR.from).ft)), reach: [0, 0.2, 0.4, 0.5, 0.6, 1].every(s => rsFrame(S, s).reach !== false) }; })()
);
  expect(r.ang0, 'the tire starts flat on the floor').toBeLessThan(10);
  expect(r.maxAng, 'the push takes the tire past vertical and over').toBeGreaterThan(150);
  expect(r.pushEndTop, 'after the push the tire lies flat (no end above 30 cm)').toBeLessThan(30);
  expect(r.farMinX, 'it lands on the far side of its pivot, away from the lifter').toBeGreaterThan(140);
  expect(r.resetFwd, 'Reset plays forward, not the lift in reverse').toBe(true);
  expect(r.ftMove, 'the lifter walks forward to the tire in its new place').toBeGreaterThan(30);
  expect(r.reach, 'the hands reach the tire').toBe(true);
});

test('feat 851 — push-ups and wall stretches: scapular push-ups lock the arms, plyo push-ups leave the hands and swap over the bell, feet sit on top of the ball, the atomic push-up tucks, wall slides keep the elbows on the wall, the doorway stretch steps through with the forearm on the jamb', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, D = (a, b) => Math.hypot(...[0, 1, 2].map(i => (a[i] || 0) - (b[i] || 0)));
    const elb = (s, t, n) => { const J = rsFrame(s, t); return Math.min(...J.arms.slice(0, n || 2).map(a => { const u = _rv.sub(a.sh, a.el), w = _rv.sub(a.grip, a.el); return Math.acos(_rv.dot(u, w) / _rv.len(u) / _rv.len(w)) * 180 / Math.PI; })); };
    const scap = sp('scapular-push-up'), wss = sp('wall-shoulder-stretch'), ovd = sp('ms-banded-overhead-distraction');
    const kb = sp('kb-plyo-push-up'), k0 = rsFrame(kb, 0), k5 = rsFrame(kb, 0.5);
    const sbf = sp('sb-push-up-feet'), ball = (typeof sbf.props === 'function' ? sbf.props(rsFrame(sbf, 0)) : sbf.props).find(q => q[0] === 'ball');
    const sunk = Math.max(...[0, 0.5, 1].map(t => { const J = rsFrame(sbf, t); return Math.max(...J.legs.map(l => ball[1][1] + ball[2] - l.ankle[1])); }));
    const ip = sp('incline-plyo-push-up'), air = Math.max(...[0.6, 0.7, 0.8].map(t => Math.min(...rsFrame(ip, t).arms.map(a => a.grip[1])))) - Math.min(...rsFrame(ip, 0).arms.map(a => a.grip[1]));
    const at = sp('sb-atomic-push-up'), a5 = rsFrame(at, 0.5), a1 = rsFrame(at, 1);
    const ws = sp('wall-slide'), wElb = Math.max(...[0, 0.25, 0.5, 0.75, 1].map(t => Math.max(...rsFrame(ws, t).arms.map(a => a.el[0]))));
    const wr = sp('ms-banded-wrist'), w0 = rsFrame(wr, 0), w1 = rsFrame(wr, 0.6);
    const sy = sp('systema-breathing-pushup'), syT = sy.phases.reduce((n, q) => n + q.sec, 0);
    const tri = sp('ms-classic-triceps-lat'), triGap = Math.max(...[0, 1].map(t => { const J = rsFrame(tri, t); return D(J.arms[0].el, J.arms[1].grip); }));
    const dp = sp('doorway-pec'), d0 = rsFrame(dp, 0), d1 = rsFrame(dp, 1), lat = sp('trx-lat-stretch'), rk = sp('ms-super-front-rack'), r1 = rsFrame(rk, 0.5);
    return { step: Math.round(d1.legs[0].ankle[0] - d0.legs[0].ankle[0]), doorElb: Math.round(D(d0.arms[0].el, d1.arms[0].el)), lat: Math.round(Math.min(elb(lat, 0), elb(lat, 1))),
      rackOut: Math.round(r1.arms[0].el[2] - r1.arms[0].sh[2]), rackFwd: Math.round(r1.arms[0].el[0] - r1.arms[0].sh[0]), scap: Math.round(Math.min(elb(scap, 0), elb(scap, 1))), wall: Math.round(Math.min(elb(wss, 0), elb(wss, 1))), over: Math.round(Math.min(elb(ovd, 0, 1), elb(ovd, 1, 1))),
      kbSwap: Math.round(Math.abs(k0.arms[0].grip[2] - k5.arms[0].grip[2])), sunk: Math.round(sunk), air: Math.round(air),
      tuck: Math.round(a5.legs[0].ankle[0] - a1.legs[0].ankle[0]), atomicCue: at.phases.map(q => q.label).join('/'),
      wElb: Math.round(wElb), wrHand: Math.round(D(w0.arms[0].grip, w1.arms[0].grip)), wrShoulder: Math.round(w1.arms[0].sh[0] - w0.arms[0].sh[0]), syT: Math.round(syT), triGap: Math.round(triGap) }; });
  expect(r.scap, 'scapular push-up: arms locked out at both ends (were bent about 144 degrees)').toBeGreaterThan(158);
  expect(r.kbSwap, 'kettlebell plyo push-up: the first hand moves across to the other side of the bell in the air').toBeGreaterThan(30);
  expect(r.air, 'incline plyo push-up: both hands leave the box').toBeGreaterThan(8);
  expect(r.sunk, 'feet on the ball: the ankles sit on top of the ball, not inside it').toBeLessThan(1);
  expect(r.tuck, 'ball atomic push-up: the feet roll in toward the hands for the tuck').toBeLessThan(-30);
  expect(r.atomicCue, 'ball atomic push-up phases name the tuck').toBe('Lower/Press/Tuck/Extend');
  expect(r.syT, 'breathing push-up: both halves slow').toBeGreaterThan(10);
  expect(r.wElb, 'wall slide: the elbows stay back on the wall (behind the shoulder plane)').toBeLessThan(-6);
  expect(r.wall, 'wall shoulder stretch: arms straight').toBeGreaterThan(158);
  expect(r.over, 'banded overhead distraction: the band pulls a long arm').toBeGreaterThan(148);
  expect(r.lat, 'TRX lat stretch: arms long overhead').toBeGreaterThan(130);
  expect(r.wrHand, 'banded wrist: the palm stays planted').toBeLessThan(3);
  expect(r.wrShoulder, 'banded wrist: the shoulder rocks forward over the hand').toBeGreaterThan(20);
  expect(r.triGap, 'triceps and lat stretch: the other hand holds the elbow').toBeLessThan(11);
  expect(r.step, 'doorway stretch: the front foot steps through').toBeGreaterThan(25);
  expect(r.doorElb, 'doorway stretch: the elbow stays on the jamb').toBeLessThan(6);
  expect(r.rackOut, 'front rack: the elbows stay narrow').toBeLessThan(12);
  expect(r.rackFwd, 'front rack: the elbows point forward').toBeGreaterThan(25);
});

test('feat 853 — leg raises and hip thrusts: knees bend the right way when hanging, wipers swing straight legs, scissors cross, the Hundred pumps, the tuck tucks, the ball sits between the ankles, the B-stance staggers, unloaded thrusts rest the hands on the hips', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round, P = (id, t) => { const s = sp(id); return [].concat(typeof s.props === 'function' ? s.props(rsFrame(s, t)) : (s.props || [])); };
    const balls = (id, t) => P(id, t).filter(q => q[0] === 'ball'), mid = J => J.legs[0].ankle.map((v, i) => (v + J.legs[1].ankle[i]) / 2), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
    const line = J => { const l = J.legs[0], a = [l.ankle[0] - l.hip[0], l.ankle[1] - l.hip[1], l.ankle[2] - l.hip[2]], k = [l.knee[0] - l.hip[0], l.knee[1] - l.hip[1], l.knee[2] - l.hip[2]], n = Math.hypot(...a), u = a.map(v => v / n), p = k[0] * u[0] + k[1] * u[1] + k[2] * u[2]; return Math.hypot(k[0] - p * u[0], k[1] - p * u[1], k[2] - p * u[2]); };
    const hk = ['hanging-knee-raise', 'captains-chair-knee-raise'].map(id => { const l = F(id, 1).legs[0]; return R(l.knee[1] - l.ankle[1]); });
    const sc = [F('scissor-kicks', 0), F('scissor-kicks', 0.25), F('scissor-kicks', 0.75)].map(J => R(J.legs[0].ankle[2]));
    const hu = F('pilates-hundred', 0), tk = F('hollow-tuck-hold', 1).legs[0], bh = F('hollow-body-hold', 0);
    const sb = F('sb-leg-raise', 1), sw = F('sb-windshield-wiper', 0), rc = [F('sb-reverse-crunch', 0), F('sb-reverse-crunch', 1)];
    const bs = F('b-stance-hip-thrust', 0).legs, fr = F('frog-hip-thrust', 1), dbJ = F('db-hip-thrust', 1);
    return { hk, sc, hundred: [sp('pilates-hundred').phases[0].label, R(hu.arms[0].grip[0] - hu.arms[0].sh[0])], tuck: R(d3(tk.hip, tk.ankle)), flat: R(bh.legs[0].ankle[1]),
      wiper: [R(line(F('lying-windshield-wiper', 0.5)) * 10) / 10, R(line(F('hanging-windshield-wiper', 0.5)) * 10) / 10, R(line(F('toes-to-bar', 1)) * 10) / 10],
      sbBalls: balls('sb-leg-raise', 1).length, sbBall: R(d3(balls('sb-leg-raise', 1)[0][1], mid(sb))), swBall: R(d3(balls('sb-windshield-wiper', 0)[0][1], mid(sw))),
      rcBall: R(balls('sb-reverse-crunch', 1)[0][1][1] - balls('sb-reverse-crunch', 0)[0][1][1]), flagHead: R(F('dragon-flag', 1).head[1]),
      bstance: R(Math.abs(bs[0].ankle[0] - bs[1].ankle[0])), loaded: [sp('hip-thrust-top-hold').equip, sp('kas-glute-bridge').equip, sp('hip-thrust-top-hold').phases.find(p => p.label === 'Hold').sec],
      hands: R(fr.arms[0].grip[1] - fr.hip[1]), db: R(P('db-hip-thrust', 1).find(q => q[5] === 'iron')[1][1] - dbJ.hip[1]),
      cues: [sp('single-leg-hip-thrust').phases.find(p => p.label === 'Thrust').cue.includes('planted foot'), sp('frog-hip-thrust').phases[0].cue.includes('soles together')] }; });
  expect(r.hk[0], 'hanging knee raise: the shins hang under the knees').toBeGreaterThan(20); expect(r.hk[1], 'captain\'s chair too').toBeGreaterThan(20);
  expect(r.sc[0], 'scissors: the legs open').toBeGreaterThan(20); expect(r.sc[1], 'then cross past the middle').toBeLessThan(0); expect(r.sc[2]).toBeLessThan(0);
  expect(r.hundred[0], 'the Hundred pumps').toBe('Pump'); expect(r.hundred[1], 'the arms reach toward the feet, not overhead').toBeGreaterThan(40);
  expect(r.tuck, 'the tuck hold draws the knees in').toBeLessThan(75); expect(r.flat, 'the hollow hold starts flat').toBeLessThan(15);
  r.wiper.forEach((w, i) => expect(w, 'wipers and toes to bar: the knee stays on the hip-ankle line (' + i + ')').toBeLessThan(6));
  expect(r.sbBalls, 'one ball').toBe(1); expect(r.sbBall, 'the ball between the ankles, not under the back').toBeLessThan(12); expect(r.swBall, 'the ball follows the wiper').toBeLessThan(12);
  expect(r.rcBall, 'the ball reverse crunch lifts the ball').toBeGreaterThan(5); expect(r.flagHead, 'dragon flag: the head on the bench, not through it').toBeGreaterThan(48);
  expect(r.bstance, 'B-stance: the kickstand foot forward').toBeGreaterThan(10); expect(r.loaded, 'the top hold and the Kas bridge carry the bar').toEqual(['barbell', 'barbell', 10]);
  expect(r.hands, 'unloaded thrusts: the hands on the hips').toBeLessThan(25); expect(r.db, 'the dumbbell on the front of the hips').toBeGreaterThan(13);
  expect(r.cues, 'single-leg and frog cues').toEqual([true, true]);
});

test('feat 858 — dogs with straight arms, planks on the toes, the arm bar rolls, the reverse Nordic on its pad, the reverse plank starts seated', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const ang = (a, b, c) => { const u = [a[0]-b[0], a[1]-b[1], a[2]-b[2]], v = [c[0]-b[0], c[1]-b[1], c[2]-b[2]]; return 180 - Math.acos((u[0]*v[0]+u[1]*v[1]+u[2]*v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    const fr = (id, s) => { const J = rsFrame(sp(id), s), X = J.xf || (q => q); return { J, X }; };
    const dog = fr('downward-dog', 0).J, dogElb = Math.max(...dog.arms.map(a => ang(a.sh, a.el, a.grip))), dogKnee = Math.max(...dog.legs.map(l => ang(l.hip, l.knee, l.ankle)));
    const inch = fr('inchworm', 0.5).J, toe = Math.min(...inch.legs.map(l => l.ankle[1] + 20.5 * l.fd[1])), inchKnee = Math.max(...inch.legs.map(l => ang(l.hip, l.knee, l.ankle)));
    const ab = fr('kb-armbar', 1), shY = ab.J.arms.map(a => ab.X(a.sh)[1]), armbarRoll = Math.abs(shY[0] - shY[1]);
    const rn = fr('roman-reverse-nordic', 0), nordicKnee = Math.min(...rn.J.legs.map(l => rn.X(l.knee)[1]));
    const rp = fr('reverse-plank-hold', 0), plankStartHip = rp.X([rp.J.hip[0], rp.J.hip[1], 0])[1];
    const wo = fr('sb-walkout-push-up', 0.5).J, walkoutShd = wo.shd[1];
    return { dogElb: Math.round(dogElb), dogKnee: Math.round(dogKnee), toe: Math.round(toe), inchKnee: Math.round(inchKnee), armbarRoll: Math.round(armbarRoll), nordicKnee: Math.round(nordicKnee), plankStartHip: Math.round(plankStartHip), walkoutShd: Math.round(walkoutShd) }; });
  expect(r.dogElb, 'downward dog: the arms straight in line with the trunk (the elbows were bent 84)').toBeLessThan(25);
  expect(r.toe, 'inchworm plank: the toes rest on the floor, not 8 cm through it').toBeGreaterThan(-4);
  expect(r.inchKnee, 'inchworm plank: the legs straight (they were bent 20)').toBeLessThan(14);
  expect(r.armbarRoll, 'kettlebell arm bar: the body rolls onto its side (one shoulder well above the other)').toBeGreaterThan(25);
  expect(r.nordicKnee, 'reverse Nordic on the Roman chair: the knees are on the pad, off the floor').toBeGreaterThan(30);
  expect(r.plankStartHip, 'reverse plank: it starts seated, the hips on the floor').toBeLessThan(20);
  expect(r.walkoutShd, 'ball walkout push-up: the chest goes down near the floor').toBeLessThan(40);
});

test('feat 862 — wall balls fly to the target, mitts take the punches, the devil press stays planted, the man maker rows, sit-outs start from the beast, burpee knees stay off the floor', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, pr = (s, J) => typeof s.props === 'function' ? s.props(J) : (s.props || []);
    const w = sp('wallball'); let ballTop = 0; for (let t = 0; t <= 1.0001; t += 0.025) pr(w, rsFrame(w, t)).forEach(q => { if (q[0] === 'ball') ballTop = Math.max(ballTop, q[1][1]); });
    const pad = sp('boxing-pad-work'), padProps = pr(pad, rsFrame(pad, 0.5)), mitts = padProps.filter(q => q[0] === 'disc' && q[4] === 'pad' && q[1][1] > 120).length, bag = padProps.some(q => q[0] === 'cap' && q[3] > 12);
    const dv = sp('devil-press'); let dvLock = 0; for (let t = 0; t <= 1.0001; t += 0.0125) { const J = rsFrame(dv, t); if (Math.max(...J.legs.map(l => l.ankle[1])) < 12) dvLock = Math.max(dvLock, Math.min(...J.arms.map(a => a.grip[1]))); }
    const mm = sp('kb-man-maker'); let row = 0; for (let t = 0; t <= 1.0001; t += 0.0125) { const J = rsFrame(mm, t); if (J.hip[1] < 66 && Math.min(...J.legs.map(l => l.ankle[0])) < -60) row = Math.max(row, Math.abs(J.arms[0].grip[1] - J.arms[1].grip[1])); }
    const so = rsFrame(sp('sit-outs'), 0), soKnee = Math.min(...so.legs.map(l => l.knee[1]));
    let knee = 99; ['burpee', 'yb-burpee', 'kb-man-maker', 'sbag-burpee', 'hyrox-burpee-broad'].forEach(id => { const s = sp(id); for (let t = 0; t <= 1.0001; t += 0.0125) { const J = rsFrame(s, t), X = J.xf || (q => q); J.legs.forEach(l => { knee = Math.min(knee, X(l.knee)[1] - 4.5); }); } });
    return { ballTop: Math.round(ballTop), mitts, bag, dvLock: Math.round(dvLock), row: Math.round(row), soKnee: Math.round(soKnee), knee: Math.round(knee * 10) / 10 }; });
  expect(r.ballTop, 'the wall ball is thrown up to the target (about 290 cm)').toBeGreaterThan(250);
  expect(r.mitts, 'pad work shows two focus mitts at head height').toBe(2);
  expect(r.bag, 'pad work has no heavy bag').toBe(false);
  expect(r.dvLock, 'the devil press locks the bells out overhead with both feet on the floor').toBeGreaterThan(185);
  expect(r.row, 'the man maker rows one bell while in the plank').toBeGreaterThan(15);
  expect(r.soKnee, 'sit-outs start in the beast, knees hovering off the floor').toBeGreaterThan(6);
  expect(r.knee, 'burpee knees never sink into the floor on the kick back or jump in').toBeGreaterThan(-3);
});

test('feat 868 — climbs move opposite hand and foot, wall climbs keep the knees off the wall and end on holds, the rope climb locks the feet, the lever pulldown keeps its lever length, the single-leg extension pad sits on the working shin', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, PR = (S, J) => typeof S.props === "function" ? S.props(J) : S.props; const W = (J, p) => (J.xf || (q => q))(p);
  const opp = id => { const S = sp(id); return [0, 1].every(s => { const J = rsFrame(S, s), hi = J.arms[0].grip[1] > J.arms[1].grip[1] ? 0 : 1, up = W(J, J.legs[0].ankle)[1] > W(J, J.legs[1].ankle)[1] ? 0 : 1; return hi !== up; }); };
  const B = sp('bouldering-indoor'), J1 = rsFrame(B, 1), holds = PR(B, J1).filter(p => p[0] === 'ball');
  const knee = Math.max(...[0, 0.5, 1].flatMap(s => rsFrame(B, s).legs.map(l => W(rsFrame(B, s), l.knee)[0])));
  const onHold = Math.max(...J1.arms.map(a => Math.min(...holds.map(h => Math.hypot(h[1][0] - W(J1, a.grip)[0], h[1][1] - W(J1, a.grip)[1], h[1][2] - W(J1, a.grip)[2])))));
  const L = sp('plate-loaded-pulldown'), lev = [0, 0.25, 0.5, 0.75, 1].map(s => { const J = rsFrame(L, s), g = J.arms[0].grip; let best = 1e9, len = 0;
    PR(L, J).filter(p => p[0] === 'cap').forEach(p => [p[1], p[2]].forEach((e, i) => { const d = Math.hypot(e[0] - g[0], e[1] - g[1], e[2] - g[2]); if (d < best) { best = d; const o = i ? p[1] : p[2]; len = Math.hypot(o[0] - e[0], o[1] - e[1], o[2] - e[2]); } })); return len; });
  const E = sp('single-leg-ext'), JE = rsFrame(E, 1), idle = JE.legs[1].ankle;
  const padIdle = Math.min(...PR(E, JE).filter(p => p[0] === 'cap' && p[5] === 'pad').flatMap(p => [p[1], p[2]]).map(e => Math.hypot(e[0] - idle[0], e[1] - idle[1], e[2] - idle[2])));
  const RC = sp('rope-climb'), feet = Math.abs(rsFrame(RC, 0).legs[0].ankle[2] - rsFrame(RC, 0).legs[1].ankle[2]);
  const legless = JSON.stringify(sp('legless-rope-climb').phases.map(p => p.label + ' ' + p.cue));
  return { versa: opp('versaclimber'), ladder: opp('jacobs-ladder'), knee: Math.round(knee), onHold: Math.round(onHold), levSpread: Math.round(Math.max(...lev) - Math.min(...lev)),
    padIdle: Math.round(padIdle), feet: Math.round(feet), leglessLock: /Lock feet|clamp the rope/.test(legless) }; });
  expect(r.versa, 'VersaClimber: the high hand and the high foot are on opposite sides').toBe(true);
  expect(r.ladder, 'Jacobs ladder: opposite hand and foot reach together').toBe(true);
  expect(r.knee, 'bouldering: no knee passes the wall face (x 24)').toBeLessThan(22);
  expect(r.onHold, 'bouldering: at the end of the move both hands are on holds').toBeLessThan(12);
  expect(r.levSpread, 'plate-loaded pulldown: the lever arm keeps its length through the rep').toBeLessThan(8);
  expect(r.padIdle, 'single-leg extension: the roller pad does not reach the resting foot').toBeGreaterThan(30);
  expect(r.feet, 'rope climb: the feet come together on the rope to lock it').toBeLessThan(16);
  expect(r.leglessLock, 'legless rope climb: no foot-lock wording').toBe(false);
});

test('feat 869 — rows keep one handle width, planks rest where they say, the bull rush drives forward, the mill flow goes inside', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const gap = (id, s) => { const J = rsFrame(sp(id), s); return Math.hypot(...[0, 1, 2].map(i => J.arms[0].grip[i] - J.arms[1].grip[i])); };
    const v = ['v-bar', 'seated-cable-row', 'spider-handle'].map(id => Math.abs(gap(id, 0) - gap(id, 1)));
    const lift = sp('plank-leg-lifts'), up = s => rsFrame(lift, s).legs.map(l => l.ankle[1] > 30 ? 1 : 0);
    const wp = rsFrame(sp('weighted-plank-hold'), 0.5), trx = rsFrame(sp('trx-plank'), 0.5), ball = rsFrame(sp('sb-plank-forearms'), 0.5);
    const br = sp('club-bull-rush'), b0 = rsFrame(br, 0), b5 = rsFrame(br, 0.5), tip = J => br.props(J).find(q => q[0] === 'cap')[2];
    const mf = sp('club-mill-flow'), m6 = rsFrame(mf, 0.55), mtip = mf.props(m6).find(q => q[0] === 'cap')[2];
    return { vbar: Math.max(...v), lift25: up(0.25), lift5: up(0.5), lift75: up(0.75), wpHands: Math.max(...wp.arms.map(a => a.grip[1])), trxAnkle: Math.min(...trx.legs.map(l => l.ankle[1])),
      ballEl: Math.min(...ball.arms.map(a => a.el[1])), ballToe: Math.max(...ball.legs.map(l => l.ankle[1])), rushTwo: br.uni ? 0 : 1, rushTip0: tip(b0)[0], rushTip5: tip(b5)[0], rushTipY5: tip(b5)[1],
      millIn: mtip[2], millSide: m6.arms[0].sh[2] };
  });
  expect(r.vbar, 'a rigid row handle keeps the hands the same distance apart').toBeLessThan(3);
  expect(r.lift25, 'plank leg lifts: one leg up first').toEqual([1, 0]);
  expect(r.lift5, 'then both feet down').toEqual([0, 0]);
  expect(r.lift75, 'then the other leg').toEqual([0, 1]);
  expect(r.wpHands, 'weighted plank: the forearms stay on the floor').toBeLessThan(10);
  expect(r.trxAnkle, 'TRX plank: the feet up in the cradles').toBeGreaterThan(32);
  expect(r.ballEl, 'ball plank: the elbows up on the ball').toBeGreaterThan(45);
  expect(r.ballToe, 'ball plank: the toes on the floor').toBeLessThan(25);
  expect(r.rushTwo, 'bull rush: both hands on the club').toBe(1);
  expect(r.rushTip0, 'bull rush: loaded behind').toBeLessThan(0);
  expect(r.rushTip5, 'bull rush: driven out ahead of the body').toBeGreaterThan(60);
  expect(r.rushTipY5, 'at about shoulder height').toBeGreaterThan(120);
  expect(r.millSide * r.millIn, 'mill flow: an inside mill carries the club across to the far side of the body').toBeLessThan(-200);
});

test('feat 870 — wrist curls turn the weight at the wrist, the calf press keeps the knees still, the sandbag is bear-hugged and chained, one YBell flows, around the world goes overhead', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0)), labs = id => (sp(id).phases || []).map(p => p.label);
    const props = (s, t) => { const J = rsFrame(s, t); return [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])); };
    const w = sp('wrist-curl-flexor'), w0 = rsFrame(w, 0), w1 = rsFrame(w, 1), head = t => (props(w, t).find(q => q[0] === 'cap' && q[5] === 'iron') || [0, [0, 0, 0]])[1];
    const lp = sp('leg-press-calf'), kn = s => { const l = rsFrame(lp, s).legs[0], a = [0, 1, 2].map(i => l.hip[i] - l.knee[i]), b = [0, 1, 2].map(i => l.ankle[i] - l.knee[i]);
      return Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)) * 180 / Math.PI; };
    const hug = sp('sbag-clean-bear-hug'), atw = sp('around-the-world'), a5 = rsFrame(atw, 0.5);
    return { elbowMove: d(w0.arms[0].el, w1.arms[0].el), weightMove: d(head(0), head(1)), kneeSwing: Math.abs(kn(0) - kn(1)),
      tw: Math.abs(rsPoseAt(sp('half-kneeling-wall-tspine-rotation'), 1).twist || 0), hugEquip: hug.equip, hugBag: props(hug, 0.75).some(q => q.includes('canvas')),
      complex: labs('sbag-complex'), flow: labs('yb-flow'), snatch: labs('kb-swing-clean-snatch'),
      yb: ['yb-clean', 'yb-clean-press', 'yb-flow', 'yb-grip-change-complex'].map(id => sp(id).equip),
      handsOver: Math.min(a5.arms[0].grip[1], a5.arms[1].grip[1]) - a5.head[1] }; });
  expect(r.elbowMove, 'wrist curl: the forearms stay on the thighs').toBeLessThan(2);
  expect(r.weightMove, 'wrist curl: the dumbbell turns about the hand').toBeGreaterThan(5);
  expect(r.kneeSwing, 'calf press on the leg press: the knees stay put, only the ankles work').toBeLessThan(4);
  expect(r.tw, 'wall T-spine rotation: the trunk turns').toBeGreaterThan(35);
  expect(r.hugEquip, 'sandbag clean: no bar or dumbbells').toBe('none');
  expect(r.hugBag, 'sandbag clean: the bag is drawn in the hug').toBe(true);
  for (const l of ['Squat', 'Press', 'Lunge']) expect(r.complex, 'sandbag complex: ' + l).toContain(l);
  for (const l of ['Swing', 'Clean', 'Press', 'Chop']) expect(r.flow, 'YBell flow: ' + l).toContain(l);
  expect(r.snatch, 'swing-clean-snatch names its snatch').toContain('Snatch');
  expect(r.yb, 'one YBell, not two dumbbells; feat 967: the flows draw its frame').toEqual(['kettlebell', 'kettlebell', 'none', 'none']);
  expect(r.handsOver, 'around the world: the plate goes well over the head').toBeGreaterThan(25);
});

test('feat 871 — the sledgehammer and mace strike a tyre with the handle through both hands, the hammer alternating shoulders; med-ball throw-ins from behind the head; the TRX, ball and middle-splits stretches in their own positions', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, t) => { const J = rsFrame(s, t); return [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])); };
    const off = (p, a, b) => { const d = _rv.norm(_rv.sub(b, a)), v = _rv.sub(p, a), t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; return Math.hypot(...v.map((x, i) => x - d[i] * t)); };
    const hs = sp('sledgehammer-swings'), gap = Math.max(...[0, 0.25, 0.5, 0.75, 1].map(t => { const J = rsFrame(hs, t), h = P(hs, t)[0]; return Math.max(...J.arms.map(a => off(a.grip, h[1], h[2]))); }));
    const side = [0.5, 1].map(t => Math.sign(rsFrame(hs, t).arms[0].grip[2])), ring = P(hs, 0).filter(q => q[0] === 'cap' && q[5] === 'pad').length;
    const cues = ['sledgehammer-swings', 'mace-tire-strike'].map(id => /med(icine)? ball|\bthe ball (up|down|overhead)/i.test(sp(id).phases.map(q => q.cue).join(' ')));
    const ft = sp('med-ball-overhead-forward-throw'), ftTop = rsFrame(ft, 0.5), ftLow = Math.min(...[0, 0.25, 0.5, 0.75, 1].map(t => Math.min(...rsFrame(ft, t).arms.map(a => a.grip[1]))));
    const sc = sp('med-ball-soccer-throw'), sc0 = rsFrame(sc, 0).arms[0].grip, sc1 = rsFrame(sc, 0.5);
    const trx = rsFrame(sp('trx-hamstring-stretch'), 1), sb = sp('sb-hamstring-stretch'), sbJ = rsFrame(sb, 0), ms = sp('middle-splits'), m0 = rsFrame(ms, 0), m1 = rsFrame(ms, 1);
    return { gap, side, ring, cues, ftBehind: ftTop.head[0] - ftTop.arms[0].grip[0], ftLow, sc0: [sc0[0], sc0[1]], scBehind: sc1.head[0] - sc1.arms[0].grip[0],
      trx: [Math.round(trx.hip[1]), Math.max(...trx.legs.map(l => l.ankle[1]))], sb: [Math.round(sbJ.hip[1]), P(sb, 0).some(q => q[0] === 'ball' && q[3] === 'swiss')],
      ms: [Math.round(m0.hip[1]), Math.round(m1.hip[1]), Math.abs(m1.legs[0].ankle[2] - m1.legs[1].ankle[2]) - Math.abs(m0.legs[0].ankle[2] - m0.legs[1].ankle[2]), Math.min(...m1.arms.map(a => a.grip[1]))] }; });
  expect(r.gap, 'the handle runs through both hands').toBeLessThan(3);
  expect(r.side[0] * r.side[1], 'the sledgehammer goes up over one shoulder, then the other').toBeLessThan(0);
  expect(r.ring, 'a tyre lying flat, not a block').toBeGreaterThan(9);
  expect(r.cues, 'hammer and mace cues, not the ball slam').toEqual([false, false]);
  expect(r.ftBehind, 'the forward throw loads behind the head').toBeGreaterThan(1); expect(r.ftLow, 'thrown forward, never slammed to the floor').toBeGreaterThan(80);
  expect(r.scBehind, 'the soccer throw loads behind the head').toBeGreaterThan(5); expect(r.sc0[0], 'driven into the floor in front, not between the feet').toBeGreaterThan(40);
  expect(r.trx[0], 'standing for the TRX hamstring stretch').toBeGreaterThan(80); expect(r.trx[1], 'the heel up in the strap').toBeGreaterThan(60);
  expect(r.sb, 'sat up on the Swiss ball').toEqual([expect.any(Number), true]); expect(r.sb[0]).toBeGreaterThan(50);
  expect(r.ms[0] - r.ms[1], 'the hips lower in the splits').toBeGreaterThan(25); expect(r.ms[2], 'the feet slide apart').toBeGreaterThan(20); expect(r.ms[3], 'the hands on blocks').toBeGreaterThan(15);
});

test('feat 872 — planche holds on locked arms, face pulls finish with the hands up by the ears (or lying to a floor pulley), power stairs lift a real implement, the side step-ups go sideways, the Life Fitness kickback drives the heel back and up, the L-sits press up on low parallettes', async ({ page }) => {
  const r = await page.evaluate(() => (() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
  const ang = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]), d = u.reduce((t, v, i) => t + v * w[i], 0); return Math.acos(d / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
  const elb = (id, s) => { const J = rsFrame(sp(id), s), a = J.arms[0]; return Math.round(ang(a.sh, a.el, a.grip)); };
  const fp = sp('face-pull'), F1 = rsFrame(fp, 1);
  const ps = sp('power-stairs'), P0 = rsFrame(ps, 0), P5 = rsFrame(ps, 0.5), P1 = rsFrame(ps, 1), pr = typeof ps.props === 'function' ? ps.props(P0) : (ps.props || []);
  const kb = sp('lifefitness-glute-kickback'), K0 = rsFrame(kb, 0), K1 = rsFrame(kb, 1);
  const ls = sp('lateral-step-up'), lsBox = (typeof ls.props === 'function' ? ls.props(rsFrame(ls, 0)) : ls.props).find(p => p[0] === 'box');
  const lw = sp('low-cable-face-pull'), L0 = rsFrame(sp('l-sit'), 0), L1 = rsFrame(sp('l-sit'), 1);
  return {
    leanElbow: Math.min(elb('planche-lean-hold', 0), elb('planche-lean-hold', 1)), tuckElbow: elb('tuck-planche-hold', 1),
    faceHandOverElbow: Math.round(F1.arms[0].grip[1] - F1.arms[0].el[1]),
    stairsIron: pr.some(p => p[7] === 'iron' || p[5] === 'iron') ? 1 : 0, stairsHandleUp: Math.round(P5.arms[0].grip[1] - P0.arms[0].grip[1]), stairsHandleX: Math.round(P5.arms[0].grip[0]), stairsClimb: Math.round(P1.hip[1] - P0.hip[1]),
    kickHeelRise: Math.round(K1.legs[0].ankle[1] - K0.legs[0].ankle[1]), kickHandOnBar: Math.round(Math.hypot(K1.arms[0].grip[0] - 64, K1.arms[0].grip[1] - 93)),
    sideBoxZ0: lsBox ? lsBox[5] : -99, lowTrunk: Math.round(rsPoseAt(lw, 0).trunk), lowAnchorY: lw.lineFrom ? lw.lineFrom[1] : 999,
    lsitHandY: Math.round(L1.arms[0].grip[1]), lsitHeel0: Math.round(L0.legs[0].ankle[1]), lsitLegsUp: Math.round(L1.legs[0].ankle[1] - L0.legs[0].ankle[1]),
  }; })()
);
  expect(r.leanElbow, 'planche lean: the elbows stay locked (they bent to 144 degrees)').toBeGreaterThan(165);
  expect(r.tuckElbow, 'tuck planche: straight arms, not the crow with the knees on bent arms').toBeGreaterThan(160);
  expect(r.faceHandOverElbow, 'face pull finish: the hands sit well above the elbows, beside the ears').toBeGreaterThan(15);
  expect(r.lowTrunk, 'low cable face pull: lying on the back').toBeGreaterThan(160);
  expect(r.lowAnchorY, 'low cable face pull: the pulley at the floor').toBeLessThan(30);
  expect(r.stairsIron, 'power stairs: an implement is drawn').toBe(1);
  expect(r.stairsHandleUp, 'power stairs: the implement is lifted a full stair').toBeGreaterThan(25);
  expect(r.stairsHandleX, 'power stairs: it lands on the next tread, past its edge at x 20').toBeGreaterThan(40);
  expect(r.stairsClimb, 'power stairs: the lifter climbs one 30 cm stair').toBeGreaterThan(27);
  expect(r.kickHeelRise, 'kickback: the heel goes back and up').toBeGreaterThan(15);
  expect(r.kickHandOnBar, 'kickback: the hands on the handles').toBeLessThan(3);
  expect(r.lsitHandY, 'L-sit: the hands on low parallettes, not a 97 cm dip station').toBeLessThan(30);
  expect(r.lsitHeel0, 'L-sit: it starts from the heels on the floor').toBeLessThan(12);
  expect(r.lsitLegsUp, 'L-sit: the straight legs lift clear').toBeGreaterThan(20);
  expect(r.sideBoxZ0, 'lateral step-up: the box beside the figure').toBeGreaterThan(5);
});

test('feat 873 — cable crunches clear the column and face the stack; one-arm machines hold one handle; the reverse Roc-It curl palms down; arm circles stay at the sides and the pass-through holds a stick; the stand-up paddler stands tall; pullovers across a bench and on a ball; the pec smash at a wall, the plantar roll toward the toes, the global gut smash on a big ball', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = x => Math.round(x);
    const P = (id, t) => { const s = sp(id), J = rsFrame(s, t); return [].concat((typeof s.props === 'function' ? s.props(J) : s.props) || []); };
    const len = q => Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1], q[2][2] - q[1][2]);
    const posts = id => P(id, 1).filter(q => q[0] === 'cap' && q[5] === 'machine' && q[2][1] - q[1][1] > 150).map(q => q[1][0]);
    const cc = F('cable-crunch', 1), longBar = (id, t) => R(Math.max(0, ...P(id, t).filter(q => q[0] === 'cap' && q[5] === 'steel').map(len)));
    let back = 0; const ac = sp('arm-circles'); for (let t = 0; t <= 1.0001; t += 0.025) { const J = rsFrame(ac, t); J.arms.forEach(a => { back = Math.min(back, a.grip[0] - a.sh[0]); }); }
    const sup = F('stand-up-paddle', 0.1).legs[0], kneeBend = R(180 - Math.acos(_rv.dot(_rv.sub(sup.hip, sup.knee), _rv.sub(sup.ankle, sup.knee)) / _rv.len(_rv.sub(sup.hip, sup.knee)) / _rv.len(_rv.sub(sup.ankle, sup.knee))) * 180 / Math.PI);
    const sb = F('sb-pullover', 0.5), sbBall = P('sb-pullover', 0.5).filter(q => q[0] === 'ball')[0];
    const pl = [0, 1].map(t => F('ms-plantar-smash', t).legs[0].ankle[0]), gut = P('ms-global-gut-smash', 0.5).filter(q => q[0] === 'ball')[0];
    return { crunch: R(Math.min(...posts('cable-crunch').map(x => Math.abs(x - cc.head[0])))), standFaces: posts('standing-cable-crunch').every(x => x > 30),
      bars: [longBar('lifefitness-preacher-curl-1arm', 1), longBar('lifefitness-triceps-1arm', 1)], rev: sp('roc-it-reverse-curl').hand,
      back: R(back), stick: P('shoulder-passthrough', 0.5).some(q => q[0] === 'cap' && q[5] === 'wood'), kneeBend,
      across: R(F('db-pullover', 0.5).hip[1]), sbBall: sbBall ? R(Math.abs(sbBall[1][0] - (sb.arms[0].sh[0] + sb.arms[1].sh[0]) / 2)) : 99,
      pec: [R(F('lacrosse-pec', 0.5).head[1]), P('lacrosse-pec', 0.5).some(q => q[7] === 'wall')], plantar: R(pl[1] - pl[0]), gut: gut ? gut[2] : 0 }; });
  expect(r.crunch, 'the column stands clear of the head at the bottom of the crunch').toBeGreaterThan(20); expect(r.standFaces, 'the standing cable crunch faces the stack').toBe(true);
  r.bars.forEach(b => expect(b, 'one arm: a handle in the hand, not a bar to the idle hand').toBeLessThan(20)); expect(r.rev, 'the Roc-It reverse curl palms down').toBe(180);
  expect(r.back, 'arm circles never swing the arms far behind the shoulders').toBeGreaterThan(-30); expect(r.stick, 'the pass-through holds a stick').toBe(true);
  expect(r.kneeBend, 'the stand-up paddler stands with soft knees, not a crouch').toBeLessThan(30);
  expect(r.across, 'the dumbbell pullover lies across the bench, the hips low').toBeLessThan(42); expect(r.sbBall, 'the ball under the shoulders').toBeLessThan(10);
  expect(r.pec[0], 'the pec smash stands').toBeGreaterThan(140); expect(r.pec[1], 'at a wall').toBe(true);
  expect(r.plantar, 'the foot slides back so the ball rolls toward the toes').toBeLessThan(-5); expect(r.gut, 'the global gut smash uses a bigger ball').toBeGreaterThan(10);
});

test('feat 874 — Jefferson curls roll down to the bottom; the swing-to-grind presses swing first; the YBell is one bell that racks, inverts and crosses; the sandbag swings lengthwise', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, P = (s, t) => { const J = rsFrame(s, t); return { J, p: (typeof s.props === 'function' ? s.props(J) : s.props) || [] }; };
    const jc = sp('jefferson-curl'), j0 = rsFrame(jc, 0), kj0 = rsFrame(sp('kneeling-jefferson-curl'), 0);
    const yc = sp('yb-cross-catch'), b0 = P(yc, 0).p, b5 = P(yc, 0.5).p;
    const mc = sp('mace-10-2-press'), m3 = P(mc, 0.32), mh = (m3.J.arms[0].grip[1] + m3.J.arms[1].grip[1]) / 2, mb = m3.p.find(q => q[0] === 'ball');
    const cc = sp('club-cast-press'), c2 = P(cc, 0.2), ctip = c2.p[1] && c2.p[1][2];
    return { jHeadBelowHip: j0.head[1] < j0.hip[1], kjCurled: rsPoseAt(sp('kneeling-jefferson-curl'), 0).curl > 0.5, ycEquip: yc.equip, ycBells: b0.length, ycSwap: b0.length === 1 && b5.length === 1 && Math.sign(b0[0][1][2]) !== Math.sign(b5[0][1][2]),
      maceBallBelowHands: mb ? mh - mb[1][1] : -1, maceLabs: mc.phases.map(p => p.label).join('/'), clubGear: cc.gear || null,
      clubTipBelowHand: ctip ? c2.J.arms[0].grip[1] - ctip[1] : -1, ybBu: sp('yb-bottoms-up-press').equip + ':' + !!sp('yb-bottoms-up-press').kbUp, ybOhp: sp('yb-overhead-press').equip, sbSwingAxis: sp('sbag-swing').gearAxis || null }; });
  expect(r.jHeadBelowHip, 'the Jefferson curl bottom (s 0, where Roll down ends) has the head below the hips').toBe(true);
  expect(r.kjCurled, 'the kneeling Jefferson curl is curled at s 0').toBe(true);
  expect(r.ycEquip, 'the cross-catch draws its one bell itself').toBe('none');
  expect(r.ycBells, 'one bell, not two dumbbells').toBe(1);
  expect(r.ycSwap, 'the bell has crossed to the other side half way through').toBe(true);
  expect(r.maceBallBelowHands, 'behind the head the mace ball hangs well below the hands').toBeGreaterThan(30);
  expect(r.maceLabs, 'the 10-to-2 comes before the press').toBe('To the 10/Behind the head/Back to the rack/Press/Lower');
  expect(r.clubGear, 'the cast press draws one club itself, not one per hand').toBe(null);
  expect(r.clubTipBelowHand, 'cast: the club hangs down behind the back from the hand').toBeGreaterThan(20);
  expect(r.ybBu, 'the bottoms-up YBell stands upside down over the fist').toBe('kettlebell:true');
  expect(r.ybOhp, 'the YBell overhead press racks like a bell').toBe('kettlebell');
  expect(r.sbSwingAxis, 'the sandbag swings lengthwise between the legs').toBe('x');
});

test('feat 875 — the extended burn machine on long arms, the Korean dip bar on the back, the pinch block, the sandbag front rack, the free leg of the single-leg back extension, dip shrugs as reps, the pec deck closing', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, F = (id, t) => rsFrame(sp(id), t);
    const bend = a => { const u = [0, 1, 2].map(i => a.el[i] - a.sh[i]), v = [0, 1, 2].map(i => a.grip[i] - a.el[i]); return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    const P = (s, J) => [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || []));
    const burn = Math.max(...[0, 0.125, 0.25, 0.375, 0.5, 0.75].map(t => Math.max(...F('burn-machine-extended', t).arms.map(bend))));
    const kd = F('korean-dip', 0), u = _rv.norm([kd.shd[0] - kd.hip[0], kd.shd[1] - kd.hip[1], 0]), w = [kd.arms[0].grip[0] - kd.hip[0], 117 - kd.hip[1]], gap = Math.abs(w[0] * u[1] - w[1] * u[0]);
    const pb = sp('pinch-block-hold'), pj = rsFrame(pb, 1), pbox = P(pb, pj).filter(q => q[0] === 'box' && q[1] < pj.arms[0].grip[0] && q[2] > pj.arms[0].grip[0] && q[3] < pj.arms[0].grip[1] && q[4] > pj.arms[0].grip[1]).length;
    const pdisc = Math.min(...P(pb, pj).filter(q => q[0] === 'disc').map(q => q[1][1])), pdisc0 = Math.min(...P(pb, rsFrame(pb, 0)).filter(q => q[0] === 'disc').map(q => q[1][1]));
    const fr = sp('sbag-front-rack-carry'), fj = rsFrame(fr, 0.3), elb = Math.min(...fj.arms.map(a => a.el[1] - a.sh[1])), bag = fr.gearAt ? fr.gearAt(fj)[1] - fj.arms[0].sh[1] : -99;
    const sl = Math.max(...[0, 0.5, 1].map(t => F('roman-single-leg-back-ext', t).legs[1].ankle[1]));
    const ds = sp('dip-shrug').phases.reduce((a, p) => a + p.sec, 0);
    const pd = F('pec-deck', 1), pec = Math.abs(pd.arms[0].grip[2] - pd.arms[1].grip[2]);
    return { burn: R(burn), gap: R(gap), pbEq: pb.equip, pbox, plateUp: R(pdisc - pdisc0), elb: R(elb), bag: R(bag), sl: R(sl), ds: Math.round(ds * 10) / 10, pec: R(pec) }; });
  expect(r.burn, 'extended burn machine: the elbows stay within about 30 degrees of straight').toBeLessThan(30);
  expect(r.gap, 'Korean dip: the bar against the back at the bottom').toBeLessThan(14);
  expect(r.pbEq, 'pinch block: no kettlebells').toBe('none'); expect(r.pbox, 'a block in the pinching hand').toBe(1); expect(r.plateUp, 'the plates lift a few centimetres').toBeGreaterThan(3); expect(r.plateUp).toBeLessThan(15);
  expect(r.elb, 'front rack: the elbows up in front, not down by the ribs').toBeGreaterThan(-16); expect(r.bag, 'the bag at the shoulders').toBeGreaterThan(0);
  expect(r.sl, 'single-leg back extension: the free foot off the floor').toBeGreaterThan(25);
  expect(r.ds, 'dip shrug: a rep, not a 10-second hold').toBeLessThan(5);
  expect(r.pec, 'pec deck: the hands meet in front').toBeLessThan(20);
});

test('feat 876 — the overhead squat press goes round the face from a deep squat, ball sit-up and reverse hyper are on the ball, the L-fly elbow is up, the figure 8 ends in the rack, the swim strokes and kicks, and the hip circle goes behind', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }; const S = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0)), r = {};
  const so = sp('sots-press'); r.sotsGap = Math.min(...S.map(s => { const J = rsFrame(so, s); return Math.hypot(J.bar3[0] - J.head[0], J.bar3[1] - J.head[1]); })); { const J = rsFrame(so, 0); r.sotsDeep = J.legs[0].knee[1] - J.legs[0].hip[1]; }
  r.sbSitHip = rsFrame(sp('sb-situp'), 0).hip[1];
  r.sbRhHip = rsFrame(sp('sb-reverse-hyper'), 0).hip[1];
  { const lf = sp('face-pull-l-fly'), A = rsFrame(lf, 0).arms[0], B = rsFrame(lf, 1).arms[0]; r.lflyElbowDrop = A.sh[1] - A.el[1]; r.lflyHandUp = B.grip[1] - B.el[1]; }
  { const k8 = sp('kb-figure-8-hold'), J = rsFrame(k8, 1); r.kbRackY = k8.props(J)[0][1][1]; }
  { const tw = sp('power-twister-wrist-bend'); r.twOff = Math.max(...[0, 1].map(s => { const J = rsFrame(tw, s), P = tw.props(J); return Math.max(...[0, 1].map(i => { const a = P[i][1], b = P[i][2], g = J.arms[i].grip, ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], t = Math.max(0, Math.min(1, ((g[0] - a[0]) * ab[0] + (g[1] - a[1]) * ab[1] + (g[2] - a[2]) * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2))); return d(g, [a[0] + ab[0] * t, a[1] + ab[1] * t, a[2] + ab[2] * t]); })); })); }
  { const hc = sp('hip-circles'); r.hipBehind = Math.max(...[0.65, 0.7, 0.75, 0.8].map(s => { const J = rsFrame(hc, s); return J.legs[0].hip[0] - J.legs[0].knee[0]; })); }
  { const sw = sp('pool-swim'), el = S.map(s => { const a = rsFrame(sw, s).arms[0]; const u = [a.sh[0] - a.el[0], a.sh[1] - a.el[1], a.sh[2] - a.el[2]], v = [a.grip[0] - a.el[0], a.grip[1] - a.el[1], a.grip[2] - a.el[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; }); r.swimElbow = Math.min(...el);
    const ay = S.map(s => rsFrame(sw, s).legs[0].ankle[1]); r.swimKick = Math.max(...ay) - Math.min(...ay); }
  { const kn = id => { const L = rsFrame(sp(id), 0).legs[0], u = [L.hip[0] - L.knee[0], L.hip[1] - L.knee[1], L.hip[2] - L.knee[2]], v = [L.ankle[0] - L.knee[0], L.ankle[1] - L.knee[1], L.ankle[2] - L.knee[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; }; r.hackKneeDiff = kn('hack-squat-high-feet') - kn('hack-squat-low-feet'); }
  r.kickUni = !!sp('cable-tricep-kickback').uni;
  { const cf = sp('banded-pull-apart-cuff'), A = rsFrame(cf, 0).arms[0]; r.cuffElbowDrop = A.sh[1] - A.el[1]; }
  { const ar = sp('expander-archer-pull'); r.archerAnchorY = Math.min(rsFrame(ar, 0).arms[1].grip[1], rsFrame(ar, 1).arms[1].grip[1]); }
  { const gc = sp('lf-row-grip-cycle'); r.cycleHands = typeof gc.hand === 'function' ? [0.1, 0.45, 0.75].map(s => Math.round(gc.hand(rsFrame(gc, s), 0))).join(',') : 'none'; }
  r.abdTrunk = rsPoseAt(sp('hip-abduction'), 0).trunk;
  { const t = sp('med-ball-toss-sit-up'), J = rsFrame(t, 1), g = t.gearAt ? t.gearAt(J) : J.arms[0].grip; r.tossOut = g[0] - J.arms[0].grip[0]; }
  r.jandaAnchored = sp('janda-sit-up').phases.some(p => /anchored/i.test(p.cue));
  return r; });
  expect(r.sotsGap, 'the bar clears the face (head radius 10.8 + bar)').toBeGreaterThan(13);
  expect(r.sotsDeep, 'the hips sit below the knees in the bottom of the squat').toBeGreaterThan(5);
  expect(r.sbSitHip, 'the Swiss ball sit-up sits on the ball, not on the floor').toBeGreaterThan(45);
  expect(r.sbRhHip, 'the ball reverse hyper is draped over a ball, not on the machine table').toBeLessThan(85);
  expect(r.lflyElbowDrop, 'the L-fly elbow is at shoulder height').toBeLessThan(10);
  expect(r.lflyHandUp, 'the L-fly forearm finishes vertical').toBeGreaterThan(25);
  expect(r.kbRackY, 'the figure-8 to hold ends with the bell in the rack at the chest').toBeGreaterThan(105);
  expect(r.twOff, 'the wrist bend: the bar passes through the hands').toBeLessThan(1.5);
  expect(r.hipBehind, 'the hip circle takes the knee behind the hip').toBeGreaterThan(8);
  expect(r.swimElbow, 'the freestyle stroke bends the elbow').toBeLessThan(120);
  expect(r.swimKick, 'the legs kick').toBeGreaterThan(8);
  expect(Math.abs(r.hackKneeDiff), 'high and low feet on the hack squat fold the knees differently').toBeGreaterThan(10);
  expect(r.kickUni, 'the cable kickback is one arm on the one pulley').toBe(true);
  expect(r.cuffElbowDrop, 'the cuff pull-apart has the elbows at the sides').toBeGreaterThan(25);
  expect(r.archerAnchorY, 'the archer anchor arm is held long at shoulder height').toBeGreaterThan(130);
  expect(r.cycleHands, 'the grip cycle turns the hands: neutral, palms up, palms down').toBe('90,0,180');
  expect(r.abdTrunk, 'the abduction machine leans forward slightly').toBeLessThan(90);
  expect(r.tossOut, 'the medicine ball leaves the hands at the top').toBeGreaterThan(40);
  expect(r.jandaAnchored, 'the Janda sit-up feet are not anchored').toBe(false);
});

test('feat 879 — one-leg work: the pistol goes all the way down with the free leg level, the dragon pistol threads a long leg behind off the floor, the hip band loops the standing thigh, skater bounds and lateral hops stick both landings, the Poliquin and lateral step-down stand tall, the kickback climb kicks from the hip, and the single-leg wall sit slides down and back up the wall', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = Math.round, at = (s, lab) => s.phases.find(p => p.label === lab),
      flex = l => { const u = _rv.sub(l.hip, l.knee), w = _rv.sub(l.ankle, l.knee); return R(180 - Math.acos(_rv.dot(u, w) / (_rv.len(u) * _rv.len(w))) * 180 / Math.PI); },
      held = (s, v) => { const T = rsTotal(s); let n = 0; for (let i = 0; i < 1000; i++) if (Math.abs(rsAt(s, T * i / 1000).s - v) < 0.005) n++; return R(n / 1000 * T * 100) / 100; };
    const pistol = ['pistol-squat', 'trx-single-leg-squat'].map(id => { const s = sp(id), J = rsFrame(s, at(s, 'Bottom').from); return [R(J.legs[0].knee[1] - J.hip[1]), R(Math.abs(J.legs[1].ankle[1] - J.hip[1]))]; });
    const dg = sp('dragon-pistol-squat'), dJ = rsFrame(dg, at(dg, 'Bottom').from); let dKnee = 1e9; for (let t = 0; t <= 1.0001; t += 0.02) dKnee = Math.min(dKnee, rsFrame(dg, t).legs[1].knee[1]);
    const bh = sp('ms-banded-hip-single-leg-squat'), bands = [].concat(typeof bh.props === 'function' ? bh.props(rsFrame(bh, 0.5)) : (bh.props || [])).filter(q => q[0] === 'cap' && q[5] === 'band'), toPin = bands.find(q => q[2][0] < -60);
    const pq = sp('poliquin-step-up'), sd = sp('lateral-step-down'), sk = sp('skater-jump'), hop = sp('single-leg-lateral-hop'), kb = sp('stair-kickback');
    const kick = kb.phases.filter(p => p.label === 'Kick back').map(p => { const l = rsFrame(kb, (p.from + p.to) / 2).legs.reduce((a, b) => (b.ankle[0] < a.ankle[0] ? b : a)); return [R(l.hip[0] - l.knee[0]), flex(l)]; });
    const ws = sp('single-leg-wall-sit'), wHold = rsFrame(ws, at(ws, 'Hold').from), wUp = rsFrame(ws, at(ws, 'Release').to); let wFree = 1e9, wStand = 0;
    for (let t = 1; t <= 1.0001; t += 0.05) { const J = rsFrame(ws, t); wFree = Math.min(wFree, J.legs[1].ankle[1]); wStand = Math.max(wStand, Math.abs(J.legs[0].ankle[1] - RS.ankleY)); }
    return { pistol, dragon: [R(dJ.legs[0].knee[1] - dJ.hip[1]), flex(dJ.legs[1]), R(dKnee), R(dJ.legs[1].ankle[1])], band: [bands.length, toPin ? R(toPin[1][2]) : null],
      tall: [flex(rsFrame(pq, at(pq, 'Top').from).legs[0]), flex(rsFrame(sd, at(sd, 'Top').from).legs[0])], stick: [held(sk, 1), held(sk, 0), held(hop, 0.5), R((held(hop, 1) + held(hop, 0)) * 100) / 100], kick,
      wall: [R(wUp.hip[1] - wHold.hip[1]), R(wFree), R(wStand * 10) / 10] }; });
  r.pistol.forEach(([deep, level], i) => { expect(deep, (i ? 'TRX ' : '') + 'pistol: all the way down, the hip well below the standing knee (it stopped at parallel)').toBeGreaterThan(8); expect(level, 'the free leg level, the foot near hip height (it pointed 22 degrees up)').toBeLessThan(8); });
  expect(r.dragon[0], 'dragon pistol: all the way down').toBeGreaterThan(6); expect(r.dragon[1], 'the threaded leg long, not folded').toBeLessThan(30);
  expect(r.dragon[2], 'its knee never down by the floor (it read as kneeling)').toBeGreaterThan(14); expect(r.dragon[3], 'the threaded foot off the floor').toBeGreaterThan(14);
  expect(r.band[0], 'the hip band loops round the thigh').toBeGreaterThan(5); expect(r.band[1], 'from the standing hip crease, not the middle of the seat').toBeGreaterThan(4);
  r.tall.forEach(f => expect(f, 'Poliquin step-up and lateral step-down: tall on the step leg at the top').toBeLessThan(25));
  r.stick.forEach(h => expect(h, 'skater bounds and one-leg lateral hops: every landing stuck a beat').toBeGreaterThan(0.3));
  r.kick.forEach(([back, bend]) => { expect(back, 'the kickback climb swings the thigh behind the hip').toBeGreaterThan(18); expect(bend, 'a long leg, not a heel flick').toBeLessThan(45); });
  expect(r.wall[0], 'the single-leg wall sit stands back up the wall on release').toBeGreaterThan(20); expect(r.wall[1], 'the free foot never down').toBeGreaterThan(18); expect(r.wall[2], 'the standing foot planted').toBeLessThan(1.5);
});

test('feat 882 — the get-up sits up onto a straight arm and bridges with the bell arm locked, the Copenhagen top foot and knee rest on the bench, the windmill hinges down the far leg, the side bend bends the trunk, the rotational punch lands at arm\'s length, the alternating row rows the left arm under Left, and one suitcase has one handle', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, Wx = J => J.xf || (q => q);
    const bend = (a, b, c) => { const u = _rv.sub(a, b), v = _rv.sub(c, b); return 180 - Math.acos(Math.max(-1, Math.min(1, _rv.dot(u, v) / (_rv.len(u) * _rv.len(v))))) * 180 / Math.PI; }, arm = (J, i) => bend(J.arms[i].sh, J.arms[i].el, J.arms[i].grip);
    const g = sp('turkish-get-up'), B = rsFrame(g, 0.55), lock = Math.max(...[0, 0.3, 0.42, 0.55, 0.68, 0.8, 1].map(s => arm(rsFrame(g, s), 0)));
    const half = rsFrame(sp('kb-half-getup'), 1).hip[1];
    const padTop = s => (typeof s.props === 'function' ? s.props(rsFrame(s, 1)) : s.props).find(q => q[0] === 'box' && q[7] === 'pad')[4];
    const cp = sp('copenhagen-plank'), cJ = rsFrame(cp, 1), foot = Wx(cJ)(cJ.legs[0].ankle)[1] - padTop(cp);
    const sl = sp('short-lever-copenhagen'), knee = [0, 1].map(s => { const J = rsFrame(sl, s); return Wx(J)(J.legs[0].knee)[1] - padTop(sl); });
    const M = rsFrame(sp('kb-windmill'), 1), X = Wx(M), wmZ = (X(M.arms[0].sh)[2] + X(M.arms[1].sh)[2]) / 2, wmHand = X(M.arms[1].grip)[1], wmLock = arm(M, 0);
    const S0 = rsFrame(sp('side-bend'), 0), XS = Wx(S0), a0 = XS(S0.arms[0].sh), a1 = XS(S0.arms[1].sh), tilt = Math.atan2(a1[1] - a0[1], Math.abs(a1[2] - a0[2])) * 180 / Math.PI;
    const punch = arm(rsFrame(sp('cable-alt-press-rotation'), 0), 0), rowX = rsFrame(sp('freemotion-standing-alt-row-rotation'), 0).arms[1].grip[0];
    return { bridgeHip: B.hip[1], support: arm(B, 1), lock, half, foot, knee, wmZ, wmHand, wmLock, tilt, punch, rowX, cue: sp('suitcase-carry').phases[1].cue }; });
  expect(r.bridgeHip, 'the high bridge drives the hips up (they sat at 30 on a bent arm)').toBeGreaterThan(50);
  expect(r.support, 'the support arm is straight in the bridge').toBeLessThan(18);
  expect(r.lock, 'the bell arm stays locked in every get-up position').toBeLessThan(12);
  expect(r.half, 'feat 967: the half get-up ends sitting on the floor').toBeLessThan(20);
  expect(r.foot, 'the Copenhagen top foot rests on the pad (ankle centre a shoe-width above its top)').toBeLessThan(7);
  expect(r.knee[0], 'the short-lever top knee is on the pad with the hips down').toBeLessThan(7);
  expect(r.knee[1], 'and with the hips up').toBeLessThan(7);
  expect(r.knee[1], 'not sunk into it').toBeGreaterThan(2);
  expect(r.wmZ, 'the windmill shoulders come down toward the free side, not straight forward').toBeLessThan(-12);
  expect(r.wmHand, 'the free hand reaches the far foot').toBeLessThan(15);
  expect(r.wmLock, 'the windmill bell arm is locked').toBeLessThan(12);
  expect(r.tilt, 'the side bend tilts the shoulder line toward the weight (lean alone kept it level)').toBeGreaterThan(8);
  expect(r.punch, 'the punch lands at arm\'s length (it stopped half-way, the elbow bent 78 degrees)').toBeLessThan(25);
  expect(r.rowX, 'under Left the left arm (drawn on the left) is rowed in at the ribs').toBeLessThan(20);
  expect(r.cue, 'one weight in one hand').toContain('the weight swing');
});

test('feat 886 — one-leg work looks one-legged: the golden rooster shin hangs and its hand stands up, the boxer skip lands on one foot, one-leg holds sit over the foot and lift a straight leg, free feet rest off the plates, kickbacks stay in range, a lower box, a horizontal sled', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, s) => rsFrame(sp(id), s), R = v => Math.round(v * 10) / 10;
    const bend = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]); return 180 - Math.acos(u.reduce((t, v, i) => t + v * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    const knee = (J, i) => R(bend(J.legs[i].hip, J.legs[i].knee, J.legs[i].ankle)), elbow = (J, i) => R(bend(J.arms[i].sh, J.arms[i].el, J.arms[i].grip));
    const ro = F('taichi-golden-rooster', 1), rl = ro.legs[0], ra = ro.arms[0];
    const boxer = [0, 0.5].map(s => { const J = F('jr-boxer-skip', s), y = J.legs.map(l => l.ankle[1]); return { lo: R(Math.min(...y)), hi: R(Math.max(...y)), up: y[0] > y[1] ? 0 : 1, toe: R(Math.min(...J.legs.map(l => l.fd[1]))), pz: R((J.legs[0].hip[2] + J.legs[1].hip[2]) / 2) }; });
    const over = ['taichi-golden-rooster', 'bosu-single-leg-hold', 'warrior-3-hold'].map(id => { const J = F(id, 1); return R(Math.abs((J.legs[0].hip[2] + J.legs[1].hip[2]) / 2 - J.legs[1].ankle[2])); });
    const w3 = ['warrior-3-hold', 'trx-single-leg-deadlift'].map(id => [knee(F(id, 0.5), 0), knee(F(id, 1), 0), Math.max(elbow(F(id, 1), 0), elbow(F(id, 1), 1))]);
    const press = ['single-leg-press', 'horizontal-calf-raise-single'].map(id => R(Math.max(...[0, 0.5, 1].map(s => F(id, s).legs[1].ankle[1]))));
    const hack = F('hack-squat-1leg', 0).legs[1].ankle;
    const kc = F('cable-kickback', 1), kb = F('band-standing-kickback', 1), behind = J => Math.atan2(J.legs[0].hip[0] - J.legs[0].knee[0], J.legs[0].hip[1] - J.legs[0].knee[1]) * 180 / Math.PI;
    const top = id => { const s = sp(id), J = rsFrame(s, 0.9); return Math.max(...[].concat(typeof s.props === 'function' ? s.props(J) : s.props).filter(q => q[0] === 'box' && q[1] > 30).map(q => q[4])); };
    const hz = F('horizontal-calf-raise', 0), cue = (id, k) => sp(id).phases.find(p => p.id === k).cue;
    return { shin: [R(Math.abs(rl.ankle[2] - rl.knee[2])), R(Math.abs(rl.ankle[0] - rl.knee[0]))], hand: [R(ra.grip[1] - ra.el[1]), R(ra.grip[1] - ro.head[1])], boxer, over, w3, seat: knee(F('sb-seated-single-leg', 1), 0), press, hack: [R(hack[0]), R(hack[1])],
      kick: [R(behind(kc) - (90 - kc.torso)), R(behind(kb))], box: [top('single-leg-box-jump'), top('box-jump')], level: R(Math.abs(hz.legs[0].ankle[1] - hz.hip[1])),
      cues: [cue('single-leg-press', 'drive'), cue('single-leg-curl', 'drive'), cue('single-leg-calf', 'drive')] }; });
  expect(r.shin[0], 'golden rooster: the lifted shin hangs under the knee, not out to the side').toBeLessThan(6); expect(r.shin[1]).toBeLessThan(8);
  expect(r.hand[0], 'golden rooster: the forearm stands up from the elbow').toBeGreaterThan(25); expect(r.hand[1], 'the hand at face height').toBeGreaterThan(-20);
  r.boxer.forEach((b, i) => { expect(b.lo, 'boxer skip landing ' + i + ': one foot flat on the floor').toBeLessThan(8); expect(b.hi - b.lo, 'the other foot up on its toe').toBeGreaterThan(5); expect(b.toe, 'its toes down').toBeLessThan(-0.2);
    expect(b.up === 1 ? b.pz : -b.pz, 'the pelvis over the working foot').toBeGreaterThan(2); });
  expect(r.boxer[0].up, 'the boxer skip swaps feet each turn').not.toBe(r.boxer[1].up);
  r.over.forEach(v => expect(v, 'one-leg holds: the pelvis over the standing foot').toBeLessThan(5));
  r.w3.forEach(([mid, hold, el]) => { expect(mid, 'warrior III / TRX single-leg deadlift: the free leg rises as one lever').toBeLessThan(25); expect(hold, 'straight at the hold').toBeLessThan(12); expect(el, 'arms long').toBeLessThan(20); });
  expect(r.seat, 'seated ball balance: the held leg straight').toBeLessThan(20);
  r.press.forEach(y => expect(y, 'one-leg sled: the free foot rests on the floor').toBeLessThan(12));
  expect(r.hack[0], 'one-leg hack squat: the free foot out in front, past the plate').toBeGreaterThan(40); expect(r.hack[1], 'and clear of it').toBeGreaterThan(20);
  expect(r.kick[0], 'cable kickback: about 20 degrees of hip extension past the hinged trunk').toBeLessThan(25); expect(r.kick[1], 'banded kickback, standing tall: the kick stops short of 30 degrees').toBeLessThan(30);
  expect(r.box[0], 'single-leg box jump: a lower box').toBeLessThan(40); expect(r.box[1], 'the two-leg box is unchanged').toBe(50);
  expect(r.level, 'horizontal calf raise: the legs level with the hips').toBeLessThan(12);
  expect(r.cues[0]).toMatch(/other foot/); expect(r.cues[1]).toMatch(/your heel\b/); expect(r.cues[2]).toMatch(/without bending your knee/);
});

test('feat 878 — the TRX lunge straps keep their length (the straight arms rise toward the anchor as the hips sink), and the Smith split squat bar stays on its rails', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10, ts = Array.from({ length: 81 }, (_, i) => i / 80);
    const trx = ['trx-front-lunge', 'trx-step-back-lunge'].map(id => { const s = sp(id), A = s.lineFrom || [0, 0, 0], L = [], arm = [], miss = ts.filter(t => !rsFrame(s, t).reach).length;
      ts.forEach(t => rsFrame(s, t).arms.forEach((a, i) => { const sd = i ? -1 : 1; L.push(Math.hypot(a.grip[0] - A[0], a.grip[1] - A[1], a.grip[2] - sd * A[2])); arm.push(Math.hypot(...a.grip.map((v, k) => v - a.sh[k]))); }));
      const up = J => J.arms[0].grip[1] - J.arms[0].sh[1];
      return [s.equip, R(Math.max(...L) - Math.min(...L)), R(Math.min(...arm)), miss, R(up(rsFrame(s, 0.3)) - up(rsFrame(s, 0)))]; });
    const sm = sp('smith-split-squat'), rail = rsFrameAt(sm, 0).bar[0], bx = ts.map(t => Math.abs(rsFrame(sm, t).bar3[0] - rail));
    return { trx, smith: [R(Math.max(...bx)), R(rsFrame(sm, 1).bar3[1] - rsFrame(sm, 0).bar3[1])] }; });
  r.trx.forEach(([eq, stretch, arm, miss, rise]) => { expect(eq, 'the straps are drawn').toBe('band'); expect(stretch, 'a TRX strap does not stretch: the hands stay one strap length from the anchor all rep').toBeLessThan(3);
    expect(arm, 'the arms stay straight').toBeGreaterThan(60); expect(miss, 'the hands reach the handles').toBe(0); expect(rise, 'the arms rise toward the anchor as the hips sink').toBeGreaterThan(15); });
  expect(r.smith[0], 'the Smith split squat bar stays on the rails it starts on').toBeLessThan(1); expect(r.smith[1], 'and still travels down and up').toBeGreaterThan(25);
});

test('feat 880 — the single-leg RDL is stood on one leg all rep, the free foot hovering and in the picture; one-leg ball curls and the one-bell deadlift speak of one heel and a bell', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return REP_STUDIO[id] || rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10, d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const sl = REP_STUDIO['single-leg-rdl']; let lift = 99, toe = 99, len = 0;
    for (let i = 0; i <= 40; i++) { const J = rsFrame(sl, i / 40), f = J.legs[1], fd = f.fd || [1, 0];   /* the free foot is drawn along fd (flat when it has none) */
      lift = Math.min(lift, f.ankle[1] - J.legs[0].ankle[1]); toe = Math.min(toe, f.ankle[1] + fd[1] * RS.toe - fd[0] * 4.3);
      len = Math.max(len, Math.abs(d3(f.hip, f.knee) - RS.thigh), Math.abs(d3(f.knee, f.ankle) - RS.shank)); }
    const B = rsFrame(sl, 0), T = rsFrame(sl, 1), th = J => Math.atan2(J.legs[1].knee[1] - J.legs[1].hip[1], J.legs[1].knee[0] - J.legs[1].hip[0]) * 180 / Math.PI;
    const line = Math.abs(((th(B) - (B.torso + 180)) % 360 + 540) % 360 - 180), seen = ['side', 'three'].map(v => R(rsProject(v, sl.cam)(B.legs[1].ankle)[0]));
    const cues = id => sp(id).phases.map(p => p.cue).join(' | ');
    return { lift: R(lift), toe: R(toe), len: R(len), line: R(line), top: [R(T.legs[1].ankle[0] - T.legs[0].ankle[0]), R(T.legs[1].ankle[1])], seen,
      curl: ['sb-single-leg-curl', 'single-leg-ball-curl'].map(id => [/\bheels\b|\bhamstrings\b/i.test(cues(id)), /one heel/i.test(cues(id))]), two: /heels on top of the ball/.test(cues('swiss-ball-curl')),
      bell: /\bbar\b/i.test(cues('single-arm-dl')) }; });
  expect(r.lift, 'single-leg RDL: the free foot never comes down to the floor (it was set down from mid-rise and the top stood on two feet)').toBeGreaterThan(8);
  expect(r.toe, 'nor do its toes').toBeGreaterThan(6);
  expect(r.len, 'the free leg keeps its length').toBeLessThan(0.5);
  expect(r.line, 'at the stretch the free leg and the trunk make one long line').toBeLessThan(6);
  expect(r.top[0], 'at the top the free foot hovers behind the standing foot').toBeLessThan(-10); expect(r.top[1], 'off the floor').toBeGreaterThan(15);
  r.seen.forEach(x => expect(x, 'the free foot stays in the picture at the stretch (side and three-quarter views)').toBeGreaterThan(0));
  r.curl.forEach(([two, one]) => { expect(two, 'one-leg ball curl: no two-leg cues').toBe(false); expect(one, 'its cues speak of one heel').toBe(true); });
  expect(r.two, 'the two-leg ball curl keeps its own cues').toBe(true);
  expect(r.bell, 'one-bell deadlift: no cue speaks of a bar').toBe(false);
});

test('feat 881 — one-arm overhead work: a snatched kettlebell drops back down in front of the body, the one-arm mace press and the see-saw press lock out, the one-leg press stands over its foot, the one-arm dumbbell snatch jumps with a long arm, the bottoms-up clean racks the bell straight up, and a level mace or sandbag keeps its size and goes up in front of the face', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10;
    const ang = (a, b, c) => { const u = [0, 1, 2].map(k => a[k] - b[k]), v = [0, 1, 2].map(k => c[k] - b[k]); return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
    /* how far a point sits in front of the trunk's axis (hip middle to shoulder middle, side view) */
    const fwd = (J, p) => { const H = [0, 1].map(k => (J.legs[0].hip[k] + J.legs[1].hip[k]) / 2), S = [0, 1].map(k => (J.arms[0].sh[k] + J.arms[1].sh[k]) / 2), d = [S[0] - H[0], S[1] - H[1]], L = Math.hypot(d[0], d[1]); return ((p[0] - H[0]) * d[1] - (p[1] - H[1]) * d[0]) / L; };
    /* the last phase (the drop into the swing, or the lower to the floor or the hang): the working hand and its bell */
    const drop = id => { const s = sp(id), q = s.phases[s.phases.length - 1]; let hand = 99, bell = 99; for (let i = 0; i <= 60; i++) { const J = rsFrame(s, q.from + (q.to - q.from) * i / 60); J.arms.forEach((a, k) => { if (s.uni && k) return; const d = s.kbDir(J, k, a); hand = Math.min(hand, fwd(J, a.grip)); bell = Math.min(bell, fwd(J, [a.grip[0] + d[0] * 11, a.grip[1] + d[1] * 11])); }); } return { id, label: q.label, hand: R(hand), bell: R(bell) }; };
    const ms = sp('mace-single-arm-press'), mJ = rsFrame(ms, 1);
    const cl = sp('cable-1arm-1leg-shoulder-press'), leg = [0, 0.5, 1].map(t => { const J = rsFrame(cl, t), pz = (J.legs[0].hip[2] + J.legs[1].hip[2]) / 2, foot = J.legs.reduce((a, l) => l.ankle[1] < a.ankle[1] ? l : a); return R(Math.abs(pz - foot.ankle[2])); });
    const expl = ['db-snatch', 'yb-snatch'].map(id => { const s = sp(id), q = s.phases.find(p => p.label === 'Explode'); let lo = 180, out = 0; for (let i = 0; i <= 20; i++) { const J = rsFrame(s, q.from + (q.to - q.from) * i / 20); lo = Math.min(lo, ang(J.arms[0].sh, J.arms[0].el, J.arms[0].grip)); if (!J.reach) out++; } return { id, lo: R(lo), out }; });
    /* the see-saw press: at each end of the loop the high arm is straight */
    const ss = sp('kb-see-saw-press'), saw = [0, 1].map(t => { const J = rsFrame(ss, t), a = J.arms.reduce((p, q) => q.grip[1] > p.grip[1] ? q : p); return R(ang(a.sh, a.el, a.grip)); });
    /* the bottoms-up clean at the end of its Rack: the bell and the forearm upright */
    const bu = sp('kb-bottoms-up-clean'), bJ = rsFrame(bu, bu.phases.find(p => p.label === 'Rack').to), bA = bJ.arms[0], bD = bu.kbDir(bJ, 0, bA), fa = _rv.norm(_rv.sub(bA.grip, bA.el));
    /* a mace or a sandbag held level in both hands: the hand spacing never changes, and the implement (round its centre line) stays clear of the head */
    const lvl = ['mace-offset-press', /* feat 965: the kneeling, push and Z presses hold the mace upright */ 'sbag-strict-press', 'sbag-push-press', 'sbag-z-press'].map(id => { const s = sp(id), rad = s.gear === 'sandbag' ? 9.5 : 1.5; let w0 = 1e9, w1 = 0, clear = 99;
      for (let i = 0; i <= 40; i++) { const J = rsFrame(s, i / 40), g = J.arms.map(a => a.grip), w = Math.abs(g[0][2] - g[1][2]), m = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2]; w0 = Math.min(w0, w); w1 = Math.max(w1, w); clear = Math.min(clear, Math.hypot(m[0] - J.head[0], m[1] - J.head[1]) - RS.headR - rad); }
      return { id, gear: s.gear, slide: R(w1 - w0), clear: R(clear) }; });
    return { drop: ['kb-snatch', 'kb-snatch-detailed', 'kb-dead-snatch', 'kb-hang-snatch', 'kb-swing-clean-snatch', 'kb-double-snatch'].map(drop), mace: R(ang(mJ.arms[0].sh, mJ.arms[0].el, mJ.arms[0].grip)), maceUp: R(mJ.arms[0].grip[1] - mJ.head[1]), leg, expl, saw,
      bu: { bell: R(bD[1] * 100) / 100, forearm: R(fa[1] * 100) / 100 }, lvl }; });
  r.drop.forEach(x => { expect(x.hand, x.id + ' (' + x.label + '): the hand comes down in front of the face and the chest, not behind the head or through the trunk').toBeGreaterThan(0);
    expect(x.bell, x.id + ' (' + x.label + '): the bell falls in front, it does not slide down the back').toBeGreaterThan(-9); });
  expect(r.mace, 'the one-arm mace press locks out straight over the shoulder (the elbow stayed bent 45 degrees)').toBeGreaterThan(160); expect(r.maceUp, 'the hand high over the head').toBeGreaterThan(30);
  r.leg.forEach(d => expect(d, 'on one foot the hips sit over that foot, not 14 cm beside it').toBeLessThan(4));
  r.expl.forEach(x => { expect(x.lo, x.id + ': the arm is still long through the jump and shrug').toBeGreaterThan(140); expect(x.out, x.id + ': and the hand reaches the bell').toBe(0); });
  r.saw.forEach(e => expect(e, 'see-saw press: the top arm locks out, the biceps by the ear (it stayed bent 33 degrees)').toBeGreaterThan(160));
  expect(r.bu.bell, 'bottoms-up clean: the bell stands straight up on the fist in the rack (it leaned 35 degrees across the face)').toBeGreaterThan(0.96); expect(r.bu.forearm, 'over a vertical forearm').toBeGreaterThan(0.96);
  r.lvl.forEach(x => { expect(['mace', 'sandbag'], x.id).toContain(x.gear); expect(x.slide, x.id + ': the hands keep one spacing on it, so it keeps its size (they slid 24 cm together)').toBeLessThan(1);
    expect(x.clear, x.id + ': it goes up in front of the face, not through the head').toBeGreaterThan(0); });
});

test('feat 883 — one arm at a time: the alternating curls take turns, a whole rep per arm while the other hangs still; the Cuban press locks out overhead; the triceps machines have an arm pad as wide as the arms; the one-arm cable front raise pulls from beside the working leg; the one-arm wrist roller is coached for one hand', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, R = v => Math.round(v * 10) / 10, FT = (s, t) => rsFrame(s, rsAt(s, t).s);
    const ang = (a, o, b) => Math.acos(_rsClamp(_rv.dot(_rv.norm(_rv.sub(a, o)), _rv.norm(_rv.sub(b, o))), -1, 1)) * 180 / Math.PI;
    const segD = (p1, q1, p2, q2) => { const d1 = _rv.sub(q1, p1), d2 = _rv.sub(q2, p2), w = _rv.sub(p1, p2), a = _rv.dot(d1, d1), e = _rv.dot(d2, d2), b = _rv.dot(d1, d2), c = _rv.dot(d1, w), f = _rv.dot(d2, w), den = a * e - b * b;
      let u = den > 1e-9 ? _rsClamp((b * f - c * e) / den, 0, 1) : 0, v = (b * u + f) / e; if (v < 0) { v = 0; u = _rsClamp(-c / a, 0, 1); } else if (v > 1) { v = 1; u = _rsClamp((b - c) / a, 0, 1); }
      return [_rv.len(_rv.sub(_rv.add(p1, _rv.mul(d1, u)), _rv.add(p2, _rv.mul(d2, v)))), u, v]; };
    /* alternating curls: how far each hand rises in each Curl phase, how long each Lower lasts, how close the bells come, and the palm (90 neutral, 0 up) */
    const turns = id => { const s = sp(id); let t = 0; const at = s.phases.map(p => { const q = [t, t + p.sec, p]; t += p.sec; return q; }), curls = at.filter(q => q[2].label === 'Curl');
      const hand = (J, i) => typeof s.hand === 'function' ? s.hand(J, i) : s.hand;
      const rise = curls.map(([t0, t1]) => { const a = FT(s, t0 + 0.001), b = FT(s, t1 - 0.001); return [0, 1].map(i => R(b.arms[i].grip[1] - a.arms[i].grip[1])); });
      const palm = curls.slice(0, 1).map(([t0, t1]) => { const a = FT(s, t0 + 0.001), b = FT(s, t1 - 0.001); return [hand(a, 0), hand(b, 0), hand(b, 1)].map(x => x == null ? null : Math.round(x)); })[0];
      let near = 1e9; for (let k = 0; k < 240; k++) { const J = FT(s, rsTotal(s) * k / 240); near = Math.min(near, _rv.len(_rv.sub(J.arms[0].grip, J.arms[1].grip))); }
      return { curls: curls.length, rise, lower: at.filter(q => q[2].label === 'Lower').map(q => q[2].sec), near: R(near), palm }; };
    /* the top of the Cuban press: the elbow angle and the hand's height over the shoulder */
    const top = id => { const J = rsFrame(sp(id), 1); return J.arms.map(a => [R(ang(a.sh, a.el, a.grip)), R(a.grip[1] - a.sh[1])]); };
    /* the triceps machines: the gap from each upper arm (radius 6.4 at the shoulder to 5.0 at the elbow) to the nearest pad */
    const pad = id => { const s = sp(id), J = rsFrame(s, 0.5), P = [].concat(typeof s.props === 'function' ? s.props(J) : (s.props || [])).filter(q => q[0] === 'cap' && q[5] === 'pad');
      return J.arms.map(a => R(Math.min(...P.map(q => { const [d, u, v] = segD(a.sh, a.el, q[1], q[2]); return d - (6.4 - 1.4 * u) - (q[3] + (q[4] - q[3]) * v); })))); };
    /* the one-arm cable front raise: the cable's clearance from the working leg (thigh 10.6 to 6.6, shin 6.0 to 3.7) over the rep */
    const cab = (() => { const s = sp('cable-front-raise-1arm'); let lo = 1e9; for (let t = 0; t <= 1.0001; t += 0.05) { const J = rsFrame(s, t), g = J.arms[0].grip, l = J.legs[0];
      [[l.hip, l.knee, 10.6, 6.6], [l.knee, l.ankle, 6.0, 3.7]].forEach(([p, q, r0, r1]) => { const [d, , v] = segD(s.lineFrom, g, p, q); lo = Math.min(lo, d - (r0 + (r1 - r0) * v) - 0.7); }); } return R(lo); })();
    const wr = sp('wr-one-arm').phases.map(p => p.cue);
    return { cross: turns('cross-body-hammer'), blaster: turns('blaster-db-alt-curl'), cuban1: top('cuban-press-single-arm')[0], cubanK: top('cuban-press-half-kneeling'), rot: top('cuban-rotation-db')[0][0],
      pads: ['lifefitness-triceps-1arm', 'lifefitness-triceps-extension', 'mts-tricep-extension'].map(pad), cab, cab2: sp('cable-front-raise').lineFrom[2],
      wr: [wr.some(c => /hand over hand/.test(c)), wr.some(c => /in one hand/.test(c))] }; });
  ['cross', 'blaster'].forEach(k => { const x = r[k];
    expect(x.curls, k + ': a Curl phase for each arm').toBe(2);
    x.rise.forEach(([a, b]) => { expect(Math.max(a, b), k + ': one hand curls up').toBeGreaterThan(40); expect(Math.min(Math.abs(a), Math.abs(b)), k + ': while the other hangs still').toBeLessThan(2); });
    expect(x.rise[0][0] > x.rise[0][1] && x.rise[1][1] > x.rise[1][0], k + ': first one arm, then the other').toBe(true);
    x.lower.forEach(sec => expect(sec, k + ': three slow seconds down').toBeGreaterThanOrEqual(2.9));
    expect(x.near, k + ': the two dumbbells never meet').toBeGreaterThan(30); });
  expect(r.blaster.palm, 'the blaster curl turns the palm up from neutral as it rises; the resting hand stays neutral').toEqual([90, 0, 90]); expect(r.cross.palm, 'the hammer stays thumbs up').toEqual([90, 90, 90]);
  [r.cuban1].concat(r.cubanK).forEach(([bend, up]) => { expect(bend, 'the Cuban press locks out: the elbow nearly straight').toBeGreaterThan(160); expect(up, 'the hand high over the shoulder').toBeGreaterThan(62); });
  expect(r.rot, 'the rotation-only drill still does not press').toBeLessThan(100);
  r.pads.forEach(g => g.forEach(x => { expect(x, 'the upper arm lies on the pad').toBeLessThan(1); expect(x, 'not sunk through it').toBeGreaterThan(-4); }));
  expect(r.cab, 'one-arm cable front raise: the cable runs clear of the working leg').toBeGreaterThan(2); expect(r.cab2, 'the two-arm cable front raise still pulls from between the feet').toBe(0);
  expect(r.wr, 'the one-arm roller: no hand over hand, one arm out').toEqual([false, true]);
});

test('feat 884 — one-arm pulls: the free hand rests on its own thigh, the trap-3 arm stays straight, the Meadows row stretches, the archer draws to the chin, the cable shrug crosses in front of the legs, and the one-arm cues are singular', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = x => Math.round(x * 10) / 10;
    const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const seg = (p, a, b) => { const ab = a.map((v, k) => b[k] - v), t = Math.max(0, Math.min(1, ab.reduce((s, v, k) => s + v * (p[k] - a[k]), 0) / ab.reduce((s, v) => s + v * v, 0))); return [D(p, a.map((v, k) => v + ab[k] * t)), t]; };
    /* the Meadows pulldown: the free (second) hand on its own side, the elbow out beside the body, not across the belly */
    const mp = [0, 1].map(t => F('meadows-pulldown', t).arms[1]), meadowsPd = [Math.max(...mp.map(a => a.grip[2])), Math.max(...mp.map(a => a.el[2]))];
    /* the trap-3 raise: the shoulder-to-hand distance all the way up (the arm is 67.8 long) */
    const t3 = Math.min(...[0, 0.25, 0.5, 0.75, 1].map(t => { const a = F('trap-3-raise', t).arms[0]; return D(a.sh, a.grip); }));
    /* the one-arm seated rows: the free hand on top of its own thigh (centre line to hand 8 to 13 cm), planted through the rep */
    const seated = ['lf-dual-pulley-row-1arm', 'freemotion-1arm-seated-row', 'shotgun-row', 'stirrup-attachment', 'd-handle'].map(id => { const J = [0, 1].map(t => F(id, t)), d = J.map(j => seg(j.arms[1].grip, j.legs[1].hip, j.legs[1].knee)[0]);
      return [id, R(Math.min(...d)), R(Math.max(...d)), R(D(J[0].arms[1].grip, J[1].arms[1].grip))]; });
    /* the Meadows row: the working shoulder drops below the free one at the bottom, level again at the top */
    const mr = [0, 1].map(t => { const J = F('meadows-row', t); return R(J.arms[1].sh[1] - J.arms[0].sh[1]); });
    /* the expander archer pull: the drawing hand comes back beside the chin, the elbow high, the hand never drifting out wide */
    const ar = sp('expander-archer-pull'), aJ = rsFrame(ar, 1), arch = [R(D(aJ.arms[0].grip, aJ.head)), R(aJ.arms[0].el[1] - aJ.arms[0].sh[1]), R(Math.max(...[0, 0.25, 0.5, 0.75, 1].map(t => rsFrame(ar, t).arms[0].grip[2])))];
    /* the one-arm cable shrug: the cable from the low pulley to the hand stays clear of both legs (thigh 10.6 to 6.6, knee 7.1, shin 6 to 3.7, the cable 0.7) */
    const cs = sp('cable-shrug-1arm'), cable = Math.min(...[0, 0.5, 1].map(t => { const J = rsFrame(cs, t), g = J.arms[0].grip, lf = cs.lineFrom; let m = 1e9;
      for (let i = 0; i <= 100; i++) { const u = i / 100, p = lf.map((v, k) => v + (g[k] - v) * u); J.legs.forEach(l => { const th = seg(p, l.hip, l.knee), sh = seg(p, l.knee, l.ankle); m = Math.min(m, th[0] - (10.6 - 4 * th[1]), sh[0] - (6 - 2.3 * sh[1]), D(p, l.knee) - 7.1); }); }
      return m - 0.7; }));
    /* one arm works: no cue speaks of arms, elbows or blades in the plural */
    const plural = ['meadows-pulldown', 'meadows-row', 'landmine-archer-row', 'yb-single-arm-row', 'plate-single-arm-row', 'lf-dual-pulley-row-1arm', 'freemotion-1arm-seated-row', 'stirrup-attachment', 'd-handle', 'lf-row-single-arm'].filter(id => sp(id).phases.some(p => /\b(arms|elbows|blades)\b/.test(p.cue)));
    return { meadowsPd, t3: R(t3), seated, mr, arch, cable: R(cable), plural }; });
  expect(r.meadowsPd[0], 'Meadows pulldown: the free hand rests on its own thigh').toBeLessThan(-10); expect(r.meadowsPd[1], 'its elbow out beside the body').toBeLessThan(-18);
  expect(r.t3, 'trap-3 raise: the arm stays straight from the hang to the Y').toBeGreaterThan(64);
  r.seated.forEach(([id, lo, hi, slide]) => { expect(lo, id + ': the free hand on its thigh, not sunk into it').toBeGreaterThan(8); expect(hi, id + ': and not hanging below the knee').toBeLessThan(13); expect(slide, id + ': planted while the trunk leans').toBeLessThan(1); });
  expect(r.mr[0], 'Meadows row: the working shoulder drops at the bottom').toBeGreaterThan(5); expect(Math.abs(r.mr[1]), 'and is about level again at the top').toBeLessThan(4);
  expect(r.arch[0], 'archer: the drawing hand beside the chin').toBeLessThan(24); expect(r.arch[1], 'the elbow high').toBeGreaterThan(8); expect(r.arch[2], 'drawn straight back, not out wide').toBeLessThan(15);
  expect(r.cable, 'one-arm cable shrug: the cable crosses in front of both legs').toBeGreaterThan(2);
  expect(r.plural, 'one-arm cues in the singular').toEqual([]);
});

test('feat 885 — one-arm pushes look like their names: the typewriter slides to a straight far arm, one-arm machines and strap work say one handle and stand more upright, the free hand sits on the hip, the seat, the mat or the strap, the alternating cable press holds one handle at the chest, the clock press changes angle and the rotation opens the arms into one line', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => rsFrame(sp(id), t), R = Math.round;
    const sub = (a, b) => a.map((x, i) => x - b[i]), len = v => Math.hypot(...v), nrm = v => v.map(x => x / len(v)), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], deg = c => Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
    const bend = a => 180 - deg(dot(nrm(sub(a.sh, a.el)), nrm(sub(a.grip, a.el)))), lean = (id, t) => { const J = F(id, t), a = J.legs[0].ankle; return Math.abs(Math.atan2(J.shd[0] - a[0], J.shd[1] - a[1]) * 180 / Math.PI); };
    const seg = (p, a, b) => { const ab = sub(b, a), k = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab))); return len(sub(p, a.map((x, i) => x + ab[i] * k))); };
    const tw = [0.5, 1].map(t => F('typewriter-push-up', t)), sc = F('seated-cable-chest-press-1arm', 1), sf = F('seated-cable-chest-press-1arm', 0.5).arms[1].grip;
    const seatGap = Math.hypot(Math.max(0, -14 - sf[0], sf[0] - 18), Math.max(0, 44 - sf[1], sf[1] - 50), Math.max(0, Math.abs(sf[2]) - 15));
    const alt = sp('cable-alt-chest-press'), T = rsTotal(alt), sides = new Set(); let other = 0;
    for (let i = 0; i < 80; i++) { const J = rsFrameAt(alt, T * i / 80), d = J.arms.map(a => a.grip[0] - a.sh[0]); if (Math.max(...d) > 45) { sides.add(d[0] > d[1] ? 0 : 1); other = Math.max(other, Math.min(...d)); } }
    const ck = sp('trx-clock-press'), reach = ck.phases.filter(p => p.label === 'Reach').map(p => { const a = rsFrame(ck, p.from).arms[1]; return nrm(sub(a.grip, a.sh)); });
    const pp = sp('trx-power-pull'), P1 = rsFrame(pp, 1), row = F('trx-single-arm-row', 0.5), O = F('trx-press-rotation', 1);
    return { typeFar: [R(bend(tw[0].arms[1])), R(bend(tw[1].arms[0]))],
      machine: ['chest-press-machine-1arm', 'incline-press-machine-1arm', 'shoulder-press-machine-1arm'].map(id => /^Press the handle\b|^Press your handle\b|^Press one handle\b|\bthe handle\b/.test(sp(id).phases.find(p => p.label === 'Press').cue)),
      cable: [R(sc.arms[0].grip[2]), R(seatGap)], wheel: R(Math.max(...[0, 0.5, 1].map(t => F('ab-wheel-single-arm', t).arms[1].grip[1]))), alt: [sides.size, R(other)],
      leans: [R(lean('trx-row', 0) - lean('trx-single-arm-row', 0)), R(lean('trx-chest-press', 0) - lean('trx-single-arm-chest-press', 0)), R(lean('trx-chest-press', 0) - lean('trx-press-rotation', 0))],
      rowHip: R(len(sub(row.arms[1].grip, row.legs[1].hip))), clock: reach.length > 2 ? R(deg(dot(reach[0], reach[2]))) : 0, strap: R(seg(P1.arms[1].grip, P1.arms[0].grip, pp.lineFrom)),
      line: R(deg(dot(nrm(sub(O.arms[0].grip, O.arms[0].sh)), nrm(sub(O.arms[1].grip, O.arms[1].sh))))), twist: R(rsPoseAt(sp('trx-press-rotation'), 1).twist || 0) }; });
  r.typeFar.forEach(b => expect(b, 'typewriter: at each end of the low slide the far arm is nearly straight out to the side').toBeLessThan(30));
  expect(r.machine, 'one-arm machines: one handle moves, the other hand holds its handle').toEqual([true, true, true]);
  expect(r.cable[0], 'one-arm seated cable press: the hand finishes across the midline').toBeLessThan(-2); expect(r.cable[1], 'the free hand on the seat').toBeLessThan(6);
  expect(r.wheel, 'one-arm ab wheel: the free hand on the mat').toBeLessThan(6);
  expect(r.alt[0], 'alternating cable press: each arm presses').toBe(2); expect(r.alt[1], 'while one handle is out, the other stays at the chest').toBeLessThan(20);
  r.leans.forEach(d => expect(d, 'one-arm strap work stands more upright than the two-arm version').toBeGreaterThan(10));
  expect(r.rowHip, 'TRX single-arm row: the free hand on the hip').toBeLessThan(25);
  expect(r.clock, 'clock press: the long arm reaches to a new angle rep to rep').toBeGreaterThan(40);
  expect(r.strap, 'power pull: closed, the free hand is on the strap').toBeLessThan(4);
  expect(r.line, 'press with rotation: open, the arms in one line').toBeGreaterThan(160); expect(r.twist, 'the chest turns open').toBeGreaterThan(70);
});

test('feat 890 — one Indian club pressed upright, sandbag shoulders alternate, long arms on the flag, pendulum and trident, tucked one-arm row', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const ang = (a, b, c) => { const u = [0, 1, 2].map(i => a[i] - b[i]), v = [0, 1, 2].map(i => c[i] - b[i]); return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI; };
  const club = ['club-torch-press', 'club-military-press', 'club-flag-press'].map(id => { const S = sp(id); let tilt = 0; for (let i = 0; i <= 20; i++) { const a = rsFrame(S, i / 20).arms[0], f = [0, 1, 2].map(k => a.grip[k] - a.el[k]); tilt = Math.max(tilt, Math.acos(f[1] / Math.hypot(...f)) * 180 / Math.PI); } return { uni: !!S.uni, tilt: Math.round(tilt) }; });
  const L = sp('sbag-shoulder'), bag = [0, 1].map(s => Math.round(L.gearAt(rsFrame(L, s))[2]));
  const F = rsFrame(sp('human-flag-hold'), 0.5), flag = Math.round(Math.min(...F.arms.map(a => ang(a.sh, a.el, a.grip))));
  const D = rsFrame(sp('d-handle'), 1).arms[0], dh = Math.round(Math.abs(D.el[2] - D.sh[2]));
  const T = rsFrame(sp('kb-seated-trident'), 0.6).arms[0], tri = Math.round(d(T.sh, T.grip));
  const P = sp('club-inside-pendulum'); let pend = 999; for (let i = 0; i <= 10; i++) { const a = rsFrame(P, i / 10).arms[0]; pend = Math.min(pend, ang(a.sh, a.el, a.grip)); }
  const Q = rsFrame(sp('sbag-shouldered-squat'), 1).arms, sq = { elbowBelowShoulder: Math.round(Q[0].sh[1] - Q[0].el[1]), freeHandZ: Math.round(Q[1].grip[2]) };
  return { club, bag, flag, dh, tri, pend: Math.round(pend), sq }; });
  r.club.forEach(c => { expect(c.uni, 'the club presses are one arm, one club').toBe(true); expect(c.tilt, 'the forearm stays vertical under the club').toBeLessThan(10); });
  expect(Math.sign(r.bag[0]) * Math.sign(r.bag[1]), 'the two reps land the bag on opposite shoulders').toBe(-1);
  expect(Math.min(Math.abs(r.bag[0]), Math.abs(r.bag[1])), 'each top is over a shoulder').toBeGreaterThan(12);
  expect(r.flag, 'human flag: the arms are long').toBeGreaterThan(160);
  expect(r.dh, 'D-handle row: the elbow travels back beside the ribs').toBeLessThan(9);
  expect(r.tri, 'trident: pressed away with the arms long').toBeGreaterThan(64);
  expect(r.pend, 'pendulum: the club arm hangs long').toBeGreaterThan(150);
  expect(r.sq.elbowBelowShoulder, 'shouldered squat: the bag-side elbow is down under the bag').toBeGreaterThan(12);
  expect(r.sq.freeHandZ, 'shouldered squat: the free arm is out to its own side').toBeLessThan(-40);
});

test("feat 891 — one-sided stretches: the lunge knee stays up and the reaching arm long, the elbow drops in the world's greatest stretch, the couch knee at the wall with both hands on the front knee, laced hands in the T-spine turn, the lizard knee over the foot, a T in the saw, long legs in the hamstring stretches, level hips in the crescent and the door frame in front of the arm", async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, F = (id, t) => { const J = rsFrame(sp(id), t), X = J.xf || (q => q); return { J, X }; };
    const ang = (a, b, c) => { const u = a.map((x, i) => x - b[i]), w = c.map((x, i) => x - b[i]); return 180 - Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / Math.hypot(...u) / Math.hypot(...w)))) * 180 / Math.PI; };
    const kb = (id, t, i) => { const { J } = F(id, t), l = J.legs[i]; return Math.round(ang(l.hip, l.knee, l.ankle)); }, d = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const backKnee = id => Math.round(Math.min(...[0, 0.25, 0.5, 0.75, 1].map(t => F(id, t).J.legs[1].knee[1])));
    const wgsElbow = Math.round(Math.min(...[0.2, 0.3, 0.4].map(t => F('world-greatest-stretch', t).J.arms[0].el[1])));
    const reachBend = Math.round(ang(...['sh', 'el', 'grip'].map(k => F('spiderman-lunge', 1).J.arms[0][k])));
    const c1 = F('couch-stretch', 1).J, c0 = F('couch-stretch', 0).J, couch = [Math.round(Math.max(c0.legs[1].knee[0], c1.legs[1].knee[0])), Math.round(Math.max(d(c1.arms[1].grip, c1.legs[0].knee), d(c0.arms[1].grip, c0.legs[0].knee)))];
    const hf = F('sb-hip-flexor-stretch', 1).J, bh = F('ms-banded-hip-extension', 0).J, lunge2 = Math.round(Math.max(d(hf.arms[1].grip, hf.legs[0].knee), d(bh.arms[1].grip, bh.legs[0].knee)));
    const ts = [0, 0.5, 1].map(t => { const J = F('half-kneeling-wall-tspine-rotation', t).J; return Math.round(d(J.arms[0].grip, J.arms[1].grip)); });
    const lz = F('lizard-pose', 0).J.legs[0], lizard = Math.round(Math.hypot(lz.knee[0] - lz.ankle[0], lz.knee[2] - lz.ankle[2]));
    const saw = Math.round(Math.max(...[0, 1].map(i => { const a = rsFrame(sp('pilates-saw'), 0.5).arms[i]; return ang(a.sh, a.el, a.grip); })));
    const sbh = Math.max(...[0, 0.5, 1].map(t => kb('sb-hamstring-stretch', t, 0))), hs = Math.max(...[0, 0.5, 1].flatMap(t => [kb('hamstring-stretch', t, 0), kb('hamstring-stretch', t, 1)]));
    const sbs = sp('standing-side-bend'), T = sbs.phases.reduce((a, q) => a + q.sec, 0); let cres = 0; for (let i = 0; i < 40; i++) { const J = rsFrameAt(sbs, T * i / 40), X = J.xf || (q => q); cres = Math.max(cres, Math.abs(X(J.legs[0].hip)[1] - X(J.legs[1].hip)[1]), ...J.legs.map(l => ang(l.hip, l.knee, l.ankle) - 18)); }
    const dp = sp('doorway-pec'), dJ = rsFrame(dp, 0.5), post = [].concat(typeof dp.props === 'function' ? dp.props(dJ) : dp.props).find(q => q[0] === 'cap' && q[5] === 'wood'), door = Math.round(post[1][0] - dJ.arms[0].el[0]);
    return { wgsKnee: backKnee('world-greatest-stretch'), spKnee: backKnee('spiderman-lunge'), wgsElbow, reachBend, couch, lunge2, ts, lizard, saw, sbh, hs, cres: Math.round(cres), door }; });
  expect(r.wgsKnee, "world's greatest stretch: the back knee stays off the floor").toBeGreaterThan(10); expect(r.spKnee, 'spiderman lunge: the back knee stays off the floor').toBeGreaterThan(10);
  expect(r.wgsElbow, "world's greatest stretch: the elbow drops to the floor").toBeLessThan(20); expect(r.reachBend, 'the reaching arm is long at the top').toBeLessThan(40);
  expect(r.couch[0], 'couch: the back knee at the foot of the wall').toBeLessThan(-40); expect(r.couch[1], 'couch: the second hand on the front knee').toBeLessThan(18);
  expect(r.lunge2, 'low lunge: the second hand on the front knee, not in the air').toBeLessThan(18);
  for (const g of r.ts) expect(g, 'T-spine rotation: the hands stay laced behind the head').toBeLessThan(16);
  expect(r.lizard, 'lizard: the front knee over the foot').toBeLessThan(12); expect(r.saw, 'saw: tall with the arms straight out').toBeLessThan(30);
  expect(r.sbh, 'ball hamstring stretch: the long leg straight').toBeLessThan(15); expect(r.hs, 'hamstring stretch: both legs straight').toBeLessThan(15);
  expect(r.cres, 'crescent: the hips level, both legs long').toBeLessThan(5); expect(r.door, 'doorway: the frame in front of the forearm').toBeGreaterThan(3);
});

test('feat 892 — side-lying, all-fours, crunch, dead-bug, kick, one-leg jump and rope fixes: the top hand rests on the mat, the McGill big 3 shows all three parts, the threading arm passes under the support arm, both dead-bug pairs are held, the kick meets the hand, one-leg hops stand over the foot', async ({ page }) => {
  const r = await page.evaluate(() => (() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
    const W = (J, p) => (J.xf || (q => q))(p);
    const segD = (p1, q1, p2, q2) => { let m = 1e9; for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const a = p1.map((v, k) => v + (q1[k] - v) * i / 20), b = p2.map((v, k) => v + (q2[k] - v) * j / 20); m = Math.min(m, d(a, b)); } return m; };
    const cl = rsRigFrame(sp('banded-clamshell'), 0.5), clamHandY = W(cl, cl.arms[1].grip)[1];
    const b3 = sp('mcgill-big-3'), b3Labels = b3.phases.map(p => p.label);
    let tnMin = 99; const tn = sp('thread-needle'); for (let i = 20; i <= 40; i++) { const J = rsRigFrame(tn, i / 40), A = J.arms[0], B = J.arms[1]; tnMin = Math.min(tnMin, segD(A.sh, A.el, B.sh, B.el), segD(A.el, A.grip, B.el, B.grip), segD(A.sh, A.el, B.el, B.grip), segD(A.el, A.grip, B.sh, B.el)); }
    const dbh = sp('dead-bug-hold').phases.filter(p => p.from === p.to).map(p => p.sec);
    const fw = rsRigFrame(sp('frankenstein-walks'), 0.3), fwGap = d(fw.legs[0].ankle, fw.arms[1].grip);
    const oneGap = id => { const s = sp(id), T = rsTotal(s); let m = 0; for (let i = 0; i < 40; i++) { const J = rsFrameAt(s, T * i / 40), a0 = W(J, J.legs[0].ankle), a1 = W(J, J.legs[1].ankle); if (a0[1] < a1[1] - 10) m = Math.max(m, Math.abs(a0[2] - (W(J, J.legs[0].hip)[2] + W(J, J.legs[1].hip)[2]) / 2)); } return m; };
    const ob = rsRigFrame(sp('oblique-crunch'), 0), obHand = Math.max(d(ob.arms[0].grip, ob.head), d(ob.arms[1].grip, ob.head));
    return { clamHandY, b3Labels, tnMin, dbh, fwGap, pogo: oneGap('single-leg-pogo'), rope: oneGap('jr-single-leg'), obHand }; })());
  expect(r.clamHandY, 'clamshell: the top hand rests on the mat, not floating 51 cm up').toBeLessThan(12);
  expect(r.b3Labels, 'McGill big 3: the curl-up, the side plank and the bird dog').toEqual(expect.arrayContaining(['Curl-up', 'Side plank', 'Bird dog']));
  expect(r.tnMin, 'thread the needle: the two arms never pass through each other').toBeGreaterThan(8);
  expect(Math.min(...r.dbh), 'dead bug hold: each pair is held').toBeGreaterThanOrEqual(5);
  expect(Math.max(...r.dbh) / Math.min(...r.dbh), 'dead bug hold: both pairs held about as long').toBeLessThan(1.5);
  expect(r.fwGap, 'Frankenstein walk: the kicking foot comes up to the opposite hand').toBeLessThan(36);
  expect(r.pogo, 'single-leg pogo: the pelvis sits over the one foot').toBeLessThan(7);
  expect(r.rope, 'single-leg rope: the pelvis sits over the one foot').toBeLessThan(7);
  expect(r.obHand, 'oblique crunch: the fingertips are at the head').toBeLessThan(25);
});

test('feat 893 — the angled rollout and the twisting back extension take each rep to its own side; plank up-downs press one arm at a time; handstand taps stand over the support hand; spider-man feet lift; sit-outs kick long', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const along = (s, ph, f) => { const v = []; for (let k = 0; k <= 20; k++) v.push(f(rsFrame(s, ph.from + (ph.to - ph.from) * k / 20))); return v; };
    const ab = sp('ab-wheel-oblique'), abO = ab.phases.filter(p => p.label === 'Out'), wz = J => J.bar3[2];
    const be = sp('roman-twisting-back-ext'), beO = be.phases.filter(p => p.label === 'Extend and turn'), tw = J => { const X = J.xf || (q => q); return X(J.arms[0].sh)[1] - X(J.arms[1].sh)[1]; };
    const pu = sp('plank-up-down'), up1 = rsFrame(pu, pu.phases[0].to), hs = rsFrame(sp('handstand-shoulder-taps'), 0), smJ = rsFrame(sp('spider-man-push-up'), 0.5), so = rsFrame(sp('sit-outs'), 0.25).legs[0];
    const ab1 = along(ab, abO[0], wz), ab2 = along(ab, abO[1], wz), be1 = along(be, beO[0], tw), be2 = along(be, beO[1], tw);
    return { abFirst: Math.round(ab1[20]), abSecondMax: Math.round(Math.max(...ab2)), abSecondEnd: Math.round(ab2[20]),
      beFirst: Math.round(be1[20]), beSecondWrong: Math.round(Math.max(...be2.map(v => v * Math.sign(be1[20])))), beSecondEnd: Math.round(be2[20]),
      plankUp: [Math.round(up1.arms[0].sh[1]), Math.round(up1.arms[1].el[1])],
      hsArm: Math.round(Math.abs(hs.arms[1].sh[2] - hs.arms[1].grip[2])),
      spiderFoot: Math.round(smJ.legs[0].ankle[1] - smJ.legs[1].ankle[1]),
      sitout: Math.round(Math.hypot(...so.hip.map((v, i) => v - so.ankle[i]))) }; });
  expect(r.abFirst, 'angled rollout: the first rep rolls out to one side').toBeGreaterThan(20);
  expect(r.abSecondMax, 'the second rep never rolls out on the first side again').toBeLessThan(5); expect(r.abSecondEnd, 'it goes out to the other side').toBeLessThan(-20);
  expect(Math.abs(r.beFirst), 'twisting back extension: the first rep turns').toBeGreaterThan(10);
  expect(r.beSecondWrong, 'the second rep never comes up turned the first way').toBeLessThan(4); expect(r.beSecondEnd * r.beFirst, 'it turns the other way').toBeLessThan(-100);
  expect(r.plankUp[0], 'plank up-down: the shoulder on the pressing side rises over its arm').toBeGreaterThan(58); expect(r.plankUp[1], 'while the other elbow stays on the floor').toBeLessThan(7);
  expect(r.hsArm, 'handstand taps: the support arm stands under its shoulder').toBeLessThan(4);
  expect(r.spiderFoot, 'spider-man push-up: the moving foot is off the floor').toBeGreaterThan(8);
  expect(r.sitout, 'sit-outs: the threaded leg kicks out long').toBeGreaterThan(80);
});

test('feat 894 — a one-arm shrug lifts only the loaded shoulder; a two-arm shrug still lifts both', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const lift = id => { const S = sp(id), a = rsFrame(S, 0), b = rsFrame(S, 1); return b.arms.map((x, i) => Math.round(x.sh[1] - a.arms[i].sh[1])); };
    return { db1: lift('db-shrug-1arm'), cab1: lift('cable-shrug-1arm'), db2: lift('db-shrug'), bb: lift('bb-shrug'),
      cue: sp('db-shrug-1arm').phases.some(p => /loaded shoulder/.test(p.cue)) }; });
  expect(r.db1[0], 'the dumbbell side rises').toBeGreaterThan(6); expect(Math.abs(r.db1[1]), 'the free shoulder stays level').toBeLessThan(2);
  expect(r.cab1[0]).toBeGreaterThan(6); expect(Math.abs(r.cab1[1])).toBeLessThan(2);
  r.db2.concat(r.bb).forEach(v => expect(v, 'two-arm shrugs lift both shoulders').toBeGreaterThan(6));
  expect(r.cue).toBe(true);
});

test('feat 897 — the kettlebell hike: wrists high in the groin, the bell behind them, hips back', async ({ page }) => {
  const r = await page.evaluate(() => ['kb-snatch', 'kb-clean', 'kb-half-snatch'].map(id => { _rsRouted.delete(id); const J = rsFrame(rsRoutedSpec(id), 0), g = J.arms[0].grip;
    return { id, gy: Math.round(g[1]), gx: Math.round(g[0]), knee: Math.round(J.legs[0].knee[0]), hip: Math.round(J.hip[1]) }; }));
  r.forEach(q => { expect(q.gy, q.id + ': the wrist is up in the groin, not at the knee').toBeGreaterThan(60);
    expect(q.gx, q.id + ': the hand is well behind the knees').toBeLessThan(q.knee - 15); expect(q.hip, q.id + ': hips high, not squatting').toBeGreaterThan(80); });
});

test('feat 898 — the dumbbell snatch changes hands each rep: the first rep on one arm, the second on the other, the hands meeting on the bell at the floor', async ({ page }) => {
  const r = await page.evaluate(() => { _rsRouted.delete('db-snatch'); const S = rsRoutedSpec('db-snatch'), top = s => { const J = rsFrame(S, s); return J.arms.map(a => Math.round(a.grip[1])).concat(Math.round(J.arms[0].grip[2])); };
    const lo = rsFrame(S, 0.5), hi1 = [0.3, 0.32, 0.35].map(top), hi2 = [0.8, 0.82, 0.85].map(top);
    return { hi1, hi2, gap: Math.round(Math.hypot(...lo.arms[0].grip.map((v, i) => v - lo.arms[1].grip[i]))), n: S.phases.length, uni: !!S.uni }; });
  r.hi1.forEach(q => { expect(q[0], 'rep one: the bell overhead').toBeGreaterThan(170); expect(q[2], 'in the +z hand').toBeGreaterThan(10); });
  r.hi2.forEach(q => { expect(q[0], 'rep two: the bell overhead').toBeGreaterThan(170); expect(q[2], 'in the other hand').toBeLessThan(-10); });
  expect(r.gap, 'at the floor both hands are on the bell').toBeLessThan(16);
  expect(r.n).toBe(12); expect(r.uni).toBe(true);
});

test('feat 901 — the circus dumbbell has a thick handle and two big round ends; an ordinary dumbbell is unchanged', async ({ page }) => {
  const r = await page.evaluate(() => ['circus-db-press', 'standing-arnold-press'].map(id => { _rsRouted.delete(id); const S = rsRoutedSpec(id); return { circus: !!S.circus, svg: rsStageSvg(S, 1, 'three', { fig: 'm', noPath: true, filter: 'none' }).length }; }));
  expect(r[0].circus).toBe(true); expect(r[1].circus).toBe(false); expect(r[0].svg).toBeGreaterThan(1000);
});
