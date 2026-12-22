// feat 241 — a PWA start always lands on the Workout page (feat 952: a refresh comes back to the page in the address). The router (currentPage) is the source
// of truth; the legacy gt_panel restore used to re-surface a stale non-tracker panel (e.g. the Reference) on
// boot, leaving a blank/wrong screen until you tapped the brand. Boot now navigates straight to Workout.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

test('feat 241 — a fresh start lands on Workout even after last browsing the Reference; a refresh comes back to it (feat 952)', async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof navTo === 'function' && typeof switchPanel === 'function', null, { timeout: 15000 });
  // browse to the Reference (this persists the legacy gt_panel='panel-reference' that used to hijack boot)
  await page.evaluate(() => navTo('reference'));
  const before = await page.evaluate(() => ({ page: currentPage, gt_panel: localStorage.getItem('gt_panel'), active: document.querySelector('.panel.active')?.id }));
  expect(before.page).toBe('reference');
  expect(before.gt_panel).toBe('panel-reference');
  expect(before.active).toBe('panel-reference');
  // a refresh keeps the page that is in the address (house standard 36)
  await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => currentPage === 'reference', null, { timeout: 15000 });
  expect(await page.evaluate(() => document.querySelector('.panel.active')?.id)).toBe('panel-reference');
  // opened again from its icon or a bookmark: no page in the address
  await page.goto('about:blank'); await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof currentPage !== 'undefined', null, { timeout: 15000 });
  const after = await page.evaluate(() => ({
    page: currentPage,
    active: document.querySelector('.panel.active')?.id,
    trkContent: /\S/.test(document.getElementById('trk-main')?.textContent || ''),
  }));
  expect(after.page).toBe('workout');          // …yet a fresh start opens to Workout
  expect(after.active).toBe('panel-tracker');  // the tracker panel is surfaced (not the stale Reference)
  expect(after.trkContent).toBe(true);         // …and it actually rendered (no blank screen)
});

test('feat 241 — switchPanel tolerates a missing nav-tab button and still surfaces the panel', async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof switchPanel === 'function', null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active')); // stale "no active panel" state
    let threw = false;
    try { switchPanel('panel-tracker', null); } catch (_) { threw = true; } // the router surfaces panels with no btn
    return { threw, active: document.querySelector('.panel.active')?.id };
  });
  expect(r.threw).toBe(false);
  expect(r.active).toBe('panel-tracker');
});

test('feat 950 — a reload in the middle of a workout draws the page at once and keeps the rest timer going', async ({ page }) => {
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(APP, { waitUntil: 'load' }); await page.waitForFunction(() => typeof navTo === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { const u = [...VAR_INDEX].find(([, i]) => i.variation.id === 'bb-flat-bench')[0], s = newSession({ startedManually: true });
    s.exercises = [{ varUuid: u, subUuid: null, sets: [{ w: '135', r: '8', ts: new Date().toISOString() }] }]; state.sessions.push(s); saveState(); });
  await page.reload({ waitUntil: 'load' });
  const r = await page.evaluate(() => ({ active: !!getActiveSession(), page: currentPage, text: document.getElementById('trk-main').innerText, tick: _restTickId != null }));
  expect(errs, 'the start-up stopped at a script that had not loaded yet').toEqual([]);
  expect(r.active).toBe(true); expect(r.page).toBe('workout'); expect(r.text).toMatch(/Bench/); expect(r.tick, 'the rest timer runs').toBe(true);
});
