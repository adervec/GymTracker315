// feat 942 — nine exercises that borrowed the nearest drawing get their own: the hammer row-curl, the Titanic, the barbarian
// clean to thrust, the mother-ducker, the monkey king, death frogs, the head bridge, the wall walk up and the closing bridge
import { test, expect } from '@playwright/test';

const IDS = ['hammer-row-curl', 'kb-titanic', 'kb-barbarian-clean-thrust', 'kb-mother-ducker', 'kb-monkey-king', 'db-death-frogs', 'head-bridge', 'wall-walk-bridge-up', 'closing-bridge'];

test('each has its own drawing, and every limb reaches at every moment', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const g = await page.evaluate(ids => {
    const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], (p[2] || 0) - (q[2] || 0)), T = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    const props = (s, J) => (typeof s.props === 'function' ? s.props(J) : s.props) || [];
    const o = { reach: {}, route: {} };
    ids.forEach(id => { const s = sp(id); o.reach[id] = T(40).every(t => rsFrame(s, t).reach !== false); o.route[id] = JSON.stringify(RS_ROUTE[id][2]); });
    { const s = sp('hammer-row-curl'), R = rsFrame(s, 0.55), C = rsFrame(s, 1); o.curl = { el: d(R.arms[0].el, C.arms[0].el), hand: d(C.arms[0].sh, C.arms[0].grip), row: d(R.arms[0].sh, R.arms[0].grip), lab: s.phases.map(p => p.label) }; }
    { const s = sp('kb-titanic'), P = rsFrame(s, 0), A = rsFrame(s, 0.25), B = rsFrame(s, 0.75);
      o.titanic = { pass: d(P.arms[0].grip, P.arms[1].grip), lowA: A.arms[0].grip, lowB: B.arms[0].grip, seat: props(s, A).some(q => q[0] === 'box' && q[7] === 'pad' && q[4] === 45), feet: Math.min(...A.legs.map(l => l.ankle[1])), equip: s.equip }; }
    { const s = sp('kb-barbarian-clean-thrust'), n = s.keys.length - 1, J = t => rsFrame(s, t), bell = Jf => { const b = Jf.bar3, dd = s.kbDir(Jf, 0, Jf.arms[0]); return [b[0] + dd[0] * 11.5, b[1] + dd[1] * 11.5, b[2] + dd[2] * 11.5]; };
      const ov = J(5 / n), bh = J(7 / n);
      o.barb = { over: ov.bar3[1] - ov.head[1], behind: [bh.bar3[0] - bh.head[0], bh.bar3[1] - bh.shd[1]], els: bh.arms.map(a => a.el[1] - a.sh[1]), clear: Math.min(...T(160).map(t => { const Jf = J(t); return d(bell(Jf), Jf.head) - RS.headR - 9.2; })), labs: s.phases.map(p => p.label) }; }
    { const s = sp('kb-mother-ducker'), U = rsFrame(s, 0.125), L = rsFrame(s, 0); o.duck = { up: U.hip[1], low: L.hip[1], stagger: Math.abs(U.legs[0].ankle[0] - U.legs[1].ankle[0]), equip: s.equip }; }
    { const s = sp('kb-monkey-king'), F = rsFrame(s, 0), P = rsFrame(s, 0.25);
      o.monkey = { feet: F.legs.map(l => l.ankle[1]), floor: F.arms.map(a => a.grip[1]), pull: P.arms[0].grip[1], hips: Math.max(...T(20).map(t => rsFrame(s, t).hip[1])), box: props(s, F).some(q => q[0] === 'box' && q[7] === 'wood') }; }
    { const s = sp('db-death-frogs'), n = s.keys.length - 1; o.frogs = { equip: s.equip, sq: rsFrame(s, 0).arms.map(a => a.grip[1]), stand: rsFrame(s, (n - 1) / n).hip[1], labs: s.phases.map(p => p.label) }; }
    { const s = sp('head-bridge'), A = rsFrame(s, 0), B = rsFrame(s, 1);
      o.hb = { low: Math.min(...T(80).map(t => rsFrame(s, t).head[1] - RS.headR)), top: B.head[1] - RS.headR, hands: B.arms.map(a => a.grip[1]), els: B.arms.map(a => a.el[1] - a.grip[1]), hips: B.hip[1], set: A.hip[1], beside: Math.abs(B.arms[0].grip[0] - B.head[0]), shd: B.shd[1] - A.shd[1], under: B.shd[0] - B.head[0], still: A.arms.map((a, i) => d(a.grip, B.arms[i].grip)) }; }
    { const s = sp('wall-walk-bridge-up'), face = Math.max(...props(s, rsFrame(s, 0)).filter(q => q[0] === 'box' && q[7] === 'wall').map(q => q[2])), M = rsFrame(s, 0.72);
      o.up = { ph: s.phases.map(p => [p.label, p.from, p.to]), clear: Math.min(...T(80).map(t => rsFrame(s, t).head[0] - RS.headR)) - face, onWall: M.arms.map(a => a.grip[0] - face), step: Math.abs(M.arms[0].grip[1] - M.arms[1].grip[1]) }; }
    { const s = sp('closing-bridge'), E = rsFrame(s, 1), W = rsFrame(s, 0.6); o.close = { end: E.hip[1], wheel: W.hip[1], last: s.phases[s.phases.length - 1].label, low: Math.min(...T(80).map(t => rsFrame(s, t).head[1] - RS.headR)) }; }
    return o; }, IDS);
  Object.entries(g.reach).forEach(([id, ok]) => expect(ok, id + ': every limb reaches').toBe(true));
  Object.entries(g.route).forEach(([id, r]) => expect(r, id + ': routed to its own option').not.toBe('{}'));
  // the row-curl: the elbows stay where the row left them, and the dumbbells come up near the shoulders
  expect(g.curl.el, 'the elbow does not move during the curl').toBeLessThan(1.5); expect(g.curl.hand, 'the hand comes up near the shoulder').toBeLessThan(25); expect(g.curl.row).toBeGreaterThan(g.curl.hand + 8);
  expect(g.curl.lab).toContain('Curl');
  // the Titanic: one bell, on the end of a bench, lowered beside it on each side, and the hands meet to pass it
  expect(g.titanic.equip).toBe('kettlebell'); expect(g.titanic.seat, 'a bench under the seat').toBe(true); expect(g.titanic.feet, 'the feet off the floor').toBeGreaterThan(30);
  expect(g.titanic.pass, 'both hands on the bell at the pass').toBeLessThan(12);
  expect(g.titanic.lowA[1], 'lowered below the bench top').toBeLessThan(35); expect(g.titanic.lowA[2], 'beside the bench, on the first side').toBeGreaterThan(22);
  expect(g.titanic.lowB[1]).toBeLessThan(35); expect(g.titanic.lowB[2], 'and on the other side').toBeLessThan(-22);
  // the barbarian: overhead, then behind the head with the elbows up, and the bell never through the head
  expect(g.barb.over, 'pressed overhead').toBeGreaterThan(30); expect(g.barb.behind[0], 'behind the head').toBeLessThan(-12); expect(g.barb.behind[1], 'up by the head').toBeGreaterThan(15);
  g.barb.els.forEach(v => expect(v, 'the elbows point up').toBeGreaterThan(20)); expect(g.barb.clear, 'the bell clears the head').toBeGreaterThan(-1); expect(g.barb.labs).toEqual(expect.arrayContaining(['Drop behind', 'Pull over', 'Thrust']));
  // the mother-ducker: stands up out of a staggered stance, the bell held
  expect(g.duck.equip).toBe('kettlebell'); expect(g.duck.up, 'stands up').toBeGreaterThan(85); expect(g.duck.low, 'and stays low to step').toBeLessThan(45); expect(g.duck.stagger, 'one foot ahead').toBeGreaterThan(25);
  // the monkey king: on the box, the bell from the floor, the hips low throughout
  expect(g.monkey.box).toBe(true); g.monkey.feet.forEach(y => expect(Math.abs(y - 23), 'the feet on the box').toBeLessThan(1)); g.monkey.floor.forEach(y => expect(y, 'the bell on the floor').toBeLessThan(23));
  expect(g.monkey.pull, 'pulled up').toBeGreaterThan(45); expect(g.monkey.hips, 'the hips stay in the bottom').toBeLessThan(50);
  // death frogs: dumbbells touching the floor in the squat, and a sumo squat after each landing
  expect(g.frogs.equip).toBe('dumbbell'); g.frogs.sq.forEach(y => { expect(y, 'the bells on the floor, not in it').toBeGreaterThan(6); expect(y).toBeLessThan(11); }); expect(g.frogs.stand).toBeGreaterThan(85); expect(g.frogs.labs).toContain('Sumo squat');
  // the head bridge: the hands on the floor beside the head, the elbows up, the head only touching
  expect(g.hb.low, 'the head never sinks into the floor').toBeGreaterThan(-1); expect(g.hb.top, 'the head touches the floor at the top').toBeLessThan(2.5);
  g.hb.hands.forEach(y => expect(Math.abs(y - 3), 'the hands on the floor').toBeLessThan(1)); g.hb.els.forEach(v => expect(v, 'the elbows up over the hands').toBeGreaterThan(20)); expect(g.hb.shd, 'the shoulders lift a head height').toBeGreaterThan(15); expect(Math.abs(g.hb.under), 'the head under the shoulders, on its crown').toBeLessThan(10); g.hb.still.forEach(v => expect(v, 'the hands stay planted').toBeLessThan(1)); expect(g.hb.hips, 'the hips up').toBeGreaterThan(50); expect(g.hb.set).toBeLessThan(15); expect(g.hb.beside).toBeLessThan(12);
  // the wall walk up starts in the bridge; the closing bridge ends lowered out of it
  expect(g.up.ph[0]).toEqual(['Walk up', 1, 0]); expect(g.up.clear, 'the head clears the wall in the bridge').toBeGreaterThan(1); g.up.onWall.forEach(v => expect(Math.abs(v - 2), 'the hands on the wall').toBeLessThan(1.5)); expect(g.up.step, 'one hand over the other').toBeGreaterThan(10);
  expect(g.close.wheel, 'the bridge').toBeGreaterThan(70); expect(g.close.end, 'lowered to the floor').toBeLessThan(15); expect(g.close.last).toBe('Lower out'); expect(g.close.low).toBeGreaterThan(-1);
});
