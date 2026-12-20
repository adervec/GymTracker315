// feat 932 — six stretches on the back drawn as themselves (they borrowed the lying figure-4, the seated butterfly and the splits)
import { test, expect } from '@playwright/test';

test('each lying stretch has its own pose, every limb reaches, and the held pose is the stretch', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => {
    const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))) * 180 / Math.PI; };
    const out = {}; ['lying-hamstring-stretch', 'knee-to-chest-stretch', 'happy-baby', 'cross-body-glute-stretch', 'reclined-butterfly', 'legs-up-wall-straddle'].forEach(id => {
      const sp = rsRoutedSpec(id), J0 = rsFrame(sp, 0), J1 = rsFrame(sp, 1), l = J1.legs[0];
      out[id] = { motion: sp.motion, own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: !!(J0.reach && J1.reach), knee: ang(l.hip, l.knee, l.ankle), legUp: Math.atan2(l.ankle[1] - l.hip[1], l.ankle[0] - l.hip[0]) * 180 / Math.PI,
        kneeAboveHip: l.knee[1] - l.hip[1], kneeZ: J1.legs.map(g => g.knee[2]), hipZ: J1.legs.map(g => g.hip[2]), ankleY: l.ankle[1], ankleZ: J1.legs.map(g => g.ankle[2]) }; });
    return out; });
  Object.entries(r).forEach(([id, x]) => { expect(x.motion, id).toBe('floor-pose'); expect(x.own, id + ' drawn as itself').toBe(true); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(r['lying-hamstring-stretch'].legUp, 'the leg raised toward the ceiling').toBeGreaterThan(70); expect(r['lying-hamstring-stretch'].knee, 'with the knee nearly straight').toBeGreaterThan(150);
  expect(r['knee-to-chest-stretch'].kneeAboveHip, 'the knees drawn up over the hips').toBeGreaterThan(25);
  expect(r['happy-baby'].ankleY, 'the feet up, soles to the ceiling').toBeGreaterThan(50);
  const cg = r['cross-body-glute-stretch']; expect(Math.sign(cg.kneeZ[0]), 'the knee crosses the body').not.toBe(Math.sign(cg.hipZ[0]));
  expect(Math.min(...r['reclined-butterfly'].kneeZ.map(Math.abs)), 'the knees fallen open').toBeGreaterThan(28);
  expect(r['legs-up-wall-straddle'].knee, 'the legs straight up the wall').toBeGreaterThan(160); expect(Math.min(...r['legs-up-wall-straddle'].ankleZ.map(Math.abs)), 'and opened into a V').toBeGreaterThan(40);
});
