// feat 965 — drawings that were wrong: thrown things leave the hands, one-arm lifts use one arm, arms that should be straight are straight.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof repStudioSpec === 'function' && typeof rsFrame === 'function'); });

test('a thrown ball, bag or bell leaves the hands and is back in them for the next rep', async ({ page }) => {
  const bad = await page.evaluate(() => ['med-ball-rotational-throw', 'med-ball-lateral-toss', 'sbag-rotational-toss', 'sandbag-over-bar', 'med-ball-slam', 'med-ball-soccer-throw', 'med-ball-overhead-forward-throw',
    'sbag-over-shoulder-toss', 'sbag-over-bar-throw', 'kb-swing-toss', 'med-ball-scoop-toss', 'med-ball-overhead-back-toss'].filter(id => {
    const sp = repStudioSpec(id); if (!sp.flyAt) return true; let far = 0;
    for (let i = 0; i <= 200; i++) { const J = rsFrame(sp, i / 200); J.s = i / 200; const q = sp.flyAt(J); if (!q) continue; if (q.some(v => !Number.isFinite(v)) || q[1] < 5) return true;
      const g = J.arms.map(a => a.grip || a.free); far = Math.max(far, Math.min(...g.map(h => Math.hypot(h[0] - q[0], h[1] - q[1], h[2] - q[2])))); }
    const last = sp.phases[sp.phases.length - 1].to, first = sp.phases[0].from, P = s => JSON.stringify(rsFrame(sp, s).arms.map(a => (a.grip || a.free).map(v => Math.round(v))));
    return far < (id === 'kb-swing-toss' ? 8 : 40) || P(last) !== P(first); }));
  expect(bad).toEqual([]);
});

test('lifts with one weight are drawn with one working arm', async ({ page }) => {
  const bad = await page.evaluate(() => ['yb-arnold-press', 'yb-push-press', 'kb-tall-kneeling-press', 'yb-front-raise', 'yb-reverse-fly', 'yb-biceps-curl', 'club-curl', 'kb-curl', 'yb-hammer-curl', 'leaning-hammer-curl', 'kb-sots-press', 'yb-bent-row'].filter(id => !repStudioSpec(id).uni));
  expect(bad).toEqual([]);
});

test('arms and legs that the text calls straight are straight', async ({ page }) => {
  const r = await page.evaluate(() => { const ang = (a, b, c) => { const u = a.map((v, i) => v - b[i]), w = c.map((v, i) => v - b[i]), d = u.reduce((s, v, i) => s + v * w[i], 0); return Math.acos(d / Math.hypot(...u) / Math.hypot(...w)) * 180 / Math.PI; };
    const elbow = id => Math.min(...Array.from({ length: 21 }, (_, i) => { const a = rsFrame(repStudioSpec(id), i / 20).arms[0]; return ang(a.sh, a.el, a.grip || a.free); }));
    const knee = id => Math.min(...Array.from({ length: 21 }, (_, i) => { const l = rsFrame(repStudioSpec(id), i / 20).legs[0]; return ang(l.hip, l.knee, l.ankle); }));
    return { wheel: elbow('ab-wheel'), bar: elbow('barbell-rollout'), y: elbow('cable-y-raise'), scap: elbow('db-scaption'), tib: knee('tibialis-raise-wall') }; });
  for (const k of Object.keys(r)) expect(r[k], k).toBeGreaterThan(150);
});

test('chains and bands hang from the bar, and the pendulum squat has its own drawing', async ({ page }) => {
  const r = await page.evaluate(() => { const n = (id, m) => { const sp = repStudioSpec(id), c = s => (typeof sp.props === 'function' ? sp.props(rsFrame(sp, s)) : sp.props || []).filter(p => p.includes(m)).length; return [c(0), c(1)]; };
    return { chain: ['chain-squat', 'chain-bench', 'chain-deadlift'].map(id => n(id, 'iron')), band: ['banded-squat', 'banded-deadlift'].map(id => n(id, 'band')), pend: repStudioSpec('pendulum-squat').motion }; });
  r.chain.forEach(([lo, hi]) => { expect(hi).toBeGreaterThan(lo); expect(lo).toBeGreaterThan(5); });
  r.band.forEach(([a, b]) => { expect(a).toBe(2); expect(b).toBe(2); });
  expect(r.pend).toBe('pendulum-squat');
});

test('in a crunch the spine curls and the hips stay where they are', async ({ page }) => {
  const r = await page.evaluate(() => ['crunch', 'butterfly-crunch', 'frog-crunch', 'sb-crunch', 'sb-weighted-crunch', 'sb-decline-crunch'].map(id => { const sp = repStudioSpec(id), a = rsPoseAt(sp, 0), b = rsPoseAt(sp, 1); return { id, curl: (b.curl || 0) - (a.curl || 0), hips: Math.hypot(a.pelvis[0] - b.pelvis[0], a.pelvis[1] - b.pelvis[1]) }; }));
  r.forEach(x => { expect(x.curl, x.id).toBeGreaterThan(0.6); expect(x.hips, x.id).toBeLessThan(5); });
});
