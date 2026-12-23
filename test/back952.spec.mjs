// feat 952 — house standards 36, 39, 43 and 44: Back closes what is on top and then goes a page back, every page has an address, a reload comes back
// to where you were, the keys, and the home-screen shortcuts.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const APP = '/gym-tracker.html', ready = page => page.waitForFunction(() => typeof openFirstPage === 'function' && VAR_INDEX.size > 0 && typeof renderGlossary === 'function');
const open = async (page, addr = '') => { await page.goto(APP + addr, { waitUntil: 'load' }); await ready(page); };
const at = page => page.evaluate(() => [currentPage, location.hash]);
const bench = page => page.evaluate(() => { state.studyNudge = false; if (!getActiveSession()) state.sessions.push(newSession({ startedManually: true })); const u = [...VAR_INDEX].find(([, i]) => i.variation.id === 'bb-flat-bench')[0]; pending = { varUuid: u, subUuid: null, sets: [{ w: '135', r: '8' }] }; saveState(); savePending(); openLogModal(); });

test('Back goes a page back with the scroll where it was, and leaves the app only from the first page', async ({ page }) => {
  await open(page); expect(await at(page)).toEqual(['workout', '#/workout']);
  await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.evaluate(() => navTo('reference')); expect(await at(page)).toEqual(['reference', '#/reference']);
  await page.evaluate(() => { document.body.style.minHeight = '4000px'; window.scrollTo(0, 600); }); await page.waitForTimeout(350);
  await page.evaluate(() => navTo('trends')); await page.evaluate(() => navTo('history'));
  await page.goBack(); await expect.poll(() => at(page)).toEqual(['trends', '#/trends']);
  await page.goBack(); await expect.poll(() => at(page)).toEqual(['reference', '#/reference']); await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  await page.goForward(); await expect.poll(() => at(page)).toEqual(['trends', '#/trends']);
  await page.goBack(); await expect.poll(async () => (await at(page))[0]).toBe('reference');
  await page.goBack(); await expect.poll(() => at(page)).toEqual(['workout', '#/workout']);
  await page.goBack().catch(() => {}); await expect.poll(() => page.url()).toBe('about:blank');
});

test('Back closes what lies on top first, one thing at a time, and the typed sets stay', async ({ page }) => {
  await open(page); await page.locator('body').click({ position: { x: 5, y: 5 } }); await page.evaluate(() => navTo('trends')); await bench(page);
  await page.evaluate(() => { choiceDialog({ title: 'Pick', options: [{ id: 'a', label: 'A' }] }); }); await expect(page.locator('.choice-backdrop.open')).toHaveCount(1);
  await page.waitForTimeout(500);
  await page.goBack(); await expect(page.locator('.choice-backdrop.open')).toHaveCount(0); expect(await page.evaluate(() => modalState.open)).toBe(true);
  await page.waitForTimeout(150);
  await page.goBack(); await expect.poll(() => page.evaluate(() => modalState.open)).toBe(false); expect(await at(page)).toEqual(['trends', '#/trends']); expect(await page.evaluate(() => pending.sets[0].w)).toBe('135');
  await page.waitForTimeout(150);
  await page.goBack(); await expect.poll(async () => (await at(page))[0]).toBe('workout');
  // a view inside a page: the exercise's own history goes back to the list
  await page.evaluate(() => { state.sessions[0].exercises = [{ varUuid: pending.varUuid, subUuid: null, sets: [{ w: '135', r: '8' }] }]; historyKey = { varUuid: pending.varUuid, subUuid: null }; historyView = 'detail'; navTo('history'); render(); });
  await page.goBack(); await expect.poll(() => page.evaluate(() => [currentPage, historyView])).toEqual(['history', 'list']);
});

test('the top bar\'s Back and the phone\'s Back agree', async ({ page }) => {
  await open(page); await page.locator('body').click({ position: { x: 5, y: 5 } });
  await page.evaluate(() => { navTo('trends'); navTo('history'); navTo('volume'); navBack(); navBack(); }); expect((await at(page))[0], 'the page changes at once').toBe('trends');
  await expect.poll(() => page.evaluate(() => [_histI, _navI, location.hash])).toEqual([2, 2, '#/trends']);
  await page.goBack(); await expect.poll(async () => (await at(page))[0]).toBe('workout');
  await page.goForward(); await expect.poll(async () => (await at(page))[0]).toBe('trends');
});

test('a reload comes back to the page, its place and the open exercise; a fresh start is Workout', async ({ page }) => {
  test.slow();   // it loads the page five times: 30 s was not enough on a busy machine
  await open(page); await page.evaluate(() => navTo('trends')); await page.reload({ waitUntil: 'load' }); await ready(page); expect(await at(page)).toEqual(['trends', '#/trends']);
  await page.goBack(); await expect.poll(async () => (await at(page))[0], 'the way back survives the reload').toBe('workout');
  await bench(page); await page.reload({ waitUntil: 'load' }); await ready(page); expect(await page.evaluate(() => [modalState.open, pending.sets[0].w])).toEqual([true, '135']);
  await page.evaluate(() => { closeLogModal(); render(); }); await page.reload({ waitUntil: 'load' }); await ready(page); expect(await page.evaluate(() => modalState.open)).toBe(false);
  await open(page); expect((await at(page))[0]).toBe('workout');
});

test('every page opens from its address, with something on it', async ({ page }) => {
  test.setTimeout(240_000);   // it loads the page eight times and opens every page: 90 s was not enough on a busy machine
  const errs = []; page.on('pageerror', e => errs.push(e.message)); await open(page);
  const ids = await page.evaluate(() => Object.keys(PAGES).filter(k => PAGES[k].kind !== 'menu' && PAGES[k].render)); expect(ids.length).toBeGreaterThan(25);
  for (const id of ids.filter((x, i) => i % 5 === 0)) { await page.goto('about:blank'); await open(page, '#/' + id); expect(await at(page)).toEqual([id, '#/' + id]); }
  const blank = await page.evaluate(async ids => { const out = []; for (const id of ids) { location.hash = '#/' + id; await new Promise(r => setTimeout(r, 60)); const el = _groupPillTarget(id); if (currentPage !== id || !/\S{3}/.test(el.innerText || '')) out.push(id + ' ' + currentPage); } return out; }, ids);
  expect(blank).toEqual([]); expect(errs).toEqual([]);
  await page.evaluate(() => { location.hash = '#/nonsense'; }); await page.waitForTimeout(100); expect(PAGES_OK(await at(page))).toBe(true);
});
const PAGES_OK = ([id]) => id !== 'nonsense';

test('a home-screen shortcut starts one workout, and its address does not start another', async ({ page }) => {
  await open(page, '?do=start'); expect(await page.evaluate(() => [state.sessions.length, !!getActiveSession(), location.search, currentPage])).toEqual([1, true, '', 'workout']);
  await page.reload({ waitUntil: 'load' }); await ready(page); expect(await page.evaluate(() => state.sessions.length)).toBe(1);
  await open(page, '?do=start'); expect(await page.evaluate(() => state.sessions.length)).toBe(1);
  const m = JSON.parse(readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8')); expect(m.shortcuts.length).toBeGreaterThanOrEqual(3);
  const pages = await page.evaluate(() => Object.keys(PAGES)); for (const s of m.shortcuts) { const h = /#\/([\w-]+)/.exec(s.url); if (h) expect(pages).toContain(h[1]); else expect(s.url).toBe('./?do=start'); expect(s.icons.length).toBe(1); }
});

test('the keys: ? lists them, / searches, Space plays, arrows move, Escape closes one thing', async ({ page }) => {
  await open(page); await page.keyboard.press('?'); const list = page.locator('.key-list'); await expect(list).toBeVisible(); await expect(list.locator('dt')).toHaveCount(7);
  await page.waitForTimeout(450); await page.keyboard.press('?'); await expect(list).toHaveCount(0);
  await page.evaluate(() => navTo('trends')); const kids = await page.evaluate(() => PAGES[PAGES.trends.parent].children); await page.keyboard.press('ArrowRight'); expect((await at(page))[0]).toBe(kids[kids.indexOf('trends') + 1]); await page.keyboard.press('ArrowLeft'); expect((await at(page))[0]).toBe('trends');
  await page.keyboard.press('/'); expect(await page.evaluate(() => /search|input/.test(document.activeElement.id))).toBe(true);
  await page.keyboard.type('?/'); expect(await page.evaluate(() => [document.activeElement.value, document.querySelectorAll('.key-list').length]), 'typed, not taken').toEqual(['?/', 0]);
  await page.evaluate(() => document.activeElement.blur());
  // a gear sheet over the exercise sheet: Escape closed both
  await bench(page); await page.evaluate(() => openGearSheet(Object.keys(GEAR)[0])); await page.keyboard.press('Escape'); expect(await page.evaluate(() => [!!_gearSheet, modalState.open])).toEqual([false, true]);
  await page.keyboard.press('Escape'); expect(await page.evaluate(() => modalState.open)).toBe(false);
  // Space plays and pauses the animation in view
  await page.evaluate(() => { navTo('trends'); const d = document.createElement('div'); d.id = 'anim'; document.getElementById('trk-main').prepend(d); d.innerHTML = repStudioHtml(pending.varUuid); rsBind(d); });
  const st = () => page.evaluate(() => document.querySelector('#anim [data-playing]')?.dataset.playing ?? null); await expect.poll(st).not.toBeNull();
  const a = await st(); await page.keyboard.press('Space'); expect(await st()).not.toBe(a);
});
