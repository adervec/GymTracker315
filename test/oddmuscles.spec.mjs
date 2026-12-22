// feats 903-905 — the neglected muscles: feet and toes, shins and ankles, the hips' small movers, breath and the pelvic
// floor, the mouth and throat, plus the rotator cuff, the serratus, the deep core and the hand. Their place in the model,
// the credit the exercises give them, the "minor" rule (not behind until you train them), the heatmap, and the new drills.
import { test, expect } from '@playwright/test';

const NEW = ['towel-curl', 'weighted-towel-pull', 'banded-toe-curl', 'marble-pickup', 'toe-grip-hold', 'big-toe-press', 'toe-lift',
  'banded-toe-extension', 'toe-yoga', 'short-foot', 'toe-spread-out', 'banded-big-toe-abduction', 'single-leg-short-foot', 'rathleff-heel-raise',
  'banded-ankle-eversion', 'banded-ankle-inversion', 'banded-foot-adduction',
  'banded-psoas-march', 'seated-knee-lift', 'seated-banded-hip-er', 'seated-banded-hip-ir', '90-90-lift-off',
  'band-90-90-internal-rotation', 'band-d2-pull-down', 'band-sword-draw', 'dynamic-hug', 'serratus-wall-slide', 'thumb-abduction-band',
  'inspiratory-muscle-training', 'high-resistance-imt', 'expiratory-muscle-training', 'balloon-breathing-90-90', 'pelvic-floor-quick-flicks', 'pelvic-floor-knack',
  'tongue-press-palate', 'tongue-spoon-push', 'tongue-palate-slide', 'soft-palate-lift', 'lip-seal-pull', 'cheek-suction-hold', 'chin-tuck-against-resistance', 'didgeridoo-practice'];

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof muscleContribForVar === 'function' && typeof VAR_MUSCLE_CONTRIB !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 903 — the neglected muscles have their own groups, and tibialis and adductor work count toward them', async ({ page }) => {
  const r = await page.evaluate(() => {
    const g = id => (MUSCLE_GROUPS_MODEL.find(x => x.group === id) || { muscles: [] }).muscles.map(m => m.id);
    const bp = id => getBP(FAMILIES.find(f => f.id === id));
    return { feet: g('feet'), shins: g('shins'), hips: g('hips'), breath: g('breath'), mouth: g('mouth'),
      shoulders: g('shoulders'), core: g('core'), forearms: g('forearms'),
      bps: ['tibialis', 'adductor', 'toe-training', 'hip-training', 'breath-pelvic-training', 'mouth-training'].map(bp),
      listed: ['feet', 'shins', 'hips', 'breath', 'mouth'].every(b => BODY_PARTS.includes(b) && BP_LABELS[b]),
      picker: [FAMILIES.find(f => f.id === 'tibialis').sub, FAMILIES.find(f => f.id === 'adductor').sub] };
  });
  expect(r.feet).toEqual(['toe-flexors', 'toe-extensors', 'foot-arch']);
  expect(r.shins).toEqual(['tibialis-anterior', 'peroneals', 'tibialis-posterior', 'knee-rotators']);   // feat 955: + the popliteus
  expect(r.hips).toEqual(['adductors', 'hip-flexors', 'hip-rotators']);
  expect(r.breath).toEqual(['diaphragm', 'pelvic-floor']);
  expect(r.mouth).toEqual(['tongue', 'suprahyoids', 'lips', 'throat', 'voice']);   // feat 955: + the throat and the voice box
  expect(r.shoulders).toEqual(expect.arrayContaining(['rotator-cuff', 'serratus']));
  expect(r.core).toEqual(expect.arrayContaining(['deep-core', 'quadratus-lumborum']));
  expect(r.forearms).toEqual(expect.arrayContaining(['hand-intrinsics', 'forearm-rotators']));
  expect(r.bps).toEqual(['shins', 'hips', 'feet', 'hips', 'breath', 'mouth']);
  expect(r.listed).toBe(true);
  expect(r.picker).toEqual(['calves', 'glutes']);   // they keep their place in the picker
});

test('feat 903 — every credit key names a real family or exercise and every split adds up', async ({ page }) => {
  const r = await page.evaluate(() => {
    const idx = new Set(); FAMILIES.forEach(f => f.variations.forEach(v => idx.add(f.id + '/' + v.id)));
    const famIds = new Set(FAMILIES.map(f => f.id)), bad = [];
    const check = (k, c) => { if (!Object.keys(c).length && k.includes('/')) return;   /* feat 955: an empty row credits nothing on purpose (a stretch, a skill) */ let s = 0; for (const m in c) { s += c[m]; if (!MUSCLE_INDEX[m]) bad.push(k + ': unknown muscle ' + m); } if (Math.abs(s - 1) > 0.011) bad.push(k + ': sums to ' + s); };
    Object.keys(MUSCLE_CONTRIB).forEach(k => { if (!famIds.has(k)) bad.push('MUSCLE_CONTRIB ' + k + ': no such family'); check(k, MUSCLE_CONTRIB[k]); });
    Object.keys(VAR_MUSCLE_CONTRIB).forEach(k => { if (!idx.has(k)) bad.push('VAR_MUSCLE_CONTRIB ' + k + ': no such exercise'); check(k, VAR_MUSCLE_CONTRIB[k]); });
    return { bad, n: Object.keys(VAR_MUSCLE_CONTRIB).length };
  });
  expect(r.bad).toEqual([]);   // the feat 902 'anterior-delt' and feat 903 'chest-pullover' kind of slip
  expect(r.n).toBeGreaterThan(150);
});

test('feat 903 — exercises credit the muscles they really train', async ({ page }) => {
  const r = await page.evaluate(() => {
    const c = (fid, vid) => { const f = FAMILIES.find(x => x.id === fid), v = vid ? f.variations.find(x => x.id === vid) : f.variations[0]; return toHeadContrib(muscleContribForVar(v.uuid)); };
    const top = o => Object.keys(o).sort((a, b) => o[b] - o[a])[0];
    return {
      tib: top(c('tibialis')), wallTib: top(c('atg-knees-over-toes', 'tibialis-raise-wall')), adductor: top(c('adductor')),
      copenhagen: c('obliques', 'copenhagen-plank').adductors || 0, facePull: c('rear-delt', 'face-pull')['rotator-cuff'] || 0,
      kegel: c('corrective', 'pelvic-floor-hold')['pelvic-floor'], vacuum: c('core-stability', 'stomach-vacuum-hold')['deep-core'],
      legRaise: c('abs-dynamic', 'hanging-leg-raise')['hip-flexors'] || 0, backExt: top(c('roman-chair', 'roman-back-ext-bw')),
      towel: top(c('toe-training', 'towel-curl')), tongue: c('mouth-training', 'tongue-press-palate').tongue,
      imt: c('breath-pelvic-training', 'inspiratory-muscle-training').diaphragm, jawOpen: top(c('jaw-training', 'resisted-jaw-opening')),
      boxBreath: muscleContribForVar(FAMILIES.find(f => f.id === 'breathing').variations[0].uuid),   // relaxation breathing loads nothing
    };
  });
  expect(r.tib).toBe('tibialis-anterior');          // not the calves it opposes
  expect(r.wallTib).toBe('tibialis-anterior');      // the most-logged tib raise was credited to the quads
  expect(r.adductor).toBe('adductors');             // not the glutes
  expect(r.copenhagen).toBeGreaterThan(0.3);
  expect(r.facePull).toBeGreaterThan(0.1);
  expect(r.kegel).toBe(1);
  expect(r.vacuum).toBe(1);
  expect(r.legRaise).toBeGreaterThan(0.2);
  expect(r.backExt).toBe('erectors');               // a back extension is not ab work
  expect(r.towel).toBe('toe-flexors');
  expect(r.tongue).toBe(1);
  expect(r.imt).toBe(1);
  expect(r.jawOpen).toBe('suprahyoids');            // opening the jaw is not the masseter's job
  expect(r.boxBreath).toBe(null);
});

test('feat 903 — a specialty muscle is not "behind" until you train it, and stays out of the split targets', async ({ page }) => {
  const r = await page.evaluate(() => {
    const uuid = (fid, vid) => FAMILIES.find(f => f.id === fid).variations.find(v => v.id === vid).uuid;
    state.sessions = [];
    const before = muscleVolStatusMap('muscle');
    state.sessions = [{ id: 'n', date: new Date().toISOString(), exercises: [
      { varUuid: uuid('toe-training', 'towel-curl'), sets: [{ r: 20 }] },
      { varUuid: FAMILIES.find(f => f.id === 'flat-bench-press').variations[0].uuid, sets: [{ w: 60, r: 8 }] }] }];
    const after = muscleVolStatusMap('muscle'), vol = renderVolumeMuscle('muscle', new Date());
    state.sessions[0].exercises.push({ varUuid: uuid('rear-delt', 'face-pull'), sets: [{ w: 20, r: 12 }, { w: 20, r: 12 }, { w: 20, r: 12 }] });
    const cuff = muscleVolStatusMap('muscle')['rotator-cuff'];   // a face pull gives the cuff a share but does not lead with it
    const shoulders = GROUP_TARGETS.shoulders;
    return { toe0: before['toe-flexors'], pf0: before['pelvic-floor'], neck0: before['neck-flexors'], chest0: before['mid-lower-chest'],
      toe1: after['toe-flexors'], pf1: after['pelvic-floor'], cuff,
      volToe: vol.includes('Toe Flexors'), volPelvic: vol.includes('Pelvic Floor'), volChest: vol.includes('Mid / Lower Chest'),
      groups: Object.keys(GROUP_TARGETS), shouldersMav: shoulders.mav,
      planned: Object.keys(_planHeadAcc({ steps: [{ options: [{ type: 'muscle', muscleId: 'shoulders', level: 'group' }], sets: 3 }] }, st => st.sets)).sort() };
  });
  expect([r.toe0, r.pf0, r.neck0]).toEqual(['neutral', 'neutral', 'neutral']);
  expect(r.chest0).toBe('lagging');                 // the main muscles still lag when untrained
  expect(r.toe1).toBe('lagging');                   // once you start, it counts
  expect(r.pf1).toBe('neutral');
  expect(r.cuff).toBe('neutral');                   // spill-over credit is not "behind"
  expect(r.volToe).toBe(true);
  expect(r.volPelvic).toBe(false);                  // an untrained specialty muscle stays off the Volume list
  expect(r.volChest).toBe(true);
  expect(r.groups).not.toContain('feet');
  expect(r.groups).not.toContain('mouth');
  expect(r.groups).not.toContain('neck');
  expect(r.shouldersMav).toBe(28);                  // the delts only: 6 + 12 + 10
  expect(r.planned).toEqual(['front-delt', 'rear-delt', 'side-delt']);   // "any shoulders" means the delts
});

test('feat 903 — a movement step projects its family\'s own split, or what was logged for it', async ({ page }) => {
  const r = await page.evaluate(() => {
    const fam = FAMILIES.find(f => f.id === 'roman-chair'), plan = { steps: [{ options: [{ type: 'movement', familyId: 'roman-chair' }], sets: 4 }] };
    const acc = _planHeadAcc(plan, st => st.sets), want = toHeadContrib(MUSCLE_CONTRIB['roman-chair']);
    const first = toHeadContrib(muscleContribForVar(fam.variations[0].uuid));   // a back extension: its own credit differs from the family's
    // finishers: done as face pulls, a rear-delt movement step projects the face pull's own credit, so it never reads as short
    const fp = FAMILIES.find(f => f.id === 'rear-delt').variations.find(v => v.id === 'face-pull');
    const s = { exercises: [{ varUuid: fp.uuid, sets: [{ w: 20, r: 12 }, { w: 20, r: 12 }, { w: 20, r: 12 }] }] };
    const logged = _planHeadAcc({ steps: [{ options: [{ type: 'movement', familyId: 'rear-delt' }], sets: 3 }] }, st => st.sets, s);
    return { acc, want, firstErectors: first.erectors || 0, logged, fpCuff: toHeadContrib(muscleContribForVar(fp.uuid))['rotator-cuff'] };
  });
  for (const k in r.want) expect(r.acc[k]).toBeCloseTo(r.want[k] * 4, 5);
  expect(Object.keys(r.acc).sort()).toEqual(Object.keys(r.want).sort());
  expect(r.acc.erectors).toBeUndefined();
  expect(r.firstErectors).toBeGreaterThan(0);        // so a first-variation projection would fail the lines above
  expect(r.logged['rotator-cuff']).toBeCloseTo(r.fpCuff * 3, 5);
});

test('feat 903 — the heatmap has feet and colours the neglected muscles', async ({ page }) => {
  const r = await page.evaluate(() => {
    const uuid = (fid, vid) => FAMILIES.find(f => f.id === fid).variations.find(v => v.id === vid).uuid;
    state.sessions = [{ id: 'h', date: new Date().toISOString(), exercises: [
      ['toe-training', 'towel-curl'], ['toe-training', 'toe-lift'], ['toe-training', 'short-foot'], ['tibialis', 'tib-bar'], ['tibialis', 'banded-ankle-eversion'],
      ['adductor', 'hip-adduction-machine'], ['hip-training', 'banded-psoas-march'], ['rotator-cuff', 'cable-external-rotation'], ['serratus-scap', 'serratus-punch'],
      ['mouth-training', 'lip-seal-pull'], ['mouth-training', 'chin-tuck-against-resistance']].map(([f, v]) => ({ varUuid: uuid(f, v), sets: [{ r: 12 }, { r: 12 }] })) }];
    const svg = anatomyHeatmapSvg(heatRegionValues('head', 0));
    const painted = id => new RegExp(`data-hm-mus="${id}"[^>]*style="fill:hsla`).test(svg);
    return { feet: (anatomyOutline(50).match(/fig-foot/g) || []).length, na: (svg.match(/hm-region na/g) || []).length,
      painted: ['toe-flexors', 'toe-extensors', 'foot-arch', 'tibialis-anterior', 'peroneals', 'adductors', 'hip-flexors', 'rotator-cuff', 'serratus', 'lips', 'suprahyoids'].filter(id => !painted(id)) };
  });
  expect(r.feet).toBe(2);
  expect(r.na).toBe(0);              // nothing on the figure is "not modeled" any more
  expect(r.painted).toEqual([]);
});

test('feat 904 — every new drill is complete: its family, credit, difficulty, origin and a real animation', async ({ page }) => {
  const r = await page.evaluate((ids) => {
    const out = [];
    ids.forEach(id => {
      let fam = null, v = null; FAMILIES.forEach(f => f.variations.forEach(x => { if (x.id === id) { fam = f; v = x; } }));
      if (!v) { out.push(id + ': missing'); return; }
      if (!VAR_MUSCLE_CONTRIB[fam.id + '/' + id]) out.push(id + ': no credit');
      if (!difficultyOverrides[id]) out.push(id + ': no difficulty');
      const o = exerciseOrigin(v, fam); if (!o || !o.sys) out.push(id + ': no origin');
      const m = motionForVariation(v.uuid); if (!m || !m.motion) out.push(id + ': no 2D motion');
      const s = rsRoutedSpec(id); if (!s) out.push(id + ': no animation'); else if (s.motion === 'mobility') out.push(id + ': generic animation');
    });
    return out;
  }, NEW);
  expect(r).toEqual([]);
});
