import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('feat 968 — every redrawn film stays in reach, and moves the way its words say', async ({ page }) => {
  const r = await page.evaluate(() => {
    const ids = 'hanging-l-sit chest-to-bar-pull-up half-one-arm-pull-up trx-inverted-row trx-hamstring-stretch trx-thoracic-rotation trx-sprinter-start meadows-row helms-row sorensen-hold rickshaw-carry band-row dragon-crunch sicilian-crunch lateral-crawl pilates-teaser straddle-l-sit belly-roll cossack-squat cluster-sets squat-wall-sit-rounds spartan-uppercut jefferson-curl roc-it-leg-press overhead-triceps-stretch ms-classic-triceps-lat ms-bully-extension ms-banded-elbow-distraction standing-it-band-stretch cross-body-shoulder-stretch trx-lat-stretch shoulder-passthrough world-greatest-stretch ms-tke-voodoo a-skip shuttle-run boxing-weighted-shadow straight-arm-pulldown ski-erg stand-up-paddle burn-machine-overhead jr-criss-cross jr-freestyle br-power-slams br-pull-through br-knee-tuck-slam foam-lats ms-calf-smash pike-push-up tiger-bend-push-up finger-grip-push-up plyo-push-up-clap angled-bridge wall-walk-bridge-down roman-oblique-side-bend ms-jilly-gut-smash ms-global-gut-smash ms-super-plates taichi-brush-knee roc-it-leg-curl systema-breath-hold hyrox-doubles other-cardio didgeridoo-practice'.split(' ').filter(id => repStudioSpec(id));
    const F = (id, t) => rsFrame(repStudioSpec(id), t), P = (id, t) => { const s = repStudioSpec(id); return typeof s.props === 'function' ? s.props(rsFrame(s, t)) : s.props || []; };
    const miss = ids.filter(id => { for (let i = 0; i <= 20; i++) if (!F(id, i / 20).reach) return true; return false; });
    const far = ids.filter(id => [0, 0.5, 1].some(t => P(id, t).flat(3).some(v => typeof v === 'number' && (!isFinite(v) || Math.abs(v) > 400))));
    const arm = (id, t) => { const a = F(id, t).arms[0]; return Math.hypot(...a.grip.map((v, k) => v - a.sh[k])); };
    const el = F('ms-jilly-gut-smash', 0).arms[0].el[1], slam = F('br-power-slams', 0.5), air = F('a-skip', 0.4).legs.map(l => l.ankle[1]);
    return { n: ids.length, miss, far, el, pass: [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => arm('shoulder-passthrough', t)), jab: arm('boxing-weighted-shadow', 0), hip: slam.hip[1], air: Math.min(...air), pads: P('roc-it-leg-press', 0).length,
      partner: ['ms-super-plates', 'hyrox-doubles'].map(id => P(id, 0).some(q => q[0] === 'cap' && q[5] === 'partner')), face: !!repStudioSpec('didgeridoo-practice').face, wall: repStudioSpec('squat-wall-sit-rounds').phases.filter(p => p.label === 'Hold').length, breath: [0.12, 0.4, 0.9].map(t => rsPoseAt(repStudioSpec('systema-breath-hold'), t).breath || 0) }; });
  expect(r.n, 'the redrawn films exist').toBeGreaterThan(55);
  expect(r.miss, 'no arm or leg out of reach').toEqual([]); expect(r.far, 'no piece of gear drawn far outside the picture').toEqual([]);
  expect(r.el, 'the elbows rest on the floor').toBeLessThan(8); r.pass.forEach(d => expect(d, 'straight arms all the way over').toBeGreaterThan(65));
  expect(r.jab, 'a weighted punch stops short of a straight elbow').toBeLessThan(65); expect(r.hip, 'tall on the toes before the slam').toBeGreaterThan(98); expect(r.air, 'both feet leave the floor in the skip').toBeGreaterThan(14);
  expect(r.partner, 'the partner is there').toEqual([true, true]); expect(r.face, 'the didgeridoo shows the whole figure').toBe(false); expect(r.wall, 'one hold in the wall-sit round').toBe(1);
  expect(r.breath[0], 'breathing').toBeGreaterThan(0.5); expect(r.breath[1], 'holding').toBe(0); expect(r.breath[2], 'breathing again').toBeGreaterThan(0.5);
});
