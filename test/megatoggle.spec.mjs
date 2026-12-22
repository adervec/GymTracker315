// feat 396 — the picker's category filter is ONE button. feat 958 — a tap opens a sheet of tiles (it used to cycle
// All/Push/Pull/Lower/Core/Full); a long press still goes back to All.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';

const openPicker = () => {
  pending.varUuid = null; modalState.showPicker = true; modalState.open = true; modalState.supersetMode = false;
  modalState.pickerMega = 'all'; modalState.pickerSub = 'all'; modalState.pickerEquip = 'all'; modalState.pickerSearch = '';
  modalState.pickerFavOnly = false; modalState.pickerExplored = 'all'; modalState.pickerVolStatus = 'all'; modalState.pickerTrend = 'all'; modalState.planStepFilter = null;
  renderModal();
};

test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderModal === 'function' && typeof MEGA_ORDER !== 'undefined' && typeof modalState !== 'undefined', null, { timeout: 15000 });
});

test('feat 396, 958 — the category is one button, and a tap opens the tiles', async ({ page }) => {
  const r = await page.evaluate((open) => {
    eval('(' + open + ')')();
    const toggle = document.getElementById('trk-picker-mega'), label = toggle.textContent.trim();
    toggle.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); toggle.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
    return { label, order: MEGA_ORDER, tiles: [...document.querySelectorAll('.cat-sheet .cat-grid [data-go]')].map(b => b.dataset.go) };
  }, openPicker.toString());
  expect(r.label).toContain('Category'); expect(r.order[0]).toBe('all');
  expect(r.tiles.length).toBeGreaterThan(10); r.tiles.forEach(x => expect(r.order).toContain(x));
});

test('feat 396 — a long-press reverts the toggle to All', async ({ page }) => {
  await page.evaluate((open) => {
    eval('(' + open + ')')();
    // a category chosen, then a hold (no release) on the freshly-rendered button
    setPickerCat('pull', 'rows', 'all');
    document.getElementById('trk-picker-mega').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
  }, openPicker.toString());
  // trackerPress longMs defaults to 2000ms — wait it out, then the hold should have reset to All
  await page.waitForTimeout(2400);
  const mega = await page.evaluate(() => modalState.pickerMega);
  expect(mega).toBe('all');
});
