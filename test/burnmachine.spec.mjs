// feat 670 — the burn machine spins its handles hand over hand (chest, arms out, overhead); club and YBell flows use real movements
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 670 — burn machine hands circle opposite each other at three heights; placeholder lifts are routed to real movements', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const burn = ['burn-machine-rotation', 'burn-machine-extended', 'burn-machine-overhead'].map(id => { const s = sp(id), g = t => rsRigFrame(s, t).arms.map(a => a.grip);
      const a = g(0), b = g(0.5), c = g(0.25); return { motion: s.motion, h: a[0][1], swap: Math.abs(a[0][1] - b[1][1]) < 0.6 && Math.abs(a[0][0] - b[1][0]) < 0.6, moves: Math.hypot(a[0][0] - c[0][0], a[0][1] - c[0][1]) > 6, reach: rsRigFrame(s, 0.3).reach, frame: s.props(rsRigFrame(s, 0)).some(q => q[0] === 'disc') }; });
    return { burn, club: sp('indian-club-warmup').motion, yb: sp('yb-flow').motion }; });
  r.burn.forEach(b => { expect(b.motion).toBe('burn'); expect(b.swap, 'the hands are half a turn apart').toBe(true); expect(b.moves).toBe(true); expect(b.reach).toBe(true); expect(b.frame).toBe(true); });
  expect(r.burn[2].h).toBeGreaterThan(r.burn[1].h); expect(r.burn[1].h).toBeGreaterThan(r.burn[0].h);
  expect(r.club).toBe('mace'); expect(r.yb).toBe('oly');
});
