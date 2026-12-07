// feat 509 — a 🌍 Tiers slide in the tips carousel: what Light / Average / Heavy / Elite / Inhuman would take
// for THIS exercise, in your units, for your bodyweight / gender / age. The scaling was factored out of
// objectiveSetTier into objectiveTierFactors so the slide and the per-set chip can never disagree.
// feat 889 — the cutoffs are now fact-based (objtier.spec.mjs); a bodyweight lift shows reps at bodyweight and
// the load to add for 5, and the slide says what the brackets mean.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof tiersSlideHtml === 'function' && typeof objectiveTierFactors === 'function'
    && typeof objectiveSetTier === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0,
  null, { timeout: 15000 });
});

const bio = (page, gender, kg) => page.evaluate(({ gender, kg }) => {
  state.unit = 'kg';
  state.profile = { ...(state.profile || {}), gender, dob: '' };
  state.bodyComp = kg ? [{ date: '2026-01-01T12:00:00.000Z', weightKg: kg, updatedAt: '2026-01-01T12:00:00.000Z' }] : [];
}, { gender, kg });

const squat = (page) => page.evaluate(() => {
  for (const [u, i] of VAR_INDEX) if (i.family.id === 'squat' && i.variation.id === 'bb-back-squat') return u;
});

test('feat 509 — the slide shows every tier as a 1-rep and 5-rep load, from the real cutoffs', async ({ page }) => {
  const v = await squat(page);
  await bio(page, 'male', 100);
  const r = await page.evaluate((v) => {
    state.sessions = [];
    const box = document.createElement('div'); box.innerHTML = tiersSlideHtml(v, null);
    const rows = [...box.querySelectorAll('.tiers-row')].map(tr => [...tr.children].map(td => td.textContent.trim()));
    const snap = x => String(Math.round(x / 2.5) * 2.5);
    return { rows, want: objectiveTierFactors(v).cut.map(x => snap(x * 100)), text: box.textContent };
  }, v);
  // the 1-rep load is the shared cutoff × your bodyweight, snapped to 2.5 kg
  expect(r.rows.map(x => x[0])).toEqual(['Light', 'Average', 'Heavy', 'Elite', 'Inhuman']);
  expect(r.rows[0][1]).toBe('below Average');
  expect(r.rows.slice(1).map(x => x[1])).toEqual(r.want);
  expect(r.text).toMatch(/Average is stronger than 20%.*Heavy 80%.*Elite 95%/);   // feat 889 — the brackets say what they mean
  // 5 reps of a lighter load reach the same e1RM (Epley), snapped to plates
  expect(+r.rows[1][2]).toBeLessThan(+r.rows[1][1]);
});

test('feat 509 — the slide and the per-set chip agree on every boundary', async ({ page }) => {
  const v = await squat(page);
  await bio(page, 'female', 63);   // a non-trivial factor (women's table, 63 kg off the 60 kg reference) to exercise the shared scaling
  const r = await page.evaluate((v) => {
    const box = document.createElement('div'); box.innerHTML = tiersSlideHtml(v, null);
    const shown = [...box.querySelectorAll('.tiers-row')].slice(1).map(tr => ({
      label: tr.children[0].textContent.trim(), one: +tr.children[1].textContent }));
    // a 1-rep set at the slide's printed load must read at least that tier on the chip
    return shown.map(s => ({ label: s.label, chip: objectiveSetTier(v, { w: s.one + 2.5, r: 1 }).label }));
  }, v);
  r.forEach(x => expect(x.chip, 'just above the printed ' + x.label + ' load').toBe(x.label));
});

test('feat 509 — a capped family shows no Inhuman row and says why', async ({ page }) => {
  await bio(page, 'male', 80);
  const r = await page.evaluate(() => {
    let v = null;
    for (const [u, i] of VAR_INDEX) if (i.family.id === 'leg-press' && exMode(u).mode === 'standard') { v = u; break; }
    const box = document.createElement('div'); box.innerHTML = tiersSlideHtml(v, null);
    return { labels: [...box.querySelectorAll('.tiers-row')].map(tr => tr.children[0].textContent.trim()),
      note: box.textContent };
  });
  expect(r.labels).toEqual(['Light', 'Average', 'Heavy', 'Elite']);
  expect(r.note).toMatch(/No Inhuman tier/);
});

test('feat 509 — your best set is marked on its tier', async ({ page }) => {
  const v = await squat(page);
  await bio(page, 'male', 100);
  const r = await page.evaluate((v) => {
    const F = objectiveTierFactors(v), w = Math.round(F.cut[2] * 100 * 1.03 / (1 + 5 / 30));   // 5 reps just over the Elite line
    state.sessions = [{ id: 'h', date: new Date(Date.now() - 86400000).toISOString(),
      exercises: [{ varUuid: v, subUuid: null, sets: [{ w, r: 5 }], topSet: { w, r: 5 } }] }];
    const box = document.createElement('div'); box.innerHTML = tiersSlideHtml(v, null);
    return { mine: [...box.querySelectorAll('.tiers-row.mine')].map(tr => tr.children[0].textContent.trim()),
      you: (box.querySelector('.tiers-you') || {}).textContent || '' };
  }, v);
  expect(r.mine).toEqual(['Elite']);
  expect(r.you).toMatch(/Your best.*Elite/);
});

test('feat 509 — without biometrics the slide asks for the missing one instead of guessing', async ({ page }) => {
  const v = await squat(page);
  await bio(page, '', 100);
  const noGender = await page.evaluate((v) => tiersSlideHtml(v, null), v);
  await bio(page, 'male', 0);
  const noBw = await page.evaluate((v) => tiersSlideHtml(v, null), v);
  expect(noGender).toMatch(/Add your gender/);
  expect(noBw).toMatch(/Add your bodyweight/);
});

test('feat 509 — Tiers is a real carousel tab on the sheet', async ({ page }) => {
  const v = await squat(page);
  await bio(page, 'male', 100);
  const r = await page.evaluate((v) => {
    pending = { varUuid: v, subUuid: null, sets: [{ w: '', r: '' }] };
    openLogModal(); modalState.showPicker = false; modalState.isEditing = false; modalState.exCarousel = 'tiers';
    renderModal();
    const sec = document.getElementById('trk-tips-section');
    const slide = sec.querySelector('[data-excar-slide="tiers"]');
    const row = sec.querySelector('.excar-tabs');
    const tops = [...row.querySelectorAll('.excar-tab')].map(b => Math.round(b.getBoundingClientRect().top));
    return { tab: !!sec.querySelector('.excar-tab[data-excar="tiers"]'), shown: slide && !slide.hidden,
      hasTable: !!(slide && slide.querySelector('.tiers-tbl')),
      oneRow: new Set(tops).size === 1, n: tops.length };
  }, v);
  expect(r.n).toBe(8); // feat 608 — 🌌 Map
  expect(r.oneRow, 'eight tabs still sit on one row (feat 608 tightened the spacing)').toBe(true);
  expect(r.tab).toBe(true);
  expect(r.shown).toBe(true);
  expect(r.hasTable).toBe(true);
});

test('feat 889 — a bodyweight lift shows the reps at bodyweight and the load to add for 5', async ({ page }) => {
  await bio(page, 'male', 80);
  const r = await page.evaluate(() => {
    let v = null; for (const [u, i] of VAR_INDEX) if (i.variation.id === 'standard-push-up') v = u;
    state.sessions = [];
    const box = document.createElement('div'); box.innerHTML = tiersSlideHtml(v, null);
    const head = [...box.querySelectorAll('.tiers-tbl th')].map(th => th.textContent.trim());
    const rows = [...box.querySelectorAll('.tiers-row')].map(tr => [...tr.children].map(td => td.textContent.trim()));
    const F = objectiveTierFactors(v), chipAt = n => objectiveSetTier(v, { w: '', r: n }).label;
    return { head, rows, avgReps: +rows[1][1], chipAtAvg: chipAt(+rows[1][1]), chipBelow: chipAt(+rows[1][1] - 1), add5: rows[2][2], text: box.textContent, bwf: F.bwf };
  });
  expect(r.head).toEqual(['Tier', 'Reps at bodyweight', 'Added for 5']);
  expect(r.avgReps).toBeGreaterThan(14); expect(r.avgReps).toBeLessThan(26);
  expect(r.chipAtAvg).toBe('Average');                 // the printed reps reach the tier on the chip
  expect(r.chipBelow).toBe('Light');
  expect(r.add5).toMatch(/^\+\d/);
  expect(r.text).toMatch(/moves about \d+% of your bodyweight/);
});
