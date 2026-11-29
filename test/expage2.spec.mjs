// feat 647 — the seated postures; feat 648 — the exercise page's second pass (set chips, one coach card, back arrow).
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderModal === 'function' && typeof RS_MOTIONS === 'object' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 647 — five ways to sit: every one is reachable, on the floor or the chair, and only breathes', async ({ page }) => {
  const r = await page.evaluate(() => ['', 'half', 'lotus', 'seiza', 'chair'].map(k => { const o = k ? { [k]: 1 } : {}, s = RS_MOTIONS.seat('none', o); s.rig = true; rsApplyMods(s, o);
    const T = rsTotal(s), a = rsFrameAt(s, 0), b = rsFrameAt(s, T * 0.45), end = rsFrameAt(s, T - 1e-3);
    const low = Math.min(...a.legs.flatMap(l => [l.knee[1], l.ankle[1]])), move = Math.max(...a.legs.flatMap((l, i) => [0, 1, 2].map(q => Math.abs(l.knee[q] - b.legs[i].knee[q]))));
    return { k: k || 'cross', reach: a.reach !== false, hip: a.hip[1], low, move, head: Math.hypot(a.head[0] - b.head[0], a.head[1] - b.head[1]), seam: Math.hypot(a.head[0] - end.head[0], a.head[1] - end.head[1]), cross: a.legs.map(l => l.ankle[2]), kneeY: a.legs.map(l => l.knee[1]),
      svg: ['side', 'three', 'front', 'back', 'reel'].every(v => rsStageSvg(s, 1, v, { fig: 'f' }).includes('<svg')) }; }));
  r.forEach(p => { expect(p.reach, p.k).toBe(true); expect(p.low, p.k + ': nothing under the floor').toBeGreaterThan(2); expect(p.move, p.k + ': the legs are still').toBeLessThan(0.5);
    expect(p.head, p.k + ': the breath moves the head a little').toBeGreaterThan(0.4); expect(p.head).toBeLessThan(5); expect(p.seam, p.k + ': the loop closes').toBeLessThan(0.2); expect(p.svg, p.k).toBe(true); });
  const by = Object.fromEntries(r.map(p => [p.k, p]));
  expect(by.chair.hip).toBeGreaterThan(50); expect(by.cross.hip).toBeLessThan(25); expect(by.seiza.hip).toBeLessThan(25);
  expect(by.cross.cross[0], 'cross-legged: the right foot has crossed to the left').toBeLessThan(0); expect(by.cross.cross[1]).toBeGreaterThan(0);
  expect(Math.max(...by.lotus.kneeY), 'lotus: both knees are down').toBeLessThan(Math.min(...by.cross.kneeY));
  expect(Math.max(...by.seiza.kneeY), 'seiza: the knees are on the floor').toBeLessThan(8);
});

const openSheet = page => page.evaluate(() => {
  const v = FAMILIES.find(f => f.id === 'flat-bench-press').variations[0].uuid, now = Date.now(), ts = k => new Date(now - k * 1e5).toISOString();
  state.sessions = [{ id: 'old', date: new Date(now - 6 * 864e5).toISOString(), exercises: [{ varUuid: v, subUuid: null, sets: [{ w: 185, r: 6 }, { w: 165, r: 9 }] }] }, { id: 'now', date: new Date(now - 9e5).toISOString(), exercises: [] }];
  state.workoutControls = { ...(state.workoutControls || {}), onScreenNumpad: false };   // type into the fields directly
  pending = { varUuid: v, subUuid: null, sets: [{ w: 135, r: 10, ts: ts(9) }, { w: 185, r: 7, ts: ts(7) }, { w: 165, r: 8, ts: ts(3) }, { w: 165, r: '' }] };
  openLogModal(); modalState.showPicker = false; modalState.open = true; renderModal(); });

test('feat 648 — finished sets fold to chips, in order, and a tap opens one as a row again', async ({ page }) => {
  await openSheet(page);
  const look = () => page.evaluate(() => [...document.querySelectorAll('#trk-sets-container .set-block')].map(b => ({ done: b.classList.contains('done'), chip: b.querySelector('.set-chip').textContent, chipShown: b.querySelector('.set-chip').offsetParent !== null,
    rowShown: b.querySelector('.set-row').offsetParent !== null, i: +b.querySelector('[data-field="r"]').dataset.i })));
  let b = await look();
  expect(b.map(x => x.i), 'the rows keep their place in the page').toEqual([0, 1, 2, 3]);
  expect(b.map(x => x.done)).toEqual([true, true, true, false]);
  expect(b.slice(0, 3).map(x => x.chip)).toEqual(['1135×10', '2185×7', '3165×8']);
  expect(b.every(x => x.chipShown === x.done && x.rowShown === !x.done)).toBe(true);
  await page.click('#trk-sets-container [data-set-open="1"]');
  b = await look();
  expect(b.map(x => x.done), 'one set open at a time').toEqual([true, false, true, false]);
  await page.locator('#trk-sets-container [data-field="r"][data-i="1"]').fill('9');
  await page.click('#trk-sets-container [data-set-open="0"]');
  b = await look();
  expect(b.map(x => x.done)).toEqual([false, true, true, false]);
  expect(b[1].chip, 'the change is on the chip').toBe('2185×9');
  // finishing the set you are on turns it into a chip without a reload of the sheet
  await page.locator('#trk-sets-container [data-field="r"][data-i="3"]').fill('6');
  await page.evaluate(() => paintActiveSet());
  expect((await look())[3]).toMatchObject({ done: true, chip: '4165×6' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('feat 648 — the grade, the suggestion and the best-e1RM note are one coach card, and Close is the back arrow', async ({ page }) => {
  await openSheet(page);
  const r = await page.evaluate(() => { const c = document.getElementById('trk-coach'), back = document.getElementById('trk-footer-close'), bb = back.getBoundingClientRect();
    return { kids: [...c.children].map(k => k.id), shown: c.offsetParent !== null, grade: !!c.querySelector('#trk-live-grade .session-grade'),
      footer: !!document.querySelector('#trk-modal-footer #trk-footer-close'), back: { x: bb.left, y: bb.top, w: bb.width, shown: back.offsetParent !== null }, label: back.getAttribute('aria-label'),
      title: document.querySelector('.selected-ex-name').getBoundingClientRect().left };
  });
  expect(r.kids).toEqual(expect.arrayContaining(['trk-live-grade', 'trk-neighbor-hints']));
  expect(r.shown).toBe(true); expect(r.grade).toBe(true);
  expect(r.footer, 'no Close in the bottom bar').toBe(false);
  expect(r.back.shown).toBe(true); expect(r.back.w).toBeGreaterThanOrEqual(36); expect(r.back.x).toBeLessThan(40);
  expect(r.title, 'the name starts clear of the arrow').toBeGreaterThan(r.back.x + r.back.w);
  expect(r.label).toBeTruthy();
  await page.click('#trk-footer-close');
  expect(await page.evaluate(() => modalState.open)).toBe(false);
});

test('feat 659 — the bottom bar shows Copy and Clear outright: nothing sits behind a "…" button', async ({ page }) => {
  await openSheet(page);
  const r = await page.evaluate(() => ({ more: !!document.getElementById('trk-footer-more'), dots: [...document.querySelectorAll('#trk-modal-footer button, #trk-ex-actions button')].filter(b => b.offsetParent && /^[⋯…]$/.test(b.textContent.trim())).length,
    shown: ['trk-save-btn', 'trk-add-set', 'trk-copy-last', 'trk-modal-clear'].map(id => { const b = document.getElementById(id); return !!(b && b.offsetParent); }),
    oneRow: new Set(['trk-save-btn', 'trk-add-set', 'trk-copy-last', 'trk-modal-clear'].map(id => Math.round(document.getElementById(id).getBoundingClientRect().top / 8))).size, over: document.documentElement.scrollWidth > innerWidth }));
  expect(r.more).toBe(false); expect(r.dots).toBe(0); expect(r.shown).toEqual([true, true, true, true]); expect(r.oneRow, 'one row').toBe(1); expect(r.over).toBe(false);
});
