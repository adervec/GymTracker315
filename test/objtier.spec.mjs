// The 🌍 objective set tier: how a set ranks against the people who log that lift (Light / Average / Heavy / Elite /
// Inhuman), next to the history-relative overload tag. No gender or no bodyweight entry → no read at all.
// feat 889 — FACT-BASED: the brackets are population percentiles (StrengthLevel Novice 20th / Advanced 80th / Elite
// 95th, Inhuman ≈ 90% of the raw record), each family carries its own men's AND women's table, each variation its own
// force profile (k, how it is logged, the share of bodyweight it moves, a cap), bodyweight scales allometrically per
// tier and age by the McCulloch / Foster coefficients. Bodyweight lifts are graded on every rep. (Replaces the
// feat 428 / 438 / 503 / 508 flat factors.)
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof objectiveSetTier === 'function' && typeof TIER_VAR === 'object' && typeof openLogModal === 'function'
    && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

const seed = (page, gender, kg, dob) => page.evaluate(({ gender, kg, dob }) => {
  state.unit = 'kg';
  state.profile = { ...(state.profile || {}), gender, dob: dob || '' };
  state.bodyComp = kg ? [{ date: '2026-01-01T12:00:00.000Z', weightKg: kg, updatedAt: '2026-01-01T12:00:00.000Z' }] : [];
}, { gender, kg, dob });
const U = (page, id) => page.evaluate(id => { for (const [u, i] of VAR_INDEX) if (i.variation.id === id) return u; return null; }, id);

test('feat 428 — gating: no gender or no bodyweight → no objective read', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, '', 80);
  const noGender = await page.evaluate(v => objectiveSetTier(v, { w: 100, r: 3 }), v);
  await seed(page, 'male', 0);
  const noBw = await page.evaluate(v => objectiveSetTier(v, { w: 100, r: 3 }), v);
  await seed(page, 'male', 80);
  const ok = await page.evaluate(v => objectiveSetTier(v, { w: 100, r: 3 }), v);
  expect(noGender).toBeNull();
  expect(noBw).toBeNull();
  expect(ok && ok.key).toBeTruthy();
});

test('feat 889 — the brackets are StrengthLevel percentiles: an 80 kg man squats Average from ~100 kg, Elite from ~205 kg', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, 'male', 80);
  const r = await page.evaluate(v => {
    const F = objectiveTierFactors(v), T = TIER_FAMILY.squat;
    const at = (i, f) => objectiveSetTier(v, { w: F.cut[i] * 80 * f, r: 1 }).key;
    return { ref: T[0], same: F.cut.map((x, i) => Math.abs(x - T[1][i]) < 1e-9), kg: F.cut.map(x => Math.round(x * 80)),
      keys: [at(0, 0.98), at(0, 1.01), at(1, 1.01), at(2, 1.01), at(3, 1.01)] };
  }, v);
  expect(r.ref).toBe('bb-back-squat');
  expect(r.same).toEqual([true, true, true, true]);        // 80 kg, no age given: the family's own numbers, unscaled
  expect(r.kg[0]).toBeGreaterThan(90); expect(r.kg[0]).toBeLessThan(115);     // StrengthLevel Novice ≈ 101 kg
  expect(r.kg[1]).toBeGreaterThan(150); expect(r.kg[1]).toBeLessThan(185);    // Advanced ≈ 168 kg
  expect(r.kg[2]).toBeGreaterThan(190); expect(r.kg[2]).toBeLessThan(225);    // Elite ≈ 206 kg
  expect(r.kg[3]).toBeGreaterThan(r.kg[2] * 1.3);                             // Inhuman sits near the record, far above Elite
  expect(r.keys).toEqual(['light', 'average', 'heavy', 'elite', 'inhuman']);
});

test('feat 438 — loaded lifts: high-rep sets cannot inflate their way up a tier (reps capped at 12)', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, 'male', 80);
  const r = await page.evaluate(v => ({ at20: objectiveSetTier(v, { w: 120, r: 20 }), at12: objectiveSetTier(v, { w: 120, r: 12 }) }), v);
  expect(r.at20.ratio).toBe(r.at12.ratio);
});

test('feat 889 — bodyweight lifts are graded on every rep, on the share of bodyweight they move', async ({ page }) => {
  const push = await U(page, 'standard-push-up');
  await seed(page, 'male', 80);
  const r = await page.evaluate(v => {
    const F = objectiveTierFactors(v);
    return { bwf: F.bwf, log: F.log, r10: objectiveSetTier(v, { w: '', r: 10 }).key, r25: objectiveSetTier(v, { w: '', r: 25 }).key,
      r50: objectiveSetTier(v, { w: 0, r: 50 }).ratio, r40: objectiveSetTier(v, { w: 0, r: 40 }).ratio, vest: objectiveSetTier(v, { w: 20, r: 25 }).ratio, r25ratio: objectiveSetTier(v, { w: '', r: 25 }).ratio,
      repsAvg: Math.ceil(30 * (F.cut[0] / F.bwf - 1)) };
  }, push);
  expect(r.log).toBe('b');
  expect(r.bwf).toBeGreaterThan(0.6); expect(r.bwf).toBeLessThan(0.7);         // a push-up moves about 64% of bodyweight (Ebben 2011)
  expect(r.repsAvg).toBeGreaterThan(14); expect(r.repsAvg).toBeLessThan(26);   // StrengthLevel: a novice man does about 20
  expect(r.r10).toBe('light');
  expect(r.r25).toBe('average');
  expect(r.r50).toBeGreaterThan(r.r40);                                        // no 12-rep cap on a bodyweight set
  expect(r.vest).toBeGreaterThan(r.r25ratio);                                  // a vest adds its weight to the load moved
  const pull = await U(page, 'pull-up-pronated');
  const p = await page.evaluate(v => { const a = objectiveSetTier(v, { w: '', r: 8 }), b = objectiveSetTier(v, { w: -20, r: 8 }); return { a: a && a.ratio, b: b && b.ratio }; }, pull);
  expect(p.a).toBeGreaterThan(0);
  expect(p.b).toBeLessThan(p.a);                                               // an assisted set moves less
});

test('feat 889 — women have their own table; age shrinks the standard by the McCulloch coefficient', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, 'female', 60);
  const f = await page.evaluate(v => ({ cut: objectiveTierFactors(v).cut, T: TIER_FAMILY.squat[2] }), v);
  f.cut.forEach((x, i) => expect(Math.abs(x - f.T[i])).toBeLessThan(1e-9));
  await seed(page, 'male', 80, '1960-01-01');
  const old = await page.evaluate(v => ({ cut: objectiveTierFactors(v).cut, T: TIER_FAMILY.squat[1], age: ageFromDob('1960-01-01'), f: tierAgeFactor(ageFromDob('1960-01-01')) }), v);
  expect(old.f).toBeGreaterThan(0.6); expect(old.f).toBeLessThan(0.75);       // McCulloch ~1.5 at 66
  old.cut.forEach((x, i) => expect(Math.abs(x - old.T[i] * old.f)).toBeLessThan(1e-9));
  const teen = await page.evaluate(() => [tierAgeFactor(15), tierAgeFactor(30), tierAgeFactor(40), tierAgeFactor(80)]);
  expect(teen[0]).toBeLessThan(0.9); expect(teen[1]).toBe(1); expect(teen[2]).toBe(1); expect(teen[3]).toBeLessThan(teen[0]);
});

test('feat 889 — a heavier lifter needs a smaller multiple of bodyweight at Heavy and Elite; past the fitted range it stops scaling', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, 'male', 80);  const a = await page.evaluate(v => objectiveTierFactors(v).cut, v);
  await seed(page, 'male', 110); const b = await page.evaluate(v => objectiveTierFactors(v).cut, v);
  await seed(page, 'male', 140); const c = await page.evaluate(v => objectiveTierFactors(v).cut.map(x => x * 140), v);
  await seed(page, 'male', 170); const d = await page.evaluate(v => objectiveTierFactors(v).cut.map(x => x * 170), v);
  expect(b[1]).toBeLessThan(a[1]);
  expect(b[2]).toBeLessThan(a[2]);
  d.forEach((x, i) => expect(Math.abs(x - c[i])).toBeLessThan(1e-6));        // same kg standard as at 140 kg
});

test('feat 889 — each variation has its own force profile: front squat, dumbbells per hand, one-leg press, goblet cap', async ({ page }) => {
  await seed(page, 'male', 80);
  const r = await page.evaluate(() => {
    const u = id => { for (const [k, i] of VAR_INDEX) if (i.variation.id === id) return k; };
    const elite = id => { const F = objectiveTierFactors(u(id)); return F ? F.cut[2] * 80 : null; };
    const F = id => objectiveTierFactors(u(id));
    return { front: elite('front-squat') / elite('bb-back-squat'), db: elite('db-flat-bench') / elite('bb-flat-bench'), dbLog: F('db-flat-bench').log,
      oneLeg: elite('single-leg-press') / elite('standard-leg-press'), gobletTiers: F('goblet-squat').cut.length, legPressTiers: F('standard-leg-press').cut.length,
      none: objectiveTierFactors(u('couch-stretch')) };
  });
  expect(r.front).toBeGreaterThan(0.7); expect(r.front).toBeLessThan(0.9);    // a front squat is about 0.8 of a back squat
  expect(r.dbLog).toBe('h');
  expect(r.db).toBeGreaterThan(0.33); expect(r.db).toBeLessThan(0.48);        // one dumbbell ≈ 0.4 of the barbell bench
  expect(r.oneLeg).toBeGreaterThan(0.45); expect(r.oneLeg).toBeLessThan(0.65); // the bilateral deficit: one leg a bit over half
  expect(r.gobletTiers).toBe(3);                                               // the arms cap a goblet squat: no Inhuman
  expect(r.legPressTiers).toBe(3);                                             // a sled measures the machine, not you
  expect(r.none).toBeNull();                                                   // no standard → no chip, not a guess
});

test('feat 889 — a capped profile never reads Inhuman, however heavy', async ({ page }) => {
  await seed(page, 'male', 80);
  const r = await page.evaluate(() => {
    const out = {};
    for (const [u, i] of VAR_INDEX) { const F = objectiveTierFactors(u); if (F && F.cut.length === 3 && !out.id) { out.id = i.variation.id; out.key = objectiveSetTier(u, { w: F.log === 'b' ? 500 : 2000, r: 10 }).key; } }
    return out;
  });
  expect(r.id).toBeTruthy();
  expect(r.key).toBe('elite');
});

test('feat 889 — every profile resolves: its table exists, k > 0, a known logging style, bodyweight lifts carry their share', async ({ page }) => {
  const r = await page.evaluate(() => {
    const ids = new Set(); for (const [, i] of VAR_INDEX) ids.add(i.variation.id);
    const bad = [];
    for (const [id, v] of Object.entries(TIER_VAR)) {
      const fam = v[4] || (() => { for (const [, i] of VAR_INDEX) if (i.variation.id === id) return i.family.id; })();
      if (!ids.has(id)) bad.push(id + ' unknown');
      if (!TIER_FAMILY[fam]) bad.push(id + ' no table ' + fam);
      if (!(v[0] > 0)) bad.push(id + ' k');
      if (!'thsb'.includes(v[1]) || v[1].length !== 1) bad.push(id + ' log');
      if (v[1] === 'b' && !(v[2] > 0 && v[2] <= 1.2)) bad.push(id + ' bwf');
    }
    const fams = Object.entries(TIER_FAMILY).filter(([, F]) => !ids.has(F[0]) || F[1].slice(0, 3).some((x, i, a) => !(x > 0) || (i && x <= a[i - 1])) || F[2].slice(0, 3).some((x, i, a) => !(x > 0) || (i && x <= a[i - 1]))).map(([k]) => k);
    return { n: Object.keys(TIER_VAR).length, nf: Object.keys(TIER_FAMILY).length, bad, fams };
  });
  expect(r.n).toBeGreaterThan(300);
  expect(r.nf).toBeGreaterThan(20);
  expect(r.bad).toEqual([]);
  expect(r.fams).toEqual([]);
});

test('feat 428 — the log sheet renders the 🌍 chip, and drops it without biometrics', async ({ page }) => {
  const v = await U(page, 'bb-back-squat');
  await seed(page, 'male', 80);
  const withBio = await page.evaluate(v => {
    const F = objectiveTierFactors(v), w = Math.round(F.cut[0] * 80 * 1.08 / (1 + 5 / 30));   // 5 reps just over Average
    pending = { varUuid: v, subUuid: null, sets: [{ w, r: 5 }] };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; renderModal();
    const tag = document.querySelector('#trk-modal-body .set-obj-tag');
    return { has: !!tag, cls: tag ? tag.className : '', text: tag ? tag.textContent : '' };
  }, v);
  await seed(page, '', 80);
  const withoutBio = await page.evaluate(() => { renderModal(); return !!document.querySelector('#trk-modal-body .set-obj-tag'); });
  await page.evaluate(() => closeLogModal());
  expect(withBio.has).toBe(true);
  expect(withBio.cls).toContain('obj-average');
  expect(withBio.text).toContain('🌍 Average');
  expect(withoutBio).toBe(false);
});

test('feat 889 — every exercise has a difficulty judged on what it demands, not a default', async ({ page }) => {
  const r = await page.evaluate(() => {
    const c = { beg: 0, int: 0, adv: 0, exp: 0 }; let missing = 0, n = 0;
    for (const [, i] of VAR_INDEX) { n++; const d = difficultyOverrides[i.variation.id]; if (!d) missing++; else c[d]++; }
    return { c, missing, n, anchors: ['one-arm-pull-up', 'pistol-squat', 'standard-leg-press', 'bb-back-squat'].map(id => getDifficulty(id)) };
  });
  expect(r.missing).toBe(0);
  expect(r.c.int / r.n).toBeLessThan(0.6);                                     // no longer 90% "Intermediate" by default
  expect(r.c.beg).toBeGreaterThan(0); expect(r.c.adv).toBeGreaterThan(0); expect(r.c.exp).toBeGreaterThan(0);
  expect(r.anchors).toEqual(['exp', 'adv', 'beg', 'int']);
});
