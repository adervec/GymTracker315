// feat 933 — the standing quad and cross-body shoulder stretches, and three kneeling sit-backs, drawn as themselves
import { test, expect } from '@playwright/test';

test('each has its own pose, every limb reaches, and the held pose is the stretch', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = {};
    ['standing-quad-stretch', 'cross-body-shoulder-stretch', 'kneeling-shin-stretch', 'toe-squat-stretch', 'hero-pose'].forEach(id => {
      const sp = rsRoutedSpec(id), J0 = rsFrame(sp, 0), J1 = rsFrame(sp, 1);
      out[id] = { own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: !!(J0.reach && J1.reach), handToAnkle: d(J1.arms[1].grip, J1.legs[1].ankle),
        heelToSeat: J1.legs[1].ankle[1] - J1.legs[1].knee[1], crossZ: J1.arms[0].grip[2], seat: J1.hip[1], knee: J1.legs[0].knee[1], feetZ: J1.legs.map(l => Math.abs(l.ankle[2])), hipZ: Math.abs(J1.legs[0].hip[2]) }; });
    return out; });
  Object.entries(r).forEach(([id, x]) => { expect(x.own, id + ' drawn as itself').toBe(true); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(r['standing-quad-stretch'].handToAnkle, 'the hand holds the ankle').toBeLessThan(6); expect(r['standing-quad-stretch'].heelToSeat, 'the heel drawn up behind').toBeGreaterThan(25);
  expect(r['cross-body-shoulder-stretch'].crossZ, 'the arm reaches across the body').toBeLessThan(-15);
  ['kneeling-shin-stretch', 'toe-squat-stretch', 'hero-pose'].forEach(id => { expect(r[id].seat, id + ' sits back low').toBeLessThan(38); expect(r[id].knee, id + ' knees on the floor').toBeLessThan(9); expect(r[id].knee, id + ' not through it').toBeGreaterThan(3); });
  expect(Math.min(...r['hero-pose'].feetZ), 'the feet outside the hips').toBeGreaterThan(r['hero-pose'].hipZ + 8);
});
