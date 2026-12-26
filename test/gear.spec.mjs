// feat 653 — shared apparatus (one roman chair, one GHD); feat 654 — suspension trainers (TRX, rings).
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && typeof RS_ROUTE === 'object' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});
const props = `(s, t) => { const p = typeof s.props === 'function' ? s.props(rsFrameAt(s, t || 0)) : (s.props || []); return p; }`;

test('feat 653 — a roman chair or GHD sit-up is done on the GHD, and the back extension uses the one shared roman chair', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), out = {};
    ['roman-sit-up', 'roman-weighted-sit-up', 'roman-decline-sit-up', 'ghd-sit-up'].forEach(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), p = props(s), T = rsTotal(s), a = rsFrameAt(s, 0), b = rsFrameAt(s, T * 0.75);
      out[id] = { mats: [...new Set(p.map(q => q[q.length - 1]))].sort().join(','), same: JSON.stringify(p) === JSON.stringify(rsProp.ghd(0, 100)), hip: a.hip[1], headLow: a.head[1] < a.hip[1], headUp: b.head[1] > b.hip[1] + 24,
        feet: Math.max(...a.legs.map(l => Math.abs(l.ankle[1] - a.hip[1]))), reach: a.reach !== false && b.reach !== false }; });
    _rsRouted.delete('roman-back-ext-bw'); out.backExt = JSON.stringify(props(rsRoutedSpec('roman-back-ext-bw'))) === JSON.stringify(rsProp.roman45(0, 92));
    const f = RS_MOTIONS.situp('none', {}); out.floor = props(f).some(q => q[q.length - 1] === 'mat');
    return out; }, props);
  ['roman-sit-up', 'roman-weighted-sit-up', 'roman-decline-sit-up', 'ghd-sit-up'].forEach(id => { const x = r[id];
    expect(x.same, id + ': the shared GHD, nothing of its own (the decline has its own steeper bench, feat 785)').toBe(id !== 'roman-decline-sit-up'); expect(x.mats).toBe('machine,pad'); expect(x.hip).toBeGreaterThan(80);
    expect(x.headLow, id + ': the trunk starts below level').toBe(true); expect(x.headUp, id).toBe(true); if (id === 'roman-decline-sit-up') expect(x.feet, 'the decline: the feet locked above the hips').toBeGreaterThan(20); else expect(x.feet, id + ': feet locked at hip height').toBeLessThan(12); expect(x.reach).toBe(true); });
  expect(r.backExt).toBe(true); expect(r.floor, 'a plain sit-up is still on the floor').toBe(true);
});

test('feat 654 — every TRX and ring variation has its straps and its anchor, and the leaning ones lean', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), out = { missing: [], bad: [], lean: {} };
    const ids = Object.keys(RS_ROUTE).filter(k => RS_ROUTE[k][0] === 'suspension').concat(Object.keys(RS_GEAR).filter(k => RS_GEAR[k].straps));
    ids.forEach(id => { if (!_rsIdToUuid) rsRoutedSpec('x'); if (!_rsIdToUuid.get(id)) { out.missing.push(id); return; } _rsRouted.delete(id); const s = rsRoutedSpec(id); if (!s) { out.bad.push(id + ' no spec'); return; }
      const p = props(s), anchor = p.filter(q => q[0] === 'cap' && q[2] && q[2][1] > 200).length >= 2, hands = s.equip === 'band' && s.lineFrom && (typeof s.lineFrom === 'function' ? true : s.lineFrom[1] > 200), feet = !!s.footStraps || p.some(q => q[0] === 'cap' && q[5] === 'band' && q[1] && q[2] && Math.max(q[1][1], q[2][1]) > 200 && Math.min(q[1][1], q[2][1]) < 60) /* feat 867: the TRX side planks draw their own foot straps */, own = p.some(q => q[0] === 'cap' && q[2] && Math.max(q[1][1], q[2][1]) > 200 && rsFrameAt(s, 0).arms.some(a => { const e = q[1][1] < q[2][1] ? q[1] : q[2]; return Math.hypot(e[0] - a.grip[0], e[1] - a.grip[1], (e[2] || 0) - a.grip[2]) < 24; })) /* feat 963: the pelican curl draws its own, from the anchor down to the rings in the hands */;
      if (!anchor) out.bad.push(id + ' no anchor'); if (!hands && !feet && !own) out.bad.push(id + ' no straps');
      if (!['side', 'three', 'front', 'reel'].every(v => { _rsRouted.delete(id); return rsStageSvg(rsRoutedSpec(id), 1, v, { fig: 'f', look: {} }).includes('<svg'); })) out.bad.push(id + ' does not draw');
      });
    const q = id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), a = rsFrameAt(s, 0), b = rsFrameAt(s, rsTotal(s) * 0.7); return { motion: s.motion, dx: a.shd[0] - a.legs[0].ankle[0], foot: Math.abs(a.legs[0].ankle[1] - b.legs[0].ankle[1]), hand: Math.hypot(a.arms[0].grip[0] - b.arms[0].grip[0], a.arms[0].grip[1] - b.arms[0].grip[1]) }; };
    out.lean = { row: q('trx-mid-row'), press: q('trx-chest-press'), y: q('trx-y-fly') }; out.n = ids.length; out.count = Object.keys(RS_MOTIONS).length;
    return out; }, props);
  expect(r.missing, 'every pinned id is a real variation').toEqual([]); expect(r.bad).toEqual([]); expect(r.n, 'the TRX stretches (feats 672-673) draw their own anchor and are not counted here').toBeGreaterThan(50);
  expect(r.lean.row.motion).toBe('suspension'); expect(r.lean.row.dx, 'a row leans back from the feet').toBeLessThan(-40); expect(r.lean.press.dx, 'a press leans forward').toBeGreaterThan(40); expect(r.lean.y.dx).toBeLessThan(-20);
  expect(r.lean.row.foot, 'the feet do not move').toBeLessThan(0.5); expect(r.lean.row.hand).toBeGreaterThan(15);
});

test('feat 655 — an exercise named for a sandbag, mace, club, plate, keg, stone, log, yoke or landmine draws that, not a dumbbell; a Smith exercise has its rails', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), out = { by: {}, noDraw: [], smith: 0, smithNo: [] };
    FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (!v.uuid) return; _rsRouted.delete(v.id); const s = rsRoutedSpec(v.id); if (!s) return; const want = rsImplementFor(v.title, s);
      if (want === 'smith') { if (props(s).some(q => q[0] === 'cap' && Math.abs(q[1][2]) === 64 && q[2][1] > 200)) out.smith++; else out.smithNo.push(v.id); return; }
      if (!want) return; out.by[want] = (out.by[want] || 0) + 1; if (s.gear !== want) out.noDraw.push(v.id + ' gear'); }));
    const draw = id => { _rsRouted.delete(id); return rsStageSvg(rsRoutedSpec(id), 0.6, 'three', { fig: 'm', look: {} }); }, iron = 'd="', dumb = svg => (svg.match(/class="rs-plate"/g) || []).length;
    out.bag = { svg: draw('sbag-deadlift').includes(RS_MAT.canvas[0]) || draw('sbag-deadlift').includes(rsMix(RS_MAT.canvas[0], '#ffffff', 0.55)), back: (() => { _rsRouted.delete('sbag-back-squat'); const s = rsRoutedSpec('sbag-back-squat'); return [s.equip, s.gear]; })() };
    out.hug = (() => { _rsRouted.delete('keg-carry'); return !!rsRoutedSpec('keg-carry').gearHug; })();
    /* feat 843, 835, 836: some mace exercises draw the mace themselves, held the way the movement holds it (the shared implement
       lays it level across the hands); they count as drawing a mace when their own props carry the mace head and no dumbbell */
    out.maceOwn = []; FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (!v.uuid || !/sledgehammer|\bmace\b|\bgada\b/i.test(v.title || '')) return; _rsRouted.delete(v.id); const s = rsRoutedSpec(v.id);
      if (!s || s.motion === 'mace' || rsImplementFor(v.title, s)) return; if (s.equip !== 'dumbbell' && props(s, 0.5).some(q => q[0] === 'ball')) out.maceOwn.push(v.id); }));
    out.plain = (() => { const s = RS_MOTIONS.squat('dumbbell', {}); s.rig = true; rsApplyMods(s, {}); return s.gear === undefined; })();
    out.all = ['sbag-deadlift', 'mace-press', 'club-curl', 'landmine-press', 'landmine-row', 'smith-shrug', 'keg-carry', 'atlas-stone-load', 'yoke-walk', 'log-press', 'plate-front-raise'].every(id => ['side', 'front', 'back', 'reel'].every(v => { _rsRouted.delete(id); return rsStageSvg(rsRoutedSpec(id), 1, v, { fig: 'f', look: {} }).includes('<svg'); }));
    return out; }, props);
  expect(r.noDraw).toEqual([]); expect(r.smithNo).toEqual([]); expect(r.smith).toBeGreaterThanOrEqual(5);
  expect(r.by.sandbag).toBeGreaterThan(25); expect(r.by.mace + r.maceOwn.length, 'a mace drawn, by the implement or by the movement').toBeGreaterThan(25); expect(r.by.club, 'club gear (the order-shield squat and the cast press draw their own clubs, feats 861 and 874)').toBeGreaterThan(3); expect(r.by.plate).toBeGreaterThan(20); expect(r.by.landmine, 'the landmine RDL and clean draw their own bar (feat 966), and so does the Meadows row (feat 968)').toBeGreaterThan(5);
  ['keg', 'stone', 'log', 'yoke'].forEach(k => expect(r.by[k], k).toBeGreaterThan(0));
  expect(r.bag.back).toEqual(['barbell', 'sandbag']); expect(r.hug).toBe(true); expect(r.plain, 'a plain dumbbell squat is untouched').toBe(true); expect(r.all).toBe(true);
});

test('feat 656 — incline and decline presses, flies and push-ups use their bench or box; a chest-supported row has its pad; breathing drills sit', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), q = id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), a = rsFrameAt(s, 0), b = rsFrameAt(s, rsTotal(s) * 0.6), p = props(s);
      return { trunk: Math.atan2(a.shd[1] - a.hip[1], a.shd[0] - a.hip[0]) * 180 / Math.PI, hand: a.arms[0].grip[1], foot: a.legs[0].ankle[1], hip: a.hip[1], mats: [...new Set(p.map(x => x[x.length - 1]))].sort().join(','), n: p.length, reach: a.reach !== false && b.reach !== false, supported: !!s.supported, seated: !!s.seated }; };
    return { inc: q('db-incline'), dec: q('bb-decline'), pin: q('incline-push-up'), pde: q('decline-push-up'), pfl: (() => { const s = RS_MOTIONS['push-up']('none', {}); s.rig = true; const a = rsFrameAt(s, 0); return { hand: a.arms[0].grip[1], foot: a.legs[0].ankle[1] }; })(),
      fly: q('incline-db-fly'), row: q('chest-supported-db-row'), seal: q('seal-row'), breath: q('box-breathing') }; }, props);
  expect(Math.abs(r.inc.trunk), 'an incline press reclines, it does not lie flat').toBeLessThan(160); expect(Math.abs(r.inc.trunk)).toBeGreaterThan(130); expect(r.inc.reach).toBe(true);
  expect(r.dec.hip, 'a decline press has the hips above the flat bench height').toBeGreaterThan(55);
  expect(r.pin.hand, 'incline push-up: hands on the box').toBeGreaterThan(r.pfl.hand + 30); expect(r.pin.mats).toBe('wood'); expect(r.pin.reach).toBe(true);
  expect(r.pde.foot, 'decline push-up: feet on the box').toBeGreaterThan(r.pfl.foot + 30); expect(r.pde.hand).toBeLessThan(10); expect(r.pde.reach).toBe(true);
  expect(Math.abs(r.fly.trunk)).toBeLessThan(160); expect(r.fly.mats).toContain('pad');
  expect(r.row.mats, 'a pad under the chest').toContain('pad'); expect(r.seal.mats).toContain('pad');
  expect(r.breath.hip, 'sat on a seat, not lying down').toBeGreaterThan(45);
});

test('feat 657 — a cable has its tower, a Smith exercise its bar and rails, the bags hang, sliders sit under the feet', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), sp = id => { _rsRouted.delete(id); return rsRoutedSpec(id); }, out = { noTower: [], smith: {}, bags: {}, sliders: {} };
    FAMILIES.forEach(f => (f.variations || []).forEach(v => { if (!v.uuid) return; const s = sp(v.id); if (s && s.equip === 'cable' && !props(s).length) out.noTower.push(v.id); }));
    ['smith-squat', 'smith-split-squat', 'smith-reverse-lunge', 'smith-machine-shoulder-press', 'machine-bn-press'].forEach(id => { const s = sp(id); out.smith[id] = s.equip === 'barbell' && props(s).some(q => q[0] === 'cap' && Math.abs(q[1][2]) === 64 && q[2][1] > 200); });
    ['boxing-heavy-bag', 'boxing-speed-bag', 'boxing-double-end'].forEach(id => { out.bags[id] = props(sp(id)).some(q => q[q.length - 1] === 'pad' || q[3] === 'pad'); }); out.shadow = props(sp('boxing-shadow')).length;
    ['slider-mountain-climber', 'slider-reverse-lunge', 'slider-chest-fly', 'sliding-leg-curl'].forEach(id => { out.sliders[id] = sp(id).sliders; });
    out.ytw = props(sp('prone-incline-ytw')).some(q => q[q.length - 1] === 'pad' || q[5] === 'pad');
    out.all = ['smith-squat', 'cable-lateral', 'boxing-heavy-bag', 'boxing-speed-bag', 'slider-mountain-climber', 'prone-incline-ytw'].every(id => ['side', 'front', 'reel'].every(v => rsStageSvg(sp(id), 1, v, { fig: 'f', look: {} }).includes('<svg')));
    return out; }, props);
  expect(r.noTower, 'cable exercises with nothing for the cable to come from').toEqual([]);
  expect(Object.values(r.smith).every(Boolean), JSON.stringify(r.smith)).toBe(true); expect(Object.values(r.bags).every(Boolean), JSON.stringify(r.bags)).toBe(true); expect(r.shadow, 'shadow boxing has no bag').toBe(0);
  expect(r.sliders).toEqual({ 'slider-mountain-climber': 'feet', 'slider-reverse-lunge': 'feet', 'slider-chest-fly': 'hands', 'sliding-leg-curl': 'feet' }); expect(r.ytw).toBe(true); expect(r.all).toBe(true);
});

test('feat 658 — a kettlebell swing swings: hiked back between the legs, then floating to chest height, and fast', async ({ page }) => {
  const r = await page.evaluate(() => ['kb-swing'].map(id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), T = rsTotal(s), a = rsFrameAt(s, 0.02);
    let top = -1e9, fwd = -1e9; for (let k = 0; k < 40; k++) { const J = rsFrameAt(s, k / 40 * T); top = Math.max(top, J.arms[0].grip[1] - J.hip[1]); fwd = Math.max(fwd, J.arms[0].grip[0] - J.hip[0]); }
    return { id, motion: s.motion, T, back: a.arms[0].grip[0] - a.legs[0].ankle[0], top, fwd, equip: s.equip }; }).concat((() => { const s = RS_MOTIONS.hinge('kettlebell', {}); s.rig = true; rsApplyMods(s, {}); return [{ id: 'plain', T: rsTotal(s) }]; })()));
  r.slice(0, 1).forEach(x => { expect(x.motion).toBe('hinge'); expect(x.T, x.id + ': a swing takes under two seconds').toBeLessThan(2); expect(x.back, x.id + ': the bell goes back between the legs, behind the feet').toBeLessThan(-5);
    expect(x.top, x.id + ': and up to chest height').toBeGreaterThan(35); expect(x.fwd).toBeGreaterThan(50); });
  expect(r[1].T, 'a plain hinge is still slow').toBeGreaterThan(4);
});

test('feat 660 — the Bulgarian split squat has its bench, the hack squat its machine, the decline bench declines, the incline curl lies back', async ({ page }) => {
  const r = await page.evaluate((P) => { const props = eval(P), q = id => { _rsRouted.delete(id); const s = rsRoutedSpec(id), T = rsTotal(s), a = rsFrameAt(s, 0), b = rsFrameAt(s, T * 0.55), p = props(s, 0);
      return { motion: s.motion, rear: Math.min(a.legs[1].ankle[1], b.legs[1].ankle[1]), mats: [...new Set(p.map(x => x[x.length - 1] && typeof x[x.length - 1] === 'string' ? x[x.length - 1] : x[4]))].sort().join(','), n: p.length,
        lean: Math.atan2(a.shd[1] - a.hip[1], a.shd[0] - a.hip[0]) * 180 / Math.PI, hipTravel: Math.hypot(a.hip[0] - b.hip[0], a.hip[1] - b.hip[1]), foot: Math.hypot(a.legs[0].ankle[0] - b.legs[0].ankle[0], a.legs[0].ankle[1] - b.legs[0].ankle[1]),
        hand: a.arms[0].grip[1] - a.shd[1], reach: a.reach !== false && b.reach !== false, pads: p.filter(x => x[5] === 'pad' || x[7] === 'pad').length, slope: p.filter(x => x[0] === 'cap' && x[5] === 'pad').map(x => x[2][1] - x[1][1])[0] }; };
    return { bg: q('bulgarian-split-squat'), lunge: (() => { const s = RS_MOTIONS.lunge('dumbbell', {}); s.rig = true; return rsFrameAt(s, 0).legs[1].ankle[1]; })(), hack: q('hack-squat'), hackHigh: q('hack-squat-high-feet'), press: q('single-leg-press'), dec: q('bb-decline'), curl: q('incline-curl'), ham: q('incline-hammer') }; }, props);
  expect(r.bg.rear, 'the back foot is up on the bench').toBeGreaterThan(r.lunge + 25); expect(r.bg.pads).toBeGreaterThan(0); expect(r.bg.reach).toBe(true);
  expect(r.hack.motion).toBe('hack-squat'); expect(r.hackHigh.motion).toBe('hack-squat'); expect(r.press.motion, 'a leg press is still a leg press').toBe('leg-press');
  expect(r.hack.lean, 'leaning back on the pad, not lying under a sled').toBeGreaterThan(105); expect(r.hack.lean).toBeLessThan(135); expect(r.hack.hipTravel, 'the hips slide along the rails').toBeGreaterThan(20); expect(r.hack.foot, 'the feet stay on the plate').toBeLessThan(0.5);
  expect(r.hack.pads, 'back pad and shoulder pads').toBeGreaterThanOrEqual(5); expect(r.hack.reach).toBe(true);
  expect(r.dec.slope, 'the decline bench runs downhill toward the head').toBeLessThan(-8);
  expect(Math.abs(r.curl.lean), 'sat back on the incline').toBeGreaterThan(110); expect(Math.abs(r.curl.lean)).toBeLessThan(135); expect(r.curl.hand, 'the arms hang down').toBeLessThan(-50); expect(r.curl.pads).toBeGreaterThan(0); expect(r.ham.pads).toBeGreaterThan(0);
});
