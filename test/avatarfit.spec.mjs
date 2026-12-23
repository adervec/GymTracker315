// feat 916 — the 3D figure in the reader's own build and proportions (rsBuild, rsFitJoints), the avatar card on the
// Body page, the opt-in for exercise animations, and the muscle map on the avatar. All measurements here are made up.
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsBuild === 'function' && typeof renderBody === 'function' && VAR_INDEX.size > 0);
  await page.evaluate(() => { window.me = (h, e) => { state.profile.heightCm = h; state.bodyComp = e ? [Object.assign({ date: new Date().toISOString() }, e)] : []; _rsBuildC = null; };
    state.sessions = []; state.rsFitAnim = false; state.heatAvatar = false; me(null); });
});

test('the build comes from the measurements, and without any the figure is the standard one', async ({ page }) => {
  const r = await page.evaluate(() => { const out = { none: rsBuild('m') };
    me(180, { weightKg: 71.3 }); out.plain = rsBuild('m');            // BMI 22, nothing measured: still standard
    me(180, { weightKg: 71.3, inseamCm: 90, wingspanCm: 190, shoulderWidthCm: 45 }); out.long = rsBuild('m');
    me(170, { weightKg: 105, waistCm: 110, thighCm: 68 }); out.heavy = rsBuild('m');
    me(180, { weightKg: 71.3, inseamCm: 200 }); out.silly = rsBuild('m').kL;
    return out; });
  expect(r.none).toBeNull(); expect(r.plain).toBeNull();
  expect(r.long.kL).toBeCloseTo(90 / 180 / 0.45, 3); expect(r.long.kT, 'the trunk gives up what the legs take').toBeLessThan(1);
  expect(r.long.kS).toBeCloseTo(45 / 180 / 0.228, 3); expect(r.long.kA).toBeGreaterThan(1);
  expect(r.heavy.torso[1], 'a 110 cm waist is wider than the reference').toBeGreaterThan(1.2); expect(r.heavy.leg).toBeGreaterThan(1.1); expect(r.heavy.kL).toBe(1);
  expect(r.silly, 'a typing slip cannot stretch the figure past its limit').toBe(1.12);
});

test('fitting a frame keeps the feet planted and the height, and lengthens what was measured', async ({ page }) => {
  const r = await page.evaluate(() => { me(180, { weightKg: 71.3, inseamCm: 90, wingspanCm: 190, shoulderWidthCm: 45 });
    const B = rsBuild('m'), J = rsFrameAt(rsStandSpec(), 0), F = rsFitJoints(J, B), len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] || 0) - (b[2] || 0));
    return { B, same: rsFitJoints(J, null) === J, ankle: [J.legs[0].ankle, F.legs[0].ankle], hip: [J.hip[1], F.hip[1]], head: [J.head[1], F.head[1]],
      leg: len(F.legs[0].hip, F.legs[0].knee) / len(J.legs[0].hip, J.legs[0].knee), arm: len(F.arms[0].sh, F.arms[0].grip) / len(J.arms[0].sh, J.arms[0].grip),
      sh: len(F.arms[0].sh, F.arms[1].sh) / len(J.arms[0].sh, J.arms[1].sh), hipJoin: len(F.legs[0].hip, [F.hip[0], F.hip[1], F.legs[0].hip[2]]) - len(J.legs[0].hip, [J.hip[0], J.hip[1], J.legs[0].hip[2]]), untouched: J.legs[0].hip[1] }; });
  expect(r.same).toBe(true);
  expect(r.ankle[1].slice(0, 2), 'on the floor, where it was').toEqual(r.ankle[0].slice(0, 2)); expect(Math.abs(r.ankle[1][2] - r.ankle[0][2])).toBeLessThan(1);
  expect(r.hip[1]).toBeGreaterThan(r.hip[0] + 5); expect(Math.abs(r.head[1] - r.head[0]), 'the same height overall').toBeLessThan(1.5);
  expect(r.leg).toBeCloseTo(r.B.kL, 3); expect(r.arm).toBeCloseTo(r.B.kA, 3); expect(r.sh).toBeCloseTo(r.B.kS, 3);
  expect(Math.abs(r.hipJoin), 'the legs still meet the pelvis').toBeLessThan(0.01);
});

test('animations keep the standard build until you ask for yours', async ({ page }) => {
  const r = await page.evaluate(() => { const sp = rsRoutedSpec('bb-back-squat'), draw = () => rsStageSvg(sp, 0.5, 'side', {}).replace(/rs\d+g/g, 'g');
    const std = draw(); me(180, { weightKg: 95, inseamCm: 90, waistCm: 104, thighCm: 66 });
    const off = draw(); state.rsFitAnim = true; const on = draw();
    return { offSame: off === std, onDiff: on !== std }; });
  expect(r.offSame, 'measurements alone change no animation').toBe(true); expect(r.onDiff).toBe(true);
});

test('the Body page shows the avatar, says what is missing, and holds the switch', async ({ page }) => {
  const r = await page.evaluate(() => { me(180, { weightKg: 80, inseamCm: 84 }); navTo('body'); const c = document.getElementById('my-avatar-card'), b = document.getElementById('my-avatar-anim');
    const out = { svgs: c.querySelectorAll('svg').length, text: c.textContent, h: Math.round(b.getBoundingClientRect().height), wide: c.scrollWidth <= c.clientWidth + 1 };
    b.click(); out.on = state.rsFitAnim; out.pressed = document.getElementById('my-avatar-anim').getAttribute('aria-pressed'); return out; });
  expect(r.svgs).toBe(2); expect(r.text).toContain('Still missing: Arm span'); expect(r.text).toContain('Shoulder width'); expect(r.text).not.toContain('Inseam,');
  expect(r.h).toBeGreaterThanOrEqual(44); expect(r.wide).toBe(true); expect(r.on).toBe(true); expect(r.pressed).toBe('true');
});

test('the muscle map can be shown on the avatar, lit by the same numbers', async ({ page }) => {
  const r = await page.evaluate(() => { const vals = [{ term: 'Quads / Quadriceps', v: 12, subs: [], acc: {} }, { term: 'Pec / Pectorals', v: 6, subs: [], acc: {} }, { term: 'Jaw', v: 3, subs: [], acc: {} }, { term: 'Tongue', v: 2, subs: [], acc: {} }, { term: 'Lats', v: 0, subs: [], acc: {} }];
    const box = document.createElement('div'); document.body.appendChild(box); box.innerHTML = heatmapCardHtml(vals, 'group', 'Test');
    const atlas = !!box.querySelector('.anat-svg.atlas') && !box.querySelector('.hm-avatar');
    state.heatAvatar = true; box.innerHTML = heatmapCardHtml(vals, 'group', 'Test');
    const lit = [...new Set([...box.querySelectorAll('.hm-avatar .rs-muscle.on')].map(e => e.getAttribute('data-m')))].sort();
    const out = { atlas, figs: box.querySelectorAll('.hm-avatar > svg').length, lit, noAtlas: !box.querySelector('.anat-svg.atlas'), btn: box.querySelector('[data-hm-avatar]').getAttribute('aria-pressed') };
    box.querySelector('[data-hm-avatar]').click(); out.off = state.heatAvatar; box.remove(); return out; });
  expect(r.atlas).toBe(true); expect(r.figs).toBe(2); expect(r.noAtlas).toBe(true); expect(r.btn).toBe('true');
  expect(r.lit, 'the groups with sets, and only those the figure has').toEqual(['jaw', 'pecs', 'quads']);
  expect(r.off, 'the button switches it back').toBe(false);
});
