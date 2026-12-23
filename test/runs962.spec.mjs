import { test, expect } from '@playwright/test';
// feat 962 - one run is one entry on every device, whatever order the feed and the syncs come in; what you deleted stays deleted; every setting and entry
// goes by the time it was changed; and the stored text stays small. Two devices share a pretend cloud in this file's memory. All data here is made up.
const APP = '/gym-tracker.html', H = 36e5, T0 = Date.now();
const ready = async page => { await page.goto(APP); await page.waitForFunction(() => typeof runsOnce === 'function' && typeof syncMerge === 'function' && VAR_INDEX.size > 0); };

const files = new Map();
async function device(browser, baseURL) {
  const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block' }), page = await ctx.newPage();
  await ctx.route('**/pretend/**', async r => { const q = r.request(), k = new URL(q.url()).pathname.split('/pretend/')[1];
    if (q.method() === 'PUT') { files.set(k, q.postData()); return r.fulfill({ json: {} }); }
    return files.has(k) ? r.fulfill({ contentType: 'application/json', body: files.get(k) }) : r.fulfill({ status: 404, body: '' }); });
  await ready(page);
  await page.evaluate(() => { const at = n => '/pretend/' + window.ROOM + '-' + n; window.BOOT = JSON.stringify(state); if (_coworkPollTimer) clearInterval(_coworkPollTimer); cloudPushTrigger = () => {};   // a sync happens only when this test says so
    const door = { label: () => 'pretend', signedIn: () => true, signIn: async () => {}, read: async n => { const r = await fetch(at(n)); return r.ok ? r.text() : null; }, write: async (n, t) => { await fetch(at(n), { method: 'PUT', body: typeof t === 'string' ? t : await t.text() }); }, list: async () => [], remove: async () => {} }; coworkCloud = () => door; });
  return page;
}
const sit = (p, room) => p.evaluate(room => { window.ROOM = room; state = JSON.parse(window.BOOT); normalizeState(); state.cowork.enabled = true; Object.assign(state, { sessions: [], stravaActivities: [], deletedSessions: [], trash: [], coworkLocal: { processed: {}, history: [], lastRuns: {}, declared: {} }, cloudSync: { provider: 'custom', enabled: true, perProvider: { custom: { url: location.origin + '/pretend/' + room + '-state' } } } }); saveState(); }, room);
let turn = 0; const feed = (room, rows) => files.set(room + '-shared-activities.json', JSON.stringify({ schema: 1, owner: 'runner', updated: new Date(T0 + ++turn).toISOString(), sources: {}, activities: rows }));
const act = (ids, ago, o) => ({ ids, start: new Date(T0 - ago).toISOString().replace('Z', '+00:00'), kind: 'run', type: 'running', minutes: 52.4, km: 10.02, avg_hr: 146, max_hr: 171, kcal: 610, sources: ids.map(i => i[0] === 'g' ? 'Garmin' : 'Strava'), ...(o || {}) });
const read = p => p.evaluate(() => coworkPollAll(false)), push = p => p.evaluate(() => cloudPushNow()), pull = p => p.evaluate(async () => { await cloudPullNow(true); await cloudPushNow(); });
const del = p => p.evaluate(() => { const x = state.sessions[0], e = x.exercises[0]; removeExerciseFrom(x, e.varUuid, e.subUuid); });
const look = p => p.evaluate(() => [state.sessions.map(s => s.stravaId).sort().join(' '), state.stravaActivities.length, state.sessions.map(s => s.notes || '').join('')]);
const G = 'garmin:900001', S = 'strava:77001', STRAVA = '77001';

// each: what happens on the desktop (A) and the phone (B), and what both must show in the end: [the entries by activity, rows in the list, notes]
const ORDERS = {
  'both read the feed before either has synced': [async (A, B, r) => { feed(r, [act([G, S], H)]); await read(A); await push(A); await read(B); await push(B); }, [STRAVA, 1, '']],
  'the desktop saw the watch only, the phone saw both': [async (A, B, r) => { feed(r, [act([G], H)]); await read(A); await push(A); feed(r, [act([G, S], H)]); await read(B); await push(B); await read(A); }, [STRAVA, 1, '']],
  'one device has the Strava copy, the other the watch copy': [async (A, B, r) => { feed(r, [act([S], H + 6e4)]); await read(A); await push(A); feed(r, [act([G], H)]); await read(B); await push(B); }, [STRAVA, 1, '']],
  'an older version left it twice on both and in the cloud': [async (A, B, r) => { for (const p of [A, B]) await p.evaluate(rows => { rows.forEach((x, i) => { const a = normStravaActivity(feedToActivity(x)), s = stravaActivityToCardioSession(a); state.stravaActivities.push(a); state.sessions.push(Object.assign(s, { id: 'old-' + i, updatedAt: new Date().toISOString() })); }); saveState(); }, [act([G], H), act([G, S], H)]); await push(A); feed(r, [act([G, S], H)]); await read(A); await push(A); await read(B); await push(B); }, [STRAVA, 1, '']],
  'a note on the phone, then the desktop reads the feed': [async (A, B, r) => { feed(r, [act([G, S], H)]); await read(B); await B.evaluate(() => { state.sessions[0].notes = 'hilly'; touchSession(state.sessions[0]); saveState(); }); await push(B); await read(A); await push(A); }, [STRAVA, 1, 'hilly']],
  'two runs in one day stay two': [async (A, B, r) => { feed(r, [act([G, S], 5 * H), act(['garmin:900002'], H)]); await read(A); await push(A); await read(B); await push(B); }, [STRAVA + ' garmin:900002', 2, '']],
  'a false start and the run 100 seconds later stay two': [async (A, B, r) => { const short = act(['garmin:41'], H + 1e5, { minutes: 0.7, km: 0.12 }); feed(r, [short]); await read(A); await push(A); feed(r, [short, act(['garmin:42'], H)]); await read(A); await push(A); }, ['garmin:41 garmin:42', 2, '']],
  'deleted, and the feed is read again': [async (A, B, r) => { feed(r, [act([G], H)]); await read(A); await push(A); await pull(B); await del(A); await push(A); feed(r, [act([G], H)]); await read(A); feed(r, [act([G], H)]); await read(B); }, ['', 1, '']],
  'deleted while only the watch had it, then Strava has it too': [async (A, B, r) => { feed(r, [act([G], H)]); await read(A); await push(A); await pull(B); await del(A); await push(A); feed(r, [act([G, S], H)]); await read(A); await push(A); await read(B); await push(B); }, ['', 1, '']],
  'deleted, then put back': [async (A, B, r) => { feed(r, [act([G, S], H)]); await read(A); await push(A); await pull(B); await del(A); await push(A); await pull(B); await A.evaluate(() => restoreFromTrash(state.trash[0].id)); await push(A); await read(B); await read(A); }, [STRAVA, 1, '']],
};
test('a run is one entry on both devices, whatever comes first', async ({ browser, baseURL }) => {
  test.setTimeout(240000); const [A, B] = await Promise.all([device(browser, baseURL), device(browser, baseURL)]); let n = 0; const got = {}, want = {};
  for (const [name, [go, end]] of Object.entries(ORDERS)) { const room = 'r' + (++n); await sit(A, room); await sit(B, room); await go(A, B, room); await pull(A); await pull(B); await pull(A); got[name] = [await look(A), await look(B)]; want[name] = [end, end]; }
  expect(got).toEqual(want); await A.context().close(); await B.context().close();
});

test('taking a workout and a run apart is remembered, and two older entries of one run lose nothing', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { const at = new Date(Date.now() - 3 * 36e5).toISOString(), out = {}, a = { id: '501', name: 'Lift', sportType: 'WeightTraining', startDate: at, elapsedSec: 3600 };
    const gym = newSession({ date: at }); gym.exercises = [{ varUuid: [...VAR_INDEX.keys()].find(u => exMode(u).mode === 'standard'), subUuid: null, sets: [{ w: 50, r: 8, ts: at }] }]; state.sessions = [gym]; state.stravaActivities = [a]; linkStrava(gym.date, '501'); out.linked = state.sessions[0].stravaId; unlinkStrava(gym.date);
    const b = reconcileStravaBuckets(); out.apart = [state.sessions[0].stravaId || null, b.proposed.map(x => !!x.refused)];
    const run = { id: '502', name: 'Run', sportType: 'Run', startDate: at, elapsedSec: 3000, distance: 10020 }, mk = (id, up, o) => { const s = stravaActivityToCardioSession(run); Object.assign(s, { id, updatedAt: up }); Object.assign(s.exercises[0].cardio, o || {}); return s; };
    state.stravaActivities = [run]; state.trash = []; const one = mk('old-1', '2026-12-01T08:00:00.000Z', { effort: 4 }), two = mk('old-2', '2026-12-01T09:00:00.000Z'); one.notes = 'windy'; state.sessions = [one, two]; runsOnce(); const s = state.sessions[0];
    out.kept = [state.sessions.length, s.id, s.notes, s.exercises[0].cardio.effort, runsOnce()]; return out; });
  expect(r.linked).toBe('501'); expect(r.apart, 'offered again, but no longer joined by itself').toEqual([null, [true]]); expect(r.kept).toEqual([1, 'old-2', 'windy', 4, false]);
});

test('every setting and entry goes by its own time: the last change wins, a removal travels, and a push does not undo what you just did', async ({ page }) => {
  await ready(page); const r = await page.evaluate(async () => { let cloud = null; CLOUD_PROVIDERS.fake = { pull: async () => cloud && JSON.parse(cloud), push: async b => { cloud = b; } }; cloudPushTrigger = () => {}; render = () => {};
    const [u, v] = [...VAR_INDEX.keys()].filter(x => !isSuppressedVar(x)).slice(20, 22), start = JSON.stringify({ ...state, sessions: [], plans: [], seededPlanIds: [], syncAt: undefined, favoriteVars: {}, hiddenVars: {}, gyms: [], unit: 'lb' }), dev = () => { const s = JSON.parse(start); s.cloudSync = { enabled: true, provider: 'fake' }; return { s, was: null }; };
    let cur = null; const on = d => { if (cur) { cur.s = state; cur.was = _syncWas; } cur = d; state = d.s; _syncWas = d.was || syncText(); }, wait = () => new Promise(r => setTimeout(r, 3)), see = () => [state.unit, !!state.favoriteVars[u], !!state.hiddenVars[v], (state.gyms || []).map(g => g.name).join(), (state.exerciseMaxW || {})[u] || 0], out = {}, P = dev(), D = dev(), OLD = dev();
    on(P); state.unit = 'kg'; state.favoriteVars[u] = true; state.gyms = [{ id: 'g1', name: 'Old gym' }]; saveState(); await cloudPushNow(); for (const d of [D, OLD]) { on(d); await cloudPullNow(true); } out.first = see();
    await wait(); on(D); state.exerciseMaxW = { [u]: 80 }; state.gyms[0] = { ...state.gyms[0], name: 'New gym' }; saveState(); await wait(); on(P); delete state.favoriteVars[u]; state.hiddenVars[v] = true; saveState();
    await cloudPushNow(); out.own = see(); on(D); await cloudPushNow(); out.desktop = see(); on(P); await cloudPullNow(true); out.phone = see(); on(OLD); await wait(); state.stepLen = { [v]: 0.7 }; saveState(); await cloudPushNow(); out.old = see(); on(D); await cloudPullNow(true); out.after = see().concat(state.stepLen[v]); return out; });
  const both = ['kg', false, true, 'New gym', 80]; expect(r.first).toEqual(['kg', true, false, 'Old gym', 0]); expect(r.own, 'your own change is still there after its push').toEqual(['kg', false, true, 'Old gym', 0]);
  expect(r.desktop).toEqual(both); expect(r.phone).toEqual(both); expect(r.old, 'a device that slept for a while undoes nothing').toEqual(both); expect(r.after).toEqual([...both, 0.7]);
});

test('a workout that changed goes with its own time, whoever changed it, and nothing is lost in what is stored', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { cloudPushTrigger = () => {}; const day = i => new Date(Date.now() - i * 864e5).toISOString(), u = [...VAR_INDEX.keys()].find(x => exMode(x).mode === 'standard'), out = {};
    const mk = i => ({ id: 's' + i, date: day(i), updatedAt: day(i), endedAt: day(i), exercises: [{ varUuid: u, subUuid: null, sets: [{ w: 60, r: 8, ts: day(i) }, { w: 60, r: 7, ts: day(i) }] }] }); state.sessions = [1, 2, 3, 4].map(mk); _syncWas = syncText();
    const cloud = JSON.parse(JSON.stringify(state.sessions)), was = cloud.map(sessionTs), [a, b, c] = state.sessions; a.endReason = 'auto'; b.exercises[0].sets.pop(); c.planId = 'p1'; saveState(); out.newer = state.sessions.map((s, i) => sessionTs(s) > was[i]); const now = JSON.stringify(state.sessions); saveState(); out.once = JSON.stringify(state.sessions) === now;
    applyImport({ sessions: cloud }, 'merge', true); out.kept = JSON.stringify(state.sessions.slice().sort((x, y) => x.id < y.id ? -1 : 1)) === now;   // the cloud's older copy changes nothing
    const d = state.sessions.find(s => s.id === 's4'); d.updatedAt = '2031-01-01T00:00:00.000Z'; _syncWas = syncText(); d.notes = 'x'; saveState(); out.ahead = d.updatedAt;   // written by a device whose clock runs ahead
    state.sessions = [{ date: day(9), exercises: [], notes: 'one' }, { date: day(9), exercises: [], notes: 'two' }, null, mk(2)]; saveState(); out.stored = JSON.parse(localStorage.getItem(STORAGE_KEY)).sessions.map(s => s.notes || s.id); state.sessions = []; saveState(); out.none = JSON.parse(localStorage.getItem(STORAGE_KEY)).sessions;
    const odd = { id: 'odd', date: day(2), updatedAt: 'zz no date', exercises: [], notes: 'a' }, inStore = () => JSON.parse(localStorage.getItem(STORAGE_KEY)).sessions[0].notes; state.sessions = [odd]; _syncWas = syncText(); odd.notes = 'b'; saveState(); out.odd = [inStore(), !isNaN(Date.parse(odd.updatedAt))];   // a time that is none
    const own = syncStamp; syncStamp = () => { throw new Error('made up'); }; odd.notes = 'c'; saveState(); syncStamp = own; out.anyway = inStore(); return out; });
  expect(r).toEqual({ newer: [true, true, true, false], once: true, kept: true, ahead: '2031-01-01T00:00:00.001Z', stored: ['one', 'two', 's2'], none: [], odd: ['b', true], anyway: 'c' });
});

test('each kind of activity becomes the right exercise, and an entry you moved yourself stays', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { const title = u => u ? VAR_INDEX.get(u).variation.title : null, of = t => title((stravaSportToCardioVar(t) || {}).varUuid), out = {};
    out.types = Object.fromEntries('treadmill_running trail_running track_running rucking hiking indoor_walking casual_walking gravel_cycling road_biking indoor_cycling open_water_swimming lap_swimming kayaking_v2 stand_up_paddleboarding cross_country_skiing_ws resort_snowboarding indoor_rowing floor_climbing bouldering yoga motorcycling driving_general'.split(' ').map(t => [t, of(t)]));
    const U = t => stravaSportToCardioVar(t).varUuid; state.sessions = []; state.stravaActivities = []; const old = (id, type, u) => { const at = '2026-12-0' + id + 'T10:00:00.000Z'; state.stravaActivities.push({ id, name: 'x', sportType: type, startDate: at, elapsedSec: 1800 }); state.sessions.push({ id: 's' + id, date: at, updatedAt: '2026-12-09T00:00:00.000Z', source: 'strava-import', stravaId: id, exercises: [{ varUuid: u, subUuid: null, sets: [], cardio: { elapsedMin: 30 } }] }); };
    old('1', 'treadmill_running', 'c0ad0010-0010-4010-8010-000000000010'); old('2', 'running', U('hiking')); runsOnce(); out.moved = state.sessions.map(s => title(s.exercises[0].varUuid)); out.quiet = state.sessions.every(s => s.updatedAt === '2026-12-09T00:00:00.000Z'); return out; });
  expect(r.types).toEqual({ treadmill_running: 'Steady Treadmill Run', trail_running: 'Trail Run', track_running: 'Outdoor Run', rucking: 'Rucking (Backpack Carry)', hiking: 'Hiking', indoor_walking: 'Brisk Treadmill Walk', casual_walking: 'Outdoor Walk', gravel_cycling: 'Mountain Biking', road_biking: 'Road Cycling', indoor_cycling: 'Steady-State Bike', open_water_swimming: 'Open-Water Swim', lap_swimming: 'Pool Swim (Laps)', kayaking_v2: 'Kayaking or Canoeing', stand_up_paddleboarding: 'Stand-Up Paddleboarding',
    cross_country_skiing_ws: 'Cross-Country Skiing', resort_snowboarding: 'Downhill Skiing or Snowboarding', indoor_rowing: 'Steady-State Row', floor_climbing: 'Steady Stair Climb', bouldering: 'Bouldering (Indoor)', yoga: 'Other Cardio', motorcycling: null, driving_general: null });
  expect(r.moved, 'the first was filed wrong by the app, the second was moved by hand').toEqual(['Steady Treadmill Run', 'Hiking']); expect(r.quiet).toBe(true);
});

test.describe('west of Greenwich', () => { test.use({ timezoneId: 'America/New_York' });
  test('an activity file keeps its times and its metres, and an id that is no id is refused', async ({ page }) => {
    await ready(page); const r = await page.evaluate(() => { const head = 'Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance', js = o => { const a = parseStravaActivities(JSON.stringify([o])); return (a && a[0] && a[0].startDate) || null; };
      return { two: parseStravaActivities(head + ',Max Heart Rate,Elapsed Time,Distance\n91,"Dec 5, 2026, 5:05:00 PM",Run,Run,3000,10.02,170,3000,10020.5\n').map(a => [a.startDate, a.distance, a.elapsedSec]), one: parseStravaActivities(head + '\n92,"Dec 5, 2026, 5:05:00 PM",Run,Run,3000,10.02\n').map(a => [a.startDate, a.distance]),
        local: js({ id: 1, start_date_local: '2026-12-05T18:05:00Z' }), utc: js({ id: 1, start_date: '2026-12-05T17:05:00Z', start_date_local: '2026-12-05T18:05:00Z' }), evil: js({ id: "1');alert(1);//", start_date: '2026-12-05T17:05:00Z' }) }; });
    expect(r.two).toEqual([['2026-12-05T17:05:00.000Z', 10020.5, 3000]]); expect(r.one, 'a single Distance does not say its unit').toEqual([['2026-12-05T17:05:00.000Z', undefined]]); expect(r.local, 'five past six on the watch is five past six here').toBe('2026-12-05T23:05:00.000Z'); expect(new Date(r.utc).toISOString()).toBe('2026-12-05T17:05:00.000Z'); expect(r.evil).toBe(null);
  });
});

test('a run shows its pace, and the year shows the days you ran', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { const U = id => [...VAR_INDEX].find(([, i]) => i.variation.id === id)[0], c = (id, o) => cardioSummary({ elapsedMin: 52, distance: 10, distanceUnit: 'km', ...o }, U(id)), at = d => { const x = new Date(); x.setDate(x.getDate() - d); x.setHours(10, 0, 0, 0); return x.toISOString(); };
    const say = [c('outdoor-run', {}), c('outdoor-run', { distance: null }), c('road-cycling', {})]; state.sessions = [{ id: 'a', date: at(3), exercises: [{ varUuid: U('outdoor-run'), sets: [], cardio: { elapsedMin: 52, distance: 10 } }] }, { id: 'b', date: at(5), exercises: [{ varUuid: U('bb-flat-bench'), sets: [{ w: 60, r: 8 }] }] }];
    const h = yearHeatmapHtml(_sessionsByDay()); return { say, days: (h.match(/yh-[1-9]" data-yh-day/g) || []).length, text: /52 min/.test(h) }; });
  expect(r.say[0]).toContain('5:12 /km'); expect(r.say[1]).not.toContain('/km'); expect(r.say[2], 'a ride has a speed, not a pace').not.toContain('/km'); expect(r.days).toBe(2); expect(r.text).toBe(true);
});

test('what is stored is smaller and comes back whole, and 2,000 activities are paired at once', async ({ page }) => {
  await ready(page); const r = await page.evaluate(() => { state.plans[0].steps[0].sets = 9; const text = stateText(), was = JSON.stringify(state.plans), all = JSON.stringify(state).length; localStorage.setItem(STORAGE_KEY, text); loadState(); const same = JSON.stringify(state.plans) === was, id = state.plans[0].id, dirty = planIsDirty(state.plans.find(p => p.id === id));
    state.sessions = []; state.stravaActivities = Array.from({ length: 2000 }, (_, i) => ({ id: (i % 2 ? 'garmin:' : '') + (5e6 + i), name: 'Run', sportType: 'running', startDate: new Date(Date.now() - (40 + i) * 432e5).toISOString(), elapsedSec: 3000, distance: 9000 }));
    runsOnce(); let best = 1e9; for (let k = 0; k < 3; k++) { const t = performance.now(); runsOnce(); best = Math.min(best, performance.now() - t); } return { same, dirty, less: text.length < all * 0.7, ms: best }; });
  expect(r.same).toBe(true); expect(r.dirty, 'a draft is still a draft').toBe(true); expect(r.less).toBe(true); expect(r.ms).toBeLessThan(50);
});
