// feat 994/995 — a preview can be kept as a video or a GIF, and plans can be read side by side.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.setTimeout(75000);
const ready = async page => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof openPlanPreview === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0 && document.getElementById('trk-main'), null, { timeout: 15000 });
};
const two = page => page.evaluate(() => { const ids = [...VAR_INDEX.keys()].filter(u => repStudioFor(u) && rsTotal(repStudioFor(u)) < 4).slice(0, 2);
  state.plans.push({ id: 'pv', name: 'Two / moves', steps: ids.map((u, i) => ({ id: 's' + i, sets: 3, load: 'moderate', options: [{ type: 'variation', uuid: u }] })) }); });
const got = async page => { const [d] = await Promise.all([page.waitForEvent('download'), page.locator('[data-pv-get]').click()]); return { name: d.suggestedFilename(), bytes: readFileSync(await d.path()) }; };

test('feat 994 — a GIF of the preview lasts as long as the preview, in both views', async ({ page }) => {
  await ready(page); await two(page);
  const len = await page.evaluate(() => { openPlanPreview(getPlan('pv')); return 0; }); expect(len).toBe(0);
  await page.locator('[data-pv-save]').click(); await expect(page.locator('.pv-save')).toContainText('not uploaded');
  for (const b of await page.locator('.pv-save button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.locator('[data-pv-make="gif"]').click(); await expect(page.locator('.pv-out img')).toBeVisible({ timeout: 50000 });
  const f = await got(page); expect(f.name).toMatch(/^two-moves-\d{4}-\d\d-\d\d\.gif$/); expect(f.bytes.subarray(0, 6).toString('latin1')).toBe('GIF89a');
  // every frame says how long it stays: together that is the length on the button
  let cs = 0, n = 0; for (let i = 0; i < f.bytes.length - 8; i++) if (f.bytes[i] === 0x21 && f.bytes[i + 1] === 0xF9 && f.bytes[i + 2] === 4 && f.bytes[i + 7] === 0 && f.bytes[i + 8] === 0x2C) { cs += f.bytes.readUInt16LE(i + 4); n++; }
  await page.locator('[data-pv-back]').click(); await page.locator('[data-pv-save]').click();
  const say = +(await page.locator('[data-pv-make="gif"]').textContent()).match(/\d+/)[0]; expect(Math.abs(cs / 100 - say)).toBeLessThan(0.6); expect(n).toBeGreaterThan(40);
  await page.locator('[data-pv-back]').click(); await page.locator('[data-pv-mode="all"]').click(); await page.locator('[data-pv-save]').click();
  await expect(page.locator('[data-pv-make="gif"]')).toContainText('4 seconds');
  await page.locator('[data-pv-make="gif"]').click(); await expect(page.locator('.pv-out img')).toBeVisible({ timeout: 50000 });
});

test('feat 994 — a video is recorded where the browser can, and plays', async ({ page }) => {
  await ready(page); await two(page); await page.evaluate(() => { state.pvGrid = true; openPlanPreview(getPlan('pv')); });
  test.skip(!await page.evaluate(() => timelapseVideoSupported()), 'this browser cannot record');
  await page.locator('[data-pv-save]').click(); await page.locator('[data-pv-make="video"]').click();
  await expect(page.locator('.pv-out video')).toBeVisible({ timeout: 60000 });
  const f = await got(page); expect(f.name).toMatch(/\.(mp4|webm)$/); expect(f.bytes.length).toBeGreaterThan(5000);
  await expect.poll(() => page.evaluate(() => { const v = document.querySelector('.pv-out video'); return [v.videoWidth, v.error]; })).toEqual([480, null]);
});

test('feat 994 — Cancel stops the work, lets sync go on, and brings the preview back', async ({ page }) => {
  await ready(page); await page.evaluate(() => { window._held = []; const h = appFont.cloud && appFont.cloud.hold; if (h) appFont.cloud.hold = n => { const f = h(n); _held.push('on'); return () => { _held.push('off'); return f(); }; }; openPlanPreview(getPlan('seed-legs')); });
  await page.locator('[data-pv-save]').click(); await page.locator('[data-pv-make="gif"]').click();
  await expect.poll(() => page.locator('.pv-save [role=progressbar]').getAttribute('aria-valuenow').then(Number), { timeout: 20000 }).toBeGreaterThan(0);
  await page.locator('[data-pv-back]').click(); await expect(page.locator('.pv-stage')).toBeVisible();
  await expect.poll(() => page.evaluate(() => _held.length === 0 || _held.join() === 'on,off')).toBe(true);
  await page.waitForTimeout(700); await expect(page.locator('.pv-stage')).toBeVisible(); await expect(page.locator('.toast.show')).toHaveCount(0);
});

test('feat 995 — two plans, then three, side by side: the numbers are the plans\' own and nothing scrolls sideways', async ({ page }) => {
  await ready(page); await page.evaluate(() => { openPlansOverlay(); planPageOpen('seed-legs'); });
  await page.locator('#plan-compare').click(); await page.waitForTimeout(500);
  await page.locator('.choice-backdrop .choice-btn').first().click(); await expect(page.locator('.cmp-head')).toHaveCount(2);
  const r = await page.evaluate(() => { const ids = _plansCompare, c = [...document.querySelectorAll('.cmp-v')].slice(0, 4).map(e => e.textContent); return { c, want: [...ids.map(i => planMinutes(getPlan(i)) + ' min'), ...ids.map(i => String(planTotalSets(planShown(getPlan(i)))))], first: ids[0] }; });
  expect(r.first).toBe('seed-legs'); expect(r.c).toEqual(r.want);
  await page.locator('.cmp-add').click(); await page.waitForTimeout(500); await page.locator('.choice-backdrop .choice-btn').first().click(); await expect(page.locator('.cmp-head')).toHaveCount(3);
  expect(await page.evaluate(() => [new Set(_plansCompare).size, document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('.plan-page button')].every(b => b.getBoundingClientRect().height >= 43.5)])).toEqual([3, true, true]);
  await expect(page.locator('[data-cmp-need]').first()).not.toBeEmpty();
  await page.locator('[data-cmp-drop="1"]').click(); await expect(page.locator('.cmp-head')).toHaveCount(2);
  await page.locator('#plan-back-btn').click(); await expect(page.locator('#plan-compare')).toBeVisible(); await expect(page.locator('.plan-page-name')).toHaveText('Leg Day');
});

test('feat 995 — an exercise in every plan is listed once, and the rest under the plan that has it', async ({ page }) => {
  await ready(page); await page.evaluate(() => { const [a, b, c] = [...VAR_INDEX.values()].reduce((m, x) => m.has(x.family.id) ? m : m.set(x.family.id, x), new Map()).values(), st = x => ({ id: x.variation.uuid, sets: 3, options: [{ type: 'variation', uuid: x.variation.uuid }] });
    state.plans.push({ id: 'c1', name: 'One', steps: [st(a), st(b)] }, { id: 'c2', name: 'Two', steps: [st(a), st(c)] }); window._n = [a, b, c].map(x => optionLabel({ type: 'variation', uuid: x.variation.uuid })); openPlansOverlay(); planPageOpen('c1'); _plansCompare = ['c1', 'c2']; renderPlansOverlay(); });
  const n = await page.evaluate(() => _n); await expect(page.locator('.cmp-all')).toContainText(n[0]);
  expect(await page.locator('.cmp-v.list').allTextContents()).toEqual([n[1], n[2]]);
});
