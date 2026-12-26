import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('feat 971 — gloves, both legs kick, the fist tilts with the mace, the strap winds in, the hips and hands reach the floor', async ({ page }) => {
  const r = await page.evaluate(() => {
    const F = (id, s) => rsFrame(repStudioSpec(id), s), P = (id, s) => { const x = repStudioSpec(id); return (typeof x.props === 'function' ? x.props(F(id, s)) : x.props) || []; }, S = Array.from({ length: 41 }, (_, k) => k / 40);
    const ids = ['boxing-heavy-bag', 'boxing-kick-rounds', 'sb-prone-cobra', 'sb-lateral-stretch', 'systema-fluid-flow', 'trx-single-arm-chest-press', 'trx-press-rotation', 'trx-clock-press', 'single-leg-wall-sit', 'freemotion-preacher-curl-1arm', 'power-twister-behind-back', 'plate-deadlift', 'rope-climb'];
    const gloves = id => P(id, 0.5).filter(q => q[0] === 'cap' && q[5] === 'p25').length, kick = s => F('boxing-kick-rounds', s).legs.map(l => l.ankle[1]);
    const tilt = id => { const x = repStudioSpec(id), T = [0, 1].map(s => { const J = rsFrame(x, s), a = J.arms[0]; return rsHandFrame(x, J, a, 0, a.el).T; }); return Math.acos(T[0][0] * T[1][0] + T[0][1] * T[1][1] + T[0][2] * T[1][2]) * 180 / Math.PI; };
    const strap = s => { const c = P('wr-cable', s).find(q => q[5] === 'canvas'); return Math.hypot(c[1][0] - c[2][0], c[1][1] - c[2][1]); };
    return { reach: ids.filter(id => !S.every(s => F(id, s).reach !== false)), gloves: ['boxing-heavy-bag', 'boxing-pad-work', 'boxing-kick-rounds'].map(gloves), kick: [kick(0), kick(1)], tilt: ['mace-front-lever-raise', 'mace-side-lever-raise', 'mace-reverse-lever'].map(tilt),
      strap: strap(0) - strap(1), hips: F('trx-hip-press', 0).hip[1], crush: [repStudioSpec('gripper-crush').motion, !!repStudioSpec('gripper-crush').hcu], wall: F('single-leg-wall-sit', 1).legs.map(l => l.ankle[1]), iso: repStudioSpec('wr-iso-hold').phases.map(p => p.label), plates: P('roman-reverse-hyper', 1).filter(q => q[0] === 'disc').length };
  });
  expect(r.reach, 'every limb reaches').toEqual([]); expect(r.gloves, 'a glove on each hand').toEqual([2, 2, 2]);
  expect(r.kick[0][0], 'the front leg kicks').toBeGreaterThan(80); expect(r.kick[0][1]).toBeLessThan(15); expect(r.kick[1][1], 'then the back leg').toBeGreaterThan(70); expect(r.kick[1][0]).toBeLessThan(15);
  r.tilt.forEach(d => expect(d, 'the fist tilts').toBeGreaterThan(30)); expect(r.strap, 'the strap winds in').toBeGreaterThan(20); expect(r.hips, 'the hips stay off the floor').toBeGreaterThan(14);
  expect(r.crush).toEqual(['hand', true]); expect(Math.abs(r.wall[0] - r.wall[1]), 'one foot is up').toBeGreaterThan(20); expect(r.iso).toContain('Roll to the top'); expect(r.plates, 'no weights on a Roman chair').toBe(0);
});
