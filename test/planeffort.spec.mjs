// feat 661 — the plan's progress is also shown by effort: sets weighed by how hard their step is.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.planExecutionSummary === 'function' && typeof window.renderPlanStrip === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 661 — three light warm-up sets are 38% of the sets but 19% of the effort; extra sets never pass 100%', async ({ page }) => {
  const r = await page.evaluate(() => {
    const u = []; for (const [k] of VAR_INDEX) { if (exMode(k).mode !== 'standard') continue; u.push(k); if (u.length === 3) break; }
    state.unit = 'lb'; state.readonly = false;
    state.plans = [{ id: 'P', name: 'Effort Plan', steps: [
      { id: 's1', sets: 3, options: [{ type: 'variation', uuid: u[0] }], load: 'light' },
      { id: 's2', sets: 3, options: [{ type: 'variation', uuid: u[1] }], load: 'heavy' },
      { id: 's3', sets: 2, options: [{ type: 'variation', uuid: u[2] }], load: 'moderate' }] }];
    const plan = state.plans[0], sets = n => Array.from({ length: n }, () => ({ w: 50, r: 8, ts: new Date().toISOString() }));
    const ses = ex => ({ id: 'cur', date: new Date().toISOString(), updatedAt: new Date().toISOString(), planId: 'P', planRev: 1, exercises: ex });
    const sum = ex => { const s = planExecutionSummary(ses(ex), plan); return { sets: s.setsDone + '/' + s.setsTarget, work: s.workDone + '/' + s.workTotal, pct: s.workPct }; };
    const out = { none: sum([]), warm: sum([{ varUuid: u[0], sets: sets(3) }]), heavy: sum([{ varUuid: u[0], sets: sets(3) }, { varUuid: u[1], sets: sets(3) }]),
      all: sum([{ varUuid: u[0], sets: sets(3) }, { varUuid: u[1], sets: sets(3) }, { varUuid: u[2], sets: sets(2) }]), over: sum([{ varUuid: u[0], sets: sets(9) }]) };
    state.sessions = [ses([{ varUuid: u[0], sets: sets(3) }])]; state.activePlanId = 'P';
    out.strip = (() => { try { return renderPlanStrip(state.sessions[0]); } catch (e) { return 'ERR ' + e.message; } })();
    navTo('workout'); out.shown = (document.querySelector('#trk-main .plan-strip .ps-prog') || {}).textContent || '';
    document.querySelector('#trk-main .plan-strip')?.click(); out.line = (document.querySelector('#trk-main #plan-progress-open') || {}).textContent || '';
    out.over2 = document.documentElement.scrollWidth > innerWidth; state.sessions = [];
    return out; });
  expect(r.none).toEqual({ sets: '0/8', work: '0/16', pct: 0 });
  expect(r.warm, 'three light sets: 3 of 8 sets, 3 of 16 effort').toEqual({ sets: '3/8', work: '3/16', pct: 19 });
  expect(r.heavy).toEqual({ sets: '6/8', work: '12/16', pct: 75 });
  expect(r.all.pct).toBe(100);
  expect(r.over, 'sets past the target add nothing').toEqual({ sets: '9/8', work: '3/16', pct: 19 });
  expect(r.shown, 'on the plan strip').toContain('19%'); expect(r.line, 'and on the plan card').toContain('19%'); expect(r.line).toContain('of the effort'); expect(r.over2).toBe(false);
});
