// feat 947 — the close, uneven (a hand on a ball) and one-arm handstand push-ups, the lever push-up's ball, the multi-hip machine,
// the wheeled sled and the treadmill in sled mode
import { test, expect } from '@playwright/test';

test('each draws its own hands, ball or machine', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(() => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)), T = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const all = (s, J) => (typeof s.props === 'function' ? s.props(J) : s.props) || [];
    const o = { reach: {} };
    ['close-handstand-push-up', 'uneven-handstand-push-up', 'one-arm-handstand-push-up', 'lever-push-up', 'multi-hip-kickback', 'tank-sled-push', 'sled-treadmill-push'].forEach(id => { const s = sp(id); o.reach[id] = T(40).every(t => rsFrame(s, t).reach !== false); });
    o.close = [0, 1].map(t => rsFrame(sp('close-handstand-push-up'), t).arms.map(a => Math.abs(a.grip[2])));
    { const s = sp('uneven-handstand-push-up'), J = rsFrame(s, 1), ball = all(s, J).find(q => q[0] === 'ball'); o.uneven = { ball: !!ball, hands: J.arms.map(a => a.grip[1]), onBall: ball ? Math.min(...J.arms.map(a => d(a.grip, [ball[1][0], ball[1][1] + ball[2] + 3, ball[1][2]]))) : 99 }; }
    { const s = sp('one-arm-handstand-push-up'); o.one = [0, 1].map(t => rsFrame(s, t).arms.map(a => a.grip[1])); }
    { const s = sp('lever-push-up'); o.lever = [0, 1].map(t => { const J = rsFrame(s, t), ball = all(s, J).find(q => q[0] === 'ball'), lv = J.arms[1];
      return { ball: ball ? d(ball[1], [lv.grip[0], 12.5, lv.grip[2]]) : 99, straight: d(lv.sh, lv.grip) / RS.arm, work: J.arms[0].grip[1], z: Math.abs(lv.grip[2]) }; }); }
    { const s = sp('multi-hip-kickback'); o.multi = [0, 1].map(t => { const J = rsFrame(s, t), l = J.legs[0], roll = all(s, J).find(q => q[0] === 'cap' && q[5] === 'pad'), c = roll ? roll[1] : [0, 0, 0];
      const ax = _rv.sub(l.knee, l.hip), k = Math.max(0, Math.min(1, _rv.dot(_rv.sub([c[0], c[1], l.hip[2]], l.hip), ax) / _rv.dot(ax, ax))), p = _rv.add(l.hip, _rv.mul(ax, k));
      return { roller: !!roll, off: Math.hypot(c[0] - p[0], c[1] - p[1]), along: k, trunk: Math.atan2(J.shd[1] - J.hip[1], J.shd[0] - J.hip[0]) * 180 / Math.PI, back: l.knee[0] - l.hip[0] }; }); }
    { const s = sp('tank-sled-push'), pr = all(s, rsFrame(s, 0)); o.tank = { wheels: pr.filter(q => q[0] === 'disc' && q[3] === 'z' && q[4] === 'iron').length, skid: pr.some(q => q[0] === 'box' && q[3] === 2 && q[4] === 8) }; }
    { const s = sp('sled-treadmill-push'), J = rsFrame(s, 0), pr = all(s, J), bars = pr.filter(q => q[0] === 'cap' && q[5] === 'steel'); o.mill = { belt: pr.some(q => q[0] === 'box' && q[7] === 'mat' && q[1] < -100), hands: J.arms.map(a => Math.min(...bars.map(b => d(b[2], a.grip)))), sled: pr.some(q => q[0] === 'disc') }; }
    return o; });
  Object.entries(g.reach).forEach(([id, ok]) => expect(ok, id + ': every limb reaches').toBe(true));
  g.close.flat().forEach(z => expect(z, 'the hands close together').toBeLessThan(13));
  expect(g.uneven.ball, 'a ball').toBe(true); expect(Math.min(...g.uneven.hands), 'one hand on the floor').toBeLessThan(5); expect(g.uneven.onBall, 'the other on the ball').toBeLessThan(3);
  g.one.forEach(h => { expect(h[0], 'one hand on the floor').toBeLessThan(5); expect(h[1], 'the other off it').toBeGreaterThan(h[0]); });
  g.lever.forEach(f => { expect(f.ball, 'the straight hand on the ball').toBeLessThan(2); expect(f.straight, 'the lever arm straight').toBeGreaterThan(0.97); expect(f.work, 'the working hand on the floor').toBeLessThan(5); });
  expect(g.lever[0].z, 'the ball rolls out as the body goes down').toBeGreaterThan(g.lever[1].z);
  g.multi.forEach(f => { expect(f.roller, 'a roller').toBe(true); expect(f.off, 'behind the thigh, touching it').toBeLessThan(14); expect(f.along, 'above the knee').toBeGreaterThan(0.6); expect(f.trunk, 'standing tall').toBeGreaterThan(78); });
  expect(g.multi[1].back, 'the leg driven back from the hip').toBeLessThan(-15);
  expect(g.tank.wheels, 'four wheels').toBe(4); expect(g.tank.skid, 'no skids').toBe(false);
  expect(g.mill.belt, 'a belt under the feet').toBe(true); expect(g.mill.sled, 'no sled plates').toBe(false); g.mill.hands.forEach(v => expect(v, 'the hands on the push bars').toBeLessThan(3));
});

test('the one-leg fold has one leg bent against the other; the side lunge stretch is held on one side', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, bend = l => { const a = [0, 1, 2].map(i => l.hip[i] - l.knee[i]), b = [0, 1, 2].map(i => l.ankle[i] - l.knee[i]); return Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)) * 57.3; };
    const f = sp('head-to-knee-fold'), F = [0, 1].map(s => rsFrame(f, s)), k = sp('side-lunge-adductor-stretch'), K = [0, 0.5, 1].map(s => rsFrame(k, s));
    return { reach: [...F, ...K].every(J => J.reach !== false), long: F.map(J => bend(J.legs[0])), bent: F.map(J => bend(J.legs[1])), knee: F.map(J => J.legs[1].knee), foot: F.map(J => J.legs[1].ankle), chest: F.map(J => J.shd[1]),
      side: [bend(K[2].legs[0]), bend(K[2].legs[1]), K[2].legs[0].hip[2] - 9], hold: k.phases.map(p => p.sec), feet: K.map(J => J.legs.map(l => l.ankle[2])) }; });
  expect(g.reach).toBe(true);
  g.long.forEach(a => expect(a, 'the long leg').toBeGreaterThan(165)); g.bent.forEach(a => expect(a, 'the other knee').toBeLessThan(80)); g.knee.forEach(k => { expect(k[2], 'out to the side').toBeLessThan(-35); expect(k[1], 'on the floor').toBeLessThan(22); }); g.foot.forEach(a => expect(Math.abs(a[2] - 5), 'its foot against the inner thigh').toBeLessThan(8));
  expect(g.chest[1], 'the chest goes down over the leg').toBeLessThan(g.chest[0] - 8);
  expect(g.side[0], 'bent').toBeLessThan(110); expect(g.side[1], 'straight').toBeGreaterThan(165); expect(g.side[2], 'over the bent leg').toBeGreaterThan(20); expect(Math.max(...g.hold), 'held, not flowing').toBeGreaterThanOrEqual(20);
  g.feet.forEach(z => { expect(z[0]).toBeCloseTo(g.feet[0][0], 0); expect(z[1]).toBeCloseTo(g.feet[0][1], 0); });
});

test('the wheelbarrow sled is dragged back by its own handles, and still pushed as before', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(() => ['wheelbarrow-backward-drag', 'wheelbarrow-sled-push'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), J = rsFrame(s, 0.25), pr = typeof s.props === 'function' ? s.props(J) : s.props, posts = pr.filter(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[2][1] - 104) < 1);
    return { reach: [0, 0.25, 0.5, 0.75].every(t => rsFrame(s, t).reach !== false), wheels: pr.filter(q => q[0] === 'disc' && q[3] === 'z').length, hands: J.arms.map(a => Math.min(...posts.map(q => Math.hypot(q[2][0] - a.grip[0], q[2][2] - a.grip[2])))), feet: J.legs.map(l => l.ankle[0]), post: posts[0][2][0] }; }));
  g.forEach(x => { expect(x.reach).toBe(true); expect(x.wheels, 'its two wheels').toBe(2); x.hands.forEach(d => expect(d, 'a hand on each handle').toBeLessThan(6)); x.feet.forEach(f => expect(f, 'the feet behind the handles').toBeLessThan(x.post)); });
});
