// feat 931 — the calf, ankle, arm and chest stretches have drawings of their own (all seven stood in a doorway)
import { test, expect } from '@playwright/test';

test('each of the seven stretches has its own pose, every limb reaches, and the pose says what the cue says', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => {
    const ids = ['wall-calf-stretch', 'bent-knee-calf-stretch', 'step-calf-stretch', 'knee-to-wall-ankle-stretch', 'wall-biceps-stretch', 'wall-pec-stretch', 'behind-back-chest-stretch'];
    const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], v = [c[0] - b[0], c[1] - b[1], c[2] - b[2]]; return Math.acos((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))) * 180 / Math.PI; };
    const out = {}; ids.forEach(id => { const sp = rsRoutedSpec(id), J0 = rsFrame(sp, 0), J1 = rsFrame(sp, 1);   // the two key poses: set, and the stretch held
      out[id] = { motion: sp.motion, own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: !!(J0.reach && J1.reach), backKnee: ang(J1.legs[1].hip, J1.legs[1].knee, J1.legs[1].ankle), frontKnee: ang(J1.legs[0].hip, J1.legs[0].knee, J1.legs[0].ankle),
        ankleY: J1.legs[0].ankle[1], hands: J1.arms.map(a => [Math.round(a.grip[0]), Math.round(a.grip[1]), Math.round(a.grip[2])]) }; });
    return out; });
  Object.entries(r).forEach(([id, x]) => { expect(x.motion, id).toBe('wall-stretch'); expect(x.own, id + ' drawn as itself').toBe(true); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(r['wall-calf-stretch'].backKnee, 'the back knee straight').toBeGreaterThan(165);
  expect(r['wall-calf-stretch'].frontKnee, 'the front knee bent').toBeLessThan(165);
  expect(r['bent-knee-calf-stretch'].backKnee, 'both knees bend for the lower calf').toBeLessThan(160);
  expect(r['step-calf-stretch'].ankleY, 'the working heel sinks below the top of the step').toBeLessThan(18 + 7);
  expect(r['knee-to-wall-ankle-stretch'].frontKnee, 'the front knee driven forward').toBeLessThan(150);
  expect(Math.max(...r['wall-biceps-stretch'].hands.map(h => Math.abs(h[2]))), 'one hand out on the wall beside the body').toBeGreaterThan(60);
  expect(Math.max(...r['behind-back-chest-stretch'].hands.map(h => h[0])), 'the clasped hands behind the back').toBeLessThan(-15);
});
