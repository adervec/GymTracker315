// feat 983 — a plan, or a whole program, plays itself: move after move, then the muscle map of it all.
import { test, expect } from '@playwright/test';

test.setTimeout(75000);   // the moves play in their own time, and a busy machine draws them slowly
const ready = async page => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof openPlanPreview === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0 && document.getElementById('trk-main'), null, { timeout: 15000 });
};
const now = page => page.evaluate(() => ({ rs: document.querySelector('#motion-modal .rs')?.dataset.rs, name: document.querySelector('.pv-say b')?.textContent, card: document.querySelector('.pv-card b')?.textContent, at: [...document.querySelectorAll('.pv-strip button')].findIndex(b => b.getAttribute('aria-current')), n: document.querySelectorAll('.pv-strip button').length, figs: document.querySelectorAll('#motion-modal .rs').length }));

test('feat 983 — the button on a plan plays its steps in order by itself and ends on the muscle map', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => { const ids = [...VAR_INDEX.keys()].filter(u => repStudioFor(u) && rsTotal(repStudioFor(u)) < 4).slice(0, 2); window._ids = ids.map(u => VAR_INDEX.get(u).variation.id);
    state.plans.push({ id: 'pv', name: 'Two moves', steps: ids.map((u, i) => ({ id: 's' + i, sets: 3, load: 'moderate', options: [{ type: 'variation', uuid: u }] })) }); openPlanView('pv'); });
  await page.locator('#trk-main [data-plan-preview="pv"]').click();
  const ids = await page.evaluate(() => _ids), a = await now(page); expect(a).toMatchObject({ rs: ids[0], at: 0, n: 3, figs: 1 });
  await expect.poll(async () => (await now(page)).rs, { timeout: 9000 }).toBe(ids[1]);
  await expect(page.locator('.pv-fill img')).toHaveCount(2);
  await expect.poll(async () => (await now(page)).card, { timeout: 9000 }).toBe('The whole plan');
  await expect(page.locator('.pv-card img')).toHaveCount(2); await expect(page.locator('[data-pv-play]')).toContainText('Play again');
  await page.locator('[data-pv-play]').click(); expect((await now(page)).at).toBe(0); await expect(page.locator('[data-pv-play]')).toContainText('Pause');
  await page.locator('[data-pv-more]').click(); await expect(page.locator('.pv-dose')).toBeVisible();   // the step itself
  await page.locator('#motion-modal .media-close').click(); await expect(page.locator('#motion-modal')).not.toHaveClass(/open/);
});

test('feat 983 — pause, arrows and keys; a long plan starts with its main lifts and can show all', async ({ page }) => {
  await ready(page); await page.evaluate(() => openPlanPreview(getPlan('seed-deca-1')));
  const r = await page.evaluate(() => { const P = getPlan('seed-deca-1'), m = planMainSteps(P, 8); return { m, heads: [...new Set(m.map(i => P.steps[i].head))], all: P.steps.length, first: P.steps[m[0]].load }; });
  expect(r.m.length).toBe(8); expect(r.heads).toEqual(['Lifts']); expect(r.first).toBe('heavy');
  expect((await now(page)).n).toBe(9);
  await page.locator('[data-pv-play]').click(); const a = await now(page); await page.waitForTimeout(600); expect(await now(page)).toEqual(a);
  await page.locator('[data-pv-go="1"]').click(); expect((await now(page)).at).toBe(1);
  await page.keyboard.press('ArrowRight'); expect((await now(page)).at).toBe(2); await page.keyboard.press('ArrowLeft'); expect((await now(page)).at).toBe(1);
  await page.locator('[data-pv-foot]').click(); const b = await now(page); expect(b.n).toBe(r.all + 1);
  await expect(page.locator('[data-pv-foot]')).toHaveText('Only the main lifts');
});

test('feat 983 — the program: a card for each day, three moves a day, rest days, and under 90 seconds for ten days', async ({ page }) => {
  await ready(page);
  const len = await page.evaluate(() => { let sec = 0; const keep = openPreviewTour; openPreviewTour = T => { sec = T.slides.reduce((a, x) => a + x.sec, 0); window._kinds = T.slides.map(x => x.card || 'move'); return keep(T); };
    openProgramPreview('Ten days', Array.from({ length: 10 }, (_, i) => ({ label: 'Day ' + (i + 1), plan: i === 3 ? null : getPlan('seed-deca-' + (i + 1)) }))); return sec; });
  expect(len).toBeGreaterThan(40); expect(len).toBeLessThan(90);
  const kinds = await page.evaluate(() => _kinds); expect(kinds.slice(0, 5)).toEqual(['Day 1', 'move', 'move', 'move', 'Day 2']); expect(kinds.at(-1)).toBe('The whole program');
  const a = await now(page); expect(a.card).toBe('Day 1'); expect(a.n).toBe(11);
  await page.locator('[data-pv-at]').nth(3).click(); await expect(page.locator('.pv-card span')).toHaveText('Rest'); await expect(page.locator('[data-pv-more]')).toBeDisabled();
  await page.locator('[data-pv-at]').nth(1).click(); await page.locator('[data-pv-more]').click();
  await expect(page.locator('#motion-modal .media-title')).toContainText('Golden Decagon 2');
});

test('feat 983 — the Split Planner has the button, and reduced motion shows stills you tap through', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ready(page);
  await page.evaluate(() => navTo('split-planner')); await page.locator('#sp-preview').click();
  await expect(page.locator('#motion-modal')).toHaveClass(/open/); await expect(page.locator('[data-pv-play]')).toBeHidden();
  const a = await now(page); await page.waitForTimeout(2600); expect(await now(page)).toEqual(a);
  for (let i = 0; i < 9 && !(await now(page)).rs; i++) await page.locator('[data-pv-go="1"]').click();
  const at = () => page.evaluate(() => document.querySelector('#motion-modal .rs')._rsT), t0 = await at(); await page.waitForTimeout(300); expect(t0).toBeGreaterThan(0); expect(await at()).toBe(t0);
});

test('feat 983 — every built-in plan can be previewed', async ({ page }) => {
  await ready(page);
  const bad = await page.evaluate(() => SEED_PLANS.filter(p => { const m = planMainSteps(p, 3); return !m.length || !m.every(i => (p.steps[i].options || []).some(o => [...stepQualifyingVarSet({ options: [o] })].some(repStudioFor))); }).map(p => p.id));
  expect(bad).toEqual([]);
});

test('feat 983 — a preview opens over the sheet that starts a plan, and the full player stays under its own lists', async ({ page }) => {
  await ready(page); await page.evaluate(() => { planUseDialog(getPlan('seed-deca-1')); });
  await page.waitForTimeout(500);   // a sheet ignores taps for its first 0.4 s (GHOST_CLICK_MS)
  await page.locator('.choice-sheet [data-plan-preview]').click(); await page.locator('[data-pv-go="1"]').click(); expect((await now(page)).at).toBe(1);   // a real click: nothing lies over it
  await page.locator('#motion-modal .media-close').click(); await page.locator('.choice-sheet [data-pud="cancel"]').click(); await expect(page.locator('.choice-backdrop')).toHaveCount(0);
  await page.evaluate(() => openRepStudio([...VAR_INDEX.keys()].find(u => repStudioFor(u)))); await page.locator('#motion-modal [data-rs-flt]').click(); await expect(page.locator('.choice-list')).toBeVisible(); await page.waitForTimeout(500);
  await page.locator('.choice-list .choice-btn').nth(1).click(); await expect(page.locator('#motion-modal')).toHaveClass(/open/);
});
