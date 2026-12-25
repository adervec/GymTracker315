// feat 954 — all things psoas, all things Kegel: the exercises that were missing, what they credit, how a search finds them, a round of
// squeezes on a clock that is saved as one set, their drawings, two ready-made sessions and the words in the glossary.
import { test, expect } from '@playwright/test';

const PSOAS = ['kb-hip-march', 'lying-kb-hip-flexion', 'reverse-squat', 'garhammer-raise', 'straight-leg-raise', 'seated-leg-lift-over', 'standing-psoas-hold', 'banded-standing-march', 'multi-hip-flexion', 'wall-knee-drive', 'hand-knee-iso-press'];
const LOOSE = ['constructive-rest', 'edge-of-bed-psoas-stretch', 'supported-bridge-rest', 'lunge-side-bend-stretch', 'standing-hip-flexor-stretch', 'knee-sways', 'psoas-release-tool'];
const FLOOR = ['kegel-elevator', 'pelvic-floor-breathing', 'kegel-long-hold', 'kegel-seated', 'kegel-standing', 'kegel-bridge', 'kegel-squat', 'kegel-heel-slide', 'pelvic-floor-weights', 'kegel-biofeedback', 'hypopressive-breath'];
const ALL = PSOAS.concat(LOOSE, ['pelvic-tilt'], FLOOR, ['reverse-kegel']);

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof hiitFinish === 'function' && typeof difficultyOverrides !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('each one is there with its text, its level, its credit and a drawing of its own', async ({ page }) => {
  const r = await page.evaluate(({ ALL, PSOAS, FLOOR }) => {
    const bad = [], uid = {}, sig = new Map(); VAR_INDEX.forEach((i, u) => { uid[i.variation.id] = u; });
    ALL.forEach(id => { const u = uid[id], i = u && VAR_INDEX.get(u); if (!i) { bad.push(id + ': missing'); return; } const v = EXTRA_VARIATIONS.find(x => x.id === id), c = muscleContribForVar(u) || {};
      if (!(v.cue && v.setup.length > 1 && v.movement.length > 1 && v.mistakes.length > 1 && Object.keys(v.programming).length && (!v.tip || v.tip.length > 20))) bad.push(id + ': text');
      if (/—|undefined/.test([v.title, v.best, v.cue, v.tip, v.warning].concat(v.setup, v.movement, v.mistakes).join(' '))) bad.push(id + ': wording');
      if (!difficultyOverrides[id]) bad.push(id + ': level');
      if (PSOAS.includes(id) && !(c['hip-flexors'] >= 0.35)) bad.push(id + ': hip flexor credit'); if (FLOOR.includes(id) && !(c['pelvic-floor'] >= 0.2)) bad.push(id + ': pelvic floor credit');
      const s = rsRoutedSpec(id); if (!s) { bad.push(id + ': no drawing'); return; }
      const T = s.phases.reduce((a, p) => a + p.sec, 0), k = JSON.stringify([0.1, 0.35, 0.6, 0.85].map(q => { const J = rsFrameAt(s, q * T); return J.legs.concat(J.arms).map(l => (l.ankle || l.grip).map(Math.round)); }).concat(s.phases.map(p => p.label)));
      if (sig.has(k)) bad.push(id + ' is drawn as ' + sig.get(k)); sig.set(k, id); });
    const m = id => { const q = exMode(uid[id]); return q.mode + '/' + (q.load || ''); };
    return { bad, modes: Object.fromEntries(['kb-hip-march', 'reverse-squat', 'multi-hip-flexion', 'straight-leg-raise', 'banded-standing-march', 'standing-psoas-hold', 'constructive-rest', 'pelvic-floor-hold', 'kegel-seated', 'pelvic-floor-weights', 'kegel-bridge', 'reverse-kegel'].map(id => [id, m(id)])),
      relaxed: muscleContribForVar(uid['reverse-kegel']), hint: weightRecordHint(uid['kb-hip-march']), lets: ['reverse-kegel', 'happy-baby', 'child-pose', 'garland-pose', 'reclined-butterfly'].filter(id => !stretchTargets(uid[id]).includes('pelvic-floor')) };
  }, { ALL, PSOAS, FLOOR });
  expect(r.bad).toEqual([]);
  expect(r.modes).toEqual({ 'kb-hip-march': 'standard/', 'reverse-squat': 'standard/', 'multi-hip-flexion': 'standard/', 'straight-leg-raise': 'bodyweight/vest', 'banded-standing-march': 'bodyweight/none', 'standing-psoas-hold': 'time/none', 'constructive-rest': 'time/none',
    'pelvic-floor-hold': 'time/none', 'kegel-seated': 'time/none', 'pelvic-floor-weights': 'time/', 'kegel-bridge': 'bodyweight/none', 'reverse-kegel': 'time/none' });
  expect(r.hint).toContain('the bell on the foot'); expect(r.relaxed, 'letting go is not training volume').toBeNull(); expect(r.lets, 'the poses that let the floor go are found under it').toEqual([]);
});

test('"psoas" and "kegel" find them by name, the old ones too, and not the breathing or rotation work beside them', async ({ page }) => {
  const r = await page.evaluate(() => { const find = q => { const Q = parsePickerQuery(q), out = []; FAMILIES.forEach(f => f.variations.forEach(v => { if (pickerQueryMatch(Q, v, f, 'name')) out.push(v.id); })); return out; }; return { psoas: find('psoas'), kegel: find('kegel') }; });
  expect(r.psoas).toEqual(expect.arrayContaining(PSOAS.concat(['edge-of-bed-psoas-stretch', 'lunge-side-bend-stretch', 'standing-hip-flexor-stretch', 'supported-bridge-rest', 'constructive-rest', 'psoas-release-tool', 'cable-hip-flexion', 'half-kneeling-hip-flexor-stretch', 'couch-stretch', 'ms-psoas-smash', 'banded-psoas-march', 'seated-knee-lift'])));
  expect(r.kegel).toEqual(expect.arrayContaining(FLOOR.concat(['reverse-kegel', 'pelvic-floor-hold', 'pelvic-floor-quick-flicks', 'pelvic-floor-knack'])));
  expect(r.psoas).not.toContain('seated-banded-hip-er'); expect(r.kegel).not.toContain('inspiratory-muscle-training');
});

test('sprints, high knees, climbers and tucks count for the hip flexors', async ({ page }) => {
  const r = await page.evaluate(() => { const o = {}; VAR_INDEX.forEach((i, u) => { const id = i.variation.id; if (['high-knees', 'a-skip', 'mountain-climbers', 'trx-mountain-climber', 'flat-sprints', 'kb-swing', 'hanging-knee-raise'].includes(id)) o[id] = (muscleContribForVar(u) || {})['hip-flexors'] || 0; }); return o; });
  ['high-knees', 'a-skip', 'mountain-climbers', 'trx-mountain-climber'].forEach(id => expect(r[id], id).toBeGreaterThan(0.1));
  expect(r['hanging-knee-raise']).toBeCloseTo(0.3, 2);   // its own row is not touched
});

test('a round of Kegels: its own two clocks, its own words, saved as one set of one hold', async ({ page }) => {
  const r = await page.evaluate(async () => { state.readonly = false; state.sessions = []; const wait = ms => new Promise(q => setTimeout(q, ms)), said = []; const say = window.coachSay; window.coachSay = (k, t) => { said.push(t); };
    const u = [...VAR_INDEX].find(([, i]) => i.variation.id === 'kegel-seated')[0], out = {};
    startExerciseFromSuggestion(u); await wait(300); document.getElementById('trk-intervals').click(); await wait(500);
    const labels = () => [...document.querySelectorAll('button')].map(x => x.textContent.trim()); out.sheet = labels().filter(x => /Kegels, |s on, |All interval blocks/.test(x));
    [...document.querySelectorAll('button')].find(x => /5-Second Holds/.test(x.textContent)).click(); await wait(500); [...document.querySelectorAll('button')].find(x => /Medium/.test(x.textContent)).click(); await wait(300);
    const h = hiitState(), kind = () => document.querySelector('.hiit-kind').textContent; out.steps = h.steps.length; out.only = [...new Set(h.steps.filter(s => s.varUuid).map(s => s.varUuid))].length === 1 && h.steps[1].varUuid === u;
    _hiitAdvance(false); out.k1 = kind(); const q = document.querySelector('.hiit-x').getBoundingClientRect(); out.x = [Math.round(q.width), Math.round(q.height)]; _hiitAdvance(false); out.k2 = kind(); let g = 0; while (hiitActive() && g++ < 99) _hiitAdvance(false);
    const s = state.sessions[state.sessions.length - 1]; out.sets = s.exercises.find(e => e.varUuid === u).sets.map(x => x.r); out.block = [s.hiitBlocks[0].name, s.hiitBlocks[0].rounds]; out.said = [...new Set(said)]; out.toast = document.getElementById('trk-toast').textContent;
    navTo('hiit'); await wait(200); out.page = [...document.querySelectorAll('.hiit-card-name')].map(x => x.textContent).filter(x => /Kegel/.test(x)).length; window.coachSay = say; return out; });
  expect(r.sheet.length, 'the two Kegel rounds, not the sprint clocks').toBe(2); expect(r.sheet.every(x => /Kegels, \d+-Second Holds/.test(x))).toBe(true);
  expect(r.steps).toBe(16); expect(r.only, 'every hold is the exercise you opened').toBe(true); expect([r.k1, r.k2]).toEqual(['SQUEEZE', 'LET GO']); expect(r.x, 'the close button is big enough to hit').toEqual([44, 44]);
  expect(r.sets, 'eight squeezes are one round, and a round is one set').toEqual([5]); expect(r.block).toEqual(['Kegels, 5-Second Holds', 8]);
  expect(r.said).toEqual(['Get ready', 'Squeeze', 'Let go', 'Let go. Round done.']); expect(r.toast).toContain('one set'); expect(r.page, 'not among the HIIT blocks').toBe(0);
});

test('a clock with no workout open keeps the screen on and holds the sync, and lets both go', async ({ page }) => {
  const r = await page.evaluate(async () => { const asks = [], wait = ms => new Promise(q => setTimeout(q, ms)); Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async k => { asks.push(k); return { addEventListener() {}, release: async () => { asks.push('off'); } }; } } });
    state.readonly = false; state.sessions = []; refreshWakeLock(); workoutSyncHold(); await wait(50); const out = { before: [asks.slice(), syncHeld()] };
    startHiitBlock('kegel-5'); await wait(80); out.during = [asks.slice(), syncHeld(), !!getActiveSession()]; hiitStop(); await wait(80); out.after = [asks.slice(), syncHeld(), state.sessions.length]; return out; });
  expect(r.before).toEqual([[], false]); expect(r.during).toEqual([['screen'], true, false]); expect(r.after).toEqual([['screen', 'off'], false, 0]);
});

test('the drawings: nothing under the floor, the bell off the ground, the squeeze on in the hold and gone in the let-go', async ({ page }) => {
  const r = await page.evaluate(ALL => { const low = [], out = {}; const min = { knee: 4, ankle: 2.5, toe: -0.6, el: 2, hand: 1, head: 9 };
    ALL.forEach(id => { const s = rsRoutedSpec(id), T = s.phases.reduce((a, p) => a + p.sec, 0); let prev = null;
      for (let t = 0; t <= T; t += 0.05) { const J = rsFrameAt(s, t), X = J.xf || (q => q), P = { head: X(J.head) }; J.legs.forEach((l, i) => { const f = l.fd || [1, 0]; P['knee' + i] = X(l.knee); P['ankle' + i] = X(l.ankle); P['toe' + i] = X([l.ankle[0] + f[0] * 20.5 + f[1] * 4.3, l.ankle[1] + f[1] * 20.5 - f[0] * 4.3, l.ankle[2]]); }); J.arms.forEach((a, i) => { P['el' + i] = X(a.el); P['hand' + i] = X(a.grip); });
        for (const k in P) { if (P[k][1] < min[k.replace(/\d/, '')]) low.push(id + ' ' + k + ' ' + P[k][1].toFixed(1)); if (prev && Math.hypot(P[k][0] - prev[k][0], P[k][1] - prev[k][1], P[k][2] - prev[k][2]) > 20) low.push(id + ' ' + k + ' jumps'); } prev = P; } });
    const ph = id => rsRoutedSpec(id).phases.map(p => [p.label, (p.m || {}).pelvicFloor || 0]);
    const bell = rsFrameAt(rsRoutedSpec('kb-hip-march'), 2.75), sp = rsRoutedSpec('kb-hip-march'), T = sp.phases.reduce((a, p) => a + p.sec, 0); let lowest = 99, gap = 0;
    for (let t = 0; t <= T; t += 0.05) { const J = rsFrameAt(sp, t), b = sp.props(J).filter(q => q[0] === 'ball')[0]; lowest = Math.min(lowest, b[1][1] - b[2]); gap = Math.max(gap, Math.hypot(b[1][0] - J.legs[0].ankle[0], b[1][1] - J.legs[0].ankle[1])); }
    return { low: [...new Set(low)].slice(0, 12), holds: ['kegel-seated', 'kegel-standing', 'kegel-long-hold', 'kegel-biofeedback'].map(id => { const q = ph(id); return [q[1][1] >= 0.5, q[3][1]]; }), ride: ph('kegel-elevator').map(x => x[1]), lowest, gap, bell: !!bell }; }, ALL);
  expect(r.low).toEqual([]); expect(r.holds).toEqual([[true, 0], [true, 0], [true, 0], [true, 0]]);
  [0.33, 0.33, 0.62, 0.62, 0.95, 0.95, 0.62, 0.62, 0.33, 0.33, 0.1, 0].forEach((v, i) => expect(r.ride[i], 'floor ' + i).toBeCloseTo(v, 1));
  expect(r.lowest, 'the kettlebell never sinks into the floor').toBeGreaterThan(0); expect(r.gap, 'and stays on the foot').toBeLessThan(22);
});

test('a box shows the end that faces you: a bed keeps its near end from every side', async ({ page }) => {
  const r = await page.evaluate(() => { const bed = rsRoutedSpec('edge-of-bed-psoas-stretch'), out = {};
    ['three', 'front', 'back'].forEach(v => { const d = document.createElement('div'); d.innerHTML = rsStageSvg(Object.assign({}, bed, { props: [['box', -104, 4, 22, 60, -46, 46, 'swiss']] }), 1, v, { noPath: true, fig: 'm', look: {} });
      /* the outermost corners left and right each belong to an upright edge of a painted face, not only to the thin sheet of the top */
      const F = [...d.querySelectorAll('path.rs-machine')].map(e => { const a = (e.getAttribute('points') || e.getAttribute('d') || '').match(/-?\d+(?:\.\d+)?/g); return a && a.length === 8 ? [0, 2, 4, 6].map(i => [+a[i], +a[i + 1]]) : null; }).filter(q => q && Math.abs(q.reduce((s, p, i) => { const n = q[(i + 1) % 4]; return s + p[0] * n[1] - n[0] * p[1]; }, 0)) > 600);
      const xs = F.flat().map(p => p[0]), up = x => F.some(q => q.some((p, i) => { const n = q[(i + 1) % 4]; return Math.abs(p[0] - x) < 1.5 && Math.abs(n[0] - x) < 6 && Math.abs(n[1] - p[1]) > 12; }));
      out[v] = [F.length, up(Math.min(...xs)), up(Math.max(...xs))]; }); return out; });
  ['three', 'front', 'back'].forEach(v => { expect(r[v][0], v + ': the three faces are found').toBeGreaterThanOrEqual(3); expect(r[v].slice(1), v + ': closed on the left and on the right').toEqual([true, true]); });
});

test('two ready-made sessions and the words behind them', async ({ page }) => {
  const r = await page.evaluate(() => { const miss = [], P = ['seed-pelvic-floor', 'seed-psoas'].map(id => SEED_PLANS.find(p => p.id === id)); P.forEach(p => p.steps.forEach(s => s.options.forEach(o => { if (!VAR_INDEX.get(o.uuid)) miss.push(p.id + ' ' + o.uuid); })));
    const T = new Set(); document.querySelectorAll('.gloss-item, .gloss-term, [data-gloss-term]').forEach(e => T.add(e.textContent.trim()));
    return { steps: P.map(p => p.steps.length), miss, seeded: ['seed-pelvic-floor', 'seed-psoas'].every(id => !!getPlan(id)) }; });
  expect(r.steps).toEqual([6, 7]); expect(r.miss).toEqual([]); expect(r.seeded).toBe(true);
  const html = await (await page.request.get('/gym-tracker.html')).text();
  ['Levator Ani', 'Kegel', 'Reverse Kegel', 'Tight Pelvic Floor', 'Stress Incontinence', 'The Knack', 'Hypopressives', 'Pelvic Tilt', 'Thomas Test', 'Constructive Rest'].forEach(w => expect(html.split('term:"' + w + '"').length, w).toBe(2));
});
