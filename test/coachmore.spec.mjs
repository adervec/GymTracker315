// feats 906-907 — even more coach lines, four new coaches, and situational lines: a comeback, an early or late start, a busy
// week, a specialty drill by its area, finisher steps.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof COACH_MORE2 !== 'undefined' && typeof coachStartLine === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

const CLASSIC = ['workout.start', 'workout.end', 'record.new', 'record.progress', 'target.open', 'plan.half', 'plan.last', 'plan.done', 'rest.long', 'rest.quip', 'pace.lull'];
const SITUATIONAL = ['workout.comeback', 'workout.early', 'workout.late', 'workout.streak', 'pick.odd', 'pick.odd.feet', 'pick.odd.hips', 'pick.odd.breath', 'pick.odd.mouth', 'pick.odd.neck', 'finisher.added'];

test('feat 906 — thirteen coaches with a voice, every one with deep pools and every situational pool', async ({ page }) => {
  const r = await page.evaluate(([classic, sit]) => {
    const P = COACH_PERSONAS.filter(p => !p.sys), thin = [], bad = [];
    P.forEach(p => {
      classic.forEach(k => { if ((p.lines[k] || []).length < 30) thin.push(p.id + ' ' + k + ' ' + (p.lines[k] || []).length); });
      sit.forEach(k => { if ((p.lines[k] || []).length < 5) thin.push(p.id + ' ' + k + ' ' + (p.lines[k] || []).length); });
      if (p.id !== 'gruff') ['setStart', 'setEnd', 'hiitWork', 'hiitRest', 'hiitPrep', 'go'].forEach(k => { if ((p.flavor[k] || []).length < 18) thin.push(p.id + ' ' + k); });
      Object.values(p.lines).concat(Object.values(p.flavor || {})).forEach(pool => (Array.isArray(pool) ? pool : []).forEach(x => { if (x.length > 110) bad.push(p.id + ': ' + x); }));
      (p.lines['finisher.added'] || []).forEach(x => { if (/\{(?!heads\}|name\})\w+\}/.test(x)) bad.push(p.id + ': ' + x); });
    });
    const gruff = COACH_PERSONAS.find(p => p.id === 'gruff');
    return { n: P.length, ids: P.map(p => p.id), thin, bad, gruffFlavor: Object.keys(gruff.flavor || {}).length,
      fresh: ['butler', 'gran', 'narrator', 'pirate'].map(id => { const p = COACH_PERSONAS.find(x => x.id === id); return !!(p && p.vbias && p.pitch && p.rate && p.emoji && p.sample); }) };
  }, [CLASSIC, SITUATIONAL]);
  expect(r.n).toBe(13);
  expect(r.ids).toEqual(expect.arrayContaining(['butler', 'gran', 'narrator', 'pirate']));
  expect(r.thin).toEqual([]);
  expect(r.bad).toEqual([]);
  expect(r.gruffFlavor).toBe(0);                  // feat 296 — the gruff coach keeps plain set calls
  expect(r.fresh).toEqual([true, true, true, true]);
});

test('feat 907 — a comeback, an early or late start and a busy week each have their own lines', async ({ page }) => {
  const r = await page.evaluate(() => {
    state.coachPersona = 'pirate';
    const day = 86400000, P = activeCoachPersona(), pool = k => P.lines[k] || [];
    state.sessions = [{ id: 'old', date: new Date(Date.now() - 12 * day).toISOString(), exercises: [] }];
    const comeback = coachStartLine();
    const inPool = (k, s) => pool(k).some(t => coachPick('probe', [t], { days: 12, n: 4, sets: 18 }) === s);
    state.sessions = [0, 1, 2, 3].map(i => ({ id: 's' + i, date: new Date(Date.now() - i * day).toISOString(), exercises: [] }));
    const orig = Math.random; Math.random = () => 0.1; const streak = coachEndLine(18); Math.random = orig;
    return { id: P.id, comeback, comebackOk: inPool('workout.comeback', comeback), streak, streakOk: inPool('workout.streak', streak) };
  });
  expect(r.comeback).toBeTruthy();
  expect(r.comebackOk).toBe(true);
  expect(r.streakOk).toBe(true);
});

test('feat 907 — a specialty drill gets a line from its area; finisher steps are said with their muscles', async ({ page }) => {
  const r = await page.evaluate(() => {
    state.coachPersona = 'narrator'; const said = []; const keep = annunce; window.annunce = t => said.push(t);
    setCoachEvent('pick.odd', { on: true }); setCoachEvent('finisher.added', { on: true });
    const uuid = (fid, vid) => FAMILIES.find(f => f.id === fid).variations.find(v => v.id === vid).uuid;
    const P = activeCoachPersona(), feet = P.lines['pick.odd.feet'] || [], mouth = P.lines['pick.odd.mouth'] || [];
    const okToe = coachSayOdd(uuid('toe-training', 'towel-curl'));
    _coachLastAt = 0; _coachLastText = '';
    const okTongue = coachSayOdd(uuid('mouth-training', 'tongue-press-palate'));
    _coachLastAt = 0; _coachLastText = '';
    const okBench = coachSayOdd(FAMILIES.find(f => f.id === 'flat-bench-press').variations[0].uuid);
    coachSayFinishers(['front-delt', 'tri-long']);
    window.annunce = keep;
    const match = (pool, s, ex) => pool.some(t => coachPick('probe', [t], { ex }) === s);
    return { okToe, okTongue, okBench, said, toeFromFeet: match(feet, said[0], 'Towel Curl'), tongueFromMouth: match(mouth, said[1], 'Tongue Press'), fin: said[2] || '' };
  });
  expect(r.okToe).toBe(true);
  expect(r.okTongue).toBe(true);
  expect(r.okBench).toBe(false);                  // a bench press is not a specialty drill
  expect(r.toeFromFeet).toBe(true);
  expect(r.tongueFromMouth).toBe(true);
  expect(r.fin).toMatch(/Front Delt|Triceps Long Head/);
});
