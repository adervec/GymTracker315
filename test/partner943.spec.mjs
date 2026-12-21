// feat 943 — the partner exercises get their partner: a second person drawn as a slate mannequin (rsPartner)
import { test, expect } from '@playwright/test';

test('the partner is drawn where each exercise puts them, and moves with the rep', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(() => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)), T = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const all = (s, J) => (typeof s.props === 'function' ? s.props(J) : s.props) || [], parts = (s, J) => all(s, J).filter(q => (q[0] === 'ball' ? q[3] : q[5]) === 'partner');
    const low = q => q[0] === 'cap' ? Math.min(q[1][1] - q[3], q[2][1] - q[4]) : q[1][1] - q[2];
    const o = {};
    ['piggyback-squat', 'partner-resisted-push-up', 'partner-towel-curl', 'partner-floor-back-extension'].forEach(id => { const s = sp(id);
      o[id] = { route: RS_ROUTE[id][2].partner, n: parts(s, rsFrame(s, 0)).length, reach: T(20).every(t => rsFrame(s, t).reach !== false), floor: Math.min(...T(20).map(t => Math.min(...parts(s, rsFrame(s, t)).map(low)))) }; });
    { const s = sp('piggyback-squat'); o.ride = T(4).map(t => { const J = rsFrame(s, t), P = parts(s, J), head = P.find(q => q[0] === 'ball' && q[2] > 9), knees = P.filter(q => q[0] === 'cap' && q[3] === 8).map(q => q[2]);
      const shins = P.filter(q => q[0] === 'cap' && q[3] === 5.5); return { head: head[1][1] - J.shd[1], hands: J.arms.map(a => Math.min(...knees.map(k => d(k, a.grip)))), feet: Math.min(...shins.map(q => q[2][1])) }; }); }
    { const s = sp('partner-resisted-push-up'); o.press = [0, 1].map(t => { const J = rsFrame(s, t), u = [J.shd[0] - J.hip[0], J.shd[1] - J.hip[1]], n = Math.hypot(u[0], u[1]), f = [u[1] / n, -u[0] / n];
      const B = [J.shd[0] - f[0] * 12 - u[0] / n * 14, J.shd[1] - f[1] * 12 - u[1] / n * 14], H = J.head; return { hands: parts(s, J).filter(q => q[0] === 'ball' && q[2] < 5).map(h => [Math.abs(h[1][0] - B[0]), Math.abs(h[1][1] - B[1]), h[1][2]]), head: Math.min(...parts(s, J).filter(q => q[0] === 'cap').map(q => { const a = q[1], b = q[2], ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1, k = Math.max(0, Math.min(1, ((H[0] - a[0]) * ab[0] + (H[1] - a[1]) * ab[1] + (H[2] - a[2]) * ab[2]) / L2)); return d([a[0] + ab[0] * k, a[1] + ab[1] * k, a[2] + ab[2] * k], H) - q[3] - RS.headR; })) }; }); }
    { const s = sp('partner-towel-curl'); o.towel = [0, 1].map(t => { const J = rsFrame(s, t), tw = all(s, J).filter(q => q[0] === 'cap' && q[5] === 'towel'), hands = parts(s, J).filter(q => q[0] === 'ball' && q[2] < 5);
      return { strands: tw.length, fromLifter: J.arms.map(a => Math.min(...tw.map(q => Math.min(d(q[1], a.grip), d(q[2], a.grip))))), toPartner: hands.map(h => Math.min(...tw.map(q => d(q[2], h[1])))), equip: s.equip }; }); }
    { const s = sp('partner-floor-back-extension'); o.hold = [0, 1].map(t => { const J = rsFrame(s, t), C = J.legs.map(l => [0, 1, 2].map(i => l.knee[i] + (l.ankle[i] - l.knee[i]) * 0.65 + (i === 1 ? 6 : 0))), hands = parts(s, J).filter(q => q[0] === 'ball' && q[2] < 5);
      return { hands: hands.map(h => Math.min(...C.map(c => d(h[1], c)))), behind: Math.max(...parts(s, J).map(q => q[0] === 'cap' ? Math.max(q[1][0], q[2][0]) : q[1][0])) - Math.min(...J.legs.map(l => l.ankle[0])), cam: s.cam.dx }; }); }
    return o; });
  ['piggyback-squat', 'partner-resisted-push-up', 'partner-towel-curl', 'partner-floor-back-extension'].forEach(id => { const r = g[id];
    expect(r.route, id + ': routed to its partner').toBeTruthy(); expect(r.n, id + ': a whole second person').toBeGreaterThan(14); expect(r.reach, id + ': every limb reaches').toBe(true); expect(r.floor, id + ': the partner stays on the floor, not in it').toBeGreaterThan(-2); });
  // the rider: the head above the lifter's shoulders all the way down and up, the lifter's hands under the rider's knees
  g.ride.forEach(f => { expect(f.head, 'the rider rides high on the back').toBeGreaterThan(10); expect(f.feet, "the rider's feet well off the floor").toBeGreaterThan(15); f.hands.forEach(v => expect(v, "the lifter's hands under the rider's knees").toBeLessThan(12)); });
  // the presser: both hands on the upper back at the bottom and the top, kneeling on the far side
  g.press.forEach(f => { expect(f.hands.length).toBe(2); f.hands.forEach(h => { expect(h[0], 'along the back').toBeLessThan(10); expect(h[1], 'on the back, not above it').toBeLessThan(3); expect(Math.abs(h[2]), 'on the middle of the back').toBeLessThan(3); }); expect(f.head, "no part of the partner on or over the lifter's head").toBeGreaterThan(4); });
  // the anchor: kneeling behind the feet, both hands on the lower legs, and in the picture
  g.hold.forEach(f => { f.hands.forEach(v => expect(v, "the partner's hands on the lower legs").toBeLessThan(3)); expect(f.behind, 'the partner reaches no further than the calves').toBeLessThan(30); expect(f.cam, 'the camera moves toward the feet').toBeGreaterThan(20); });
  // the towel: from the lifter's hands to the partner's, both ends of the curl; no band
  g.towel.forEach(f => { expect(f.equip).toBe('none'); expect(f.strands).toBeGreaterThan(2); f.fromLifter.forEach(v => expect(v, "the towel in the lifter's hands").toBeLessThan(1)); f.toPartner.forEach(v => expect(v, "and in the partner's").toBeLessThan(2)); });
});
