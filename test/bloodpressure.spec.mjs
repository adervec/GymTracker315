// feat 972 — blood pressure: two readings at a time, the average of a week, the readings after a workout left out, the very high one, sync and undo. All data is made up.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-20T20:00:00'));
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof bpWeek === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { state.sessions = []; state.bodyComp = []; state.bpLog = []; state.measureNag = {}; window.bpRow = (at, sys, dia, x) => ({ id: newUuid(), at: new Date(at).toISOString(), sys, dia, pulse: 60, updatedAt: new Date(at).toISOString(), ...x }); navTo('body'); });
});

test('two readings go in at once, a wrong one is refused, and each can be deleted and put back', async ({ page }) => {
  await page.click('#bp-add');
  await page.fill('#bp-s1', '80'); await page.fill('#bp-d1', '120'); await page.click('#bp-save');
  expect(await page.evaluate(() => state.bpLog.length), 'the smaller number first is refused').toBe(0);
  await page.fill('#bp-s1', '124'); await page.fill('#bp-d1', '78'); await page.fill('#bp-p1', '61'); await page.fill('#bp-s2', '120'); await page.fill('#bp-d2', '76'); await page.fill('#bp-note', '<b>calm</b>'); await page.click('#bp-save');
  const r = await page.evaluate(() => ({ rows: state.bpLog.map(x => [x.sys, x.dia, x.pulse]), text: document.getElementById('bp-card').innerText, bold: document.querySelectorAll('.bp-list small b').length }));
  expect(r.rows).toEqual([[124, 78, 61], [120, 76, null]]); expect(r.text).toContain('122/77'); expect(r.text).toContain('at least 3 days'); expect(r.bold, 'a note never becomes markup').toBe(0);
  await page.locator('[data-bp-del]').first().click();
  const u = await page.evaluate(() => { const n = state.bpLog.length; restoreFromTrash(trashList()[0].id); return [n, state.bpLog.length]; });
  expect(u).toEqual([1, 2]);
});

test('the average is the week up to the latest reading, by morning and evening, without the ones after training', async ({ page }) => {
  const r = await page.evaluate(() => {
    state.bpLog = [bpRow('2026-11-10T07:00:00', 170, 100), ...[15, 16, 17].flatMap(d => [bpRow(`2026-11-${d}T07:00:00`, 130, 80), bpRow(`2026-11-${d}T21:00:00`, 142, 90)]), bpRow('2026-11-17T18:00:00', 90, 50, { after: true })];
    const w = bpWeek(), lv = (s, d) => { state.bpLog = [1, 2, 3].map(i => bpRow(`2026-11-0${i}T07:00:00`, s, d)); return bpWeek().level; };
    return { avg: [w.avg.sys, w.avg.dia, w.avg.n, w.avg.days], am: w.am.sys, pm: w.pm.sys, level: w.level, lv: [lv(119, 69), lv(120, 60), lv(110, 70), lv(134, 84), lv(135, 60), lv(110, 85)] }; });
  expect(r.avg).toEqual([136, 85, 6, 3]); expect(r.am).toBe(130); expect(r.pm).toBe(142); expect(r.level).toBe('high');
  expect(r.lv).toEqual(['ok', 'up', 'up', 'up', 'high', 'high']);
});

test('a reading within 30 minutes of a workout is marked; a later one is not', async ({ page }) => {
  const r = await page.evaluate(() => { state.sessions = [newSession({ date: '2026-11-20T10:00:00.000Z', endedAt: '2026-11-20T11:00:00.000Z', updatedAt: '2026-11-20T15:00:00.000Z' })]; const at = x => bpAfterTraining(Date.parse('2026-11-20T' + x + ':00.000Z')); return [at('09:59'), at('10:30'), at('11:29'), at('11:31')]; });
  expect(r).toEqual([false, true, true, false]);
});

test('180/120 shows what to do at once, for a day', async ({ page }) => {
  const seen = at => page.evaluate(a => { state.bpLog = [bpRow(a, 184, 101)]; render(); const c = document.querySelector('.bp-crisis'); return c ? c.textContent : ''; }, at);
  expect(await seen('2026-11-20T19:00:00')).toMatch(/chest pain.*emergency number/); expect(await seen('2026-11-18T19:00:00')).toBe('');
});

test('it reminds only once there is a reading, merges between devices, stays out of the AI export, and drops broken rows', async ({ page }) => {
  const r = await page.evaluate(() => { const due = () => measuresDue().some(x => x.m.key === 'bp'), out = { none: due() };
    state.bpLog = [bpRow('2026-10-01T07:00:00', 118, 68)]; out.old = due(); state.measureNag = { bp: 0 }; out.never = due();
    const a = state.bpLog[0], b = bpRow('2026-11-19T07:00:00', 121, 71); applyImport({ sessions: [], bpLog: [b] }, 'merge', true); out.merged = state.bpLog.map(x => x.sys).sort();
    out.ai = /bpLog|"sys"/.test(JSON.stringify(buildAppExportPayload())); out.saved = /bpLog/.test(stateText()); out.csv = csvBp().length;
    state.bpLog.push({ id: 'x', at: 'nonsense', sys: 120, dia: 80 }, { id: 'y', at: a.at, sys: '<b>', dia: 80 }); normalizeState(); out.clean = state.bpLog.length; return out; });
  expect(r).toEqual({ none: false, old: true, never: false, merged: [118, 121], ai: false, saved: true, csv: 3, clean: 2 });
});

test('it fits a phone: nothing wider than the screen, every control at least 44 px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const r = await page.evaluate(() => { state.bpLog = [1, 2, 3, 4, 5, 6, 7].map(d => bpRow(`2026-11-1${d}T07:00:00`, 118 + d, 70 + d)); bpFormOpen = true; render(); const c = document.getElementById('bp-card');
    return { wide: document.documentElement.scrollWidth, small: [...c.querySelectorAll('button, input, summary')].filter(e => e.getBoundingClientRect().height < 43.5).map(e => e.id || e.className), chart: c.querySelectorAll('.bp-chart polyline').length, how: document.querySelectorAll('#measure-how dt').length }; });
  expect(r.wide).toBeLessThanOrEqual(390); expect(r.small).toEqual([]); expect(r.chart).toBe(2); expect(r.how).toBe(6);
});
