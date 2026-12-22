import { test, expect } from '@playwright/test';
// feat 958 - the categories: a sheet of tiles for category, group and section, in the picker and on the Reference page
const open = async page => { await page.goto('/gym-tracker.html'); await page.waitForFunction(() => typeof categorySheet === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { pending.varUuid = null; modalState.showPicker = true; modalState.supersetMode = false; resetPickerNormalFilters(); modalState.planStepFilter = null; openLogModal(); }); };
const press = (page, id, ms) => page.evaluate(async ([id, ms]) => { const b = document.getElementById(id), ev = n => b.dispatchEvent(new PointerEvent(n, { bubbles: true })); ev('pointerdown'); if (ms) await new Promise(q => setTimeout(q, ms)); if (b.isConnected) ev('pointerup'); await new Promise(q => setTimeout(q, 60)); }, [id, ms]);
// a sheet ignores taps for its first moments (GHOST_CLICK_MS), so wait as long as a finger would
const tile = async (page, go) => { await page.waitForTimeout(450); await page.locator(`.cat-sheet [data-go="${go}"]`).click(); };

test('every movement is in one group of one category, and every exercise of a divided movement is in one section', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => { const ids = CATEGORIES.flatMap(c => c[2].flatMap(g => g[2].split(' '))), known = new Set(FAMILIES.map(f => f.id)), out = { twice: ids.filter((x, i) => ids.indexOf(x) !== i), forgotten: [...known].filter(x => !ids.includes(x)), bad: [], size: [], dupId: [], dupLabel: [] };
    CATEGORIES.forEach(c => { const g = c[2].map(x => x[0]), l = c[2].map(x => x[1]); if (new Set(g).size !== g.length || new Set(l).size !== l.length) out.dupId.push(c[0]); });
    Object.keys(SECTIONS).forEach(f => { const fam = FAMILIES.find(x => x.id === f), own = fam ? fam.variations.filter(v => !v._custom).map(v => v.id) : [], put = SECTIONS[f].flatMap(s => s[2].split(' ')), labels = SECTIONS[f].map(s => s[1]);
      own.filter(x => put.filter(y => y === x).length !== 1).forEach(x => out.bad.push('no section, or two: ' + f + '/' + x)); put.filter(x => !own.includes(x)).forEach(x => out.bad.push('unknown: ' + f + '/' + x)); if (new Set(labels).size !== labels.length) out.dupLabel.push(f);
      SECTIONS[f].forEach(s => { const n = s[2].split(' ').length; if (n < 2 || n > 20) out.size.push(f + '/' + s[0] + ' ' + n); }); });
    return out; });
  expect(r).toEqual({ twice: [], forgotten: [], bad: [], size: [], dupId: [], dupLabel: [] });
});

test('category, group, section: each tap narrows the list, and the numbers on the tiles are what the list shows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await open(page);
  await press(page, 'trk-picker-mega'); const sheet = await page.evaluate(() => { const s = document.querySelector('.cat-sheet'), r = [...s.querySelectorAll('.cat-tile')].map(e => e.getBoundingClientRect()); return { small: r.filter(q => q.height < 44 || q.width < 44).length, side: s.scrollWidth - s.clientWidth, tall: s.scrollHeight - s.clientHeight, n: r.length }; });
  expect(sheet.small).toBe(0); expect(sheet.side).toBe(0); expect(sheet.tall, 'all of it on one phone screen').toBeLessThan(2); expect(sheet.n).toBeGreaterThan(12);
  await tile(page, 'cardio'); await tile(page, 'battle-ropes'); await press(page, 'trk-picker-sec'); const said = +(await page.locator('.cat-sheet [data-go="battle-rope-work/slams"] i').textContent()); await tile(page, 'battle-rope-work/slams');
  const r = await page.evaluate(() => ({ cat: pickerCat(), rows: [...document.querySelectorAll('#trk-picker-results-wrap .picker-var:not(.usual)')].map(e => VAR_INDEX.get(e.dataset.varuuid).variation.title), heads: [...document.querySelectorAll('.picker-sec')].map(e => e.textContent), chips: [...document.querySelectorAll('.pf-chip')].map(e => e.textContent) }));
  expect([r.cat.m, r.cat.s, r.cat.c]).toEqual(['cardio', 'battle-ropes', 'battle-rope-work/slams']); expect(r.rows.length).toBe(said); r.rows.forEach(x => expect(x).toMatch(/slam/i)); expect(r.heads).toEqual(['Slams']); expect(r.chips.length, 'one chip for the three').toBe(1);
  await press(page, 'trk-picker-mega'); await tile(page, 'pull'); await tile(page, 'rows'); const c = await page.evaluate(() => [pickerCat().c, document.querySelectorAll('.picker-sec').length]); expect(c[0], 'a section does not outlive its group').toBe('all'); expect(c[1]).toBeGreaterThan(3);
  await press(page, 'trk-picker-mega', 2200); expect(await page.evaluate(() => [pickerCat().m, pickerCat().s])).toEqual(['all', 'all']);
});

test('back steps up, Escape closes, a search drops the headings, and an exercise listed twice counts once', async ({ page }) => {
  await open(page); await press(page, 'trk-picker-mega'); await tile(page, 'lower'); await tile(page, '^'); expect(await page.locator('.cat-sheet .cat-head').textContent()).toContain('Category'); await page.keyboard.press('Escape'); await page.waitForTimeout(300); expect(await page.locator('.cat-sheet').count()).toBe(0);
  const r = await page.evaluate(() => { setPickerCat('lower', 'squats', 'all'); const rows = () => [...document.querySelectorAll('#trk-picker-results-wrap .picker-var:not(.usual)')].map(e => e.dataset.varuuid), n = new Set(rows()).size, said = parseInt(document.querySelector('#trk-picker-results-wrap').textContent.replace(/\D*/, ''), 10), last = [...document.querySelectorAll('.picker-sec')].pop().textContent;
    modalState.pickerSearch = 'squat'; renderModal(); return { n, said, last, heads: document.querySelectorAll('.picker-sec').length }; });
  expect(r.said).toBe(r.n); expect(r.last).toBe('Also listed here'); expect(r.heads).toBe(0);
});

test('the Reference uses the same sheet, with the sections as headings inside a movement', async ({ page }) => {
  await open(page); await page.evaluate(() => { closeLogModal(); navTo('reference'); }); await page.waitForSelector('#ref-mega'); await press(page, 'ref-mega'); await tile(page, 'pull'); await tile(page, 'rows');
  const r = await page.evaluate(() => { toggleEx('row'); const heads = [...document.querySelectorAll('#panel-reference .ref-sec')].map(e => e.textContent); setRefCat('pull', 'rows', 'row/' + SECTIONS.row[1][0]); toggleEx('row'); const out = { heads, cards: [...document.querySelectorAll('.exercise[data-id^="ref-"]')].map(e => e.dataset.id), vars: document.querySelectorAll('#panel-reference .variation').length, want: SECTIONS.row[1][2].split(' ').length, badge: document.querySelector('#panel-reference .mega-badge').textContent }; openInReference('stretch', 'mobility'); out.via = [currentMega, currentSub, currentSec]; return out; });
  expect(r.heads.length).toBeGreaterThan(3); expect(r.cards).toEqual(['ref-row']); expect(r.vars).toBe(r.want); expect(r.badge).toBe('Pull'); expect(r.via).toEqual(['mobility', 'all', 'all']);
});
