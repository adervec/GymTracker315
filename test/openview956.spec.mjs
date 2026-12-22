import { test, expect } from '@playwright/test';
// feat 956 - drawings open where the working muscle shows; the older neck drills are drawn close up
test('front-of-body work opens from the front, and a drawing with its own angle keeps it', async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0);
  const r = await page.evaluate(() => { const yaw = id => { const c = rsRoutedSpec(id).cam; return c && c.eye ? c.eye.yaw : 26; }, known = new Set([...VAR_INDEX.values()].map(i => i.variation.id));
    return { curl: yaw('db-curl'), push: yaw('standard-push-up'), shrug: yaw('bb-shrug'), keep: yaw('standing-quad-stretch'), gone: [...Object.keys(RS_YAW_ID), ...RS_YAW_KEEP, ...Object.keys(RS_VIEW0)].filter(i => !known.has(i)), noMove: Object.keys(RS_YAW_MOVE).filter(m => !RS_MOTIONS[m]) }; });
  expect(r.curl).toBeLessThan(0); expect(r.push).toBeLessThan(0); expect(r.shrug).toBeGreaterThan(26); expect(r.keep).toBe(26); expect(r.gone, 'every id in the tables exists').toEqual([]); expect(r.noMove).toEqual([]);
});
test('a neck drill lights the neck close up, and its Side view is the whole body', async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0);
  const bad = await page.evaluate(() => { const out = [], want = { 'neck-flexion-bw': 'neck', 'neck-flex-weighted': 'neck', 'neck-extension-bw': 'neckBack', 'neck-ext-weighted': 'neckBack', 'neck-lateral': 'neck', 'neck-lateral-raise': 'neck', 'neck-harness-ext': 'neckBack', 'standing-neck-harness-ext': 'neckBack', 'band-neck-flexion': 'neck', 'band-neck-extension': 'neckBack', 'banded-neck-rotation': 'neck', 'four-way-neck-machine': 'neck', 'chin-tucks': 'neck', 'levator-stretch': 'neckBack', 'upper-trap-stretch': 'traps', 'front-neck-stretch': 'neck', 'neck-iso-hold': 'neck' };
    for (const id in want) for (const fig of ['m', 'f']) { const s = rsRoutedSpec(id), t = rsKeyTimes(s)[1], svg = v => { const d = document.createElement('div'); d.innerHTML = rsStageSvg(s, t, v, { fig, noPath: true }); return d; };
      if (!svg(s.view0).querySelector(`.rs-muscle.on[data-m="${want[id]}"]`)) out.push(id + ' ' + fig + ' ' + want[id] + ' not lit'); if (rsStageSvg(s, t, 'side', { fig }) === rsStageSvg(s, t, s.view0, { fig })) out.push(id + ' side is the close-up'); ['side', 'three', 'front', 'back', 'reel'].forEach(v => { if (/NaN|undefined/.test(svg(v).innerHTML)) out.push(id + ' ' + v + ' NaN'); }); }
    const s = rsRoutedSpec('upper-trap-stretch'), d = document.createElement('div'); d.innerHTML = rsStageSvg(s, rsKeyTimes(s)[1], 'front', {}); if (d.querySelectorAll('.rs-muscle.on[data-m="traps"]').length !== 1) out.push('the stretch lights one side'); return out; });
  expect(bad).toEqual([]);
});
