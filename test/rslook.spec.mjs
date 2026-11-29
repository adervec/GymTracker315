// feat 649 — the avatar: each figure has its own skin, hair colour, hair style and hat.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsLook === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
});

test('feat 649 — gold is untouched; another skin is derived from one colour; styles and hats change the head', async ({ page }) => {
  const r = await page.evaluate(() => {
    const s = RS_MOTIONS.squat('none', {}); s.rig = true; rsApplyMods(s, {});
    const draw = (look, fig) => rsStageSvg(s, 0.4, 'three', { fig: fig || 'm', look, noPath: true }).replace(/rs\d+/g, 'rsN'), n = x => x.split('<ellipse').length + x.split('<path').length;
    delete state.rsAvatar; const plain = draw();
    const out = { same: plain === draw({ skin: 'gold', hair: 'gold', style: 'mane', hat: 'none' }), gold: plain.includes('#ffe08a') };
    const bronze = draw({ skin: 'bronze' }); out.bronzeNoGoldSkin = !bronze.includes('#ffe08a') && !bronze.includes('#d9a22e'); out.bronzeHasTone = bronze.includes(RS_SKIN_TONES.bronze); out.bronzeKeepsMane = bronze.includes(RS_MAT.mane[1]);
    out.any = draw({ skin: '#3366CC' }).includes('#3366cc');
    out.hair = draw({ hair: 'black' }).includes(rsMix(RS_HAIR_TONES.black, '#ffffff', 0.08)) && !draw({ hair: 'black' }).includes(RS_MAT.mane[1]);
    out.n = Object.fromEntries(RS_HAIR_STYLES.map(st => [st, n(draw({ style: st }))]));
    out.hat = Object.fromEntries(RS_HATS.map(h => [h, n(draw({ hat: h, hatColor: 'blue' }))])); out.hatColour = draw({ hat: 'cap', hatColor: 'blue' }).includes(RS_HAT_TONES.blue) && !draw({ hat: 'none', hatColor: 'blue' }).includes(RS_HAT_TONES.blue);
    out.femDefault = rsLook('f').style; out.maleDefault = rsLook('m').style;
    // a stored look is outside data: unknown names and bad colours fall back, and nothing but a name or a hex gets through
    state.rsAvatar = { m: { skin: 'url(javascript:1)', hair: '<b>', style: 'mohawk', hat: 'crown', hatColor: '#12345' }, f: 'nope' };
    out.bad = [rsLook('m'), rsLook('f')]; { const fresh = () => { const q = RS_MOTIONS.squat('none', {}); q.rig = true; rsApplyMods(q, {}); return q; }, one = lk => rsStageSvg(fresh(), 0.4, 'three', { fig: 'm', look: lk, noPath: true }).replace(/rs\d+/g, 'rsN');
      out.badDraws = one(undefined) === one({}); }   // a fresh movement each time: the same one remembers its last frame to cross-fade from
    // every look draws in every view with both figures
    out.all = RS_HAIR_STYLES.every(st => RS_HATS.every(h => ['side', 'front', 'back', 'reel'].every(v => ['m', 'f'].every(fg => rsStageSvg(s, 1, v, { fig: fg, look: { skin: 'deep', hair: 'red', style: st, hat: h } }).includes('<svg')))));
    return out; });
  expect(r.same, 'the default look is the figure as it was').toBe(true); expect(r.gold).toBe(true);
  expect(r.bronzeNoGoldSkin).toBe(true); expect(r.bronzeHasTone).toBe(true); expect(r.bronzeKeepsMane).toBe(true); expect(r.any).toBe(true); expect(r.hair).toBe(true);
  expect(r.n.bald).toBeLessThan(r.n.crop); expect(r.n.crop).toBeLessThan(r.n.mane); expect(r.n.bun).toBeGreaterThan(r.n.bald); expect(r.n.ponytail).not.toBe(r.n.mane);
  ['cap', 'beanie', 'headband', 'bandana'].forEach(h => expect(r.hat[h], h).not.toBe(r.hat.none)); expect(r.hatColour).toBe(true);
  expect(r.maleDefault).toBe('mane'); expect(r.femDefault).toBe('ponytail');
  expect(r.bad[0]).toEqual({ skin: 'gold', hair: 'gold', style: 'mane', hat: 'none', hatColor: 'red' }); expect(r.bad[1].style).toBe('ponytail'); expect(r.badDraws).toBe(true);
  expect(r.all).toBe(true);
});

test('feat 649 — the Look panel changes the figure on show, each figure keeps its own, and Reset brings gold back', async ({ page }) => {
  await page.evaluate(() => { delete state.rsAvatar; state.rsFigure = 'm'; const u = [...VAR_INDEX.keys()].find(k => repStudioFor(k)); openMotionCarousel(u); });
  const rs = page.locator('#motion-modal .rs').first(); await rs.waitFor();
  await page.waitForFunction(() => document.querySelector('#motion-modal .rs .rs-stage svg'));
  await page.evaluate(() => document.querySelector('#motion-modal [data-rs-play]').click());   // hold still
  const svg = () => page.evaluate(() => document.querySelector('#motion-modal .rs .rs-stage').innerHTML);
  const gold = await svg();
  await rs.locator('[data-rs-av]').click();
  await expect(rs.locator('[data-rs-avp]')).toBeVisible();
  expect(await rs.locator('[data-rs-avp] .rs-sw[data-av-k="skin"]').count()).toBe(10);
  await rs.locator('[data-av-k="skin"][data-av-v="tan"]').click();
  await rs.locator('[data-av-k="style"][data-av-v="bun"]').click();
  await rs.locator('[data-av-k="hat"][data-av-v="headband"]').click();
  await rs.locator('[data-av-k="hatColor"][data-av-v="green"]').click();
  expect(await page.evaluate(() => state.rsAvatar)).toEqual({ m: { skin: 'tan', hair: 'gold', style: 'bun', hat: 'headband', hatColor: 'green' } });
  const tan = await svg(); expect(tan).not.toBe(gold); expect(tan).toContain('#c68a5c');
  expect(await rs.locator('[data-av-k="skin"][data-av-v="tan"]').getAttribute('aria-pressed')).toBe('true');
  // the other figure is still gold, with her own hair
  await rs.locator('[data-rs-fig="f"]').click();
  expect(await svg()).not.toContain('#c68a5c');
  expect(await rs.locator('[data-av-k="style"].active').getAttribute('data-av-v')).toBe('ponytail');
  await rs.locator('[data-rs-fig="m"]').click();
  expect(await svg()).toContain('#c68a5c');
  await rs.locator('[data-av-reset]').click();
  expect(await page.evaluate(() => state.rsAvatar)).toEqual({});
  expect(await svg()).not.toContain('#c68a5c');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
