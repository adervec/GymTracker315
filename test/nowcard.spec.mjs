// feat 987 — plan times with their parts. feat 988 — the Now card. feat 989 — short on time.
import { test, expect } from '@playwright/test';
test.setTimeout(60000);
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof nowCardHtml === 'function' && VAR_INDEX.size > 0 && getPlan('seed-legs') && document.getElementById('trk-main'), null, { timeout: 15000 });
  await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.readonly = false; state.unit = 'lb'; const now = Date.now(), L = getPlan('seed-legs').steps, U = window.U = k => [...stepQualifyingVarSet(L[k])][0];
    state.sessions = [{ id: 'old', date: new Date(now - 5 * 864e5).toISOString(), endedAt: new Date(now - 5 * 864e5 + 36e5).toISOString(), planId: 'seed-legs', planRev: 1, exercises: [0, 1, 2].map(k => ({ varUuid: U(k), subUuid: null, sets: [185, 180].map((w, i) => ({ w, r: 8 - i, ts: new Date(now - 5 * 864e5 + i * 2e5).toISOString() })) })) },
      { id: 'cur', date: new Date(now - 18e5).toISOString(), planId: 'seed-legs', planRev: 1, bookends: { warmup: true, cooldown: true }, exercises: [0, 1].map(k => ({ varUuid: U(k), subUuid: null, sets: Array.from({ length: k ? 2 : L[k].sets }, (_, i) => ({ w: 185, r: 8, ts: new Date(now - (25 - k * 12 - i * 3) * 6e4).toISOString() })) })) }]; navTo('workout'); });
});
const card = page => page.locator('#trk-main .now-card');

test('feat 987 — the time of a plan counts the warm-up and stretches it starts with, and not those you switched off', async ({ page }) => {
  const r = await page.evaluate(() => { const p = getPlan('seed-legs'), base = estimatePlanMinutes(p), on = planMinutes(p), deca = getPlan('seed-deca-1'), short = getPlan('seed-express'); state.planDefaults = { ...state.planDefaults, partsOff: { warmup: true, cooldown: true } }; return [on > base, planMinutes(p) === base, planMinutes(deca) === estimatePlanMinutes(deca), planMinutes(short) === estimatePlanMinutes(short)]; });
  expect(r).toEqual([true, true, true, true]);
});

test('feat 988 — the card names the exercise you are on, its set, last time and the next one, and moves; Log set opens that exercise', async ({ page }) => {
  await expect(card(page)).toHaveAttribute('data-sure', '1'); const name = await page.evaluate(() => displayName(U(1)));
  await expect(card(page).locator('.now-name')).toHaveText(name); await expect(card(page).locator('.now-set')).toHaveText('Set 3 of 3'); await expect(card(page).locator('.now-last')).toContainText('185'); await expect(card(page).locator('.now-next b')).not.toBeEmpty();
  const look = () => page.evaluate(() => document.querySelector('.now-card canvas').toDataURL().slice(-600)); await page.waitForFunction(() => document.querySelector('.now-card canvas').getContext('2d').getImageData(120, 109, 1, 1).data[3], null, { timeout: 15000 }); const a = await look(); await expect.poll(look, { timeout: 15000 }).not.toBe(a);
  expect(await page.evaluate(() => [...document.querySelectorAll('.now-card button')].filter(b => b.getBoundingClientRect().height < 44).length)).toBe(0);
  await card(page).locator('.now-log').click(); expect(await page.evaluate(() => [pending.varUuid === U(1), pending.subUuid || null, modalState.open, modalState.showPicker])).toEqual([true, null, true, false]);   // the grip of the sets before it, not the usual one
});

test('feat 988 — Do later sends the step to the end, Swap lists what the step allows, All steps ticks the done ones and lights yours', async ({ page }) => {
  await expect(card(page)).toHaveAttribute('data-sure', '1'); await card(page).locator('[data-now-do="all"]').click();
  expect(await page.evaluate(() => [document.querySelectorAll('.pv-tile.done').length, document.querySelectorAll('.pv-tile.current').length])).toEqual([1, 1]);
  await page.locator('[data-pv-mode="one"]').click(); await expect(page.locator('.pv-strip')).toBeVisible(); await page.evaluate(() => closeMotionCarousel());
  const at = await card(page).getAttribute('data-now'); await card(page).locator('[data-now-do="later"]').click(); await expect(card(page)).not.toHaveAttribute('data-now', at);
  const now = +(await card(page).getAttribute('data-now')); await card(page).locator('[data-now-do="swap"]').click(); expect(await page.evaluate(() => [modalState.planStepFilter, modalState.showPicker])).toEqual([now, true]);
});

test('feat 989 — short on time: small lifts give way first, the heavy lift stays, you agree first, the plan itself is untouched and the sets can come back', async ({ page }) => {
  const r = await page.evaluate(() => { const s = getActiveSession(), P = getActivePlan(), c = planCutsFor(s, P, 15), legs = P.steps.find(x => x.load === 'heavy'); return { left: c.left, none: planCutsFor(s, P, 999).cuts.length, calf: c.cuts.some(x => x.to === 0), heavy: c.cuts.some(x => x.id === legs.id), below: c.cuts.some(x => { const st = P.steps.find(q => q.id === x.id); return x.to < stepStatus(s, st, P).logged; }) }; });
  expect(r).toEqual({ left: expect.any(Number), none: 0, calf: true, heavy: false, below: false }); expect(r.left).toBeLessThanOrEqual(15);
  const before = await page.evaluate(() => [planTotalSets(getActivePlan()), JSON.stringify(getPlan('seed-legs'))]);
  await card(page).locator('[data-now-do="short"]').click(); await page.waitForTimeout(500); await page.locator('.choice-sheet .choice-btn', { hasText: /^15 min$/ }).click(); await expect(page.locator('.cut-list li').first()).toBeVisible();
  expect(await page.evaluate(() => getActiveSession().planCuts)).toBeUndefined(); await page.waitForTimeout(500); await page.locator('.choice-sheet .choice-btn.primary').click(); await expect(card(page).locator('[data-now-do="uncut"]')).toBeVisible();
  const cut = await page.evaluate(() => [planTotalSets(getActivePlan()), JSON.stringify(getPlan('seed-legs')), planTotalSets(planAsRun(getPlan('seed-legs'), getActiveSession()))]); expect(cut[0]).toBeLessThan(before[0]); expect(cut[1]).toBe(before[1]);
  await card(page).locator('[data-now-do="uncut"]').click(); expect(await page.evaluate(() => planTotalSets(getActivePlan()))).toBe(before[0]);
  expect(await page.evaluate(() => { const s = getActiveSession(); s.planCuts = { plan: 'other', sets: Object.fromEntries(getPlan('seed-legs').steps.map(x => [x.id, 0])) }; return planTotalSets(getActivePlan()); }), 'cuts belong to one plan').toBe(before[0]);
});
