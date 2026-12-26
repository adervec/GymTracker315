// feat 944 — the whole partner in the superfriend smashes and pad work; the jackknife pull-up's chair, the uneven pull-up's hand on
// the wrist, the butterfly sit-up, the eight-count's two push-ups and the burpee pull-up's bar
import { test, expect } from '@playwright/test';

test('each draws what its text says', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(() => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)), T = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const all = (s, J) => (typeof s.props === 'function' ? s.props(J) : s.props) || [], parts = (s, J) => all(s, J).filter(q => (q[0] === 'ball' ? q[3] : q[5]) === 'partner');
    const low = q => q[0] === 'cap' ? Math.min(q[1][1] - q[3], q[2][1] - q[4]) : q[1][1] - q[2];
    const o = { reach: {} };
    ['ms-superfriend-quad-smash', 'ms-superfriend-calf-smash', 'boxing-pad-work', 'jackknife-pull-up', 'uneven-pull-up', 'butterfly-sit-up', 'eight-count-push-up', 'burpee-pull-up'].forEach(id => { const s = sp(id); o.reach[id] = T(40).every(t => rsFrame(s, t).reach !== false); });
    // the smash partners: a whole person, one foot on the leg, the other on the floor
    o.smash = ['ms-superfriend-quad-smash', 'ms-superfriend-calf-smash'].map(id => { const s = sp(id); return T(4).map(t => { const J = rsFrame(s, t), P = parts(s, J), feet = P.filter(q => q[0] === 'cap' && q[3] === 3.6);
      const l = J.legs[0], top = Math.max(...[l.knee, l.ankle, l.hip].map(p => p[1]));
      return { n: P.length, floor: Math.min(...P.map(low)), feet: feet.map(q => Math.min(q[1][1], q[2][1])).sort((a, b) => a - b), onLeg: Math.min(...feet.map(q => Math.min(...[l.hip, l.knee, l.ankle].map(p => Math.abs(q[1][2] - p[2]) < 30 ? d(q[1], p) : 99)))), top }; }); });
    // pad work: the partner's hands at the mitts
    { const s = sp('boxing-pad-work'), J = rsFrame(s, 0), pr = all(s, J), mitts = pr.filter(q => q[0] === 'disc' && q[4] === 'pad'), hands = parts(s, J).filter(q => q[0] === 'ball' && q[2] < 5);
      o.pads = { mitts: mitts.length, n: parts(s, J).length, hands: hands.map(h => Math.min(...mitts.map(m => d(h[1], m[1])))) }; }
    // the jackknife: the heels on the chair seat at the hang and the top
    { const s = sp('jackknife-pull-up'), pr = all(s, rsFrame(s, 0)); o.jack = { seat: pr.some(q => q[0] === 'box' && q[7] === 'wood' && q[4] === 61), heels: [0, 1].map(t => rsFrame(s, t).legs.map(l => [l.ankle[0], l.ankle[1]])), hips: [0, 1].map(t => rsFrame(s, t).hip[1]) }; }
    // the uneven pull-up: the free hand on the working wrist
    { const s = sp('uneven-pull-up'); o.wrist = [0, 1].map(t => { const J = rsFrame(s, t), a = J.arms[0], w = [0, 1, 2].map(i => a.grip[i] + (a.el[i] - a.grip[i]) / d(a.el, a.grip) * 6); return d(J.arms[1].grip, w); }); }
    // the butterfly: the knees out, the hands overhead on the floor at the bottom and past the feet at the top
    { const s = sp('butterfly-sit-up'), A = rsFrame(s, 0), B = rsFrame(s, 1); o.fly = { knees: [A, B].map(J => J.legs.map(l => Math.abs(l.knee[2]))), low: A.arms.map(a => a.grip), top: B.arms.map(a => a.grip), feet: Math.max(...B.legs.map(l => l.ankle[0])) }; }
    // the eight-count: two push-ups; the burpee pull-up: the bar, a hang off the floor and a pull-up
    o.eight = sp('eight-count-push-up').phases.filter(p => p.label === 'Chest down').length;
    { const s = sp('burpee-pull-up'), bar = all(s, rsFrame(s, 0)).some(q => q[0] === 'cap' && q[5] === 'steel' && Math.abs(q[1][1] - 228) < 1 && Math.abs(q[2][1] - 228) < 1);
      const hung = s.keys.filter(k => Math.abs(k[1].arms.to[1] - 228) < 1).map(k => rsFrame(s, k[0])); o.burpee = { bar, hung: hung.length, feet: Math.min(...hung.map(J => Math.min(...J.legs.map(l => l.ankle[1])))), grips: hung.map(J => J.arms.map(a => a.grip[1])), pull: s.phases.some(p => p.label === 'Pull-up') }; }
    // the review's fixes: the chin over the bar, the bar elbow down in front at the top, the eight-count stands up, the drop goes down,
    // the soles together, the calf smash's toes under, the quad smash's arms on the floor
    { const s = sp('uneven-pull-up'), J = rsFrame(s, 1), a = J.arms[0]; o.top = { el: [a.el[0] - a.sh[0], a.el[1] - a.sh[1]], chin: J.head[1] - 8 - 228 }; }
    { const s = sp('jackknife-pull-up'), J = rsFrame(s, 1); o.jchin = J.head[1] - 8 - 172; }
    { const s = sp('burpee-pull-up'), top = s.keys.find(k => k[1].pelvis[1] > 160), J = rsFrame(s, top[0]); o.bchin = J.head[1] - 8 - 228; o.bels = J.arms.map(a => a.el[1] - a.sh[1]);
      const ph = s.phases.find(p => p.label === 'Drop'); o.drop = rsFrame(s, ph.to).hip[1] - rsFrame(s, ph.from).hip[1]; }
    o.eightJump = sp('eight-count-push-up').phases.some(p => p.label === 'Jump');
    o.roll = (sp('butterfly-sit-up').keys[0][1].legs || {}).roll;
    { const s = sp('ms-superfriend-calf-smash'), J = rsFrame(s, 1); o.calf = { ankle: J.legs[0].ankle[1], knee: J.legs[0].knee[1] }; }
    { const s = sp('ms-superfriend-quad-smash'), J = rsFrame(s, 0); o.quadEls = J.arms.map(a => a.el[1]); }
    return o; });
  Object.entries(g.reach).forEach(([id, ok]) => expect(ok, id + ': every limb reaches').toBe(true));
  g.smash.forEach(frames => frames.forEach(f => { expect(f.n, 'a whole partner').toBeGreaterThan(14); expect(f.floor, 'the partner on the floor, not in it').toBeGreaterThan(-2); expect(f.feet[0], 'the standing foot on the floor').toBeLessThan(6); expect(f.feet[1], 'the other foot up on the leg').toBeGreaterThan(f.feet[0] + 8); }));
  expect(g.pads.mitts).toBe(2); expect(g.pads.n).toBeGreaterThan(14); g.pads.hands.forEach(v => expect(v, "the partner's hands behind the mitts").toBeLessThan(10));
  expect(g.jack.seat, 'a chair').toBe(true); g.jack.heels.flat().forEach(h => { expect(Math.abs(h[0] - 72), 'the heels on the seat').toBeLessThan(2); expect(Math.abs(h[1] - 69)).toBeLessThan(2); }); expect(g.jack.hips[1] - g.jack.hips[0], 'the body rises').toBeGreaterThan(40);
  g.wrist.forEach(v => expect(v, 'the free hand on the working wrist').toBeLessThan(3));
  g.fly.knees.flat().forEach(z => expect(z, 'the knees out').toBeGreaterThan(25)); g.fly.low.forEach(p => { expect(p[1], 'the hands on the floor overhead').toBeLessThan(10); expect(p[0]).toBeLessThan(-60); }); g.fly.top.forEach(p => { expect(p[1], 'touching the floor').toBeLessThan(10); expect(p[0], 'past the feet').toBeGreaterThan(g.fly.feet); });
  expect(g.eight, 'two push-ups').toBe(2); expect(g.eightJump, 'the eight-count stands up at the end; no jump').toBe(false);
  expect(g.top.el[0], "the bar arm's elbow in front of the shoulder at the top").toBeGreaterThan(-6); expect(g.top.el[1], 'and below it').toBeLessThan(0); expect(g.top.chin, 'the chin over the bar').toBeGreaterThan(2); expect(g.jchin).toBeGreaterThan(2);
  expect(g.bchin, 'the burpee pull-up: the chin over the bar').toBeGreaterThan(2); g.bels.forEach(v => expect(v, 'the elbows down beside the ribs').toBeLessThan(-5)); expect(g.drop, 'the drop goes down').toBeLessThan(0);
  expect(g.roll, 'the soles turned to face each other').toBeLessThan(-60); expect(g.calf.ankle, 'the calf smash: the toes under, the ankle up').toBeGreaterThan(17); expect(g.calf.knee, 'the knee down').toBeLessThan(9);
  g.quadEls.forEach(y => expect(y, 'the arms resting on the floor').toBeLessThan(14));
  expect(g.burpee.bar, 'a bar overhead').toBe(true); expect(g.burpee.hung).toBeGreaterThan(1); expect(g.burpee.feet, 'hanging, the feet off the floor').toBeGreaterThan(15); g.burpee.grips.flat().forEach(y => expect(Math.abs(y - 228), 'the hands on the bar').toBeLessThan(1)); expect(g.burpee.pull).toBe(true);
});
