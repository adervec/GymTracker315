// feat 921 — the final sweep: muscle credit for the whole-body families (taken from the animation), duplicates still
// listed twice, and three families filed in the wrong group.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rigContribForVar === 'function' && VAR_INDEX.size > 0 && typeof rsRoutedSpec === 'function');
});

test('whole-body exercises credit the muscles their animation works; cardio and stretches still credit none', async ({ page }) => {
  const r = await page.evaluate(() => { const by = t0 => [...VAR_INDEX.entries()].find(([, i]) => i.variation.title === t0)[0], c = t0 => muscleContribForVar(by(t0));
    const top = t0 => Object.entries(c(t0)).sort((a, b) => b[1] - a[1])[0][0], sum = t0 => Object.values(c(t0)).reduce((a, b) => a + b, 0);
    let none = 0; for (const [u, i] of VAR_INDEX) if (i.family.mega === 'full' && i.family.id !== 'cable-attachments' && i.family.id !== 'tempo-methods' && !muscleContribForVar(u)) none++;
    state.sessions = [{ id: 's1', date: new Date().toISOString(), exercises: [{ varUuid: by('TRX Row'), sets: [{ w: '', r: 10 }, { w: '', r: 10 }] }] }];
    const heat = heatRegionValues('muscle', 0).filter(x => x && x.v > 0).map(x => x.term);
    return { trx: top('TRX Row'), trxSum: sum('TRX Row'), dl: top('Sandbag Deadlift'), jump: top('Box Jump'), back: varHitsMuscle(by('TRX Row'), 'back', 'group'), chest: varHitsMuscle(by('TRX Row'), 'chest', 'group'), secOnly: varHitsMuscle(by('TRX Row'), 'biceps', 'group', true),
      run: c('Outdoor Run'), stretch: c('Pigeon Pose'), guide: c('D-Handle'), none, heat }; });
  expect(r.trx).toBe('lats'); expect(r.trxSum).toBeGreaterThan(0.98); expect(r.trxSum).toBeLessThan(1.02);
  expect(['hamstrings', 'erectors', 'glute-max']).toContain(r.dl); expect(r.jump).toBe('quads');
  expect(r.back, 'a back step now offers it').toBe(true); expect(r.chest).toBe(false);
  expect(r.secOnly, 'a minor muscle from the animation does not flood an any-muscle step').toBe(false);
  expect(r.run).toBeNull(); expect(r.stretch).toBeNull(); expect(r.guide).toBeNull();
  expect(r.none, 'whole-body exercises left with no credit').toBeLessThan(10);
  expect(r.heat.length, 'the sets reach the muscle map').toBeGreaterThan(0);
});

test('duplicates are listed once, and the three families sit in the right group', async ({ page }) => {
  const r = await page.evaluate(() => { const seen = {}, twice = [];
    for (const [u, i] of VAR_INDEX) { if (isSuppressedVar(u)) continue; const k = i.family.id + '|' + i.variation.title; if (seen[k]) twice.push(k); seen[k] = 1; }
    const sub = id => { const f = FAMILIES.find(x => x.id === id); return f.mega + '/' + f.sub; }, refSub = id => { const f = exercises.find(x => x.id === id); return f.mega + '/' + f.sub; };
    return { twice, hidden: ['a20d5750-7709-474c-907a-249b10a746c8', 'b1a86751-45d7-4793-9bb6-633f1f79ce9d', '411eccf7-32c3-4b79-9cd5-8fe4d7b825d7', '6698fc2b-2ae8-47b4-8e8b-7d9ce9a66e8a'].map(isSuppressedVar),
      kept: ['b22195bd-b451-4769-a861-2c144a4354f3', 'd499cd4f-2bfd-4736-bc9a-1ae87ad3b17f'].map(isSuppressedVar),
      seeds: SEED_PLANS.flatMap(p => p.steps.flatMap(st => st.options)).filter(o => o.type === 'variation' && ['78a38860', 'bf0c0928'].some(x => o.uuid.startsWith(x)) && isSuppressedVar(o.uuid)).length,
      subs: ['trx-work', 'tempo-methods', 'cardio-machines-extra'].map(sub), ref: ['trx-work', 'tempo-methods', 'cardio-machines-extra'].map(refSub) }; });
  expect(r.twice, 'the same name twice in one family').toEqual([]);
  expect(r.hidden).toEqual([true, true, true, true]); expect(r.kept).toEqual([false, false]); expect(r.seeds, 'a built-in plan never points at a hidden copy').toBe(0);
  expect(r.subs).toEqual(['full/specialty', 'full/specialty', 'cardio/machine']); expect(r.ref).toEqual(r.subs);
});
