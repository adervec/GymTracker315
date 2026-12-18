// feat 910 — entering a number: the calculator works in the REAL app, and no number is refused without a reason on screen.
// The calculator was dead for a month because it built code out of the sum, which the page's Content-Security-Policy forbids.
// No test saw it: code run through page.evaluate is exempt from the policy. So everything here goes through real taps.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof openNumpad === 'function' && typeof startExerciseFromSuggestion === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => {
    state.studyNudge = false; state.unit = 'lb'; state.workoutControls.onScreenNumpad = true; state.calcMode = true;
    state.sessions = [{ id: 'cur', date: new Date().toISOString(), exercises: [] }]; saveState(); currentPage = 'workout'; render();
    let u = null; for (const [k, i] of VAR_INDEX) if (/machine/i.test(i.variation.title) && exMode(k).mode === 'standard') { u = k; break; }
    startExerciseFromSuggestion(u); document.getElementById('trk-toast').classList.remove('show');
  });
  await page.locator('#trk-sets-container .set-input[data-field="w"]').first().waitFor();
});

const field = (page, f) => page.locator(`#trk-sets-container .set-input[data-field="${f}"]`).first();
const press = async (page, keys) => { for (const k of keys) await page.locator(`#trk-numpad [data-np="${k}"]`).click(); };
const stored = page => page.evaluate(() => ({ w: pending.sets[0].w, r: pending.sets[0].r, open: !!modalState.numpad.open }));
// the message as the reader meets it: showing, and nothing drawn over it
const said = async page => { await page.waitForTimeout(350); return page.evaluate(() => { const t = document.getElementById('trk-toast'), r = t.getBoundingClientRect();
  if (!t.classList.contains('show')) return ''; t.style.pointerEvents = 'auto'; const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); t.style.pointerEvents = '';   // a plain message lets taps through (feat 911), so it has to be asked for
  return top === t ? t.textContent : 'HIDDEN: ' + t.textContent; }); };

test('the calculator takes a stack plus its add-on (27.5 + 3.75), and a plain number', async ({ page }) => {
  await field(page, 'w').click(); await press(page, ['2', '7', '.', '5', 'add', '3', '.', '7', '5']);
  await expect(page.locator('#trk-numpad .np-display')).toHaveText('27.5+3.75 = 31.25');
  await press(page, ['done']); expect(await stored(page)).toMatchObject({ w: 31.25, open: false });
  await expect(field(page, 'w')).toHaveValue('31.25');
  await field(page, 'w').click(); await press(page, ['clear', '4', '5', 'done']); expect((await stored(page)).w).toBe(45);
  await field(page, 'w').click(); await press(page, ['clear', 'done']); expect((await stored(page)).w, 'a cleared field is cleared').toBe('');
});

test('a sum that cannot be worked out stays on screen and says why', async ({ page }) => {
  await field(page, 'w').click(); await press(page, ['2', '7', '.', '5', 'add', 'done']);
  expect(await said(page)).toContain('not finished'); expect(await stored(page)).toMatchObject({ w: '', open: true });
  await expect(page.locator('#trk-numpad .np-display')).toHaveText('27.5+');
  await press(page, ['5', 'done']); expect(await stored(page)).toMatchObject({ w: 32.5, open: false });
});

test('the sums themselves', async ({ page }) => {
  const r = await page.evaluate(() => ({ v: ['45+45×2', '(45+45)×2', '2(45+10', '(2)(3)', '100−2.5', '-20', '10÷4', '0.1+0.2', '5×−2', '.5+.5', '45.', '45*2/3'].map(evalExpr), e: ['', '27.5+', '5+×3', '×5', '()', '5)', '3.7.5', '8÷0', '.', 'abc', '1:30'].map(x => calcSum(x).err) }));
  expect(r.v).toEqual([135, 180, 110, 6, 97.5, -20, 2.5, 0.3, -10, 1, 45, 30]);
  r.e.forEach((m, i) => expect(m, 'case ' + i).toBeTruthy());
  expect(r.e[1]).toContain('not finished'); expect(r.e[2]).toContain('+×'); expect(r.e[6]).toContain('3.7.5'); expect(r.e[7]).toContain('divided by 0');
});

test('leaving the calculator works the sum out instead of keeping its first number', async ({ page }) => {
  await field(page, 'w').click(); await press(page, ['4', '5', 'add', '4', '5', 'calctoggle']);
  await expect(page.locator('#trk-numpad .np-display')).toHaveText('90');
  await press(page, ['done']); expect((await stored(page)).w).toBe(90);
});

test('a timed hold keeps its value through the calculator', async ({ page }) => {
  const r = await page.evaluate(() => { let u = null; for (const [k] of VAR_INDEX) if (exMode(k).mode === 'time') { u = k; break; }
    const out = []; pending = { varUuid: u, subUuid: null, sets: [{ w: 0, r: 90 }] }; renderModal();
    openNumpad(0, 'r'); out.push(modalState.numpad.buf); closeNumpad(); out.push(pending.sets[0].r);
    state.calcMode = false; openNumpad(0, 'r'); out.push(modalState.numpad.buf); numpadHandleKey('calctoggle'); out.push(modalState.numpad.buf); closeNumpad(); out.push(pending.sets[0].r); return out; });
  expect(r).toEqual(['90', 90, '1:30', '90', 90]);
});

test('a key the numpad will not take, and a number that cannot be saved, both say why', async ({ page }) => {
  await page.evaluate(() => { state.calcMode = false; });
  await field(page, 'w').click(); await press(page, ['1', '.', '5', '.']); expect(await said(page)).toContain('already a decimal point');
  await press(page, ['clear', ...'12345678']); expect(await said(page)).toContain('No room'); expect(await page.evaluate(() => modalState.numpad.buf)).toBe('1234567');
  await press(page, ['done']); expect(await said(page)).toMatch(/1234567 lb is over your weight limit of \d+ lb/);
  await field(page, 'w').click(); await press(page, ['clear', '0', 'done']); expect(await said(page)).toContain('more than 0');
  await page.evaluate(() => { state.calcMode = true; commitSetField(0, 'w', 45); });
  await field(page, 'r').click(); await press(page, ['7', '.', '5', 'done']); expect(await said(page)).toContain('whole number');
});

test('a cap set for one exercise is named as the reason', async ({ page }) => {
  await page.evaluate(() => setExMaxW(pending.varUuid, 95));
  await field(page, 'w').click(); await press(page, ['9', '5', 'add', '3', '.', '7', '5', 'done']);
  expect(await said(page)).toContain('98.75 lb is over the cap of 95 lb set for this exercise');
});

test('tapping a greyed-out Save says what is missing', async ({ page }) => {
  const tapSave = async () => { const b = await page.locator('#trk-save-btn').boundingBox(); await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); return said(page); };
  expect(await tapSave()).toContain('at least one complete set');
  await page.evaluate(() => { commitSetField(0, 'w', 45); }); expect(await tapSave()).toContain('Set 1: finish it or remove it');
  await page.evaluate(() => { commitSetField(0, 'r', 7.5); }); expect(await tapSave()).toContain('Set 1: Reps must be a whole number');
});

test('a 7.5 lb stack with a 3.75 add-on can be set up', async ({ page }) => {
  const r = await page.evaluate(() => { modalState.setup = {}; const st = setupState('pin'); st.inc = 7.5; const html = renderSetupBody('pin', 'x'); for (let i = 0; i < 4; i++) st.stack = pinStep(st.stack, 1, st); st.toppers['3.75'] = 1;
    const d = document.createElement('div'); d.innerHTML = html; return { slider: d.querySelector('input[type=range]').value, topper: !!d.querySelector('[data-x-topper="3.75"]'), total: setupTotal('pin') }; });
  expect(r).toEqual({ slider: '7.5', topper: true, total: 31.25 });
});

test('feat 911 — a plain message lets the tap through to what is under it; one that does something takes the tap', async ({ page }) => {
  const r = await page.evaluate(async () => { const t = document.getElementById('trk-toast'), pe = () => getComputedStyle(t).pointerEvents;
    toast('Saved 3 sets'); const plain = pe(); let ran = 0; toast('Update ready: tap to reload', 2500, () => { ran++; }); const action = pe(); t.click(); return { plain, action, ran }; });
  expect(r).toEqual({ plain: 'none', action: 'auto', ran: 1 });
});

// feat 911 — a tap on a set field (read-only: the number pad types into it) used to leave the page's invisible caret stranded on it,
// and the browser then re-walked all 450,000 elements of the page on every frame: the number pad felt dead.
test('feat 911 — no stray caret is left behind by a set field, a prompt, or anything else that is not a text box', async ({ page, isMobile }) => {
  const stray = () => page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res([getSelection().rangeCount, getSelection().type])))));
  if (isMobile) await field(page, 'w').tap(); else await field(page, 'w').click();
  await press(page, ['4', '5']); expect(await stray(), 'after the number pad opened').toEqual([0, 'None']);
  await press(page, ['done']); expect(await stray()).toEqual([0, 'None']);
  await page.evaluate(() => { const i = document.createElement('input'); document.getElementById('trk-modal-body').appendChild(i); i.focus(); i.remove(); document.body.classList.toggle('probe'); });
  expect(await stray(), 'a text box that went away while it had the focus').toEqual([0, 'None']);
  await page.evaluate(() => { const i = document.createElement('input'); i.id = 'probe-in'; document.getElementById('trk-modal-body').appendChild(i); i.focus(); i.value = 'abc'; i.setSelectionRange(1, 2); document.body.classList.toggle('probe'); });
  expect(await page.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => res([document.activeElement.id, document.activeElement.selectionStart, document.activeElement.selectionEnd]))))), 'a text box in use keeps its caret').toEqual(['probe-in', 1, 2]);
});

