// feat 953 — house standard 35: a delete happens at once and offers Undo for 8 seconds; for 30 days it is under Settings › Data › Recently deleted.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html';
test.beforeEach(async ({ page }) => {
  await page.goto(APP, { waitUntil: 'load' }); await page.waitForFunction(() => typeof deleteWithUndo === 'function' && VAR_INDEX.size > 0 && typeof renderGlossary === 'function');
  await page.evaluate(() => { const id = x => [...VAR_INDEX].find(([, i]) => i.variation.id === x)[0], day = d => new Date(Date.now() - d * 864e5).toISOString(); window.B = id('bb-flat-bench'); window.Q = id('bb-back-squat'); state.studyNudge = false; state.trash = []; state.deletedSessions = [];
    state.sessions = [9, 5, 2].map(d => ({ id: 's' + d, date: day(d), endedAt: day(d - 0.04), updatedAt: day(d), notes: { location: 'Home', general: 'fine' }, exercises: [{ varUuid: B, subUuid: null, sets: [{ w: '135', r: '8' }] }, { varUuid: Q, subUuid: null, sets: [{ w: '225', r: '5' }] }] })); saveState(); render(); });
});
const undo = page => page.locator('#trk-toast .toast-btn').click(), noPopup = page => page.evaluate(() => document.querySelectorAll('.choice-backdrop').length);

test('History: one exercise of one day goes at once, Undo puts it back, and the other device hears of both', async ({ page }) => {
  await page.evaluate(() => { historyKey = { varUuid: B, subUuid: null }; historyView = 'detail'; navTo('history'); render(); });
  await page.locator('[data-del-session]').first().click(); expect(await noPopup(page)).toBe(0);
  await expect(page.locator('#trk-toast')).toContainText('Deleted: '); expect(await page.evaluate(() => state.sessions.map(s => s.exercises.length))).toEqual([2, 2, 1]);
  const box = await page.locator('#trk-toast .toast-btn').boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44);
  const gone = await page.evaluate(() => state.sessions[2].updatedAt); await undo(page);
  const r = await page.evaluate(() => ({ ex: state.sessions[2].exercises.map(e => e.varUuid === B), at: state.sessions[2].updatedAt, trash: state.trash.length, sets: state.sessions[2].exercises[0].sets })); expect(r.ex, 'back in its place').toEqual([true, false]); expect(r.at >= gone).toBe(true); expect(r.trash).toBe(0); expect(r.sets).toEqual([{ w: '135', r: '8' }]);
});

test('a workout deleted with its last exercise stays deleted after a sync, and comes back after Undo even if the other device heard of the delete', async ({ page }) => {
  const r = await page.evaluate(() => { const cloud = JSON.parse(JSON.stringify(syncPayload(state))), s = state.sessions[2]; removeExerciseFrom(s, B, null); removeExerciseFrom(s, Q, null); const after = state.sessions.length, told = JSON.parse(JSON.stringify(syncPayload(state)));
    applyImport(cloud, 'merge'); const synced = state.sessions.some(x => x.id === 's2'); const put = state.trash.map(e => e.id).map(id => restoreFromTrash(id)); const back = state.sessions.find(x => x.id === 's2');
    applyImport(told, 'merge'); return { after, synced, put, ex: back && back.exercises.length, still: state.sessions.some(x => x.id === 's2'), inCloud: 'trash' in told }; });
  expect(r).toEqual({ after: 2, synced: false, put: [true, true], ex: 2, still: true, inCloud: false });
});

test('the running workout: discarded in one tap, and Undo brings it back with the sets being typed', async ({ page }) => {
  await page.evaluate(() => { state.sessions.push(Object.assign(newSession({ startedManually: true }), { id: 'now', exercises: [{ varUuid: B, subUuid: null, sets: [{ w: '100', r: '5', ts: new Date().toISOString() }] }] })); pending = { varUuid: Q, subUuid: null, sets: [{ w: '200', r: '' }] }; saveState(); discardActiveWorkout(); });
  expect(await noPopup(page)).toBe(0); expect(await page.evaluate(() => [!!getActiveSession(), pending.varUuid, state.deletedSessions.length])).toEqual([false, null, 1]);
  await undo(page); expect(await page.evaluate(() => [getActiveSession().id, pending.varUuid === Q, pending.sets[0].w, state.deletedSessions.length])).toEqual(['now', true, '200', 0]);
});

test('plans, gyms, measurements, notes, looks and requests all come back as they were', async ({ page }) => {
  const r = await page.evaluate(() => { const out = {}, now = new Date().toISOString(), P = Object.assign(JSON.parse(JSON.stringify(state.plans[0])), { id: 'mine', name: 'Mine' }), copy = x => JSON.parse(JSON.stringify(x)); state.plans.push(P); state.gyms = [{ id: 'g', name: 'Corner' }]; state.bodyComp = [{ date: now, weightKg: 80, updatedAt: now }]; state.rsAvatars = [{ id: 'l', name: 'Red' }]; state.analysisRequests = [{ id: 'a', q: 'Why?', updatedAt: now }]; state.planRequests = [{ id: 'p', q: 'A plan', updatedAt: now }];
    const round = (k, label, x, gone, has) => { const was = copy(x); deleteWithUndo(k, label, x, gone); const away = has(); const id = state.trash[0].id; restoreFromTrash(id); const b = has(), same = b && Object.keys(was).every(f => f === 'updatedAt' || JSON.stringify(b[f]) === JSON.stringify(was[f])); out[k] = [!away, !!same, state.trash.length]; };
    round('plan', 'Mine', P, () => { tombstonePlan('mine'); state.plans = state.plans.filter(p => p.id !== 'mine'); }, () => state.plans.find(p => p.id === 'mine')); round('gym', 'Corner', state.gyms[0], () => deleteGym('g'), () => state.gyms.find(g => g.id === 'g')); round('body', 'm', state.bodyComp[0], () => { tombstoneBody(bodyDayKey({ date: now })); state.bodyComp = []; }, () => state.bodyComp[0]);
    round('look', 'Red', state.rsAvatars[0], () => { state.rsAvatars = []; }, () => state.rsAvatars[0]); round('ask', 'Why?', state.analysisRequests[0], () => deleteAnalysisRequest('a'), () => state.analysisRequests[0]); round('planreq', 'A plan', state.planRequests[0], () => deletePlanRequest('p'), () => state.planRequests[0]);
    const s = state.sessions[0]; notesEditingSession = s.date; clearNotes(); out.notesGone = !s.notes.general; restoreFromTrash(state.trash[0].id); out.notesBack = s.notes.general;
    const other = { sessions: [], plans: [], deletedPlans: [{ id: 'mine', deletedAt: now }], savedAt: now }; applyImport(other, 'merge'); out.planStays = state.plans.some(p => p.id === 'mine'); return out; });
  for (const k of ['plan', 'gym', 'body', 'look', 'ask', 'planreq']) expect(r[k], k).toEqual([true, true, 0]);
  expect([r.notesGone, r.notesBack, r.planStays]).toEqual([true, 'fine', true]);
});

test('the list: five at first, Show all, Put back; nothing older than 30 days; not sent to the cloud', async ({ page }) => {
  await page.evaluate(() => { const at = d => new Date(Date.now() - d * 864e5).toISOString(); state.trash = [1, 2, 3, 4, 5, 6, 40].map(d => ({ id: 't' + d, kind: 'gym', label: 'Gym ' + d + ' <b>', at: at(d), data: { id: 'g' + d, name: 'Gym ' + d } })); state.gyms = []; saveState(); navTo('set-data'); });
  const rows = page.locator('.trash-list li'); await expect(rows).toHaveCount(5); await expect(rows.first()).toContainText('Gym 1 <b>'); await page.locator('#trash-all').click(); await expect(rows).toHaveCount(6);
  await rows.nth(1).getByRole('button', { name: 'Put back' }).click(); await expect(rows).toHaveCount(5); expect(await page.evaluate(() => state.gyms.map(g => g.id))).toEqual(['g2']); expect(await page.evaluate(() => 'trash' in syncPayload(state))).toBe(false);
});

test('a bulk change of the log and a cleared sheet can be taken back; a tap beside Undo only closes the message; holding first still works', async ({ page }) => {
  const r = await page.evaluate(() => { const was = JSON.stringify(state.sessions.map(s => s.exercises)); const copy = _deepClone(state.sessions); rescaleVariationWeights(B, 2, 0, true); const changed = JSON.stringify(state.sessions.map(s => s.exercises)) !== was; putSessionsBack(copy); return [changed, JSON.stringify(state.sessions.map(s => s.exercises)) === was]; }); expect(r).toEqual([true, true]);
  await page.evaluate(() => { pending = { varUuid: B, subUuid: null, sets: [{ w: '135', r: '8' }] }; openLogModal(); doClearPending(); }); expect(await page.evaluate(() => pending.varUuid)).toBeNull(); await undo(page); expect(await page.evaluate(() => [pending.varUuid === B, pending.sets[0].w])).toEqual([true, '135']);
  await page.evaluate(() => { closeLogModal(); deleteWithUndo('gym', 'Corner', { id: 'z', name: 'Corner' }, () => {}); document.getElementById('trk-toast').click(); }); expect(await page.evaluate(() => [state.trash.length, document.getElementById('trk-toast').classList.contains('show'), (state.gyms || []).some(g => g.id === 'z')])).toEqual([1, false, false]);
  expect(await page.evaluate(async () => { state.longPressConfirm = { enabled: true, ms: 1500 }; const b = document.createElement('button'); document.body.appendChild(b); let done = false; holdFirst(b).then(() => { done = true; }); await new Promise(q => setTimeout(q, 50)); return done; })).toBe(false);
});

test('a message that only tells you something waits until Undo has gone, and is not lost', async ({ page }) => {
  const bar = page.locator('#trk-toast'); await page.evaluate(() => { deleteWithUndo('gym', 'Corner', { id: 'z', name: 'Corner' }, () => {}); toast('first'); toast('second'); });
  await expect(bar).toContainText('Deleted: Corner'); await expect(bar.locator('.toast-btn')).toBeVisible();
  await undo(page); await expect(bar).toHaveText(/second/, { timeout: 5000 }); expect(await page.evaluate(() => [state.gyms.some(g => g.id === 'z'), window._toastNext])).toEqual([true, null]);
  await page.evaluate(() => { toast('Deleted: x', 300, () => {}, 'Undo'); toast('third'); }); await expect(bar).toHaveText('third');
});
