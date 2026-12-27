import { test, expect } from '@playwright/test';
// feat 975 - yoga: 91 poses and flows and 8 breathing practices beside the 14 poses there were, divided into eleven groups. That each has its text, level, credit and a drawing
// of its own is checked with the other new ones in neglect955.spec.mjs. All data here is made up.
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof EX_AKA === 'object' && typeof exMode === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u)); if (!e) throw new Error('no exercise ' + id); return e[0]; };
    window.FIND = q => { resetPickerNormalFilters(); modalState.pickerSearch = q; return filterVariations().flatMap(g => g.variations); }; });
});

test('a pose is found by its Sanskrit name and by what teachers call it', async ({ page }) => {
  const W = { tadasana: 'mountain-pose', bakasana: 'crane-pose', savasana: 'corpse-pose', garudasana: 'eagle-pose', trikonasana: 'triangle-pose', 'surya namaskar b': 'sun-salutation-b', 'halfway lift': 'half-forward-fold', 'tree pose': 'tree-pose' };
  const r = await page.evaluate(W => Object.entries(W).filter(([q, id]) => !FIND(q).slice(0, 6).some(v => v.id === id)).map(([q]) => q), W); expect(r).toEqual([]);
});

test('every pose is in one group, no group is a wall, and the practices of other movements are listed too', async ({ page }) => {
  const r = await page.evaluate(() => { const S = SECTIONS['iso-poses'], ids = S.flatMap(s => s[2].split(' ')), fam = FAMILIES.find(f => f.id === 'iso-poses'), home = [...VAR_INDEX].filter(([u, i]) => i.family.id === 'iso-poses' && !isSuppressedVar(u)).map(([, i]) => i.variation.id);
    return { n: S.length, sizes: S.map(s => s[2].split(' ').length), twice: ids.length - new Set(ids).size, missing: home.filter(id => !ids.includes(id)), also: secondaryVarsForFamily(fam.id).length, cat: CATEGORIES.flatMap(c => c[2]).find(g => g[2].split(' ').includes('iso-poses'))[1] }; });
  expect(r.n).toBe(11); expect(Math.max(...r.sizes)).toBeLessThanOrEqual(20); expect(Math.min(...r.sizes)).toBeGreaterThan(1); expect(r.twice).toBe(0); expect(r.missing).toEqual([]); expect(r.also).toBeGreaterThan(50); expect(r.cat).toBe('Poses and flows');
});

test('a held pose is logged in seconds, a flow in rounds, and neither asks for a weight or shows a guide made for lifts', async ({ page }) => {
  const r = await page.evaluate(() => ['mountain-pose', 'crane-pose', 'corpse-pose', 'sun-salutation-b', 'vinyasa'].map(id => { const m = exMode(U(id)); return [m.mode, wFree(m), !!positionForVar(U(id))]; }));
  expect(r).toEqual([['time', true, false], ['time', true, false], ['time', true, false], ['bodyweight', true, false], ['bodyweight', true, false]]);
});

test('a pose held with muscle counts for that muscle, and lying still counts for none', async ({ page }) => {
  const r = await page.evaluate(() => ({ crane: muscleContribForVar(U('crane-pose')), chair: muscleContribForVar(U('revolved-chair')), rest: muscleContribForVar(U('corpse-pose')) }));
  expect(Object.keys(r.crane).length).toBeGreaterThan(2); expect(r.chair.quads).toBeGreaterThan(0.2); expect(r.rest).toBeFalsy();
});
