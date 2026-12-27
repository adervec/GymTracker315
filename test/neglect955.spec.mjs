// feat 955 — the muscles nobody trains: the face, the eyes, the voice, the throat, the jaw's sliders, the deep neck and the rest of a head-to-toe
// audit. Their exercises, their place in the muscle model, the close-up of the face that draws them, the category button they never had, the
// list of what you are leaving out, and the credit that was wrong.
import { test, expect } from '@playwright/test';

const FACE = ['five-slow-faces', 'eyebrow-raise', 'one-eyebrow-raise', 'frown-and-smooth', 'full-blink-drill', 'cheek-lifter', 'one-sided-smile', 'lip-held-bar', 'nostril-flare', 'lower-lip-push', 'platysma-grimace', 'scalp-slide', 'ear-wiggle', 'face-tense-release'];
const EYES = ['gaze-hold-head-turns', 'pencil-push-ups', 'brock-string', 'near-far-focus', 'eye-tracking', 'look-far-break'];
const VOICE = ['straw-bubbles', 'humming', 'voice-siren', 'long-soft-note', 'volume-swells', 'yawn-sigh', 'singing-practice'];
const HEAD = ['jaw-push-forward', 'goldfish-jaw-opening', 'jaw-rest-position', 'jaw-yawn-stretch', 'jaw-temple-massage', 'scalp-forehead-massage', 'pucker-and-spread', 'cheek-puff-pass', 'cheek-squeeze-finger', 'effortful-swallow', 'dry-gargle',
  'lying-chin-nod', 'chin-tuck-head-lift-hold', 'shaker-head-lift', 'kneeling-neck-nod-turn', 'neck-turn-stretch', 'scalene-stretch', 'suboccipital-ball-release', 'deep-rib-breathing', 'huff-cough', 'lions-breath', 'ear-pressure-swallow', 'pursed-lip-breathing'];
const BODY = ['finger-side-squeeze', 'finger-spread-close', 'index-finger-push-out', 'little-finger-push-out', 'tabletop-fingers', 'thumb-opposition', 'finger-lifts', 'tendon-glides', 'two-ball-rolling', 'rubber-bar-twist', 'rubber-bar-reverse-twist', 'wrist-gyro-ball', 'hook-fist-stretch', 'hand-web-massage',
  'belly-press-hold', 'seated-press-up', 'levator-ball-release', 'side-lying-rib-stretch', 'pec-bounce', 'glute-squeeze', 'shoulder-blade-circles', 'multifidus-squeeze', 'side-lying-hip-hike', 'belly-roll', 'hip-hike-step', 'reverse-clamshell', 'banded-shin-turn-in', 'seated-shin-turns',
  'side-lying-tfl-stretch', 'plantar-fascia-stretch', 'big-toe-wall-stretch', 'toe-squeeze', 'prone-heel-squeeze', 'front-kegel', 'after-pee-squeeze', 'quad-set', 'tense-and-let-go', 'hula-hoop'];
const SKILLS = ['pec-bounce', 'shoulder-blade-circles', 'glute-squeeze', 'quad-set', 'tense-and-let-go', 'hula-hoop', 'ear-pressure-swallow', 'look-far-break', 'huff-cough', 'deep-rib-breathing', 'pursed-lip-breathing', 'shoulder-pendulum', 'finger-wall-walk', 'ankle-pumps', 'ankle-alphabet',
  'mountain-pose', 'corpse-pose', 'crocodile-pose', 'yoga-nidra', 'three-part-breath', 'ujjayi-breathing', 'alternate-nostril-breathing', 'humming-bee-breath', 'cooling-breath', 'skull-shining-breath', 'bellows-breath', 'interrupted-breath'];   // a skill, a rest, a breath or a few squeezes with no load are no set for anything

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof neglectedMuscles === 'function' && typeof difficultyOverrides !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('every new exercise is there with its text, its level, what it works and a drawing of its own', async ({ page }) => {
  test.setTimeout(120000);   // 583 drawings, five views each
  const r = await page.evaluate(SKILLS => { const bad = [], sig = new Map(), ids = [], src = EXTRA_VARIATIONS.concat(...EXTRA_FAMILIES.map(f => f.variations)); let n = 0;
    VAR_INDEX.forEach((i, u) => { const h = parseInt(u.slice(4, 8), 16); if (!u.startsWith('b1a1') || h < 0x580 || h > 0x7ff) return; n++; const id = i.variation.id, v = src.find(x => x.id === id), c = muscleContribForVar(u), st = stretchTargets(u); ids.push(id);
      if (!(v.cue && v.setup.length > 0 && v.movement.length > 1 && v.mistakes.length > 1 && Object.keys(v.programming).length && (!v.tip || v.tip.length > 20))) bad.push(id + ': text');
      if (/—|undefined/.test([v.title, v.best, v.cue, v.tip, v.warning].concat(v.setup, v.movement, v.mistakes).join(' '))) bad.push(id + ': wording');
      if (!difficultyOverrides[id]) bad.push(id + ': level'); if (!c && !st.length && !SKILLS.includes(id)) bad.push(id + ': works nothing'); const o = exerciseOrigin(v, i.family); if (!o || !o.sys) bad.push(id + ': no origin');
      const s = rsRoutedSpec(id); if (!s) { bad.push(id + ': no drawing'); return; } const T = rsTotal(s), k = JSON.stringify([0.12, 0.35, 0.6, 0.85].map(q => { const J = rsFrameAt(s, q * T); return [J.fc || 0, J.hy || 0, J.hs || 0, J.fpitch || 0, s.hcu ? JSON.stringify(s.hcu(J)) : 0, J.breath || 0, J.ribs || 0].concat(J.legs.concat(J.arms).map(l => (l.ankle || l.grip).map(Math.round).concat(l.toeOut || 0))); }).concat(s.phases.map(p => p.label)));
      if (sig.has(k)) bad.push(id + ' is drawn as ' + sig.get(k)); sig.set(k, id);
      ['front', 'side', 'three', 'back', 'reel'].forEach(w => { if (/NaN|undefined/.test(rsStageSvg(s, T * 0.4, w, { noPath: true }))) bad.push(id + ' ' + w + ': broken'); }); });
    return { bad, n, ids }; }, SKILLS);
  expect(r.bad).toEqual([]); expect(r.n, '88 of feat 955, the 79 missing ones of feat 963 the 99 of yoga, feat 975, and the 317 of Pilates, feats 976 to 978').toBe(583); expect(r.ids).toEqual(expect.arrayContaining(FACE.concat(EYES, VOICE, HEAD, BODY)));
});

test('the face, the eyes, the jaw sliders, the throat and the voice are muscles of the model, and quiet until you train them', async ({ page }) => {
  const r = await page.evaluate(() => { const g = id => MUSCLE_GROUPS_MODEL.find(x => x.group === id).muscles.map(m => m.id), bp = id => getBP(FAMILIES.find(f => f.id === id)); state.sessions = [];
    return { face: g('face'), jaw: g('jaw'), mouth: g('mouth'), bps: ['face-training', 'eye-training', 'voice-training'].map(bp), listed: BODY_PARTS.includes('face') && !!BP_LABELS.face, status: muscleVolStatusMap('muscle').forehead, split: Object.keys(GROUP_TARGETS), minor: MINOR_BPS.has('face'), glossed: ['forehead', 'eyelids', 'smile', 'chin-neck', 'scalp-ears', 'eye-movers', 'pterygoids', 'throat', 'voice'].filter(id => !glossary.some(q => q.term === MUSCLE_GLOSS_TERM[id])) }; });
  expect(r.face).toEqual(['forehead', 'eyelids', 'smile', 'chin-neck', 'scalp-ears', 'eye-movers']); expect(r.jaw).toEqual(['masseter', 'pterygoids']); expect(r.mouth).toEqual(expect.arrayContaining(['throat', 'voice']));
  expect(r.bps).toEqual(['face', 'face', 'mouth']); expect(r.listed).toBe(true); expect(r.status).toBe('neutral'); expect(r.split).not.toContain('face'); expect(r.minor).toBe(true); expect(r.glossed, 'each has its glossary entry').toEqual([]);
});

test('the credit an audit of every muscle put right', async ({ page }) => {
  const r = await page.evaluate(() => { const o = {}; const top = c => c && Object.keys(c).sort((a, b) => c[b] - c[a])[0]; VAR_INDEX.forEach((i, u) => { const c = muscleContribForVar(u); o[i.variation.id] = o[i.variation.id] || [top(c && toMuscleContrib(c)), c ? toMuscleContrib(c) : null]; }); return o; });
  expect(r['resisted-lateral-jaw-shift'][0], 'the masseter does not slide the jaw').toBe('pterygoids'); expect(r['resisted-jaw-opening'][1].masseter || 0).toBe(0);
  expect(r['reverse-wrist-curl'][0], 'a reverse wrist curl trains the back of the forearm').toBe('forearm-extensors'); expect(r['wrist-curl-extensor'][0]).toBe('forearm-extensors');
  expect(r['seated-calf'][0], 'a bent knee takes the gastrocnemius out').toBe('soleus'); expect(r['bent-knee-wall-calf-raise'][0]).toBe('soleus'); expect(r['standing-calf'][0]).toBe('gastrocnemius');
  expect(r['side-plank'][0], 'a side plank is not a crunch').not.toBe('rectus-abdominis'); expect(r['glute-med-side-leg-raise'][0], 'the side-lying leg lift credited nothing').toBe('glute-med-min'); expect(r['neck-lateral-raise'][1]['neck-flexors']).toBeGreaterThan(0.6);
  expect(r['side-plank'][1]['quadratus-lumborum'], 'the side of the low back holds a side plank').toBeGreaterThan(0.2); expect(r['suitcase-carry'][1]['quadratus-lumborum']).toBeGreaterThan(0.1); expect(r['db-pronation-supination'][0]).toBe('forearm-rotators');
  expect(r['bb-back-squat'][1].adductors, 'a squat grows the adductors, not the hamstrings').toBeCloseTo(0.15, 5); expect(r['bb-back-squat'][1].hamstrings || 0).toBe(0); expect(r['cable-kickback'][0], 'a kickback is glute max work').toBe('glute-max'); expect(r['ez-reverse-curl'][1]['forearm-extensors']).toBeGreaterThan(0.2);
  expect(r['front-lever-hold'][0]).toBe('lats'); expect(r['trap-3-raise'][0]).toBe('traps'); expect(r['rucking'][1]['forearm-flexors'] || 0, 'a backpack is not grip work').toBe(0);
  for (const id of ['trx-hamstring-stretch', 'elephant-walk', 'sleeper-stretch', 'pec-bounce']) expect(r[id][1], id + ' trains nothing').toBe(null);
  expect(r['diamond-push-up'][1].triceps, 'a push-up is not the chest alone').toBeGreaterThan(0.2); expect(r['sphinx-push-up'][0]).toBe('triceps'); expect(r['conventional-dl'][1]['forearm-flexors'], 'the hands hold the bar').toBeGreaterThan(0.03); expect(r['pull-up-pronated'][1].brachialis).toBeGreaterThan(0.03); expect(r['hook-bb-row'][1]['forearm-flexors'] || 0, 'hooks do the holding').toBe(0);
  expect(r['br-squat-hold-waves'][1].quads, 'waves in a squat work the legs too').toBeGreaterThan(0.2);
  const steps = await page.evaluate(() => { const u = id => [...VAR_INDEX].find(([, i]) => i.variation.id === id)[0]; return ['conventional-dl', 'bb-bent-row', 'pull-up-pronated', 'wrist-curl-flexor', 'gripper-crush'].map(id => varHitsMuscle(u(id), 'forearms', 'group', true)); });
  expect(steps, 'a pull is still no forearm exercise in a plan step').toEqual([false, false, false, true, true]);
});

test('the close-up moves what the exercise moves: the brow up, one side at a time, the eyes, the jaw, the lids, the tongue', async ({ page }) => {
  const r = await page.evaluate(() => { const draw = (id, s, v) => { const sp = rsRoutedSpec(id), J = rsRigFrame(sp, s); const h = document.createElement('div'); h.innerHTML = '<svg>' + rsFaceSvg(sp, J, v || sp.view0, { m: {} }, 'm', {}).body + '</svg>'; return h; };
    const y0 = p => { const n = p.getAttribute('d').match(/-?[\d.]+/g).map(Number); return n[1]; }, brows = (id, s) => [...draw(id, s).querySelectorAll('.rs-brow')].map(y0), iris = (id, s, v) => [...draw(id, s, v).querySelectorAll('.rs-eye')].map(e => +e.getAttribute('cx'));
    const lit = (id, t, v) => { const h = document.createElement('div'); h.innerHTML = rsStageSvg(rsRoutedSpec(id), t, v || rsRoutedSpec(id).view0, { noPath: true }); return [...new Set([...h.querySelectorAll('.rs-muscle.on')].map(e => e.dataset.m))]; };
    const b0 = brows('eyebrow-raise', 0), b1 = brows('eyebrow-raise', 1), o = brows('one-eyebrow-raise', 0.25), j0 = iris('eye-tracking', 0.65, 'front'), j1 = iris('eye-tracking', 0.85, 'front'), c0 = iris('pencil-push-ups', 0, 'front'), c1 = iris('pencil-push-ups', 1, 'front');
    return { rise: b0.map((y, i) => y - b1[i]), one: [b0[0] - o[0], b0[1] - o[1]], jump: j1.map((x, i) => x - j0[i]), cross: [c0[0] - c0[1], c1[0] - c1[1]].map(Math.abs), shut: iris('full-blink-drill', 1).length, open: iris('full-blink-drill', 0).length,
      lit: { brow: lit('eyebrow-raise', 2.5), smile: lit('one-sided-smile', 0.9), jaw: lit('jaw-push-forward', 3.5), swallow: lit('effortful-swallow', 2.6), nod: lit('lying-chin-nod', 4), old: lit('tongue-press-palate', 3) }, face: ['soft-palate-lift', 'cheek-suction-hold', 'lip-seal-pull', 'tongue-spoon-push', 'jaw-exerciser-reps', 'resisted-jaw-opening', 'chin-tuck-against-resistance'].filter(id => !rsRoutedSpec(id).face) }; });
  r.rise.forEach(d => expect(d, 'both brows go up').toBeGreaterThan(8)); expect(r.one[0], 'one brow up').toBeGreaterThan(8); expect(r.one[1], 'the other stays').toBeLessThan(1);
  r.jump.forEach(d => expect(d, 'both eyes jump across').toBeGreaterThan(12)); expect(r.cross[0] - r.cross[1], 'the eyes turn in').toBeGreaterThan(10); expect([r.open, r.shut], 'the lids cover the eyes').toEqual([2, 0]);
  expect(r.lit.brow).toEqual(['forehead']); expect(r.lit.smile).toEqual(['smile']); expect(r.lit.jaw).toContain('jawSide'); expect(r.lit.swallow).toEqual(expect.arrayContaining(['throat', 'tongue'])); expect(r.lit.nod).toEqual(['neckDeep']); expect(r.lit.old).toContain('tongue');
  expect(r.face, 'the older mouth and jaw drills are on the close-up too').toEqual([]);
});

test('"Head & Neck" is a category now, in the picker and on the Reference page', async ({ page }) => {
  const r = await page.evaluate(async () => { const at = (m, s) => { modalState.pickerMega = m; modalState.pickerSub = s; modalState.pickerEquip = 'all'; modalState.pickerSearch = ''; modalState.planStepFilter = null; return filterVariations().map(g => g.family.id); };
    const out = { order: MEGA_ORDER, head: at('head', 'all'), eyes: at('head', 'eyes'), voice: at('head', 'voice'), push: at('push', 'all').includes('neck-training') };
    navTo('reference'); await new Promise(q => setTimeout(q, 300)); setRefCat('head'); out.ref = [...document.querySelectorAll('.exercise[data-id^="ref-"]')].map(e => e.dataset.id.slice(4)); setRefCat('head', 'face'); out.refFace = [...document.querySelectorAll('.exercise[data-id^="ref-"]')].map(e => e.dataset.id.slice(4)); return out; });
  expect(r.order.slice(0, 6)).toEqual(['all', 'push', 'pull', 'lower', 'core', 'full']); expect(r.order).toContain('head');
  expect(r.head.sort()).toEqual(['eye-training', 'face-training', 'jaw-training', 'mouth-training', 'neck-training', 'voice-training']); expect(r.eyes).toEqual(['eye-training']); expect(r.voice).toEqual(['voice-training']); expect(r.push).toBe(false);
  expect(r.ref.sort()).toEqual(r.head.sort()); expect(r.refFace).toEqual(['face-training']);
});

test('the Volume page says what you are leaving out, and a tap shows how to train it', async ({ page }) => {
  await page.evaluate(() => { const u = id => [...VAR_INDEX].find(([, i]) => i.variation.id === id)[0], day = d => new Date(Date.now() - d * 864e5).toISOString(); state.sessions = [];
    state.sessions = [[60, ['eyebrow-raise']], [10, ['barbell-back-squat', 'bb-back-squat', 'back-squat'].filter(id => [...VAR_INDEX.values()].some(i => i.variation.id === id)).slice(0, 1)], [2, ['pencil-push-ups', 'jaw-yawn-stretch']]].map(([d, ids], i) => ({ id: 'n' + i, date: day(d), exercises: ids.map(id => ({ varUuid: u(id), sets: [{ r: 10 }, { r: 10 }, { r: 10 }] })) })); navTo('volume'); });
  await page.waitForSelector('#neg-card');
  const r = await page.evaluate(() => { const n = neglectedMuscles(), id = x => n.find(m => m.id === x); return { eye: !!id('eye-movers'), stretched: !!id('masseter'), brow: id('forehead'), ears: id('scalp-ears'), first: n[0].minor, folded: !document.querySelector('#neg-card').open, tiles: document.querySelectorAll('#neg-card .neg-tile').length, count: n.length, title: document.querySelector('#neg-card .card-title').textContent }; });
  expect(r.eye, 'trained this week').toBe(false); expect(r.stretched, 'a stretch counts as attention').toBe(false); expect(r.brow.last, 'two months ago is too long').toBeGreaterThan(0); expect(r.ears.last, 'never').toBe(0);
  expect(r.first, 'a main muscle comes before an ear').toBe(false); expect(r.folded).toBe(true); expect(r.tiles).toBe(r.count); expect(r.title).toContain(String(r.count));
  await page.locator('#neg-card > summary').click(); await page.locator('[data-neg="scalp-ears"]').click();
  const sheet = page.locator('.choice-sheet'); await expect(sheet).toContainText('Ear Wiggle'); await page.waitForTimeout(450); await sheet.getByText('Ear Wiggle').click();
  await expect.poll(() => page.evaluate(() => [currentPage, (document.getElementById('ref-search') || {}).value])).toEqual(['reference', 'Ear Wiggle']);
});

test('the list is fair: push-ups reach the triceps, a run the calves, a foam roller its muscle, and a big bar hides no part that got nothing', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => { const e = [...VAR_INDEX].find(([, i]) => i.variation.id === id); if (!e) throw new Error('no ' + id); return e[0]; };
    const left = (...ids) => { state.sessions = [0, 1].map(d => ({ id: 'f' + d, date: new Date(Date.now() - (d + 1) * 864e5).toISOString(), exercises: ids.map(id => ({ varUuid: u(id), sets: Array(5).fill({ r: 10 }) })) })); return neglectedMuscles().map(m => m.id); };
    const ran = left('easy-recovery-run'), hinge = left('conventional-dl', 'bb-back-squat'); return { push: left('diamond-push-up'), run: ran, foam: left('foam-lats'), hinge, curl: left('conventional-dl', 'lying-leg-curl', 'standard-leg-ext'), none: left('eyebrow-raise'),
      rhomb: exercisesForMuscle('rhomboids').length, short: exercisesForMuscle('ham-short').map(x => x.title), rf: exercisesForMuscle('rectus-femoris').map(x => x.title), labels: neglectLabel('ham-short') }; });
  expect(r.push).not.toContain('triceps'); expect(r.push).toContain('lats'); expect(r.run).not.toContain('gastrocnemius'); expect(r.run).toContain('triceps'); expect(r.foam).not.toContain('lats');
  expect(r.hinge, 'hinges never bend the knee, squats hardly train the long front thigh muscle').toEqual(expect.arrayContaining(['ham-short', 'rectus-femoris'])); expect(r.hinge).not.toContain('hamstrings'); expect(r.curl).not.toContain('ham-short'); expect(r.curl).not.toContain('rectus-femoris');
  expect(r.none, 'a part is named only when its muscle was trained').not.toContain('ham-short'); expect(r.none).toContain('hamstrings'); expect(r.rhomb, 'a row or two to pick from').toBeGreaterThan(5); expect(r.short).toContain('Lying Leg Curl'); expect(r.rf).toContain('Leg Extension, Toes Out'); expect(r.labels).toContain('short head');
});

test('the muscle map has a face, and shows it close up once something on it was trained', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => [...VAR_INDEX].find(([, i]) => i.variation.id === id)[0], log = ids => { state.sessions = [{ id: 'm', date: new Date().toISOString(), exercises: ids.map(id => ({ varUuid: u(id), sets: [{ r: 10 }, { r: 10 }] })) }]; };
    log(['eyebrow-raise', 'full-blink-drill', 'one-sided-smile', 'platysma-grimace', 'ear-wiggle', 'pencil-push-ups', 'humming', 'effortful-swallow']); const v = heatRegionValues('muscle', 0), svg = anatomyHeatmapSvg(v), on = id => new RegExp(`data-hm-mus="${id}"[^>]*style="fill:hsla`).test(svg), face = faceHeatHtml(v);
    log(['standing-calf']); const none = faceHeatHtml(heatRegionValues('muscle', 0)); const na = (anatomyHeatmapSvg(heatRegionValues('head', 0)).match(/hm-region na/g) || []).length;
    return { off: ['forehead', 'eyelids', 'smile', 'chin-neck', 'scalp-ears', 'eye-movers', 'voice', 'throat'].filter(id => !on(id)), lit: ['forehead', 'eyelids', 'smile', 'chin', 'voice', 'throat'].filter(m => !face.includes('data-m="' + m + '"')), none, na }; });
  expect(r.off).toEqual([]); expect(r.lit).toEqual([]); expect(r.none, 'a leg day has no face').toBe(''); expect(r.na).toBe(0);
});

test('searching for a face, an eye or a voice exercise finds them by name', async ({ page }) => {
  const r = await page.evaluate(() => { const find = q => { const Q = parsePickerQuery(q), out = []; FAMILIES.forEach(f => f.variations.forEach(v => { if (pickerQueryMatch(Q, v, f, 'name')) out.push(v.id); })); return out; }; return { face: find('face'), eye: find('eye'), voice: find('voice'), tmj: find('tmj'), sldl: find('sldl').length }; });
  expect(r.face).toEqual(expect.arrayContaining(['eyebrow-raise', 'cheek-lifter', 'ear-wiggle', 'cheek-puff-pass'])); expect(r.eye).toEqual(expect.arrayContaining(['pencil-push-ups', 'brock-string', 'gaze-hold-head-turns', 'full-blink-drill'])); expect(r.voice).toEqual(expect.arrayContaining(['humming', 'straw-bubbles', 'singing-practice']));
  expect(r.tmj).toEqual(expect.arrayContaining(['jaw-push-forward', 'goldfish-jaw-opening', 'jaw-temple-massage'])); expect(r.sldl, 'an alias a stray comment had switched off').toBeGreaterThan(0);
});

test('the hand close-up moves each finger on its own, and the older band drills are drawn on it', async ({ page }) => {
  const r = await page.evaluate(() => { const at = (id, s) => rsRoutedSpec(id).hcu({ s }), tips = h => [0, 1, 2, 3].map(i => rsHandFinger(h, i).pts[3]), D = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const sp0 = tips(at('finger-spread-close', 0)[0]), sp1 = tips(at('finger-spread-close', 1)[0]), op = at('thumb-opposition', 1)[0], tab = rsHandFinger(at('tabletop-fingers', 1)[0], 1), lift = [0.29, 0.49, 0.69, 0.89].map(s => at('finger-lifts', s)[0].f1.map(v => v < -5)), bar = at('rubber-bar-twist', 1 / 3);
    const lit = (id, t, v) => { const h = document.createElement('div'), s = rsRoutedSpec(id); h.innerHTML = rsStageSvg(s, t, v || s.view0, { noPath: true }); return [...new Set([...h.querySelectorAll('.rs-muscle.on')].map(e => e.dataset.m))]; };
    return { fan: [D(sp0[0], sp0[3]), D(sp1[0], sp1[3])], meet: D(op.tt, rsHandFinger(op, 3).pts[3]), flat: tab.ds.map(d => d[2]), lift, wrists: bar.map(h => Math.sign(Math.round(h.dir[1] * 10))), one: bar.length,
      hand: ['thumb-abduction-band', 'finger-extension-band', 'wrist-gyro-ball', 'hook-fist-stretch'].map(id => !!rsRoutedSpec(id).hcu), lit: { web: lit('index-finger-push-out', 4), edge: lit('little-finger-push-out', 4), ext: lit('rubber-bar-twist', 4), flex: lit('rubber-bar-reverse-twist', 4, 'side') } }; });
  expect(r.fan[1], 'the fingers fan apart').toBeGreaterThan(r.fan[0] + 5); expect(r.meet, 'the thumb reaches the little finger').toBeLessThan(1.6); r.flat.forEach(z => expect(z, 'straight fingers, level with the floor').toBeGreaterThan(0.98));
  expect(r.lift, 'one finger at a time').toEqual([[true, false, false, false], [false, true, false, false], [false, false, true, false], [false, false, false, true]]); expect(r.wrists, 'one wrist bent back, the other forward: the bar is wound up').toEqual([1, -1]); expect(r.hand).toEqual([true, true, true, true]);
  expect(r.lit.web).toContain('web'); expect(r.lit.edge).toEqual(['edge']); expect(r.lit.ext).toEqual(['ext']); expect(r.lit.flex).toEqual(['flex']);
});

test('a muscle can work on one side only: the free hip hitches, the pecs take turns, the belly rolls from the top down', async ({ page }) => {
  const r = await page.evaluate(() => { const lit = (id, t, m) => { const s = rsRoutedSpec(id), h = document.createElement('div'); h.innerHTML = rsStageSvg(s, t, s.view0, { noPath: true }); return [...h.querySelectorAll('.rs-muscle.on[data-m="' + m + '"]')].map(e => +e.getAttribute('cx')); };
    const J = s => rsRigFrame(rsRoutedSpec('hip-hike-step'), s), hip = s => J(s).legs[0].hip[1] - J(s).legs[1].hip[1], belly = s => rsRigFrame(rsRoutedSpec('belly-roll'), s).absg.slice(0, 3);
    return { drop: hip(0), hitch: hip(1), stand: [0, 1].map(s => J(s).legs[1].ankle[1]), free: J(0).legs[0].ankle[1], ql: lit('hip-hike-step', 4.3, 'ql').length, left: lit('pec-bounce', 0.9, 'pecs'), right: lit('pec-bounce', 2.6, 'pecs'), top: belly(0.18), low: belly(0.54) }; });
  expect(r.drop, 'the free side sinks').toBeLessThan(-6); expect(r.hitch, 'then rises past level').toBeGreaterThan(4); expect(Math.abs(r.stand[0] - r.stand[1]), 'the standing foot does not move').toBeLessThan(0.5); expect(r.free, 'and the free foot never lands').toBeGreaterThan(11); expect(r.ql, 'one side of the low back').toBe(1);
  expect(Math.min(...r.left), 'the figure faces you: its left is on your right').toBeGreaterThan(Math.max(...r.right)); expect(r.top[2], 'the upper belly first').toBeGreaterThan(r.top[0]); expect(r.low[0], 'then the lower').toBeGreaterThan(r.low[2]);
});

test('an exercise can be found by the name of its muscle', async ({ page }) => {
  const r = await page.evaluate(() => { const find = q => { const Q = parsePickerQuery(q), out = []; FAMILIES.forEach(f => f.variations.forEach(v => { if (pickerQueryMatch(Q, v, f, 'name')) out.push(v.id); })); return out; }; const o = {}; ['quadratus lumborum', 'popliteus', 'pec minor', 'lumbricals', 'levator scapulae', 'subscapularis', 'multifidus', 'tfl', 'piriformis', 'supinator', 'plantar fascia', 'tennis elbow'].forEach(q => { o[q] = find(q); }); return o; });
  for (const [q, id] of [['quadratus lumborum', 'side-plank'], ['popliteus', 'banded-shin-turn-in'], ['pec minor', 'dip-shrug'], ['lumbricals', 'tabletop-fingers'], ['levator scapulae', 'levator-ball-release'], ['subscapularis', 'belly-press-hold'], ['multifidus', 'bird-dog'], ['tfl', 'side-lying-tfl-stretch'], ['piriformis', 'prone-heel-squeeze'], ['supinator', 'db-pronation-supination'], ['plantar fascia', 'plantar-fascia-stretch'], ['tennis elbow', 'rubber-bar-twist']]) expect(r[q], q).toContain(id);
});

test('the anatomy page has a chart of the face: a name lights its muscle and says what it does', async ({ page }) => {
  await page.evaluate(() => navTo('anatomy')); await page.waitForSelector('#face-chart'); const names = await page.locator('#face-chart [data-face-m]').allTextContents(); expect(names).toEqual(expect.arrayContaining(['Frontalis', 'Masseter', 'Platysma', 'Deep Neck Flexors'])); expect(names.length).toBeGreaterThan(18);
  await page.evaluate(() => document.querySelector('#face-chart [data-face-m="temple"]').click()); const r = await page.evaluate(() => ({ lit: [...new Set([...document.querySelectorAll('#face-chart .rs-muscle.on')].map(e => e.dataset.m))], def: document.querySelector('.face-chart-def').textContent, missing: FACE_CHART.filter(q => !glossary.some(g => g.term === q[1])).map(q => q[1]) }));
  expect(r.lit).toEqual(['temple']); expect(r.def).toContain('Temporalis'); expect(r.missing, 'every name has its glossary entry').toEqual([]);
});

test('every exercise has its entry and its words in the Reference, and one opened from elsewhere is really there', async ({ page }) => {
  const r = await page.evaluate(async () => { const have = new Map(); exercises.forEach(e => (e.variations || []).forEach(v => have.set(v.uuid, v))); const missing = [], bare = [];
    VAR_INDEX.forEach((i, u) => { if (isSuppressedVar(u) || i._custom) return; const v = have.get(u); if (!v) missing.push(i.family.id + '/' + i.variation.id); else if (EXTRA_FAMILIES.concat({ variations: EXTRA_VARIATIONS }).some(f => f.variations.some(x => x.uuid === u && (x.setup || []).length)) && !(v.setup || []).length) bare.push(i.variation.id); });
    const u = id => [...VAR_INDEX].find(([, i]) => i.variation.id === id)[0], open = []; navTo('reference'); await new Promise(q => setTimeout(q, 200)); setRefCat('push');
    for (const id of ['short-foot', 'tongue-press-palate', 'lying-chin-nod', 'seated-calf']) { openReferenceFor(u(id)); await new Promise(q => setTimeout(q, 60)); open.push(!!document.querySelector('#panel-reference .variation.open[data-uuid="' + u(id) + '"]')); }
    return { missing, bare, open, neck: exercises.filter(e => headPart(e) === 'neck').map(e => e.variations.length) }; });
  expect(r.missing).toEqual([]); expect(r.bare, 'no exercise loses its instructions').toEqual([]); expect(r.open, 'also with another category left on').toEqual([true, true, true, true]); expect(r.neck, 'one neck card with all of them').toEqual([25]);
});

test('the small drills are filed, logged, timed and judged as what they are', async ({ page }) => {
  const r = await page.evaluate(() => { const u = id => { const e = [...VAR_INDEX].find(([, i]) => i.variation.id === id); if (!e) throw new Error(id); return e[0]; }, day = d => new Date(Date.now() - d * 864e5).toISOString(), M = id => exMode(u(id));
    const bp = getBP(FAMILIES.find(f => f.id === 'hand-training')), alts = computeAlternatives('pull', 'arms', u('bb-curl')).map(x => x.fam.id), mine = computeAlternatives('pull', 'arms', u('finger-lifts')).map(x => x.fam.id), hike = isSetValid({ w: '', r: 10 }, u('hip-hike-step')), modes = ['near-far-focus', 'jaw-yawn-stretch', 'scalene-stretch', 'plantar-fascia-stretch'].map(id => [M(id).mode, M(id).load]);
    state.sessions = Array.from({ length: 7 }, (_, d) => ({ id: 'd' + d, date: day(0), exercises: [{ varUuid: u('full-blink-drill'), sets: Array(3).fill({ r: 15 }) }] })); const over = /vol-flag high/.test(renderVolumeMuscle('muscle', new Date())), style = _varDimWeights(u('eye-tracking'), 0, 'time');
    const min = id => estimatePlanMinutes(SEED_PLANS.find(p => p.id === id)), eta = planEtaMinutes(SEED_PLANS.find(p => p.id === 'seed-voice-warmup'), 1, null);
    return { bp, alts, mine, hike, modes, over, style, min: ['seed-voice-warmup', 'seed-face-eyes-jaw', 'seed-hands-fingers', 'seed-forgotten-muscles'].map(min), eta, arms: estimatePlanMinutes(SEED_PLANS.find(p => p.id === 'seed-arms')), pos: ['seated-press-up', 'quad-set', 'front-neck-bridge'].map(id => positionForVar(u(id))), hinge: motionForVariation(u('hook-free-top-set')).motion }; });
  expect(r.bp, 'finger drills are not biceps work').toBe('forearms'); expect(r.alts).not.toContain('hand-training'); expect(r.mine.every(f => f === 'hand-training')).toBe(true); expect(r.hike, 'bodyweight first').toBe(true); expect(r.modes.every(m => m[0] === 'time' && m[1] === 'none')).toBe(true);
  expect(r.over, 'a drill done as written is never too much').toBe(false); expect(r.style, 'following a pen is no power training').toBe(null); expect(r.min[0]).toBeLessThanOrEqual(10); expect(r.min[1]).toBeLessThanOrEqual(15); expect(r.min[2]).toBeLessThanOrEqual(15); expect(r.min[3]).toBe(30); expect(r.eta).toBeLessThan(15); expect(r.arms, 'lifting keeps its rests').toBe(45);
  expect(r.pos, 'the movement in general would say the opposite').toEqual([null, null, null]); expect(r.hinge).toBe('hinge');
});

test('a muscle name is matched as a whole word, and everyday searches stay clean', async ({ page }) => {
  const r = await page.evaluate(() => { const find = q => { const Q = parsePickerQuery(q), out = []; FAMILIES.forEach(f => f.variations.forEach(v => { if (!isSuppressedVar(v.uuid) && pickerQueryMatch(Q, v, f, 'name')) out.push(f.id); })); return out; }; return { quads: find('quads'), biceps: find('biceps'), adductor: find('adductor'), eye: find('eye exercises'), femoris: find('biceps femoris'), begun: find('poplit').length }; });
  expect(r.quads).not.toContain('wrist-curl'); expect(r.quads).not.toContain('obliques'); expect(r.biceps).not.toContain('leg-curl'); expect(r.adductor).not.toContain('toe-training'); expect(r.eye).toContain('eye-training'); expect(r.femoris).toContain('leg-curl'); expect(r.femoris).not.toContain('bicep-curl'); expect(r.begun).toBeGreaterThan(0);
});

test('the face chart steps from muscle to muscle where there is no room for the names, and keeps the face in sight', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(() => navTo('anatomy')); await page.waitForSelector('#face-chart'); const c = page.locator('#face-chart'); await c.locator('[data-face-step="1"]').scrollIntoViewIfNeeded(); await expect(c.locator('.face-chart-names')).toBeHidden();
  await c.locator('[data-face-step="1"]').click(); await expect(c.locator('.face-chart-pick')).toHaveText('Frontalis'); expect(await page.evaluate(() => document.activeElement && document.activeElement.dataset.faceStep), 'the pressed button keeps its focus').toBe('1');
  await c.locator('.face-chart-pick').click(); await page.waitForTimeout(450); await page.locator('.choice-sheet').getByText('Buccinator', { exact: true }).click(); await expect(c.locator('.face-chart-pick')).toHaveText('Buccinator'); await expect(c.locator('.face-chart-def')).toContainText('cheek');
  expect(await page.evaluate(() => { const f = document.querySelector('#face-chart .face-chart-figs').getBoundingClientRect(), b = document.getElementById('ref-gloss-chart').getBoundingClientRect(); return f.bottom > b.top + 60 && f.top < b.bottom - 60; }), 'the face is in view').toBe(true);
});
