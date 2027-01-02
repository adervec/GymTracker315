// feat 982 — every plan step shows a still of its move, and a tap plays it.
import { test, expect } from '@playwright/test';

test.setTimeout(75000);   // the moves play in their own time, and a busy machine draws them slowly
const ready = async page => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof openStepPreview === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0 && document.getElementById('trk-main'), null, { timeout: 15000 });
  await page.evaluate(() => {
    window.by = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; throw new Error(id); };
    window.plan = (steps, live) => { state.plans = (state.plans || []).filter(p => p.id !== 'pv'); state.plans.push({ id: 'pv', name: 'Preview me', steps: steps.map((s, i) => ({ id: 's' + i, sets: 3, load: 'moderate', ...s })) });
      state.sessions = live ? [{ ...newSession(), planId: 'pv', exercises: [] }] : []; if (live) navTo('plan-detail'); else { navTo('plan-creator'); _plansEditId = 'pv'; _plansViewMode = true; renderPlansOverlay(); } };
    window.bench = { options: [{ type: 'movement', familyId: 'flat-bench-press' }], load: 'heavy', desc: 'Lower the bar slowly.' };
  });
};
const shown = page => page.evaluate(() => ({ name: document.querySelector('.pv-name b')?.textContent, info: document.querySelector('.pv-name span')?.textContent, title: document.querySelector('#motion-modal .media-title')?.textContent, rs: document.querySelector('#motion-modal .rs')?.dataset.rs }));

test('feat 982 — the picture opens the player, with the coach\'s choice, the dose and the words of the step', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => plan([bench, { options: [{ type: 'variation', uuid: by('bb-ohp') }] }], true));
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('.plan-step .step-pic img[src^="data:image/svg"]').length)).toBe(2);
  await page.locator('.plan-step .step-pic').first().click();
  await expect(page.locator('#motion-modal')).toHaveClass(/open/);
  const a = await shown(page), coach = await page.evaluate(() => { openStepPicker(0); const u = document.querySelector('.picker-coach .picker-var').dataset.varuuid; closeLogModal(); return displayName(u); });
  expect(a.name).toBe(coach); expect(a.info).toContain('Coach'); expect(a.title).toContain('Step 1 of 2');
  await expect(page.locator('.pv-dose')).toHaveText('3 sets · Heavy load');
  await expect(page.locator('#motion-modal .plan-step-desc')).toHaveText('Lower the bar slowly.');
  await expect.poll(() => page.evaluate(() => document.querySelector('#motion-modal .rs')._rsT)).toBeGreaterThan(0.2);   // it plays
  await page.locator('[data-pv="nx"]').click(); const b = await shown(page); expect(b.name).not.toBe(a.name); expect(b.info).toMatch(/^2 /);
  await page.locator('[data-pv="px"]').click(); expect((await shown(page)).name).toBe(a.name);
  await page.locator('[data-pv="ns"]').click(); const c = await shown(page); expect(c.rs).toBe('bb-ohp'); expect(c.title).toContain('Step 2 of 2');
  await expect(page.locator('[data-pv="nx"]')).toHaveCount(0); await expect(page.locator('[data-pv="ns"]')).toBeDisabled();
});

test('feat 982 — the exercise logged in this workout comes first, and "Use this one" opens the one on show', async ({ page }) => {
  await ready(page);
  await page.evaluate(() => { plan([bench], true); const s = state.sessions[0]; s.exercises.push({ varUuid: by('db-flat-bench'), sets: [{ w: 30, r: 8, ts: new Date().toISOString() }] }); openStepPreview(getActivePlan(), 0, s); });
  const a = await shown(page); expect(a.rs).toBe('db-flat-bench'); expect(a.info).toContain('Done in this workout');
  await page.locator('[data-pv="nx"]').click(); const b = await shown(page);
  await page.locator('[data-pv="use"]').click();
  await expect(page.locator('#motion-modal')).not.toHaveClass(/open/);
  expect(await page.evaluate(() => VAR_INDEX.get(pending.varUuid).variation.id)).toBe(b.rs);
});

test('feat 982 — a plan you only look at has the pictures too, without "Use this one"; reduced motion shows a still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ready(page);
  await page.evaluate(() => plan([bench]));
  await page.locator('.step-pic').click();
  await expect(page.locator('.pv-name b')).toBeVisible(); await expect(page.locator('[data-pv="use"]')).toHaveCount(0);
  const at = () => page.evaluate(() => { const e = document.querySelector('#motion-modal .rs'); return [e.dataset.playing, e._rsT]; }), x = await at();
  await page.waitForTimeout(400); expect(x[0]).toBe('0'); expect(await at()).toEqual(x);
});

test('feat 982 — fifty steps: only the pictures in view are drawn, and the plan opens as fast as without them', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async () => {
    const ids = [...VAR_INDEX.keys()].filter(u => repStudioFor(u)).slice(0, 50);
    plan(ids.map(u => ({ options: [{ type: 'variation', uuid: u }] })), true); await new Promise(f => setTimeout(f, 1500));
    const all = document.querySelectorAll('.plan-step .step-pic').length, drawn = document.querySelectorAll('.plan-step .step-pic img[src^="data:image/svg"]').length, main = document.getElementById('trk-main'), s = getActiveSession();
    const time = f => { const t = performance.now(); for (let i = 0; i < 5; i++) f(); return (performance.now() - t) / 5; };
    return { all, drawn, figures: document.querySelectorAll('#trk-main .rs-svg').length, bind: time(() => stepPicBind(main, getActivePlan(), s)) };
  });
  expect(r.all).toBe(50); expect(r.drawn).toBeGreaterThan(1); expect(r.drawn).toBeLessThan(25); expect(r.figures).toBe(0); expect(r.bind).toBeLessThan(40);
});
