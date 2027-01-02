// feat 951 — house standard 38: five made-up years of training, and every page still opens quickly.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html', ready = page => page.waitForFunction(() => typeof withHistMemo === 'function' && VAR_INDEX.size > 0 && typeof renderGlossary === 'function');
const open = async page => { await page.goto(APP, { waitUntil: 'load' }); await ready(page); };

// five years: about 1,100 workouts and 23,000 sets, a body measurement every third day, a recovery entry every day
const bigHistory = years => { let s = 11; const R = () => (s = s * 16807 % 2147483647) / 2147483647, day = d => new Date(Date.now() - d * 864e5).toISOString(), N = Math.round(365 * years);
  const by = {}; for (const [u, i] of VAR_INDEX) by[i.variation.id] = u; const V = ['bb-flat-bench', 'bb-back-squat', 'standard-pulldown', 'plank', 'pull-up', 'fran', 'dead-hang', 'walking-lunge', 'push-up', 'hammer-curl'].map(i => by[i]).filter(Boolean).concat([...VAR_INDEX.keys()].filter((u, i) => i % 40 === 0).slice(0, 40));
  state.sessions = []; for (let d = N; d > 0; d -= 1 + Math.floor(R() * 2.2)) { const ex = []; for (let k = 0; k < 6; k++) { const v = V[Math.floor(R() * R() * V.length)], M = exMode(v); if (ex.some(e => e.varUuid === v)) continue; ex.push({ varUuid: v, subUuid: null, sets: [0, 1, 2, 3].map(() => ({ w: M.load === 'none' ? '' : String(Math.round(40 + R() * 40)), r: String(M.mode === 'time' ? Math.round(30 + R() * 60) : 4 + Math.floor(R() * 9)), ts: day(d) })) }); } state.sessions.push({ id: 'y' + d, date: day(d), endedAt: day(d - 0.04), exercises: ex }); }
  state.bodyComp = []; for (let d = N; d > 0; d -= 3) state.bodyComp.push({ date: day(d), weightKg: 82 + R(), bodyFatPct: 18 + R(), waistCm: 86 + R() }); state.recoveryLog = []; for (let d = N; d > 0; d--) state.recoveryLog.push({ date: day(d), sleepHours: 6 + R() * 2, hrv: 50 + R() * 20, restingHr: 52, updatedAt: day(d) });
  state.studyNudge = false; saveState(); return [state.sessions.length, state.sessions.reduce((n, x) => n + x.exercises.reduce((m, e) => m + e.sets.length, 0), 0)]; };

test('five years of training: every page still opens quickly, and each history is worked out once per screen', async ({ page }) => {
  test.setTimeout(120000); await open(page); const [workouts, sets] = await page.evaluate(bigHistory, 5); expect(workouts).toBeGreaterThan(900); expect(sets).toBeGreaterThan(18000);
  await page.reload({ waitUntil: 'load' }); await ready(page); expect(await page.evaluate(() => state.sessions.length)).toBe(workouts);
  const r = await page.evaluate(async () => { const out = {}, real = _historyByKey; let n = 0, keys = new Set(), worst = 0; _historyByKey = (a, b) => { n++; keys.add(a + '|' + b); return real(a, b); };
    for (const id of ['log', 'history', 'trends', 'workout', 'progression', 'summary', 'volume', 'body', 'plan-creator', 'split-planner']) { n = 0; keys = new Set(); const t = performance.now(); navTo(id); await new Promise(q => requestAnimationFrame(() => setTimeout(q, 0))); out[id] = Math.round(performance.now() - t); worst = Math.max(worst, n - keys.size); await new Promise(q => setTimeout(q, 20)); }
    _historyByKey = real; return { out, worst, left: _histMemo }; });
  expect(r.worst, 'no history worked out twice for one screen').toBe(0); expect(r.left, 'nothing is remembered once the screen is drawn').toBeNull();
  for (const [id, ms] of Object.entries(r.out)) expect(ms, id + ' took ' + ms + ' ms').toBeLessThan(2500);   // about 0.1 to 0.6 s on a desktop; the limit is for a loaded test machine
  // a set logged after a screen was drawn is in the next one
  const fresh = await page.evaluate(() => { const u = state.sessions[0].exercises[0].varUuid; withHistMemo(() => { getHistoryByKey(u, null); }); const a = getHistoryByKey(u, null).length; state.sessions.push({ id: 'new', date: new Date().toISOString(), exercises: [{ varUuid: u, subUuid: null, sets: [{ w: '60', r: '5' }] }] }); return getHistoryByKey(u, null).length - a; }); expect(fresh).toBe(1);
});
