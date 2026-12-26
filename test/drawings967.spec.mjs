import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('feat 967 — every changed film stays in reach, and its things do what the text says', async ({ page }) => {
  const r = await page.evaluate(() => {
    const ids = 'kb-juggling-flow kb-juggle-flip kb-alt-swing kb-clean-flip kb-biathlon kb-half-getup kb-bent-arm-getup kb-figure-8 kb-figure-8-hold kb-halo kb-monkey-king kb-man-maker yb-snatch yb-flow yb-grip-change-complex yb-burpee yb-single-arm-row yb-pike-push-up club-outside-cast club-inside-mill club-side-swing club-cross-swing club-booster mace-seated-twist mace-360-coiled mace-hand-switch mace-rainbow sbag-burpee plate-burpee-overhead plate-lunge-twist plate-single-arm-row power-twister-reverse-bend power-twister-behind-neck power-twister-wrist-bend sb-prone-ytw sb-seated-heel-raise wrestler-bridge reverse-hyper-machine tire-flip box-jump-over landmine-archer-row landmine-bear-hug-squat power-snatch hang-power-snatch muscle-snatch snatch-pull snatch-from-blocks squat-snatch'.split(' ');
    const F = (id, t) => rsFrame(repStudioSpec(id), t), P = (id, t) => { const s = repStudioSpec(id); return typeof s.props === 'function' ? s.props(rsFrame(s, t)) : s.props || []; };
    const miss = ids.filter(id => { for (let i = 0; i <= 50; i++) if (!F(id, i / 50).reach) return true; return false; });
    const gap = (id, t) => { const J = F(id, t), b = P(id, t).find(q => q[0] === 'ball')[1]; return Math.min(...J.arms.map(a => Math.hypot(...a.grip.map((v, k) => v - b[k])))); };
    let free = 0; for (let i = 0; i <= 200; i++) free = Math.max(free, gap('kb-juggle-flip', i / 200));
    const elbow = (id, t) => { const a = F(id, t).arms[0]; return Math.hypot(...a.grip.map((v, k) => v - a.sh[k])); }, jump = [0, 0.5].map(t => F('box-jump-over', t));
    return { miss, held: gap('kb-juggle-flip', 0), free, snatch: [0.24, 0.32, 0.56].map(t => elbow('power-snatch', t)), lying: F('wrestler-bridge', 0).hip[1], step: [1, 0.4].map(t => { const l = F('plate-lunge-twist', t).legs; return l[0].ankle[0] - l[1].ankle[0]; }),
      box: jump.map(J => { const w = J.xf || (q => q), s = w(J.hip.concat(0).slice(0, 3)), a = w([J.hip[0] + 10, J.hip[1], 0]); return [Math.sign(s[0]), Math.sign(a[0] - s[0])]; }), roller: P('reverse-hyper-machine', 1).some(q => q[0] === 'disc'), tire: P('tire-flip', 0).length, labels: repStudioSpec('kb-biathlon').phases.map(p => p.label) }; });
  expect(r.miss, 'no arm or leg out of reach').toEqual([]);
  expect(r.held, 'the bell in the hand at the bottom').toBeLessThan(14); expect(r.free, 'and floating free at the top').toBeGreaterThan(18);
  r.snatch.forEach(d => expect(d, 'long arms in the pull of the snatch').toBeGreaterThan(64));
  expect(r.lying, 'the bridge starts lying down').toBeLessThan(14); expect(Math.abs(r.step[0]), 'the plate lunge starts with the feet together').toBeLessThan(2); expect(r.step[1], 'and steps out').toBeGreaterThan(60);
  expect(r.box, 'the jump starts facing the box, and turns to face it again').toEqual([[-1, 1], [1, -1]]); expect(r.roller, 'weight on the reverse hyper').toBe(true); expect(r.tire, 'one round tire').toBe(18);
  expect(r.labels, 'the biathlon has both events').toEqual(expect.arrayContaining(['Dip', 'Snatch']));
});
