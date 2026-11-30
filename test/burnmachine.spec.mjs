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

test('feat 671 — the mace wrist levers tip the ball with the hand still; around-the-body carries the bell round in the hands', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const lever = id => { const s = sp(id), f = t => { const J = rsRigFrame(s, t); return { g: J.arms[0].grip, ball: s.props(J).find(q => q[0] === 'ball')[1], head: J.head }; }, a = f(0), b = f(1);
      return { motion: s.motion, still: Math.hypot(a.g[0] - b.g[0], a.g[1] - b.g[1]) < 0.5, tip: Math.hypot(a.ball[0] - b.ball[0], a.ball[1] - b.ball[1], a.ball[2] - b.ball[2]), clear: [a, b].every(q => Math.hypot(q.ball[0] - q.head[0], q.ball[1] - q.head[1], q.ball[2] - (q.head[2] || 0)) > RS.headR + 8) }; };
    const s = sp('yb-around-body'), gap = [0, 0.25, 0.5, 0.75].map(t => { const J = rsRigFrame(s, t), b = s.props(J)[0][1]; return Math.min(...J.arms.map(a => Math.hypot(a.grip[0] - b[0], a.grip[1] - b[1] - 8, a.grip[2] - b[2]))); });
    return { rev: lever('mace-reverse-lever'), rot: lever('mace-pronation-supination'), around: s.motion, gap }; });
  [r.rev, r.rot].forEach(l => { expect(l.motion).toBe('mace-wrist'); expect(l.still).toBe(true); expect(l.tip).toBeGreaterThan(25); expect(l.clear, 'the ball stays clear of the head').toBe(true); });
  expect(r.around).toBe('around-body'); r.gap.forEach(g => expect(g, 'a hand on the bell').toBeLessThan(8));
});
