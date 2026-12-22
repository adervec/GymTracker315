// feat 949 — the last three borrowed drawings (the V-squat, the boxer's cross, the lying spinal twist) and feet that stand on the floor.
// The rig learned three things for them: a pelvis that turns on its own (pt), a shoe that bends at the ball of the foot (tq), a foot that
// turns about its shin (turn).
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof rsFrame === 'function' && VAR_INDEX.size > 0);
});

test('no shoe goes through the floor: the ball of the foot stops on it and the toes lie flat', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], bent = new Set(); let n = 0;
    for (const id of new Set([...VAR_INDEX.values()].map(i => i.variation.id))) { const s = rsRoutedSpec(id); if (!s || s.barefoot) continue; n++;
      for (let k = 0; k <= 12; k++) { const J = rsFrame(s, k / 12); if (!J || !J.legs || J.xf) continue;
        J.legs.forEach(l => { if (l.free || l.kickstand || !l.fd || !(l.fd[0] > 0.2 && l.fd[1] < -0.02)) return;      // a foot with its heel up, pointing forward
          const y = l.ankle[1] - (s.plat || 0), ball = y + 12.94 * l.fd[1] - 4.05 * l.fd[0], toe = l.tq != null ? ball + 7.56 * Math.sin(l.tq) : y + RS.toe * l.fd[1] - 4.3 * l.fd[0]; if (l.tq != null) bent.add(id);
          if (ball < 1.9 || toe < 1.6) bad.push(id + ' ' + (k / 12).toFixed(2) + ' ball ' + ball.toFixed(1) + ' toe ' + toe.toFixed(1)); }); } }
    return { n, bent: bent.size, bad: [...new Set(bad.map(x => x.split(' ')[0]))], first: bad.slice(0, 6) }; });
  expect(r.n).toBeGreaterThan(2000); expect(r.bent, 'the toes bend in the drawings that lift a heel').toBeGreaterThan(300);
  expect(r.bad.length, r.first.join('; ')).toBeLessThanOrEqual(2);
});

test('the V-squat: the pads swing down and forward about an axle behind the lifter, and the back pad ends upright', async ({ page }) => {
  const r = await page.evaluate(() => { const s = rsRoutedSpec('v-squat'), F = t => rsFrame(s, t), top = F(1), bot = F(0), A = [-148, 90], arm = J => Math.hypot(J.shd[0] - A[0], J.shd[1] - A[1]), lean = J => J.torso - 90;
    const ts = [0, 0.1, 0.25, 0.4, 0.5, 0.7, 0.9, 1], knee = J => { const l = J.legs[0], a = _rv.sub(l.hip, l.knee), b = _rv.sub(l.ankle, l.knee); return 180 - Math.acos(_rv.dot(a, b) / _rv.len(a) / _rv.len(b)) * 180 / Math.PI; };
    const post = J => { const q = s.props(J).filter(p => p[0] === 'disc'); return q[0][1]; };
    return { route: RS_ROUTE['v-squat'][0], reach: ts.every(t => F(t).reach !== false), arms: ts.map(t => arm(F(t))), lean: [lean(top), lean(bot)], down: top.shd[1] - bot.shd[1], fwd: bot.shd[0] - top.shd[0], knee: [knee(top), knee(bot)],
      foot: ts.map(t => F(t).legs[0].ankle.join()), hipBelowKnee: bot.legs[0].knee[1] - bot.hip[1], plate: [post(top), post(bot)] }; });
  expect(r.route).toBe('v-squat'); expect(r.reach).toBe(true);
  r.arms.forEach(a => expect(Math.abs(a - r.arms[0]), 'the shoulders stay on the lever\'s circle').toBeLessThan(0.8)); expect(r.arms[0]).toBeGreaterThan(105); expect(r.arms[0]).toBeLessThan(120);
  expect(r.lean[0]).toBeCloseTo(20, 0); expect(r.lean[1]).toBeCloseTo(-4, 0);
  expect(r.down).toBeGreaterThan(35); expect(r.fwd, 'toward the feet, not back').toBeGreaterThan(18);
  expect(r.knee[0]).toBeLessThan(25); expect(r.knee[1]).toBeGreaterThan(95); expect(r.hipBelowKnee, 'the thighs just past level').toBeGreaterThan(3);
  expect(new Set(r.foot).size, 'the feet do not move').toBe(1); expect(r.plate[0][1] - r.plate[1][1], 'the plates ride on the lever').toBeGreaterThan(20);
});

test('the cross: the back foot pivots on its ball, the hips turn about the front hip, the elbow opens last', async ({ page }) => {
  const r = await page.evaluate(() => { const s = rsRoutedSpec('boxing-shadow'), F = t => rsFrame(s, t), D = 180 / Math.PI, hips = J => Math.atan2(J.legs[0].hip[0] - J.legs[1].hip[0], J.legs[0].hip[2] - J.legs[1].hip[2]) * D, sh = J => Math.atan2(J.arms[0].sh[0] - J.arms[1].sh[0], J.arms[0].sh[2] - J.arms[1].sh[2]) * D;
    const ball = J => { const l = J.legs[1], h = 12.94 * l.fd[0] + 4.05 * l.fd[1], to = -l.toeOut / D; return [l.ankle[0] + h * Math.cos(to), l.ankle[1] + 12.94 * l.fd[1] - 4.05 * l.fd[0], l.ankle[2] + h * Math.sin(to)]; }, reach = J => _rv.len(_rv.sub(J.arms[1].grip, J.arms[1].sh)), g = F(0.5), m = F(0.8), e = F(1);
    const heel = J => { const l = J.legs[1]; return l.ankle[1] + RS.heel * l.fd[1] - 3.4 * l.fd[0] - 3.6; };
    return { hips: [g, m, e].map(hips), sh: [g, m, e].map(sh), balls: [g, m, e].map(ball), toes: [g, e].map(J => J.legs[1].toeOut), heel: [g, e].map(heel), leftHip: [g, m, e].map(J => J.legs[0].hip), fist: [g, m, e].map(reach), end: e.arms[1].grip, left: e.arms[0].grip, chin: e.head, front: [g, e].map(J => J.legs[0].ankle.join()), all: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].every(t => F(t).reach !== false) }; });
  expect(r.all).toBe(true);
  expect(r.hips[0]).toBeCloseTo(47, 0); expect(r.hips[2], 'the back hip ends ahead of the front one').toBeCloseTo(-25, 0); expect(Math.abs(r.sh[2] - r.hips[2]), 'the shoulders only just ahead of the hips').toBeLessThan(16);
  expect(r.sh[1], 'halfway, the hips are ahead of the shoulders').toBeGreaterThan(r.hips[1]);
  r.balls.forEach(b => expect(Math.hypot(b[0] - r.balls[0][0], b[1] - r.balls[0][1], b[2] - r.balls[0][2]), 'the ball of the back foot stays put').toBeLessThan(0.6)); expect(r.toes).toEqual([48, 3]); expect(r.heel[0]).toBeGreaterThan(3); expect(r.heel[1]).toBeGreaterThan(9);
  r.leftHip.forEach(h => expect(Math.hypot(h[0] - r.leftHip[0][0], h[2] - r.leftHip[0][2]), 'the front hip is the hinge').toBeLessThan(0.6)); expect(new Set(r.front).size, 'the front foot stays flat').toBe(1);
  expect(r.fist[1], 'the fist is still at the chin when the hips are square').toBeLessThan(40); expect(r.fist[2]).toBeGreaterThan(62); expect(Math.abs(r.end[2]), 'down the middle').toBeLessThan(4);
  expect(Math.hypot(r.left[0] - r.chin[0], r.left[1] - r.chin[1], r.left[2] - r.chin[2]), 'the other glove back at the cheek').toBeLessThan(26);
});

test('the bag, the pads, the ball and the kick still meet what they hit, from the new stance', async ({ page }) => {
  const r = await page.evaluate(() => { const S = id => rsRoutedSpec(id), F = (id, t) => rsFrame(S(id), t), P = (id, t) => { const s = S(id); return typeof s.props === 'function' ? s.props(F(id, t)) : s.props || []; };
    const face = q => Math.min(q[1][0], q[2][0]) - q[3], bag = P('boxing-heavy-bag', 0).filter(q => q[0] === 'cap' && q[3] > 12).sort((a, b) => b[3] - a[3])[0], pads = P('boxing-pad-work', 0).filter(q => q[0] === 'disc' && q[3] === 'x').map(q => q[1]), ball = P('boxing-double-end', 0.75).find(q => q[0] === 'ball')[1];
    const d = (a, b) => _rv.len(_rv.sub(a, b));
    return { bag: bag ? [F('boxing-heavy-bag', 0).arms[0].grip[0] - face(bag), F('boxing-heavy-bag', 1).arms[1].grip[0] - face(bag)] : null, pads: [d(F('boxing-pad-work', 0).arms[0].grip, pads[0]), d(F('boxing-pad-work', 1).arms[1].grip, pads[1])], ball: [d(F('boxing-double-end', 0.25).arms[0].grip, ball), d(F('boxing-double-end', 0.75).arms[1].grip, ball)],
      still: ['boxing-heavy-bag', 'boxing-pad-work', 'boxing-double-end', 'boxing-kick-rounds', 'boxing-weighted-shadow'].map(id => [id, [0, 0.2, 0.4, 0.5, 0.6, 0.75, 0.9, 1].filter(t => F(id, t).reach === false).length]) }; });
  expect(r.bag, 'the heavy bag is drawn').not.toBeNull(); r.bag.forEach(x => { expect(x).toBeGreaterThan(-8); expect(x).toBeLessThan(4); });
  r.pads.forEach(x => expect(x).toBeLessThan(12)); r.ball.forEach(x => expect(x).toBeLessThan(16)); r.still.forEach(([id, n]) => expect(n, id + ' reaches every target').toBe(0));
});

test('the lying twist: the pelvis rolls, the shoulders stay down, the hand keeps the knee', async ({ page }) => {
  const r = await page.evaluate(() => { const s = rsRoutedSpec('supine-spinal-twist'), F = t => rsFrame(s, t), roll = J => Math.atan2(J.legs[0].hip[1] - J.legs[1].hip[1], J.legs[0].hip[2] - J.legs[1].hip[2]) * 180 / Math.PI, a = F(0.4), e = F(1);
    const hold = t => { const J = F(t), l = J.legs[0], u = _rv.norm(_rv.sub(l.knee, l.hip)), v = _rv.sub(J.arms[1].grip, l.hip), d = _rv.dot(v, u); return [d, _rv.len(_rv.sub(v, _rv.mul(u, d)))]; };
    return { roll: [roll(a), roll(e)], sh: [0, 0.4, 0.7, 1].map(t => F(t).arms.map(x => x.sh[1])), hip: [a.legs[0].hip[1], e.legs[0].hip[1]], knee: e.legs[0].knee, shin: a.legs[0].knee[1] - a.legs[0].ankle[1], hold: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map(hold), arm: [0, 1].map(t => { const x = F(t).arms[0]; return _rv.len(_rv.sub(x.grip, x.sh)); }), head: e.hy, long: [0, 0.4, 1].map(t => { const l = F(t).legs[1]; return _rv.len(_rv.sub(l.ankle, l.hip)); }), ok: [0, 0.2, 0.4, 0.6, 0.8, 1].every(t => F(t).reach !== false), same: RS_ROUTE['ms-classic-spinal-twist'][2].kind }; });
  expect(r.ok).toBe(true); expect(Math.abs(r.roll[0])).toBeLessThan(2); expect(r.roll[1]).toBeCloseTo(70, 0); r.sh.flat().forEach(y => expect(y, 'both shoulders on the floor').toBeLessThan(15));
  expect(r.hip[1] - r.hip[0], 'the hip leaves the floor').toBeGreaterThan(12); expect(r.knee[2], 'the knee well across').toBeLessThan(-33); expect(r.knee[1]).toBeLessThan(18); expect(Math.abs(r.shin), 'the shin level when the knee is up').toBeLessThan(3);
  r.hold.forEach(([along, off]) => { expect(off, 'the hand on the thigh').toBeLessThan(10); expect(along, 'near the knee').toBeGreaterThan(18); }); r.arm.forEach(x => expect(x, 'the other arm straight out').toBeGreaterThan(65)); r.long.forEach(x => expect(x, 'the other leg long').toBeGreaterThan(86)); expect(r.head, 'the head turned away from the knee').toBeGreaterThan(0.6);
});
