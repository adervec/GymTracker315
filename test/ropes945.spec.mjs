// feat 945 — everything done with a battle rope, and with the tire flip machine (the hinged half tire): each has its own
// catalogue entry and its own drawing, the ropes are logged as timed sets, and the machine flips over and back.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0 && typeof GEAR !== 'undefined');
});

test('feat 945 — 123 rope drills and 9 machine exercises, each drawn as itself: every frame within reach, the hands on the rope', async ({ page }) => {
  test.slow();
  const r = await page.evaluate(() => { const fam = id => FAMILIES.find(f => f.id === id), rope = fam('battle-rope-work'), tire = fam('tire-flip-machine'), bad = [];
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
    [...rope.variations, ...tire.variations].forEach(v => { _rsRouted.delete(v.id); const sp = rsRoutedSpec(v.id);
      if (!sp || sp.motion !== (v.id.startsWith('br-') ? 'battle-rope' : 'tire-machine')) { bad.push(v.id + ' drawn as ' + (sp && sp.motion)); return; }
      for (let k = 0; k <= 20; k++) { const J = rsFrame(sp, k / 20), X = J.xf || (q => q);
        if (J.reach === false) { bad.push(v.id + ' out of reach at ' + k / 20); break; }
        if (/NaN|null/.test(JSON.stringify([J.arms.map(a => a.grip), J.legs.map(l => l.ankle)]))) { bad.push(v.id + ' NaN at ' + k / 20); break; }
        const pr = typeof sp.props === 'function' ? sp.props(J) : sp.props || []; if (/NaN/.test(JSON.stringify(pr))) { bad.push(v.id + ' prop NaN'); break; }
        if (v.id !== 'br-side-plank-waves') { const toe = Math.min(...J.legs.map(l => X(l.ankle)[1] + (l.fd ? l.fd[1] * 17 : 0))); if (toe < -3) { bad.push(v.id + ' toes through the floor at ' + k / 20 + ' (' + toe.toFixed(1) + ')'); break; } }   /* a pitched foot whose ankle is on the floor */
        if (v.id.startsWith('br-') && !/feet|foot|kick|burpee|tuck|up-downs|push-ups/.test(v.id)) {   /* some piece of rope ends at a hand (not on the floor beside it) */
          const hands = J.arms.map(a => X(a.grip)), caps = pr.filter(p => p[0] === 'cap' && p[5] === 'wood');
          if (!hands.some(h => caps.some(c => d(c[1], h) < 3 || d(c[2], h) < 3))) { bad.push(v.id + ' no rope in the hands at ' + k / 20); break; } } } });
    return { rope: rope.variations.length, tire: tire.variations.length, bad, mega: [rope.mega, rope.sub, tire.mega] }; });
  expect(r.rope).toBe(123); expect(r.tire).toBe(9);
  expect(r.mega).toEqual(['cardio', 'conditioning', 'full']);
  expect(r.bad).toEqual([]);
});

test('feat 945 — the rope drills are timed sets with no load (not a cardio bout); the machine is weight and reps; each shows its equipment', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => [...VAR_INDEX.values()].find(i => i.variation.id === id).variation.uuid;
    return { rope: ['br-double-waves', 'br-squat-to-press', 'br-chest-pull'].map(id => [exMode(u(id)).mode, exMode(u(id)).load, isCardioVar(u(id)), gearForVar(u(id))]),
      tire: ['tfm-flip', 'tfm-deadlift'].map(id => [exMode(u(id)).mode, gearForVar(u(id))]), old: gearForVar(u('battle-ropes')),
      gear: ['battle-rope', 'm-tire-flip'].map(id => [GEAR[id].floor, gearExercises(id).length]) }; });
  r.rope.forEach(x => expect(x).toEqual(['time', 'none', false, 'battle-rope']));
  r.tire.forEach(x => expect(x).toEqual(['standard', 'm-tire-flip']));
  expect(r.old, 'the old alternating waves show the rope too').toBe('battle-rope');
  expect(r.gear[0][1]).toBeGreaterThanOrEqual(124); expect(r.gear[1]).toEqual([true, 21]);
});

test('feat 945 — the rope moves the way each drill says: waves up and down, snakes side to side, slams from overhead, pulls taut, the burpee drops the ropes', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const ropeAt = (id, s) => { const S = sp(id), J = rsFrame(S, s), pr = S.props(J).filter(p => p[0] === 'cap' && p[5] === 'wood'); return pr; };
    const spread = (id, c) => { let lo = 1e9, hi = -1e9; [0.1, 0.35, 0.6, 0.85].forEach(s => ropeAt(id, s).slice(4, 12).forEach(p => { lo = Math.min(lo, p[1][c]); hi = Math.max(hi, p[1][c]); })); return hi - lo; };
    const hand = (id, s, i) => { const S = sp(id), J = rsFrame(S, s); return (J.xf || (q => q))(J.arms[i || 0].grip); };
    const slamTop = Math.max(...[0, 0.2, 0.4, 0.5].map(s => hand('br-power-slams', s)[1])), waveTop = Math.max(...[0, 0.25, 0.5, 0.75].map(s => hand('br-double-waves', s)[1]));
    const pull = ropeAt('br-chest-pull', 0.2), burpee = sp('br-burpee-slams'), bj = rsFrame(burpee, 0.75);
    return { waveY: spread('br-double-waves', 1), snakeZ: spread('br-lateral-waves', 2), slamTop, waveTop, pullFlat: Math.max(...pull.slice(0, 1).map(p => Math.abs(p[1][1] - p[2][1]) / Math.max(1, Math.hypot(p[2][0] - p[1][0], p[2][2] - p[1][2])))),
      burpeeHands: bj.arms.map(a => a.grip[1]), burpeeRope: Math.max(...burpee.props(bj).filter(p => p[0] === 'cap' && p[5] === 'wood').map(p => p[1][1])),
      partner: sp('br-partner-tsunami-waves').props(rsFrame(sp('br-partner-tsunami-waves'), 0.3)).filter(p => p[5] === 'partner').length };
  });
  expect(r.waveY, 'waves travel up and down the rope').toBeGreaterThan(12);
  expect(r.snakeZ, 'snakes travel side to side').toBeGreaterThan(14);
  expect(r.slamTop - r.waveTop, 'a slam starts overhead').toBeGreaterThan(40);
  expect(r.pullFlat, 'a pulled rope is straight').toBeLessThan(0.7);
  r.burpeeHands.forEach(y => expect(y, 'hands on the floor in the burpee').toBeLessThan(8));
  expect(r.burpeeRope, 'the ropes lie on the floor meanwhile').toBeLessThan(6);
  expect(r.partner, 'the partner holds the far end').toBeGreaterThan(5);
});

test('feat 945 — the tire flip machine: the half tire swings over on its hinge onto the far bumpers and comes back from the far side', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const tireX = (S, s) => { const J = rsFrame(S, s), caps = S.props(J).filter(p => p[0] === 'cap' && p[5] === 'iron'); return caps.reduce((a, p) => a + p[1][0], 0) / caps.length; };
    const f = sp('tfm-flip'), hip = s => { const J = rsFrame(f, s); return (J.xf || (q => q))(J.hip)[0]; };
    const lift = s => { const J = rsFrame(f, s); return J.arms.map(a => (J.xf || (q => q))(a.grip)); };
    const pp = sp('tfm-partner-push-press'), dl = sp('tfm-deadlift');
    return { near: tireX(f, 0), far: tireX(f, 0.45), back: tireX(f, 0.95), hipNear: hip(0), hipFar: hip(0.5), hands0: lift(0).map(h => h[1]), hands2: lift(0.2).map(h => h[1]),
      dlFar: Math.max(...[0, 0.25, 0.5, 0.75].map(s => tireX(dl, s))), ppPartner: pp.props(rsFrame(pp, 0.2)).filter(p => p[5] === 'partner').length,
      pfPartner: sp('tfm-partner-flip').props(rsFrame(sp('tfm-partner-flip'), 0.6)).filter(p => p[5] === 'partner').length, phases: f.phases.map(p => p.label) }; });
  expect(r.near, 'lying toward the lifter').toBeLessThan(80); expect(r.far, 'flipped onto the far bumpers').toBeGreaterThan(120); expect(r.back, 'and flipped back').toBeLessThan(80);
  expect(r.hipNear).toBeLessThan(40); expect(r.hipFar, 'the lifter walked round to the far side').toBeGreaterThan(160);
  r.hands0.forEach(y => expect(y, 'hands under the tread at the set').toBeLessThan(15)); r.hands2.forEach(y => expect(y, 'the edge comes up with the hands').toBeGreaterThan(30));
  expect(r.dlFar, 'the deadlift never flips it').toBeLessThan(90);
  expect(r.ppPartner).toBeGreaterThan(5); expect(r.pfPartner).toBeGreaterThan(5);
  expect(r.phases).toEqual(expect.arrayContaining(['Set', 'Drive', 'Push', 'Over', 'Walk round']));
});

test('feat 945 — each drill runs at the pace it is done: no joint jumps in a frame, a jump takes a second or more and leaves the floor, a straight leg stays straight', async ({ page }) => {
  test.slow();
  const r = await page.evaluate(() => { const ids = FAMILIES.filter(f => ['battle-rope-work', 'tire-flip-machine'].includes(f.id)).flatMap(f => f.variations.map(v => v.id)), jumps = [], sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); };
    const pts = J => { const x = J.xf || (q => q), o = {}; J.legs.forEach((l, i) => { o['knee' + i] = x(l.knee); o['ankle' + i] = x(l.ankle); o['hip' + i] = x(l.hip); }); J.arms.forEach((a, i) => { o['grip' + i] = x(a.grip); o['el' + i] = x(a.el || a.grip); }); return o; };
    const far = (a, b) => { let m = 0, w = ''; Object.keys(a).forEach(k => { const e = Math.hypot(a[k][0] - b[k][0], a[k][1] - b[k][1], (a[k][2] || 0) - (b[k][2] || 0)); if (e > m) { m = e; w = k; } }); return [m, w]; };
    ids.forEach(id => { const S = sp(id), T = Math.min(rsTotal(S), 24), N = Math.round(T * 60); let prev = pts(rsFrameAt(S, 0)); for (let i = 1; i <= N; i++) { const q = pts(rsFrameAt(S, i / 60)), e = far(q, prev); if (e[0] > 17) { jumps.push(id + ' ' + e[1] + ' ' + e[0].toFixed(0) + ' cm at ' + (i / 60).toFixed(2) + ' s'); break; } prev = q; } });
    const air = ['br-jump-squat-waves', 'br-jumping-lunge-waves', 'br-star-jumps', 'br-jumping-slams', 'br-bunny-hop-slams', 'br-hop-waves', 'br-180-jumps', 'br-jumping-grappler-throw', 'br-split-squat-hip-toss'].map(id => { const S = sp(id), T = rsTotal(S); let n = 0, top = 0; for (let k = 0; k < T * 60; k++) { const y = Math.min(...rsFrameAt(S, k / 60).legs.map(l => l.ankle[1] + l.fd[1] * 20)); if (y > 4) n++; top = Math.max(top, y); } return [id, T, n / 60, top]; });
    const straight = ['br-lateral-lunge-waves', 'br-cossack-squat-waves'].map(id => { const S = sp(id); let worst = 180; for (let k = 0; k <= 60; k++) { const J = rsFrame(S, k / 60), ang = l => { const a = [0, 1, 2].map(i => l.hip[i] - l.knee[i]), b = [0, 1, 2].map(i => l.ankle[i] - l.knee[i]); return Math.acos((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b)) * 57.3; }; worst = Math.min(worst, Math.max(...J.legs.map(ang))); } return worst; });
    const bench = (() => { const S = sp('br-step-up-waves'); let into = 0; for (let k = 0; k <= 200; k++) rsFrame(S, k / 200).legs.forEach(l => { const tx = l.ankle[0] + l.fd[0] * 20, ty = l.ankle[1] + l.fd[1] * 20 - 5; if (tx > 18 && l.ankle[0] < 50 && ty < 26) into++; }); return into; })();
    const mk = o => RS_MOTIONS['battle-rope']('none', o), hipY = o => rsFrame(mk(o), 0).hip[1];
    return { jumps, air, straight, bench, custom: [hipY({}), hipY({ kneel: 1 }), hipY({ kneel: 'half' }), hipY({ seat: 1 })], throwLeads: (() => { const S = sp('br-grappler-throw'), q = rsPoseAt(S, 0.25); return q.yaw; })() }; });
  expect(r.jumps).toEqual([]);
  r.air.forEach(([id, T, up, top]) => { expect(T, id + ' loop').toBeGreaterThan(1.5); expect(up, id + ' time in the air').toBeGreaterThan(0.2); expect(top, id + ' height').toBeGreaterThan(6); });
  r.straight.forEach(a => expect(a, 'the straight leg').toBeGreaterThan(160));
  expect(r.bench, 'no foot goes through the bench').toBe(0);
  expect(r.throwLeads, 'the hips are past the middle before the hands are').toBeLessThan(-3);
  const [st, kn, hk, se] = r.custom; expect(kn, 'your own "kneeling battle ropes" kneel').toBeLessThan(st - 20); expect(hk).toBeLessThan(st - 20); expect(se).toBeLessThan(kn - 20);
});
