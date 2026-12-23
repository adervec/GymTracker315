// feat 449 — the mobilization system from Becoming a Supple Leopard. The catalogue already covered
// the book's Category 1/2/3 MOVEMENTS (bar the snatch balance, added here) but had nothing of its
// MOBILIZATION system. 110 named drills grouped by the book's 14 target areas, plus the principles,
// the seven methods and the seven archetypes in the family's general block.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

// The book's Category 1/2/3 movements → the variation that covers each.
const CATEGORY_MOVEMENTS = [
  // Category 1
  ['Air Squat', 'bw-squat'], ['Box Squat', 'box-squat'], ['Back Squat', 'bb-back-squat'],
  ['Front Squat', 'front-squat'], ['Overhead Squat', 'overhead-squat'], ['Deadlift', 'conventional-dl'],
  ['Pushup', 'push-up'], ['Bench Press', 'bb-flat-bench'], ['Dip', 'bodyweight-dip'],
  ['Strict Press', 'bb-ohp'], ['Handstand Pushup', 'handstand-push-up'], ['Pull-up', 'pull-up-pronated'],
  // Category 2
  ['Wall Ball', 'wallball'], ['Push-Press', 'push-press'], ['Box Jump (jumping and landing)', 'box-jump'],
  ['Kettlebell Swing', 'kb-swing-detailed'], ['One-Arm Swing', 'kb-one-arm-swing'],
  ['Rowing', 'row-steady'], ['Kipping Pull-up', 'kipping-pull-up'], ['Snatch Balance', 'snatch-balance'],
  // Category 3
  ['Burpee', 'burpee'], ['Turkish Getup', 'turkish-get-up'], ['Clean', 'power-clean'],
  ['Jerk', 'push-jerk'], ['Snatch', 'power-snatch'], ['Muscle-up', 'muscle-up'],
];

// One representative named drill per target area — the areas themselves are asserted by count below.
// Third: where the mobility map files it, now that the labels are phrases. The map has one area for the lower leg, so 12 and 13 also need their word.
const AREA_SPOTCHECK = [
  ['Area 2 · Upper Back', 'ms-first-rib', 'tspine'],
  ['Area 3 · Posterior Shoulder & Lat', 'ms-banded-overhead-distraction', 'lats'],
  ['Area 4 · Anterior Shoulder & Chest', 'ms-banded-bully', 'chest'],
  ['Area 5 · Arm', 'ms-voodoo-elbow', 'arms'],
  ['Area 6 · Trunk', 'ms-psoas-smash', 'trunk'],
  ['Area 7 · Glutes & Hip Capsule', 'ms-hip-capsule-ir', 'hips'],
  ['Area 8 · Hip Flexors & Quads', 'ms-couch-mobilization', 'hipflex'],
  ['Area 9 · Adductors', 'ms-super-frog', 'adductors'],
  ['Area 10 · Hamstrings', 'ms-super-plates', 'hams'],
  ['Area 11 · Knee', 'ms-gap-and-smash', 'knee'],
  ['Area 12 · Shin', 'ms-medial-shin-floss', 'calves', 'shin'],
  ['Area 13 · Calf', 'ms-banded-heel-cord-anterior', 'calves', 'calf|calves|heel cord'],
  ['Area 14 · Ankle, Foot & Toes', 'ms-ball-whack', 'ankles'],
];

test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0
    && typeof exercises !== 'undefined', null, { timeout: 15000 });
});

test('feat 449 — every Category 1/2/3 movement in the book is trackable', async ({ page }) => {
  const missing = await page.evaluate((rows) => {
    const have = new Set();
    FAMILIES.forEach(f => (f.variations || []).forEach(v => have.add(v.id)));
    return rows.filter(([, id]) => !have.has(id)).map(([label, id]) => label + ' → ' + id);
  }, CATEGORY_MOVEMENTS);
  expect(missing).toEqual([]);
  expect(CATEGORY_MOVEMENTS.length).toBe(26);
});

test('feat 449 — the mobilization drills cover all 13 itemised target areas', async ({ page }) => {
  const r = await page.evaluate((spot) => {
    const fam = FAMILIES.find(f => f.id === 'mobility-system');
    const drills = (fam ? fam.variations : []).map(v => ({ id: v.id, at: mobilityAreasForVar(v.uuid), txt: v.title + ' ' + v.best }));
    const byId = new Set(drills.map(d => d.id));
    const areas = {}, misplaced = [];
    spot.forEach(([a, id, at, word]) => { const here = drills.filter(d => d.at.includes(at) && (!word || new RegExp(word, 'i').test(d.txt)));
      if (here.length) areas[a] = here.length; if (!here.some(d => d.id === id)) misplaced.push(a + ' → ' + id); });
    return { missing: spot.filter(([, id]) => !byId.has(id)).map(([a, id]) => a + ' → ' + id), misplaced, nowhere: drills.filter(d => !d.at.length).map(d => d.id),
      areaCount: Object.keys(areas).length, areas, total: fam ? fam.variations.length : -1 };
  }, AREA_SPOTCHECK);
  expect(r.missing).toEqual([]);
  expect(r.misplaced, 'each representative drill is in its area on the mobility map').toEqual([]);
  expect(r.nowhere, 'every drill is somewhere on the map').toEqual([]);
  // Area 1 (Jaw, Head & Neck) is new in the 2nd edition and no source itemises its drill names, so it
  // is deliberately absent rather than invented — areas 2 through 14 are all represented.
  expect(r.areaCount).toBe(13);
  expect(r.total).toBe(110);
  Object.values(r.areas).forEach(n => expect(n).toBeGreaterThan(3));
});

test('feat 449 — the family is indexed, animates, and is fully documented', async ({ page }) => {
  const r = await page.evaluate(() => {
    const fam = FAMILIES.find(f => f.id === 'mobility-system');
    const ref = exercises.find(e => e.id === 'mobility-system');
    const bad = [], noMotion = [];
    MOBSYS_ROWS.forEach((row, i) => {
      const h = (0x17B + i).toString(16).padStart(4, '0');
      const uuid = 'b1a1' + h + '-' + h + '-4' + h.slice(1) + '-8' + h.slice(1) + '-aaaaaaaa' + h;
      const idx = VAR_INDEX.get(uuid);
      const rv = ref && (ref.variations || []).find(v => v.uuid === uuid);
      if (!idx || idx.variation.id !== row[0] || idx.family.id !== 'mobility-system') { bad.push(row[0] + ' (index)'); return; }
      if (!motionForVariation(uuid)) noMotion.push(row[0]);
      if (!rv || !(rv.setup || []).length || !(rv.movement || []).length
        || !(rv.mistakes || []).length || !Object.keys(rv.programming || {}).length) bad.push(row[0] + ' (thin ref)');
    });
    const g = ref ? ref.general : null;
    const txt = g ? (g.setup.join(' ') + ' ' + g.movement.join(' ') + ' ' + g.mistakes.join(' ')) : '';
    return { bad, noMotion, rows: MOBSYS_ROWS.length,
      famCount: fam ? fam.variations.length : -1, refCount: ref ? ref.variations.length : -1,
      mega: fam && fam.mega,
      // the principles, the seven methods and the seven archetypes all live in the general block
      principles: ['Squeeze your glutes, pull your ribs down, tighten your belly, then set your head and shoulders over your trunk',
        'above and below the place that hurts, not on the sore spot itself', '(flexion), turn it outward', '(extension), turn it inward',
        'overhead, press, hang or front rack', 'squat (which includes the deadlift), one-legged squat (pistol) or lunge', 'cannot fix a bad position halfway through a rep'].filter(k => !txt.includes(k)),
      methods: ['pressure wave', 'contract and relax', 'smash and floss', 'With a band on the joint',
        'rock slowly in and out', 'floss with a compression wrap', 'Move for 2 minutes at most, then take it off', 'bend the joint over it'].filter(k => !txt.includes(k)),
      retest: /then test it again/i.test((ref && ref.quickCue) || ''),
      inExport: buildReferenceHtml().includes('<h3>Mobility System (Supple Leopard)</h3>') };
  });
  expect(r.rows).toBe(110);
  expect(r.bad).toEqual([]);
  expect(r.noMotion).toEqual([]);
  expect(r.famCount).toBe(110);
  expect(r.refCount).toBe(110);
  expect(r.mega).toBe('mobility');
  expect(r.principles).toEqual([]);
  expect(r.methods).toEqual([]);
  expect(r.retest).toBe(true);
  expect(r.inExport).toBe(true);
});

test('feat 449 — the compact-row uuid ranges still never overlap', async ({ page }) => {
  const r = await page.evaluate(() => {
    const seen = new Map(), clash = [];
    [['mace', MACE_CLUB_ROWS, 0x30], ['kb', KB_ROWS, 0x89], ['ybell', YBELL_ROWS, 0xC0],
     ['trx', TRX_ROWS, 0xF8], ['swissball', SWISSBALL_ROWS, 0x12E], ['mobsys', MOBSYS_ROWS, 0x17B]]
      .forEach(([name, rows, base]) => rows.forEach((_, i) => {
        const slot = base + i;
        if (seen.has(slot)) clash.push(name + ' overlaps ' + seen.get(slot) + ' at 0x' + slot.toString(16));
        seen.set(slot, name);
      }));
    const uuids = new Map();
    FAMILIES.forEach(f => (f.variations || []).forEach(v => uuids.set(v.uuid, (uuids.get(v.uuid) || 0) + 1)));
    return { clash, dupUuids: [...uuids].filter(([, n]) => n > 1).map(([u]) => u), slots: seen.size };
  });
  expect(r.clash).toEqual([]);
  expect(r.dupUuids).toEqual([]);
  expect(r.slots).toBe(89 + 55 + 56 + 54 + 77 + 110);
});
