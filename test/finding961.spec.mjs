import { test, expect } from '@playwright/test';
// feat 961 - both searches put the word before its letters, a set-up guide fits the exercise it stands under, glossary entries open the chart,
// and a built-in plan whose steps changed reaches the reader's copy unless they edited it. All data here is made up.
test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof guideFix === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX].find(([u, i]) => i.variation.id === id && !isSuppressedVar(u)); if (!e) throw new Error('no exercise ' + id); return e[0]; };
    window.PICK = q => { resetPickerNormalFilters(); modalState.pickerSearch = q; return filterVariations(); }; window.IDS = q => PICK(q).flatMap(g => g.variations.map(v => v.id)); });
});

test('the exercise named by the word comes before those that only hold its letters, and nothing found before is lost', async ({ page }) => {
  const r = await page.evaluate(() => { const first = (q, n) => PICK(q).slice(0, n).map(g => g.family.id).sort(), out = {};
    out.palate = first('palate', 1); out.eye = first('eye', 1); out.jaw = first('jaw', 1); out.lips = first('lips', 3); out.curl = first('curl', 1); out.press = first('press', 1); out.pushup = first('pushup', 1);
    const at = PICK('ear').map(g => g.family.id); out.ear = at.indexOf('face-training') < at.indexOf('flat-bench-press') && at.includes('flat-bench-press'); out.plate = IDS('palate').length > 20; out.count = IDS('pushup').length > 40;
    navTo('reference'); const ref = q => { currentSearch = q; renderRef(); return [...document.querySelectorAll('#panel-reference .exercise[data-id^="ref-"] .ex-title')].map(e => e.textContent.trim()); }; out.ref = [ref('sciatica').length, ref('jaw')[0], ref('curl')[0], ref('ear').indexOf('Face Training') < 4]; return out; });
  expect(r.palate).toEqual(['mouth-training']); expect(r.eye).toEqual(['eye-training']); expect(r.jaw).toEqual(['jaw-training']); expect(r.lips).toEqual(['breathing', 'face-training', 'mouth-training']); expect(r.curl).toEqual(['bicep-curl']); expect(r.press).toEqual(['flat-bench-press']); expect(r.pushup).toEqual(['push-ups']);
  expect(r.ear, 'rear and gear hold the letters too, and come later').toBe(true); expect(r.plate, 'a slip of the finger still finds the plates').toBe(true); expect(r.count).toBe(true); expect(r.ref[0]).toBeGreaterThan(0); expect(r.ref.slice(1)).toEqual(['Jaw Training', 'Bicep Curl', true]);
});

test('a complaint, a Latin name or an everyday name finds the drill', async ({ page }) => {
  const r = await page.evaluate(() => { const has = (q, id) => IDS(q).includes(id); return Object.fromEntries([['tech neck', 'chin-tucks'], ['sciatica', 'pigeon-pose'], ['bunion', 'big-toe-wall-stretch'], ['sprained ankle', 'banded-ankle-eversion'], ['incontinence', 'kegel-elevator'], ['groin', 'copenhagen-plank'], ['chest-supported curls', 'spider-curl'], ['wobble cushion', 'balance-board-hold'], ['pull ups', 'pull-up-pronated']].map(([q, id]) => [q, has(q, id) || IDS(q).slice(0, 8)]).concat([['flat alone', !PICK('flat').some(g => g.family.id === 'toe-training' && g.variations.length)]])); });
  for (const k in r) expect(r[k], k).toBe(true);
});

test('a set-up guide fits its exercise, on the workout screen and in the Reference', async ({ page }) => {
  const r = await page.evaluate(() => { const G = id => positionForVar(U(id)), out = {}, ids = GUIDE_FIX.flatMap(f => f[0].split(' ')), seen = new Set([...VAR_INDEX].filter(([u]) => !isSuppressedVar(u)).map(([, i]) => i.family.id + '/' + i.variation.id));
    out.unknown = ids.filter(id => !seen.has(id)); out.twice = ids.length - new Set(ids).size; out.empty = [...VAR_INDEX].filter(([u]) => !isSuppressedVar(u)).filter(([u]) => { const p = positionForVar(u); return p && !Object.values(p.body || {}).concat(Object.values(p.equipment || {})).some(Boolean); }).map(([, i]) => i.variation.id);
    out.wide = G('wide-push-up').body.wrists; out.plain = G('standard-push-up').body.wrists; out.none = [G('sbag-complex'), G('d-handle')]; out.press = G('push-press'); out.split = G('split-jerk').body.feet; out.cordless = [!!G('jr-basic-bounce').equipment.rope, !!G('jr-cordless').equipment.rope, G('jr-basic-bounce').body.feet === G('jr-cordless').body.feet]; out.punch = G('serratus-punch'); out.known = GUIDE_FIX.map(f => f[1].split(' ')[0]).filter(x => x[0] === '@' && x.length > 1 && !positionByPattern[x.slice(1)]); out.bench = !!G('bb-flat-bench').equipment; out.goblet = G('goblet-squat').body.grip;
    const own = U('kegel-long-hold'), f = VAR_INDEX.get(own).family; out.tips = collectExerciseTips(own).includes(f.quickCue);
    navTo('reference'); currentSearch = 'wide-grip push-up'; renderRef(); out.ref = document.getElementById('panel-reference').textContent.includes(out.wide); return out; });
  expect(r.unknown).toEqual([]); expect(r.twice).toBe(0); expect(r.empty).toEqual([]); expect(r.wide).toBe('About 1.5 times shoulder-width apart'); expect(r.plain).not.toBe(r.wide); expect(r.none, 'several lifts in one, or a handle: no guide').toEqual([null, null]); expect(r.known, 'every pattern named in a row exists').toEqual([]);
  expect(Object.keys(r.press.body), 'from feet to breath').toEqual(['feet', 'knees', 'hips', 'core', 'back', 'shoulders', 'head', 'elbows', 'wrists', 'grip', 'breath']); expect(r.press.body.knees).toContain('Dip'); expect(r.press.fromPattern).toBe(true); expect(r.split).toContain('one forward and one back'); expect(r.cordless, 'the same guide, less the rope').toEqual([true, false, true]); expect(r.punch.fromPattern, 'its own lines alone are no general set-up').toBe(false); expect(Object.keys(r.punch.body)).toContain('shoulders'); expect(r.bench).toBe(true); expect(r.goblet).toContain('dumbbell or kettlebell'); expect(r.tips, 'the movement says the opposite of this drill').toBe(false); expect(r.ref, 'the Reference shows the same guide').toBe(true);
});

test('a glossary entry opens the chart at its muscle, the deep ones and the face too', async ({ page }) => {
  const r = await page.evaluate(async () => { const out = {}, n = {}; glossary.forEach(g => { n[g.term] = (n[g.term] || 0) + 1; }); out.twice = Object.keys(n).filter(k => n[k] > 1); out.none = ANATOMY_LAYERS.filter(m => m.L === 'deep' && !n[m.term]).map(m => m.name); out.hand = !!n['Hand Intrinsics'];
    navTo('glossary'); showOnChart('Popliteus'); await new Promise(r => setTimeout(r, 100)); out.deep = [...document.querySelectorAll('#ref-gloss-chart .amus.active')].map(e => e.dataset.term); out.layer = anatomyLayers().deep; showOnChart('Zygomaticus'); out.face = !!document.querySelector('#face-chart'); return out; });
  expect(r.twice).toEqual([]); expect(r.none).toEqual([]); expect(r.hand).toBe(true); expect(new Set(r.deep)).toEqual(new Set(['Popliteus'])); expect(r.layer).toBe(true); expect(r.face).toBe(true);
});

test('a built-in plan with new steps: a copy nobody edited takes them as its next revision, an edited one stays', async ({ page }) => {
  const r = await page.evaluate(() => { const id = 'seed-cruel-widowmaker', sp = SEED_PLANS.find(p => p.id === id), k = sp.steps.findIndex(s => /myo-rep/.test(s.desc)), old = () => { const p = cloneSeedPlan(sp); p.steps[k].sets = 3; delete p.rev; delete p.revisions; return ensurePlanRevisioned(p); };
    const start = p => { state.plans = [p]; cloudPersist(); loadState(); return state.plans.find(q => q.id === id); }, out = { k };
    const a = start(old()); out.fresh = [a.steps[k].sets, a.rev, planIsDirty(a), planAtRevision(a, 1).steps[k].sets]; const b = start(JSON.parse(JSON.stringify(a))); out.again = [b.rev, b.revisions.length];
    const e = old(); e.steps[0].sets = 9; commitPlanRevision(e, 'mine'); const f = start(JSON.parse(JSON.stringify(e))); out.edited = [f.steps[0].sets, f.steps[k].sets, f.rev];
    out.newer = [planNewer(a, f), planNewer(f, a)];   // the app's revision and the reader's: the reader's wins from either side
    out.minutes = estimatePlanMinutes(SEED_PLANS.find(p => p.id === 'seed-emom-30')); out.plans = ['seed-feet-ankles', 'seed-neck', 'seed-tongue-palate'].map(x => SEED_PLANS.some(p => p.id === x));
    out.unknown = SEED_PLANS.flatMap(p => p.steps.flatMap(s => (s.options || []).filter(o => o.type === 'variation' ? !VAR_INDEX.get(o.uuid) || isSuppressedVar(o.uuid) : o.type === 'movement' && !FAMILIES.some(x => x.id === resolveFamilyId(o.familyId))).map(() => p.id))); return out; });
  expect(r.k).toBeGreaterThan(-1); expect(r.fresh, 'one set now, and a workout from before is still judged by three').toEqual([1, 2, false, 3]); expect(r.again, 'once').toEqual([2, 2]); expect(r.edited).toEqual([9, 3, 2]); expect(r.newer).toEqual([false, true]);
  expect(r.minutes, 'every minute on the minute: thirty sets are thirty minutes').toBe(30); expect(r.plans).toEqual([true, true, true]); expect(r.unknown).toEqual([]);
});
