// feat 948 — workouts against the clock (Fran, Murph, a Hyrox kilometre, the prison ladders): the SHORTER time is the better one.
import { test, expect } from '@playwright/test';

const load = async (page, times = [545, 512, 498, 505, 470, 452, 441]) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof isClockVar === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(times => {
    window.idOf = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; };
    window.V = idOf('fran'); const n = times.length, at = d => new Date(Date.now() - d * 864e5).toISOString();
    state.sessions = times.map((s, i) => ({ id: 'f' + i, date: at((n - i) * 9), endedAt: at((n - i) * 9), exercises: [{ varUuid: V, subUuid: null, sets: [{ w: '', r: String(s) }] }] }));
    window.sheet = () => { pending = { varUuid: V, subUuid: null, sets: [{ w: '', r: '' }] }; openLogModal(); modalState.showPicker = false; modalState.open = true; renderModal(); };
  }, times);
};

test('which exercises are raced: the workouts, never a hold, a stretch or a lift', async ({ page }) => {
  await load(page);
  const r = await page.evaluate(() => { const on = [...VAR_INDEX].filter(([u]) => isClockVar(u)); return { ids: on.map(([, i]) => i.variation.id), both: on.filter(([u]) => isHoldVar(u)).length, lift: isClockVar(idOf('bb-flat-bench')), plank: [...VAR_INDEX].filter(([u, i]) => /plank|dead hang|wall sit/i.test(i.variation.title) && isClockVar(u)).length }; });
  for (const id of ['fran', 'helen', 'murph', 'karen', 'filthy-fifty', 'hyrox-ski-erg', 'hyrox-row', 'juarez-valley-20', 'prison-murph']) expect(r.ids).toContain(id);
  expect([r.both, r.lift, r.plank]).toEqual([0, false, 0]);
});

test('a faster time is progress and a record, a slower one is down', async ({ page }) => {
  await load(page);
  const r = await page.evaluate(() => { const now = new Date().toISOString(), tag = s => getOverloadScore(V, null, { w: '', r: s }, now); const plank = idOf('front-plank') || [...VAR_INDEX].find(([u, i]) => /plank/i.test(i.variation.title) && isHoldVar(u))[0];
    state.sessions.push({ id: 'p', date: new Date(Date.now() - 2 * 864e5).toISOString(), endedAt: new Date(Date.now() - 2 * 864e5).toISOString(), exercises: [{ varUuid: plank, subUuid: null, sets: [{ w: '', r: '60' }] }] });
    return { fast: tag(430), same: tag(441), slow: tag(470), plankLonger: getOverloadScore(plank, null, { w: '', r: 70 }, now).level, plankShorter: getOverloadScore(plank, null, { w: '', r: 40 }, now).level }; });
  expect(r.fast.level).toBe('pr'); expect(r.fast.score).toBeGreaterThan(2);
  expect(r.same.level).toBe('match');
  expect(r.slow.level).toBe('down'); expect(r.slow.score).toBeLessThan(-5);
  expect([r.plankLonger, r.plankShorter], 'a hold is still better longer').toEqual(['pr', 'down']);
});

test('the card says how much faster or slower, never "Down" for a faster time', async ({ page }) => {
  test.slow();   // it loads the page five times: 30 s was not enough on a busy machine
  await load(page);
  const say = async times => { await load(page, times); return page.evaluate(() => getProgressionSuggestion(V, null)); };
  expect((await say([452, 441])).text).toMatch(/0:11<\/b> faster.*beat <b>7:21/);
  const slow = await say([441, 460]); expect(slow.label).toBe('0:19 slower'); expect(slow.text).toMatch(/aim for <b>7:21/);
  expect((await say([441, 441])).label).toBe('Same time');
  expect((await say([441])).text).toMatch(/beat 7:21/);
});

test('the target is a second under the fastest, and goes green when it is beaten', async ({ page }) => {
  await load(page, [441, 460]);   // the last one was slower than the best
  await page.evaluate(() => sheet());
  const tile = page.locator('#trk-targets .target-btn');
  await expect(tile).toHaveCount(1); await expect(tile).toContainText('Fastest'); await expect(tile).toContainText('7:20');
  const r = await page.evaluate(() => { const at = s => { pending.sets = [{ w: '', r: String(s), ts: Date.now() }]; return exTargetProgress(V, null, 0, 440, 'reps', 5); }; return [at(441), at(440), at(430)]; });
  expect(r.map(x => x.n)).toEqual([0, 1, 11]); expect(r[2].r).toBe(429);
  await expect(page.locator('#trk-modal')).toContainText('Start the clock');
  const hint = await page.evaluate(() => recordHintText(null, null)); expect(hint).toMatch(/Fastest.*7:21.*7:20/);
});

test('history, trends and the AI brief show the fastest time and seconds taken off', async ({ page }) => {
  await load(page);
  await page.evaluate(() => { historyKey = { varUuid: V, subUuid: null }; historyView = 'detail'; navTo('history'); render(); });
  const main = page.locator('#trk-main, #main, main').first();
  await expect(page.locator('.stat-tile').first()).toContainText('Fastest'); await expect(page.locator('.stat-tile').first()).toContainText('7:21');
  await expect(page.locator('.eh-delta').first()).toHaveText('−11s'); await expect(page.locator('.eh-delta').first()).toHaveClass(/up/);
  await expect(page.locator('.eh-delta.down')).toHaveText('+7s');
  await page.evaluate(() => { historyView = 'list'; historyKey = null; render(); });
  await expect(page.locator('.ex-summary').first()).toContainText('7:21 Fastest'); await expect(page.locator('.ex-summary-recent').first()).toHaveText('7:21');
  const r = await page.evaluate(() => { const s = getSeriesForKey(V, null), tr = computeTrend(s), b = buildMorningBrief(), card = renderTrendCard({ label: 'Fran', sublabel: '', series: s, trend: tr });
    return { pct: tr.weeklyPct, secs: s.map(p => Math.round(p.sec)), card, last: b.lastWorkout.exercises[0], lift: b.lifts.find(l => l.exercise === 'Fran'), digest: reviewSessionDigest(state.sessions[6]).exercises[0] }; });
  expect(r.pct, 'getting faster is a rising trend').toBeGreaterThan(0); expect(r.secs[6]).toBe(441);
  expect(r.card).toMatch(/tc-up/); expect(r.card).toMatch(/Best: 7:21/);
  expect(r.last).toMatchObject({ time: '7:21', timeBefore: '7:32', pr: true, timedWorkout: 'lower is better' });
  expect(r.lift).toMatchObject({ bestTime: '7:21', bestE1RM: null, newAllTimeBest30: true });
  expect(r.digest).toMatchObject({ sets: ['7:21'], timedWorkout: 'lower is better' });
});

test('its own table and chart: fastest, last, first, and what each session took off', async ({ page }) => {
  await load(page);
  await page.evaluate(() => { _wtView = 'table'; sheet(); });
  await page.locator('#trk-wt-expand').click();
  const pop = page.locator('.wt-back');
  await expect(pop.locator('.wt-sum div')).toHaveCount(4); await expect(pop.locator('.wt-sum')).toContainText('Fastest'); await expect(pop.locator('.wt-sum')).toContainText('9:05');
  await expect(pop).not.toContainText('PR odds'); await expect(pop).not.toContainText('Longest');
  await expect(pop.locator('tbody tr')).toHaveCount(7);
  expect(await pop.locator('tbody tr').first().innerText()).toMatch(/7:21 🏅\s+−0:11/);
  expect(await pop.locator('tbody tr').nth(3).innerText(), 'the slower one is no record').toMatch(/8:25\s+\+0:07/);
  await page.waitForFunction(() => Date.now() - +document.querySelector('.wt-back').dataset.openedAt > GHOST_CLICK_MS);   // a sheet ignores taps for a moment after it opens
  await pop.locator('[data-wt-col="long"]').click(); await expect(pop.locator('tbody tr').first()).toContainText('9:05');
  await pop.locator('[data-wt-view="chart"]').click();
  await expect(pop.locator('svg[data-wt-plot]')).toHaveCount(2); await expect(pop).toContainText('lower is faster'); await expect(pop.locator('.wt-car-btn')).toHaveCount(0);
  await expect(pop.locator('.wt-readout')).toContainText('7:21'); await expect(pop.locator('.wt-readout')).toContainText('124');
  const wide = await pop.locator('.wt-sheet').evaluate(e => e.scrollWidth - e.clientWidth); expect(wide).toBeLessThanOrEqual(0);
});

test('the voice says minutes, and asks for faster', async ({ page }) => {
  await load(page);
  const r = await page.evaluate(() => { const out = [], old = coachSay; const say = []; window.coachSay = (id, x) => { say.push(x); return true; }; try { coachSay = window.coachSay; } catch (_) {} coachSayTarget(V, null); try { coachSay = old; } catch (_) {} return { long: coachSetSpoken(V, 0, 441), hour: coachSetSpoken(V, 0, 60 * 45), short: coachSetSpoken(V, 0, 45), best: coachLastBest(V, null).r, say }; });
  expect(r.long).toBe('7 minutes 21 seconds'); expect(r.hour).toBe('45 minutes'); expect(r.short).toBe('45 seconds'); expect(r.best).toBe(441);
  if (r.say.length) expect(r.say[0]).toBe('Last time: 7 minutes 21 seconds. Try to go faster.');
});
