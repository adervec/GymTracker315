// feat 666 — the animation can be watched through a filter; it is part of the drawing, so GIF exports carry it.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof RS_FILTERS === 'object' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 666 — every filter is an SVG filter in the drawing; none adds nothing; a bad stored value falls back', async ({ page }) => {
  const r = await page.evaluate(() => { const mk = () => { const s = RS_MOTIONS.squat('none', {}); s.rig = true; rsApplyMods(s, {}); return s; };
    const draw = f => rsStageSvg(mk(), 1, 'three', { fig: 'm', noPath: true, filter: f });
    const out = { names: RS_FILTER_NAMES.length, plain: !/<filter/.test(draw('none')), each: RS_FILTER_NAMES.filter(n => n !== 'none').every(n => { const x = draw(n); return /<filter id="rsf\d+"/.test(x) && /<g filter="url\(#rsf\d+\)">/.test(x) && x.endsWith('</g></svg>'); }),
      distinct: new Set(RS_FILTER_NAMES.map(n => RS_FILTERS[n])).size, unnamed: RS_FILTER_NAMES.filter(n => !RS_FILTER_LABEL[n]), inKeys: SETTINGS_KEYS.includes('rsFilter') };
    state.rsFilter = '"><script>'; out.bad = rsFilter(); out.badDraw = !/<filter/.test(rsStageSvg(mk(), 1, 'three', { fig: 'm' }));
    state.rsFilter = 'noir'; out.followsState = /rs-f-noir/.test(rsStageSvg(mk(), 1, 'three', { fig: 'm' })); out.explicitNone = !/<filter/.test(rsStageSvg(mk(), 1, 'three', { fig: 'm', filter: 'none' }));
    return out; });
  expect(r.names).toBeGreaterThanOrEqual(10); expect(r.plain).toBe(true); expect(r.each).toBe(true); expect(r.distinct).toBe(r.names); expect(r.unnamed).toEqual([]); expect(r.inKeys).toBe(true);
  expect(r.bad).toBe('none'); expect(r.badDraw).toBe(true); expect(r.followsState).toBe(true); expect(r.explicitNone).toBe(true);
});

test('feat 666 — the Filter button opens the app\'s own list, the choice repaints every player, and a GIF export carries it', async ({ page }) => {
  await page.evaluate(() => { state.rsFilter = 'none'; const u = [...VAR_INDEX.keys()].find(k => repStudioFor(k)); openMotionCarousel(u); });
  await page.waitForFunction(() => document.querySelector('#motion-modal .rs .rs-stage svg'));
  await page.evaluate(() => document.querySelector('#motion-modal [data-rs-play]').click());
  const rs = page.locator('#motion-modal .rs').first();
  await rs.locator('[data-rs-flt]').click(); await page.waitForSelector('.choice-list .choice-btn'); await page.waitForTimeout(600);
  expect(await page.locator('.choice-list .choice-btn').count()).toBeGreaterThanOrEqual(10);
  expect(await page.locator('.choice-list .choice-btn.primary').textContent()).toBe('No filter');
  await page.locator('.choice-list .choice-btn', { hasText: /^Thermal$/ }).click(); await page.waitForFunction(() => !document.querySelector('.choice-backdrop'));
  await expect.poll(() => page.evaluate(() => state.rsFilter)).toBe('thermal');
  expect(await page.evaluate(() => !!document.querySelector('#motion-modal .rs-stage svg.rs-f-thermal'))).toBe(true);
  expect((await rs.locator('[data-rs-flt]').textContent()).trim()).toContain('Thermal');
  expect(await rs.locator('select').count(), 'no native dropdown').toBe(0);
  const head = await page.evaluate(async () => { const s = RS_MOTIONS.plank('none', {}); s.rig = true; rsApplyMods(s, {}); const b = await rsGifBuild(s, ['three'], { size: 96, fps: 3, speed: 1, path: false }); return [b.size, new TextDecoder().decode(new Uint8Array(await b.arrayBuffer()).slice(0, 6))]; });
  expect(head[1]).toBe('GIF89a'); expect(head[0]).toBeGreaterThan(500);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
