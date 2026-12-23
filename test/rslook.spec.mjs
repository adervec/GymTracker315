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
    state.rsAvatar = { m: { skin: 'url(javascript:1)', hair: '<b>', style: 'combover', hat: 'sousaphone', hatColor: '#12345', beard: 'bees' }, f: 'nope' };
    out.bad = [rsLook('m'), rsLook('f')]; { const fresh = () => { const q = RS_MOTIONS.squat('none', {}); q.rig = true; rsApplyMods(q, {}); return q; }, one = lk => rsStageSvg(fresh(), 0.4, 'three', { fig: 'm', look: lk, noPath: true }).replace(/rs\d+/g, 'rsN');
      out.badDraws = one(undefined) === one({}); }   // a fresh movement each time: the same one remembers its last frame to cross-fade from
    // every look draws in every view with both figures
    out.all = RS_HAIR_STYLES.every((st, i) => ['side', 'front', 'back', 'reel'].every(v => ['m', 'f'].every(fg => rsStageSvg(s, 1, v, { fig: fg, look: { skin: 'deep', hair: 'red', style: st, hat: RS_HATS[i % RS_HATS.length], beard: RS_BEARDS[i % RS_BEARDS.length] } }).includes('<svg'))))
      && RS_HATS.every((h, i) => ['three', 'back'].every(v => rsStageSvg(s, 1, v, { fig: 'm', look: { hat: h, style: RS_HAIR_STYLES[(i * 7) % RS_HAIR_STYLES.length] } }).includes('<svg')));
    // feat 650 — the wardrobe: every hat, hair style and beard is its own drawing, has a name, and its parts are well formed
    const sig = lk => draw(lk).replace(/url\(#[^)]+\)/g, '').length + ':' + n(draw(lk));
    out.w = { hats: RS_HATS.length, hair: RS_HAIR_STYLES.length, beards: RS_BEARDS.length,
      hatSigs: new Set(RS_HATS.map(h => sig({ hat: h, style: 'bald' }))).size, hairSigs: new Set(RS_HAIR_STYLES.map(st => sig({ style: st }))).size, beardSigs: new Set(RS_BEARDS.map(b => sig({ beard: b, style: 'bald' }))).size,
      unnamed: RS_HATS.concat(RS_HAIR_STYLES, RS_BEARDS).filter(k => !RS_AV_LABEL[k]),
      badParts: Object.values(RS_HAT_X).flatMap(x => x.pieces).concat(Object.values(RS_HAIR_X).flatMap(x => (x.pieces || []).concat(x.low || [], Array.isArray(x.post) ? x.post : [])), Object.values(RS_BEARD_X).flat(), Object.values(RS_EYE_X).flat())
        .filter(q => !({ r: 8, o: 8, v: 11, a: 8, A: 8, C: 6, b: 6, q: 6, c: 10, s: 10 })[q[0]] || q.length !== ({ r: 8, o: 8, v: 11, a: 8, A: 8, C: 6, b: 6, q: 6, c: 10, s: 10 })[q[0]] || !'hamgwkrsdun'.includes(q[q.length - 1]) || q.slice(1, -1).some(v => typeof v !== 'number' || !isFinite(v))).length,
      coverHides: n(draw({ hat: 'tophat', style: 'mohawk' })) < n(draw({ hat: 'tophat', style: 'bald' })) + 12, beardAdds: n(draw({ beard: 'full' })) > n(draw({ beard: 'none' })) };
    return out; });
  expect(r.same, 'the default look is the figure as it was').toBe(true); expect(r.gold).toBe(true);
  expect(r.bronzeNoGoldSkin).toBe(true); expect(r.bronzeHasTone).toBe(true); expect(r.bronzeKeepsMane).toBe(true); expect(r.any).toBe(true); expect(r.hair).toBe(true);
  expect(r.n.bald).toBeLessThan(r.n.crop); expect(r.n.crop).toBeLessThan(r.n.mane); expect(r.n.bun).toBeGreaterThan(r.n.bald); expect(r.n.ponytail).not.toBe(r.n.mane);
  ['cap', 'beanie', 'headband', 'bandana'].forEach(h => expect(r.hat[h], h).not.toBe(r.hat.none)); expect(r.hatColour).toBe(true);
  expect(r.maleDefault).toBe('mane'); expect(r.femDefault).toBe('ponytail');
  expect(r.bad[0]).toEqual({ skin: 'gold', hair: 'gold', style: 'mane', hat: 'none', hatColor: 'red', beard: 'none', eyes: 'none', top: 'none', topColor: 'navy', shorts: 'navy', shoes: 'grey', neck: 'none', bands: 'none', eyeColor: 'dark', eyeShape: 'normal', brows: 'normal', nose: 'normal', mouth: 'neutral', faceShape: 'normal', ears: 'normal', marks: 'none' }); expect(r.bad[1].style).toBe('ponytail'); expect(r.badDraws).toBe(true);
  expect(r.all).toBe(true);
  expect(r.w.hats).toBeGreaterThanOrEqual(61); expect(r.w.hair).toBeGreaterThanOrEqual(31); expect(r.w.beards).toBeGreaterThanOrEqual(10);
  expect(r.w.hatSigs, 'no two hats draw the same').toBe(r.w.hats); expect(r.w.hairSigs).toBe(r.w.hair); expect(r.w.beardSigs).toBe(r.w.beards);
  expect(r.w.unnamed).toEqual([]); expect(r.w.badParts).toBe(0); expect(r.w.coverHides).toBe(true); expect(r.w.beardAdds).toBe(true);
});

test('feat 649 — the Look panel changes the figure on show, each figure keeps its own, and Reset brings gold back', async ({ page }) => {
  test.slow();   // 8 s alone, more than 30 s on a busy machine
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
  // feat 662 — the lists open the app's own sheet, never the phone's native dropdown
  const pick = async (k, label) => { await rs.locator(`[data-av-pick="${k}"]`).click(); await page.waitForTimeout(500);   /* the sheet ignores taps for a moment after it opens (its ghost-tap guard) */ await page.locator('.choice-list .choice-btn', { hasText: new RegExp('^' + label + '$') }).click(); await page.waitForFunction(() => !document.querySelector('.choice-backdrop')); };
  expect(await rs.locator('[data-rs-avp] select').count(), 'no native dropdown in the panel').toBe(0);
  await rs.locator('[data-av-tab="hair"]').click();   // feat 665 — hair and hats have their own page
  await pick('style', 'Bun'); await pick('hat', 'Headband');
  await rs.locator('[data-av-k="hatColor"][data-av-v="green"]').click();
  expect(await page.evaluate(() => state.rsAvatar)).toEqual({ m: expect.objectContaining({ skin: 'tan', hair: 'gold', style: 'bun', hat: 'headband', hatColor: 'green', beard: 'none' }) });
  const tan = await svg(); expect(tan).not.toBe(gold); expect(tan).toContain('#c68a5c');
  await rs.locator('[data-av-tab="face"]').click();
  expect(await rs.locator('[data-av-k="skin"][data-av-v="tan"]').getAttribute('aria-pressed')).toBe('true');
  await rs.locator('[data-av-tab="hair"]').click();
  // the other figure is still gold, with her own hair
  await rs.locator('[data-rs-fig="f"]').click();
  expect(await svg()).not.toContain('#c68a5c');
  expect((await rs.locator('[data-av-pick="style"]').textContent()).trim()).toContain('Ponytail');
  await rs.locator('[data-rs-fig="m"]').click();
  expect(await svg()).toContain('#c68a5c');
  await rs.locator('[data-av-pick="hat"]').click(); await page.waitForTimeout(500);
  expect(await page.locator('.choice-list .choice-btn').count()).toBeGreaterThanOrEqual(50); expect(await page.locator('.choice-list .choice-btn.primary').count(), 'the current one is marked').toBe(1);
  await page.evaluate(() => document.querySelector('.choice-backdrop').click()); await page.waitForFunction(() => !document.querySelector('.choice-backdrop'));   // tapping outside closes it and changes nothing
  expect(await page.evaluate(() => state.rsAvatar.m.hat)).toBe('headband');
  await pick('beard', 'Goatee');
  await rs.locator('[data-av-tab="face"]').click(); await pick('mouth', 'Grin');
  expect(await page.evaluate(() => state.rsAvatar.m.mouth)).toBe('grin');
  expect(await page.evaluate(() => state.rsAvatar.m.beard)).toBe('goatee');
  await rs.locator('[data-av-dice]').click();   // a lucky dip is always a valid look
  expect(await page.evaluate(() => JSON.stringify(rsLook('m')) === JSON.stringify(state.rsAvatar.m))).toBe(true);
  await rs.locator('[data-av-reset]').click();
  await expect.poll(() => page.evaluate(() => state.rsAvatar)).toEqual({});
  expect(await svg()).not.toContain('#c68a5c');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('feat 663 — eyewear, tops, kit and shoe colours, neckwear and sleeves: each draws, and the default figure is unchanged', async ({ page }) => {
  const r = await page.evaluate(() => {
    const mk = m => { const s = RS_MOTIONS[m]('none', {}); s.rig = true; rsApplyMods(s, {}); return s; };
    const draw = (look, fig, m) => rsStageSvg(mk(m || 'squat'), 0.4, 'three', { fig: fig || 'm', look, noPath: true }).replace(/rs\d+/g, 'rsN'), n = x => x.split('<ellipse').length + x.split('<path').length;
    const base = draw({}), out = { same: base === draw({ eyes: 'none', top: 'none', topColor: 'navy', shorts: 'navy', shoes: 'grey', neck: 'none', bands: 'none' }), sameF: draw({}, 'f') === draw({ top: 'croptop', shorts: 'navy', shoes: 'grey' }, 'f') };
    const sig = (k, v, fig) => { const x = draw({ [k]: v }, fig); return x.replace(/url\(#[^)]+\)/g, '').length + ':' + n(x); };
    out.eyes = new Set(RS_EYES.map(v => sig('eyes', v))).size; out.tops = new Set(RS_TOPS.map(v => sig('top', v))).size; out.necks = new Set(RS_NECKS.map(v => sig('neck', v))).size; out.bands = new Set(RS_BANDS.map(v => sig('bands', v))).size;
    out.shorts = draw({ shorts: 'red' }).includes(RS_CLOTH_TONES.red) && !base.includes(RS_CLOTH_TONES.red); out.shoes = draw({ shoes: 'orange' }).includes(RS_SHOE_TONES.orange);
    out.kit = draw({ top: 'tee', topColor: 'green' }).includes(RS_CLOTH_TONES.green);
    out.herTop = rsLook('f', { top: 'none' }).top; out.hisTop = rsLook('m', {}).top; const keepF = state.rsFigure; state.rsFigure = 'f'; out.herList = rsAvList('top').includes('none'); state.rsFigure = keepF;
    out.unnamed = RS_EYES.concat(RS_TOPS, RS_NECKS, RS_BANDS, Object.keys(RS_CLOTH_TONES), Object.keys(RS_SHOE_TONES)).filter(k => !RS_AV_LABEL[k]);
    out.all = ['squat', 'plank', 'row'].every(m => ['side', 'front', 'back', 'reel'].every(v => ['m', 'f'].every(fg => rsStageSvg(mk(m), 1, v, { fig: fg, look: { eyes: 'ski', top: 'tee', neck: 'medal', bands: 'wristknee', topColor: 'blue', shorts: 'white', shoes: 'red' } }).includes('<svg'))));
    return out; });
  expect(r.same, 'the default look is the figure as it was').toBe(true); expect(r.sameF).toBe(true);
  expect(r.eyes).toBe(10); expect(r.tops).toBe(4); expect(r.necks).toBe(5); expect(r.bands).toBe(5);
  expect(r.shorts).toBe(true); expect(r.shoes).toBe(true); expect(r.kit).toBe(true);
  expect(r.herTop, 'she always has a top on').toBe('croptop'); expect(r.hisTop).toBe('none'); expect(r.herList).toBe(false);
  expect(r.unnamed).toEqual([]); expect(r.all).toBe(true);
});

test('feat 665 — every face option changes the face, eye colour shows, and the default face is unchanged', async ({ page }) => {
  const r = await page.evaluate(() => {
    const mk = () => { const s = RS_MOTIONS.squat('none', {}); s.rig = true; rsApplyMods(s, {}); return s; };
    const draw = look => rsStageSvg(mk(), 0.4, 'front', { fig: 'm', look, noPath: true }).replace(/rs\d+/g, 'rsN'), n = x => x.split('<ellipse').length + x.split('<path').length;
    const out = { same: draw({}) === draw({ eyeShape: 'normal', brows: 'normal', nose: 'normal', mouth: 'neutral', faceShape: 'normal', ears: 'normal', marks: 'none', eyeColor: 'dark' }), dup: [] };
    Object.keys(RS_FACE).forEach(k => { const sigs = RS_FACE[k].map(v => { return draw({ [k]: v }); }); if (new Set(sigs).size !== sigs.length) out.dup.push(k); });
    out.blue = draw({ eyeColor: 'blue' }).includes(RS_EYE_TONES.blue); out.unnamed = Object.values(RS_FACE).flat().concat(Object.keys(RS_EYE_TONES)).filter(k => !RS_AV_LABEL[k]);
    out.inKeys = ['rsAvatar', 'rsFigure', 'rsAvatars'].every(k => SETTINGS_KEYS.includes(k));
    return out; });
  expect(r.same).toBe(true); expect(r.dup, 'options that draw the same as another').toEqual([]); expect(r.blue).toBe(true); expect(r.unnamed).toEqual([]); expect(r.inKeys, 'the looks follow the reader to other devices').toBe(true);
});

test('feat 665 — a look can be saved, worn on the other figure, renamed, updated and deleted; bad records are ignored', async ({ page }) => {
  test.setTimeout(120000);   // several dialogs and the preview cards: longer than the default 30 s
  await page.evaluate(() => { delete state.rsAvatar; state.rsAvatars = []; state.rsFigure = 'm'; const u = [...VAR_INDEX.keys()].find(k => repStudioFor(k)); openMotionCarousel(u); });
  await page.waitForFunction(() => document.querySelector('#motion-modal .rs .rs-stage svg'));
  await page.evaluate(() => document.querySelector('#motion-modal [data-rs-play]').click());
  const rs = page.locator('#motion-modal .rs').first(); await rs.locator('[data-rs-av]').click();
  const gone = () => page.waitForFunction(() => !document.querySelector('.choice-backdrop'));
  const reply = async (text) => { await page.waitForSelector('.choice-backdrop .choice-input'); await page.waitForTimeout(800); await page.locator('.choice-backdrop .choice-input').fill(text); await page.locator('.choice-backdrop [data-pd="ok"]').click(); await gone(); };
  const choose = async (label) => { await page.waitForSelector('.choice-backdrop .choice-btn'); await page.waitForTimeout(800); await page.locator('.choice-backdrop .choice-btn', { hasText: label }).first().click(); await gone(); };
  await page.evaluate(() => rsAvatarSet('skin', 'bronze'));
  await rs.locator('[data-av-tab="saved"]').click();
  expect(await rs.locator('.rs-av-card').count()).toBe(0);
  await rs.locator('[data-av-save]').click(); await reply('<b>Bronze</b> day');
  expect(await rs.locator('.rs-av-card').count()).toBe(1);
  expect(await rs.locator('.rs-av-card b').first().textContent(), 'a name is text, never markup').toBe('<b>Bronze</b> day');
  // dress the other figure differently, then wear the saved look: it goes back on the male figure
  await rs.locator('[data-rs-fig="f"]').click(); await page.evaluate(() => rsAvatarSet('skin', 'silver'));
  await rs.locator('.rs-av-card').first().click(); await choose('Wear it');
  expect(await page.evaluate(() => [state.rsFigure, state.rsAvatar.m.skin, state.rsAvatar.f.skin])).toEqual(['m', 'bronze', 'silver']);
  await page.evaluate(() => rsAvatarSet('hat', 'tophat'));
  // the rest by answering the sheets directly (the real ones are covered above)
  const answer = (choice, text) => page.evaluate(([c, x]) => { window.choiceDialog = () => Promise.resolve(c); window.promptDialog = () => Promise.resolve(x); window.confirmDialog = () => Promise.resolve(true); }, [choice, text || null]);
  await answer('update'); await rs.locator('.rs-av-card').first().click(); await page.waitForFunction(() => state.rsAvatars[0].look.hat === 'tophat');
  await answer('rename', 'Gym day'); await rs.locator('.rs-av-card').first().click(); await page.waitForFunction(() => state.rsAvatars[0].name === 'Gym day');
  expect(await rs.locator('.rs-av-card b').first().textContent()).toBe('Gym day');
  await page.evaluate(() => { state.rsAvatars = state.rsAvatars.concat([null, { id: 3 }, { id: 'x', name: 'y' }, { id: 'z', name: 'Odd', fig: 'f', look: { skin: 'url(javascript:1)', hat: 'crown' } }]); rsSavedRepaint(); });
  expect(await rs.locator('.rs-av-card').count(), 'records without a look are skipped').toBe(2);
  expect(await page.evaluate(() => rsLook('f', rsSavedList()[1].look).skin)).toBe('gold');
  await answer('delete'); await rs.locator('.rs-av-card').first().click();
  await page.waitForFunction(() => rsSavedList().length === 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
