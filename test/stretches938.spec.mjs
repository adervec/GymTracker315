// feat 938 — the open book, the scorpion and eleven more stretches drawn as themselves, and a pose's twist drawn on the trunk
import { test, expect } from '@playwright/test';

const IDS = ['open-book-stretch', 'scorpion-stretch', 'sphinx-pose', 'prayer-lat-stretch', 'rack-lat-stretch', 'standing-forward-fold', 'wide-leg-forward-fold',
  'half-kneeling-hip-flexor-stretch', 'standing-it-band-stretch', 'kneeling-adductor-rock', 'chin-tuck-stretch', 'upper-trap-stretch', 'towel-shoulder-rotation-stretch'];

const ready = async page => { await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function'); };

test('each has its own pose and every limb reaches at every moment', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(ids => ids.map(id => { const sp = rsRoutedSpec(id);
    return { id, own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: [0, 0.25, 0.5, 0.75, 1].every(s => rsFrame(sp, s).reach !== false) }; }), IDS);
  r.forEach(x => { expect(x.own, x.id + ' drawn as itself').toBe(true); expect(x.reach, x.id + ' every limb reaches').toBe(true); });
});

test('the held pose is the stretch', async ({ page }) => {
  await ready(page);
  const g = await page.evaluate(() => {
    const F = (id, s) => { const J = rsFrame(rsRoutedSpec(id), s), X = J.xf || (q => q); return { J, w: p => X([p[0], p[1], p[2] || 0]) }; };
    const o = {};
    { const a = F('open-book-stretch', 0), b = F('open-book-stretch', 1);
      o.book = { tw: b.J.tw || 0, top0: a.w(a.J.arms[1].grip), top1: b.w(b.J.arms[1].grip), knees: b.J.legs.map(l => b.w(l.knee)), sh: b.J.arms.map(x => b.w(x.sh)) }; }
    { const a = F('scorpion-stretch', 0), b = F('scorpion-stretch', 1);
      o.scorp = { hands: b.J.arms.map(x => b.w(x.grip)), sh: b.J.arms.map(x => b.w(x.sh)), hips: b.J.legs.map(l => b.w(l.hip)), foot: b.w(b.J.legs[1].ankle), flat: a.J.legs.map(l => a.w(l.ankle)[1]) }; }
    { const b = F('sphinx-pose', 1); o.sphinx = { el: b.J.arms.map(x => b.w(x.el)), sh: b.J.arms.map(x => b.w(x.sh)), hip: b.J.hip }; }
    { const b = F('prayer-lat-stretch', 1); o.prayer = { el: b.J.arms.map(x => b.w(x.el)), sh: b.J.arms.map(x => b.w(x.sh)), knees: b.J.legs.map(l => b.w(l.knee)) }; }
    { const a = F('rack-lat-stretch', 0), b = F('rack-lat-stretch', 1), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      o.rack = { g0: a.w(a.J.arms[1].grip), g1: b.w(b.J.arms[1].grip), arm: d(b.J.arms[1].sh, b.J.arms[1].grip), hipX: b.J.hip[0], footX: b.J.legs[0].ankle[0] }; }
    { const b = F('standing-forward-fold', 1); o.fold = { torso: b.J.torso, hands: b.J.arms.map(x => x.grip[1]) }; }
    { const m = F('wide-leg-forward-fold', 0.5), b = F('wide-leg-forward-fold', 1), d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      o.wide = { feet: Math.abs(b.J.legs[0].ankle[2] - b.J.legs[1].ankle[2]), halfHands: m.J.arms.map(x => x.grip[1]), halfArm: d(m.J.arms[0].sh, m.J.arms[0].grip), head: b.J.head[1], hip: b.J.hip[1] }; }
    { const b = F('half-kneeling-hip-flexor-stretch', 1); o.hipflex = { backKnee: b.J.legs[1].knee[1], hands: b.J.arms.map(x => x.grip[1] - b.J.hip[1]) }; }
    { const a = F('standing-it-band-stretch', 0), b = F('standing-it-band-stretch', 1), mid = J => (J.arms[0].sh[2] + J.arms[1].sh[2]) / 2;
      o.it = { crossed: a.J.legs[1].ankle[2] - a.J.legs[0].ankle[2], shift: mid(b.J) - (b.J.legs[0].hip[2] + b.J.legs[1].hip[2]) / 2 }; }
    { const ss = [0, 0.25, 0.5, 0.75, 1].map(s => F('kneeling-adductor-rock', s));
      o.adrock = { side: ss.map(f => f.J.legs[1].ankle), knee: ss.map(f => f.J.legs[0].knee[1]), back: ss[4].J.hip[0] - ss[0].J.hip[0] }; }
    { const sp = rsRoutedSpec('chin-tuck-stretch'); o.nod = sp.keys[sp.keys.length - 1][1].look; }
    { const sp = rsRoutedSpec('upper-trap-stretch'), b = rsFrame(sp, 1); o.trap = { hip: b.hip[1], under: b.arms[1].grip[1], hs: sp.keys[sp.keys.length - 1][1].hs }; }
    { const sp = rsRoutedSpec('towel-shoulder-rotation-stretch'), J = rsFrame(sp, 1), pr = typeof sp.props === 'function' ? sp.props(J) : sp.props; o.towel = (pr || []).some(q => q[0] === 'cap' && q[5] === 'canvas'); }
    return o; });
  // the open book: the top hand from in front to the floor behind, the chest turned to the ceiling, the knees still stacked in front
  expect(g.book.tw, 'the upper trunk turns').toBeGreaterThan(1.1);
  expect(g.book.top0[2], 'the top hand starts in front').toBeGreaterThan(40);
  expect(g.book.top1[2], 'and ends behind').toBeLessThan(-50); expect(g.book.top1[1], 'on the floor').toBeLessThan(10);
  g.book.knees.forEach(k => expect(k[2], 'the knees stay in front').toBeGreaterThan(30));
  expect(Math.abs(g.book.sh[0][1] - g.book.sh[1][1]), 'the shoulders level: the chest faces up').toBeLessThan(16);
  // the scorpion: both hands and shoulders down, the top hip up, the heel across on the far side
  g.scorp.hands.forEach(h => { expect(h[1]).toBeLessThan(8); expect(Math.abs(h[2])).toBeGreaterThan(70); });
  g.scorp.sh.forEach(s => expect(s[1], 'the chest stays down').toBeLessThan(20));
  expect(g.scorp.hips[1][1] - g.scorp.hips[0][1], 'the pelvis turns').toBeGreaterThan(10);
  expect(g.scorp.foot[2], 'the heel crosses to the other side').toBeGreaterThan(20);
  g.scorp.flat.forEach(y => expect(y, 'it starts face down, legs long').toBeLessThan(10));
  // the sphinx: the elbows on the floor under the shoulders, the hips down
  g.sphinx.el.forEach((e, i) => { expect(e[1]).toBeLessThan(9); expect(Math.abs(e[0] - g.sphinx.sh[i][0])).toBeLessThan(10); });
  expect(g.sphinx.hip[1]).toBeLessThan(15);
  // the prayer stretch: the elbows on the bench, the chest below them, the knees on the floor
  g.prayer.el.forEach((e, i) => { expect(e[1]).toBeGreaterThan(45); expect(e[1]).toBeLessThan(53); expect(e[0]).toBeGreaterThan(38); expect(g.prayer.sh[i][1]).toBeLessThan(e[1]); });
  g.prayer.knees.forEach(k => expect(k[1]).toBeLessThan(8));
  // the hanging-back lat stretch: the hand stays on the upright, the arm long at the end, the hips well behind the feet
  [g.rack.g0, g.rack.g1].forEach(p => { expect(Math.abs(p[0] - 59)).toBeLessThan(3); expect(Math.abs(p[1] - 104)).toBeLessThan(3); });
  expect(g.rack.arm).toBeGreaterThan(64); expect(g.rack.footX - g.rack.hipX).toBeGreaterThan(40);
  // the folds
  expect(g.fold.torso, 'the trunk hangs down').toBeLessThan(-40); g.fold.hands.forEach(y => expect(y).toBeLessThan(8));
  expect(g.wide.feet).toBeGreaterThan(90); g.wide.halfHands.forEach(y => expect(y).toBeLessThan(6)); expect(g.wide.halfArm).toBeGreaterThan(64);
  expect(g.wide.hip - g.wide.head, 'the head goes toward the floor').toBeGreaterThan(50);
  // the hip flexor stretch: the back knee down (its joint about 8 cm up, the kneecap's surface on the floor), the hands on the hips
  expect(g.hipflex.backKnee).toBeLessThan(9.5); expect(g.hipflex.hands[0]).toBeGreaterThan(4); expect(g.hipflex.hands[0]).toBeLessThan(20); expect(g.hipflex.hands[1], 'the arm on the back-knee side reaches overhead (feat 971)').toBeGreaterThan(90);
  // the crossed-leg side lean: the back foot crossed over, the shoulders shifted away from the hips
  expect(g.it.crossed, 'the back foot crosses behind to the other side').toBeGreaterThan(0); expect(g.it.shift).toBeGreaterThan(8);
  // the adductor rock-back: the side foot out wide on the floor and the kneeling knee down at every moment, the hips going back
  g.adrock.side.forEach(a => { expect(Math.abs(a[2])).toBeGreaterThan(70); expect(a[1]).toBeLessThan(9); });
  g.adrock.knee.forEach(y => expect(y).toBeLessThan(8)); expect(g.adrock.back).toBeLessThan(-10);
  expect(g.nod, 'the chin nods to the chest').toBeGreaterThan(35);
  expect(Math.abs(g.trap.hip - 56)).toBeLessThan(3); expect(g.trap.under, 'a hand under the seat').toBeLessThan(47); expect(g.trap.hs).toBeGreaterThan(25);
  expect(g.towel, 'a towel between the hands').toBe(true);
});

test('a twist turns the drawn chest, not just the shoulder joints', async ({ page }) => {
  await ready(page);
  // the open book held: the same pose drawn with its twist and with the twist taken out. The chest muscles sit on the front of the trunk,
  // so turned 75 degrees toward the ceiling they are drawn higher up the screen (seen from the side). Before feat 938 they did not move.
  const r = await page.evaluate(() => { const sp = rsRoutedSpec('open-book-stretch'), flat = Object.assign({}, sp, { keys: sp.keys.map(([k, q]) => [k, Object.assign({}, q, { twist: 0 })]) });
    const cy = s => { s.fixedS = 1; const d = new DOMParser().parseFromString(rsStageSvg(s, 0, 'side', { noPath: true, fig: 'm', look: {} }), 'image/svg+xml'), el = [...d.querySelectorAll('ellipse[data-m="pecs"]')];
      return el.length ? el.reduce((a, e) => a + +e.getAttribute('cy'), 0) / el.length : NaN; };
    return { twisted: cy(Object.assign({}, sp)), square: cy(flat), tw: rsFrame(sp, 1).tw || 0 }; });
  expect(r.tw).toBeGreaterThan(1);
  expect(r.square - r.twisted, 'the chest is drawn turned up').toBeGreaterThan(6);
});
