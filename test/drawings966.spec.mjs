// feat 966 — hands that hold the thing the way it is held: grip tools up close, wrists that bend, sandbags, maces and landmine bars.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('grip tools are drawn as close-ups of the hand, at every moment', async ({ page }) => {
  const bad = await page.evaluate(() => Object.keys(RS_ROUTE).filter(id => /^(claw-gripper|rice-|grip-ring-squeeze|finger-trainer|finger-curls)/.test(id)).filter(id => { const sp = repStudioSpec(id); if (sp.motion !== 'hand' || !sp.hcu) return true;
    for (let i = 0; i <= 10; i++) { const h = [].concat(sp.hcu(rsFrame(sp, i / 10))); if (!h.length || h.some(x => !x)) return true; } return false; }));
  expect(bad).toEqual([]);
});

test('sandbag, mace and landmine lifts keep every hand where it is meant to be', async ({ page }) => {
  const r = await page.evaluate(() => ['sbag-clean-press', 'sbag-ground-to-overhead', 'sbag-deadlift', 'mace-clean-press', 'mace-squat-press', 'mace-deadlift', 'landmine-clean', 'landmine-rdl', 'w-raise', 'trx-hip-hinge'].filter(id => { const sp = repStudioSpec(id); for (let i = 0; i <= 20; i++) if (!rsFrame(sp, i / 20).reach) return true; return false; }));
  expect(r).toEqual([]);
});

test('the landmine bar ends in the hands and stays on its anchor', async ({ page }) => {
  const r = await page.evaluate(() => ['landmine-rdl', 'landmine-clean'].map(id => { const sp = repStudioSpec(id); return Math.max(...Array.from({ length: 21 }, (_, i) => { const J = rsFrame(sp, i / 20), g = J.arms.map(a => a.grip || a.free), h = sp.uni ? g[0] : g[0].map((v, k) => (v + g[1][k]) / 2), c = sp.props(J).filter(p => p[0] === 'cap');
    const [a, b] = [c[0][1], c[c.length - 1][2]], ab = b.map((v, k) => v - a[k]), t = ab.reduce((s, v, k) => s + v * (h[k] - a[k]), 0) / ab.reduce((s, v) => s + v * v, 0); return Math.hypot(...h.map((v, k) => v - a[k] - ab[k] * t)); })); }));
  r.forEach(d => expect(d).toBeLessThan(2));
});

test('the W-raise lies face down, and the TRX hip hinge has straight arms', async ({ page }) => {
  const r = await page.evaluate(() => { const ang = a => { const p = a.grip || a.free, u = a.sh.map((v, i) => v - a.el[i]), w = p.map((v, i) => v - a.el[i]); return Math.acos(u.reduce((s, v, i) => s + v * w[i], 0) / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    return { w: rsPoseAt(repStudioSpec('w-raise'), 0).trunk, trx: Math.min(...Array.from({ length: 21 }, (_, i) => ang(rsFrame(repStudioSpec('trx-hip-hinge'), i / 20).arms[0]))) }; });
  expect(r.w).toBeLessThan(45); expect(r.trx).toBeGreaterThan(150);
});
