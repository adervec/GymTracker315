// feat 985 — a plan's steps all at once, as a grid of moving tiles. feat 986 — every built-in lifting plan in parts.
import { test, expect } from '@playwright/test';
test.setTimeout(75000);
const ready = async page => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof openPreviewGrid === 'function' && VAR_INDEX.size > 0 && getPlan('seed-deca-10') && document.getElementById('trk-main'), null, { timeout: 15000 });
  await page.evaluate(() => { document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); state.sessions = []; window.painted = () => [...document.querySelectorAll('.pv-tile')].filter(t => t.querySelector('canvas').getContext('2d').getImageData(120, 109, 1, 1).data[3]).length; window.look = () => document.querySelector('.pv-tile canvas').toDataURL().length + document.querySelector('.pv-tile canvas').toDataURL().slice(-400); });
};

test('feat 985 — “All at once” shows every step under its part, the tiles move, a pause stops them, a tile opens its step and leads back', async ({ page }) => {
  await ready(page); await page.evaluate(() => openPlanPreview(getPlan('seed-deca-1')));
  await page.locator('[data-pv-mode="all"]').click(); await expect(page.locator('.pv-tile')).toHaveCount(19);
  expect(await page.locator('.pv-part').allTextContents()).toEqual(['Warm-up', 'Self-massage (optional)', 'Lifts', 'Small muscles', 'Stretch']);
  await page.waitForFunction(() => painted() > 1, null, { timeout: 30000 }); const a = await page.evaluate(() => look()); await page.waitForFunction(x => look() !== x, a, { timeout: 15000 });
  await page.locator('.pv-allbar [data-pv-play]').click(); expect(await page.evaluate(() => [state.pvGrid, document.querySelector('.pv-all').scrollWidth <= document.querySelector('.pv-all').clientWidth])).toEqual([true, true]);
  await page.locator('.pv-tile').nth(1).click(); await expect(page.locator('#motion-modal .pv-name b')).toHaveText('T-Spine Rotation (Quadruped)');
  await page.locator('[data-pv="bk"]').click(); await expect(page.locator('.pv-tile')).toHaveCount(19);
  await page.locator('[data-pv-mode="one"]').click(); await expect(page.locator('.pv-strip')).toBeVisible(); expect(await page.evaluate(() => state.pvGrid)).toBe(false);
});

test('feat 985 — tiles out of sight give their pictures back, and with reduced motion they are still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ready(page); await page.evaluate(() => { state.pvGrid = true; openPlanPreview(getPlan('seed-deca-5')); });
  await page.waitForFunction(() => painted() > 1, null, { timeout: 30000 }); await expect(page.locator('.pv-allbar [data-pv-play]')).toHaveCount(0); expect(await page.evaluate(() => painted())).toBeLessThan(40);
  const a = await page.evaluate(() => look()); await page.waitForTimeout(700); expect(await page.evaluate(() => look())).toBe(a);
});

test('feat 986 — a lifting plan gets a warm-up and stretches for the muscles it trains, more on a long day, and is not changed itself', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(() => { const ids = (id, side) => planParts(getPlan(id))[side].map(s => VAR_INDEX.get(s.options[0].uuid).variation.id), was = JSON.stringify(getPlan('seed-legs')), P = planShown(getPlan('seed-legs')), auto = state.plans.filter(p => partsByDefault(p).auto).length;
    return { legs: [ids('seed-legs', 'warmup'), ids('seed-legs', 'cooldown')], push: ids('seed-push', 'cooldown').includes('wall-pec-stretch'), long: planParts(getPlan('seed-hex-legs-a')).warmup.map(s => s.head), heads: [...new Set(P.steps.map(s => s.head))], same: JSON.stringify(getPlan('seed-legs')) === was,
      none: ['seed-express', 'seed-deep-stretch', 'seed-emom-30', 'seed-deca-1', 'seed-zone2'].map(id => partsByDefault(getPlan(id)).auto), auto, lib: Object.values(PART_MOVES).flat(2).filter(id => !_partLib[id]), half: _scalePlan(P, 2).steps.filter(s => s.bookend).every((s, i) => s.sets === P.steps.filter(x => x.bookend)[i].sets) }; });
  expect(r).toMatchObject({ legs: [['world-greatest-stretch', 'hip-switch-90-90'], ['couch-stretch', '90-90-stretch', 'wall-calf-stretch']], push: true, heads: ['Warm-up', 'Main work', 'Stretch'], same: true, none: [false, false, false, false, false], lib: [], half: true });
  expect(r.long.filter(h => h === 'Self-massage (optional)').length).toBe(2); expect(r.auto).toBeGreaterThan(180);
});

test('feat 986 — the parts start switched on, what you switch off stays off for the next plan, and a stretch you did counts to the plan afterwards', async ({ page }) => {
  await ready(page);
  const r = await page.evaluate(async () => { state.readonly = false; const q = x => [...document.querySelectorAll('.choice-sheet ' + x)].pop(), out = {};
    const start = async (id, off) => { state.sessions = []; const p = planUseForWorkout(id); const on = [q('#pud-warmup').checked, q('#pud-cooldown').checked]; if (off) q(off).click(); q('[data-pud="ok"]').click(); await p; document.querySelectorAll('.choice-backdrop').forEach(x => x.remove()); return [...on, getActivePlan().steps.filter(s => s.bookend).length]; };
    out.first = await start('seed-legs'); const s = getActiveSession(), P = getActivePlan(), lift = P.steps.find(x => !x.bookend), u = [...stepQualifyingVarSet(lift)][0], did = P.steps[P.steps.length - 1].options[0].uuid, now = new Date().toISOString();
    s.exercises = [{ varUuid: u, subUuid: null, sets: [{ w: 60, r: 8, ts: now }] }, { varUuid: did, subUuid: null, sets: [{ w: 0, r: 1, ts: now }] }]; const run = planAsRun(getPlan('seed-legs'), s); out.after = [run.steps.filter(x => x.bookend).map(x => x.options[0].uuid === did), computePlanExecutionDetail(s, run).offPlan.count];
    out.off = await start('seed-push', '#pud-warmup'); out.next = await start('seed-pull'); return out; });
  expect(r).toEqual({ first: [true, true, 5], after: [[true], 0], off: [true, true, 3], next: [false, true, 3] });
});
