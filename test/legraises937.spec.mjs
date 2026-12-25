// feat 937 — the prison leg raises bend the knees where the exercise does (they borrowed the knee raise)
import { test, expect } from '@playwright/test';

test('knee raise bent throughout, bent-leg raise half bent throughout, frog raises end with straight legs', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof rsFrame === 'function');
  const r = await page.evaluate(() => {
    const ang = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]); return Math.acos(u.reduce((s, v, i) => s + v * w[i], 0) / (Math.hypot(...u) * Math.hypot(...w))) * 180 / Math.PI; };
    const out = {}; ['lying-knee-raise', 'lying-bent-leg-raise', 'lying-frog-raise', 'hanging-bent-leg-raise', 'hanging-frog-raise'].forEach(id => { const sp = rsRoutedSpec(id);
      out[id] = sp ? { k: [0, 0.25, 0.5, 0.75, 1].map(s => { const l = rsFrame(sp, s).legs[0]; return Math.round(ang(l.hip, l.knee, l.ankle)); }), least: Math.min(...Array.from({ length: 20 }, (_, i) => { const l = rsFrameAt(sp, rsTotal(sp) * i / 20).legs[0]; return ang(l.hip, l.knee, l.ankle); })), reach: [0, 0.5, 1].every(s => rsFrame(sp, s).reach) } : null; });
    return out; });
  Object.entries(r).forEach(([id, x]) => { expect(x, id).not.toBeNull(); expect(x.reach, id + ' every limb reaches').toBe(true); });
  expect(Math.max(...r['lying-knee-raise'].k), 'the knee raise never straightens').toBeLessThan(120);
  [r['lying-bent-leg-raise'], r['hanging-bent-leg-raise']].forEach(x => { expect(Math.min(...x.k), 'half bent throughout').toBeGreaterThan(115); expect(Math.max(...x.k)).toBeLessThan(150); });
  [r['lying-frog-raise'], r['hanging-frog-raise']].forEach(x => { expect(x.k[4], 'the frog raise ends with straight legs').toBeGreaterThan(155); expect(x.least, 'after the knees come in').toBeLessThan(100); });
});
