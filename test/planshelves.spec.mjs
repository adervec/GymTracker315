// feat 990 — plans as tiles on shelves. feat 991 — the page of a plan.
import { test, expect } from '@playwright/test';
test.setTimeout(60000);
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderPlanPage === 'function' && VAR_INDEX.size > 0 && getPlan('seed-legs') && document.getElementById('trk-main'), null, { timeout: 15000 });
  await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.readonly = false; const day = 864e5, now = Date.now(); state.favoritePlans = { 'seed-pull': true };
    state.sessions = ['seed-push', 'seed-legs'].map((id, k) => ({ id: 's' + k, date: new Date(now - (k * 3 + 2) * day).toISOString(), endedAt: new Date(now - (k * 3 + 2) * day + 36e5).toISOString(), planId: id, planRev: 1, finalScore: { grade: 'A', points: 84, breakdown: [] }, exercises: getPlan(id).steps.slice(0, 3).map(st => ({ varUuid: [...stepQualifyingVarSet(st)][0], subUuid: null, sets: [1, 2].map(() => ({ w: 100, r: 8 })) })) })); openPlansOverlay(); });
});
const shelf = (page, name) => page.locator('.plan-shelf', { has: page.locator('.plan-shelf-head b', { hasText: name }) });

test('feat 990 — a big library opens with shelves and types; a type lists its plans, and Back returns to the shelves', async ({ page }) => {
  await expect(shelf(page, 'Favorites').locator('.plan-row')).toHaveCount(1); expect(await shelf(page, 'Done lately').locator('.plan-row').evaluateAll(L => L.map(x => x.dataset.planRow))).toEqual(['seed-push', 'seed-legs']);
  expect(await page.evaluate(() => [document.querySelectorAll('.plan-type').length > 5, document.documentElement.scrollWidth <= innerWidth, [...document.querySelectorAll('#trk-main button:not(.reflect-pill)')].filter(b => b.offsetParent && b.getBoundingClientRect().height < 44).length])).toEqual([true, true, 0]);
  await page.locator('.plan-type[data-plan-cat="Legs"]').click(); await expect(page.locator('.plan-shelf')).toHaveCount(0); expect(await page.locator('.plan-row').evaluateAll(L => L.every(x => planCategory(getPlan(x.dataset.planRow)) === 'Legs'))).toBe(true);
  await page.goBack(); await expect(shelf(page, 'Favorites')).toBeVisible(); expect(await page.evaluate(() => currentPage)).toBe('plan-creator');
  await page.locator('#plan-all-btn').click(); await expect(page.locator('.plan-row')).toHaveCount(12);
});

test('feat 990 — the tiles on the screen get their pictures, and only those; the top one moves', async ({ page }) => {
  await page.waitForFunction(() => document.querySelectorAll('.qp-rec .plan-pics img').length > 3, null, { timeout: 20000 });
  const far = await page.evaluate(() => [...document.querySelectorAll('.plan-row .plan-pics')].filter(x => x.getBoundingClientRect().top > innerHeight + 400).every(x => !x.childElementCount)); expect(far).toBe(true);
  const look = () => page.evaluate(() => document.querySelector('.qp-hero canvas').toDataURL().slice(-500)), a = await look(); await expect.poll(look, { timeout: 20000 }).not.toBe(a);
});

test('feat 990 — only what the gym has; a plan that fits without its warm-up still counts as fitting; today in the program comes first', async ({ page }) => {
  const r = await page.evaluate(() => { const gym = { id: 'g1', name: 'Small Gym' }; state.gyms = [gym]; state.activeGymId = 'g1'; const real = stepImpossibleInGym; window.stepImpossibleInGym = st => (st.load === 'heavy'); _plansCatFilter = new Set(['Legs']); _plansGymOnly = false; renderPlansOverlay(); const n = () => document.querySelector('.plan-filter-note').textContent.match(/\d+/)[0] | 0, before = n(); document.querySelector('#plan-gym-only').click(); const after = n(); window.stepImpossibleInGym = real; document.querySelector('#plan-clear-filters').click();
    const p = getPlan('seed-pull'); return { less: after < before, cleared: _plansGymOnly, fit: planTimeScore(p, 45), full: planMinutes(p) }; });
  expect(r).toEqual({ less: true, cleared: false, fit: 1, full: 55 });
  await page.evaluate(() => { window.programToday = () => ({ planId: 'seed-hex-push', plan: getPlan('seed-hex-push') }); renderPlansOverlay(); }); await expect(page.locator('.qp-hero .qp-rec-name')).toContainText('Iron Hexagon'); await expect(page.locator('.qp-rec')).toHaveCount(3);
});

test('feat 991 — the page shows steps, muscles, needs and past runs; copy is yours, the original stays; delete can be undone', async ({ page }) => {
  await page.evaluate(() => planPageOpen('seed-legs')); await expect(page.locator('.pp-step')).toHaveCount(11); await expect(page.locator('.plan-part[open] summary')).toContainText('Main work');
  await expect(page.locator('.plan-page-map img')).toHaveCount(2); await expect(page.locator('.plan-page-needs p')).toContainText('Barbell'); await expect(page.locator('.plan-page-runs button')).toHaveCount(1); await expect(page.locator('.plan-page-runs button')).toContainText('A');
  await page.locator('[data-fav-plan]').click(); expect(await page.evaluate(() => isFavPlan('seed-legs'))).toBe(true);
  await page.locator('#plan-copy').click(); await expect(page.locator('.plan-page-name')).toHaveText('Leg Day (copy)'); const c = await page.evaluate(() => [_plansEditId, getPlan(_plansEditId).steps.length === getPlan('seed-legs').steps.length, getPlan(_plansEditId).steps.some(s => getPlan('seed-legs').steps.some(x => x.id === s.id))]); expect(c.slice(1)).toEqual([true, false]);
  await page.locator('.plan-page [data-plan-del]').click(); await expect(page.locator('.plan-page')).toHaveCount(0); expect(await page.evaluate(id => !!getPlan(id), c[0])).toBe(false);
});

test('feat 992 — the report of a run: a picture per step, sets folded in, and this run beside the one before', async ({ page }) => {
  await page.evaluate(() => { const old = state.sessions[1], ago = Date.now() - 36e5; state.sessions.push({ ...JSON.parse(JSON.stringify(old)), id: 'new', date: new Date(ago).toISOString(), endedAt: new Date(ago + 3e6).toISOString(), finalScore: { grade: 'A', points: 91, breakdown: [] } });
    const s = state.sessions.find(x => x.id === 'new'); s.exercises[0].sets = [{ w: 120, r: 8 }, { w: 120, r: 8 }, { w: 120, r: 8 }]; openPlanExecution('seed-legs', s.date); });
  await expect(page.locator('.pexec-vs-grid')).toContainText('91'); await expect(page.locator('.pexec-vs-grid')).toContainText('before: 84'); await expect(page.locator('.pexec-vs-grid')).toContainText('before: 60');
  expect(await page.evaluate(() => document.querySelector('.pexec-vs p').textContent === 'Stronger on: ' + displayName(state.sessions.find(x => x.id === 'new').exercises[0].varUuid, null))).toBe(true);
  const step = page.locator('.pexec-step.pe-min, .pexec-step.pe-full, .pexec-step.pe-started').first(); await expect(step.locator('.pexec-pic img')).toHaveCount(1); await expect(step.locator('.pexec-was')).toBeHidden(); await step.locator('summary').click(); await expect(step.locator('.pexec-was')).toContainText('Last run: 100');
});
