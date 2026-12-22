// feat 589 — cowork through the reader's cloud (house standard 3, cowork protocol v5). Requests, instructions and
// replies are files in the reader's private cloud folder (`cowork-gymtracker--a--b.json`); the AI runner answers
// there; any device can take a reply, and `applied.json` keeps a reply taken on one device from being taken on another.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof coworkCloudName === 'function' && typeof coworkPollAll === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
  // an in-memory cloud with appFont.cloud's shape: write / read / readBytes / list / remove / signedIn / signIn / label
  await page.evaluate(() => {
    const files = new Map(); let signed = true, writes = 0;
    window._cloud = { files, grant: false, silent: 0, get writes() { return writes; }, set signed(v) { signed = v; } };
    const C = {   // a sign-in without a window (silent) only works where the reader has granted access before
      label: () => 'Google Drive', signedIn: () => signed, signIn: async (o) => { if (o && o.silent) { _cloud.silent++; if (!_cloud.grant) throw new Error('no grant'); } signed = true; },
      write: async (name, body) => { writes++; files.set(name, String(body)); },
      read: async (name) => files.has(name) ? files.get(name) : null,
      readBytes: async (e) => new TextEncoder().encode(files.get(e.name || e)).buffer,
      list: async (prefix) => [...files.keys()].filter(n => n.indexOf(prefix) === 0).map(n => ({ id: n, name: n, size: files.get(n).length })),
      remove: async (name) => files.delete(name),
    };
    coworkCloud = () => C;
    normalizeState();
    state.cowork.enabled = true; state.cowork.minExportGapSec = 0;
    state.coworkLocal.history = []; state.coworkLocal.written = {}; state.coworkLocal.processed = {};
  });
});

test('feat 589 — sending writes the manifest, every channel and the brief into the cloud, and only what changed', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const ok = await coworkExportNow(true);
    const names = [..._cloud.files.keys()].sort(), first = _cloud.writes;
    const man = JSON.parse(_cloud.files.get('cowork-gymtracker--cowork.json'));
    const again = await coworkExportNow(true), second = _cloud.writes - first;      // nothing changed: nothing rewritten
    const last = coworkRuns('push')[0].note;
    return { ok, again, second, last, man, names,
      everyRequest: man.channels.every(ch => ch.request.every(p => _cloud.files.has(coworkCloudName(p))) && _cloud.files.has(coworkCloudName(ch.instructions))) };
  });
  expect(r.ok).toBe(true);
  expect(r.names).toEqual(expect.arrayContaining(['cowork-gymtracker--cowork.json', 'cowork-gymtracker--BRIEF.md', 'cowork-gymtracker--brief.json', 'cowork-gymtracker--app-export.json',
    'cowork-gymtracker--analysis--context.json', 'cowork-gymtracker--analysis--INSTRUCTIONS.md', 'cowork-gymtracker--plan-of-the-day--options.json']));
  expect(r.names.every(n => n.indexOf('cowork-gymtracker--') === 0)).toBe(true);
  expect(r.everyRequest, 'the runner finds every file the manifest names').toBe(true);
  expect(r.man.channels.find(c => c.name === 'analysis').request).toEqual(['analysis/context.json', 'app-export.json']);   // the raw data travels with the analysis request
  expect(r.again).toBe(true);
  expect(r.second).toBe(0);
  expect(r.last).toMatch(/nothing had changed/);
});

test('feat 948 — a log line from just before a send is not taken for a time that send wrote', async ({ page }) => {
  const r = await page.evaluate(async () => {
    logInfo('Something happened');                                        // half a second before the first send, more than a second before the next
    await new Promise(r => setTimeout(r, 500)); await coworkExportNow(true); const first = _cloud.writes;
    await new Promise(r => setTimeout(r, 1200)); await coworkExportNow(true); return _cloud.writes - first;
  });
  expect(r, 'nothing changed: nothing sent again').toBe(0);
});

test('feat 589 — a reply is taken, archived to processed, recorded in applied.json, and never taken twice', async ({ page }) => {
  const r = await page.evaluate(async () => {
    state.coworkReview = { analysis: false };                                 // apply as it arrives, to see the effect
    state.analysisRequests = [{ id: 'q1', q: 'How is my bench?', created: new Date().toISOString(), status: 'pending' }];
    await coworkExportNow(true);
    const reply = JSON.stringify(buildCoworkEnvelope('analysis-output', { answers: [{ id: 'q1', answer: 'Up 5% in a month.' }] }));
    const inbox = coworkCloudName('analysis/inbox/output-2026-11-22T0700.json');
    _cloud.files.set(inbox, reply);
    await coworkPollAll(false);
    const applied = JSON.parse(_cloud.files.get(coworkCloudName('applied.json')));
    const out = { answer: state.analysisRequests[0].answer, inInbox: _cloud.files.has(inbox), processed: _cloud.files.has(coworkCloudName('analysis/processed/output-2026-11-22T0700.json')),
      applied, hash: String(coworkHashText(reply)) };
    // the same reply turning up again (another device, a re-sync) is archived, not applied a second time
    state.analysisRequests[0].answer = 'changed by hand';
    _cloud.files.set(inbox, reply);
    await coworkPollAll(false);
    out.second = state.analysisRequests[0].answer; out.gone = !_cloud.files.has(inbox);
    // a reply another device already took (only in applied.json, not in this device's ledger) is left alone too
    const other = JSON.stringify(buildCoworkEnvelope('analysis-output', { answers: [{ id: 'q1', answer: 'from the phone' }] }));
    _cloud.files.set(coworkCloudName('applied.json'), JSON.stringify({ protocol: 'cowork-applied', protocolVersion: 1, applied: [String(coworkHashText(other))] }));
    _cloud.files.set(coworkCloudName('analysis/inbox/output-2026-11-22T0800.json'), other);
    await coworkPollAll(false);
    out.third = state.analysisRequests[0].answer;
    return out;
  });
  expect(r.answer).toBe('Up 5% in a month.');
  expect(r.inInbox).toBe(false);
  expect(r.processed).toBe(true);
  expect(r.applied).toEqual({ protocol: 'cowork-applied', protocolVersion: 1, applied: [r.hash] });
  expect(r.second).toBe('changed by hand');
  expect(r.gone).toBe(true);
  expect(r.third).toBe('changed by hand');
});

test('feat 589 — an error reply shows its reason; signed out, a scheduled run waits and a tap signs in', async ({ page }) => {
  const r = await page.evaluate(async () => {
    await coworkExportNow(true);
    _cloud.files.set(coworkCloudName('log-review/inbox/error-2026-11-22T0700.json'), JSON.stringify({ reason: 'the request is too large for the runner' }));
    await coworkPollAll(false);
    const err = coworkRuns('check').find(x => /agent reported/.test(x.note || ''));
    _cloud.signed = false;
    const before = _cloud.writes;
    const auto = await coworkExportNow(true);
    const skipped = coworkRuns('push')[0].note, wroteWhileOut = _cloud.writes - before;
    const tapped = await coworkExportNow(false);                               // a tap may sign in
    return { err: err && err.note, auto, skipped, wroteWhileOut, tapped, label: coworkPanelData().folder };
  });
  expect(r.err).toBe('agent reported: the request is too large for the runner');
  expect(r.auto).toBe(false);
  expect(r.skipped).toMatch(/not signed in to your cloud/);
  expect(r.wroteWhileOut).toBe(0);
  expect(r.tapped).toBe(true);
  expect(r.label).toBe('Google Drive');
});

test('feat 589 — cowork settings appear on any device, with no folder to choose', async ({ page }) => {
  await page.evaluate(() => { state.aiExport = { ...(state.aiExport || {}), enabled: false }; navTo('set-cowork'); });
  await page.waitForSelector('#trk-main .drawer-section[data-sec="ai-cowork"]', { state: 'attached' });
  const r = await page.evaluate(() => {
    const txt = document.querySelector('#trk-main .drawer-section[data-sec="ai-cowork"]').textContent;
    const out = { runner: /AI runner/.test(txt), folder: /folder above|AI export folder|Chrome\/Edge/i.test(txt), send: !!document.querySelector('#cowork-write-now'), toggle: !!document.querySelector('[data-cowork="on"]') };
    return out;
  });
  expect(r).toEqual({ runner: true, folder: false, send: true, toggle: true });
});

test('feat 638 — an automatic run reconnects to the cloud by itself, without a window, and says where things stand', async ({ page }) => {
  const r = await page.evaluate(async () => {
    const acct = appFont.getAccount; let known = false; appFont.getAccount = () => known ? { name: 'Sam' } : null;
    _cloud.signed = false;
    const out = {};
    out.stranger = await coworkCloudReady(false); out.strangerTries = _cloud.silent;        // never signed in here: nothing is tried
    known = true;
    out.refused = await coworkCloudReady(false); out.refusedTries = _cloud.silent;          // signed in before, but no grant: one quiet try
    out.again = await coworkCloudReady(false); out.againTries = _cloud.silent;              // and not again for five minutes
    out.lineOut = coworkCloudLine();
    _coworkSilentAt = 0; _cloud.grant = true;
    _cloud.files.set('shared-activities.json', JSON.stringify({ schema: 1, updated: '2026-11-28T13:29:15-05:00', sources: { Garmin: { ok: true }, Strava: { ok: false }, '<b>x</b>': { ok: true } }, activities: [] }));
    await coworkPollAll(false);                                                             // a scheduled check: signs in quietly, reads the feed
    out.signed = coworkCloud().signedIn(); out.feed = state.coworkLocal.feed; out.lineIn = coworkCloudLine();
    appFont.getAccount = acct;
    return out;
  });
  expect(r.stranger).toBe(false); expect(r.strangerTries).toBe(0);
  expect(r.refused).toBe(false); expect(r.refusedTries).toBe(1);
  expect(r.again).toBe(false); expect(r.againTries).toBe(1);
  expect(r.lineOut).toMatch(/Not connected to your cloud/);
  expect(r.signed).toBe(true);
  expect(r.feed.src).toMatchObject({ Garmin: true, Strava: false });
  expect(r.lineIn).toMatch(/Connected to Google Drive/);
  expect(r.lineIn).toMatch(/Garmin ✓ · Strava ✗/);
  expect(r.lineIn).not.toContain('<b>x</b>');                                              // a source's name is outside text
});

test('feat 638 — the cowork settings no longer speak of folders', async ({ page }) => {
  const html = await page.evaluate(() => renderCoworkStatusBlock());
  expect(html).not.toMatch(/folder/i);
  expect(html).not.toContain('cowork-dir-label');
  expect(html).toContain('cowork-cloud-line');
});

test('feat 641 — on a desktop the cowork settings read as a column: schedule names on one line, nothing edge to edge', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  const r = await page.evaluate(() => {
    openSettingsDrawer();
    const body = document.getElementById('settings-drawer-body'), row = document.querySelector('.cowork-sched-row'), name = row.querySelector('.drawer-setting-label'), sel = row.querySelector('select'), cal = document.querySelector('.cowork-cal');
    const b = e => e.getBoundingClientRect();
    return { body: b(body).width, nameH: b(name).height, lineH: parseFloat(getComputedStyle(name).lineHeight) || 20, sel: b(sel).width, row: b(row).width, cal: b(cal).width, over: document.documentElement.scrollWidth > innerWidth };
  });
  expect(r.body).toBeLessThanOrEqual(760);
  expect(r.nameH).toBeLessThan(r.lineH * 1.6);        // it used to wrap to one word a line under a full-width dropdown
  expect(r.sel).toBeLessThan(r.row * 0.56);
  expect(r.cal).toBeLessThanOrEqual(340);
  expect(r.over).toBe(false);
});
