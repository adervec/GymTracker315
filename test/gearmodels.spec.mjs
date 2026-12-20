// feat 918 — 3D models of the cable attachments: every model draws, the Equipment page shows them, an exercise's
// attachment choices carry the picture, and the sheet turns, steps and closes.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof gearSvg === 'function' && typeof renderEquipmentPage === 'function' && VAR_INDEX.size > 0);
});

test('every model draws at any turn, inside its frame, and a grip is never hidden by its own bar', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], box = document.createElement('div'); document.body.appendChild(box);
    Object.keys(GEAR).forEach(id => { const g = GEAR[id]; if (!g.name || !g.look || g.look.length < 40) bad.push(id + ' text');
      [0, 0.55, 1.57, 3.1, -1].forEach(y => { [false, true].forEach(tight => { const v = gearSvg(id, y, 100, '', tight); if (!/<polyline|<circle/.test(v) || /NaN|undefined|Infinity/.test(v)) bad.push(id + ' draw ' + y);
        box.innerHTML = v; const s = box.firstElementChild, vb = s.viewBox.baseVal, bb = s.getBBox(); if (bb.x < vb.x - 1.5 || bb.y < vb.y - 1.5 || bb.x + bb.width > vb.x + vb.width + 1.5 || bb.y + bb.height > vb.y + vb.height + 1.5) bad.push(id + ' frame ' + y + (tight ? ' tight' : '')); }); }); });
    // the straight bar from both sides: its two black grips are the last tubes drawn, whichever end is the far one
    const lastTwo = y => { box.innerHTML = gearSvg('straight-bar', y); const ps = [...box.querySelectorAll('polyline')], bar = ps.findIndex(p => p.getAttribute('stroke') === GEAR_MAT.steel[1] && p.getAttribute('stroke-width') === '2.8');
      return ps.filter((p, i) => p.getAttribute('stroke') === GEAR_MAT.black[1] && i > bar).length; };
    const out = { bad, n: Object.keys(GEAR).length, grips: [lastTwo(0.55), lastTwo(-0.55), lastTwo(2.6)] }; box.remove(); return out; });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThanOrEqual(15); expect(r.grips).toEqual([2, 2, 2]);
});

test('every attachment choice in the catalogue has a picture, or is one we chose to leave bare', async ({ page }) => {
  const r = await page.evaluate(() => { const none = [], bad = []; Object.values(subvariations).forEach(set => { if (set.label !== 'Attachment') return; set.options.forEach(o => { const g = gearForOption(set.label, o.label); if (!g) none.push(o.label); else if (!GEAR[g]) bad.push(o.label); }); });
    return { none: [...new Set(none)].sort(), bad, other: gearForOption('Stance', 'Wide bar'), wide: gearForOption('Attachment', 'MAG grip (wide)'), neutral: gearForOption('Attachment', 'MAG grip (neutral)'), tri: gearForOption('Attachment', 'V-bar / triangle'), vbar: gearForOption('Attachment', 'V-bar') }; });
  expect(r.bad).toEqual([]); expect(r.none, 'every attachment choice has a model (feat 922: the cambered bar and the double rope)').toEqual([]);
  expect(r.other).toBeNull(); expect(r.wide).toBe('mag-wide'); expect(r.neutral).toBe('mag-neutral'); expect(r.tri).toBe('triangle'); expect(r.vbar).toBe('pressdown-v');
});

test('the Equipment page has the gallery; a tile opens the sheet, which turns by drag, steps and closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const r = await page.evaluate(async () => { navTo('equipment'); const tiles = [...document.querySelectorAll('#gear-gallery .gear-tile')];
    const out = { tiles: tiles.length, small: tiles.filter(t0 => t0.getBoundingClientRect().height < 56).length, wide: document.documentElement.scrollWidth <= window.innerWidth + 1 };
    document.querySelector('#gear-gallery [data-gear="mag-neutral"]').click();
    const sh = document.querySelector('.gear-sheet'); out.name = sh.querySelector('.gear-name').textContent; out.look = sh.querySelector('.gear-look').textContent.length;
    const st = sh.querySelector('.gear-stage'), before = st.innerHTML, b = st.getBoundingClientRect(), ev = (n, x) => st.dispatchEvent(new PointerEvent(n, { bubbles: true, clientX: x, clientY: b.top + 20 }));
    await new Promise(q => setTimeout(q, 200)); out.still = st.innerHTML === before;                       // reduced motion: it does not turn by itself
    ev('pointerdown', b.left + 50); ev('pointermove', b.left + 120); ev('pointerup', b.left + 120); out.turned = st.innerHTML !== before;
    document.querySelector('.gear-sheet [data-gear-step="1"]').click(); out.next = document.querySelector('.gear-name').textContent;
    out.btnH = Math.min(...[...document.querySelectorAll('.gear-btns button')].map(x => Math.round(x.getBoundingClientRect().height)));
    document.querySelector('.gear-sheet [data-gear-close]').click(); out.closed = !document.querySelector('.gear-sheet'); return out; });
  expect(r.tiles).toBeGreaterThanOrEqual(15); expect(r.small).toBe(0); expect(r.wide).toBe(true);
  expect(r.name).toBe('MAG grip, medium (palms in)'); expect(r.look).toBeGreaterThan(40); expect(r.still).toBe(true); expect(r.turned).toBe(true);
  expect(r.next).toBe('MAG grip, close (palms in)'); expect(r.btnH).toBeGreaterThanOrEqual(44); expect(r.closed).toBe(true);
});

test('picking an attachment for a pulldown shows each one, and Compare opens them side by side', async ({ page }) => {
  const r = await page.evaluate(async () => { state.sessions = []; const u = [...VAR_INDEX.entries()].find(([, i]) => i.variation.id === 'standard-pulldown')[0];
    startExerciseFromSuggestion(u); await new Promise(q => setTimeout(q, 300)); document.getElementById('trk-sub-toggle').click(); await new Promise(q => setTimeout(q, 200));
    const chips = [...document.querySelectorAll('#trk-sub-select [data-sub-pick]')], out = { chips: chips.map(c => [c.querySelector('.sub-chip-lbl').textContent, (c.querySelector('[data-gear-model]') || { dataset: {} }).dataset.gearModel || null]) };
    const cmp = document.querySelector('#trk-sub-select .gear-compare'); out.set = cmp.dataset.gearSet; out.h = Math.round(cmp.getBoundingClientRect().height); cmp.click();
    out.sheet = !!document.querySelector('.gear-sheet'); out.steps = document.querySelectorAll('.gear-sheet [data-gear-step]').length; closeGearSheet(); return out; });
  expect(r.chips).toEqual(expect.arrayContaining([['Lat bar (wide)', 'lat-bar'], ['MAG grip (wide)', 'mag-wide']]));
  expect(r.set.split(',')).toEqual(expect.arrayContaining(['lat-bar', 'mag-wide'])); expect(r.h).toBeGreaterThanOrEqual(44); expect(r.sheet).toBe(true); expect(r.steps).toBe(2);
});

// feat 919 — bars and free weights, and the same words meaning different things on a cable and on a rack
test('an EZ bar on a cable and an EZ bar you load are different pictures; the gallery has both groups', async ({ page }) => {
  const r = await page.evaluate(() => { navTo('equipment');
    return { cable: gearForOption('Attachment', 'EZ bar', 'bicep-curl::cable-curl'), free: gearForOption('Bar', 'EZ bar', 'bicep-curl::bb-curl'), push: gearForOption('Bar', 'V-bar', 'tricep-extension::straight-bar-pushdown'),
      skull: gearForOption('Bar', 'Dumbbells', 'tricep-extension::skull-crusher'), carry: ['Heavy dumbbells', 'Kettlebells', 'Trap bar', "Farmer's handles"].map(l => gearForOption('Implement', l, 'loaded-carries::farmers-walk')),
      smith: gearForOption('Implement', 'Smith machine', 'hip-thrust::bb-hip-thrust'), stance: gearForOption('Bar', 'Straight bar', 'some::other'),
      groups: [...document.querySelectorAll('#gear-gallery .gear-group')].map(e => e.textContent), free919: Object.keys(GEAR).filter(id => GEAR[id].group === 'free').length,
      sets: [...new Set([...document.querySelectorAll('#gear-gallery .gear-tile')].map(e => e.dataset.gearSet.split(',').length))].sort((a, b) => a - b) }; });
  expect(r.cable).toBe('ez-bar'); expect(r.free).toBe('ez-curl-bar'); expect(r.push).toBe('pressdown-v'); expect(r.skull).toBe('dumbbell');
  expect(r.carry).toEqual(['dumbbell', 'kettlebell', 'trap-bar', 'farmers-handle']); expect(r.smith).toBeNull(); expect(r.stance).toBeNull();
  expect(r.groups).toEqual(['Cable attachments', 'Bars and free weights']); expect(r.free919).toBe(8); expect(r.sets, 'a tile steps through its own group').toEqual([8, 18]);
});
