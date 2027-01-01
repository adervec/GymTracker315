// feat 549 — on a plan step's filtered picker, the coach's choice leads the list: progress what is moving, rotate
// off what has stalled, and say why.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof coachChoiceForStep === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 15000 });
  await page.evaluate(() => {
    const by = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; };
    window._bb = by('bb-flat-bench'); window._db = by('db-flat-bench');
    const at = d => new Date(Date.now() - d * 864e5).toISOString();
    window._setup = (bbReps, load) => {
      state.sessions = [];
      bbReps.forEach((r, k) => state.sessions.push({ id: 'b' + k, date: at(3 + k * 4), endedAt: at(3 + k * 4), exercises: [{ varUuid: _bb, sets: [{ w: 100, r }] }] }));
      [30, 40, 50].forEach((d, k) => state.sessions.push({ id: 'd' + k, date: at(d), endedAt: at(d), exercises: [{ varUuid: _db, sets: [{ w: 34 - k * 2, r: 8 }] }] }));
      state.plans = (state.plans || []).filter(x => x.id !== 'cc');
      state.plans.push({ id: 'cc', name: 'Push', steps: [{ id: 's1', sets: 3, load, options: [{ type: 'movement', familyId: 'flat-bench-press' }] }] });
      state.sessions.push({ id: 'live', date: new Date().toISOString(), planId: 'cc', exercises: [] });
      state.favoriteVars = {};
      pending = { varUuid: null, sets: [] };
      openLogModal(); modalState.showPicker = true; modalState.planStepFilter = 0; modalState.pickerSearch = ''; renderModal();
      const el = document.querySelector('.picker-coach');
      return el ? { uuid: el.querySelector('.picker-var').dataset.varuuid, why: el.querySelector('.picker-var-secfrom').textContent, first: el === document.querySelector('.picker-results .picker-family-group') } : null;
    };
  });
});

test('feat 549 — a lift that is moving gets the pick, and the row says why', async ({ page }) => {
  const r = await page.evaluate(() => _setup([7, 6, 6, 5, 5, 5], 'heavy'));
  expect(r.uuid).toBe(await page.evaluate(() => _bb));
  expect(r.first).toBe(true);
  expect(r.why).toContain('trending up');
  expect(r.why).toContain('what you did last time');
});

test('feat 549 — a stalled lift hands the pick to a sibling that is climbing', async ({ page }) => {
  const r = await page.evaluate(() => _setup([5, 5, 5, 5, 6, 5], 'heavy'));
  expect(r.uuid).toBe(await page.evaluate(() => _db));
  expect(r.why).toContain('fresh angle');
});

test('feat 549 — only on a plan step, never on the open picker, and 🎲 ignores it', async ({ page }) => {
  const r = await page.evaluate(() => {
    _setup([7, 6, 6, 5, 5, 5], 'heavy');
    const onStep = !!document.querySelector('.picker-coach');
    modalState.planStepFilter = null; renderModal();
    const offStep = !!document.querySelector('.picker-coach');
    modalState.planStepFilter = 0; renderModal();
    const randomPool = [...document.querySelectorAll('#trk-picker-results-wrap .picker-var:not(.usual)')].some(e => e.closest('.picker-coach'));
    return { onStep, offStep, randomPool };
  });
  expect(r.onStep).toBe(true);
  expect(r.offStep).toBe(false);
  expect(r.randomPool).toBe(false);
});

// feat 981 — the words of the step lead the choice, the same step a second time gets another exercise, and up to three are offered
const COACH = `window.coach = (steps, done, si, n) => { const by = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; throw new Error(id); }; state.planDefaults.coachChoices = n || 1;
  state.plans = state.plans.filter(x => x.id !== 'cw'); state.plans.push({ id: 'cw', name: 'W', steps: steps.map(([familyId, load, desc], i) => ({ id: 's' + i, sets: 3, load, desc, options: [{ type: 'movement', familyId }] })) });
  const at = d => new Date(Date.now() - d * 864e5).toISOString(); state.sessions = [3, 6, 9, 12].map(d => ({ id: 'h' + d, date: at(d), endedAt: at(d), exercises: (done.past || []).map(id => ({ varUuid: by(id), sets: [{ w: 60, r: 8 }, { w: 60, r: 8 }] })) }));
  state.sessions.push({ id: 'live', date: new Date().toISOString(), planId: 'cw', exercises: (done.now || []).map(id => ({ varUuid: by(id), sets: [1, 2, 3].map(() => ({ w: 60, r: 8, ts: new Date().toISOString() })) })) }); pending = { varUuid: null, sets: [] };
  openLogModal(); modalState.showPicker = true; modalState.planStepFilter = si; modalState.pickerSearch = ''; renderModal(); return [...document.querySelectorAll('.picker-coach .picker-var')].map(x => VAR_INDEX.get(x.dataset.varuuid).variation.id); };`;

test('feat 981 — the coach follows the words of the step', async ({ page }) => {
  await page.evaluate(COACH);
  const r = await page.evaluate(() => { const one = (fam, load, desc, past) => { const id = coach([[fam, load, desc]], { past }, 0)[0]; return [...VAR_INDEX.values()].find(i => i.variation.id === id).variation.title; };
    return { pistol: one('squat', 'moderate', 'Pistol squats: one leg, full depth.', ['bb-back-squat']), goblet: one('squat', 'moderate', 'Goblet squats, with one dumbbell held at your chest.', ['bb-back-squat']), close: one('flat-bench-press', 'heavy', 'Bench with a close grip.', ['bb-flat-bench']),
      lying: one('leg-curl', 'light', 'Do hamstring curls from a second angle, for example lying down if you sat before.'), plain: one('squat', 'heavy', 'Work up to your heavy squat sets.', ['bb-back-squat']), other: one('squat', 'heavy', 'Haz sentadillas pesadas.', ['bb-back-squat']) }; });
  expect(r.pistol).toContain('Pistol'); expect(r.goblet).toBe('Goblet Squat'); expect(r.close).toContain('Close-Grip'); expect(r.lying).toContain('Lying'); expect(r.plain).toBe('Barbell Back Squat'); expect(r.other, 'words it cannot read change nothing').toBe('Barbell Back Squat');
});

test('feat 981 — the same step a second time: another exercise, and no hard one when it is light', async ({ page }) => {
  await page.evaluate(COACH);
  const r = await page.evaluate(() => { const steps = [['leg-extension', 'heavy', 'Extend your knees with a heavy weight.'], ['leg-extension', 'light', 'Finish your quads with an easy second round.']], past = ['standard-leg-ext'];
    const first = coach(steps, { past }, 0)[0], second = coach(steps, { past, now: ['standard-leg-ext'] }, 1, 3); const hams = [['leg-curl', 'heavy', 'Do heavy Nordic curls.'], ['leg-curl', 'light', 'Do light curls to recover.']], nordic = coach(hams, {}, 0)[0], rest = coach(hams, { now: [nordic] }, 1, 3);
    return { first, second, nordic, rest, hard: second.concat(rest).filter(id => ['adv', 'exp'].includes(getDifficulty(id))) }; });
  expect(r.first).toBe('standard-leg-ext'); expect(r.second).toHaveLength(3); expect(r.second).not.toContain('standard-leg-ext'); expect(r.nordic).toContain('nordic'); expect(r.rest).not.toContain(r.nordic); expect(r.rest[0]).not.toContain('nordic'); expect(r.hard).toEqual([]);
});

test('feat 981 — one choice at first, up to three when you set it', async ({ page }) => {
  await page.evaluate(COACH);
  const r = await page.evaluate(() => { const step = [['squat', 'heavy', 'Squat.']], out = [1, 2, 3].map(n => coach(step, {}, 0, n).length); closeLogModal(); state.planDefaults.coachChoices = 99; normalizeState(); out.push(state.planDefaults.coachChoices); delete state.planDefaults.coachChoices; normalizeState(); out.push(state.planDefaults.coachChoices);
    renderSettingsDrawer(); document.querySelector('[data-pref-coachn="3"]').click(); out.push(state.planDefaults.coachChoices, document.querySelector('[data-pref-coachn="3"]').classList.contains('active')); return out; });
  expect(r).toEqual([1, 2, 3, 3, 1, 3, true]);
});
