// feat 927 — common exercises that were missing (found against a public exercise list), each with its own drawing, the right
// way to log it, a difficulty and a place in the Reference
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof exMode === 'function');
});

test('the thirteen added exercises are in their families, both catalogues, animated and logged the right way', async ({ page }) => {
  const r = await page.evaluate(() => { const want = { 'bb-glute-bridge': ['hip-thrust', 'bridge', 'standard'], 'chain-squat': ['squat', 'squat', 'standard'], 'banded-squat': ['squat', 'squat', 'standard'],
      'chain-bench': ['flat-bench-press', 'bench-press', 'standard'], 'banded-deadlift': ['deadlift', 'hinge', 'standard'], 'chain-deadlift': ['deadlift', 'hinge', 'standard'], 'db-thruster': ['crossfit-moves', 'thruster', 'standard'],
      'butterfly-sit-up': ['abs-dynamic', 'situp', 'bodyweight'], 'barbell-rollout': ['core-stability', 'rollout', 'bodyweight'], 'sled-drag-forward': ['conditioning', 'sled', 'distance'],
      'foam-lats': ['foam-rolling', 'smash', 'time'], 'foam-hamstrings': ['foam-rolling', 'smash', 'time'], 'foam-adductors': ['foam-rolling', 'smash', 'time'] };
    return Object.entries(want).map(([id, [fam, motion, mode]]) => { const i = [...VAR_INDEX.values()].find(x => x.variation.id === id), sp = rsRoutedSpec(id);
      return { id, ok: !!i && i.family.id === fam && !!sp && sp.motion === motion && exMode(i.variation.uuid).mode === mode && !!exercises.find(f => f.id === fam).variations.find(v => v.id === id) && !isSuppressedVar(i.variation.uuid), got: i ? [i.family.id, sp && sp.motion, exMode(i.variation.uuid).mode] : null }; }); });
  r.forEach(x => expect(x.ok, x.id + ' ' + JSON.stringify(x.got)).toBe(true));
});

test('the new drawings: a bar across the hips, a rollout on a loaded bar, a forward drag on a strap from the belt', async ({ page }) => {
  const r = await page.evaluate(() => { const props = id => { const sp = rsRoutedSpec(id), J = rsFrameAt(sp, 0.5); return (typeof sp.props === 'function' ? sp.props(J) : sp.props) || []; };
    const discs = p => p.filter(x => x[0] === 'disc' && x[2] >= 20).length, bands = p => p.filter(x => x[0] === 'cap' && x[5] === 'band').length;
    return { bridge: discs(props('bb-glute-bridge')), rollout: discs(props('barbell-rollout')), wheel: discs(props('ab-wheel')), drag: bands(props('sled-drag-forward')), back: bands(props('sled-drag')) }; });
  expect(r.bridge, 'two full-size plates on the bridge bar').toBe(2); expect(r.rollout).toBe(2); expect(r.wheel, 'the ab wheel keeps its small wheel').toBe(0);
  expect(r.drag, 'one strap, from the belt').toBe(1); expect(r.back, 'the backward drag keeps a strap to each hand').toBe(2);
});

test('the harness picture goes with the harness drag, the neck harness only with neck work', async ({ page }) => {
  const r = await page.evaluate(() => { const g = t0 => { const i = [...VAR_INDEX.values()].find(x => x.variation.title === t0); return gearForVar(i.variation.uuid); };
    return [g('Sled Drag (Forward, Harness)'), g('Neck Harness Extension'), g('Banded Harness Neck Flexion')]; });
  expect(r).toEqual(['sled-harness', 'neck-harness', 'neck-harness']);
});
