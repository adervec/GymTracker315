// feat 973 — runs lower the readiness of the leg muscles, measured against what the runner is used to. All runs here are made up.
import { test, expect } from '@playwright/test';

const RUN = 'c0ad0010-0010-4010-8010-000000000010', RIDE = 'c0ad0018-0018-4018-8018-000000000018';
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof runLegFatigue === 'function' && typeof trainingReadiness === 'function', null, { timeout: 15000 });
  await page.evaluate(({ RUN }) => {
    window.NOW = Date.now(); state.sessions = []; state.stravaActivities = [];
    window.run = (h, min, hr, o = {}) => ({ id: 'r' + Math.random(), date: new Date(NOW - h * 36e5).toISOString(), stravaId: o.hand ? undefined : 'a' + h, hr: hr ? { avg: hr, max: o.max || hr + 8 } : undefined,
      exercises: [{ varUuid: o.kind || RUN, subUuid: null, sets: [], cardio: { elapsedMin: min, distance: o.km ?? min / 6, distanceUnit: 'km', effort: o.rpe || null, ts: new Date(NOW - h * 36e5).toISOString() } }] });
    // seven weeks of the usual: 45 easy minutes on the given days
    window.usual = (days, hr = 140) => [...Array(7)].flatMap((_, w) => days.map(d => run(48 + w * 168 + d * 24, 45, hr)));
    window.legs = ss => { state.sessions = ss; const r = recoveryReadiness(NOW); return Object.fromEntries(RECOVERY_BPS.map(g => [g, Math.round(r[g].readiness * 100)])); };
  }, { RUN });
});

test('longer, harder and less usual runs tire the legs more, and they come back over days', async ({ page }) => {
  const r = await page.evaluate(() => {
    const t = [0, 2, 4], hard = run(200, 45, 172);   // one hard run on record sets the hard heart rate
    const at = (h, min, hr, o) => legs([run(h, min, hr, o), hard, ...usual(t).map(s => ({ ...s, date: new Date(+new Date(s.date) - h * 36e5).toISOString(), exercises: s.exercises.map(e => ({ ...e, cardio: { ...e.cardio, ts: null } })) }))]);
    return { easy: at(1, 45, 140), hard: at(1, 45, 168), long: at(1, 90, 145), long24: at(24, 90, 145), long72: at(72, 90, 145), mara24: at(24, 240, 158), mara72: at(72, 240, 158) };
  });
  for (const g of ['calves', 'quads', 'hamstrings', 'glutes']) {
    expect(r.easy[g]).toBeGreaterThan(40); expect(r.easy[g]).toBeLessThan(95);
    expect(r.hard[g]).toBeLessThan(r.easy[g]);
    expect(r.long[g]).toBeLessThan(r.easy[g]);
    expect(r.long24[g]).toBeGreaterThan(r.long[g]);
    expect(r.long72[g]).toBeGreaterThan(r.long24[g]);
  }
  expect(r.long72.quads).toBeGreaterThan(70);
  expect(r.mara24.quads).toBeLessThan(20);
  expect(r.mara72.calves).toBeLessThan(r.mara72.quads);          // after a marathon the calves come back last
  expect(r.easy.hamstrings - r.hard.hamstrings).toBeGreaterThan(5);
  expect(r.easy.chest).toBe(100); expect(r.easy.core).toBe(100);
});

test('somebody who runs every day is not shown as worn out every day', async ({ page }) => {
  const r = await page.evaluate(() => {
    const every = [run(1, 45, 140), run(25, 45, 140), ...usual([0, 1, 2, 3, 4, 5, 6])];
    const same = legs(every), rare = legs([run(1, 45, 140), run(25, 45, 140), run(49, 45, 140), run(73, 45, 140), ...[2, 3, 4, 5, 6, 7].map(w => run(w * 168, 45, 140))]);
    return { same, rare };
  });
  for (const g of ['calves', 'quads', 'hamstrings', 'glutes']) expect(r.same[g]).toBeGreaterThan(45);
  expect(r.rare.quads).toBeLessThan(r.same.quads);               // four days running in a row is much for somebody who runs once a week
});

test('no heart rate: typed effort, then pace; bad numbers never break it', async ({ page }) => {
  const r = await page.evaluate(() => {
    const base = usual([0, 2, 4], 0);
    const easy = legs([run(1, 45, 0), ...base]), typed = legs([run(1, 45, 0, { rpe: 9 }), ...base]), fast = legs([run(1, 45, 0, { km: 9.5 }), ...base]);
    const odd = legs([run(1, 45, 0, { km: 0 }), run(2, 0, 0), run(3, NaN, 0), run(4, 99999, 999), run(-5, 60, 150), { id: 'x', date: 'nonsense', exercises: [{ varUuid: 'c0ad0010-0010-4010-8010-000000000010', cardio: { elapsedMin: 30 } }] }]);
    return { easy, typed, fast, odd, none: legs([]), future: legs([run(-3, 60, 150)]) };
  });
  expect(r.typed.quads).toBeLessThan(r.easy.quads);
  expect(r.fast.quads).toBeLessThan(r.easy.quads);
  for (const v of Object.values(r.odd)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(100); }
  for (const v of [...Object.values(r.none), ...Object.values(r.future)]) expect(v).toBe(100);
});

test('a run typed in by hand and sent by the watch counts once; two runs in a day count twice', async ({ page }) => {
  const r = await page.evaluate(() => {
    const noon = new Date(NOW); noon.setHours(12, 0, 0, 0); window.NOW = +noon;   // both on one local day whatever the clock says
    const one = legs([run(3, 60, 150)]), both = legs([run(3, 60, 150), run(1.8, 58, 0, { hand: 1 })]), two = legs([run(5, 60, 150), run(3, 20, 0, { hand: 1 })]), alone = legs([run(5, 60, 150)]);
    return { one, both, two, alone };
  });
  expect(r.both).toEqual(r.one);
  expect(r.two.calves).toBeLessThan(r.alone.calves);
});

test('the switch turns it off, and a run never costs readiness twice', async ({ page }) => {
  const r = await page.evaluate(({ RIDE }) => {
    state.sessions = [run(2, 60, 150), run(50, 45, 140), run(98, 45, 140)]; state.cowork.cardioFatigue = true;
    const on = { fat: cardioSystemicFatigue(NOW), quads: recoveryReadiness(NOW).quads.readiness };
    state.runRecovery = false; const off = { fat: cardioSystemicFatigue(NOW), quads: recoveryReadiness(NOW).quads.readiness };
    state.runRecovery = true; state.sessions.push(run(2, 60, 150, { kind: RIDE })); const ride = cardioSystemicFatigue(NOW);
    return { on, off, ride, key: SETTINGS_KEYS.includes('runRecovery'), local: DEVICE_LOCAL_KEYS.has('runRecovery') };
  }, { RIDE });
  expect(r.on.fat).toBe(0); expect(r.on.quads).toBeLessThan(1);
  expect(r.off.fat).toBeGreaterThan(0); expect(r.off.quads).toBe(1);
  expect(r.ride).toBeGreaterThan(0);                              // a ride still counts there
  expect(r.key).toBe(true); expect(r.local).toBe(false);          // chosen once for every device
});

test('the Recovery card says which run it was, and the switch is in Settings', async ({ page }) => {
  await page.evaluate(() => { state.sessions = [run(5, 90, 150), ...usual([0, 2, 4])]; currentTab = 'volume'; render(); });
  const line = page.locator('.rec-run');
  await expect(line).toHaveCount(1);
  await expect(line).toContainText('90 min run');
  await expect(line).toContainText('times the load of your usual run');
  await page.evaluate(() => openSettingsDrawer());
  await expect(page.locator('[data-runlegs="off"]')).toHaveCount(1);
  await page.evaluate(() => document.querySelector('[data-runlegs="off"]').click());
  await expect(page.locator('.rec-run')).toHaveCount(0);
  expect(await page.evaluate(() => state.runRecovery)).toBe(false);
});
