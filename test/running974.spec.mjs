// feat 974 — the Running page: distance by week, longest run, fitness with lifting counted, months as totals. All runs are made up.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html', RUN = 'c0ad0010-0010-4010-8010-000000000010';
const ready = page => page.waitForFunction(() => typeof renderRunningPage === 'function' && VAR_INDEX.size > 0);
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 5, 17, 18, 0));   // a Wednesday
  await page.addInitScript(() => localStorage.setItem('maker-units', 'metric'));
  await page.goto(APP, { waitUntil: 'load' }); await ready(page);
  await page.evaluate(({ RUN }) => {
    state.sessions = []; state.stravaActivities = [];
    window.mkRun = (d, km, min, hr) => ({ id: 'r' + d + km, stravaId: 'a' + d + km, date: new Date(2026, 5, 17 - d, 7).toISOString(), hr: hr ? { avg: hr, max: hr + 9 } : undefined, exercises: [{ varUuid: RUN, subUuid: null, sets: [], cardio: { elapsedMin: min, sec: min * 60, distance: km, distanceUnit: 'km' } }] });
    window.mkLift = d => ({ id: 'l' + d, date: new Date(2026, 5, 17 - d, 18).toISOString(), endedAt: new Date(2026, 5, 17 - d, 19).toISOString(), exercises: [{ varUuid: [...VAR_INDEX.keys()][0], subUuid: null, sets: [{ w: '60', r: '5' }, { w: '60', r: '5' }] }] });
  }, { RUN });
});

test('no runs: one sentence and the button that starts one', async ({ page }) => {
  await page.evaluate(() => navTo('running'));
  await expect(page.locator('.run-page .empty')).toContainText('No runs yet');
  await page.locator('#run-log').click();
  await expect(page.locator('#trk-modal')).toHaveClass(/open/);
  expect(await page.evaluate(() => pending.varUuid)).toBe(RUN);
});

test('weeks, longest run, jump warning and month totals add up', async ({ page }) => {
  await page.evaluate(() => { state.sessions = [mkRun(0, 15, 90, 150), mkRun(2, 5, 30, 140), mkRun(8, 10, 60, 140), mkRun(15, 8, 48, 140), mkRun(40, 12, 72, 140), mkRun(400, 21.1, 120, 160)]; navTo('running'); });
  const tiles = page.locator('.run-page .ruck-tile');
  await expect(tiles).toHaveCount(4);
  await expect(tiles.nth(0)).toContainText('20 km'); await expect(tiles.nth(0)).toContainText('2 runs');
  await expect(tiles.nth(2)).toContainText('15 km');
  await expect(page.locator('.run-note')).toContainText('50% longer');
  await expect(page.locator('.run-bar')).toHaveCount(12);
  await expect(page.locator('.run-week')).toContainText('20 km');
  await page.locator('.run-bar').nth(10).click();
  await expect(page.locator('.run-week')).toContainText('10 km');
  await expect(page.locator('.run-year')).toHaveCount(2);
  const june = page.locator('.run-year[open] .run-month').nth(1);
  await expect(june).toContainText('38 km'); await expect(june).toContainText('15 km');
  expect(await page.evaluate(() => { const m = runMonths(recentRuns(Date.now(), Infinity)); return [m.reduce((a, x) => a + x.n, 0), Math.round(m.reduce((a, x) => a + x.km, 0) * 10) / 10]; })).toEqual([6, 71.1]);
  expect(await page.evaluate(() => location.hash)).toBe('#/running');
});

test('lifting and other cardio count towards fitness, and a page of miles shows miles', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const M = await import('./running.js'), fit = ss => { state.sessions = ss; const a = runActivities(recentRuns(Date.now(), Infinity)), [h, s] = M.thresholds(a); return M.loadCurve(M.dailyLoads(a, h, s), M.dayKey(new Date()), 180).at(-1)[2]; };
    const runs = [0, 3, 7, 10, 14].map(d => mkRun(d, 8, 48, 145)), only = fit(runs), lift = fit([...runs, mkLift(1), mkLift(4), mkLift(8)]);
    const bad = fit([...runs, { id: 'x', date: 'nonsense', exercises: [] }, { id: 'y', date: new Date().toISOString() }, { id: 'z', date: new Date(Date.now() - 864e5).toISOString(), exercises: [{ varUuid: 'gone', cardio: { elapsedMin: 'abc' } }] }]);
    return { only, lift, bad };
  });
  expect(r.lift).toBeGreaterThan(r.only); expect(r.bad).toBeCloseTo(r.only, 6);
  const mi = await page.evaluate(() => { const real = appFont.fmt.distance; appFont.fmt.distance = (m, x) => (m / 1609.344).toFixed(x) + ' mi'; navTo('running'); return new Promise(q => setTimeout(() => { appFont.fmt.distance = real; q(document.querySelector('.run-page').textContent); }, 600)); });
  expect(mi).toContain('mi'); expect(mi).not.toContain('km');   // every distance goes through the shared units
});

test('if the shared file is missing the page says so, and a running workout goes on', async ({ page }) => {
  await page.route('**/running.js*', r => r.abort());
  await page.evaluate(() => { state.sessions = [mkRun(1, 8, 48, 140)]; startWorkout(); navTo('running'); });
  await expect(page.locator('.run-page')).toContainText('could not open');
  await page.unroute('**/running.js*'); await page.locator('#run-retry').click(); await expect(page.locator('.run-bars')).toBeVisible();   // back online, the button works
  expect(await page.evaluate(() => { navTo('workout'); return [!!getActiveSession(), currentPage, document.getElementById('trk-main').textContent.length > 50]; })).toEqual([true, 'workout', true]);
});

test('the shared file is not fetched until the page opens, and five years of runs open quickly on a phone screen', async ({ page }) => {
  const seen = []; page.on('request', q => { if (/running\.js/.test(q.url())) seen.push(q.url()); });
  await page.reload({ waitUntil: 'load' }); await ready(page); expect(seen).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  const r = await page.evaluate(async ({ RUN }) => {
    state.sessions = Array.from({ length: 1100 }, (_, i) => ({ id: 'b' + i, stravaId: 'b' + i, date: new Date(2026, 5, 17 - Math.floor(i * 1.66), 7).toISOString(), hr: { avg: 135 + i % 30, max: 170 }, exercises: [{ varUuid: RUN, subUuid: null, sets: [], cardio: { elapsedMin: 40 + i % 50, distance: 6 + i % 12, distanceUnit: 'km' } }] }));
    const t = performance.now(); navTo('running'); renderCurrentPage(); while (!document.querySelector('.run-bars') && performance.now() - t < 5000) await new Promise(q => setTimeout(q, 5));
    return { ms: performance.now() - t, wide: document.documentElement.scrollWidth - innerWidth, years: document.querySelectorAll('.run-year').length };
  }, { RUN });
  expect(seen.length).toBe(1); expect(r.ms).toBeLessThan(2500); expect(r.wide).toBeLessThanOrEqual(0); expect(r.years).toBeGreaterThan(4);
});

test('the Body page has a tile that opens Bodybuilding Progress Coach', async ({ page }) => {
  await page.evaluate(() => navTo('body'));
  const a = page.locator('.photo-tile'); await expect(a).toHaveCount(1);
  await expect(a).toHaveAttribute('href', 'https://adervec.github.io/BodybuildingProgressCoach/');
  expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test('feat 975: a run or ride typed in by hand that the watch also sent counts once in every total', async ({ page }) => {
  const r = await page.evaluate(() => { const RIDE = [...VAR_INDEX].find(([, i]) => i.family.id === 'bike')[0];
    const typed = (d, h, min, km, v) => { const s = mkRun(d, km, min); delete s.stravaId; s.id = 't' + d + h; s.date = new Date(2026, 5, 17 - d, h).toISOString(); if (v) s.exercises[0].varUuid = v; return s; };
    const ride = (d, h, min, km) => { const s = typed(d, h, min, km, RIDE); s.stravaId = 'ride' + d; return s; }, read = () => { const w = getWeeklyCardio(0), p = periodAgg(new Date(2026, 5, 15).getTime(), new Date(2026, 5, 22).getTime()); return [w.sessions, w.minutes, w.distance, p.cardio.sessions, p.cardio.minutes, dayDone(state.sessions).text]; };
    state.sessions = [mkRun(0, 10, 60, 150)]; const one = read(); state.sessions.push(typed(0, 8, 58, 10)); const copy = read(); state.sessions.push(typed(0, 16, 58, 10)); const second = read();
    state.sessions = [ride(1, 7, 60, 25), typed(1, 8, 62, 25, RIDE)]; const rides = read(); state.sessions = [ride(1, 7, 60, 25), typed(1, 8, 62, 9)]; const both = read();
    return { one, copy, second, rides, both }; });
  expect(r.one.slice(0, 5)).toEqual([1, 60, 10, 1, 60]); expect(r.copy, 'typed in an hour later: the same run').toEqual(r.one);
  expect(r.second.slice(0, 3), 'an afternoon run is a run of its own').toEqual([2, 118, 20]); expect(r.rides[0], 'rides too').toBe(1); expect(r.both[0], 'a ride and a run are two things').toBe(2);
});
