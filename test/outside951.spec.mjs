// feat 951 — house standard 22. Outside data (a file, the cloud copy, a restored backup, an AI reply) never becomes markup, whatever field it hides in;
// and a save the browser refuses says so.
import { test, expect } from '@playwright/test';

const APP = '/gym-tracker.html', ready = page => page.waitForFunction(() => typeof parseOutside === 'function' && VAR_INDEX.size > 0 && typeof renderGlossary === 'function');
const open = async page => { await page.goto(APP, { waitUntil: 'load' }); await ready(page); };

// one of each kind of record, made up, with hostile text appended to every value of one class; `_paths` remembers which field each piece came from
const hostile = cls => {
  const v = [...VAR_INDEX][0][0], w = [...VAR_INDEX][5][0], now = new Date().toISOString(), day = d => new Date(Date.now() - d * 864e5).toISOString();
  const S = [40, 30, 20, 10, 3].map((d, i) => ({ id: 's' + i, date: day(d), endedAt: day(d - 0.04), updatedAt: day(d), exercises: [{ varUuid: v, subUuid: null, sets: [{ w: 100 + i, r: 8, ts: day(d), rpe: 8 }, { w: '95', r: '9' }] }, { varUuid: w, subUuid: 'x', supersetId: 'ss', sets: [{ w: '20', r: '12' }] }] }));
  Object.assign(S[4], { notes: { location: 'Home', supps: 'creatine', injuries: 'knee', general: 'good' }, hr: { avg: 120, max: 160 }, calories: 400, endReason: 'done', planId: 'mine', planRev: 1, sleep: { hours: 7, score: 80 }, coworkReview: { title: 'Good', text: 'Strong', highlights: ['a'], concerns: ['b'], nextTime: ['c'], at: now, setsHash: 'x' } });
  const st = { sessions: S, unit: 'lb', bodyCompUnit: 'lb', plans: [Object.assign(JSON.parse(JSON.stringify(state.plans[0])), { id: 'mine', name: 'Mine', desc: 'A plan', source: 'custom', minPct: 50, category: 'Mine' })], profile: { name: 'Reader', dob: '1990-01-01', heightCm: 178, gender: 'male' },
    gyms: [{ id: 'g1', name: 'Corner gym', lat: 43.6, lng: -79.4, equip: { barbell: true }, notes: 'late', address: '1 Main St', url: 'https://example.com/a', tags: ['x'] }], activeGymId: 'g1', gymMemberships: [{ id: 'm1', name: 'Card', gymId: 'g1', until: day(-30) }],
    analysisRequests: [{ id: 'a1', q: 'Why?', created: now, updatedAt: now, status: 'answered', answer: 'Because', answeredAt: now }, { id: 'a2', q: 'And?', created: now, updatedAt: now, status: 'pending', answer: '' }], planRequests: [{ id: 'p1', q: 'A plan', created: now, status: 'answered', planIds: ['mine'], note: 'done' }],
    savedSupersets: [{ id: 's1', name: 'Pair', members: [{ varUuid: v }, { varUuid: w }], updatedAt: now }], customVariations: [{ uuid: 'c-1', id: 'c1', familyId: 'flat-bench-press', title: 'My bench', cue: 'press', best: 'x', tip: 'y' }], bodyComp: [60, 30, 2].map(d => ({ date: day(d), weightKg: 82, bodyFatPct: 18, waistCm: 86 })),
    exerciseMedia: { [v]: [{ url: 'https://www.youtube.com/watch?v=abc', title: 'Clip', author: 'Someone', platform: 'youtube', key: 'k1', addedAt: now, tags: ['a'] }] }, recoveryLog: [1, 2, 3].map(d => ({ date: day(d), sleepHours: 7, hrv: 55, restingHr: 54, note: 'ok', updatedAt: now })), stravaActivities: [{ id: 'st1', name: 'Run', type: 'Run', date: day(2), distanceKm: 5, movingMin: 30 }],
    periodReviews: { 'week|2026-12-14': { title: 'Week', text: 'fine', highlights: ['a'], at: now } }, cardioGoals: [{ id: 'cg1', name: '5k', kind: 'time', target: 25, sport: 'run' }], archetypeHistory: [{ at: day(5), primary: 'powerlifter', scores: {} }], mediaSources: [{ id: 'ms1', name: 'Channel', url: 'https://www.youtube.com/@x', status: 'approved', updatedAt: now }], planQueue: [{ id: 'mine', at: now }], favoritePlans: { mine: true } };
  window._paths = []; const isDate = /^\d{4}-\d{2}-\d{2}/, isId = /(^id$|uuid|Ids?$|^key$|^kind$|^type$|^status$|^source$|^platform$|^unit$|^load$|^primary$)/i;
  const leaf = (x, path) => { if (Array.isArray(x)) return x.map(y => leaf(y, path + '[]')); if (x && typeof x === 'object') return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, leaf(y, path + '.' + (/^[0-9a-f-]{30,}$/.test(k) ? '*' : k))]));
    if (x == null || typeof x === 'boolean') return x; const key = path.split('.').pop().replace(/\[\]/g, ''), k = typeof x === 'number' ? 'num' : isDate.test(x) ? 'date' : isId.test(key) ? 'id' : /^-?\d+(\.\d+)?$/.test(x) ? 'num' : 'text'; if (k !== cls) return x;
    let n = _paths.indexOf(path); if (n < 0) n = _paths.push(path) - 1; return `${x}" data-xa="${n}"><i data-xt="${n}"></i><img src=x onerror="window.__hit=1">' data-xa='${n}'`; };
  return JSON.stringify(leaf(st, 'state')); };
const lookEverywhere = async page => page.evaluate(async () => { const bad = new Set(), look = where => document.querySelectorAll('[data-xa],[data-xt]').forEach(e => bad.add(_paths[+(e.dataset.xa || e.dataset.xt)] + ' on ' + where));
  for (const id of Object.keys(PAGES).filter(k => PAGES[k].kind !== 'menu')) { try { navTo(id); } catch (e) { bad.add(id + ' broke: ' + e.message); } await new Promise(r => setTimeout(r, 25)); look(id); }
  if (modalState.open) closeLogModal(); historyKey = { varUuid: state.sessions[0].exercises[0].varUuid, subUuid: null }; historyView = 'detail'; navTo('history'); render(); look('an exercise in History'); historyView = 'list';
  const u = [...VAR_INDEX][0][0]; pending = { varUuid: u, subUuid: null, sets: [{ w: '', r: '' }] }; openLogModal(); look('the exercise sheet'); closeLogModal(); return { bad: [...bad], ran: !!window.__hit, fields: _paths.length }; });

for (const door of ['a file', 'a restored backup']) test(`hostile text in ${door} never reaches a page as markup, whatever field it is in`, async ({ page }) => {
  test.setTimeout(180000); let fields = 0;
  for (const cls of ['text', 'id', 'num', 'date']) {
    await page.goto('about:blank'); await open(page); await page.evaluate(() => { localStorage.clear(); state.studyNudge = false; });
    const text = await page.evaluate(hostile, cls);
    if (door === 'a file') await page.evaluate(text => { applyImport(parseOutside(text), 'overwrite'); normalizeState(); }, text);
    else await page.evaluate(text => { localStorage.setItem(STORAGE_KEY, text); loadState(); }, text);
    const r = await lookEverywhere(page); expect(r.bad, cls + ' fields').toEqual([]); expect(r.ran).toBe(false); fields += r.fields;
  }
  expect(fields, 'the test tries the fields').toBeGreaterThan(100);
});

test('ordinary words are left exactly as they were written', async ({ page }) => {
  await open(page);
  const r = await page.evaluate(() => { const same = ["it's 5 < 6 today", "5'10\" tall", 'felt "heavy", but fine', '3 <3 sets', 'a -> b', 'https://example.com/a?b=1&c=2', 'Müller’s « plan »', '100 % = max']; return { same: same.map(x => [x, cleanOutsideText(x)]).filter(([a, b]) => a !== b), tag: cleanOutsideText('<b>bold</b>'), attr: cleanOutsideText('x" onclick="go()'), url: cleanOutsideText('https://example.com/"><img src=x>'), key: Object.keys(cleanOutside({ 'a"><b x=1>': 1 })), proto: Object.keys(parseOutside('{"__proto__":{"x":1},"a":1}')), own: ({}).x === undefined }; });
  expect(r.same).toEqual([]); expect(r.tag).toBe('‹b>bold‹/b>'); expect(r.attr).toBe('x” onclick=”go()'); expect(r.url).not.toMatch(/["<>]/); expect(r.key[0]).not.toMatch(/["<]/); expect(r.proto).toEqual(['a']); expect(r.own).toBe(true);
});

test('a save the browser refuses says so, and goes quiet once one works', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { window._set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === STORAGE_KEY) throw new DOMException('full', 'QuotaExceededError'); return window._set.call(this, k, v); }; saveState(); saveState(); });
  const bar = page.locator('#save-failed'); await expect(bar).toHaveCount(1); await expect(bar).toContainText('Not saved'); const box = await bar.getByRole('button').boundingBox(); expect(box.height).toBeGreaterThanOrEqual(44);
  await page.evaluate(() => { Storage.prototype.setItem = window._set; saveState(); }); await expect(bar).toHaveCount(0);
});
