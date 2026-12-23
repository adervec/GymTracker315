// feat 946 — holds get the table and chart the lifts have (feats 422 / 515), in times: the longest, the last and the 90-day
// best at each weight, the odds of a longer one, and the same thing session by session, which is all a bodyweight hold has.
// "All weights" was hidden for them (its numbers are e1RM) and its rows skipped weight 0, so a plank had nothing at all.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof showWeightTablePopup === 'function' && typeof exHoldRows === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

// log: [[days ago, [[weight, seconds], ...]], ...]
const open = (page, id, log, view = 'table', by = 'w', popup = true) => page.evaluate(({ id, log, view, by, popup }) => {
  let v = null; for (const [u, i] of VAR_INDEX) if (i.variation.id === id && !isSuppressedVar(u)) { v = u; break; }
  state.readonly = false; state.unit = 'lb'; state.exerciseMaxW = {}; state.wtRungs = {}; state.wtHideProj = {}; _wtHidden.clear(); _hdHidden.clear(); _hdSlide.w = _hdSlide.s = 0;
  const at = d => new Date(Date.now() - d * 864e5).toISOString();
  state.sessions = log.map(([d, sets], i) => ({ id: 'h' + i, date: at(d), endedAt: at(d), exercises: [{ varUuid: v, subUuid: null, sets: sets.map(([w, r]) => ({ w, r, ts: at(d) })) }] }));
  document.querySelectorAll('.choice-backdrop').forEach(b => b.remove());
  pending = { varUuid: v, subUuid: null, sets: [{ w: '', r: '' }] };
  openLogModal(); modalState.showPicker = false; modalState.isEditing = false; modalState.open = true; renderModal();
  _wtView = view; _hdBy = by;
  const btn = document.getElementById('trk-wt-expand');
  if (popup && btn) btn.click();
  return { v, btn: btn && btn.textContent };
}, { id, log, view, by, popup });
const table = page => page.evaluate(() => { const s = document.querySelector('.wt-sheet'); return { title: s.querySelector('.choice-title').textContent, by: [...s.querySelectorAll('[data-wt-by]')].map(b => b.textContent),
  head: [...s.querySelectorAll('.wt-table th')].map(x => x.textContent.replace(/ [▾▴]$/, '')), rows: [...s.querySelectorAll('.wt-table tbody tr')].map(r => [...r.children].map(c => c.innerText.replace(/\s+/g, ' ').trim())) }; });

const PINCH = [[100, [[25, 62]]], [45, [[35, 36], [35, 31]]], [31, [[35, 40], [45, 18]]], [12, [[25, 48], [35, 44]]], [5, [[45, 26], [35, 41]]], [2, [[55, 14], [45, 24]]]];

test('a hold at several weights: a row per weight in times, with how long ago, the PR odds and the total', async ({ page }) => {
  const o = await open(page, 'plate-pinch-grip', PINCH), r = await table(page);
  expect(o.btn).toContain('All times');
  expect(r.by).toEqual(['By weight', 'By session']);
  expect(r.head).toEqual(['Weight (lb)', 'Longest', 'Last', '90d best', 'PR odds', 'Total']);
  expect(r.rows.map(x => x[0]), 'heaviest first').toEqual(['55', '45', '35', '25']);
  const by = Object.fromEntries(r.rows.map(x => [x[0], x]));
  expect(by[35].slice(1, 4)).toEqual(['0:44 12d ago', '0:41 5d ago', '0:44 12d ago']);
  expect(by[25][1], 'the record is 100 days old').toMatch(/^1:02 /); expect(by[25][3], 'so the 90-day best is the later, shorter hold').toMatch(/^0:48 /);
  expect(by[35][5]).toBe('3:12 5 sets');           // 36 + 31 + 40 + 44 + 41
  expect(by[45][5]).toBe('1:08 3 sets');
  r.rows.forEach(x => expect(x[4]).toMatch(/^\d+%$/));
  expect(JSON.stringify(r), 'no reps and no 1RM anywhere').not.toMatch(/e1RM|×\d+\b(?!:)|\breps?\b/i);
});

test('a bodyweight hold, weight left blank: its own numbers as tiles, then the sessions, records marked, nothing to load', async ({ page }) => {
  await open(page, 'plank', [[30, [['', 60], ['', 55]]], [20, [['', 75]]], [10, [['', 70], ['', 65]]], [1, [['', 95]]]]);
  const r = await table(page);
  expect(r.by, 'one weight: no table by weight').toEqual([]);
  expect(r.head).toEqual(['Date', 'Longest', 'Total']);
  expect(r.rows.map(x => x.slice(1))).toEqual([['1:35 🏅', '1:35 1 set'], ['1:10', '2:15 2 sets'], ['1:15 🏅', '1:15 1 set'], ['1:00', '1:55 2 sets']]);
  const sum = await page.evaluate(() => [...document.querySelectorAll('.wt-sum > div')].map(d => d.innerText.replace(/\s+/g, ' ').trim()));
  expect(sum.slice(0, 3), 'what a one-weight lift shows: longest, last, 90-day best').toEqual(['Longest 1:35 yesterday', 'Last 1:35 yesterday', '90d best 1:35 yesterday']); expect(sum[3]).toMatch(/^PR odds \d+%$/);
  const s = await page.evaluate(() => { const x = document.querySelector('.wt-sheet'); return { tap: x.querySelectorAll('[data-wt-w]').length, fix: !!x.querySelector('[data-wt-fix]'), rungs: !!x.querySelector('[data-wt-rungs]') }; });
  expect(s, 'no weights: no loading, no weight list, no Fix weights').toEqual({ tap: 0, fix: false, rungs: false });
  // and a timed exercise that has no weight field at all (a rope drill) gets the same
  await open(page, 'br-double-waves', [[9, [['', 20]]], [2, [['', 30], ['', 25]]]]);
  expect((await table(page)).rows.map(x => x.slice(1))).toEqual([['0:30 🏅', '0:55 2 sets'], ['0:20', '0:20 1 set']]);
});

test('by session, a heavier and shorter hold is compared at the weight held most often', async ({ page }) => {
  await open(page, 'plate-pinch-grip', PINCH, 'table', 's');
  const r = await table(page);
  expect(r.head).toEqual(['Date', 'Best hold', 'Total', 'As if at 35 lb']);
  expect(r.rows[0][1], 'the last session: 45 lb for 24 s beats 55 lb for 14 s or not, but never by length alone').toMatch(/^(45×0:24|55×0:14)/);
  const at35 = r.rows.find(x => x[1].startsWith('35×0:44'));
  expect(at35[3], 'a hold at that weight is worth itself').toBe('0:44');
  // sorting works on every column
  const order = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'), vals = () => [...s.querySelectorAll('tbody tr')].map(t => t.children[3].textContent); s.querySelector('[data-wt-col="eq"]').click(); const a = vals(); s.querySelector('[data-wt-col="eq"]').click(); return [a, vals()]; });
  const sec = s => s.replace('~', '').split(':').reduce((a, x) => a * 60 + +x, 0);
  expect(order[0]).toEqual([...order[1]].reverse()); expect(sec(order[0][0])).toBeGreaterThan(sec(order[0][order[0].length - 1]));
  expect(r.rows.filter(x => !x[1].startsWith('35')).every(x => x[3].startsWith('~')), 'worked out, and says so').toBe(true);
  expect(await page.evaluate(() => document.querySelectorAll('.wt-sheet tr[data-wt-w]').length), 'a tap on a session changes nothing').toBe(0);
});

const model = async (page, id, log, more = '') => { await open(page, id, log, 'table', 'w', false); return page.evaluate(more => { const R = exHoldRows(pending.varUuid, null); return { base: R.base, ref: R.ref, recent: R.recent, by: Object.fromEntries(R.rows.map(r => [r.w, { best: r.best.e, pred: r.pred, pw: r.pw }])), eq: R.sessions.map(s => s.eq), proj: [50, 60, 75].map(w => { const b = R.proj(w).best; return b && b.e; }) }; }, more); };

test('the endurance curve: a minute is about half of the most you could hold, and the way back agrees', async ({ page }) => {
  const r = await page.evaluate(() => [6, 10, 30, 60, 120, 300].map(s => [s, holdF(s), holdT(holdF(s))]));
  r.forEach(([s, f, back]) => expect(back).toBeCloseTo(s, 0));
  const f = Object.fromEntries(r.map(x => [x[0], x[1]])); expect(f[6]).toBeCloseTo(1, 1); expect(f[30]).toBeCloseTo(0.73, 1); expect(f[60]).toBeCloseTo(0.53, 1); expect(f[300]).toBeLessThan(0.25);
});

test('the comparison between weights: a plate pinch is all weight, a dead hang is partly you, and a weight with more in it has the best odds', async ({ page }) => {
  const pinch = await model(page, 'plate-pinch-grip', [[9, [[25, 60]]], [6, [[35, 35]]], [3, [[45, 14]]]]), hang = await model(page, 'dead-hang', [[9, [['', 90]]], [6, [[25, 65]]], [3, [[45, 48]]]]);
  expect(pinch.base, 'next to nothing but the plates').toBeLessThan(30); expect(hang.base, 'much of your body is on the bar').toBeGreaterThan(50);
  expect(hang.by[0].pred).toBeGreaterThan(hang.by[25].pred); expect(hang.by[25].pred).toBeGreaterThan(hang.by[45].pred);   // heavier is always shorter
  const lag = await model(page, 'dead-hang', [[12, [['', 90]]], [9, [[25, 40]]], [6, [[45, 52]]], [3, [[45, 48]]]]);
  expect(lag.by[25].pred, '45 lb was held longer than 25: the 25 has more in it').toBeGreaterThan(45); expect(lag.by[25].pw).toBeGreaterThan(70); expect(lag.by[25].pw).toBeGreaterThan(lag.by[45].pw);
  expect(pinch.proj[2], 'a weight far past the limit is not given a time').toBeNull();
});

test('a light warm-up or one cautious heavy try does not change what the app expects at the working weights', async ({ page }) => {
  const plain = await model(page, 'plate-pinch-grip', [[9, [[35, 35]]], [6, [[45, 20]]], [3, [[35, 34], [45, 19]]]]);
  const warm = await model(page, 'plate-pinch-grip', [[9, [[10, 15], [25, 20], [35, 35]]], [6, [[10, 15], [25, 20], [45, 20]]], [3, [[10, 15], [25, 20], [35, 34], [45, 19]]]]);
  expect(Math.abs(warm.by[45].pred - plain.by[45].pred)).toBeLessThan(4); expect(warm.by[45].pw).toBeLessThan(60);
  const shy = await model(page, 'dead-hang', [[12, [['', 90]]], [9, [[25, 65]]], [6, [[45, 48]]], [3, [[90, 5]]]]);
  expect(shy.by[0].pred, 'a five-second first try at +90').toBeLessThan(120); expect(shy.by[0].pw).toBeLessThan(75);
});

test('more weight for the same time is progress: no plateau, a rising trend, no deload', async ({ page }) => {
  const log = [[35, [[25, 62]]], [28, [[35, 60]]], [21, [[45, 60]]], [14, [[55, 60]]], [7, [[65, 60]]], [1, [[75, 60]]]];
  const m = await model(page, 'plate-pinch-grip', log); expect(m.eq[0]).toBeGreaterThan(m.eq[5] * 1.15);
  const r = await page.evaluate(() => { const v = pending.varUuid, s = suggestProgression(v), d = document.createElement('div'); d.innerHTML = renderTrendPeek(v, null); return { a: detectPlateau(v, null), b: detectPlateauVar(v), s, trend: d.innerText, sug: getProgressionSuggestion(v, null).label }; });
  expect(r.a).toBeNull(); expect(r.b).toBeNull(); expect(r.trend).toMatch(/\+\d/); expect(r.s.action).toBe('add-load'); expect(r.s.next.w).toBeGreaterThan(75); expect(r.sug).toMatch(/Progressing/);
  // a heavier, shorter hold after a lighter, longer one is not "down 60%"
  await open(page, 'plate-pinch-grip', [[20, [[25, 50]]], [13, [[25, 55]]], [6, [[25, 60]]], [1, [[45, 26]]]], 'table', 'w', false);
  expect(await page.evaluate(() => getProgressionSuggestion(pending.varUuid, null).label)).not.toMatch(/Down [2-9]\d/);
});

test('odds: low where you keep failing, low for an old record with weaker holds since, none when nothing is recent', async ({ page }) => {
  const same = await model(page, 'plate-pinch-grip', [40, 33, 26, 19, 12, 5].map((d, i) => [d, [[35, 43 + i % 3], [45, 18 + i % 3], [55, 5 + i % 2]]]));
  expect(same.by[55].pw, 'six honest tries at five or six seconds').toBeLessThan(50); expect(same.by[45].pw).toBeLessThan(50);
  const old = await model(page, 'plank', [[200, [['', 120]]], [5, [['', 80]]], [2, [['', 85]]]]); expect(old.by[0].pw).toBeLessThan(10);
  const gone = await model(page, 'dead-hang', [[500, [['', 90], [25, 65]]], [480, [[45, 48]]]]); expect(gone.recent).toBe(false); Object.values(gone.by).forEach(r => expect(r.pw).toBeNull());
});

test('stretches, foam rolling, sauna and breathing never count as stalled, and no hold lowers the readiness score', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => [...VAR_INDEX.values()].find(i => i.variation.id === id && !isSuppressedVar(i.variation.uuid)).variation.uuid, day = d => new Date(Date.now() - d * 864e5).toISOString(), D = [36, 29, 22, 15, 8, 1];
    const log = (id, v) => D.map((d, i) => ({ varUuid: u(id), subUuid: null, sets: [{ w: '', r: i ? v : v * 1.01 }] })), ex = [log('couch-stretch', 60), log('foam-quads', 120), log('sauna', 1200), log('box-breathing', 300), log('plank', 100)];
    state.sessions = D.map((d, i) => ({ id: 's' + i, date: day(d), endedAt: day(d), exercises: [{ varUuid: u('bb-flat-bench'), subUuid: null, sets: [{ w: 100 + i * 5, r: 5 }] }] })); const before = trainingReadiness();
    state.sessions.forEach((s, i) => ex.forEach(e => s.exercises.push(e[i]))); const after = trainingReadiness();
    return { stalled: findPlateaus().map(p => VAR_INDEX.get(p.varUuid).variation.id), counts: [before, after].map(x => x && x.factors.plateauCount), advice: plateauAdvice(u('couch-stretch'), null), plank: (plateauAdvice(u('plank'), null) || {}).text }; });
  expect(r.stalled, 'only the plank is meant to grow').toEqual(['plank']); expect(r.counts).toEqual([0, 0]); expect(r.advice).toBeNull(); expect(r.plank).toMatch(/1:41 for \d sessions/);
});

test('the record medal belongs to the hold that set it, one workout is one row, and an odd weight never stops the page', async ({ page }) => {
  await open(page, 'plate-pinch-grip', [[20, [[35, 60], [45, 20]]], [2, [[35, 50], [45, 22]]]], 'table', 's');
  expect((await table(page)).rows[0][1], 'the 45 was the record, not the 35').toBe('35×0:50 🏅 45×0:22');
  const r = await page.evaluate(() => { const v = pending.varUuid, d = new Date().toISOString(), e = sets => ({ varUuid: v, subUuid: null, sets: sets.map(([w, r]) => ({ w, r })) });
    state.sessions = [{ id: 'a', date: d, endedAt: d, exercises: [e([[45, 33], [45, 28]]), e([[45, 35], [45, 25]])] }]; const one = exHoldRows(v, null).sessions.map(s => [s.n, s.tot]);
    state.sessions = [{ id: 'a', date: d, endedAt: d, exercises: [e([[-60, 30], ['', 20]])] }]; const R = exHoldRows(v, null); return { one, ok: R.rows.every(x => isFinite(x.pred)) && isFinite(R.base), html: renderTrendPeek(v, null) }; });
  expect(r.one).toEqual([[4, 121]]); expect(r.ok).toBe(true);
});

test('a day is a calendar day: last night was yesterday, also at nine in the morning', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 21, 9, 0)); const r = await page.evaluate(() => [new Date(2026, 11, 21, 7), new Date(2026, 11, 20, 21), new Date(2026, 11, 19, 20)].map(d => fmtAgo(d)));
  expect(r[0]).toBe('today'); expect(r[1]).toBe('yesterday'); expect(r[2]).toMatch(/^2/);
});

test('the chart by weight: four lines on a clock, the prediction dashed, the readout says the times and loads the weight', async ({ page }) => {
  await open(page, 'plate-pinch-grip', PINCH, 'chart');
  const r = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'), a = s.querySelector('svg[data-wt-plot="hold"]'), xs = q => [...new Set([...q.querySelectorAll('circle')].map(c => c.getAttribute('cx')))].sort();
    return { plots: [...s.querySelectorAll('svg[data-wt-plot]')].map(x => x.dataset.wtPlot), same: JSON.stringify(xs(a)) === JSON.stringify(xs(s.querySelector('svg[data-wt-plot="hpr"]'))), lines: a.querySelectorAll('path').length, dashed: a.querySelectorAll('path[stroke-dasharray]').length,
      clock: [...a.querySelectorAll('.tick[text-anchor="end"]')].map(x => x.textContent), head: s.querySelector('.wt-ro-w').textContent, load: s.querySelector('.wt-ro-load').textContent, rows: [...s.querySelectorAll('.wt-ro-row')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), aria: a.getAttribute('aria-label'), under: s.querySelector('.wt-readout').getBoundingClientRect().bottom <= s.querySelector('.choice-actions').getBoundingClientRect().top + 1 }; });
  expect(r.plots).toEqual(['hold', 'hpr']); expect(r.same, 'both plots share the weight axis').toBe(true);
  expect(r.lines).toBe(4); expect(r.dashed, 'only the prediction is worked out').toBe(1);
  r.clock.forEach(x => expect(x).toMatch(/^\d+:\d\d$/));
  expect(r.head, 'opens on the weight held most often').toBe('35 lb'); expect(r.load).toBe('Load 35');
  expect(r.rows[0]).toMatch(/^0:44 Longest · 35×0:44, /); expect(r.rows).toHaveLength(5); expect(r.rows[4]).toMatch(/^\d+% Odds of a longer hold/); expect(r.under, 'the reading stays in view above the buttons').toBe(true);
  expect(r.aria).toMatch(/arrow keys/);
  // the arrows walk the weights, the carousel turns, and only the button loads
  const s = await page.evaluate(() => { const q = x => document.querySelector('.wt-sheet ' + x); q('svg[data-wt-plot="hold"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); const head = q('.wt-ro-w').textContent;
    q('[data-wt-car="1"]').click(); const second = [q('#wt-car-title').textContent, document.querySelectorAll('.wt-sheet svg[data-wt-plot]')[1].dataset.wtPlot, q('.wt-ro-w').textContent]; q('[data-wt-car="-1"]').click(); const before = pending.sets[0].w; q('.wt-ro-load').click(); return { head, second, before, after: pending.sets[0].w }; });
  expect(s.head).toBe('45 lb'); expect(s.second).toEqual(['Total time at each weight', 'htot', '45 lb']);
  expect(s.before).toBe(''); expect(s.after).toBe(45);
});

test('the chart by session; switching between weight and session redraws it, and the choice sticks', async ({ page }) => {
  await open(page, 'plate-pinch-grip', PINCH, 'chart');
  const r = await page.evaluate(() => { const s = () => document.querySelector('.wt-sheet'), look = () => ({ plots: [...s().querySelectorAll('svg[data-wt-plot]')].map(x => x.dataset.wtPlot), title: s().querySelector('.wt-chart-title').textContent, head: s().querySelector('.wt-ro-w').textContent, on: s().querySelector('[data-wt-by].on').dataset.wtBy });
    const a = look(); s().querySelector('[data-wt-by="s"]').click(); const b = look(); s().querySelector('[data-wt-view="table"]').click(); const head = s().querySelector('.wt-table th').textContent; s().querySelector('[data-wt-by="w"]').click(); const head2 = s().querySelector('.wt-table th').textContent; s().querySelector('[data-wt-view="chart"]').click();
    return { a, b, head, head2, c: look(), by: _hdBy }; });
  expect(r.a.plots).toEqual(['hold', 'hpr']); expect(r.b).toMatchObject({ plots: ['sess', 'stot'], title: 'Best hold, as if at 35 lb', on: 's' });
  expect(r.b.head, 'opens on the latest session').toMatch(/^\d{4}-\d\d-\d\d · (45×0:24|55×0:14)$/);
  expect(r.head).toMatch(/^Date/); expect(r.head2).toMatch(/^Weight \(lb\)/); expect(r.c.plots).toEqual(['hold', 'hpr']); expect(r.by).toBe('w');
  // bodyweight only: one line, and no Load button
  await open(page, 'plank', [[30, [['', 60]]], [20, [['', 75]]], [1, [['', 95]]]], 'chart');
  const p = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'); return { lines: s.querySelectorAll('svg[data-wt-plot="sess"] path').length, load: !!s.querySelector('.wt-ro-load'), title: s.querySelector('.wt-chart-title').textContent }; });
  expect(p).toEqual({ lines: 1, load: false, title: 'Longest each session' });
  // one session is a point, not a chart
  await open(page, 'plank', [[1, [['', 95]]]], 'chart');
  expect(await page.evaluate(() => document.querySelector('.wt-chart-wrap').textContent)).toMatch(/at least two sessions/);
});

test('weights in between are filled in from the curve, a hand-written weight list works, and a tap loads the weight', async ({ page }) => {
  await open(page, 'plate-pinch-grip', [[9, [[20, 80]]], [7, [[25, 60]]], [5, [[35, 32]]], [3, [[45, 19]]]]);
  const proj = () => page.evaluate(() => [...document.querySelectorAll('.wt-table tr.wt-proj')].map(r => [+r.dataset.wtW, r.children[1].textContent, r.children[4].textContent]));
  const p = (await proj()).sort((a, b) => a[0] - b[0]);
  expect(p.map(x => x[0])).toEqual([30, 40]); p.forEach(x => { expect(x[1]).toMatch(/^~\d:\d\dprojected$/); expect(x[2], 'no odds of beating a record that is not there').toBe('—'); });
  const s = x => +x[1][1] * 60 + +x[1].slice(3, 5); expect(s(p[0])).toBeGreaterThan(30); expect(s(p[0])).toBeLessThan(66); expect(s(p[1])).toBeGreaterThan(17); expect(s(p[1])).toBeLessThan(36);   // each sits between its neighbours
  await page.evaluate(() => { setExWeightRungs(pending.varUuid, [20, 27.5, 35, 50]); document.querySelectorAll('.choice-backdrop').forEach(b => b.remove()); showWeightTablePopup(); });
  expect((await proj()).map(x => x[0]).sort((a, b) => a - b)).toEqual([27.5, 50]);
  await page.evaluate(() => document.querySelector('.wt-table tr[data-wt-w="35"]').click());
  expect(await page.evaluate(() => pending.sets[0].w)).toBe(35);
});

test('a workout against the clock is no hold (its own table: clock948); lifts keep their e1RM table', async ({ page }) => {
  await open(page, 'fran', [[9, [['', 400]]], [2, [['', 360]]]], 'table', 'w', false);
  expect(await page.evaluate(() => [exMode(pending.varUuid).mode, isHoldVar(pending.varUuid), !!document.getElementById('trk-wt-expand')])).toEqual(['time', false, true]);
  await open(page, 'bb-flat-bench', [[9, [[135, 5]]], [2, [[145, 5]]]], 'chart');
  const r = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'); return { by: s.querySelectorAll('[data-wt-by]').length, plots: [...s.querySelectorAll('svg[data-wt-plot]')].map(x => x.dataset.wtPlot), head: [...s.querySelectorAll('.wt-table th')].map(x => x.textContent.replace(/ [▾▴]$/, '')) }; });
  expect(r.by).toBe(0); expect(r.plots[0]).toBe('e1'); expect(r.head.slice(0, 2)).toEqual(['Weight', 'Best e1RM']);
});

test('the rest of a hold\'s page stops running the 1RM formula over seconds: trend, history, plateau and the Trends card', async ({ page }) => {
  await open(page, 'plank', [[40, [['', 60]]], [30, [['', 75]]], [12, [['', 90], ['', 60]]]], 'table', 'w', false);
  const plank = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = renderTrendPeek(pending.varUuid, null); const h = document.createElement('div'); h.innerHTML = exHistoryPreviewHtml(pending.varUuid, null); return { trend: d.innerText.replace(/\s+/g, ' ').trim(), hist: h.querySelector('.excar-hist-vol').textContent }; });
  expect(plank.trend, 'a bodyweight hold had no trend at all').toMatch(/^1:30 · best 1:30 · \+50%/); expect(plank.hist).toBe('2:30 in total');
  await open(page, 'plate-pinch-grip', [[60, [[45, 101]]], [40, [[45, 100]]], [30, [[45, 100]]], [20, [[45, 100]]], [9, [[45, 100]]]], 'table', 'w', false);
  const pinch = await page.evaluate(() => { const v = pending.varUuid, d = document.createElement('div'); d.innerHTML = renderTrendCard({ label: 'x', series: getSeriesForKey(v, null), trend: computeTrend(getSeriesForKey(v, null)) });
    return { e1: getHistoryByKey(v, null).map(sessionBestE1RM), plateau: (plateauAdvice(v, null) || {}).text, card: d.innerText.replace(/\s+/g, ' ') }; });
  expect(pinch.e1, '45 lb for 100 s was "a 195 lb e1RM"').toEqual([0, 0, 0, 0, 0]);
  expect(pinch.plateau).toMatch(/best hold has stayed near 1:41 for 4 sessions/); expect(pinch.plateau).not.toMatch(/e1RM/);
  expect(pinch.card).toMatch(/Longest/); expect(pinch.card).not.toMatch(/e1RM/);
});

test('on a phone the odds are in view without scrolling sideways, and nothing pushes the page wide', async ({ page }) => {
  test.slow();   // it opens four views
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [view, by] of [['table', 'w'], ['table', 's'], ['chart', 'w'], ['chart', 's']]) {
    await open(page, 'plate-pinch-grip', PINCH, view, by);
    const r = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'), w = s.querySelector('.wt-table-wrap').getBoundingClientRect(), th = s.querySelector('th[data-wt-col="pw"]'); return { sheet: s.scrollWidth - s.clientWidth, page: document.documentElement.scrollWidth, odds: th ? Math.round(th.getBoundingClientRect().right - w.right) : 0, tabs: Math.min(...[...s.querySelectorAll('.wt-view-toggle button')].map(b => b.getBoundingClientRect().height)) }; });
    expect(r.sheet, view + ' ' + by).toBeLessThanOrEqual(1); expect(r.page).toBeLessThanOrEqual(390); if (view === 'table') expect(r.odds, 'PR odds column in view').toBeLessThanOrEqual(1); expect(r.tabs).toBeGreaterThanOrEqual(40);
  }
});

test('the morning brief gives a hold in seconds, knows it has been done before, and names the record', async ({ page }) => {
  await open(page, 'plate-pinch-grip', [[20, [[45, 20]]], [10, [[45, 24]]], [1, [[45, 30], [35, 40]]]], 'table', 'w', false);
  const r = await page.evaluate(() => { const b = buildMorningBrief(); return { ex: b.lastWorkout.exercises[0], lift: b.lifts[0], md: buildMorningBriefMd(b) }; });
  expect(r.ex).toMatchObject({ hold: true, sets: 2, pr: true, record: '45×0:30', firstTime: false }); expect(r.lift.bestE1RM).toBeNull(); expect(r.lift.bestHold).toMatch(/^0:3/);
  expect(r.md).toMatch(/2 sets, best hold 45×0:30, \*\*PR\*\* 45×0:30/); expect(r.md).not.toMatch(/Plate Pinch.*e1RM/);
});

test('by keyboard, and with a mouse: focus goes in and stays, Escape closes, a clicked point is the one that loads', async ({ page }) => {
  await open(page, 'plate-pinch-grip', PINCH, 'chart');
  const r = await page.evaluate(() => { const s = document.querySelector('.wt-sheet'), q = x => s.querySelector(x), out = { inside: s.contains(document.activeElement) };
    q('[data-wt-car="1"]').focus(); q('[data-wt-car="1"]').click(); out.kept = document.activeElement === q('[data-wt-car="1"]');
    const svg = q('svg[data-wt-plot="hold"]'), b = svg.getBoundingClientRect(), at = (type, fx) => svg.dispatchEvent(new PointerEvent(type, { clientX: b.left + b.width * fx, clientY: b.top + 40, bubbles: true, pointerType: 'mouse' }));
    at('pointerdown', 0.11); const w = q('.wt-ro-w').textContent; at('pointermove', 0.8); out.pin = [w, q('.wt-ro-w').textContent];
    q('.wt-leg[data-wt-series="best"]').click(); q('.wt-leg[data-wt-series="d90"]').click(); q('.wt-leg[data-wt-series="last"]').click(); out.left = [...s.querySelectorAll('.wt-leg:not(.off)')].map(x => x.dataset.wtSeries); out.lifts = _wtHidden.size;
    s.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); out.closed = !document.querySelector('.choice-backdrop.open'); return out; });
  expect(r.inside).toBe(true); expect(r.kept).toBe(true); expect(r.pin[0]).toBe('25 lb'); expect(r.pin[1], 'the mouse on its way to the button').toBe('25 lb');
  expect(r.left).toEqual(['pred']); expect(r.lifts, 'the lifts keep their own lines').toBe(0); expect(r.closed).toBe(true);
});

test('moving up in plates shows as progress: your own share is worked out from holds done close together', async ({ page }) => {
  // all plates, 1% stronger each time, on the app's own curve: the answer is known
  const log = await page.evaluate(() => { const out = []; let m = 46; for (let i = 0; i < 24; i++) { m *= 1.01; const w = i < 2 ? 25 : i < 5 ? 35 : 45, s = Math.round(holdT(Math.min(1.05, w / m))); out.push([(23 - i) * 6 + 1, [[w, Math.max(3, s)]]]); } return out; });
  const m = await model(page, 'plate-pinch-grip', log); expect(m.base).toBeLessThan(20); expect(m.eq[0], 'the last session against the first').toBeGreaterThan(m.eq[m.eq.length - 1] * 1.2);
});

test('odds follow where your holds are heading: rising planks beat falling ones; a weight now used as a warm-up keeps its chance', async ({ page }) => {
  const up = Array.from({ length: 10 }, (_, i) => [46 - i * 5, [['', 60 + i * 6]]]), down = Array.from({ length: 10 }, (_, i) => [46 - i * 5, [['', 114 - i * 6]]]);
  const a = await model(page, 'plank', up), b = await model(page, 'plank', down); expect(a.by[0].pw).toBeGreaterThan(30); expect(b.by[0].pw).toBeLessThan(5);
  const warm = await model(page, 'dead-hang', [[110, [['', 80]]], [105, [['', 85]]], [100, [['', 90]]], ...[43, 36, 29, 22, 15, 8, 2].map((d, i) => [d, [['', 20], i % 2 ? [45, 60 + i] : [25, 72 + i]]])]);
  expect(warm.by[0].pw, 'bodyweight is only a warm-up now').toBeGreaterThan(40); expect(warm.by[0].pred).toBeGreaterThan(warm.by[25].pred - 1);
  const light = await model(page, 'plate-pinch-grip', [[25, 38], [25, 40], [35, 38], [35, 40], [35, 41], [45, 24], [45, 26]].map(([w, s], i) => [43 - i * 7, [[10, 20], [w, s], [w, s - 4]]])); expect(light.ref, 'nothing is compared at the warm-up weight').toBe(35);
  // a warm-up held a second longer is no record
  await open(page, 'plate-pinch-grip', [40, 33, 26, 19, 12, 5].map((d, i) => [d, [[10, 20 + i], [45, 28 - i]]]), 'table', 's'); expect((await table(page)).rows.some(r => /🏅/.test(r[1]))).toBe(false);
});

test('no time is promised for a heavier weight when only one is known, nor past ten minutes', async ({ page }) => {
  await open(page, 'plate-pinch-grip', [[9, [[25, 57]]], [6, [[25, 60]]], [3, [[25, 59]]]], 'table', 'w', false);
  const r = await page.evaluate(() => { const R = exHoldRows(pending.varUuid, null); return [2.5, 10, 35, 55].map(w => { const b = R.proj(w).best; return b && b.e; }); });
  expect(r[2]).toBeNull(); expect(r[3]).toBeNull(); expect(r[1]).toBeGreaterThan(60);
});

test('one scale everywhere: the set tag, the live grade, the workout grade, the day list, the history page and the averages', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => [...VAR_INDEX.values()].find(i => i.variation.id === id && !isSuppressedVar(i.variation.uuid)).variation.uuid, v = u('plate-pinch-grip'), b = u('bb-flat-bench'), day = d => new Date(Date.now() - d * 864e5).toISOString();
    const S = (d, ex) => ({ id: 's' + d, date: day(d), endedAt: day(d), exercises: ex.map(([varUuid, sets]) => ({ varUuid, subUuid: null, sets: sets.map(([w, r]) => ({ w, r })) })) }), out = {};
    state.unit = 'lb'; state.sessions = [S(20, [[v, [[45, 30]]]]), S(15, [[v, [[45, 32]]]]), S(10, [[v, [[45, 34]]]]), S(5, [[v, [[45, 36]]]])];
    pending = { varUuid: v, subUuid: null, sets: [{ w: 45, r: 20, ts: day(0) }] }; out.worse = exerciseLiveGrade(v, null);
    out.scored = computeWorkoutScore(S(0, [[v, [[45, 20]]]])); out.tagDown = getOverloadScore(v, null, { w: 45, r: 20 }, day(0)).level; out.tagUp = getOverloadScore(v, null, { w: 45, r: 40 }, day(0)).level;
    state.sessions = [S(20, [[v, [[25, 62], [35, 33]]]]), S(10, [[v, [[25, 64], [35, 35]]]]), S(4, [[v, [[25, 65]]]])]; out.heavier = getOverloadScore(v, null, { w: 35, r: 38 }, day(0)).score; out.top = getHistoryByKey(v, null).map(h => h.topSet.w);
    // five lifts up 12%, and a pinch whose seconds rise sixfold at one weight
    const lifts = ['bb-flat-bench', 'bb-back-squat', 'bb-deadlift', 'bb-row', 'bb-ohp'].map(id => { const i = [...VAR_INDEX.values()].find(i => i.variation.id === id); return i && i.variation.uuid; }).filter(Boolean);
    state.sessions = [0, 1, 2, 3, 4].map(k => S(40 - k * 9, [...lifts.map(l => [l, [[100 + k * 3, 5]]]), [v, [[[25, 30]], [[35, 25]], [[45, 20], [25, 60]], [[45, 25]], [[45, 30]]][k]]])); const p = computeOverallProgress(); out.index = p && (p.current || p.series && p.series[p.series.length - 1].val || (p.composite || [])[ (p.composite || []).length - 1 ]?.val); out.keys = p && Object.keys(p);
    out.week = _weekStrengthAgg([S(3, [[b, [[185, 5]]], [u('weighted-plank-hold'), [[45, 130]]]])]).topLift.w; return out; });
  expect(r.worse.label).not.toMatch(/PR/); expect(r.worse.points).toBeLessThanOrEqual(40); expect(r.scored.points).toBeLessThanOrEqual(40); expect(r.tagDown).toMatch(/down/); expect(r.tagUp).toBe('pr');
  expect(r.heavier, 'a heavier, shorter hold is not a step back').toBeGreaterThan(-6); expect(r.top[1], 'the top set is the best hold, not the longest').toBe(35);
  expect(r.index, JSON.stringify(r.keys)).toBeLessThan(150); expect(r.week, 'a hold is never the top lift').toBe(185);
});

test('a damaged date does not empty the chart, a deload week backs holds off, and Escape closes only the popup', async ({ page }) => {
  await open(page, 'plank', [[9, [['', 60]]], [5, [['', 70]]], [2, [['', 80]]]], 'chart');
  const r = await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(b => b.remove()); state.sessions[1].date = 'yesterday'; showWeightTablePopup(); const n = document.querySelectorAll('.wt-sheet svg[data-wt-plot="sess"] circle').length; const keep = mesoCurrentWeek; window.mesoCurrentWeek = () => ({ phase: 'Deload' });
    const v = [...VAR_INDEX.values()].find(i => i.variation.id === 'plate-pinch-grip').variation.uuid; state.sessions = [{ id: 'x', date: new Date(Date.now() - 864e5).toISOString(), endedAt: new Date().toISOString(), exercises: [{ varUuid: v, subUuid: null, sets: [{ w: 45, r: 40 }] }] }]; const s = suggestProgression(v); window.mesoCurrentWeek = keep; return { n, action: s.action, w: s.next.w }; });
  expect(r.n).toBe(2); expect(r.action).toBe('deload'); expect(r.w).toBeLessThan(45);
  await open(page, 'plate-pinch-grip', PINCH); await page.evaluate(() => { const b = document.querySelector('.wt-sheet th[data-wt-col="best"] button'); b.focus(); b.click(); });
  expect(await page.evaluate(() => document.activeElement.closest('th')?.dataset.wtCol)).toBe('best');
  await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  expect(await page.evaluate(() => [!!document.querySelector('.wt-sheet'), modalState.open])).toEqual([false, true]);
});
