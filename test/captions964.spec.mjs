import { test, expect } from '@playwright/test';
// feat 964 - the words beside the moving figure, the muscles it lights, and the set-up guides
test.beforeEach(async ({ page }) => { await page.goto('/gym-tracker.html', { waitUntil: 'load' }); await page.waitForFunction(() => typeof RS_SAY !== 'undefined' && VAR_INDEX.size > 0 && typeof repStudioSpec === 'function'); });
const films = `[...VAR_INDEX].filter(([u, i]) => !isSuppressedVar(u) && !i.variation._custom).map(([u, i]) => [i.variation.id, u, repStudioSpec(i.variation.id)]).filter(x => x[2])`;

test('every step says a whole sentence, in the style of the app', async ({ page }) => {
  const rows = await page.evaluate(`${films}.flatMap(([id, , s]) => s.phases.map(p => [id, p.label, p.cue]))`);
  expect(rows.length).toBeGreaterThan(9000);
  const rules = [/[—–→←~°!×]/, /\b\w+n['’]t\b|\b(it|that|there)['’]s\b/i, /\d\s?s\b/, /\b(DB|KB|BB|ROM|lockout)\b/], bad = rows.filter(([, l, c]) => !c || c.length > 112 || !/^["“]?[A-Z0-9]/.test(c) || !/[.?:]["”)]?$/.test(c) || rules.some(r => r.test(c)) || l === 'In the hole');
  expect(bad.slice(0, 20)).toEqual([]);
  const known = await page.evaluate(() => Object.keys(RS_SAY).filter(id => { const s = repStudioSpec(id); return !s || Object.keys(RS_SAY[id]).some(k => !s.phases[k]); })); expect(known).toEqual([]);
});

test('the figure lights only muscles of the exercise, the main one among them', async ({ page }) => {
  test.setTimeout(90000);
  const bad = await page.evaluate(`(() => { const out = []; ${films}.forEach(([id, u, s]) => { const c = muscleContribForVar(u, true); if (!c || s.face || s.hcu || RS_LIT[id]) return; const F = {}; Object.keys(c).forEach(k => { const n = RS_LIGHTS[k]; if (n && c[k] > 0) { const q = n.split('.')[0]; F[q] = (F[q] || 0) + c[k]; } }); if (!Object.keys(F).length) return;
    const lit = {}; s.phases.forEach(p => Object.entries(p.m).forEach(([k, v]) => { if (!k.includes('.')) lit[k] = Math.max(lit[k] || 0, v); })); const top = Object.keys(F).sort((a, b) => F[b] - F[a])[0]; Object.keys(lit).forEach(k => { if (lit[k] > 0.02 && !F[k]) out.push(id + ' lights ' + k); }); if (!((lit[top] || 0) >= 0.5)) out.push(id + ' keeps ' + top + ' dark'); }); return out; })()`);
  expect(bad).toEqual([]);
});

test('the arm that rests stays dark, and both arms of a two-arm lift are lit', async ({ page }) => {
  const r = await page.evaluate(() => { const q = id => rsIdle(repStudioSpec(id)); return { row: q('plate-single-arm-row').arms.filter(Boolean).length, curl: q('bb-curl').arms.filter(Boolean).length, squat: q('bb-back-squat').legs.filter(Boolean).length }; });
  expect(r).toEqual({ row: 1, curl: 0, squat: 0 });
});

test('set-up guides are precise, and the warnings are there', async ({ page }) => {
  const r = await page.evaluate(() => { const vague = [], warn = {}; for (const [u, i] of VAR_INDEX) { if (isSuppressedVar(u) || i.variation._custom) continue; const g = positionForVar(u); if (g && /as the exercise (says|asks)/i.test(JSON.stringify(g))) vague.push(i.variation.id); warn[i.variation.id] = (exVarDocs(u) || {}).warning || ''; }
    return { vague, none: 'cold-exposure protein-target stomach-vacuum-hold tripod-headstand bradford-press jefferson-curl skin-the-cat'.split(' ').filter(id => !warn[id]) }; });
  expect(r.vague).toEqual([]); expect(r.none).toEqual([]);
});

test('the step list: one row per step, large enough for a thumb, and the row that plays is marked', async ({ page }) => {
  const r = await page.evaluate(() => { const U = id => [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u))[0], out = {}; for (const id of ['conventional-dl', 'burpee']) { openMotionCarousel(U(id)); const el = document.querySelector('#motion-modal .rs'), P = [...el.querySelectorAll('.rs-ph')]; P[1].click(); const on = [...el.querySelectorAll('.rs-ph.active')]; const words = P.map(b => b.querySelector('span').textContent); out[id] = { n: P.length, steps: repStudioSpec(id).phases.length, tall: Math.min(...P.map(b => b.offsetHeight)), on: on.length === 1 && on[0] === P[1] && on[0].getAttribute('aria-current') === 'step', twice: words.some((w, i) => i && w === words[i - 1]), wide: el.scrollWidth <= el.clientWidth + 1 }; closeMotionCarousel(); } return out; });
  for (const id in r) { expect(r[id].tall, id).toBeGreaterThanOrEqual(43.5); expect(r[id].on, id).toBe(true); expect(r[id].twice, id).toBe(false); expect(r[id].wide, id).toBe(true); }
  expect(r['conventional-dl'].n).toBe(r['conventional-dl'].steps); expect(r.burpee.n).toBeLessThan(r.burpee.steps);
});

test('an exercise of your own with a strange id is left out, and its data stays', async ({ page }) => {
  const r = await page.evaluate(() => { const f = FAMILIES[0], bad = `x" onclick="1`; state.customVariations = [{ uuid: bad, famId: f.id, familyId: f.id, movementId: f.id, title: 'Odd' }]; applyCustomVariations(); return [VAR_INDEX.has(bad), state.customVariations.length]; });
  expect(r).toEqual([false, 1]);
});
