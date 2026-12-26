import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('feat 970 — loads are hugged, handles match the machine, ropes start and end where the text says', async ({ page }) => {
  const r = await page.evaluate(() => {
    const F = (id, s) => rsFrame(repStudioSpec(id), s), P = (id, s) => { const x = repStudioSpec(id); return (typeof x.props === 'function' ? x.props(F(id, s)) : x.props) || []; }, S = Array.from({ length: 41 }, (_, k) => k / 40);
    const elbow = id => { const a = F(id, 0.5).arms[0], d = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); return d(a.grip, a.sh); };
    const mts = [0, 1].map(s => F('mts-front-pulldown', s).arms[0].grip[2]), sled = S.map(s => Math.min(...P('br-sled-pull', s).filter(q => q[0] === 'box').map(q => q[1])));
    const ids = ['plate-pinch-grip', 'mts-front-pulldown', 'cuban-rotation-db', 'atlas-stone-load', 'burpee-pull-up', 'jackknife-pull-up', 'viking-press', 'slant-board-squat', 'br-star-jumps', 'br-split-squat-hip-toss', 'br-lateral-lunge-waves'];
    return { reach: ids.filter(id => !S.every(s => F(id, s).reach !== false)), pinch: repStudioSpec('plate-pinch-grip').uni, ball: repStudioSpec('sb-overhead-squat').ballR, wheel: Math.min(...S.map(() => elbow('plate-steering-wheel'))), mts: mts[0] - mts[1],
      sled: [sled[0] - sled[40], Math.max(...sled.slice(1).map((v, i) => v - sled[i]))], kneel: ['br-kneel-to-stand-circles', 'br-kneel-to-stand-waves'].map(id => F(id, 0).hip[1]), fat: ['fat-grip-ohp', 'fat-grip-hammer-curl', 'fat-grip-shrug', 'fat-grip-bb-row'].map(id => P(id, 0.5).filter(q => q[3] === 3.7).length),
      waves: repStudioSpec('br-double-waves-push-ups').phases.filter(p => p.label === 'Down').length };
  });
  expect(r.reach, 'every limb reaches').toEqual([]); expect(r.pinch, 'one hand pinches').toBe(true); expect(r.ball, 'a full-size ball').toBe(25); expect(r.wheel, 'straight arms on the plate').toBeGreaterThan(62); expect(r.mts, 'the levers bring the hands together').toBeGreaterThan(15);
  expect(r.sled[0], 'the sled comes closer').toBeGreaterThan(40); expect(r.sled[1], 'and never slides back').toBeLessThan(0.01); expect(r.kneel[0], 'the circles start on the knees').toBeLessThan(65); expect(r.kneel[1], 'the waves start standing').toBeGreaterThan(75);
  expect(r.fat, 'a sleeve under each hand').toEqual([2, 2, 2, 2]); expect(r.waves, 'three double waves').toBe(3);
});
