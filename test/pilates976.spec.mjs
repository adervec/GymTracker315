import { test, expect } from '@playwright/test';
// feats 976 to 978 - Pilates: 75 mat, standing and wall exercises, 37 with bands, 47 with the ring and the small ball 35 on a cable machine and 123 on the studio machines. That each has its text, level,
// credit and a drawing of its own is checked with the other new ones in neglect955.spec.mjs.
const FAMS = ['pilates-mat', 'pilates-bands', 'pilates-props', 'pilates-cable', 'pilates-reformer', 'pilates-tower', 'pilates-chair', 'pilates-barrel'];
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof EX_AKA === 'object' && typeof exMode === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u)); if (!e) throw new Error('no exercise ' + id); return e[0]; };
    window.FIND = q => { resetPickerNormalFilters(); modalState.pickerSearch = q; return filterVariations().flatMap(g => g.variations); }; });
});

test('Pilates is one category, every exercise is in one group of its movement, and no group is a wall', async ({ page }) => {
  const r = await page.evaluate(F => { const cat = CATEGORIES.flatMap(c => c[2].map(g => [c[1], g[2].split(' ')]));
    return F.map(f => { const S = SECTIONS[f], ids = S.flatMap(s => s[2].split(' ')), home = [...VAR_INDEX].filter(([u, i]) => i.family.id === f && !isSuppressedVar(u)).map(([, i]) => i.variation.id);
      return { f, cat: cat.filter(c => c[1].includes(f)).map(c => c[0]), max: Math.max(...S.map(s => s[2].split(' ').length)), twice: ids.length - new Set(ids).size, missing: home.filter(id => !ids.includes(id)) }; }); }, FAMS);
  r.forEach(x => { expect(x.cat, x.f).toEqual(['Pilates']); expect(x.max, x.f).toBeLessThanOrEqual(20); expect(x.twice, x.f).toBe(0); expect(x.missing, x.f).toEqual([]); });
});

test('an exercise is found by what teachers call it', async ({ page }) => {
  const W = { 'magic circle push up': 'pilates-ring-push-up', 'short spine massage': 'cable-pilates-short-spine', 'reformer hundred': 'cable-pilates-hundred', 'cable mermaid': 'cable-pilates-side-bend', 'knees off': 'reformer-knee-stretches-off', 'cadillac roll down': 'tower-roll-down' };
  const r = await page.evaluate(W => Object.entries(W).filter(([q, id]) => !FIND(q).slice(0, 6).some(v => v.id === id)).map(([q]) => q), W); expect(r).toEqual([]);
});

test('mat, band and ring work is logged in reps without a weight, and the cable machine asks for one', async ({ page }) => {
  const r = await page.evaluate(() => ['pilates-double-leg-stretch', 'loop-toe-dips', 'ring-roll-up', 'reformer-footwork', 'chair-footwork', 'cable-pilates-frogs'].map(id => { const m = exMode(U(id)); return [id, m.mode, wFree(m)]; }));
  expect(r.slice(0, 3).map(x => x.slice(1))).toEqual([['bodyweight', true], ['bodyweight', true], ['bodyweight', true]]); expect(r.find(x => x[0] === 'cable-pilates-frogs')[2]).toBe(false); expect(r.find(x => x[0] === 'reformer-footwork')[1]).not.toBe('time');
});
