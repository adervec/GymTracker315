// sync-recipe.mjs — lets the house two-device sync test (CoworkSyncHub/sync-check.mjs, house standard 30) drive
// GymTracker's own Google Drive sync. Each device signs in through the app's own connect, then logs one FINISHED
// workout of made-up data (an unfinished one is a running workout, and a running workout holds the sync: feat 928).
export async function signIn(page) {
  await page.waitForFunction(() => typeof cloudConnect === 'function' && typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0, null, { timeout: 60000 });
  await page.evaluate(() => { if (!SYNC_CLIENTS.google) SYNC_CLIENTS.google = 'sync-check'; return cloudConnect('google'); });
}

export async function edit(page, tag) {
  await page.evaluate((t) => {
    const now = new Date().toISOString(), v = [...VAR_INDEX.values()][0].variation;
    state.sessions.push({ id: 'sc-' + t + '-' + Date.now(), date: now, updatedAt: now, endedAt: now,
      exercises: [{ varUuid: v.uuid, sets: [{ w: '20', r: '5', ts: now }] }] });
    saveState();
  }, tag);
}

export async function has(page, tag) {
  return page.evaluate((t) => state.sessions.some((s) => String(s.id).startsWith('sc-' + t + '-')), tag);
}
