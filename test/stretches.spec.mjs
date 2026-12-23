// feat 914 — more static stretches, and every stretch knows the muscles it lengthens (STRETCH_TARGET): the mobility
// map, the picker's search and the exercise page read it, and a stretching plan will.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof STRETCH_ROWS !== 'undefined' && typeof renderModal === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.U = id => { const e = [...VAR_INDEX.entries()].filter(([, i]) => i.variation.id === id); return e.length ? e[0][0] : null; }; });
});

test('the 47 new stretches are in, once each, timed holds with nothing to load', async ({ page }) => {
  const r = await page.evaluate(() => { const titles = new Map(), ids = new Map(); for (const [, i] of VAR_INDEX) { const k = i.variation.title.toLowerCase(); titles.set(k, (titles.get(k) || 0) + 1); ids.set(i.variation.id, (ids.get(i.variation.id) || 0) + 1); }
    return STRETCH_ROWS.map(row => { const [fam, id, title] = row, u = U(id), i = u && VAR_INDEX.get(u);
      return { id, fam: !!i && i.family.id === fam && fam === 'static-stretch', once: ids.get(id) === 1 && titles.get(title.toLowerCase()) === 1, mode: u ? exMode(u).mode : '', diff: difficultyOverrides[id] || '', kit: u ? autoSetupKind(u) : 'missing',
        words: (row.length === 10 || (row.length === 11 && row[10].length > 20)) && row[4].length > 20 && (row[9] === '' || row[9].length > 20) && [[row[5], 5], [row[6], 6], [row[7], 4]].every(([a, most]) => a.split('|').length <= most && a.split('|').every(s => s.trim())) && row[8].split(';').every(p => p.split(':').length === 2),
        draws: !!rsRoutedSpec(id) && rsTotal(rsRoutedSpec(id)) > 0, target: !!STRETCH_TARGET[id] }; }); });
  expect(r.length).toBe(47);
  r.forEach(x => { expect(x.fam, x.id + ' is a static stretch').toBe(true); expect(x.once, x.id + ' has an id and a title of its own').toBe(true); expect(x.mode, x.id + ' is a timed hold').toBe('time');
    expect(['beg', 'int']).toContain(x.diff); expect(x.kit, x.id + ' has nothing to load').toBe(null); expect(x.words, x.id + ' has its text in the shape the app reads').toBe(true);
    expect(x.draws, x.id + ' draws').toBe(true); expect(x.target, x.id + ' names what it stretches').toBe(true); });
});

test('every static stretch names real muscles, and every part of the body has stretches', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], per = {};
    for (const id in STRETCH_TARGET) { if (!U(id)) bad.push('no such exercise: ' + id);
      STRETCH_TARGET[id].split(' ').forEach(m => { if (m[0] === '@') { if (!MOBILITY_AREAS.some(a => a.id === m.slice(1))) bad.push(id + ' ' + m); return; }
        const mu = MUSCLE_INDEX[m]; if (!mu) bad.push(id + ' ' + m); else per[mu.group] = (per[mu.group] || 0) + 1; });
      if (U(id) && !stretchTargets(U(id)).length && (VAR_INDEX.get(U(id)).family.id === 'static-stretch' || !STRETCH_TARGET[id].includes('@'))) bad.push('no muscle: ' + id); }   // feat 959: a mobility drill may name only its @areas
    const untold = [...VAR_INDEX.values()].filter(i => i.family.id === 'static-stretch' && !STRETCH_TARGET[i.variation.id]).map(i => i.variation.id);
    return { bad, untold, groups: MUSCLE_GROUPS_MODEL.filter(g => !MINOR_BPS.has(g.group)).map(g => [g.group, per[g.group] || 0]) }; });
  expect(r.bad).toEqual([]); expect(r.untold, 'every static stretch has its targets').toEqual([]);
  r.groups.forEach(([g, n]) => expect(n, g + ' has at least two stretches').toBeGreaterThanOrEqual(2));
});

test('the mobility map places a stretch by its muscles, not by the words in its title', async ({ page }) => {
  const r = await page.evaluate(() => Object.fromEntries(['wall-calf-stretch', 'chin-tuck-stretch', 'cross-body-glute-stretch', 'knee-to-chest-stretch', 'trx-lat-stretch', 'hero-pose', 'puppy-pose', 'downward-dog', 'bb-flat-bench']
    .map(id => [id, mobilityAreasForVar(U(id))])));
  expect(r['wall-calf-stretch']).toEqual(['calves']);
  expect(r['chin-tuck-stretch'], '"chin to chest" is not a chest stretch').toEqual(['neck']);
  expect(r['cross-body-glute-stretch'], '"opposite shoulder" is not a shoulder stretch').toEqual(['hips']);
  expect(r['knee-to-chest-stretch']).toEqual(['trunk', 'hips']);
  expect(r['trx-lat-stretch'], 'a stretch outside the mobility families counts too').toEqual(['lats', 'trunk']);   // feat 955: its text leans to the side, so the side of the trunk is stretched too
  expect(r['hero-pose']).toEqual(expect.arrayContaining(['hipflex', 'knee', 'ankles']));
  expect(r['puppy-pose']).toEqual(expect.arrayContaining(['tspine', 'lats'])); expect(r['downward-dog']).toEqual(expect.arrayContaining(['shoulders', 'hams', 'calves']));
  expect(r['bb-flat-bench'], 'a lift is not mobility work').toEqual([]);
});

test('a stretch is found by its muscle, and its page says what it stretches', async ({ page }) => {
  const r = await page.evaluate(() => { const u = U('wall-calf-stretch'), i = VAR_INDEX.get(u);
    const fields = pickerSearchFields(i.variation, i.family).muscle;
    pending = { varUuid: u, subUuid: null, sets: [{ w: '', r: '' }] };
    modalState.isEditing = false; modalState.showPicker = false; modalState.supersetMode = false; modalState.exNoteEditing = false; modalState.exCarousel = 'tips'; modalState.tipsExpanded = true;
    renderModal();
    const b = document.querySelector('.tip-block[data-stretches]');
    return { fields, attr: b && b.getAttribute('data-stretches'), label: b && b.querySelector('.tip-block-label').textContent, text: b && b.querySelector('.tip-block-text').textContent }; });
  expect(r.fields).toContain('Gastrocnemius'); expect(r.attr).toBe('gastrocnemius'); expect(r.label).toBe('Stretches'); expect(r.text).toContain('Gastrocnemius');
});
