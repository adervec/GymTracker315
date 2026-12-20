// feat 934 — the side-lying quad stretch, two stretches on a chair, and the seated shoulder extension stretch, drawn as themselves
import { test, expect } from '@playwright/test';

test('each has its own pose, every limb reaches, and the held pose is the stretch', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = {};
    ['side-lying-quad-stretch', 'seated-figure-4-stretch', 'seated-side-bend', 'seated-shoulder-extension-stretch'].forEach(id => {
      const sp = rsRoutedSpec(id), J0 = rsFrame(sp, 0), J1 = rsFrame(sp, 1);
      out[id] = { own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: !!(J0.reach && J1.reach), handToAnkle: d(J1.arms[1].grip, J1.legs[1].ankle),
        ankleOnKnee: d(J1.legs[0].ankle, J1.legs[1].knee), lean: J1.shd[0] - J0.shd[0], seat: J1.hip[1], hands: J1.arms.map(a => a.grip[1]), handsBehind: J1.arms.map(a => a.grip[0] - J1.hip[0]), hipsForward: J1.hip[0] - J0.hip[0] }; });
    return out; });
  Object.entries(r).forEach(([id, x]) => { expect(x.own, id + ' drawn as itself').toBe(true); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(r['side-lying-quad-stretch'].handToAnkle, 'the top hand holds the ankle').toBeLessThan(3);
  expect(r['seated-figure-4-stretch'].ankleOnKnee, 'the ankle rests on the other knee').toBeLessThan(16); expect(r['seated-figure-4-stretch'].lean, 'and the chest leans forward').toBeGreaterThan(10);
  const sb = r['seated-side-bend']; expect(sb.seat, 'sitting on the chair').toBeLessThan(60); expect(Math.max(...sb.hands), 'one arm overhead').toBeGreaterThan(150); expect(Math.min(...sb.hands), 'the other hand on the seat').toBeLessThan(55);
  const se = r['seated-shoulder-extension-stretch']; expect(Math.max(...se.handsBehind), 'the hands behind the hips').toBeLessThan(-20); expect(se.hipsForward, 'the hips slide forward').toBeGreaterThan(8);
});
