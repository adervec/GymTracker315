// feat 936 — the levator and front-neck stretches and the kneeling wrist stretch drawn as themselves
import { test, expect } from '@playwright/test';

test('each has its own pose, every limb reaches at every moment, and the held pose is the stretch', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => { const out = {};
    ['levator-stretch', 'front-neck-stretch', 'kneeling-wrist-stretch'].forEach(id => { const sp = rsRoutedSpec(id), P = s => rsPoseAt(sp, s) || {};
      out[id] = { own: !!(STRETCH_OWN[id] && RS_ROUTE[id] && RS_ROUTE[id][2] === STRETCH_OWN[id][1]), reach: [0, 0.25, 0.5, 0.75, 1].every(s => rsFrame(sp, s).reach), motion: sp.motion,
        hold: rsFrame(sp, 1), handY: rsFrame(sp, 1).arms.map(a => a.grip[1]), hipBack: rsFrame(sp, 1).hip[0] - rsFrame(sp, 0).hip[0] }; });
    const lv = rsRoutedSpec('levator-stretch'), fr = rsRoutedSpec('front-neck-stretch');
    return { out, lvKeys: lv.keys && lv.keys.map(k => [k[1].hy || 0, k[1].look || 0]), frKeys: fr.keys && fr.keys.map(k => k[1].look || 0) }; });
  Object.entries(r.out).forEach(([id, x]) => { expect(x.own, id + ' drawn as itself').toBe(true); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(r.lvKeys[r.lvKeys.length - 1][0], 'the levator stretch turns the head').toBeGreaterThan(30); expect(r.lvKeys[r.lvKeys.length - 1][1], 'and drops it').toBeGreaterThan(20);
  expect(r.frKeys[r.frKeys.length - 1], 'the front-neck stretch looks up').toBeLessThan(-20);
  expect(Math.max(...r.out['levator-stretch'].handY), 'a hand on the head').toBeGreaterThan(150);
  expect(r.out['kneeling-wrist-stretch'].hipBack, 'the hips rock back over the hands').toBeLessThan(-8);
});
