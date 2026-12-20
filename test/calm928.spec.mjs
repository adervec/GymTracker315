// feat 928 — house standard 34: background sync waits while a workout runs, and slow work shows the house working bar
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof workoutSyncHold === 'function' && window.appFont && appFont.cloud && typeof appFont.cloud.hold === 'function');
});

test('a running workout holds the sync; the push after each save waits, and ending it releases the hold and pushes once', async ({ page }) => {
  const r = await page.evaluate(async () => { const was = cloudActive; let pushes = 0; cloudActive = () => true; const P = cloudPushNow; cloudPushNow = async () => { pushes++; };
    try {
      const before = syncHeld(); startWorkout(); const during = [syncHeld(), appFont.cloud.held()];
      saveState(); const timerDuring = _cloudPushTimer;
      const run = await coworkCloudSyncRun(true);
      const a = getActiveSession(); a.endedAt = new Date().toISOString(); a.finished = true; state.sessions = state.sessions.filter(s => s !== a); saveState();
      await new Promise(r => setTimeout(r, 1400));
      return { before, during, timerDuring: timerDuring == null, run, after: [syncHeld(), appFont.cloud.held()], pushes };
    } finally { cloudActive = was; cloudPushNow = P; } });
  expect(r.before).toBe(false); expect(r.during).toEqual([true, true]);
  expect(r.timerDuring, 'no push is queued mid-workout').toBe(true); expect(r.run, 'the scheduled pull is skipped').toBe(false);
  expect(r.after).toEqual([false, false]); expect(r.pushes, 'one push once the workout is over').toBe(1);
});

test('an async data operation shows the working bar', async ({ page }) => {
  const r = await page.evaluate(async () => { const seen = []; const b = appFont.busy; appFont.busy = (w, l) => { seen.push(l); return b(w, l); };
    try { await runDataOp('Test op', () => new Promise(res => setTimeout(() => res({ message: 'ok' }), 50))); return seen; } finally { appFont.busy = b; } });
  expect(r).toEqual(['Test op']);
});
