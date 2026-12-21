// feat 940 — eleven prison and home exercises get the prop they are done with (a table, a chair seat, a ball, a bag, a post, a broom with bags)
import { test, expect } from '@playwright/test';

const IDS = ['table-inverted-row', 'jackknife-squat', 'supported-squat', 'loaded-bench-dip', 'goblet-duck-walk', 'assisted-one-leg-squat', 'uneven-squat',
  'foam-hamstrings', 'foam-adductors', 'vertical-pull', 'broomstick-bag-squat'];

test('each draws its own prop, and every limb reaches at every moment', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(ids => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0));
    const props = (s, J) => (typeof s.props === 'function' ? s.props(J) : s.props) || [];
    const o = { reach: {} };
    ids.forEach(id => { const s = sp(id); o.reach[id] = [0, 0.25, 0.5, 0.75, 1].every(t => rsFrame(s, t).reach !== false); });
    { const s = sp('table-inverted-row'), J = rsFrame(s, 1); o.table = { top: props(s, J).some(q => q[0] === 'box' && q[7] === 'wood' && q[3] > 65 && q[4] < 80), grips: [0, 1].map(t => rsFrame(s, t).arms.map(a => a.grip[1])) }; }
    { const s = sp('jackknife-squat'), A = rsFrame(s, 0), B = rsFrame(s, 1); o.jack = { hands: [A, B].map(J => J.arms.map(a => a.grip[1])), low: A.hip[1], high: B.hip[1] }; }
    { const s = sp('supported-squat'), A = rsFrame(s, 0), B = rsFrame(s, 1); o.sup = { hands: [A, B].map(J => J.arms.map(a => a.grip[1])), low: A.hip, arm: d(A.arms[0].sh, A.arms[0].grip) }; }
    { const s = sp('loaded-bench-dip'), J = rsFrame(s, 0.5), bag = props(s, J).find(q => q[0] === 'cap' && q[5] === 'canvas'); o.lap = bag ? Math.min(bag[1][1], bag[2][1]) - Math.max(...J.legs.map(l => (l.hip[1] + l.knee[1]) / 2)) : -99; }
    { const s = sp('goblet-duck-walk'), J = rsFrame(s, 0.5); o.goblet = { equip: s.equip, gap: Math.abs(J.arms[0].grip[2] - J.arms[1].grip[2]), y: J.arms[0].grip[1] - J.hip[1] }; }
    { const s = sp('assisted-one-leg-squat'), J = rsFrame(s, 1), ball = props(s, J).find(q => q[0] === 'ball'); o.ballHand = ball ? d(J.arms[0].grip, [ball[1][0], ball[1][1] + ball[2], ball[1][2]]) : 99; }
    { const s = sp('uneven-squat'); o.uneven = { feet: [0, 0.5, 1].map(t => rsFrame(s, t).legs[1].ankle[1]), ball: props(s, rsFrame(s, 0)).some(q => q[0] === 'ball'), low: rsFrame(s, 0).hip[1] }; }
    { const s = sp('foam-hamstrings'); o.ham = { roller: props(s, rsFrame(s, 0)).some(q => q[0] === 'cap' && q[5] === 'mat' && Math.abs(q[1][0] - 40) < 2), hips: [0, 1].map(t => rsFrame(s, t).hip[1]) }; }
    o.add = (RS_ROUTE['foam-adductors'] || [])[2];
    { const s = sp('vertical-pull'), A = rsFrame(s, 0), B = rsFrame(s, 1); o.vp = { grips: [0, 0.5, 1].map(t => rsFrame(s, t).arms[0].grip), arm: d(A.arms[0].sh, A.arms[0].grip), lean: A.hip[0], up: B.hip[0] }; }
    { const s = sp('broomstick-bag-squat'), J = rsFrame(s, 0), pr = props(s, J), stick = pr.find(q => q[0] === 'cap' && q[5] === 'wood'); o.broom = { equip: s.equip, stick: stick ? d(stick[1], stick[2]) : 0, bags: pr.filter(q => q[0] === 'cap' && q[5] === 'canvas').length }; }
    return o; }, IDS);
  Object.entries(g.reach).forEach(([id, ok]) => expect(ok, id + ': every limb reaches').toBe(true));
  expect(g.table.top, 'a table top').toBe(true); g.table.grips.flat().forEach(y => expect(Math.abs(y - 74)).toBeLessThan(2));
  g.jack.hands.flat().forEach(y => expect(Math.abs(y - 47), 'the hands on the seat').toBeLessThan(2)); expect(g.jack.low, 'all the way down').toBeLessThan(35); expect(g.jack.high).toBeGreaterThan(85);
  g.sup.hands.flat().forEach(y => expect(Math.abs(y - 86), 'the hands on the table edge').toBeLessThan(2)); expect(g.sup.low[1], 'all the way down').toBeLessThan(40); expect(Math.abs(g.sup.low[0]), 'the hips over the heels, not hanging back off the arms').toBeLessThan(20);
  expect(g.lap, 'a bag on the thighs').toBeGreaterThan(5);
  expect(g.goblet.equip).toBe('kettlebell'); expect(g.goblet.gap, 'the hands together on the bell').toBeLessThan(30); expect(g.goblet.y, 'at the chest').toBeGreaterThan(20);
  expect(g.ballHand, 'the hand on the ball at the bottom').toBeLessThan(4);
  g.uneven.feet.forEach(y => expect(Math.abs(y - 30), 'one foot up on the ball').toBeLessThan(2)); expect(g.uneven.ball).toBe(true); expect(g.uneven.low, 'all the way down').toBeLessThan(38);
  expect(g.ham.roller).toBe(true); g.ham.hips.forEach(y => { expect(y).toBeGreaterThan(24); expect(y).toBeLessThan(34); });
  expect(g.add).toEqual({ at: 'add' });
  g.vp.grips.forEach(q => { expect(Math.abs(q[0] - 40)).toBeLessThan(2); expect(Math.abs(q[1] - 125)).toBeLessThan(2); }); expect(g.vp.arm, 'leaning back on long arms').toBeGreaterThan(62);
  expect(g.vp.lean, 'the hips behind the feet when leaning back').toBeLessThan(0); expect(Math.abs(g.vp.up - 22), 'upright over the feet').toBeLessThan(3);
  expect(g.broom.equip, 'no barbell').toBe('none'); expect(g.broom.stick, 'a broom handle about 1.5 m').toBeGreaterThan(140); expect(g.broom.bags, 'a bag on each end').toBe(2);
});
