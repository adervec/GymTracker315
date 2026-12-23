// feats 918, 919, 922, 924 — 3D models of attachments, bars and machines: every model draws and stays in its frame, the choices of an
// exercise carry the pictures, the exercise screen shows what you are using, and the sheet turns, steps, closes and opens an exercise.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof gearPic === 'function' && typeof renderEquipmentPage === 'function' && VAR_INDEX.size > 0);
});

test('every model draws at any turn, inside its frame, with a name and a description', async ({ page }) => {
  const r = await page.evaluate(() => { const bad = [], N = 72;
    Object.keys(GEAR).forEach(id => { const g = GEAR[id]; if (!g.name || !g.look || g.look.length < 40 || g.look.length > 320) bad.push(id + ' text ' + (g.look || '').length);
      const M = gearMesh(id); if (!M || M.T.length < 60 || [...M.V].some(v => !isFinite(v)) || [...M.N].some(v => !isFinite(v))) { bad.push(id + ' mesh'); return; }
      for (const fit of ['fit', null]) for (const yaw of [0, 0.55, 1.57, 3.1, -1]) { const d = g3Draw(M, N, N, yaw, 0.3, fit, !!g.floor), [x0, y0, x1, y1] = d.ink; if (x0 < -0.5 || y0 < -0.5 || x1 > N + 0.5 || y1 > N + 0.5) bad.push(id + ' leaves its frame at ' + yaw + ' ' + fit); let n = 0; for (let i = 3; i < d.px.length; i += 4) if (d.px[i] === 255) n++; if (n < 12) bad.push(id + ' draws nothing at ' + yaw); } });
    return { bad, n: Object.keys(GEAR).length }; });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThanOrEqual(70);
});

test('depth is right: both rubber grips of a straight bar show from either side', async ({ page }) => {
  const r = await page.evaluate(() => { const M = gearMesh('straight-bar'), W = 240, H = 120, halves = yaw => { const d = g3Draw(M, W, H, yaw, 0.3, 'fit', false), n = [0, 0]; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; if (d.px[i + 3] === 255 && d.px[i] < 90) n[x < W / 2 ? 0 : 1]++; } return n; }; return [halves(0.55), halves(-0.55), halves(2.6)]; });
  for (const [a, b] of r) { expect(a, 'the left grip').toBeGreaterThan(120); expect(b, 'the right grip').toBeGreaterThan(120); }
});

test('every attachment choice in the catalogue has a picture', async ({ page }) => {
  const r = await page.evaluate(() => { const none = []; Object.entries(subvariations).forEach(([k, set]) => { if (set.label !== 'Attachment') return; liveSubOptions(set.options).forEach(o => { if (!gearForOption(set.label, o.label, k)) none.push(k + ' ' + o.label); }); });
    const gone = Object.values(GEAR).flatMap(g => g.ex || []).filter(k => ![...VAR_INDEX.values()].some(i => i.family.id + '::' + i.variation.id === k));
    return { none, gone, other: gearForOption('Stance', 'Wide bar'), wide: gearForOption('Attachment', 'MAG grip (wide)'), neutral: gearForOption('Attachment', 'MAG grip (neutral)'), tri: gearForOption('Attachment', 'V-bar / triangle'), vbar: gearForOption('Attachment', 'V-bar') }; });
  expect(r.none).toEqual([]); expect(r.gone, 'a model names an exercise that does not exist').toEqual([]);
  expect(r.other).toBeNull(); expect(r.wide).toMatch(/^mag-/); expect(r.neutral).toMatch(/^mag-/); expect(r.wide).not.toBe(r.neutral); expect(r.tri).toBe('triangle'); expect(r.vbar).toBe('pressdown-v');
});

test('the Equipment page shows one group at a time; a tile opens the sheet, which turns by drag, steps and closes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const r = await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)); navTo('equipment'); const tiles = () => [...document.querySelectorAll('#gear-gallery .gear-tile')];
    const out = { groups: [...document.querySelectorAll('.gear-grp')].map(e => [e.firstChild.textContent, +e.querySelector('i').textContent]), tiles: tiles().length, small: [...tiles(), ...document.querySelectorAll('.gear-grp')].filter(t0 => t0.getBoundingClientRect().height < 44).length, wide: document.documentElement.scrollWidth <= window.innerWidth + 1 };
    await wait(700); out.painted = tiles()[0].querySelector('img').src.length > 400 && !tiles()[0].querySelector('[data-gear-lazy]');
    document.querySelector('[data-gear-group="free"]').click(); out.free = tiles().length; out.on = document.querySelector('.gear-grp.on').dataset.gearGroup; document.querySelector('[data-gear-group="pull"]').click();
    document.querySelector('#gear-gallery [data-gear="triangle"]').click();
    const sh = document.querySelector('.gear-sheet'); out.name = sh.querySelector('.gear-name').textContent; out.look = sh.querySelector('.gear-look').textContent.length; out.size = /\d/.test(sh.querySelector('.gear-hint').textContent); out.ex = sh.querySelectorAll('[data-gear-log]').length;
    const st = sh.querySelector('.gear-stage'), cv = () => document.querySelector('.gear-stage canvas').toDataURL(), before = cv(), b = st.getBoundingClientRect(), ev = (n, x) => st.dispatchEvent(new PointerEvent(n, { bubbles: true, clientX: x, clientY: b.top + 20 }));
    await wait(200); out.still = cv() === before;                       // reduced motion: it does not turn by itself
    ev('pointerdown', b.left + 50); ev('pointermove', b.left + 120); ev('pointerup', b.left + 120); out.turned = cv() !== before;
    document.querySelector('.gear-sheet [data-gear-step="1"]').click(); out.next = document.querySelector('.gear-name').textContent;
    out.btnH = Math.min(...[...document.querySelectorAll('.gear-btns button')].map(x => Math.round(x.getBoundingClientRect().height)));
    document.querySelector('.gear-sheet [data-gear-close]').click(); out.closed = !document.querySelector('.gear-sheet'); return out; });
  expect(r.groups[0][0]).toBe('Pulldown and row bars'); expect(r.groups.map(g => g[0])).toContain('MAG grips'); expect(r.groups[0][1]).toBe(r.tiles); expect(r.groups.length).toBeGreaterThanOrEqual(2); expect(r.small).toBe(0); expect(r.wide).toBe(true); expect(r.painted, 'a tile in view has its picture').toBe(true);
  expect(r.on).toBe('free'); expect(r.free).toBeGreaterThanOrEqual(8);
  expect(r.name).toContain('riangle'); expect(r.look).toBeGreaterThan(40); expect(r.size).toBe(true); expect(r.ex, 'the exercises it is for').toBeGreaterThanOrEqual(2); expect(r.still).toBe(true); expect(r.turned).toBe(true);
  expect(r.next).not.toBe(r.name); expect(r.btnH).toBeGreaterThanOrEqual(44); expect(r.closed).toBe(true);
});

test('an exercise shows what you are using: a picture on each choice, one by the name, and Compare', async ({ page }) => {
  const r = await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)); state.sessions = []; const u = [...VAR_INDEX.entries()].find(([, i]) => i.variation.id === 'standard-pulldown')[0];
    startExerciseFromSuggestion(u); await wait(300); const head = () => document.querySelector('#trk-ex-gear [data-gear-model]').dataset.gearModel, out = { head0: head() }; document.getElementById('trk-sub-toggle').click(); await wait(200);
    const chips = [...document.querySelectorAll('#trk-sub-select [data-sub-pick]')]; out.chips = chips.map(c => [c.querySelector('.sub-chip-lbl').textContent, (c.querySelector('[data-gear-model]') || { dataset: {} }).dataset.gearModel || null]);
    const cmp = document.querySelector('#trk-sub-select .gear-compare'); out.set = cmp.dataset.gearSet; out.h = Math.round(cmp.getBoundingClientRect().height); cmp.click();
    out.sheet = !!document.querySelector('.gear-sheet'); out.steps = document.querySelectorAll('.gear-sheet [data-gear-step]').length; out.noLog = !document.querySelector('[data-gear-log]'); closeGearSheet();
    chips.find(c => /MAG/.test(c.textContent)).click(); await wait(300); out.head1 = head(); return out; });
  expect(r.chips[0]).toEqual(['Lat bar (wide)', 'lat-bar']); expect(r.chips.find(c => c[0] === 'MAG wide (half overhand)')[1]).toBe('mag-wide');
  expect(r.head0).toBe('lat-bar'); expect(r.head1, 'the picture follows the choice').toMatch(/^mag-/);
  expect(r.set.split(',')).toEqual(expect.arrayContaining(['lat-bar'])); expect(r.h).toBeGreaterThanOrEqual(44); expect(r.sheet).toBe(true); expect(r.steps).toBe(2); expect(r.noLog, 'no "open an exercise" while you are choosing inside one').toBe(true);
});

test('from the gallery, a model opens an exercise it is for', async ({ page }) => {
  const r = await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)); state.sessions = []; pending.sets = [{ w: '', r: '' }]; navTo('equipment'); document.querySelector('#gear-gallery [data-gear="lat-bar"]').click(); const b = document.querySelector('[data-gear-log]'), u = b.dataset.gearLog; b.click(); await wait(400); return { u, now: pending.varUuid, sheet: !!document.querySelector('.gear-sheet') }; });
  expect(r.now).toBe(r.u); expect(r.sheet).toBe(false);
});

// feat 919 — bars and free weights, and the same words meaning different things on a cable and on a rack
test('an EZ bar on a cable and an EZ bar you load are different pictures', async ({ page }) => {
  const r = await page.evaluate(() => ({ cable: gearForOption('Attachment', 'EZ bar', 'bicep-curl::cable-curl'), free: gearForOption('Bar', 'EZ bar', 'bicep-curl::bb-curl'), push: gearForOption('Bar', 'V-bar', 'tricep-extension::straight-bar-pushdown'),
    skull: gearForOption('Bar', 'Dumbbells', 'tricep-extension::skull-crusher'), carry: ['Heavy dumbbells', 'Kettlebells', 'Trap bar', "Farmer's handles"].map(l => gearForOption('Implement', l, 'loaded-carries::farmers-walk')), stance: gearForOption('Bar', 'Straight bar', 'some::other') }));
  expect(r.cable).toBe('ez-bar'); expect(r.free).toBe('ez-curl-bar'); expect(r.push).toBe('pressdown-v'); expect(r.skull).toBe('dumbbell');
  expect(r.carry).toEqual(['dumbbell', 'kettlebell', 'trap-bar', 'farmers-handle']); expect(r.stance).toBeNull();
});

// feat 926 — the attachment choices corrected from research: renamed in both copies with their ids kept, two that do not exist retired
test('feat 926 — MAG choices name the real bar, the retired ones still read in old sets, and both catalogue copies agree', async ({ page }) => {
  const r = await page.evaluate(() => { const vi = id => [...VAR_INDEX.values()].find(i => i.variation.id === id), labels = id => subOptions(vi(id).variation).map(o => o.label), ref = k => liveSubOptions(subvariations[k].options).map(o => o.label);
    const cg = vi('close-grip-pulldown').variation.subvariation.options, closeMag = cg.find(o => o.uuid === 'e73fadc5-a287-470f-b82b-ac345976b561'), retired = cg.find(o => o.uuid === '5e8ad63f-1093-4dd4-93f8-83545c2cba2f');
    return { std: labels('standard-pulldown'), cg: labels('close-grip-pulldown'), fp: labels('face-pull'), same: ['lat-pulldown::standard-pulldown', 'lat-pulldown::close-grip-pulldown', 'row::seated-cable-row', 'rear-delt::face-pull'].every(k => JSON.stringify(ref(k)) === JSON.stringify(labels(k.split('::')[1]))),
      closeMag: [closeMag.label, gearForOption('Attachment', closeMag.label, 'lat-pulldown::close-grip-pulldown')], retired: [retired.label, subOptDeprecated(retired.uuid), !!SUB_OPTION_INDEX.get(retired.uuid)], camberGone: !labels('standard-pulldown').includes('Cambered bar'), newIndexed: !!SUB_OPTION_INDEX.get('be6cbea6-2c66-45c5-8cf3-c64ba69b6555') }; });
  expect(r.std).toEqual(['Lat bar (wide)', 'MAG wide (half overhand)', 'MAG medium (half overhand)', 'Straight bar']); expect(r.camberGone).toBe(true);
  expect(r.cg[0]).toBe('Triangle (double-D)'); expect(r.closeMag).toEqual(['MAG close (palms in)', 'mag-close-neutral']);
  expect(r.retired, 'a retired choice keeps its name for old sets but leaves the picker').toEqual(['Close neutral handle', true, true]);
  expect(r.fp).toEqual(['Triceps rope', 'Long rope (or two ropes)']); expect(r.same, 'the Reference shows the same choices').toBe(true); expect(r.newIndexed).toBe(true);
});

// feat 929 — the machines: 51 of them, each standing on the floor, each linked to the exercises done on it
test('feat 929 — every machine stands on the floor and opens the exercises done on it; the two new exercises show their machines', async ({ page }) => {
  const r = await page.evaluate(() => { const M = Object.entries(GEAR).filter(([, g]) => ['legs', 'upper', 'core', 'station'].includes(g.group));
    const hdr = t0 => { const i = [...VAR_INDEX.values()].find(x => x.variation.title === t0 && !isSuppressedVar(x.variation.uuid)); return i ? gearForVar(i.variation.uuid, defaultSubUuid(i.variation)) : null; };
    return { n: M.length, notFloor: M.filter(([, g]) => !g.floor).map(([id]) => id), noEx: M.filter(([id]) => !gearExercises(id).length).map(([id]) => id),
      groups: GEAR_GROUPS.map(g => g[0]), v: hdr('V-Squat Machine'), hip: hdr('Multi-Hip Machine Kickback'), hack: hdr('Hack Squat'), lat: hdr('Standard Lat Pulldown') }; });
  expect(r.n).toBeGreaterThanOrEqual(50); expect(r.notFloor).toEqual([]); expect(r.noEx, 'a machine with nothing to log on it').toEqual([]);
  expect(r.groups).toEqual(expect.arrayContaining(['legs', 'upper', 'core', 'station']));
  expect([r.v, r.hip, r.hack]).toEqual(['m-v-squat', 'm-multi-hip', 'm-hack-squat']); expect(r.lat, 'an attachment choice still wins over the machine').toBe('lat-bar');
});
