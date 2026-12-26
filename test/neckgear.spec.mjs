// feat 667 — neck work says, and shows, what loads it: a plate held on the head, a harness with a hanging plate, a band
// from the harness to a post, or a hand. More harness lifts, holds among them.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsRoutedSpec === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 667 — plate lifts draw a plate on the head held by the hands; harness lifts draw the chain and a hanging plate; band lifts a band to a post', async ({ page }) => {
  const r = await page.evaluate(() => {
    const kinds = id => { _rsRouted.delete(id); const sp = rsRoutedSpec(id), out = [];
      [0, 0.5, 1].forEach(s => { const J = rsRigFrame(sp, s), pr = sp.props(J), x = J.xf || (q => q), d = pr.filter(q => q[0] === 'disc'), cap = m => pr.some(q => q[0] === 'cap' && q[5] === m);
        const head = x(J.head), plate = d.find(q => q[4] === 'p10'), near = plate ? Math.hypot(plate[1][0] - head[0], plate[1][1] - head[1], plate[1][2] - head[2]) : null;
        const hand = plate ? Math.min(...J.arms.map(a => { const g = x(a.grip); return Math.hypot(g[0] - plate[1][0], g[1] - plate[1][1], g[2] - plate[1][2]); })) : null;
        out.push({ plate: !!plate, onHead: near != null && near < RS.headR + 4, hand, chain: cap('iron'), band: cap('band'), strap: cap('pad'), below: plate ? plate[1][1] < head[1] - 20 : false, floor: plate ? plate[1][1] - plate[2] > 0 : true }); });
      return out; };
    const all = (id, f) => kinds(id).every(f);
    return {
      plate: ['neck-flex-weighted', 'neck-ext-weighted', 'neck-lateral-raise'].filter(id => !all(id, k => k.plate && k.onHead && k.hand < 11 && !k.chain)),
      bare: ['neck-flexion-bw', 'neck-extension-bw', 'neck-lateral'].filter(id => !all(id, k => !k.plate && !k.chain && !k.band)),
      harness: ['neck-harness-ext', 'neck-harness-iso-hold', 'standing-neck-harness-ext'].filter(id => !all(id, k => k.plate && k.chain && k.strap && k.below && k.floor && !k.onHead)),
      band: ['neck-harness-band-iso', 'band-harness-neck-flexion', 'band-harness-lateral-flexion', 'iron-neck-band'].filter(id => !all(id, k => k.band && k.strap && !k.plate)),
    };
  });
  expect(r.plate, 'a plate held on the head').toEqual([]); expect(r.bare, 'bodyweight: nothing on the head').toEqual([]);
  expect(r.harness, 'a harness: straps, a chain and a plate hanging clear of the floor').toEqual([]); expect(r.band, 'a band from the harness').toEqual([]);
});

test('feat 667 — the head moves the way the lift says: flexion up off the bench, extension, the ear up when side-lying, a still hold', async ({ page }) => {
  const r = await page.evaluate(() => { const head = (id, s) => { _rsRouted.delete(id); const sp = rsRoutedSpec(id), J = rsRigFrame(sp, s); return (J.xf || (q => q))(J.head); };
    const dy = id => head(id, 1)[1] - head(id, 0)[1], move = id => { const a = head(id, 0), b = head(id, 1); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
    return { flex: dy('neck-flex-weighted'), ext: dy('neck-ext-weighted'), lat: dy('neck-lateral-raise'), harness: dy('neck-harness-ext'), iso: move('neck-harness-iso-hold'), still: (p => p.from === p.to && p.sec >= 8)(repStudioSpec('neck-harness-iso-hold').phases.find(p => p.label === 'Hold')), band: move('neck-harness-band-iso'), hand: move('neck-iso-hold'),
      side: (() => { const a = head('band-harness-lateral-flexion', 0), b = head('band-harness-lateral-flexion', 1); return Math.abs(b[2] - a[2]); })() }; });
  expect(r.flex).toBeGreaterThan(8); expect(r.ext).toBeGreaterThan(8); expect(r.lat).toBeGreaterThan(8); expect(r.harness).toBeGreaterThan(8);
  expect(r.side, 'the banded side bend tilts the head sideways').toBeGreaterThan(4);
  expect(r.iso, 'the head first comes level (feat 971)').toBeGreaterThan(8); expect(r.still, 'then holds still').toBe(true); expect(r.band).toBeLessThan(3); expect(r.hand).toBeLessThan(3);
});

test('feat 667 — the names say plate or harness, the new harness lifts are in Neck Training, the holds are timed and the loaded ones load plates', async ({ page }) => {
  const r = await page.evaluate(() => { const byId = id => [...VAR_INDEX.values()].find(i => i.variation.id === id);
    const titles = ['neck-flex-weighted', 'neck-ext-weighted', 'neck-lateral-raise', 'neck-harness-ext'].map(id => byId(id).variation.title);
    const added = ['neck-harness-iso-hold', 'neck-harness-band-iso', 'standing-neck-harness-ext', 'band-harness-neck-flexion', 'band-harness-lateral-flexion'].map(id => { const i = byId(id); return i && [i.family.id, exMode(i.variation.uuid).mode, VAR_EQUIP_OVERRIDES[id] || ''].join(' '); });
    const uu = [...VAR_INDEX.values()].map(i => i.variation.uuid);
    return { titles, added, unique: new Set(uu).size === uu.length };
  });
  expect(r.titles.slice(0, 3).every(x => /^Plate /.test(x))).toBe(true); expect(r.titles[3]).toMatch(/Harness/);
  expect(r.added).toEqual(['neck-training time plate', 'neck-training time ', 'neck-training standard plate', 'neck-training standard ', 'neck-training standard ']);
  expect(r.unique).toBe(true);
});

test('feat 668 — band-only neck lifts loop a band round the head to a post, the rotation turns the head, the 4-way machine has a pad and a stack', async ({ page }) => {
  const r = await page.evaluate(() => { const fr = (id, s) => { _rsRouted.delete(id); const sp = rsRoutedSpec(id), J = rsRigFrame(sp, s); return { J, pr: sp.props(J), x: J.xf || (q => q) }; };
    const mats = (id, s) => fr(id, s).pr.map(q => q[q[0] === 'box' ? 7 : q[0] === 'cap' ? 5 : q[0] === 'ball' ? 3 : 4]);
    const headY = (id, s) => { const f = fr(id, s); return f.x(f.J.head)[1]; };
    return { loops: ['band-neck-flexion', 'band-neck-extension', 'banded-neck-rotation'].filter(id => { const m = mats(id, 0.5); return !(m.includes('band') && !m.includes('pad')); }),
      turn: [fr('banded-neck-rotation', 0).J.hy || 0, fr('banded-neck-rotation', 1).J.hy || 0], ext: headY('band-neck-extension', 1) - headY('band-neck-extension', 0), flex: headY('band-neck-flexion', 1) - headY('band-neck-flexion', 0),
      machine: (m => m.includes('pad') && m.includes('iron'))(mats('four-way-neck-machine', 0.5)), nod: headY('four-way-neck-machine', 1) - headY('four-way-neck-machine', 0) }; });
  expect(r.loops, 'a band, no harness').toEqual([]);
  expect(r.turn[0]).toBe(0); expect(r.turn[1]).toBeGreaterThan(0.9);
  expect(r.flex).toBeLessThan(-2); expect(r.nod).toBeLessThan(-2); expect(r.machine).toBe(true);
});

test('feat 669 — the front neck bridge rests the head on the mat with the hips high, and rolls on the head', async ({ page }) => {
  const r = await page.evaluate(() => { const id = 'front-neck-bridge'; _rsRouted.delete(id); const sp = rsRoutedSpec(id);
    return [0, 0.5, 1].map(s => { const J = rsRigFrame(sp, s), x = J.xf || (q => q), h = x(J.head); return { low: h[1] - RS.headR, hip: J.hip[1], hx: h[0] }; }); });
  r.forEach(f => { expect(Math.abs(f.low - 1.6)).toBeLessThan(1); expect(f.hip).toBeGreaterThan(30); });
  expect(Math.abs(r[0].hx - r[2].hx)).toBeLessThan(1);
});
