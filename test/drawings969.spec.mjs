import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('feat 969 — a YBell is a YBell, hands rest where the text puts them, and the opening view shows what is held', async ({ page }) => {
  const r = await page.evaluate(() => {
    const F = (id, t) => rsFrame(repStudioSpec(id), t), reach = id => [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].every(t => F(id, t).reach !== false);
    const yb = FAMILIES.flatMap(f => f.variations).filter(v => /^yb-/.test(v.id)).map(v => repStudioSpec(v.id)).filter(Boolean), arms = Object.keys(RS_ARMS), hipGap = (id, i) => { const J = F(id, 0), g = J.arms[i].grip; return Math.hypot(g[0] - J.hip[0], g[1] - J.hip[1]); };
    const elbow = id => Math.max(...[0, 1].map(t => Math.max(...F(id, t).arms.map(a => a.el[1]))));
    return { yb: yb.length, flag: yb.every(s => s.ybell), miss: arms.filter(id => !reach(id)), n: arms.length, hip: ['face-pull-1arm', 'cuban-press-single-arm', 'side-bend'].map(id => hipGap(id, 1)), floor: ['reclined-butterfly', 'ball-squeeze', 'supported-bridge-rest'].map(elbow),
      yaw: ['goblet-squat', 'kb-deadlift', 'cable-golf-swing'].map(id => repStudioSpec(id).cam.eye.yaw), rows: ['t-bar-row', 'hook-bb-row', 'sbag-bent-row'].map(id => F(id, 0).torso), ez: !!repStudioSpec('cuban-press-ez').ezBar, bare: ['lateral-step-up', 'crossover-step-up', 'ffe-split-squat'].map(id => repStudioSpec(id).equip), horse: (J => J.hip[1] - J.legs[0].knee[1])(F('horse-stance', 0)) }; });
  expect(r.yb).toBeGreaterThan(35); expect(r.flag, 'every YBell film draws the YBell').toBe(true);
  expect(r.n).toBeGreaterThan(20); expect(r.miss, 'every arm set again stays in reach').toEqual([]);
  r.hip.forEach(d => expect(d, 'the free hand is on the hip').toBeLessThan(12)); r.floor.forEach(y => expect(y, 'the elbows lie on the floor').toBeLessThan(13));
  r.yaw.forEach(y => expect(y, 'seen from the front').toBeLessThan(-30)); r.rows.forEach(t => expect(Math.abs(t - 44), 'rows lean about 45 degrees').toBeLessThan(6));
  expect(r.ez, 'a short bent bar').toBe(true); expect(r.bare, 'no weights the text does not name').toEqual(['none', 'none', 'none']); expect(Math.abs(r.horse), 'thighs close to level').toBeLessThan(12);
});
