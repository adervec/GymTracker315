// feat 915 — every body measurement, a reminder interval for each (state.measureNag), what is due on the home
// screen, tape-only entries, and the inseam setting the step length. All data here is made up.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof measuresDue === 'function' && typeof renderBody === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.ago = d => new Date(Date.now() - d * 86400000).toISOString(); window.due = () => Object.fromEntries(measuresDue().map(x => [x.m.key, x.days]));
    state.sessions = []; state.bodyComp = []; state.measureNag = {}; state.profile.heightCm = null; state.warnStaleBodyweight = true; state.warnOtherBiometrics = false; state.biometricStaleDays = 14; });
});

test('the defaults: weight, height and inseam are asked for; tape only once it has been logged', async ({ page }) => {
  const r = await page.evaluate(() => { const out = { empty: due(), keys: bodyMeasures().map(m => m.key) };
    state.profile.heightCm = 180;
    state.bodyComp = [{ date: ago(3), weightKg: 80, inseamCm: 82, waistCm: 85 }, { date: ago(40), weightKg: 81, wristCm: 17 }];
    out.fresh = due();
    state.bodyComp = [{ date: ago(20), weightKg: 80, waistCm: 85, inseamCm: 82 }]; out.stale = due(); out.warn = biometricWarnings();
    state.warnOtherBiometrics = true; out.legacy = Object.keys(due()).sort(); state.warnOtherBiometrics = false;
    state.warnStaleBodyweight = false; out.bwOff = due();
    return out; });
  expect(r.keys).toEqual(expect.arrayContaining(['weightKg', 'bodyFatPct', 'muscleMassKg', 'neckCm', 'shouldersCm', 'forearmCm', 'wristCm', 'ankleCm', 'inseamCm', 'wingspanCm', 'shoulderWidthCm', 'heightCm']));
  expect(r.empty).toEqual({ weightKg: null, inseamCm: null, heightCm: null });
  expect(r.fresh, 'a wrist measured 40 days ago is past its 30 days; the rest is fresh').toEqual({ wristCm: 40 });
  expect(r.stale, 'weight after 14 days; the waist is inside its 30, the inseam inside its year').toEqual({ weightKg: 20 });
  expect(r.warn, 'the workout-start warning keeps its wording').toEqual(['bodyweight is 20d old']);
  expect(r.legacy, 'the older switch still turns the scale readings on').toEqual(['bodyFatPct', 'bodyWaterPct', 'boneMassKg', 'muscleMassKg', 'weightKg']);
  expect(r.bwOff).toEqual({});
});

test('each measurement has its own interval, and never means never', async ({ page }) => {
  const r = await page.evaluate(() => { state.profile.heightCm = 180; state.bodyComp = [{ date: ago(10), weightKg: 80, waistCm: 85, inseamCm: 82 }];
    const out = { a: due() };
    state.measureNag = { waistCm: 7 }; out.waist7 = due();
    state.measureNag = { waistCm: 7, weightKg: 7, calfCm: 30 }; out.more = due();
    state.measureNag = { weightKg: 0, waistCm: 0, inseamCm: 0, heightCm: 0 }; state.bodyComp = []; state.profile.heightCm = null; out.never = due();
    return out; });
  expect(r.a).toEqual({});
  expect(r.waist7).toEqual({ waistCm: 10 });
  expect(r.more, 'one you asked to be reminded of is due even before its first reading').toEqual({ weightKg: 10, waistCm: 10, calfCm: null });
  expect(r.never).toEqual({});
});

test('the home screen lists what is due, and its buttons lead to the form and to the reminders', async ({ page }) => {
  await page.evaluate(() => { state.profile.heightCm = 180; state.bodyComp = [{ date: ago(20), weightKg: 80, inseamCm: 82 }]; navTo('workout'); });
  const card = await page.evaluate(() => { const c = document.getElementById('measure-due'); return c && { items: [...c.querySelectorAll('[data-measure]')].map(e => e.getAttribute('data-measure')), text: c.textContent,
    h: [...c.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().height)) }; });
  expect(card.items).toEqual(['weightKg']); expect(card.text).toContain('20 days ago'); card.h.forEach(h => expect(h).toBeGreaterThanOrEqual(44));
  await page.evaluate(() => document.getElementById('measure-due-set').click());
  const sheet = await page.evaluate(() => [...document.querySelectorAll('button')].map(b => b.textContent.trim()).filter(x => /^(Bodyweight|Wrist|Inseam|Height): /.test(x)));
  expect(sheet).toEqual(['Bodyweight: every 14 days', 'Wrist: every 30 days', 'Inseam: every 365 days', 'Height: every 365 days']);
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /^Bodyweight: /.test(b.textContent.trim())).click());
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'every 30 days').click());
  const after = await page.evaluate(() => ({ nag: state.measureNag.weightKg, gone: !document.getElementById('measure-due') }));
  expect(after.nag).toBe(30); expect(after.gone, 'a weight 20 days old is no longer due at 30').toBe(true);
  // nothing due while a workout is on
  const mid = await page.evaluate(() => { state.measureNag = {}; state.sessions.push(newSession({ startedManually: true })); render(); return !!document.getElementById('measure-due'); });
  expect(mid).toBe(false);
});

test('a tape-only entry saves without stepping on the scale, and is not taken for a weigh-in', async ({ page }) => {
  const r = await page.evaluate(() => { state.profile.heightCm = 180; state.bodyCompUnit = 'kg'; state.bodyComp = [{ date: ago(20), weightKg: 80 }];
    measuresDueGo(); const main = document.querySelector('main') || document.body;
    const open = !!document.getElementById('bc-g-inseam') && document.querySelector('.bc-girths').open;
    document.getElementById('bc-weight').value = ''; document.getElementById('bc-g-inseam').value = '90'; document.getElementById('bc-g-wrist').value = '17.5';
    document.getElementById('bc-save-btn').click();
    const e = sortedBodyComp()[0];
    return { open, n: state.bodyComp.length, e: { w: e.weightKg, carried: e.weightCarried, inseam: e.inseamCm, wrist: e.wristCm }, due: due(), series: bodyCompSeries('weightKg').length, step: stepHeightCm() }; });
  expect(r.open, 'the form opens with the tape section unfolded').toBe(true);
  expect(r.n).toBe(2); expect(r.e).toEqual({ w: 80, carried: true, inseam: 90, wrist: 17.5 });
  expect(r.due, 'the weight is still 20 days old').toEqual({ weightKg: 20 }); expect(r.series, 'and the weight chart gets no made-up point').toBe(1);
  expect(r.step, 'a 90 cm inseam is a 200 cm stride-height, whatever the profile says').toBe(200);
  const none = await page.evaluate(() => { state.bodyComp = []; bodyFormOpen = true; navTo('workout'); navTo('body'); document.getElementById('bc-g-inseam').value = '90'; document.getElementById('bc-save-btn').click(); return state.bodyComp.length; });
  expect(none, 'with no weight ever recorded there is nothing to carry: it still asks for one').toBe(0);
});

test('the step length follows the inseam, then the height, then 170', async ({ page }) => {
  const r = await page.evaluate(() => { const a = stepHeightCm(); state.profile.heightCm = 190; const b = stepHeightCm(); state.bodyComp = [{ date: ago(1), weightKg: 80, inseamCm: 81 }]; return [a, b, stepHeightCm()]; });
  expect(r).toEqual([170, 190, 180]);
});

// feat 920 — the CSV read fields no entry has, so weight, muscle, bone and BMI came out blank
test('the measurements CSV carries the weight, muscle, bone and BMI, and leaves a carried weight blank', async ({ page }) => {
  const r = await page.evaluate(() => { state.bodyCompUnit = 'kg'; state.profile.heightCm = 180;
    state.bodyComp = [{ date: ago(1), weightKg: 80, muscleMassKg: 36.5, boneMassKg: 3.2 }, { date: ago(2), weightKg: 80, weightCarried: true, inseamCm: 82 }];
    const c = csvBodyComp(), col = n => c[0].indexOf(n); return { tape: [c[1][col('weight')], c[1][col('bmi')], c[1][col('inseamCm')]], full: [c[2][col('weight')], c[2][col('unit')], c[2][col('muscleMass')], c[2][col('boneMass')], c[2][col('bmi')]] }; });
  expect(r.full).toEqual([80, 'kg', 36.5, 3.2, 24.7]); expect(r.tape).toEqual(['', '', 82]);
});
