// feat 984 — a volume other than 1× changes the lifts only
import { test, expect } from '@playwright/test';

test('feat 984 — the volume changes the lifts, never the warm-up, stretches, rolling, breathing or face drills; a stretching plan still scales', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof scalesLiftsOnly === 'function' && VAR_INDEX.size > 0 && getPlan('seed-deca-10'), null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const V = id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return { type: 'variation', uuid: u }; throw new Error(id); }, M = id => ({ type: 'movement', familyId: id });
    const st = (o, bookend) => ({ sets: 2, options: [o], bookend }), sets = (steps, k) => _scalePlan({ steps }, k).steps.map(s => s.sets).join();
    const mixed = [st(M('foam-rolling'), 'warmup'), st(V('bb-flat-bench')), st(M('static-stretch')), st(M('foam-rolling')), st(V('db-shrug')), st(V('bb-ohp')), st(M('static-stretch'), 'cooldown')];
    const grew = []; for (let d = 1; d <= 10; d++) { const p = getPlan('seed-deca-' + d), q = _scalePlan(p, 2); p.steps.forEach((s, i) => { if ((q.steps[i].sets > s.sets) === fixedStep(s)) grew.push(d + ':' + i); }); }
    const note = id => { planUseDialog(getPlan(id)); const s = [...document.querySelectorAll('.choice-sheet')].pop(), has = s.textContent.includes('The volume changes the lifts only'); s.parentNode.remove(); return has; };
    return { two: sets(mixed, 2), half: sets(mixed, 0.5), stretching: sets([st(M('static-stretch')), st(M('foam-rolling')), st(V('bb-flat-bench'))], 2), grew, deca: note('seed-deca-1'), stretchNote: note(state.plans.find(p => p.name === 'Deep Stretch Hour').id) };
  });
  expect(r).toMatchObject({ two: '2,4,2,2,4,4,2', half: '2,1,2,2,1,1,2', stretching: '4,4,4', grew: [], deca: true, stretchNote: false });
});
