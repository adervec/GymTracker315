/* figure.js — the GymTracker posing rig: a gold figure that performs every GymTracker movement, drawn as SVG.
   GENERATED from gym-tracker.html by tools/build-figure.mjs. Do not edit; MIT.
   No app state, no storage, no network.
     figure.motions                              -> ['squat', 'row', …]
     figure.spec(motion, equip?, opts?)          -> a movement (equip: 'none' | 'barbell' | 'dumbbell' | …)
     figure.svg(spec, t, view, { figure, look }) -> '<svg…>'   view: side | three | front | back | reel; figure: 'm' | 'f'
     look (optional): { skin, hair, style, beard, hat, hatColor, eyes, top, topColor, shorts, shoes, neck, bands,
       eyeShape, eyeColor, brows, nose, mouth, faceShape, ears, marks }; figure.looks lists the names, and a colour may be '#rrggbb'
     figure.total(spec)                          -> seconds in one rep
     figure.mount(el, { motion, equip, opts, view, figure, look, speed, loop, onPhase }) -> { play, pause, setView, destroy }
     figure.gif({ motion, equip, opts, views, figure, look }, { size, fps, speed, path, onProgress }) -> Promise<Blob>
   The movement format itself is not stable yet: build movements with figure.spec, not by hand. */
(function () {
'use strict';
const t = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? v[k] : m));
const escapeAttr = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let state = { rsFigure: 'm' };
const RS = { shank: 44.3, thigh: 44.1, trunk: 51.8, arm: 67.8, upArm: 34, neck: 8.5, headR: 10.8, shHalf: 19.5, hipHalf: 9,
  ankleY: 7, heel: -6.5, toe: 20.5, plateR: 22.5, barR: 1.4, barHalf: 108,
  shinFront: 3.2, kneeFront: 5.2, thighFront: 7 };   // cm, for a 180 cm man (Winter / Drillis-Contini proportions)
const _rsLerp = (a, b, t) => a + (b - a) * t;
const _rsClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const _rsEase = t => t * t * (3 - 2 * t);
// piecewise-linear schedule: pts [[s, v], …]
function rsSch(pts, s) {
  if (typeof pts === 'number') return pts;
  if (s <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (s <= pts[i][0]) { const [s0, v0] = pts[i - 1], [s1, v1] = pts[i]; return v0 + (v1 - v0) * ((s - s0) / ((s1 - s0) || 1)); }
  return pts[pts.length - 1][1];
}
// two-circle intersection in the sagittal plane
function rsIk(a, b, ra, rb, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-6;
  const dd = _rsClamp(d, Math.abs(ra - rb) + 1e-4, ra + rb - 1e-4);
  const k = (dd * dd + ra * ra - rb * rb) / (2 * dd), h = Math.sqrt(Math.max(0, ra * ra - k * k));
  const ux = dx / d, uy = dy / d;
  return { p: [a[0] + ux * k + side * -uy * h, a[1] + uy * k + side * ux * h], reach: d <= ra + rb + 0.05 && d >= Math.abs(ra - rb) - 0.05 };   // side +1 = left of a→b
}
/* One frame of a lift. spec: xb (bar x), y0 (bar height at the bottom), zs (half stance), zg (half grip), plat (cm the
   feet are raised), alpha | flex (shin-angle or knee-flexion schedule, degrees), sx (shoulders ahead of the bar, cm),
   plus the special modes below. s: 0 = bottom, 1 = lockout. Returns 3D joints (x forward, y up, z to the right). */
function rsLockout(spec) {
  const plat = spec.plat || 0, zs = spec.zs || 12, zg = spec.zg != null ? spec.zg : 21;
  const legLat = (zs - RS.hipHalf) / 2, sh = Math.sqrt(RS.shank ** 2 - legLat ** 2), th = Math.sqrt(RS.thigh ** 2 - legLat ** 2);
  const a = 0.5 * Math.PI / 180, knee = [sh * Math.sin(a), RS.ankleY + plat + sh * Math.cos(a)], hip = [knee[0] - 0.3, knee[1] + th];
  const lean = (spec.topLean != null ? spec.topLean : 2) * Math.PI / 180, shd = [hip[0] - RS.trunk * Math.sin(lean), hip[1] + RS.trunk * Math.cos(lean)];
  const armEff = Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2), sx = shd[0] - spec.xb;
  return { yTop: shd[1] - Math.sqrt(Math.max(0, armEff ** 2 - sx ** 2)), sxTop: sx };
}
function rsPose(spec, s, raw) {
  s = _rsClamp(s, 0, 1);
  const plat = spec.plat || 0, zs = spec.zs || 12, zg = spec.zg != null ? spec.zg : 21, L = rsLockout(spec);
  const yb = spec.barY ? spec.barY(s, L) : _rsLerp(spec.y0, L.yTop, s), xb = spec.xb;
  const armEff = Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2);
  const ankle = [0, RS.ankleY + plat];
  const sxPts = (spec.sx || [[0, 5]]).concat([[1, L.sxTop]]), sx = rsSch(sxPts, s);
  let shd = [xb + sx, yb + Math.sqrt(Math.max(0, armEff ** 2 - sx ** 2))];
  // legs: the knee tracks out over the foot as it bends (sumo), so the sagittal lengths shorten with the stance
  const solveLeg = (alphaDeg, bend) => {
    const kz = _rsLerp((RS.hipHalf + zs) / 2, Math.max((RS.hipHalf + zs) / 2, zs * 0.92), _rsClamp(bend, 0, 1));
    const sh = Math.sqrt(RS.shank ** 2 - (zs - kz) ** 2), th = Math.sqrt(RS.thigh ** 2 - (kz - RS.hipHalf) ** 2), a = alphaDeg * Math.PI / 180;
    const knee = [sh * Math.sin(a), ankle[1] + sh * Math.cos(a)];
    const ik = rsIk(knee, shd, th, RS.trunk, 1), hip = ik.p;
    const tilt = Math.atan2(knee[0] - hip[0], hip[1] - knee[1]) * 180 / Math.PI;      // thigh's lean back from vertical
    return { knee, hip, kz, flex: tilt + alphaDeg, reach: ik.reach };
  };
  let leg;
  if (spec.flex) {                                   // hinge lifts name the knee bend; find the shin angle that gives it
    const want = rsSch(spec.flex, s); let lo = -22, hi = 30;
    for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2, f = solveLeg(mid, want / 70).flex; if (f > want) hi = mid; else lo = mid; }
    leg = solveLeg((lo + hi) / 2, want / 70);
  } else {
    const a = rsSch(spec.alpha, s); leg = solveLeg(a, 0.5); leg = solveLeg(a, leg.flex / 70);
  }
  let hip = leg.hip; const knee = leg.knee;
  /* feat 626 — the hip sits where the thigh and trunk circles cross, so as the body straightens it closes the last
     centimetres like a square root and stops dead: a visible snap at lockout. Near the top the hip is the mean of
     itself over a short stretch of the lift, which arrives at the same place without the snap. */
  if (!raw && s > 0.88) { let hx = hip[0], hy = hip[1]; [-0.012, -0.006, 0.006, 0.012].forEach(d => { const q = rsPose(spec, s + d, true).hip; hx += q[0]; hy += q[1]; });
    const w = Math.min(1, (s - 0.88) / 0.03); hip = [_rsLerp(hip[0], hx / 5, w), _rsLerp(hip[1], hy / 5, w)]; }
  const J = { s, bar: [xb, yb], hip, shd, flex: leg.flex, reach: leg.reach,
    legs: [1, -1].map(sd => ({ hip: [hip[0], hip[1], sd * RS.hipHalf], knee: [knee[0], knee[1], sd * leg.kz], ankle: [0, ankle[1], sd * zs], toeOut: spec.toeOut || (zs > 25 ? 38 : 12) })),
    arms: [1, -1].map(sd => ({ sh: [shd[0], shd[1], sd * RS.shHalf], grip: [xb, yb, sd * zg] })) };
  J.torso = Math.atan2(shd[1] - hip[1], shd[0] - hip[0]) * 180 / Math.PI;               // 90 = upright, 0 = flat
  // the head: the neck follows the trunk but the eyes stay ahead of the feet
  const tu = [(shd[0] - hip[0]) / RS.trunk, (shd[1] - hip[1]) / RS.trunk], hd = [tu[0] * 0.5 + 0.12, tu[1] * 0.5 + 0.5], hl = Math.hypot(hd[0], hd[1]);
  J.neck = [shd[0] + tu[0] * 2, shd[1] + tu[1] * 2, 0];
  J.head = [J.neck[0] + hd[0] / hl * (RS.neck + RS.headR * 0.8), J.neck[1] + hd[1] / hl * (RS.neck + RS.headR * 0.8), 0];
  if (spec.post) spec.post(J, s, spec, L);
  return J;
}
// body + bar centre of mass along x (cm), to check the lifter could really stand there. Segment masses: Winter.
function rsBalance(J, loadKg) {
  const M = 82, parts = [];
  const mid = (a, b, t) => a[0] + (b[0] - a[0]) * t;
  J.legs.forEach(l => { parts.push([mid(l.hip, l.knee, 0.433), 0.1 * M], [mid(l.knee, l.ankle, 0.433), 0.0465 * M], [l.ankle[0] + 6, 0.0145 * M]); });
  parts.push([mid(J.hip, J.shd, 0.5), 0.497 * M], [J.head[0], 0.081 * M]);
  J.arms.forEach(a => parts.push([mid(a.sh, a.grip, 0.5), 0.05 * M]));
  parts.push([J.bar[0], loadKg || 0]);
  const m = parts.reduce((x, p) => x + p[1], 0);
  return parts.reduce((x, p) => x + p[0] * p[1], 0) / m;
}

/* ---------------- the lifts ---------------- */
// muscle levels per phase (0–1): what is working, and how hard
const _RSM = {
  brace: { erectors: 0.5, lats: 0.6, abs: 0.6, forearms: 0.5, hams: 0.3 },
  floor: { quads: 0.95, glutes: 0.65, hams: 0.7, erectors: 0.9, lats: 0.75, forearms: 0.85, traps: 0.55, abs: 0.6 },
  hips:  { glutes: 1, hams: 0.9, erectors: 0.9, lats: 0.6, forearms: 0.9, traps: 0.75, quads: 0.4, abs: 0.5 },
  lock:  { glutes: 0.85, traps: 0.7, forearms: 0.85, erectors: 0.5, abs: 0.5 },
  lower: { hams: 0.75, glutes: 0.6, erectors: 0.75, lats: 0.55, forearms: 0.75, quads: 0.35 },
  stretch: { hams: 1, glutes: 0.7, erectors: 0.8, lats: 0.6, forearms: 0.7 },
  hinge: { hams: 0.95, glutes: 0.95, erectors: 0.8, lats: 0.55, forearms: 0.75 },
};
const _rsConvPhases = (t) => [
  { id: 'brace', label: 'Brace', sec: t[0], from: 0, to: 0, m: _RSM.brace, cue: 'Big breath into the belly. Pull the slack out of the bar: lats tight, armpits over the bar.' },
  { id: 'floor', label: 'Break the floor', sec: t[1], from: 0, to: 0.46, m: _RSM.floor, cue: 'Push the floor away. Chest and hips rise together; the bar slides up the shins.' },
  { id: 'hips', label: 'Hips through', sec: t[2], from: 0.46, to: 1, m: _RSM.hips, cue: 'Bar past the knees: drive the hips to the bar and squeeze the glutes.' },
  { id: 'lock', label: 'Lockout', sec: t[3], from: 1, to: 1, m: _RSM.lock, cue: 'Stand tall. Glutes tight, ribs down: no leaning back.' },
  { id: 'lower', label: 'Lower', sec: t[4], from: 1, to: 0, m: _RSM.lower, cue: 'Hips back first, bar down the thighs; bend the knees once it passes them.' },
];
const _rsRdlPhases = (t, c) => [
  { id: 'lower', label: 'Hinge down', sec: t[0], from: 1, to: 0, m: _RSM.lower, cue: (c && c[0]) || 'Push the hips straight back. Soft knees, bar brushing the thighs, lats pinning it close.' },
  { id: 'stretch', label: 'Stretch', sec: t[1], from: 0, to: 0, m: _RSM.stretch, cue: (c && c[1]) || 'Stop when the hamstrings stop you, back still flat. Feel them loaded.' },
  { id: 'hinge', label: 'Drive up', sec: t[2], from: 0, to: 1, m: _RSM.hinge, cue: (c && c[2]) || 'Hips forward to stand: pull with the hamstrings and finish with the glutes.' },
  { id: 'lock', label: 'Top', sec: t[3], from: 1, to: 1, m: _RSM.lock, cue: (c && c[3]) || 'Tall and tight. Reset the breath.' },
];
const _RS_CONV = { xb: 7.5, y0: 22.5, zs: 12, zg: 21, alpha: [[0, 9.5], [0.46, 1.2], [1, 0.5]], sx: [[0, 6], [0.46, 6.5], [0.8, -2]], load: [25, 25, 10], equip: 'barbell' };
const _RS_RDL = { xb: 7.5, y0: 40, zs: 11, zg: 21, flex: [[0, 22], [1, 3]], sx: [[0, 5], [0.7, 2]], load: [25, 20], equip: 'barbell', start: 'top' };
const REP_STUDIO = {
  'conventional-dl': { ..._RS_CONV, phases: _rsConvPhases([1.0, 1.2, 0.9, 0.6, 1.8]), main: [1, 2] },
  'sumo-dl': { ..._RS_CONV, xb: 6.5, zs: 34, zg: 13, toeOut: 40, alpha: [[0, 6], [0.5, 1], [1, 0.5]], sx: [[0, 2.5], [0.5, 3], [0.8, -2]],
    phases: (() => { const p = _rsConvPhases([1.0, 1.3, 0.8, 0.6, 1.7]); p[1].cue = 'Spread the floor: knees out over the toes, chest up, and push the feet apart as the bar leaves the floor.'; p[1].m = { ..._RSM.floor, adductors: 0.9, quads: 1 }; p[2].m = { ..._RSM.hips, adductors: 0.7 }; return p; })(), main: [1, 2] },
  'trap-bar-dl': { xb: 2, y0: 30, zs: 13, zg: 30, alpha: [[0, 19], [0.6, 6], [1, 0.5]], sx: [[0, 3], [0.6, 1]], load: [25, 25, 10], equip: 'trapbar',
    phases: (() => { const p = _rsConvPhases([0.9, 1.1, 0.8, 0.6, 1.6]); p[0].cue = 'Stand in the middle, grip the handles, chest up. Big breath, squeeze the handles.'; p[1].cue = 'Stand UP with it: push the floor away, knees and hips opening together.'; p[1].label = 'Stand up'; p[1].m = { ..._RSM.floor, quads: 1, erectors: 0.7 }; p[2].cue = 'Finish tall: hips under you, shoulders back.'; p[4].cue = 'Sit back and down between the handles, back flat.'; return p; })(), main: [1, 2] },
  'romanian-dl': { ..._RS_RDL, phases: _rsRdlPhases([3.0, 0.5, 1.5, 0.5]), main: [0, 0] },
  'stiff-leg-dl': { ..._RS_RDL, y0: 22.5, flex: [[0, 13], [1, 3]], sx: [[0, 7], [0.7, 2]], load: [25, 10], start: 'bottom',
    phases: [{ id: 'brace', label: 'Brace', sec: 1.0, from: 0, to: 0, m: _RSM.brace, cue: 'Hips high, knees barely bent, back flat. Take the slack out.' },
      { id: 'hinge', label: 'Pull', sec: 1.6, from: 0, to: 1, m: _RSM.hinge, cue: 'Legs stay long: pull with the hamstrings and swing the hips through.' },
      { id: 'lock', label: 'Top', sec: 0.5, from: 1, to: 1, m: _RSM.lock, cue: 'Stand tall, glutes tight.' },
      { id: 'lower', label: 'Lower', sec: 2.5, from: 1, to: 0, m: _RSM.stretch, cue: 'Hips back, knees stay almost straight; lower to the floor under control.' }], main: [1, 1] },
  'deficit-dl': { ..._RS_CONV, plat: 6, alpha: [[0, 10], [0.5, 1.5], [1, 0.5]], load: [25, 20],
    phases: (() => { const p = _rsConvPhases([1.0, 1.4, 0.9, 0.6, 1.9]); p[0].cue = 'On the platform the bar is lower: sit a little deeper, chest up, lats tight.'; p[1].cue = 'Patient off the floor: leg drive first, hips and chest rising together.'; return p; })(), main: [1, 2] },
  'block-pull': { ..._RS_CONV, y0: 43, alpha: [[0, 3], [0.3, 1], [1, 0.5]], sx: [[0, 7], [0.5, 2]], load: [25, 25, 20], blocks: 1,
    phases: [{ id: 'brace', label: 'Brace', sec: 1.0, from: 0, to: 0, m: _RSM.brace, cue: 'Bar at the knees: wedge in, lats tight, shoulders over the bar.' },
      { id: 'hips', label: 'Hips through', sec: 1.1, from: 0, to: 1, m: _RSM.hips, cue: 'Drive the hips into the bar. Shoulders back as you stand.' },
      { id: 'lock', label: 'Lockout', sec: 0.7, from: 1, to: 1, m: _RSM.lock, cue: 'Tall and tight, glutes locked.' },
      { id: 'lower', label: 'Lower', sec: 1.5, from: 1, to: 0, m: _RSM.lower, cue: 'Hips back; set it down on the blocks under control.' }], main: [1, 1] },
  'snatch-grip-dl': { ..._RS_CONV, zg: 48, alpha: [[0, 10], [0.5, 1.2], [1, 0.5]], sx: [[0, 6], [0.5, 6], [0.8, -2]], load: [25, 15],
    phases: (() => { const p = _rsConvPhases([1.0, 1.4, 1.0, 0.6, 1.9]); p[0].cue = 'Hands wide, hips lower than usual. Spread the bar apart and lock the upper back.'; p[2].m = { ..._RSM.hips, traps: 1, lats: 0.8 }; return p; })(), main: [1, 2] },
  'paused-dl': { ..._RS_CONV, load: [25, 20],
    phases: (() => { const p = _rsConvPhases([1.0, 0.5, 0.9, 0.6, 1.8]); p[1] = { ...p[1], to: 0.1, label: 'Off the floor', sec: 0.5, cue: 'Break the floor and stop an inch or two up.' };
      p.splice(2, 0, { id: 'pause', label: 'Pause', sec: 2.0, from: 0.1, to: 0.1, m: _RSM.floor, cue: 'Hold it there. Same back angle, lats on, weight mid-foot.' },
        { id: 'floor2', label: 'Finish the leg drive', sec: 1.0, from: 0.1, to: 0.46, m: _RSM.floor, cue: 'From the pause, keep pushing the floor away: no jerk.' }); return p; })(), main: [1, 4] },
  'speed-deadlift': { ..._RS_CONV, load: [20, 10],
    phases: (() => { const p = _rsConvPhases([0.8, 0.45, 0.35, 0.4, 1.2]); p[1].cue = 'Explode. Push the floor as hard and as fast as you can.'; p[2].cue = 'Snap the hips through: finish fast and tall.'; return p; })(), main: [1, 2] },
  'hook-assisted-dl': { ..._RS_CONV, hooks: 1, load: [25, 25, 15],
    phases: (() => { const p = _rsConvPhases([1.0, 1.2, 0.9, 0.6, 1.8]); p[0].cue = 'Hooks under the bar, cuffs snug. Now forget the hands: brace and wedge.'; return p; })(), main: [1, 2] },
  'hook-rack-pull': { ..._RS_CONV, y0: 56, alpha: [[0, 1.5], [1, 0.5]], sx: [[0, 4], [0.6, -2]], hooks: 1, rack: 1, load: [25, 25, 25],
    phases: [{ id: 'brace', label: 'Brace', sec: 1.0, from: 0, to: 0, m: _RSM.brace, cue: 'Bar above the knees, hooks set. Lats down, chest proud.' },
      { id: 'hips', label: 'Hips through', sec: 1.0, from: 0, to: 1, m: { ..._RSM.hips, traps: 1 }, cue: 'Short and heavy: hips to the bar, shoulders back.' },
      { id: 'lock', label: 'Lockout', sec: 1.0, from: 1, to: 1, m: { ..._RSM.lock, traps: 1 }, cue: 'Hold the top: upper back and glutes locked.' },
      { id: 'lower', label: 'Lower', sec: 1.4, from: 1, to: 0, m: _RSM.lower, cue: 'Back to the pins under control.' }], main: [1, 1] },
  'hook-high-rep-rdl': { ..._RS_RDL, hooks: 1, load: [20, 10], phases: _rsRdlPhases([2.0, 0.3, 1.0, 0.3, ], ['Hips back, same groove every rep: let the hamstrings do the counting.']), main: [0, 0] },
  'american-deadlift': { ..._RS_RDL, topLean: 0, tuck: 1, phases: _rsRdlPhases([2.5, 0.4, 1.4, 0.8], [null, null, 'Hips forward and UNDER: tuck the pelvis as you stand.', 'Squeeze the glutes hard, ribs down, pelvis tucked.']), main: [0, 0] },
  'db-rdl': { ..._RS_RDL, zg: 14, y0: 36, equip: 'dumbbell', load: 30, phases: _rsRdlPhases([3.0, 0.5, 1.5, 0.5], ['Hips back; let the dumbbells slide down the front of the thighs.']), main: [0, 0] },
  'db-deadlift': { xb: 3, y0: 26, zs: 13, zg: 27, alpha: [[0, 16], [0.6, 5], [1, 0.5]], sx: [[0, 5], [0.6, 1]], equip: 'dumbbell', load: 35,
    phases: (() => { const p = _rsConvPhases([0.8, 1.1, 0.8, 0.5, 1.6]); p[0].cue = 'Dumbbells beside the feet. Sit down to them with a flat back and squeeze the handles.'; p[1].cue = 'Push the floor away; the dumbbells travel straight up beside the legs.'; return p; })(), main: [1, 2] },
  'single-arm-dl': { xb: 2, y0: 20, zs: 13, zg: 27, alpha: [[0, 20], [0.6, 6], [1, 0.5]], sx: [[0, 4], [0.6, 1]], equip: 'kettlebell', load: 32, oneArm: 1,
    phases: (() => { const p = _rsConvPhases([0.8, 1.1, 0.8, 0.6, 1.6]); p[0].cue = 'One bell, one hand. Square the shoulders and hips before you move.'; p[1].cue = 'Stand straight up: do not let the loaded side pull you over.'; p[1].m = { ..._RSM.floor, obliques: 1 }; p[2].m = { ..._RSM.hips, obliques: 1 }; p[3].cue = 'Level shoulders, level hips. Ribs stacked over the pelvis.'; p[3].m = { ..._RSM.lock, obliques: 0.9 }; return p; })(), main: [1, 2] },
  'kickstand-rdl': { ..._RS_RDL, y0: 38, kick: 1, load: [20, 10], phases: _rsRdlPhases([3.0, 0.5, 1.5, 0.5], ['Nearly all the weight on the front leg; the back toes only steady you. Hips back.', null, 'Drive through the front heel to stand.']), main: [0, 0] },
  'single-leg-rdl': { ..._RS_RDL, xb: 13, y0: 34, flex: [[0, 20], [1, 4]], sx: [[0, 2], [0.7, 0]], oneLeg: 1, load: [10], phases: _rsRdlPhases([3.0, 0.5, 1.6, 0.6], ['Hinge on one leg: the free leg and the trunk move as one long line. Hips square to the floor.', 'Hamstring loaded, hips level, back flat.', 'Drive the standing heel down and bring the hips through.', 'Stand tall, find your balance.']), main: [0, 0] },
  'band-rdl': { ..._RS_RDL, xb: 11, zg: 14, y0: 42, flex: [[0, 26], [1, 3]], sx: [[0, 3], [0.7, 0]], equip: 'band', load: 0, phases: _rsRdlPhases([2.5, 0.4, 1.3, 0.8], ['Hips back; the band slackens as you go down.', null, 'Drive the hips through: the band is heaviest at the top.', 'Squeeze the glutes against the band.']), main: [0, 0] },
  'cable-rdl': { ..._RS_RDL, xb: 9, zg: 16, y0: 40, equip: 'cable', load: 0, phases: _rsRdlPhases([3.0, 0.5, 1.5, 0.5], ['Sit the hips back against the cable\'s forward pull; lats keep the bar close.']), main: [0, 0] },
  'plate-rdl': { ..._RS_RDL, xb: 8.5, zg: 20, y0: 44, equip: 'plate', load: 20, phases: _rsRdlPhases([3.0, 0.5, 1.5, 0.5], ['Keep the plate touching the thighs all the way down: that is your bar path.']), main: [0, 0] },
  'plate-deadlift': { xb: 10, y0: 5, zs: 15, zg: 22, alpha: [[0, 13], [0.6, 4], [1, 0.5]], sx: [[0, 11], [0.6, 3]], equip: 'plateflat', load: 20,
    phases: (() => { const p = _rsConvPhases([1.0, 1.3, 0.8, 0.5, 1.8]); p[0].cue = 'Fingers under the rim, thumbs on top. Crush it before it moves.'; p[1].cue = 'Deep start: push the floor away, back flat, grip hard.'; return p; })(), main: [1, 2] },
  'rack-pull-isometric': { ..._RS_CONV, y0: 50, alpha: [[0, 1.5], [1, 1.5]], sx: [[0, 7], [1, 7]], rack: 1, pinned: 1, load: [25, 25], fixedS: 0,
    phases: [{ id: 'brace', label: 'Set', sec: 1.0, from: 0, to: 0, m: _RSM.brace, cue: 'Bar at the knees, pinned under the safeties. Wedge in.' },
      { id: 'ramp', label: 'Ramp up', sec: 1.5, from: 0, to: 0, m: _RSM.floor, cue: 'Build the pull over a second or two: do not jerk into the pins.' },
      { id: 'hold', label: 'Max pull', sec: 5.0, from: 0, to: 0, m: { ..._RSM.hips, quads: 0.9 }, cue: 'Everything you have, straight up into the pins. Keep breathing behind the brace.' },
      { id: 'off', label: 'Release', sec: 1.0, from: 0, to: 0, m: _RSM.brace, cue: 'Ease off slowly.' }], main: [1, 2] },
  'kb-swing': { ..._RS_RDL, y0: 52, flex: [[0, 28], [1, 2]], sx: [[0, 6], [0.6, 2]], equip: 'kettlebell', load: 24, swing: 1,
    phases: [{ id: 'hike', label: 'Hike back', sec: 0.45, from: 1, to: 0, m: _RSM.lower, cue: 'Hike the bell high between the legs: forearms on the inner thighs.' },
      { id: 'snap', label: 'Hip snap', sec: 0.3, from: 0, to: 1, m: { ..._RSM.hips, glutes: 1 }, cue: 'Snap the hips. The arms are ropes: the bell floats, you do not lift it.' },
      { id: 'float', label: 'Float', sec: 0.3, from: 1, to: 1, m: { glutes: 0.8, abs: 0.9, quads: 0.5 }, cue: 'Standing plank: glutes and abs tight, bell weightless at chest height.' },
      { id: 'fall', label: 'Fall', sec: 0.35, from: 1, to: 1, m: { abs: 0.6, lats: 0.7 }, cue: 'Wait for it. Let the bell fall, then get out of its way at the last moment.' }], main: [0, 1] },
  'plate-good-morning': { xb: 0, y0: 0, zs: 12, zg: 14, equip: 'plateback', load: 20, back: [[0, 22], [1, 86]], flex: [[0, 18], [1, 3]], shin: [[0, -7], [1, 0.5]], start: 'top',
    phases: _rsRdlPhases([3.0, 0.5, 1.6, 0.5], ['Plate across the upper back. Hips straight back, chest proud, until the trunk is near parallel.', 'Hamstrings loaded, back flat: not rounded.', 'Hips forward to stand; the back angle changes only because the hips move.', 'Tall, ribs down.']), main: [0, 0] },
  'plate-jefferson-curl': { xb: 12, y0: 0, zs: 9, zg: 10, plat: 25, equip: 'plate', load: 10, curl: 1, start: 'top',
    phases: [{ id: 'lower', label: 'Roll down', sec: 5.0, from: 1, to: 0, m: { erectors: 0.7, hams: 0.8, abs: 0.4 }, cue: 'Chin to chest, then roll down one vertebra at a time. Legs straight, plate hanging.' },
      { id: 'stretch', label: 'Hang', sec: 1.5, from: 0, to: 0, m: { hams: 1, erectors: 0.5 }, cue: 'Let the weight draw you down. Breathe out and soften.' },
      { id: 'hinge', label: 'Roll up', sec: 4.5, from: 0, to: 1, m: { erectors: 1, hams: 0.6, glutes: 0.5 }, cue: 'Stack the spine from the bottom up: low back, mid back, then the head last.' },
      { id: 'lock', label: 'Top', sec: 1.0, from: 1, to: 1, m: { erectors: 0.4 }, cue: 'Tall. Light weight only: this is mobility, not a lift.' }], main: [0, 0] },
};
function repStudioSpec(variationId) { return REP_STUDIO[variationId] || rsRoutedSpec(variationId); }
function repStudioFor(uuid) { const i = VAR_INDEX.get(uuid); return i ? repStudioSpec(i.variation.id) : null; }
function rsTotal(spec) { return spec.phases.reduce((a, p) => a + p.sec, 0); }
// where the rep is at time t (seconds): the phase, how far through it, and the bar-travel fraction s
function rsAt(spec, t) {
  const T = rsTotal(spec); t = ((t % T) + T) % T; let acc = 0;
  for (let i = 0; i < spec.phases.length; i++) { const p = spec.phases[i];
    if (t < acc + p.sec || i === spec.phases.length - 1) { const k = _rsClamp((t - acc) / p.sec, 0, 1); return { i, phase: p, k, s: _rsLerp(p.from, p.to, _rsEase(k)), t, T }; }
    acc += p.sec; }
}
// the three frames to check a lift by: the start, the middle and the end of its main (working) phases
function rsKeyTimes(spec) {
  let t0 = 0; for (let i = 0; i < spec.main[0]; i++) t0 += spec.phases[i].sec;
  let t1 = t0; for (let i = spec.main[0]; i <= spec.main[1]; i++) t1 += spec.phases[i].sec;
  return [t0 + 0.001, (t0 + t1) / 2, t1 - 0.001];
}
// special poses hang off the solved frame
function rsFrame(spec, s) {
  if (spec.fixedS != null) s = spec.fixedS;
  if (spec.keys) return rsRigFrame(spec, s);
  if (s > 0.85 && s < 1) { const v = (1 - s) / 0.15; s = 1 - 0.15 * v * v * (2 - v); }   /* feat 626 — as the legs lock, the hips move like sqrt(1 − s): they used to arrive at speed and stop dead. Slowing s into the top lets them settle. */
  if (spec.curl || spec.equip === 'plateback') return rsPoseFree(spec, s);
  const J = rsPose(spec, s);
  if (spec.oneLeg) {                                           // the free leg trails in line with the trunk
    const r = J.legs[1], tu = [(J.shd[0] - J.hip[0]) / RS.trunk, (J.shd[1] - J.hip[1]) / RS.trunk], lift = 1 - s;
    const dir = [_rsLerp(0.05, -tu[0], lift), _rsLerp(-1, -tu[1], lift)], dl = Math.hypot(dir[0], dir[1]);
    r.knee = [r.hip[0] + dir[0] / dl * RS.thigh, r.hip[1] + dir[1] / dl * RS.thigh, r.hip[2]];
    r.ankle = [r.knee[0] + dir[0] / dl * RS.shank, r.knee[1] + dir[1] / dl * RS.shank, r.hip[2]]; r.free = lift > 0.12; r.lift = lift;
    if (r.ankle[1] < RS.ankleY) {                             // the foot cannot go through the floor: bend the knee until it clears
      r.ankle[1] = RS.ankleY; const ik = rsIk([r.hip[0], r.hip[1]], [r.ankle[0], r.ankle[1]], RS.thigh, RS.shank, 1); r.knee = [ik.p[0], ik.p[1], r.hip[2]]; }
  }
  if (spec.kick) { const r = J.legs[1]; r.ankle = [-30, RS.ankleY + 7, r.ankle[2]]; r.kickstand = true;
    const ik = rsIk([r.hip[0], r.hip[1]], [r.ankle[0], r.ankle[1]], RS.thigh, RS.shank, 1); r.knee = [ik.p[0], ik.p[1], r.hip[2]]; }
  if (spec.oneArm) { const a = J.arms[1]; a.grip = [J.hip[0] + 6, J.hip[1] - 14 + (J.shd[1] - J.hip[1] - RS.trunk) * 0, a.sh[2] * 1.05]; a.free = true;
    const el = rsIk([a.sh[0], a.sh[1]], [a.grip[0], a.grip[1]], RS.upArm, RS.arm - RS.upArm, -1); a.el = [el.p[0], el.p[1], a.sh[2] * 1.2]; }
  if (spec.swing) {                                            // the arms are a pendulum from the shoulders
    const ang = (_rsLerp(-38, 84, _rsEase(s))) * Math.PI / 180;
    J.arms.forEach(a => { a.grip = [a.sh[0] + RS.arm * Math.sin(ang), a.sh[1] - RS.arm * Math.cos(ang), a.sh[2] * 0.3]; });
    J.bar = [J.arms[0].grip[0], J.arms[0].grip[1]];
  }
  return J;
}
// lifts with no hanging bar to solve from: the good morning (trunk angle given) and the Jefferson curl (the spine rolls)
function rsPoseFree(spec, s) {
  const plat = spec.plat || 0, zs = spec.zs, ankle = [0, RS.ankleY + plat];
  const flex = spec.flex ? rsSch(spec.flex, s) : 3, a = (spec.shin ? rsSch(spec.shin, s) : 0.5) * Math.PI / 180;
  const knee = [RS.shank * Math.sin(a), ankle[1] + RS.shank * Math.cos(a)], tt = (flex * Math.PI / 180) - a;
  const hip = [knee[0] - RS.thigh * Math.sin(tt), knee[1] + RS.thigh * Math.cos(tt)];
  let shd, spine = null;
  if (spec.curl) {                                             // three spinal segments, the upper ones roll first
    const c = 1 - s, seg = RS.trunk / 3, angs = [90 - 62 * _rsClamp(c * 1.1 - 0.1, 0, 1), 90 - 118 * _rsClamp(c * 1.2, 0, 1), 90 - 168 * _rsClamp(c * 1.5, 0, 1)];
    let p = hip.slice(); spine = [p.slice()];
    angs.forEach(g => { const r = g * Math.PI / 180; p = [p[0] + seg * Math.cos(r), p[1] + seg * Math.sin(r)]; spine.push(p.slice()); });
    shd = p;
  } else { const r = rsSch(spec.back, s) * Math.PI / 180; shd = [hip[0] + RS.trunk * Math.cos(r), hip[1] + RS.trunk * Math.sin(r)]; }
  const J = { s, hip, shd, flex, reach: true, spine, legs: [1, -1].map(sd => ({ hip: [hip[0], hip[1], sd * RS.hipHalf], knee: [knee[0], knee[1], sd * (RS.hipHalf + zs) / 2], ankle: [0, ankle[1], sd * zs], toeOut: 10 })) };
  J.torso = Math.atan2(shd[1] - hip[1], shd[0] - hip[0]) * 180 / Math.PI;
  const last = spine ? [spine[3][0] - spine[2][0], spine[3][1] - spine[2][1]] : [shd[0] - hip[0], shd[1] - hip[1]], ll = Math.hypot(last[0], last[1]);
  const tu = [last[0] / ll, last[1] / ll], hd = spec.curl ? tu : [tu[0] * 0.5 + 0.12, tu[1] * 0.5 + 0.5], hl = Math.hypot(hd[0], hd[1]);
  J.neck = [shd[0] + tu[0] * 2, shd[1] + tu[1] * 2, 0];
  J.head = [J.neck[0] + hd[0] / hl * (RS.neck + RS.headR * 0.8), J.neck[1] + hd[1] / hl * (RS.neck + RS.headR * 0.8), 0];
  if (spec.curl) { J.bar = [shd[0] + 9, shd[1] - Math.sqrt(RS.arm ** 2 - 81)]; J.arms = [1, -1].map(sd => ({ sh: [shd[0], shd[1], sd * RS.shHalf], grip: [J.bar[0], J.bar[1], sd * spec.zg] })); }
  else { J.bar = [shd[0] - tu[0] * 4 - tu[1] * 9, shd[1] - tu[1] * 4 + tu[0] * 9];                 // the plate rides on the upper back
    J.arms = [1, -1].map(sd => { const sh = [shd[0], shd[1], sd * RS.shHalf], grip = [J.bar[0] + tu[0] * 6, J.bar[1] + tu[1] * 6, sd * 20];
      const e1 = rsIk([sh[0], sh[1]], [grip[0], grip[1]], RS.upArm * 0.75, (RS.arm - RS.upArm) * 0.8, 1).p, e2 = rsIk([sh[0], sh[1]], [grip[0], grip[1]], RS.upArm * 0.75, (RS.arm - RS.upArm) * 0.8, -1).p, el = e1[1] < e2[1] ? e1 : e2;
      return { sh, grip, el: [el[0], el[1], sd * 27], bent: true }; }); }
  return J;
}

/* RS_RIG_BEGIN */
/* feat 623 — THE GENERAL RIG. The deadlifts above are solved from the bar. Every other movement is posed here: a
   pose names where the pelvis is, how the trunk leans (and curls, twists, bends sideways), and for each limb either a
   target to reach (closed chain: a foot on the floor, a hand on a bar; solved by two-bone IK in 3D toward a pole) or
   its joint angles (open chain: a curl, a raise, a leg lift). A movement is two or more poses keyed on s (0 = the
   bottom / stretched end, 1 = the top / contracted end); frames between are blended value by value and re-solved, so
   feet stay planted and hands stay on the bar. Units: cm and degrees; x forward, y up, z to the lifter's left.
   Pose fields:
     pelvis [x, y]      trunk deg (90 upright, 0 = lying toward +x chest down, 180 = lying toward −x chest up)
     curl 0–1           twist deg          lean deg (sideways)          look deg (head, + = chin to chest)
     legs / arms        one limb spec (mirrored) or [left, right]
       reach:  { to: [x, y, z], pole: [x, y, z], rel: true (from the hip / shoulder) }      arms only: { grip: z } = on the bar
       angles: { f: flexion, a: abduction, k | e: knee / elbow bend, hint: [x, y, z] the way it bends }
       feet:   pf deg points the toes; flat is assumed for a foot resting at floor height
     bar [x, y] | barS [dx, dy] (from the shoulders) | barH (from the hips); default: between the hands */
const _rv = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len: a => Math.hypot(a[0], a[1], a[2]),
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  perp: (d, h) => { let p = _rv.sub(h, _rv.mul(d, _rv.dot(h, d))); if (_rv.len(p) < 1e-3) { p = _rv.cross(d, [0, 0, 1]); if (_rv.len(p) < 1e-3) p = _rv.cross(d, [0, 1, 0]); } return _rv.norm(p); },
};
const RS_HIP = 95.2, RS_FORE = RS.arm - RS.upArm;   // standing hip height; the forearm and hand
function rsIk3(a, b, la, lb, pole) {
  const d = _rv.sub(b, a), L = _rv.len(d) || 1e-6, u = _rv.mul(d, 1 / L), LL = _rsClamp(L, Math.abs(la - lb) + 1e-3, la + lb - 1e-3);
  const k = (LL * LL + la * la - lb * lb) / (2 * LL), h = Math.sqrt(Math.max(0, la * la - k * k)), p = _rv.perp(u, pole);
  return { j: _rv.add(_rv.add(a, _rv.mul(u, k)), _rv.mul(p, h)), end: L > la + lb ? _rv.add(a, _rv.mul(u, la + lb)) : (L < Math.abs(la - lb) ? _rv.add(a, _rv.mul(u, Math.abs(la - lb))) : b), reach: L <= la + lb + 0.05 };
}
// blend two poses value by value
// where the eyes go when a pose does not say: level with the horizon while the trunk is up, easing to straight along the
// spine as it lies down (it used to switch between the two at one trunk angle)
function _rsLookOf(q) { if (q.look != null) return q.look; const ang = q.trunk - (q.curl || 0) * 54, u = Math.sin(ang * Math.PI / 180), k = _rsClamp((u - 0.3) / 0.3, 0, 1); return -(90 - ang) * 0.45 * k * k * (3 - 2 * k); }
function rsMixPose(a, b, t, deep) {   // feat 626 — at the top level a number one pose has and the other lacks (curl, twist, look, roll…) blends from zero; it used to snap on at the first step
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.map((x, i) => rsMixPose(x, b[i], t, true));
  if (Array.isArray(a) !== Array.isArray(b) && a && b && typeof a === 'object' && typeof b === 'object') {   // feat 680 — a limb pair and one setting for both (mirrored, so the same thing) blend; it used to swap at the half
    const arr = Array.isArray(a) ? a : b, one = Array.isArray(a) ? b : a;
    if (arr.length === 2 && arr.every(x => x && typeof x === 'object' && !Array.isArray(x))) return Array.isArray(a) ? rsMixPose(a, [one, one], t, true) : rsMixPose([one, one], b, t, true); }
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) { const o = {}; Object.keys(a).forEach(k => { o[k] = (k in b) ? rsMixPose(a[k], b[k], t, true) : (!deep && typeof a[k] === 'number') ? a[k] * (1 - t) : a[k]; }); Object.keys(b).forEach(k => { if (!(k in o)) o[k] = (!deep && typeof b[k] === 'number') ? b[k] * t : b[k]; });
    if (!deep && ('look' in a) !== ('look' in b) && a.trunk != null && b.trunk != null) o.look = _rsLookOf(a) + (_rsLookOf(b) - _rsLookOf(a)) * t;   // one pose names its gaze, the other takes the default: blend between the two
    return o; }
  return t < 0.5 ? a : b;
}
function rsPoseAt(spec, s) {
  const K = spec.keys; if (s <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (s <= K[i][0]) return rsMixPose(K[i - 1][1], K[i][1], (s - K[i - 1][0]) / ((K[i][0] - K[i - 1][0]) || 1));
  return K[K.length - 1][1];
}
function rsRigFrame(spec, s) {
  const Q = rsPoseAt(spec, _rsClamp(s, 0, 1)), R = Math.PI / 180, plat = spec.plat || 0;
  const hip = [Q.pelvis[0], Q.pelvis[1], Q.pz || 0], curl = Q.curl || 0, lean = (Q.lean || 0) * R, seg = RS.trunk / 3;
  const spine = [hip.slice()]; let p = hip.slice(), ang = Q.trunk;
  [14, 36, 54].forEach((c, i) => { ang = Q.trunk - curl * c; const r = ang * R; p = [p[0] + seg * Math.cos(r) * Math.cos(lean), p[1] + seg * Math.sin(r) * Math.cos(lean), p[2] + seg * Math.sin(lean)]; spine.push(p.slice()); });
  const shd = p.slice(), up = [Math.cos(ang * R), Math.sin(ang * R), 0], chestF = [up[1], -up[0], 0], tw = (Q.twist || 0) * R;
  const J = { s, hip: [hip[0], hip[1]], shd: [shd[0], shd[1]], spine: (curl || lean || hip[2]) ? spine.map(q => [q[0], q[1], q[2]]) : null, reach: true, rig: true, zc: shd[2] };
  J.torso = Math.atan2(shd[1] - hip[1], shd[0] - hip[0]) / R;
  // the head: along the last spinal segment, tipped by look (default: eyes level when the trunk is up, in line when it is down)
  const look = _rsLookOf(Q) * R, hd = [up[0] * Math.cos(look) + chestF[0] * Math.sin(look), up[1] * Math.cos(look) + chestF[1] * Math.sin(look)];
  J.neck = [shd[0] + up[0] * 2, shd[1] + up[1] * 2, shd[2]];
  J.head = [J.neck[0] + hd[0] * (RS.neck + RS.headR * 0.8), J.neck[1] + hd[1] * (RS.neck + RS.headR * 0.8), shd[2]];
  if (Q.hs) { const a = Q.hs * R, L = RS.neck + RS.headR * 0.8; J.hs = a; J.head = [J.neck[0] + hd[0] * Math.cos(a) * L, J.neck[1] + hd[1] * Math.cos(a) * L, shd[2] + Math.sin(a) * L]; }   // feat 667 — the ear toward a shoulder
  if (Q.hy) J.hy = Q.hy * R;   // feat 668 — the head turned to look over a shoulder
  const rotL = (v, on, deg) => { if (!on) return v; const r = ((deg != null ? deg : Q.trunk) - 90) * R, c = Math.cos(r), sn = Math.sin(r); return [v[0] * c - v[1] * sn, v[0] * sn + v[1] * c, v[2]]; };
  const side = (v, i) => (Array.isArray(v) && v.length === 2 && v[0] && typeof v[0] === 'object' && !Array.isArray(v[0])) ? v[i] : v;
  const mz = (v, sd) => [v[0], v[1], (v[2] || 0) * sd];
  const shr = Q.shrug || 0, pr = Q.prot || 0, shAt = sd => [shd[0] + up[0] * shr + chestF[0] * (pr + Math.sin(tw) * sd * RS.shHalf), shd[1] + up[1] * shr + chestF[1] * (pr + Math.sin(tw) * sd * RS.shHalf), shd[2] + sd * RS.shHalf * Math.cos(tw)];   // feat 747 — prot: the shoulder blades sliding round the ribs (+ protracted, − pinched back), toward the chest's facing
  let bar = Q.bar ? [Q.bar[0], Q.bar[1], 0] : Q.barS ? [shd[0] + Q.barS[0], shd[1] + Q.barS[1], shd[2]] : Q.barH ? [hip[0] + Q.barH[0], hip[1] + Q.barH[1], 0] : null;
  J.arms = [1, -1].map((sd, i) => { const A = side(Q.arms, i) || { f: 0, a: 6, e: 8 }, sh = shAt(sd);
    if (A.grip != null || A.to) {
      const tgt = A.grip != null ? [bar[0] + (A.dx || 0), bar[1] + (A.dy || 0), bar[2] + sd * A.grip] : A.rel ? _rv.add(sh, mz(A.to, sd)) : mz(A.to, sd);
      const ik = rsIk3(sh, tgt, RS.upArm, RS_FORE, mz(A.pole || [-0.4, -1, 0.5], sd)); if (!ik.reach) J.reach = false;
      return { sh, el: ik.j, grip: ik.end, free: !!A.free, open: !!A.open };
    }
    const f = (A.f || 0) * R, a = (A.a || 0) * R, d = rotL([Math.sin(f) * Math.cos(a), -Math.cos(f) * Math.cos(a), sd * Math.sin(a)], A.local, ang), e = (A.e || 0) * R;
    const b = _rv.perp(d, rotL(mz(A.hint || [1, 0.25, 0], sd), A.local, ang)), el = _rv.add(sh, _rv.mul(d, RS.upArm)), fd = _rv.add(_rv.mul(d, Math.cos(e)), _rv.mul(b, Math.sin(e)));
    return { sh, el, grip: _rv.add(el, _rv.mul(fd, RS_FORE)), free: !!A.free, open: !!A.open };
  });
  if (!bar) { const g0 = J.arms[0].grip, g1 = J.arms[1].grip; bar = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, (g0[2] + g1[2]) / 2]; }
  J.bar = spec.track === 'hip' ? [hip[0], hip[1]] : spec.track === 'head' ? [J.head[0], J.head[1]] : spec.track === 'shd' ? [shd[0], shd[1]] : spec.track === 'foot' ? null : [bar[0], bar[1]]; J.bar3 = bar;
  J.legs = [1, -1].map((sd, i) => { const low = spec.low, L = low ? (low.kind === 'seat' ? { to: [40, RS.ankleY + low.dy, 14], pole: [0.3, 1, 0.2], fdir: 0 } : (low.kind === 'half' && i === 0) ? { to: [40, RS.ankleY + low.dy, 12], pole: [1, 0.4, 0.2], fdir: 0 } : { f: 0, a: 2, k: 90, hint: [-1, 0, 0], fdir: 180 }) : (side(Q.legs, i) || { to: [0, RS.ankleY + plat, 12] }), hp = [hip[0], hip[1], hip[2] + sd * RS.hipHalf];
    let knee, ankle, sh2;
    if (L.to) { const tgt = L.rel ? _rv.add(hp, mz(L.to, sd)) : mz(L.to, sd), ik = rsIk3(hp, tgt, RS.thigh, RS.shank, mz(L.pole || [1, 0.15, 0.3], sd)); knee = ik.j; ankle = ik.end; if (!ik.reach) J.reach = false; }
    else { const f = (L.f || 0) * R, a = (L.a || 0) * R, d = rotL([Math.sin(f) * Math.cos(a), -Math.cos(f) * Math.cos(a), sd * Math.sin(a)], L.local), k = (L.k || 0) * R, b = _rv.perp(d, rotL(mz(L.hint || [-1, -0.2, 0], sd), L.local));
      knee = _rv.add(hp, _rv.mul(d, RS.thigh)); ankle = _rv.add(knee, _rv.add(_rv.mul(d, Math.cos(k) * RS.shank), _rv.mul(b, Math.sin(k) * RS.shank))); }
    sh2 = _rv.norm([ankle[0] - knee[0], ankle[1] - knee[1], 0]);
    const offF = Math.abs(ankle[1] - (RS.ankleY + plat)), auto = L.flat == null && L.pf == null && L.fdir == null, flat = L.flat != null ? L.flat : (auto && offF < 2.5);
    const pf = (L.pf || 0) * R, shinF = [(-sh2[1]) * Math.cos(pf) + sh2[0] * Math.sin(pf), sh2[0] * Math.cos(pf) + sh2[1] * Math.sin(pf)], wF = _rsClamp((offF - 1) / 9, 0, 1), eF = wF * wF * (3 - 2 * wF), mixF = [1 + (shinF[0] - 1) * eF, shinF[1] * eF], lF = Math.hypot(mixF[0], mixF[1]);
    const fd = L.fdir != null ? [Math.cos(L.fdir * R), Math.sin(L.fdir * R)] : (auto && lF > 0.2) ? [mixF[0] / lF, mixF[1] / lF] : flat ? [1, 0] : shinF;
    return { hip: hp, knee, ankle, toeOut: L.toeOut != null ? L.toeOut : 12, fd: (L.back ? [-fd[0], fd[1]] : fd), free: false };
  });
  if (spec.track === 'foot') J.bar = [J.legs[0].ankle[0], J.legs[0].ankle[1]];
  if ((spec.low || spec.rise) && !Q.roll && !Q.tilt) { const dyl = (spec.low ? spec.low.dy : 0) - (spec.rise || 0); J.xf = (q) => [q[0], q[1] - dyl, q[2] || 0]; }
  if (Q.roll || Q.tilt) { const rr = (Q.roll || 0) * R, cr = Math.cos(rr), sr = Math.sin(rr), c = Q.rollC || 0, tt = (Q.tilt || 0) * R, ct = Math.cos(tt), st = Math.sin(tt), tp = Q.tiltP || [0, 0];
    J.xf = (q) => { const y0 = q[1] - c, z0 = q[2] || 0, y1 = c + y0 * cr - z0 * sr, z1 = y0 * sr + z0 * cr, dx = q[0] - tp[0], dy = y1 - tp[1]; return [tp[0] + dx * ct - dy * st, tp[1] + dx * st + dy * ct, z1]; }; }
  /* feat 778 — yaw (degrees): the whole body turned about the vertical through the pelvis, after any roll or tilt: a turn on
     the spot, a jump that lands facing the other way. Props stay where they are. Keys give it on every key (0, 180, 360):
     a missing one blends from zero. */
  if (Q.yaw) { const yr = Q.yaw * R, cy = Math.cos(yr), sy = Math.sin(yr), f0 = J.xf, p0 = f0 ? f0(hip) : hip;
    J.xf = (q) => { const a = f0 ? f0(q) : [q[0], q[1], q[2] || 0], dx = a[0] - p0[0], dz = a[2] - p0[2]; return [p0[0] + dx * cy - dz * sy, a[1], p0[2] + dx * sy + dz * cy]; }; }
  return J;
}
/* props: the scenery a movement needs, as primitives the scene draws.
   ['box', x0, x1, y0, y1, z0, z1, mat] · ['cap', a, b, ra, rb, mat] · ['ball', c, r, mat] · ['disc', c, r, axis, mat, thick] */
const rsProp = {
  bench: (x0, x1, h, w) => [['box', x0, x1, h - 6, h, -(w || 14), (w || 14), 'pad'], ['cap', [x0 + 8, 0, 12], [x0 + 8, h - 6, 12], 2, 2, 'machine'], ['cap', [x0 + 8, 0, -12], [x0 + 8, h - 6, -12], 2, 2, 'machine'], ['cap', [x1 - 8, 0, 12], [x1 - 8, h - 6, 12], 2, 2, 'machine'], ['cap', [x1 - 8, 0, -12], [x1 - 8, h - 6, -12], 2, 2, 'machine']],
  // a bench whose back is raised: the seat from xs to x1, the back from xs rising toward −x at deg
  incline: (xs, x1, h, deg, len) => { const r = deg * Math.PI / 180, bx = xs - (len || 78) * Math.cos(r), by = h + (len || 78) * Math.sin(r);
    return [['box', xs, x1, h - 6, h, -14, 14, 'pad'], ['cap', [xs, h - 3, 0], [bx, by - 3, 0], 5, 5, 'pad'], ['cap', [xs, h - 3, 9], [bx, by - 3, 9], 4.5, 4.5, 'pad'], ['cap', [xs, h - 3, -9], [bx, by - 3, -9], 4.5, 4.5, 'pad'],
      ['cap', [bx + 6, 0, 0], [bx + 2, by - 8, 0], 2.2, 2.2, 'machine'], ['cap', [x1 - 6, 0, 12], [x1 - 6, h - 6, 12], 2, 2, 'machine'], ['cap', [x1 - 6, 0, -12], [x1 - 6, h - 6, -12], 2, 2, 'machine'], ['cap', [xs, 0, 0], [xs, h - 6, 0], 2.2, 2.2, 'machine']]; },
  uprights: (x, h, z) => [['cap', [x, 0, z || 58], [x, h, z || 58], 2.6, 2.6, 'machine'], ['cap', [x, 0, -(z || 58)], [x, h, -(z || 58)], 2.6, 2.6, 'machine'], ['cap', [x - 4, h - 6, z || 58], [x + 5, h - 8, z || 58], 1.6, 1.6, 'steel'], ['cap', [x - 4, h - 6, -(z || 58)], [x + 5, h - 8, -(z || 58)], 1.6, 1.6, 'steel']],
  highbar: (x, y, w) => [['cap', [x, y, -(w || 62)], [x, y, (w || 62)], 1.7, 1.7, 'steel'], ['cap', [x - 2, 0, (w || 62)], [x - 2, y, (w || 62)], 3, 3, 'machine'], ['cap', [x - 2, 0, -(w || 62)], [x - 2, y, -(w || 62)], 3, 3, 'machine']],
  box: (x0, x1, h, w) => [['box', x0, x1, 0, h, -(w || 22), (w || 22), 'wood']],
  tower: (x, h, z) => [['cap', [x, 0, z || 0], [x, h, z || 0], 4, 4, 'machine'], ['box', x - 8, x + 8, 0, 8, (z || 0) - 16, (z || 0) + 16, 'machine']],
  seat: (x0, x1, h, back) => [['box', x0, x1, h - 6, h, -15, 15, 'pad'], ['cap', [(x0 + x1) / 2, 0, 0], [(x0 + x1) / 2, h - 6, 0], 3, 3, 'machine']].concat(back ? [['cap', [x0 - 2, h, 0], [x0 - 2 - (back.lean || 0), h + (back.h || 60), 0], 5, 5, 'pad'], ['cap', [x0 - 2, h, 9], [x0 - 2 - (back.lean || 0), h + (back.h || 60), 9], 4.5, 4.5, 'pad'], ['cap', [x0 - 2, h, -9], [x0 - 2 - (back.lean || 0), h + (back.h || 60), -9], 4.5, 4.5, 'pad']] : []),
  wall: (x) => [['box', x, x + 4, 0, 215, -70, 70, 'wall']],
  swiss: (c, r) => [['ball', c, r || 30, 'swiss']],
  mat: (x0, x1) => [['box', x0, x1, 0, 1.4, -32, 32, 'mat']],
  /* feat 653 — ONE OF EACH. An apparatus is defined here once and every movement that uses it calls it, so the roman
     chair under a back extension is the roman chair under a side bend. Each is placed by the point of the body it
     carries (hx, hy = the hip joint), built from the same parts: 'machine' tube for frames (r 3), 'pad' for
     upholstery, a 4 cm 'machine' plate for a base. */
  // a punching bag at x: 'heavy' hangs on a chain, 'speed' is a small bag under a platform, 'double' is strung between ceiling and floor
  bag: (x, kind) => kind === 'speed' ? [['box', x - 20, x + 20, 184, 188, -20, 20, 'wood'], ['cap', [x, 184, 0], [x, 176, 0], 0.9, 0.9, 'iron'], ['ball', [x, 166, 0], 9, 'pad']]
    : kind === 'double' ? [['cap', [x, 228, 0], [x, 150, 0], 0.7, 0.7, 'band'], ['ball', [x, 142, 0], 8, 'pad'], ['cap', [x, 134, 0], [x, 2, 0], 0.7, 0.7, 'band']]
    : [['cap', [x, 228, 0], [x, 172, 0], 0.9, 0.9, 'iron'], ['cap', [x, 172, 0], [x, 74, 0], 17, 17, 'pad']],
  // the Smith machine's two rails, either side of the bar at x
  smith: (x) => [1, -1].reduce((a, sd) => a.concat([['cap', [x, 0, sd * 64], [x, 216, sd * 64], 2.6, 2.6, 'machine'], ['box', x - 16, x + 16, 0, 4, sd * 64 - 8, sd * 64 + 8, 'machine']]), [['cap', [x, 216, -64], [x, 216, 64], 2.4, 2.4, 'machine']]),
  // the anchor a suspension trainer hangs from: a post with an arm, standing on the side away from the lifter (dir 1: beyond +x)
  anchor: (x, y, dir) => { const d = dir || 1, px = x + d * 26; return [['cap', [px, 0, 0], [px, y + 8, 0], 3, 3, 'machine'], ['cap', [px, y + 5, 0], [x, y + 5, 0], 2.4, 2.4, 'machine'], ['cap', [x, y + 5, 0], [x, y, 0], 1.2, 1.2, 'iron'], ['box', px - 14, px + 14, 0, 4, -22, 22, 'machine']]; },
  // the 45° hyperextension bench: the hip pad just in front of and below the hips, the ankle rollers down and behind
  roman45: (hx, hy) => { const x = hx || 0, y = (hy == null ? 92 : hy) - 92; return [['cap', [x + 6, y + 82, -14], [x + 6, y + 82, 14], 7, 7, 'pad'], ['cap', [x - 50, 0, 0], [x + 4, y + 78, 0], 3, 3, 'machine'], ['cap', [x - 74, 0, 0], [x - 64, y + 26, 0], 3, 3, 'machine'], ['cap', [x - 64, y + 36, -16], [x - 64, y + 36, 16], 4, 4, 'pad'], ['box', x - 80, x - 20, 0, 4, -20, 20, 'machine']]; },
  // the glute-ham developer: a half-moon pad under the hips and thighs, level; the feet locked between two rollers against a plate, at hip height
  ghd: (hx, hy) => { const x = hx || 0, y = hy == null ? 100 : hy, fx = x + 88;
    return [['cap', [x + 10, y - 17, -15], [x + 10, y - 17, 15], 9, 9, 'pad'], ['cap', [x + 22, y - 15, -15], [x + 22, y - 15, 15], 7, 7, 'pad'],                       // the pad
      ['cap', [x + 14, 0, 0], [x + 14, y - 24, 0], 3, 3, 'machine'], ['cap', [fx + 2, 0, 0], [fx + 2, y + 12, 0], 3, 3, 'machine'], ['cap', [x + 14, 30, 0], [fx + 2, 30, 0], 3, 3, 'machine'],   // two posts and the rail between them
      ['cap', [fx - 8, y + 7, -15], [fx - 8, y + 7, 15], 4, 4, 'pad'], ['cap', [fx - 8, y - 9, -15], [fx - 8, y - 9, 15], 4, 4, 'pad'], ['box', fx + 2, fx + 5, y - 16, y + 14, -17, 17, 'machine'],      // the rollers above and below the ankle, and the foot plate
      ['box', x - 6, fx + 22, 0, 4, -22, 22, 'machine']]; },
};
/* phases from a tempo. start 'top': lower → bottom → drive → top; start 'bottom': set → drive → top → lower.
   t = [lower, bottom, drive, top] seconds; lab / cue in the same order; m = what works when driving (lowering and
   holding are scaled from it, or pass mLower / mHold). */
function rsPhases(o) {
  const t = o.t || [2, 0.5, 1.5, 0.5], lab = o.lab || ['Lower', 'Bottom', 'Drive', 'Top'], cue = o.cue, m = o.m || {}, sc = (k) => { const r = {}; Object.keys(m).forEach(n => { r[n] = Math.round(m[n] * k * 100) / 100; }); return r; };
  const lower = { id: 'lower', label: lab[0], sec: t[0], from: 1, to: 0, m: o.mLower || sc(0.75), cue: cue[0] }, bottom = { id: 'bottom', label: lab[1], sec: t[1], from: 0, to: 0, m: o.mHold || sc(0.9), cue: cue[1] };
  const drive = { id: 'drive', label: lab[2], sec: t[2], from: 0, to: 1, m, cue: cue[2] }, top = { id: 'top', label: lab[3], sec: t[3], from: 1, to: 1, m: o.mTop || sc(0.6), cue: cue[3] };
  return o.start === 'bottom' ? { phases: [bottom, drive, top, lower], main: [1, 1] } : { phases: [lower, bottom, drive, top], main: [2, 2] };
}
/* RS_MOTIONS: one entry per movement type the catalogue routes to (MOTIONS ids). Each is (equip, opts) => spec. */
const RS_MOTIONS = {};
/* RS_MOTION_DEFS */
// ---- shared pieces ----
const _mFeet = (zs, x) => ({ to: [x || 0, RS.ankleY, zs || 12], pole: [1, 0.1, 0.35] });
const _mHang = { f: 0, a: 6, e: 4 };                                   // arms hanging by gravity
const _mStand = (o) => Object.assign({ pelvis: [-1, RS_HIP - 0.4 - Math.max(0, ((o && o.zs) || 12) - 14) * 0.15], trunk: 88, legs: _mFeet(o && o.zs) }, o || {});   // feat 744 — a wide stance stands a touch lower: straight legs could not reach feet set 20 out
const _mSpec = (o, ph) => Object.assign({ zs: 12 }, o, rsPhases(ph));
const _mEq = (eq, ok, dflt) => ok.indexOf(eq) >= 0 ? eq : dflt;
const _mLoad = (eq, bar, db) => eq === 'barbell' ? bar : (eq === 'dumbbell' || eq === 'kettlebell') ? db : 0;

// ---- squat ----
RS_MOTIONS['squat'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'none'], 'none'); if (o.straddle || o.bandsq) eq = 'none'; if (o.cablesq) eq = 'cable';   // feat 738 — the Jefferson bar and the band are drawn as props; the cable squat holds a pulley
  if (o.anchor) { const ft = { to: [0, RS.ankleY + 3, 10], pole: [1, 0, 0.2], fdir: 30 }, arm = { to: [41, -34, 2.5], rel: true, pole: [0, -1, 0.4] };   // feat 735 — from the shoulders (the hands were out of reach leaning back); feat 703 — the sissy squat: up on the toes, knees travel forward, the hips stay open (thigh and trunk one line, leaning back)
    /* feat 761 — sissyBench: the feet locked under a roller and the calves against a pad, so the body can lean back further
       (deep). sled: on a hack-squat sled, the back on its pad. deep: lower, the knees further forward. A hold is held low. */
    const deepK = o.sissyBench || o.deep, bot = deepK ? { pelvis: [12, 47], trunk: 142, look: 32 } : { pelvis: [8, 56], trunk: 136, look: 30 };
    const sb = J => { const a = J.legs[0].ankle, k = J.legs[0].knee, c = [a[0] + (k[0] - a[0]) * 0.45 - 7, a[1] + (k[1] - a[1]) * 0.45 - 2]; return [['cap', [c[0], c[1], -16], [c[0], c[1], 16], 4.5, 4.5, 'pad'], ['cap', [c[0], c[1], 0], [a[0] - 10, 4, 0], 2.4, 2.4, 'machine'], ['cap', [a[0] + 12, a[1] + 5, -16], [a[0] + 12, a[1] + 5, 16], 3.4, 3.4, 'pad'], ['cap', [a[0] + 12, a[1] + 5, 0], [a[0] + 12, 2, 0], 2, 2, 'machine'], ['box', a[0] - 30, a[0] + 24, 0, 3, -20, 20, 'machine']]; };
    if (o.sled) { const r = 112 * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], bk = [-Math.sin(r), Math.cos(r)], top = [-20, 90], off = (p, k, j) => [p[0] + bk[0] * k + u[0] * j, p[1] + bk[1] * k + u[1] * j], p0 = off(top, 12, -40), p1 = off(top, 12, 70);   /* the sled: fixed at 22 degrees back, its pad 12 cm behind the trunk; the body slides down it */
      const sledP = [['cap', [p0[0], p0[1], 0], [p1[0], p1[1], 0], 7, 7, 'pad'], ['box', -16, 30, 0, 5, -26, 26, 'machine']].concat([1, -1].map(sd => ['cap', [p0[0] - 8, 0, sd * 28], [p1[0] - 8, p1[1] + 20, sd * 28], 3, 3, 'machine']));
      const K = pel => ({ pelvis: pel, trunk: 112, legs: ft, arms: { to: [10, 4, 4], rel: true, pole: [0, -1, 0.5] }, look: 0 });
      return _mSpec({ keys: [[0, K(top)], [1, K([top[0] - u[0] * 30, top[1] - u[1] * 30])]], equip: 'none', track: 'knee', cam: { k: 0.86 }, holdAt: 'bottom', props: sledP },
        { start: 'top', t: [2.2, 0.4, 1.4, 0.4], m: { quads: 1, abs: 0.3 }, lab: ['Lower', 'Bottom', 'Rise', 'Top'], cue: ['Slide down the sled, the knees driving far forward over the toes.', 'Low on the sled, the heels up, the back flat on the pad.', 'Press back up the sled with the quads.', 'Tall on the sled, the knees soft.'] }); }
    return _mSpec({ keys: [[0, { pelvis: [-1, RS_HIP - 3], trunk: 92, legs: ft, arms: arm }], [1, Object.assign({}, bot, { legs: ft, arms: { to: [64, -6, 2.5], rel: true, pole: [0, -1, 0.4] } })]], equip: 'none', track: 'knee', cam: { k: 0.86 }, holdAt: 'bottom',
      props: o.sissyBench ? sb : null },
      { start: 'top', t: [2.2, 0.4, 1.4, 0.4], m: { quads: 1, abs: 0.5, hipFlexors: 0.4 }, lab: ['Lower', 'Bottom', 'Rise', 'Top'],
        cue: ['Rise onto the toes and push the knees forward as you lean back; the hips stay straight.', 'Knees far past the toes, body one line from knee to head.', 'Pull back up with the quads, the knees coming back under you.', 'Tall at the top, squeeze the quads.'] }); }
  const front = o.rack === 'front' || eq === 'kettlebell', oh = o.rack === 'overhead', zer = o.rack === 'zercher';
  const bot = { pelvis: front || oh ? [-17, 47] : [-24, 50], trunk: front || oh ? 70 : 54, legs: Object.assign(_mFeet(20), { toeOut: 24 }) }, top = { pelvis: [-2, RS_HIP - 0.6], trunk: 87, legs: Object.assign(_mFeet(20), { toeOut: 24 }) };
  if (o.kneel) { const leg = { to: [-RS.shank, 4.6, 14], pole: [1, -0.7, 0], fdir: 180 }, a = 34 * Math.PI / 180; Object.assign(bot, { pelvis: [-RS.thigh * Math.cos(a), 5.6 + RS.thigh * Math.sin(a)], trunk: 58, legs: leg }); Object.assign(top, { pelvis: [0, 5.6 + RS.thigh - 0.3], trunk: 88, legs: leg }); }   // feat 626 — the knees stay down: sit back to the heels, rise tall
  /* feat 724 — stance: horse (feet very wide, toes forward, thighs near level, trunk upright) or goddess (the same, toes
     turned out). chair: feet together, arms overhead (chair pose). prisoner: the hands laced behind the head. */
  else if (o.stance) { const legs = Object.assign(_mFeet(42), { toeOut: o.stance === 'goddess' ? 45 : 4 }); Object.assign(bot, { pelvis: [-4, 60], trunk: 88, legs }); Object.assign(top, { pelvis: [-3, 74], trunk: 89, legs }); }
  else if (o.chair) { const legs = _mFeet(7); Object.assign(bot, { pelvis: [-26, 58], trunk: 62, legs }); Object.assign(top, { pelvis: [-2, RS_HIP - 0.6], trunk: 87, legs }); }
  else if (o.wall) { const leg = { to: [0, RS.ankleY, 14], pole: [1, 0.6, 0.1] }; Object.assign(bot, { pelvis: [-RS.thigh + 0.4, RS.ankleY + RS.shank - 0.4], trunk: 90, legs: leg }); Object.assign(top, { pelvis: [-RS.thigh + 0.4, RS.ankleY + 72], trunk: 90, legs: leg }); }   // back on the wall, shins upright, thighs level
  /* feat 738 — the squat's own versions. box: sit back onto a box behind, shins near vertical. heels: the heels up on
     plates (cyclist: narrow, higher and deeper; slant: on a slant board), so the knees travel and the trunk stays tall.
     straddle (Jefferson): the bar between the legs front to back, one hand in front and one behind, the feet wide and
     staggered. pins (Anderson): the bar starts low on a rack's pins. ssb: the safety bar, its handles forward over the
     shoulders; hatfield: that bar, the hands on the rack in front. belt: the plates hang from a hip belt between two
     blocks. spanish: a heavy band behind the knees, anchored in front. garland: a deep yogi squat, palms together,
     elbows pressing the knees out. hindu: the heels rise at the bottom and the arms swing. duck: walking in the deep
     squat. bandsq: a band from under the feet over the shoulders. cablesq: handles from a low pulley in front. iso: a
     quarter squat pushing into a bar pinned in a rack. stagger: one foot a little ahead. quarter: down, a quarter up,
     down, up. */
  let zf = 20;
  if (o.box) Object.assign(bot, { pelvis: [-30, 52], trunk: 52 });
  else if (o.heels) { const hh = o.heels === 'cyclist' ? 7 : 5; zf = o.heels === 'cyclist' ? 9 : 18; const leg = { to: [0, RS.ankleY + hh, zf], pole: [1, 0.15, 0.3], fdir: -18, toeOut: o.heels === 'cyclist' ? 6 : 18 };
    Object.assign(bot, { pelvis: [-12, o.heels === 'cyclist' ? 44 : 48], trunk: o.heels === 'cyclist' ? 80 : 72, legs: leg }); Object.assign(top, { pelvis: [-1, RS_HIP - 0.6 + hh], legs: leg }); }
  else if (o.straddle) { const legs = [{ to: [20, RS.ankleY, 24], pole: [1, 0.3, 0.6], toeOut: 35 }, { to: [-20, RS.ankleY, 24], pole: [1, 0.3, 0.6], toeOut: 35 }]; Object.assign(bot, { pelvis: [0, 58], trunk: 80, legs }); Object.assign(top, { pelvis: [0, RS_HIP - 6], trunk: 88, legs }); }
  else if (o.belt) { const legs = Object.assign(_mFeet(22), { toeOut: 20 }); Object.assign(bot, { pelvis: [-14, 52], trunk: 80, legs }); Object.assign(top, { pelvis: [-1, RS_HIP - 0.6], trunk: 89, legs }); }
  else if (o.spanish) Object.assign(bot, { pelvis: [-34, 60], trunk: 84 });
  else if (o.garland) { const legs = Object.assign(_mFeet(26), { toeOut: 50 }); Object.assign(bot, { pelvis: [-12, 30], trunk: 76, legs, look: 6 }); Object.assign(top, { pelvis: [-12, 36], trunk: 80, legs }); }
  else if (o.hindu) { const flat = Object.assign(_mFeet(14), { toeOut: 10 }), toes = Object.assign({}, flat, { to: [2, RS.ankleY + 7, 14], fdir: -40 }); Object.assign(bot, { pelvis: [-12, 46], trunk: 78, legs: toes }); Object.assign(top, { legs: flat }); }
  else if (o.iso) { Object.assign(bot, { pelvis: [-10, 80], trunk: 76 }); Object.assign(top, { pelvis: [-8, 82], trunk: 78 }); }
  else if (o.stagger) { const legs = [Object.assign(_mFeet(20, 10), { toeOut: 20 }), Object.assign(_mFeet(20, -10), { toeOut: 20 })]; Object.assign(bot, { legs }); Object.assign(top, { legs }); }
  const arms = (b) => eq === 'barbell' ? (o.hatfield ? { to: [44, 105, 28], pole: [-0.3, -1, 0.5] } : o.ssb ? { to: [20, -2, -4], rel: true, pole: [0, -1, 0.6] } : oh ? { grip: 52, pole: [0, -1, 1] } : front ? { grip: 27, pole: [1, -0.5, 0.2] } : zer ? { grip: 18, pole: [-0.2, -1, 0.6] } : { grip: 40, pole: [-0.6, -1, 0.3] })
    : o.shoulder ? [{ to: [-2, 16, 4], rel: true, pole: [0, -1, 0.6] }, { to: [12, 12, -30], rel: true, pole: [0, -1, 0.2] }]
    : eq === 'kettlebell' ? (oh ? (o.dbl ? { f: 176, a: 12, e: 3 } : [{ f: 176, a: 12, e: 3 }, { f: 0, a: 22, e: 10 }]) : o.krack ? { to: [12, -4, -6], rel: true, pole: [0, -1, 0.2] } : { to: [15, -13, -12.5], rel: true, pole: [0, -1, 0.8] }) : eq === 'dumbbell' ? { f: 0, a: 9, e: 5 }
    : o.straddle ? (b ? [{ to: [14, 50, 1.5], pole: [-0.4, -1, 0.5] }, { to: [-14, 50, 1.5], pole: [0.4, -1, 0.5] }] : [{ to: [14, 80, 1.5], pole: [-0.4, -1, 0.5] }, { to: [-14, 80, 1.5], pole: [0.4, -1, 0.5] }])
    : o.garland ? { to: [16, -16, -17], rel: true, pole: [0, -0.2, 1] } : o.hindu ? (b ? { f: 95, a: 6, e: 4 } : { f: -40, a: 8, e: 10 }) : o.bandsq ? { to: [8, -4, 2], rel: true, pole: [0, -1, 0.4] } : o.cablesq ? { f: 75, a: 6, e: 6 }
    : o.chair ? { f: 168, a: 8, e: 4 } : o.prisoner ? ((tr) => { const u = [Math.cos(tr * Math.PI / 180), Math.sin(tr * Math.PI / 180)]; return { to: [22 * u[0] - 6 * u[1], 22 * u[1] + 6 * u[0], -8], rel: true, pole: [0, 0.4, 1] }; })(b ? bot.trunk : top.trunk) : o.stance === 'goddess' ? { f: 90, a: 80, e: 90, hint: [0, 1, 0] } : (b ? { f: 82, a: 6, e: 12 } : { f: 18, a: 8, e: 14 });
  const bar = eq === 'barbell' ? (oh ? { barS: [0, 60] } : front ? { barS: [9, 1] } : zer ? { barS: [13, -31] } : { barS: [-5, 3] }) : {};
  const sm = { quads: 1, glutes: 0.9, adductors: 0.6, erectors: 0.7, abs: 0.6, hams: 0.4 };
  if (o.duck) { const F = (x, y, fd) => ({ to: [x, y, 18], pole: [1, 0.5, 0.4], fdir: fd, toeOut: 20 }), d = l => ({ pelvis: [-10, 40], trunk: 70, arms: { f: 70, a: 10, e: 30 }, look: 10, legs: l });   // in place, like the carries
    return Object.assign({ zs: 18, keys: [[0, d([F(16, RS.ankleY), F(-16, 13, -30)])], [0.25, d([F(2, RS.ankleY), F(4, 22, 0)])], [0.5, d([F(-16, 13, -30), F(16, RS.ankleY)])], [0.75, d([F(4, 22, 0), F(2, RS.ankleY)])], [1, d([F(16, RS.ankleY), F(-16, 13, -30)])]], equip: 'none', noPath: true, track: 'hip' },
      _mSeq([['Step', 0.6, 0, 0.5, { quads: 1, glutes: 0.8, calves: 0.4 }, 'Stay low and step one foot forward.'], ['Step', 0.6, 0.5, 1, { quads: 1, glutes: 0.8, calves: 0.4 }, 'Then the other; the hips never rise.']], [0, 1])); }
  const K2 = [[0, Object.assign(bot, bar, { arms: arms(true) })], [1, Object.assign(top, bar, { arms: arms(false) })]];
  if (o.quarter) return Object.assign({ zs: 20, keys: K2, equip: eq, load: _mLoad(eq, [25, 20], 20), dbAxis: 'x', kbOne: eq === 'kettlebell', kbUp: false, track: eq === 'barbell' ? null : 'hip' },
    _mSeq(o.quarter === 'half' ? [['Descend', 2.0, 1, 0, sm, 'All the way down, under control.'], ['Halfway up', 1.0, 0, 0.5, sm, 'Come halfway up, through the hardest part.'], ['Back down', 1.0, 0.5, 0, sm, 'Sink back into the hole.'], ['Drive up', 1.4, 0, 1, sm, 'Now stand all the way up: that is one rep and a half.']]   /* feat 749 — 1.5 reps */
      : [['Descend', 2.0, 1, 0, sm, 'All the way down, under control.'], ['A quarter up', 0.8, 0, 0.3, sm, 'Come a quarter of the way up.'], ['Back down', 0.8, 0.3, 0, sm, 'Sink back into the hole.'], ['Drive up', 1.4, 0, 1, sm, 'Now stand all the way up: that is one rep.']], [1, 3]));
  const camber = o.camber && eq === 'barbell' ? 34 : 0;   // feat 749 — the cambered bar's ends hang 34 cm below the hands
  const fixed = o.box ? [['box', -54, -14, 0, 44, -24, 24, 'wood']]
    : o.heels ? [1, -1].reduce((r, sd) => r.concat([['box', -10, 5, 0, o.heels === 'cyclist' ? 6 : 4, sd * zf - 7, sd * zf + 7, 'wood']], o.heels === 'slant' ? [['box', 5, 20, 0, 2, sd * zf - 7, sd * zf + 7, 'wood']] : []), [])
    : o.pins ? rsProp.uprights(-14, 190, 58).concat(rsProp.uprights(26, 190, 58), [1, -1].map(sd => ['cap', [-24, 92, sd * 52], [36, 92, sd * 52], 1.6, 1.6, 'steel']))
    : o.hatfield ? rsProp.uprights(48, 190, 30) : o.iso ? rsProp.uprights(-2, 200, 58).concat([1, -1].map(sd => ['cap', [-22, 138.5, sd * 52], [18, 138.5, sd * 52], 1.6, 1.6, 'steel'])) : null;
  const dyn = J => { const X = J.xf || (q => q), out = [];
    if (o.ssb) { const b = J.bar3; out.push(['cap', [b[0], b[1], 14], J.arms[0].grip, 1.6, 1.6, 'steel'], ['cap', [b[0], b[1], -14], J.arms[1].grip, 1.6, 1.6, 'steel']); }
    if (o.straddle) { const a = J.arms[0].grip, c = J.arms[1].grip, mm = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; out.push(['cap', [mm[0] - 100, mm[1], 0], [mm[0] + 100, mm[1], 0], 1.4, 1.4, 'steel'], ['disc', [mm[0] + 78, mm[1], 0], 22.5, 'x', 'p20', 5], ['disc', [mm[0] - 78, mm[1], 0], 22.5, 'x', 'p20', 5]); }
    if (o.belt) { const h = X([J.hip[0] + 10, J.hip[1] - 4, 0]); out.push(['cap', X([J.hip[0] + 9, J.hip[1], -16]), X([J.hip[0] + 9, J.hip[1], 16]), 2.4, 2.4, 'band'], ['cap', h, [h[0], h[1] - 40, 0], 0.8, 0.8, 'steel'], ['disc', [h[0], h[1] - 46, 0], 22.5, 'z', 'p20', 5]);
      [1, -1].forEach(sd => out.push(['box', -16, 22, 0, 26, sd > 0 ? 12 : -32, sd > 0 ? 32 : -12, 'wood'])); }
    if (o.spanish) { J.legs.forEach(l => out.push(['cap', l.knee, [86, 46, l.knee[2] * 1.4], 1.6, 1.6, 'band'])); out.push(['cap', [90, 0, 0], [90, 130, 0], 4, 4, 'machine'], ['cap', [90, 46, -24], [90, 46, 24], 2, 2, 'machine']); }
    if (o.bandsq) J.arms.forEach((a, i) => { const l = J.legs[i]; out.push(['cap', [l.ankle[0] + 4, 3, l.ankle[2]], [a.sh[0], a.sh[1] + 3, a.sh[2]], 1.1, 1.1, 'band']); });
    return out; };
  const sqProps = o.kneel ? rsProp.mat(-70, 30) : (o.ssb || o.straddle || o.belt || o.spanish || o.bandsq) ? (J => (fixed || []).concat(dyn(J))) : fixed;
  /* feat 743 — a kettlebell squat holds its bell(s) where it says: overhead (one, the free arm out to the side, or dbl: two),
     racked at both shoulders (krack), the bell upside down at the chest (bu), or a sandbag on one shoulder (shoulder). */
  const kOne = eq === 'kettlebell' && !oh && !o.krack && !o.shoulder;
  return _mSpec({ keys: K2, equip: eq, load: _mLoad(eq, [25, 20], 20), zs: zf, dbAxis: 'x', kbOne: kOne, kbUp: false, uni: eq === 'kettlebell' && oh && !o.dbl, kbHold: o.krack ? ['rack', 'rack'] : oh ? ['up', 'up'] : o.bu ? ['up'] : null,
    gearAt: o.shoulder ? (J => [J.arms[0].sh[0] - 2, J.arms[0].sh[1] + 10, J.arms[0].sh[2] + 3]) : undefined, gearAxis: o.shoulder ? 'x' : undefined, rise: o.belt ? 26 : 0, lineFrom: o.cablesq ? [120, 14, 0] : undefined,
    cam: oh ? { k: 0.72 } : null, track: eq === 'barbell' ? null : 'hip', props: sqProps, holdAt: 'bottom', camber: camber || undefined },
    Object.assign(o.pins ? { start: 'bottom' } : {}, { t: [2.0, 0.3, 1.4, 0.6], m: sm, lab: ['Descend', 'In the hole', 'Drive up', 'Stand'],
      cue: ['Break at the hips and knees together. Knees track over the toes; chest stays proud.', 'Hip crease just below the knee. Stay tight: no relaxing at the bottom.', 'Drive the floor away and lead with the chest: hips and shoulders rise together.', 'Stand tall, squeeze the glutes, breathe and re-brace.'] }));
};

// ---- bench press (flat, incline, decline; bar or dumbbells) ----
RS_MOTIONS['bench-press'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell'], 'barbell'); const inc = +o.angle || (o.tilt > 12 ? 30 : o.tilt > 0 ? 18 : o.tilt < 0 ? -14 : 0), R = Math.PI / 180, th = 177 - inc, fl = !!o.floor,   /* feat 656 — the catalogue says tilt (the flat figure's word): an incline or a decline bench */ pel = fl ? [20, 11] : inc > 0 ? [16, 52] : [20, 51 + (inc < 0 ? 8 : 0)];
  const up = [Math.cos(th * R), Math.sin(th * R)], cf = [up[1], -up[0]], sh = [pel[0] + up[0] * RS.trunk, pel[1] + up[1] * RS.trunk], wide = eq === 'barbell' ? (o.swiss ? 24 : 40) : 30;   // feat 743 — swiss: the bar's neutral handles, closer
  const reach = Math.sqrt(RS.arm ** 2 - (wide - 8 - RS.shHalf) ** 2), low = fl ? 30 : o.stopShort ? 20 : o.boards ? 23 : o.pins ? 18 : 14, bot = [sh[0] + cf[0] * low - up[0] * 9, sh[1] + cf[1] * low - up[1] * 9], topB = [sh[0], sh[1] + reach];
  /* feat 743 — boards: two boards on the chest, the bar stopping on them. pins: the bar resting on a rack's safety pins
     just off the chest (the pin press; the dead bench starts there). rband: bands hanging from the top of the rack to the
     bar's ends. fat: thick grips. */
  const benchX = J => { const b = J.bar3, out = [];
    if (o.boards) out.push(['box', bot[0] - 15, bot[0] + 15, bot[1] - 11, bot[1] - 1.6, -7, 7, 'wood']);
    if (o.pins) out.push(...[1, -1].map(sd => ['cap', [bot[0] - 26, bot[1] - 3, sd * 52], [bot[0] + 26, bot[1] - 3, sd * 52], 1.6, 1.6, 'steel']), ...rsProp.uprights(bot[0] + 26, 150, 58));
    if (o.rband) { out.push(...rsProp.uprights(bot[0] + 12, 205, 60)); [1, -1].forEach(sd => out.push(['cap', [b[0], 200, sd * 56], [b[0], b[1], sd * 56], 1.2, 1.2, 'band'])); }
    if (o.fat) [1, -1].forEach(sd => out.push(['cap', [b[0], b[1], sd * wide - 6], [b[0], b[1], sd * wide + 6], 3.1, 3.1, 'iron']));
    return out; };
  const legs = o.legsUp ? { f: 92, a: 3, k: 4, hint: [0, 1, 0] } : fl ? { to: [pel[0] + 42, RS.ankleY, 14], pole: [0, 1, 0.2] } : { to: [pel[0] + 40, RS.ankleY, 24], pole: [0.4, 1, 0.3] }, body = { pelvis: pel, trunk: th, legs, look: 0 };
  return _mSpec({ keys: [[0, Object.assign({}, body, { bar: bot, arms: { grip: wide, pole: [0.5, -0.7, 1] } })], [1, Object.assign({}, body, { bar: topB, arms: { grip: wide - 8, pole: [0.5, -0.7, 1] } })]],
    equip: eq, load: _mLoad(eq, [25, 15], 30), dbAxis: 'z', kbUp: true,
    props: ((base) => (o.boards || o.pins || o.rband || o.fat) ? (J => base.concat(benchX(J))) : base)(fl ? rsProp.mat(sh[0] - 40, pel[0] + 80) : inc > 0 ? rsProp.incline(pel[0] - 6, pel[0] + 24, 46, inc + 3, 84) : inc < 0 ? rsProp.incline(pel[0] + 8, pel[0] + 30, pel[1] - 6, inc, 96).concat([['cap', [pel[0] + 38, pel[1] + 6, -14], [pel[0] + 38, pel[1] + 6, 14], 4, 4, 'pad'], ['cap', [pel[0] + 30, pel[1] - 8, 0], [pel[0] + 38, pel[1] + 6, 0], 2.2, 2.2, 'machine']], eq === 'barbell' ? rsProp.uprights(sh[0] - 12, 96) : []) : rsProp.bench(sh[0] - 30, pel[0] + 18, 45).concat(eq === 'barbell' ? rsProp.uprights(sh[0] - 12, 104) : [])) },   // feat 660 — a decline bench slopes head-down and has a roller to hook the legs over
    Object.assign(o.pins ? { start: 'bottom' } : {}, { t: [2.0, 0.4, 1.2, 0.5], m: { pecs: 1, triceps: 0.8, delts: 0.7, lats: 0.3 }, lab: ['Lower', 'Touch', 'Press', 'Lockout'],
      cue: ['Pull the bar down to the lower chest: elbows about 45° from the ribs, shoulder blades pinned back and down.', 'Light touch, no bounce. Whole body tight, feet driving into the floor.', 'Press up and slightly back toward the face. Leg drive through the floor; blades stay pinned.', 'Lock out over the shoulders without shrugging them off the bench.'] }));
};

// ---- overhead press ----
RS_MOTIONS['vertical-press'] = (eq, o) => {   // feat 689 — cable and band presses keep their cable or band
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell'); const seat = !!o.seat, db = eq !== 'barbell';
  const body = o.floor ? { pelvis: [-2, 12], trunk: 91, legs: { to: [84, RS.ankleY + 1, 16], pole: [0, 1, 0.2] } }   // feat 690 — the Z-press: sat on the floor, legs long, no back support
    : seat ? { pelvis: [-2, 56], trunk: 91, legs: { to: [40, RS.ankleY, 16], pole: [0.3, 1, 0.2] } } : { pelvis: [-1, RS_HIP - 0.4], trunk: 91, legs: _mFeet(14) };
  const reach = Math.sqrt(RS.arm ** 2 - (db ? 3 : 9) ** 2);
  /* feat 741 — behind: the bar lowered behind the neck. arnold: the dumbbells start in front of the face, elbows in front
     and close (palms toward you), and open out on the way up. push: the push press, a dip of the knees and a drive of the
     legs that starts the weight moving, the arms finishing it. bradford: from in front of the head to behind it and back,
     just clearing the head each way. seesaw: one bell up while the other comes down. iso: pressing into a bar fixed on
     the rack's pins at forehead height. */
  const rk = o.behind ? [-10, 4] : o.arnold ? [10, 2] : db ? [3, 2] : [9, -3], ra = o.arnold ? { grip: 13, pole: [1, -0.5, 0.15] } : { grip: db ? 34 : 29, pole: o.behind ? [-0.2, -1, 0.9] : db ? [0.3, -1, 0.9] : [0.7, -1, 0.4] }, ta = { grip: db ? 22 : 29, pole: [0.5, -1, 0.9] };
  const K0 = Object.assign({}, body, { barS: rk, arms: ra }), K1 = Object.assign({}, body, { trunk: 90, barS: [0, reach], arms: ta, look: 0 }), pm = { delts: 1, triceps: 0.8, traps: 0.6, abs: 0.5, pecs: 0.3 };
  const common = { equip: eq, seated: true, load: _mLoad(eq, [15, 10], 22), dbAxis: 'z', kbUp: true, cam: { k: 0.72 }, lineFrom: eq === 'band' ? [0, 2, 0] : eq === 'cable' ? [-30, 14, 0] : undefined, lineSplit: eq === 'cable' || eq === 'band',
    props: (o.floor ? rsProp.mat(-50, 110) : seat ? rsProp.seat(-16, 18, 50, { h: 62 }) : []).concat(eq === 'cable' ? rsProp.tower(-34, 60) : []) };
  if (o.push && !seat && !o.floor) { const dip = Object.assign({}, K0, { pelvis: [body.pelvis[0] - 2, body.pelvis[1] - 9], trunk: 89 }), drive = Object.assign({}, K1, { barS: [1, 30], arms: { grip: ta.grip, pole: [0.6, -1, 0.7] } });
    return Object.assign({ zs: 14, keys: [[0, K0], [0.2, dip], [0.42, drive], [1, K1]] }, common, _mSeq([['Dip', 0.35, 0, 0.2, Object.assign({ quads: 0.7, glutes: 0.5 }, pm), 'Dip a few inches straight down, the knees out, the trunk upright.'], ['Drive', 0.25, 0.2, 0.42, Object.assign({ quads: 1, glutes: 0.9, calves: 0.6 }, pm), 'Drive hard through the legs: the weight leaves the shoulders.'],
      ['Press', 0.4, 0.42, 1, pm, 'The arms finish the press to lockout.'], ['Lower', 1.4, 1, 0, pm, 'Bring it back down to the shoulders, absorbing it with soft knees.']], [1, 2])); }
  if (o.bradford) { const fr = Object.assign({}, K1, { barS: [9, 16], arms: { grip: 29, pole: [0.6, -1, 0.6] } }), top = Object.assign({}, K1, { barS: [0, 30] }), bk = Object.assign({}, K1, { barS: [-10, 10], arms: { grip: 29, pole: [-0.2, -1, 0.9] } });
    return Object.assign({ zs: 14, keys: [[0, fr], [0.25, top], [0.5, bk], [0.75, top], [1, fr]] }, common, _mSeq([['Over to the back', 0.9, 0, 0.5, pm, 'Press just high enough to clear the head and lower it behind the neck.'], ['Over to the front', 0.9, 0.5, 1, pm, 'Back over the head to the front: never locking out, never resting.']], [0, 1])); }
  if (o.seesaw) { const up = { to: [0, 65, 3], rel: true, pole: [0.3, -1, 0.9] }, dn = { to: [9, -4, -4], rel: true, pole: [0.3, -1, 0.9] };
    return Object.assign({ zs: 14, keys: [[0, Object.assign({}, body, { arms: [up, dn] })], [1, Object.assign({}, body, { arms: [dn, up] })]] }, common, { kbHold: ['up', 'up'] },
      _mSeq([['See', 1.3, 0, 1, pm, 'Press one bell up as the other comes down; the trunk stays still.'], ['Saw', 1.3, 1, 0, pm, 'Swap: the low one up, the high one down.']], [0, 1])); }
  if (o.iso) return _mSpec(Object.assign({ keys: [[0, Object.assign({}, K1, { barS: [3, 20], arms: { grip: 29, pole: [0.7, -1, 0.5] } })], [1, Object.assign({}, K1, { barS: [3, 22], arms: { grip: 29, pole: [0.7, -1, 0.5] } })]] }, common, { props: rsProp.uprights(-6, 220, 58).concat(rsProp.uprights(24, 220, 58), [1, -1].map(sd => ['cap', [-14, 172, sd * 52], [32, 172, sd * 52], 1.6, 1.6, 'steel'])) }),
    { start: 'bottom', t: [1.0, 0.5, 1.0, 8], m: pm, lab: ['Ease off', 'Set', 'Push', 'Hold'], cue: ['Ease off the pins.', 'The bar just under the pins at forehead height.', 'Press up into the pins as hard as you can.', 'Hold the push; nothing moves.'] });
  return _mSpec({ keys: [[0, K0], [1, K1]],
    equip: eq, seated: true, load: _mLoad(eq, [15, 10], 22), dbAxis: 'z', kbUp: true, cam: { k: 0.72 }, lineFrom: eq === 'band' ? [0, 2, 0] : eq === 'cable' ? [-30, 14, 0] : undefined, lineSplit: eq === 'cable' || eq === 'band',
    props: (o.floor ? rsProp.mat(-50, 110) : seat ? rsProp.seat(-16, 18, 50, { h: 62 }) : []).concat(eq === 'cable' ? rsProp.tower(-34, 60) : []) },
    { start: 'bottom', t: [1.8, 0.5, 1.3, 0.5], m: { delts: 1, triceps: 0.8, traps: 0.6, abs: 0.5, pecs: 0.3 }, lab: ['Lower', 'Rack', 'Press', 'Overhead'],
      cue: ['Pull the weight back down to the collarbone under control, elbows slightly forward.', 'Squeeze the glutes and abs so the ribs stay down. Forearms vertical, wrists over elbows.', 'Press straight up: head back out of the way, then through as the weight passes the forehead.', 'Finish over the mid-foot with the biceps by the ears; a small shrug up.'] });
};

// ---- bent-over row ----
RS_MOTIONS['row'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable', 'band'], 'barbell');
  /* feat 737 — seal: face down on a high bench, the bar hanging below the end of it from straight arms and pulled up to
     its underside; the legs lie along the bench. */
  if (o.seal) { const H = 86, pl = [-30, H + 10], sh0 = [pl[0] + RS.trunk, pl[1]], zg = 30, hg = [sh0[0], sh0[1] - Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2)];
    const bd = { pelvis: pl, trunk: 0, legs: { to: [pl[0] - 86, pl[1] - 4, 9], pole: [0, -1, 0.1], fdir: -150 }, look: -24 };
    return _mSpec({ keys: [[0, Object.assign({}, bd, { bar: hg, arms: { grip: zg, pole: [-1, 0.4, 0.6] } })], [1, Object.assign({}, bd, { bar: [sh0[0] + 2, H - 8], arms: { grip: zg, pole: [-1, 0.5, 0.6] } })]], equip: eq, load: _mLoad(eq, [20, 10], 20), dbAxis: 'x', zs: 9, props: rsProp.bench(-132, 4, H, 14) },
      { start: 'bottom', t: [2.0, 0.4, 1.1, 0.6], m: { lats: 1, traps: 0.9, biceps: 0.6, delts: 0.6, forearms: 0.5 }, lab: ['Lower', 'Hang', 'Pull', 'Squeeze'],
        cue: ['Lower the bar all the way to straight arms.', 'Face down on the bench, chest just past its end, the bar hanging below.', 'Pull the bar up to the underside of the bench; the chest stays down.', 'Squeeze the blades together; nothing else moves.'] }); }
  /* feat 737 — pendlay: the trunk near level and the bar back on the floor every rep, pulled explosively (deficit: from a
     block, so it starts lower). holdTop: a five-second squeeze at the top (the batwing row). */
  const R = Math.PI / 180, pend = !!o.pendlay, th = o.recline ? 42 : o.upright ? 48 : pend ? 8 : 24, pel = o.recline ? [-40, 70] : o.upright ? [-26, 88] : pend ? [-38, o.deficit ? 74 : 82] : [-36, 82];   // feat 708 — recline: chest down on an incline bench
  const up = [Math.cos(th * R), Math.sin(th * R)], cf = [up[1], -up[0]], sh = [pel[0] + up[0] * RS.trunk, pel[1] + up[1] * RS.trunk], zg = eq === 'barbell' ? 30 : 22;
  const hang = [sh[0], sh[1] - Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2)], topB = [sh[0] - up[0] * 27 + cf[0] * 13, sh[1] - up[1] * 27 + cf[1] * 13];
  const body = { pelvis: pel, trunk: th, legs: o.recline ? { to: [pel[0] - 58, RS.ankleY, 14], pole: [1, 0.2, 0.3] } : _mFeet(14) };   // recline: the legs reach back to the floor behind the bench
  return _mSpec({ keys: [[0, Object.assign({}, body, { bar: hang, arms: { grip: zg, pole: [-1, 0.4, 0.6] } })], [1, Object.assign({}, body, { bar: topB, arms: { grip: zg, pole: [-1, 0.5, 0.6] } })]],
    equip: eq, load: _mLoad(eq, [25, 10], 28), dbAxis: 'x', zs: 14, lineFrom: eq === 'band' ? [0, 2, 0] : [96, 14, 0],
    props: eq === 'cable' ? rsProp.tower(100, 60) : null },   // feat 737 — a deficit Pendlay stands on the generic 8 cm block (rsApplyMods), the hips 8 lower so the bar still starts on the floor
    { start: 'bottom', t: pend ? [0.8, 0.5, 0.5, 0.3] : o.holdTop ? [2.0, 0.4, 1.1, 5] : [2.0, 0.4, 1.1, 0.6], m: { lats: 1, traps: 0.8, biceps: 0.7, delts: 0.5, erectors: 0.6, forearms: 0.6, hams: 0.3 }, lab: pend ? ['Return', 'Floor', 'Pull', 'Top'] : ['Lower', 'Hang', 'Pull', o.holdTop ? 'Hold' : 'Squeeze'],
      cue: ['Let the shoulder blades spread as the arms reach long. The trunk angle does not change.', 'Hinge until the trunk is near flat: back long, ribs down, arms hanging.', 'Lead with the elbows: pull to the lower ribs and squeeze the blades together.', 'Hold the squeeze with the elbows past the ribs. No heave from the hips.'] });
};

// ---- pull-up / chin-up ----
RS_MOTIONS['pull-up'] = (eq, o) => {
  const zg = o.grip ? 34 * (+o.grip) : (o.chin || o.neutral || o.sternum) ? 24 : o.mixed ? 29 : (o.typewriter || o.around) ? 46 : 34, by = 228, legs = { f: 10, a: 3, k: 28 };   // feat 748 — chin-ups and neutral handles shoulder-width, the typewriter and around-the-world wide
  const hangY = by - Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2);
  if (o.mu) {   /* feat 695 — THE MUSCLE-UP: pull to the chest, turn the wrists over and lean the chest over the bar, then press out to straight arms on top */
    const K = [[0, [0, hangY - RS.trunk], 90, legs, [0.2, -1, 0.8], -8], [0.38, [9, by - 11 - RS.trunk * Math.sin(101 * Math.PI / 180)], 101, { f: 30, a: 3, k: 40 }, [-0.4, -1, 0.7], -14], [0.62, [10, by - 34], 64, { f: 34, a: 3, k: 50 }, [-1, -0.3, 0.5], 10], [1, [-1, by + 12], 84, { f: 8, a: 3, k: 20 }, [-1, 0.2, 0.4], 0]];
    return Object.assign({ zs: 12, keys: K.map(k => [k[0], { pelvis: k[1], trunk: k[2], legs: k[3], bar: [0, by], arms: { grip: zg, pole: k[4] }, look: k[5] }]), equip: 'none', track: 'head', cam: { k: 0.62, dy: 40 }, props: rsProp.highbar(0, by, 64) },
      _mSeq(o.neg ? [['Lower', 2.0, 1, 0.62, { triceps: 0.9, pecs: 0.7, delts: 0.6 }, 'From straight arms on top of the bar, lower slowly into the dip.'], ['Through', 2.0, 0.62, 0.38, { lats: 0.9, pecs: 0.6, biceps: 0.6 }, 'Ease back through the transition, the chest sliding back off the bar.'],   /* feat 748 — neg: only the way down, slowly */
        ['Down', 3.0, 0.38, 0, { lats: 1, biceps: 0.8 }, 'Keep lowering, slowly, all the way to a dead hang.'], ['Back up', 1.2, 0, 1, { lats: 0.5, triceps: 0.5 }, 'Jump or climb back up to the top support.']] : [['Pull', 0.7, 0, 0.38, { lats: 1, biceps: 0.8, abs: 0.6 }, 'A hard, high pull: the bar to the chest, not the chin.'], ['Turn over', 0.35, 0.38, 0.62, { lats: 0.8, pecs: 0.6, triceps: 0.6 }, 'Snap the wrists over and throw the chest over the bar.'],
        ['Press out', 0.6, 0.62, 1, { triceps: 1, pecs: 0.7, delts: 0.6 }, 'Press out of the dip to straight arms on top of the bar.'], ['Lower', 1.6, 1, 0, { lats: 0.6, triceps: 0.5 }, 'Lower back through the dip and down to a hang, under control.']], o.neg ? [0, 1, 2] : [1, 2]));
  }
  /* feat 729 — lsit: the legs held straight out level. scap: arms straight, only the shoulder blades pull the body up a
     few cm. hang: the flexed-arm hang, held at the top. ctb: chest to bar, a higher finish. */
  if (o.scap || o.hang) { const top = { pelvis: [9, by - 11 - RS.trunk * Math.sin(101 * Math.PI / 180)], trunk: 101, legs: { f: 16, a: 3, k: 34 }, bar: [0, by], arms: { grip: zg, pole: [-0.4, -1, 0.7] }, look: -14 };
    if (o.hang) return _mSpec({ keys: [[0, Object.assign({}, top, { pelvis: [8, top.pelvis[1] - 4] })], [1, top]], equip: 'none', track: 'head', cam: { k: 0.74 }, props: rsProp.highbar(0, by, 64) },
      { start: 'bottom', t: [1.0, 0.5, 1.0, 20], m: { lats: 0.9, biceps: 1, forearms: 0.9, traps: 0.5, abs: 0.4 }, lab: ['Lower', 'Set', 'Up', 'Hold'],
        cue: ['Lower down slowly when you can no longer hold.', 'Jump or step up so the chin is over the bar.', 'Elbows bent tight, chest to the bar.', 'Hold the chin over the bar, shoulders down away from the ears.'] });
    return _mSpec({ keys: [[0, { pelvis: [0, hangY - RS.trunk], trunk: 90, legs, bar: [0, by], arms: { grip: zg, pole: [0.2, -1, 0.8] }, look: -8 }], [1, { pelvis: [1, hangY - RS.trunk + 6], trunk: 92, legs, bar: [0, by], arms: { grip: zg, pole: [0.2, -1, 0.8] }, look: -10 }]], equip: 'none', track: 'head', cam: { k: 0.74 }, props: rsProp.highbar(0, by, 64) },
      { start: 'bottom', t: [1.2, 0.5, 0.8, 1.0], m: { lats: 0.8, traps: 1, forearms: 0.7 }, lab: ['Relax', 'Hang', 'Depress', 'Hold'],
        cue: ['Let the shoulders rise up to the ears.', 'Dead hang, arms straight.', 'Pull the shoulder blades down and back; the arms stay straight and the body rises a little.', 'Hold, chest up, then relax down.'] }); }
  if (o.lsit) legs.f = 92, legs.k = 2;
  /* feat 742 — commando: the bar runs front to back, the hands staggered along it, and the head comes up beside it,
     one side and then the other. towel: two towels over the bar, the hands on them 26 cm below it (so the body hangs and
     finishes lower). weighted: a dip belt, a plate hanging between the thighs. band: a band looped over the bar and under
     one knee. fat: thick grips on the bar. */
  if (o.commando) { const A = [{ to: [7, by, -1], pole: [0.3, -1, 0.6] }, { to: [-7, by, -1], pole: [-0.3, -1, 0.6] }], hang = { pelvis: [0, by - 63 - RS.trunk], pz: 0, trunk: 90, legs, arms: A, look: -8 };
    const top = z => ({ pelvis: [2, by - 11 - RS.trunk * Math.sin(97 * Math.PI / 180)], pz: z, trunk: 97, legs: { f: 16, a: 3, k: 34 }, arms: A, look: -10 }), pm = { lats: 1, biceps: 0.9, obliques: 0.5, forearms: 0.8, abs: 0.5 };
    return Object.assign({ zs: 12, keys: [[0, hang], [0.5, top(14)], [1, top(-14)]], equip: 'none', track: 'head', cam: { k: 0.74 }, view0: 'front',
      props: [['cap', [-64, by, 0], [64, by, 0], 1.7, 1.7, 'steel'], ['cap', [-66, 0, 0], [-66, by, 0], 3, 3, 'machine'], ['cap', [66, 0, 0], [66, by, 0], 3, 3, 'machine']] },
      _mSeq([['Pull', 1.2, 0, 0.5, pm, 'Pull the head up beside the bar on one side.'], ['Lower', 1.8, 0.5, 0, pm, 'Lower to a dead hang.'], ['Pull', 1.2, 0, 1, pm, 'Up again, the head on the other side.'], ['Lower', 1.8, 1, 0, pm, 'Down under control.']], [0, 2])); }
  const ty = o.towel ? -26 : o.board ? -1.5 : 0, zgT = o.towel ? 22 : zg, hangT = o.towel ? by - Math.sqrt(RS.arm ** 2 - (zgT - RS.shHalf) ** 2) + 1 : o.board ? hangY + 0.6 : hangY;   /* feat 748 — the board's lip puts the hands 4 cm forward: the body hangs a touch higher to reach */
  const pullProps = J => { const out = [], h = J.hip, k = J.legs[0].knee;
    if (o.towel) J.arms.forEach(a => out.push(['cap', [a.grip[0], by + 1, a.grip[2]], [a.grip[0], a.grip[1] - 3, a.grip[2]], 2.6, 2.2, 'canvas']));
    if (o.weighted) out.push(['cap', [h[0] + 8, h[1], -16], [h[0] + 8, h[1], 16], 2.4, 2.4, 'band'], ['cap', [h[0] + 10, h[1] - 4, 0], [h[0] + 10, h[1] - 34, 0], 0.8, 0.8, 'steel'], ['disc', [h[0] + 10, h[1] - 40, 0], 16, 'z', 'p20', 4]);
    if (o.band) out.push(['cap', [0, by, 6], [k[0] - 2, k[1] - 5, k[2] + 3], 1.3, 1.3, 'loop'], ['cap', [0, by, -6], [k[0] - 2, k[1] - 5, k[2] - 3], 1.3, 1.3, 'loop']);
    if (o.fat) [1, -1].forEach(sd => out.push(['cap', [0, by, sd * zg - 6], [0, by, sd * zg + 6], 3.1, 3.1, 'iron']));
    return out; };
  const kn = o.assist ? { f: 4, a: 3, k: 92, hint: [-1, 0, 0] } : null;   // feat 708 — assist: kneeling on the machine's pad, which rises with the body
  const ct = o.ctb ? 9 : 0;   // feat 729 — chest to bar: the pull finishes 9 cm higher, leaning back more
  /* feat 748 — chin: palms toward you, hands shoulder-width, the elbows coming down in front. neutral: palms facing, on
     parallel handles under the frame. mixed: one hand over, one under. typewriter: at the top, slide across to one hand
     and then the other. around: up one side, over the top, down the other. sternum: a chin-up leaning back until the lower
     chest touches the bar. gorilla: the knees come up to the chest as you pull. mid: held with the elbows at 90 degrees.
     kip: the swing, arch and hollow, that throws the chin over the bar. explode: a fast pull. clap: let go at the top and
     clap. board: a hangboard on a wall instead of a bar; repeat: its seven seconds on, three off. */
  const R = Math.PI / 180, bx = o.board ? 4 : 0, pB = (o.chin || o.sternum) ? [0.5, -1, 0.4] : o.neutral ? [0.4, -1, 0.5] : [0.2, -1, 0.8], pT = (o.chin || o.sternum) ? [0.7, -1, 0.35] : o.neutral ? [0.5, -1, 0.5] : [-0.4, -1, 0.7];
  const AR = (p, q) => o.mixed ? [{ grip: zgT, dx: bx, dy: ty, pole: p }, { grip: zgT, dx: bx, dy: ty, pole: q }] : { grip: zgT, dx: bx, dy: ty, pole: p };
  const HANG = { pelvis: [0, hangT - RS.trunk + ty], trunk: 90, legs: kn || legs, bar: [0, by], arms: AR(pB, [0.5, -1, 0.4]), look: -8 };
  const TOP = { pelvis: [9 + ct * 0.6, by - 11 + ct + ty - RS.trunk * Math.sin(101 * R)], trunk: 101 + ct * 0.6, legs: kn || (o.lsit ? legs : { f: 16, a: 3, k: 34 }), bar: [0, by], arms: AR(pT, [0.7, -1, 0.35]), look: -14 };
  const barP = o.board ? [['box', 3, 17, by - 1.5, by + 13, -34, 34, 'wood'], ['box', 17, 22, 110, 290, -72, 72, 'wall']]
    : o.neutral ? rsProp.highbar(0, by + 10, 64).concat(...[1, -1].map(sd => [['cap', [-10, by, sd * 24], [10, by, sd * 24], 1.6, 1.6, 'steel'], ['cap', [-10, by, sd * 24], [-10, by + 10, sd * 24], 1.3, 1.3, 'steel'], ['cap', [10, by, sd * 24], [10, by + 10, sd * 24], 1.3, 1.3, 'steel']])) : rsProp.highbar(0, by, 64);
  const pm8 = { lats: 1, biceps: 0.8, traps: 0.5, obliques: 0.4, forearms: 0.7 };
  if (o.typewriter || o.around) { const T0 = (z, dy) => Object.assign({}, TOP, { pz: z, pelvis: [TOP.pelvis[0], TOP.pelvis[1] + (dy || 0)] }), MID = z => Object.assign({}, HANG, { pelvis: [(HANG.pelvis[0] + TOP.pelvis[0]) / 2, (HANG.pelvis[1] + TOP.pelvis[1]) / 2], trunk: 96, legs: { f: 13, a: 3, k: 31 }, arms: AR([-0.1, -1, 0.75]), pz: z, look: -11 });
    if (o.typewriter) return Object.assign({ zs: 12, keys: [[0, HANG], [0.25, T0(0)], [0.4, T0(26)], [0.55, T0(0)], [0.7, T0(-26)], [0.85, T0(0)], [1, HANG]], equip: 'none', track: 'head', cam: { k: 0.74 }, view0: 'front', props: barP },
      _mSeq([['Pull', 1.0, 0, 0.25, pm8, 'Pull up, hands wide.'], ['Across', 1.0, 0.25, 0.4, pm8, 'Slide across toward one hand: that arm bends, the other straightens.'], ['Across', 1.6, 0.4, 0.7, pm8, 'Now all the way over to the other hand, staying at the top.'],
        ['Center', 1.0, 0.7, 0.85, pm8, 'Back to the middle.'], ['Lower', 1.8, 0.85, 1, pm8, 'Lower to a dead hang.']], [1, 2]));
    return Object.assign({ zs: 12, keys: [[0, HANG], [0.25, MID(22)], [0.5, T0(0, 3)], [0.75, MID(-22)], [1, HANG]], equip: 'none', track: 'head', cam: { k: 0.74 }, view0: 'front', props: barP },
      _mSeq([['Up one side', 1.1, 0, 0.25, pm8, 'Pull up toward one hand.'], ['Over the top', 0.8, 0.25, 0.5, pm8, 'Circle over the top of the bar.'], ['Down the side', 0.8, 0.5, 0.75, pm8, 'Come down toward the other hand.'], ['Lower', 1.4, 0.75, 1, pm8, 'Back to the hang; next time, round the other way.']], [0, 1, 2])); }
  if (o.sternum) { const u = [Math.cos(125 * R), Math.sin(125 * R)], sh = [-16.8, by + 6.6], top = { pelvis: [sh[0] - RS.trunk * u[0], sh[1] - RS.trunk * u[1]], trunk: 125, legs: { f: 34, a: 3, k: 24 }, bar: [0, by], arms: AR([0.3, -1, 0.5]), look: 22 };
    return _mSpec({ keys: [[0, HANG], [1, top]], equip: 'none', track: 'head', cam: { k: 0.72 }, props: barP }, { start: 'bottom', t: [2.4, 0.5, 1.4, 0.8], m: { lats: 1, biceps: 0.8, traps: 0.7, delts: 0.5, forearms: 0.7 }, lab: ['Lower', 'Hang', 'Pull', 'Sternum'],
      cue: ['Lower slowly to straight arms.', 'Hands shoulder-width, palms toward you.', 'Pull and lean back, the chest high and the head going back.', 'The lower chest touches the bar; squeeze the shoulder blades together.'] }); }
  if (o.gorilla) return _mSpec({ keys: [[0, HANG], [1, Object.assign({}, TOP, { legs: { f: 115, a: 4, k: 118 }, look: -18 })]], equip: 'none', track: 'head', cam: { k: 0.72 }, props: barP },
    { start: 'bottom', t: [2.2, 0.5, 1.3, 0.6], m: { lats: 1, biceps: 0.9, abs: 1, forearms: 0.6 }, lab: ['Lower', 'Hang', 'Pull and tuck', 'Top'],
      cue: ['Lower the body and the legs together, under control.', 'Dead hang, palms toward you.', 'Pull up and draw the knees to the chest at the same time.', 'Chin over the bar, knees up: a tight ball.'] });
  if (o.mid) { const d = 47.9, shY = by - Math.sqrt(d * d - (zg - RS.shHalf) ** 2), mid = Object.assign({}, HANG, { pelvis: [5, shY - RS.trunk * Math.sin(95 * R)], trunk: 95, legs: { f: 14, a: 3, k: 30 }, arms: AR(pT, [0.7, -1, 0.35]), look: -10 });
    return _mSpec({ keys: [[0, HANG], [1, mid]], equip: 'none', track: 'head', cam: { k: 0.74 }, props: barP }, { start: 'bottom', t: [1.5, 0.5, 1.2, 10], m: { biceps: 1, lats: 0.9, forearms: 0.8, traps: 0.5 }, lab: ['Lower', 'Hang', 'Pull', 'Hold'],
      cue: ['Lower to the hang.', 'Hands shoulder-width, palms toward you.', 'Pull until the elbows are bent at a right angle.', 'Hold there, at the hardest point, the shoulders down.'] }); }
  if (o.kip) { const A = AR([0.2, -1, 0.8]), arch = { pelvis: [-2.8, 112.3], trunk: 78, legs: { f: -22, a: 3, k: 30 }, bar: [0, by], arms: A, look: -2 }, hollow = { pelvis: [0.8, 112.3], trunk: 102, legs: { f: 36, a: 3, k: 8 }, bar: [0, by], arms: A, look: -16 }, top = Object.assign({}, TOP, { legs: { f: 30, a: 3, k: 12 } });
    return Object.assign({ zs: 12, keys: [[0, hollow], [0.25, arch], [0.5, hollow], [0.8, top], [1, hollow]], equip: 'none', track: 'head', cam: { k: 0.72 }, noPath: true, props: barP },
      _mSeq([['Arch', 0.5, 0, 0.25, { lats: 0.6, abs: 0.5, delts: 0.5 }, 'Swing the chest through in front of the bar, the legs trailing behind.'], ['Hollow', 0.45, 0.25, 0.5, { abs: 1, lats: 0.7 }, 'Kick back into a hollow: legs forward, the chest behind the bar.'],
        ['Kip', 0.5, 0.5, 0.8, { lats: 1, biceps: 0.8, abs: 0.8, glutes: 0.5, forearms: 0.7 }, 'Snap the hips and pull at the same moment; the swing throws the chin over the bar.'], ['Push away', 0.6, 0.8, 1, { lats: 0.6, abs: 0.6 }, 'Push the bar away and drop straight back into the hollow.']], [2, 2])); }
  if (o.clap) { const G = p => ({ to: [0, by, zg], pole: p }), up = Object.assign({}, TOP, { arms: G([-0.4, -1, 0.7]) }), air = Object.assign({}, TOP, { pelvis: [TOP.pelvis[0] + 2, TOP.pelvis[1] + 7], arms: { to: [16, 236, 3], pole: [0.3, -1, 0.6] }, look: -6 }), hang = Object.assign({}, HANG, { arms: G([0.2, -1, 0.8]) });
    return Object.assign({ zs: 12, keys: [[0, hang], [0.45, up], [0.6, air], [0.75, up], [1, hang]], equip: 'none', track: 'head', cam: { k: 0.72 }, noPath: true, props: barP },
      _mSeq([['Explode', 0.5, 0, 0.45, { lats: 1, biceps: 0.9, forearms: 0.7, abs: 0.6 }, 'Pull so hard the body keeps rising past the bar.'], ['Clap', 0.22, 0.45, 0.6, { lats: 0.6, pecs: 0.4 }, 'Let go at the top and clap the hands.'],
        ['Re-grip', 0.22, 0.6, 0.75, { forearms: 1, lats: 0.8 }, 'Catch the bar again straight away.'], ['Lower', 1.6, 0.75, 1, { lats: 0.8, biceps: 0.6 }, 'Lower under control to the hang.']], [0, 1])); }
  if (o.repeat) { const on = Object.assign({}, HANG, { legs: { to: [-8, 30, 10], pole: [1, 0, 0.2], fdir: -50 }, arms: { to: [bx, by + ty, zgT], pole: [0.2, -1, 0.8] }, look: -4 }), off = { pelvis: [0, 92], trunk: 90, legs: { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.3] }, arms: { to: [6, 88, 24], pole: [-1, 0, 0.3] }, look: 0 };
    return _mSpec({ keys: [[0, off], [1, on]], equip: 'none', track: 'head', cam: { k: 0.74 }, props: barP }, { start: 'top', t: [0.4, 2.6, 0.4, 7], m: { forearms: 1, lats: 0.6, biceps: 0.3 }, lab: ['Let go', 'Rest', 'Grab', 'Hang'],
      cue: ['Step down off the board.', 'Three seconds off; shake the hands out.', 'Take the edge again, the fingers set the same way.', 'Seven seconds on, the shoulders engaged. Six of these make a set.'] }); }
  return _mSpec({ keys: [[0, HANG], [1, TOP]],
    equip: 'none', track: 'head', cam: { k: 0.74 }, props: o.assist ? (J => barP.concat(rsAssistPad(J))) : (o.towel || o.weighted || o.band || o.fat) ? (J => barP.concat(pullProps(J))) : barP },
    { start: 'bottom', t: o.explode ? [1.6, 0.3, 0.45, 0.3] : [2.2, 0.5, 1.2, 0.5], m: { lats: 1, biceps: 0.85, traps: 0.6, forearms: 0.7, abs: 0.5, delts: 0.4 }, lab: ['Lower', 'Hang', 'Pull', 'Chin over'],
      cue: ['Lower all the way to straight arms, under control.', 'Dead hang with the shoulders set: pull the blades down before the elbows bend.', 'Drive the elbows down to the ribs. The chest climbs to the bar; the legs stay quiet.', 'Chin clears the bar with the chest proud. No craning the neck.'] });
};

// ---- lat pulldown ----
RS_MOTIONS['lat-pulldown'] = (eq, o) => {
  /* feat 750 — what is on the end of the cable, and the machine. latbar: the long bar, its ends bent down. rev: palms
     toward you, shoulder-width, the elbows coming down in front. neutral: palms facing on a V-bar ('close') or MAG-style
     handles. rope: the rope, the hands together at the top and apart at the chest. dual: two cables from pulleys out
     wide, a handle in each hand. iso: an iso-lateral lever machine, no cable ('plate': plate-loaded; 'mts': pin-loaded,
     the handles converging). meadows: one hand on a single handle, reaching up and across the body. bandOver: a band
     looped over a high bar, kneeling. hooks, fat: lifting hooks, thick grips. expander: a chest expander held overhead
     and pulled apart and down behind the head. */
  if (o.expander) { const st = _mStand({ zs: 13 }), up = { to: [-2, 212, 24], pole: [0, 0.2, 1] }, dn = { to: [-16, 152, 72], pole: [0, -1, 0.3] };
    return _mSpec({ keys: [[0, Object.assign({}, st, { arms: up, look: 0 })], [1, Object.assign({}, st, { arms: dn, look: 4 })]], equip: 'none', track: 'shd', cam: { k: 0.8 }, view0: 'back',
      props: J => { const a = J.arms[0].grip, b = J.arms[1].grip; return [-2.5, 0, 2.5].map(d => ['cap', [a[0], a[1] + d, a[2] - 3], [b[0], b[1] + d, b[2] + 3], 0.9, 0.9, 'loop']).concat(J.arms.map(x => ['cap', [x.grip[0], x.grip[1] - 5, x.grip[2]], [x.grip[0], x.grip[1] + 5, x.grip[2]], 1.6, 1.6, 'iron'])); } },
      { start: 'bottom', t: [1.8, 0.4, 1.4, 0.6], m: { lats: 1, delts: 0.8, traps: 0.7, triceps: 0.4 }, lab: ['Return', 'Overhead', 'Pull apart', 'Behind'],
        cue: ['Let the springs draw the hands back up overhead, slowly.', 'The expander overhead, arms straight.', 'Pull the hands apart and down behind the head and shoulders.', 'Arms wide, the cords stretched behind the neck; squeeze the shoulder blades.'] }); }
  const zg = o.latbar ? 44 : o.rev ? 20 : o.neutral === 'close' ? 8 : o.neutral ? 24 : o.rope ? 5 : o.dual ? 42 : 40, zg1 = o.rope ? 18 : o.iso === 'mts' ? 22 : o.iso ? 30 : zg;
  const py = o.kneel ? 50.2 : 56, body = (t) => ({ pelvis: [0, py], trunk: t, legs: o.kneel ? { f: 0, a: 2, k: 90, hint: [-1, 0, 0], fdir: 180 } : { to: [40, RS.ankleY, 14], pole: [0.3, 1, 0.2] } }), R = Math.PI / 180;
  const sh0 = [51.8 * Math.cos(95 * R), py + 51.8 * Math.sin(95 * R)], sh1 = [51.8 * Math.cos(103 * R), py + 51.8 * Math.sin(103 * R)], reach = Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2);
  const pT = (o.rev || o.neutral || o.rope) ? [0.5, -1, 0.5] : [0.4, -1, 0.9], pB = o.rev ? [0.6, -1, 0.3] : (o.neutral || o.rope) ? [0.3, -1, 0.45] : [-0.5, -1, 0.8];
  let aUp = { to: [sh0[0] + 8, sh0[1] + reach - 2, zg - 8], pole: [0.4, -1, 0.9] }, aDn = { to: [sh1[0] + 13, sh1[1] + 2, zg - 14], pole: [-0.5, -1, 0.8] }, A0 = o.alt ? [aUp, aDn] : { grip: zg, pole: pT }, A1 = o.alt ? [aDn, aUp] : { grip: zg1, pole: pB }, tw0 = 0;
  if (o.meadows) { const rest = { to: [20, 74, -16], pole: [-1, -0.2, -0.3] }; A0 = [{ to: [sh0[0] + 8, sh0[1] + 61, -6], pole: [0.3, -1, 0.5] }, rest]; A1 = [{ to: [sh1[0] + 14, sh1[1] + 2, 26], pole: [-0.5, -1, 0.8] }, rest]; tw0 = 14; }
  const frame = [['cap', [-40, 0, 0], [-40, 224, 0], 4, 4, 'machine'], ['cap', [-40, 224, 0], [10, 224, 0], 3, 3, 'machine']].concat(o.dual ? [['cap', [8, 224, -50], [8, 224, 50], 2.5, 2.5, 'machine'], ['ball', [8, 222, 46], 4, 'steel'], ['ball', [8, 222, -46], 4, 'steel']] : o.iso ? [] : [['ball', [8, 222, 0], 4, 'steel']]);
  const seatP = o.kneel ? rsProp.mat(-62, 22) : rsProp.seat(-14, 18, 50).concat([['cap', [24, 68, -18], [24, 68, 18], 4.5, 4.5, 'pad']]);
  const base = o.bandOver ? seatP.concat(rsProp.highbar(8, 216, 40)) : seatP.concat(frame).concat(o.iso === 'mts' ? [['box', -70, -48, 0, 160, -18, 18, 'machine']] : []);
  const extra = J => { const out = [];
    J.arms.forEach((a, i) => { const sd = i ? -1 : 1, g = a.grip;
      if (o.latbar) out.push(['cap', g, [g[0], g[1] - 4, g[2] + sd * 11], 1.3, 1.3, 'steel']);
      if (o.neutral) out.push(['cap', [g[0] - 5, g[1], g[2]], [g[0] + 5, g[1], g[2]], 1.4, 1.4, 'steel']);
      if (o.fat) out.push(['cap', [g[0], g[1], g[2] - 6], [g[0], g[1], g[2] + 6], 3.1, 3.1, 'iron']);
      if (o.iso) { const pv = [-30, 206, sd * 22], d = _rv.norm(_rv.sub(pv, g)), e = _rv.add(pv, _rv.mul(d, 22)); out.push(['cap', g, pv, 2.2, 2.2, 'machine'], ['cap', [g[0], g[1] - 6, g[2]], [g[0], g[1] + 5, g[2]], 1.7, 1.7, 'iron']);
        if (o.iso === 'plate') out.push(['cap', pv, e, 2.2, 2.2, 'machine'], ['disc', e, 16, 'z', 'p20', 4]); }
      if (o.meadows && !i) out.push(['cap', [g[0], g[1] - 5, g[2]], [g[0], g[1] + 5, g[2]], 1.5, 1.5, 'iron']); });
    if (o.rope) { const g0 = J.arms[0].grip, g1 = J.arms[1].grip, k = [(g0[0] + g1[0]) / 2, Math.max(g0[1], g1[1]) + 12, 0]; out.push(['cap', k, [8, 222, 0], 0.7, 0.7, 'cable'], ['cap', k, g0, 1.5, 1.5, 'canvas'], ['cap', k, g1, 1.5, 1.5, 'canvas'], ['ball', [g0[0], g0[1] - 4, g0[2]], 2.4, 'iron'], ['ball', [g1[0], g1[1] - 4, g1[2]], 2.4, 'iron']); }
    return out; };
  const kit = o.latbar || o.neutral || o.fat || o.iso || o.meadows || o.rope;
  return _mSpec({ keys: [[0, Object.assign(body(o.alt ? 98 : 95), { bar: [sh0[0] + 8, sh0[1] + reach - 0.6], arms: A0, look: -6, twist: tw0 })], [1, Object.assign(body(o.alt ? 98 : 103), { bar: [sh1[0] + 15, sh1[1] + 3], arms: A1, look: -12, twist: 0 })]],
    equip: (o.iso || o.rope) ? 'none' : o.bandOver ? 'band' : 'cable', lineSplit: !!(o.alt || o.dual || o.bandOver), alt: !!o.alt, noPath: !!(o.alt || o.meadows), uni: !!o.meadows, hooks: !!o.hooks,
    lineFrom: o.dual ? [8, 222, 46] : o.bandOver ? [8, 214, 8] : o.meadows ? [8, 222, -20] : [8, 222, 0], cam: { k: 0.76 }, load: 60,
    props: kit ? (J => base.concat(extra(J))) : base },
    { start: 'bottom', t: [2.2, 0.4, 1.2, 0.6], m: { lats: 1, biceps: 0.7, traps: 0.6, delts: 0.4, forearms: 0.6 }, lab: ['Return', 'Stretch', 'Pull', 'Squeeze'],
      cue: ['Let the bar rise under control until the arms are long again.', 'Tall chest, a slight lean back, shoulders reaching up into a full stretch.', 'Blades down first, then drive the elbows to the back pockets: bar to the top of the chest.', 'Hold with the chest lifted. Do not roll the shoulders forward.'] });
};

// ---- biceps curl ----
RS_MOTIONS['biceps-curl'] = (eq, o) => {
  if (o.recline) {   /* feat 660 — the incline curl: sat back on an incline bench, the arms hang straight down behind the line of the body, so the biceps start at full stretch */
    const e2 = eq === 'kettlebell' ? 'kettlebell' : 'dumbbell', deg = 58, b = { pelvis: [14, 53], trunk: 180 - deg, legs: { to: [58, RS.ankleY, 16], pole: [0.4, 1, 0.3] }, look: 0 };
    return _mSpec({ keys: [[0, Object.assign({}, b, { arms: { f: -2, a: 6, e: 5, hint: [1, 0.3, 0] } })], [1, Object.assign({}, b, { arms: { f: 2, a: 6, e: 140, hint: [1, 0.3, 0] } })]], equip: e2, load: 12, smallPlates: true, dbAxis: o.hammer ? 'x' : 'z', props: rsProp.incline(8, 36, 47, deg + 3, 86) },
      { start: 'bottom', t: [2.6, 0.4, 1.2, 0.5], m: { biceps: 1, forearms: 0.5 }, lab: ['Lower', 'Stretch', 'Curl', 'Squeeze'],
        cue: ['Lower all the way until the arms hang straight down.', 'Head and shoulders stay on the bench; the arms hang behind the body.', 'Curl without letting the elbows swing forward.', 'Squeeze at the top; the upper arms have not moved.'] });
  }
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell'); const pre = !!o.support, body = _mStand(pre ? { zs: 12, trunk: 80 } : { zs: 12 });
  const pad = (J) => { const a = J.arms[0], el = a.el || a.grip, u = _rv.norm([el[0] - a.sh[0], el[1] - a.sh[1], 0]), n = [u[1], -u[0]], at = (t) => [a.sh[0] + (el[0] - a.sh[0]) * t + n[0] * 10.5, a.sh[1] + (el[1] - a.sh[1]) * t + n[1] * 10.5], p = at(0.12), q = at(1.12);   // feat 626
    return [-13, 0, 13].map(z => ['cap', [p[0], p[1], z], [q[0], q[1], z], 5.2, 5.2, 'pad']).concat([['cap', [(p[0] + q[0]) / 2 + 4, 0, 0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 5, 0], 3, 3, 'machine'], ['box', (p[0] + q[0]) / 2 - 10, (p[0] + q[0]) / 2 + 18, 0, 3, -18, 18, 'machine']]); };
  /* feat 725 — cross: the hand curls across the body toward the other shoulder (the cross-body hammer). waiter: both
     hands cupped under the top plate of one dumbbell held upright. */
  /* feat 755 — spider: chest down on an incline bench, the upper arms hanging straight down and staying there. drag: the
     bar dragged up the body, the elbows travelling back. mid: held at 90 degrees. wide / narrow: the hands wide, or about
     15 cm apart. parts: 21s, a bottom-half rep, a top-half rep and a full one. blaster: an arm blaster, a plate across the
     front at the elbows hung from the neck. fat: thick grips. dual: a cable from each of two floor pulleys beside the
     feet. rope: the rope on a low pulley, the hands neutral and spreading at the top. */
  const cm = { biceps: 1, forearms: 0.6, delts: 0.2 }, ld = _mLoad(eq, [10], 14);
  if (o.spider) { const R = Math.PI / 180, pel = [-10, 93.5], tr = 45, cf = [Math.sin(tr * R), -Math.cos(tr * R)], sh = [pel[0] + RS.trunk * Math.cos(tr * R), pel[1] + RS.trunk * Math.sin(tr * R)], k = e => ({ pelvis: pel, trunk: tr, legs: _mFeet(12), arms: { f: 0, a: 6, e, hint: [1, 0.3, 0] }, look: -20 });
    const ipad = [['cap', [pel[0] + cf[0] * 13, pel[1] + cf[1] * 13, 0], [sh[0] + cf[0] * 13 + 6, sh[1] + cf[1] * 13 + 6, 0], 6, 6, 'pad'], ['cap', [pel[0] + cf[0] * 13, pel[1] + cf[1] * 13 - 4, 0], [pel[0] + 6, 0, 0], 2.6, 2.6, 'machine'], ['cap', [sh[0] + cf[0] * 13, sh[1] + cf[1] * 13 - 4, 0], [sh[0] + 14, 0, 0], 2.6, 2.6, 'machine']];
    return _mSpec({ keys: [[0, k(5)], [1, k(138)]], equip: eq, load: ld, smallPlates: true, dbAxis: o.hammer ? 'x' : 'z', props: ipad },
      { start: 'bottom', t: [2.4, 0.3, 1.1, 0.8], m: cm, lab: ['Lower', 'Stretch', 'Curl', 'Squeeze'], cue: ['Lower until the arms hang straight down.', 'Chest on the incline pad, the upper arms hanging vertical.', 'Curl without letting the elbows drift forward.', 'Squeeze hard at the top.'] }); }
  if (o.drag) { const k = (to, pl) => Object.assign({}, body, { arms: { to, rel: true, pole: pl } });
    return _mSpec({ keys: [[0, k([5, -62, 5], [-1, 0, 0.3])], [1, k([12, -22, 5], [-1, -0.3, 0.3])]], equip: eq, load: ld, smallPlates: true, dbAxis: 'z' },
      { start: 'bottom', t: [2.4, 0.3, 1.2, 0.6], m: Object.assign({}, cm, { delts: 0.4 }), lab: ['Lower', 'Bottom', 'Drag up', 'Top'], cue: ['Slide the bar back down the body.', 'The bar against the thighs.', 'Drag the bar up the body: the elbows travel back, not forward.', 'The bar at the chest, the elbows behind the body.'] }); }
  const aW = o.wide ? 18 : o.narrow ? -9 : null;
  const kit = J => { const out = [];
    if (o.blaster) { const e0 = J.arms[0].el, e1 = J.arms[1].el, cx = Math.max(e0[0], e1[0]) + 6, ey = (e0[1] + e1[1]) / 2; out.push(['box', cx - 1, cx + 1, ey - 5, ey + 5, -27, 27, 'steel'], ['cap', [cx, ey + 5, 22], J.neck, 0.8, 0.8, 'canvas'], ['cap', [cx, ey + 5, -22], J.neck, 0.8, 0.8, 'canvas']); }
    if (o.fat) J.arms.forEach(a => out.push(['cap', [a.grip[0] - 6, a.grip[1], a.grip[2]], [a.grip[0] + 6, a.grip[1], a.grip[2]], 3.0, 3.0, 'iron']));
    if (o.rope) { const g0 = J.arms[0].grip, g1 = J.arms[1].grip, k = [(g0[0] + g1[0]) / 2 + 4, Math.min(g0[1], g1[1]) - 12, 0]; out.push(['cap', k, [70, 12, 0], 0.7, 0.7, 'cable'], ['cap', k, g0, 1.5, 1.5, 'canvas'], ['cap', k, g1, 1.5, 1.5, 'canvas']); }
    if (o.dual) [1, -1].forEach(sd => out.push(['cap', [14, 0, sd * 60], [14, 30, sd * 60], 3, 3, 'machine'], ['ball', [14, 12, sd * 56], 4, 'steel']));
    return out; };
  const a0 = o.waiter ? -15 : aW != null ? aW : o.rope ? 1 : 5, a1 = o.cross ? -24 : o.waiter ? -11 : aW != null ? aW : o.rope ? 9 : 5;
  const CK = [[0, Object.assign({}, body, { arms: pre ? { f: 42, a: 5, e: 10, hint: [1, 0.3, 0] } : { f: 3, a: a0, e: 6, hint: [1, 0.3, 0] } })], [1, Object.assign({}, body, { arms: pre ? { f: 42, a: 5, e: o.mid ? 80 : 124, hint: [1, 0.3, 0] } : { f: o.cross ? 20 : o.blaster ? 4 : 13, a: a1, e: o.mid ? 90 : 142, hint: [1, 0.3, 0] } })]];
  const baseP = pre ? (J) => pad(J).concat(eq === 'cable' ? rsProp.tower(102, 50) : []) : eq === 'cable' && !o.dual && !o.rope ? rsProp.tower(76, 50) : null, kitOn = o.blaster || o.fat || o.rope || o.dual;
  const CS = { oneDb: !!o.waiter, supported: pre, equip: o.rope ? 'none' : eq, load: ld, smallPlates: true, dbAxis: o.waiter ? 'y' : o.hammer || o.rope ? 'x' : 'z', lineFrom: eq === 'band' ? [0, 2, 0] : o.dual ? [14, 12, 56] : [pre ? 96 : 70, 12, 0], lineSplit: o.dual ? true : undefined,
    props: kitOn ? (J => [].concat(typeof baseP === 'function' ? baseP(J) : (baseP || []), kit(J))) : baseP };
  if (o.parts) return Object.assign({ keys: CK }, CS, _mSeq([['Bottom half', 0.7, 0, 0.5, cm, 'Seven reps from the bottom to halfway; this is one.'], ['Down', 0.7, 0.5, 0, cm, 'Back to the bottom.'], ['Up to halfway', 0.5, 0, 0.5, cm, 'Now come up to halfway.'], ['Top half', 0.7, 0.5, 1, cm, 'Seven from halfway to the top.'],
    ['Back to halfway', 0.7, 1, 0.5, cm, 'Down to halfway only.'], ['Down', 0.5, 0.5, 0, cm, 'Back to the bottom.'], ['Full', 1.1, 0, 1, cm, 'Then seven full reps.'], ['Lower', 1.6, 1, 0, cm, 'All the way down: twenty-one in all.']], [0, 3, 6]));
  return _mSpec(Object.assign({ keys: CK }, CS),
    { start: 'bottom', t: [2.5, 0.3, 1.2, o.mid ? 10 : 0.6], m: { biceps: 1, forearms: 0.6, delts: 0.2 }, lab: ['Lower', 'Stretch', 'Curl', 'Squeeze'],
      cue: ['Three slow seconds down to a full stretch.', 'Stand tall, elbows pinned just ahead of the ribs, palms up.', 'Bend at the elbow only: the upper arm stays still, no swing from the hips.', 'Squeeze hard at the top with the wrists straight. Elbows do not drift forward to rest.'] });
};

// ---- push-up ----
RS_MOTIONS['push-up'] = (eq, o) => {
  const R = Math.PI / 180, L = RS.shank + RS.thigh, pose = (deg) => { const u = [Math.cos(deg * R), Math.sin(deg * R)]; return { pelvis: [u[0] * L, 19 + u[1] * L], trunk: deg, legs: { to: [0, 19, 8], pole: [0, 1, 0], fdir: -76 }, look: -10 }; };
  if (o.wallPush) {   /* feat 735 — the wall push-up: hands on a wall at shoulder height (wallBall: on a ball pressed into it), the body one straight lean from the toes, the chest going to the wall. It was an incline push-up off a low box. */
    const W = o.wallBall ? 121 : 124, hy = o.wallBall ? 140 : 145, a = { to: [W, hy, o.wallBall ? 15 : 26], pole: [-1, -0.6, 0.6] }, ps = deg => Object.assign(pose(deg), { arms: a, look: 0 });
    return _mSpec({ keys: [[0, ps(50)], [1, ps(66)]], equip: 'none', track: 'shd', cam: { dx: -40, k: 0.82 }, onBall: true, props: (o.wallBall ? rsProp.swiss([W + 22, hy, 0], 27) : []).concat(rsProp.wall(o.wallBall ? 170 : W + 3)) },
      { t: [1.8, 0.3, 1.2, 0.5], m: { pecs: 0.8, triceps: 0.7, delts: 0.6, abs: 0.4 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
        cue: ['Bend the elbows and bring the chest toward the wall, the body straight.', 'Chest near the wall, elbows about 45 degrees from the ribs.', 'Push the wall away until the arms are straight.', 'A straight line from the heels to the head.'] }); }
  if (o.tilt) {   /* feat 656 — incline: the hands on a box, the body steeper and the load lighter; decline: the feet on the box and the hands on the floor */
    const up = o.tilt > 0, H = o.handsBall ? 49 : 44, B = L + RS.trunk, fy = 19 + (up ? 0 : H), hy = 3 + (up ? H : 0), ang = sh => Math.asin(Math.max(-0.9, Math.min(0.9, (sh - fy) / B))) / R, dT = ang(hy + 62), dB = ang(hy + 13), hx2 = Math.cos(dT * R) * B + 2;
    const ps = deg => { const u = [Math.cos(deg * R), Math.sin(deg * R)]; return { pelvis: [u[0] * L, fy + u[1] * L], trunk: deg, legs: { to: [0, fy, 8], pole: [0, 1, 0], fdir: -76 }, look: -10, arms: { to: [hx2, hy, o.handsBall ? 15 : 27], pole: [-1, 0.5, 0.7] } }; };   // feat 735 — on a ball the hands sit on its upper sides
    return _mSpec({ keys: [[0, ps(dB)], [1, ps(dT)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.86, fx: 0 }, onBall: !!o.handsBall, props: up ? (o.handsBall ? rsProp.swiss([hx2, 27, 0], 27) : rsProp.box(hx2 - 16, hx2 + 16, H, 40)) : rsProp.box(-22, 12, H + 12, 30) },   // feat 735 — handsBall: on the sides of a ball
      { t: [2.0, 0.3, 1.2, 0.5], m: up ? { pecs: 1, triceps: 0.8, delts: 0.5, abs: 0.5 } : { pecs: 1, delts: 0.9, triceps: 0.85, abs: 0.7 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
        cue: up ? ['Lower the chest to the edge of the box, body one straight line.', 'Chest at the box, elbows about 45 degrees from the ribs.', 'Push the box away; the hips rise with the shoulders.', 'Arms straight. Lower the box as it gets easy.'] : ['Lower slowly: with the feet up more of your weight is on the hands.', 'Nose near the floor, hips level with the shoulders, no sag.', 'Press up without letting the hips pike.', 'Arms straight, abs tight.'] });
  }
  const dh = o.deficit ? 12 : 0, hx = Math.cos(20 * R) * (L + RS.trunk) + 2, hz = o.diamond ? 5 : Math.max(12, Math.min(44, 27 * (+o.grip || 1)));   // feat 720 — hand width: wide, close, diamond (hands together)
  let arms = { to: [hx, 3 + dh, hz], pole: [-1, 0.5, o.diamond ? 1.1 : hz < 20 ? 0.25 : 0.7] };
  /* feat 747 — hp: the hands on something, whose height sets the hands and so the top and bottom of the rep. pp: rotating
     Perfect Pushup handles, turning out as the arms straighten. rings / trx: rings or straps hanging low. kb / yb: a
     kettlebell's or a YBell's handle. bosu: the rim of an upturned BOSU. mace: the shaft lying on the floor. ball: a
     medicine ball. fist / tips: on the knuckles, or on the fingertips. one: only the first hand is on it, the shoulders
     turning to stay level with the hands. deep: the chest sinks between or below the hands. */
  const HP = { pp: 7, rings: 10, trx: 30, kb: 19, yb: 17, bosu: 23, mace: 1.5, ball: 22, fist: 2.5, tips: 6 }, hpH = o.hp ? HP[o.hp] || 0 : 0, one = !!(hpH && o.one), hyM = 3 + (one ? hpH / 2 : hpH);
  const angAt = y => Math.asin(Math.max(0.01, Math.min(0.9, (y - 19) / (L + RS.trunk)))) / R, tA = hpH ? angAt(hyM + (one ? 58 : 62)) : 20, bA = hpH ? angAt(hyM + (o.deep ? 7 : 20)) : 3.2;
  const hxP = hpH ? Math.cos(tA * R) * (L + RS.trunk) + 2 : hx, hzP = o.hp === 'mace' ? 22 : o.hp === 'bosu' ? 25 : hz, tw1 = one ? { twist: -22 } : {};
  if (hpH) arms = one ? [{ to: [hxP, 3 + hpH, hzP], pole: arms.pole }, { to: [hxP, 3, hzP], pole: arms.pole }] : { to: [hxP, 3 + hpH, hzP], pole: arms.pole };
  const hpProps = (!hpH || o.hp === 'fist' || o.hp === 'tips') ? null : (J => { const out = [], s = J.s || 0;
    if (o.hp === 'bosu') { out.push(['disc', [hxP, 23.5, 0], 32, 'y', 'iron', 3]); [2, 5, 8, 11, 14, 17, 20].forEach(y => out.push(['disc', [hxP, y, 0], Math.sqrt(31.7 ** 2 - (31.7 - y) ** 2), 'y', 'swiss', 3.4]));   /* the dome, a cap of a 31.7 cm sphere, in thin steps */ return out; }
    if (o.hp === 'mace') return [['cap', [hxP, 3.6, -66], [hxP, 3.6, 58], 1.7, 1.7, 'steel'], ['ball', [hxP, 8, -73], 8, 'iron']];
    (one ? [0] : [0, 1]).forEach(i => { const sd = i ? -1 : 1, x = hxP, y = 3 + hpH, z = sd * hzP;
      if (o.hp === 'pp') { const an = s * 50 * R, d = [Math.cos(an) * 5.5, 0, -sd * Math.sin(an) * 5.5];
        out.push(['disc', [x, 1.5, z], 8.5, 'y', 'iron', 3], ['cap', [x - d[0], 3, z - d[2]], [x - d[0], y - 0.5, z - d[2]], 1.3, 1.3, 'iron'], ['cap', [x + d[0], 3, z + d[2]], [x + d[0], y - 0.5, z + d[2]], 1.3, 1.3, 'iron'], ['cap', [x - d[0], y - 0.5, z - d[2]], [x + d[0], y - 0.5, z + d[2]], 1.8, 1.8, 'iron']); }
      else if (o.hp === 'rings') out.push(['disc', [x, y - 1, z], 9, 'z', 'wood', 2.4], ['cap', [x, y + 8, z], [x, 232, z * 1.3], 1.1, 1.1, 'canvas']);
      else if (o.hp === 'trx') out.push(['cap', [x, y, z - 6], [x, y, z + 6], 1.7, 1.7, 'iron'], ['cap', [x, y + 1.5, z], [x + 6, 236, 0], 1.2, 1.2, 'iron']);
      else if (o.hp === 'kb') out.push(['ball', [x, 10.5, z], 10.5, 'iron'], ['cap', [x - 6, 14, z], [x - 6, y, z], 1.7, 1.7, 'iron'], ['cap', [x + 6, 14, z], [x + 6, y, z], 1.7, 1.7, 'iron'], ['cap', [x - 6, y, z], [x + 6, y, z], 1.7, 1.7, 'iron']);
      else if (o.hp === 'yb') out.push(['cap', [x, 1, z], [x, 9, z], 8.5, 6.5, 'iron'], ['cap', [x - 5, 9, z], [x - 6, y, z], 2, 2, 'iron'], ['cap', [x + 5, 9, z], [x + 6, y, z], 2, 2, 'iron'], ['cap', [x - 6, y, z], [x + 6, y, z], 1.7, 1.7, 'iron']);
      else if (o.hp === 'ball') out.push(['ball', [x, 12, z], 12, 'iron']); });
    return out; });
  /* feat 727 — stag: one hand further forward than the other. spider: at the bottom one knee comes out to the elbow,
     alternating. typewriter: hands wide, the chest slides low from one hand to the other. clap: an explosive press, the
     hands leave the floor and clap. */
  if (o.stag) arms = [{ to: [hx + 13, 3, hz], pole: arms.pole }, { to: [hx - 13, 3, hz], pole: arms.pole }];
  if (o.archer) {   /* feat 735 — the archer: a wide plank, both arms straight (hands at z 58); lowering, the body slides 24 cm toward the working hand, whose elbow bends, while the other arm stays straight out to the side. The free hand used to reach for a spot it could not touch. */
    const aw = [{ to: [hx, 3, 58], pole: [-1, 0.5, 0.7] }, { to: [hx, 3, 58], pole: [0, 1, 0] }];
    return _mSpec({ keys: [[0, Object.assign(pose(3.2), { arms: aw, pz: 24 })], [1, Object.assign(pose(16), { arms: aw, pz: 0 })]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.86, fx: 0 }, view0: 'front', uni: true },
      { t: [2.2, 0.3, 1.3, 0.5], m: { pecs: 1, triceps: 0.9, delts: 0.8, abs: 0.6, lats: 0.3 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
        cue: ['Shift toward one hand and lower; that elbow bends.', 'Chest by the working hand; the other arm straight out to the side.', 'Press back up and over to the middle.', 'A wide plank, both arms straight.'] }); }
  const pm = { pecs: 1, triceps: 0.85, delts: 0.7, abs: 0.6 }, base = { to: [0, 19, 8], pole: [0, 1, 0], fdir: -76 }, kn = { to: [70, 21, 36], pole: [1, 0.4, 1], fdir: -40 };
  /* feat 747 — lean: the shoulders far forward of the hands; 1 the pseudo-planche (hands by the waist), 2 the planche lean
     (hands by the hips, the toes barely on the floor), 3 the maltese (hands wide by the hips). scorpion: at the bottom one
     leg lifts behind, the knee bent, and the foot crosses over toward the other side. sphinx: from the forearms to the
     hands and back, the hands staying put (tiger: starting at the top). superman: the hands and feet leave the floor, the
     arms reaching forward. aztec: off the floor into a pike, the hands to the shins. boxPlyo: off two boxes onto the
     floor and back up. hop: the hands hop from two plates to the floor outside them and back. backBand: a band over the
     upper back, its ends under the hands. plus: past the top, the shoulder blades push round the ribs. scap: arms locked,
     the chest sinks between the shoulder blades and pushes back up. fly: the hands slide apart on sliders and back.
     walk: on the knuckles, a push-up and then the hands walk out wide and back. */
  if (o.lean) { const LN = { 1: [103, 22, 17.5, 6, [-1, 0.8, 0.25]], 2: [92, 22, 14, 5, [-1, 0.8, 0.25]], 3: [100, 44, 12, 4, [-0.5, 0.6, 1]] }[o.lean] || [103, 22, 17.5, 6, [-1, 0.8, 0.25]], a = { to: [LN[0], 3, LN[1]], pole: LN[4] };
    return _mSpec({ keys: [[0, Object.assign(pose(LN[3]), { arms: a, look: -14 })], [1, Object.assign(pose(LN[2]), { arms: a, look: -12 })]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 } },
      { t: [2.2, 0.3, 1.3, 0.5], m: { delts: 1, pecs: 0.8, triceps: 0.8, abs: 0.7, forearms: 0.5 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
        cue: [o.lean === 3 ? 'Hands wide by the hips, fingers toward the feet; lower with the shoulders far forward.' : 'Lower with the shoulders staying far forward of the hands.', 'Chest low, the hands back by the ' + (o.lean === 1 ? 'waist' : 'hips') + ', elbows tucked.', 'Press back up without losing the lean.', o.lean === 2 ? 'Arms straight, leaning so far the toes barely touch.' : 'Arms straight, shoulders still in front of the hands.'] }); }
  if (o.sphinx) { const a = { to: [172, 3, 22], pole: [-0.4, -1, 0.2] }, fore = Object.assign(pose(7.4), { arms: a, look: -6 }), up = Object.assign(pose(16.5), { arms: a, look: -8 });
    return _mSpec({ keys: [[0, fore], [1, up]], equip: 'none', track: 'shd', cam: { dx: -100, k: 0.86, fx: 0 } },
      Object.assign(o.sphinx === 'tiger' ? {} : { start: 'bottom' }, { t: [1.8, 0.3, 1.2, 0.5], m: { triceps: 1, pecs: 0.6, delts: 0.6, abs: 0.7 }, lab: ['Lower', 'Forearms', 'Press', 'Hands'],
        cue: ['Lower onto the forearms, the hands staying where they are.', 'Elbows under the shoulders, the forearms flat on the floor.', 'Press through the palms until the arms are straight.', 'Arms straight, hands ahead of the shoulders; the body stays one line.'] })); }
  if (o.superman || o.aztec) { const air = o.superman ? { pelvis: [92, 42], trunk: 8, look: 0, legs: { to: [6, 30, 10], pole: [0, 1, 0], fdir: -80 }, arms: { to: [203, 54, 24], pole: [0, 1, 0.3] } }
      : { pelvis: [72, 96], trunk: -60, look: -20, legs: { to: [27, 21, 6], pole: [1, 0.2, 0], fdir: -60 }, arms: { to: [40, 28, 10], pole: [0, 1, 0.5] } };
    return Object.assign({ keys: [[0, Object.assign(pose(20), { arms })], [0.4, Object.assign(pose(3.2), { arms })], [0.65, air], [1, Object.assign(pose(20), { arms })]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.84, fx: 0 }, noPath: true },
      _mSeq([['Lower', 1.2, 0, 0.4, pm, 'Lower under control.'], ['Explode', 0.35, 0.4, 0.65, { pecs: 1, triceps: 1, delts: 0.9, abs: 1, glutes: 0.5 }, o.superman ? 'Explode so the hands and the feet leave the floor; reach the arms forward, body straight.' : 'Explode off the floor and pike: the hips fly up and the hands reach to the shins.'],
        ['Land', 0.45, 0.65, 1, pm, 'Land hands and feet together, elbows soft, back in the plank.']], [1, 1])); }
  if (o.boxPlyo) { const B = L + RS.trunk, xB = Math.cos(25.8 * R) * B + 2, H = (y, z) => ({ to: [xB, y, z], pole: [-1, 0.5, 0.7] }), box = sd => ['box', xB - 14, xB + 14, 0, 15, sd > 0 ? 30 : -50, sd > 0 ? 50 : -30, 'wood'];
    return Object.assign({ keys: [[0, Object.assign(pose(25.8), { arms: H(18, 40) })], [0.25, Object.assign(pose(14), { arms: H(24, 34) })], [0.45, Object.assign(pose(4), { arms: H(3, 27) })], [0.7, Object.assign(pose(22), { arms: H(26, 34) })], [1, Object.assign(pose(25.8), { arms: H(18, 40) })]],
      equip: 'none', track: 'shd', cam: { dx: -92, k: 0.86, fx: 0 }, noPath: true, view0: 'three', props: [box(1), box(-1)] },
      _mSeq([['Drop', 0.3, 0, 0.25, { pecs: 0.6, triceps: 0.5, abs: 0.6 }, 'Hands on the boxes; let them drop off, falling toward the floor between.'], ['Land', 0.4, 0.25, 0.45, pm, 'Land in the push-up and absorb, the chest sinking low.'],
        ['Explode', 0.3, 0.45, 0.7, { pecs: 1, triceps: 1, delts: 0.8, abs: 0.6 }, 'At once, push the floor away hard so the hands fly up.'], ['Catch', 0.5, 0.7, 1, pm, 'Hands back onto the boxes, arms straight.']], [2, 2])); }
  if (o.hop) { const H = (y, z) => ({ to: [hx, y, z], pole: [-1, 0.5, 0.7] }), plate = sd => ['disc', [hx, 1.8, sd * 19], 16, 'y', 'p10', 3.5];
    return Object.assign({ keys: [[0, Object.assign(pose(20), { arms: H(6.5, 19) })], [0.3, Object.assign(pose(6), { arms: H(6.5, 19) })], [0.45, Object.assign(pose(22), { arms: H(22, 30) })], [0.6, Object.assign(pose(10), { arms: H(3, 40) })], [0.75, Object.assign(pose(22), { arms: H(22, 30) })], [1, Object.assign(pose(20), { arms: H(6.5, 19) })]],
      equip: 'none', track: 'shd', cam: { dx: -92, k: 0.88, fx: 0 }, noPath: true, view0: 'front', props: [plate(1), plate(-1)] },
      _mSeq([['Lower', 1.0, 0, 0.3, pm, 'Hands on the plates; lower under control.'], ['Hop out', 0.3, 0.3, 0.45, { pecs: 1, triceps: 1, delts: 0.8, abs: 0.6 }, 'Push explosively so the hands leave the plates.'], ['Land', 0.3, 0.45, 0.6, pm, 'Land the hands on the floor outside the plates, elbows soft.'],
        ['Hop in', 0.3, 0.6, 0.75, { pecs: 1, triceps: 1, delts: 0.8, abs: 0.6 }, 'Push again at once.'], ['Back on', 0.4, 0.75, 1, pm, 'Land back on the plates and press to straight arms.']], [1, 3])); }
  if (o.plus || o.scap) { const pt = d => Object.assign(pose(d), { arms }), P = (d, pr) => Object.assign(pt(d), { prot: pr }), sm = { delts: 0.8, pecs: 0.6, abs: 0.6, traps: 0.4 };
    if (o.scap) return _mSpec({ keys: [[0, P(18.77, -3)], [1, P(21.63, 4)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 } }, { start: 'bottom', t: [1.2, 0.5, 1.0, 0.8], m: sm, lab: ['Sink', 'Pinched', 'Push', 'Rounded'],
      cue: ['Arms locked; let the chest sink between the shoulder blades.', 'Shoulder blades pinched together, elbows still straight.', 'Push the floor away with straight arms; the upper back rises.', 'Shoulder blades spread wide round the ribs.'] });
    return Object.assign({ keys: [[0, pt(3.2)], [0.7, pt(20)], [1, P(21.63, 4)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 } },
      _mSeq([['Lower', 2.0, 1, 0, pm, 'Lower as one plank, the shoulder blades drawing back.'], ['Press', 1.2, 0, 0.7, pm, 'Push up to straight arms.'], ['Plus', 0.9, 0.7, 1, sm, 'Then push further: the shoulder blades wrap round the ribs and the upper back rounds up.']], [1, 2])); }
  if (o.fly) { const F = (d, z) => Object.assign(pose(d), { arms: { to: [133, 3, z], pole: [-0.6, 1, 0.5] } });
    return _mSpec({ keys: [[0, F(8, 62)], [1, F(19, 24)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.88, fx: 0 }, view0: 'front' }, { t: [2.0, 0.3, 1.4, 0.4], m: { pecs: 1, delts: 0.6, abs: 0.8, triceps: 0.3 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
      cue: ['Slide the hands apart, the arms almost straight, the chest lowering.', 'As wide as the shoulders allow; hips do not sag.', 'Drag the hands back together under the chest.', 'Hands under the shoulders, the chest squeezed.'] }); }
  if (o.walk) { const y0 = 5.5, A = (z0, z1, l0, l1) => [{ to: [hx, y0 + l0, z0], pole: arms.pole }, { to: [hx, y0 + l1, z1], pole: arms.pole }], T = a => Object.assign(pose(20), { arms: a });
    return Object.assign({ keys: [[0, T(A(27, 27, 0, 0))], [0.3, Object.assign(pose(3.6), { arms: A(27, 27, 0, 0) })], [0.55, T(A(27, 27, 0, 0))], [0.62, T(A(35, 27, 8, 0))], [0.69, T(A(43, 27, 0, 0))], [0.76, T(A(43, 35, 0, 8))], [0.83, T(A(43, 43, 0, 0))],
      [0.88, T(A(35, 43, 8, 0))], [0.93, T(A(27, 43, 0, 0))], [0.97, T(A(27, 35, 0, 8))], [1, T(A(27, 27, 0, 0))]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.88, fx: 0 }, view0: 'front' },
      _mSeq([['Lower', 1.4, 0, 0.3, Object.assign({ forearms: 0.6 }, pm), 'On the knuckles, lower as one plank.'], ['Press', 1.0, 0.3, 0.55, Object.assign({ forearms: 0.6 }, pm), 'Press up, wrists straight over the fists.'],
        ['Walk out', 1.4, 0.55, 0.83, { delts: 0.8, abs: 0.8, forearms: 0.7, pecs: 0.4 }, 'Walk the fists out wide, one and then the other.'], ['Walk in', 1.4, 0.83, 1, { delts: 0.8, abs: 0.8, forearms: 0.7, pecs: 0.4 }, 'And back in, the hips still.']], [0, 1])); }
  if (o.scorpion) { const sc = { to: [52, 58, -26], pole: [-0.5, 0.2, 1], fdir: 60 }, bot = l => Object.assign(pose(3.2), { arms, legs: l ? [base, sc] : [sc, base] });
    return Object.assign({ keys: [[0, Object.assign(pose(20), { arms })], [0.5, bot(0)], [1, bot(1)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 }, view0: 'three' },
      _mSeq([['Lower', 1.6, 0, 0.5, Object.assign({ glutes: 0.7, obliques: 0.5 }, pm), 'Lower, and lift one leg behind, the knee bent, the foot crossing over toward the other side.'], ['Press', 1.0, 0.5, 0, pm, 'Leg back down, press up.'],
        ['Lower', 1.6, 0, 1, Object.assign({ glutes: 0.7, obliques: 0.5 }, pm), 'Lower, the other leg reaching over.'], ['Press', 1.0, 1, 0, pm, 'Foot down, press up.']], [0, 2])); }
  if (o.spider) { const bot = l => Object.assign(pose(bA), { arms, legs: l ? [base, kn] : [kn, base] });   // feat 747 — on the hand platforms too (the YBell spider push-up)
    return Object.assign({ keys: [[0, Object.assign(pose(tA), { arms })], [0.5, bot(0)], [1, bot(1)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 }, view0: 'three', props: hpProps },
      _mSeq([['Lower', 1.6, 0, 0.5, Object.assign({ obliques: 0.7 }, pm), 'Lower, and bring one knee out to the same elbow.'], ['Press', 1.0, 0.5, 0, pm, 'Foot back, press up.'],
        ['Lower', 1.6, 0, 1, Object.assign({ obliques: 0.7 }, pm), 'Lower, the other knee to its elbow; hips stay low.'], ['Press', 1.0, 1, 0, pm, 'Foot back and press up.']], [0, 2])); }
  if (o.typewriter) { const a = { to: [hx, 3, 44], pole: [-1, 0.5, 0.7] }, bot = z => Object.assign(pose(5), { arms: a, pz: z });
    return Object.assign({ keys: [[0, Object.assign(pose(20), { arms: a })], [0.5, bot(15)], [1, bot(-15)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 }, view0: 'front' },
      _mSeq([['Lower', 1.4, 0, 0.5, pm, 'Hands wide; lower toward one hand.'], ['Across', 1.4, 0.5, 1, Object.assign({ triceps: 1 }, pm), 'Slide the chest low across to the other hand; that arm straightens.'],
        ['Back', 1.4, 1, 0.5, Object.assign({ triceps: 1 }, pm), 'And back across, staying low.'], ['Press', 1.0, 0.5, 0, pm, 'Press up to the top.']], [1, 2])); }
  if (o.clap) { const air = { to: [hx - 16, 30, 3], pole: [-1, 0.3, 0.6] };
    return Object.assign({ keys: [[0, Object.assign(pose(20), { arms })], [0.45, Object.assign(pose(3.2), { arms })], [0.7, Object.assign(pose(30), { arms: air, look: 0 })], [1, Object.assign(pose(20), { arms })]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.86, fx: 0 } },
      _mSeq([['Lower', 1.2, 0, 0.45, pm, 'Lower under control.'], ['Explode', 0.25, 0.45, 0.7, { pecs: 1, triceps: 1, delts: 0.8, abs: 0.6 }, 'Push the floor away hard enough that the hands leave it, and clap.'],
        ['Land', 0.35, 0.7, 1, pm, 'Hands back under the shoulders, elbows soft, straight into the next one.']], [1, 1]));   /* feat 762 — main is [first, last] */ }
  const backBand = J => J.arms.map(a => { const T = J.torso * R; return [a.grip, [a.sh[0] - Math.sin(T) * 9, a.sh[1] + Math.cos(T) * 9, a.sh[2] * 0.8]]; }), bands = J => { const b = backBand(J); return [['cap', b[0][0], b[0][1], 1.4, 1.4, 'loop'], ['cap', b[1][0], b[1][1], 1.4, 1.4, 'loop'], ['cap', b[0][1], b[1][1], 1.4, 1.4, 'loop']]; };   // feat 747 — the band over the upper back
  return _mSpec({ keys: [[0, Object.assign(pose(dh ? 1.2 : bA), { arms }, tw1)], [1, Object.assign(pose(dh ? 23.5 : tA), { arms }, tw1)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9, fx: 0 }, deficit: !!dh, tips: o.hp === 'tips', holdAt: o.bottomHold ? 'bottom' : undefined,
    props: dh ? [['box', hx - 12, hx + 12, 0, dh - 2, 17, 37, 'wood'], ['box', hx - 12, hx + 12, 0, dh - 2, -37, -17, 'wood']] : o.backBand ? bands : hpProps },
    { t: [2.0, 0.3, 1.2, 0.5], m: { pecs: 1, triceps: 0.85, delts: 0.7, abs: 0.6 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
      cue: ['Lower as one plank: elbows about 45° from the ribs, chest between the hands.', 'Chest just off the floor, glutes and abs tight. No sagging hips.', 'Push the floor away and keep the body rigid from heels to head.', 'Finish by spreading the shoulder blades: push the upper back to the ceiling.'] });
};

// ---- lunge / split squat ----
RS_MOTIONS['lunge'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'none'], 'none');
  const df = o.deficit ? 8 : 0, bg = !!o.rearUp, legs = [{ to: [32, RS.ankleY, 10], pole: [1, 0.3, 0.2] }, bg ? { to: [-62, 52, 10], pole: [1, -1, 0.1], fdir: -150 } : o.curtsy ? { to: [-34, 17 - df, -20], pole: [1, -1, -0.3], fdir: -62 } : { to: [-44, 17 - df, 10], pole: [1, -1, 0.1], fdir: -62 }];   // feat 724 — curtsy: the back foot crosses behind to the far side   // feat 626 — deficit: the front foot is on a block, so the back knee drops further; feat 660 — rearUp (Bulgarian): the back foot rests laces-down on a bench
  const oh = o.rack === 'overhead';   // feat 689 — an overhead lunge: the load locked out overhead the whole way
  const arms = eq === 'barbell' ? (oh ? { grip: 52, pole: [0, -1, 1] } : { grip: 40, pole: [-0.6, -1, 0.3] }) : oh ? { f: 176, a: 14, e: 4 } : { f: 0, a: 9, e: 5 }, bar = eq === 'barbell' ? (oh ? { barS: [0, 60] } : { barS: [-5, 3] }) : {};
  if (o.jump) {   /* feat 693 — the jump lunge: explode up from the bottom, switch the legs in the air, land in the other lunge */
    const F = { to: [32, RS.ankleY, 10], pole: [1, 0.3, 0.2] }, Bk = { to: [-44, 17, 10], pole: [1, -1, 0.1], fdir: -62 }, air = [{ to: [12, 40, 10], pole: [1, 0.3, 0.2] }, { to: [-14, 42, 10], pole: [1, 0, 0.2], fdir: -30 }], pa = { f: 30, a: 9, e: 40 };
    return Object.assign({ zs: 10, keys: [[0, { pelvis: [1, 51], trunk: 86, legs: [F, Bk], arms: pa }], [0.5, { pelvis: [-1, 104], trunk: 88, legs: air, arms: { f: 60, a: 9, e: 30 } }], [1, { pelvis: [1, 51], trunk: 86, legs: [Bk, F], arms: pa }]], equip: 'none', track: 'hip', cam: { k: 0.8 } },
      _mSeq([['Jump', 0.3, 0, 0.5, { quads: 1, glutes: 0.9, calves: 0.7 }, 'Drive up hard out of the bottom of the lunge.'], ['Switch', 0.3, 0.5, 1, { quads: 0.9, glutes: 0.8 }, 'Scissor the legs in the air and land softly in the other lunge.'],
        ['Jump', 0.3, 1, 0.5, { quads: 1, glutes: 0.9, calves: 0.7 }, 'Drive straight up again, chest tall.'], ['Switch', 0.3, 0.5, 0, { quads: 0.9, glutes: 0.8 }, 'Land with the front knee over the foot, back knee just off the floor.']], [0, 3]));
  }
  /* feat 733 — step: the feet move. 'back' (the reverse lunge): from standing, one foot steps back and lands on its toes,
     the hips drop, the front leg drives back up and the foot steps in again; the legs take turns. 'fwd' (the forward
     lunge): one foot steps out, lands heel first, the hips drop between the feet, then it pushes back to standing.
     'walk' (walking lunges): one lunge straight into the next without standing, the back foot swinging through; done in
     place like the carries, so the planted foot slides back under the hips. sliders 'feet': the back foot glides on its
     slider instead of stepping. curtsy: the foot steps back across behind. The planted foot stays put in back (the front
     one) and fwd (the back one). */
  if (o.step && !bg) {
    const slide = o.sliders === 'feet', FL = RS.ankleY, by = 51 - df * 0.6, F = (x, y, fd) => ({ to: [x, y, 10], pole: [1, 0.3, 0.2], fdir: fd }), Sw = (x, y, fd) => ({ to: [x, y, 10], pole: [1, 0.2, 0.1], fdir: fd });
    const Bk = (x, y, fd) => o.curtsy ? { to: [x + 10, y, -20], pole: [1, -1, -0.3], fdir: fd } : { to: [x, y, 10], pole: [1, -1, 0.1], fdir: fd }, ff = F(32, FL), down = Bk(-44, 17 - df, -62);
    const k = (x, y, tr, l0, l1, mir) => Object.assign({ pelvis: [x, y], trunk: tr, legs: mir ? [l1, l0] : [l0, l1], arms }, bar);
    const seq = { back: mir => [k(30, RS_HIP - 1.5, 89, ff, F(32, FL), mir), k(26, RS_HIP - 5, 88, ff, slide ? F(6, FL + 2, -20) : Sw(6, 24, -24), mir), k(12, 70 - df * 0.4, 87, ff, Bk(-40, 19 - df, -55), mir),
        k(1, by, 86, ff, down, mir), k(16, 80, 88, ff, slide ? Bk(-30, 15, -45) : Sw(-22, 26, -40), mir)],
      fwd: mir => [k(-51, RS_HIP - 1.5, 89, F(-53, FL), F(-53, FL), mir), k(-40, RS_HIP - 4, 88, Sw(-12, 30, 10), F(-53, FL), mir), k(-14, 72, 87, F(32, FL + 3, 20), Bk(-49, 10, -30), mir),
        k(1, by, 86, ff, down, mir), k(-24, 80, 88, Sw(4, 24, 10), Bk(-49, 10, -30), mir)],
      walk: mir => [k(1, by, 86, ff, down, mir), k(1, 76, 88, F(12, FL), Sw(-22, 26, -40), mir), k(1, 89, 89, F(-8, FL), Sw(6, 32, 0), mir), k(1, 70, 88, Bk(-30, 12, -40), Sw(28, 14, 16), mir)] }[o.step] || null;
    if (seq) { const walk = o.step === 'walk', offs = walk ? [0, 0.12, 0.25, 0.38] : [0, 0.09, 0.18, 0.3, 0.42], K = [];
      [false, true].forEach((mir, h) => seq(mir).forEach((q, i) => K.push([h * 0.5 + offs[i], q]))); K.push([1, K[0][1]]);
      const m = { quads: 1, glutes: 0.9, adductors: 0.5, hams: 0.4, calves: 0.3, abs: 0.4 }, mg = Object.assign({}, m, { glutes: 1 });
      const rows = [0, 0.5].reduce((r, a) => r.concat(walk ? [['Drive through', 0.9, a, a + 0.25, mg, 'Drive up off the front foot and swing the back leg through; do not stop at the top.'], ['Step and lower', 1.0, a + 0.25, a + 0.5, m, 'Reach into the next step and sink straight down into it.']]
        : o.step === 'fwd' ? [['Step out', 0.7, a, a + 0.18, m, 'Step well forward and land heel first.'], ['Lower', 0.7, a + 0.18, a + 0.3, m, 'Drop the back knee toward the floor; the front shin stays near vertical.'], ['Push back', 0.8, a + 0.3, a + 0.42, mg, 'Drive through the front heel and push yourself back.'], ['Stand', 0.45, a + 0.42, a + 0.5, m, 'Bring the foot back beside the other and stand tall.']]
        : [['Step back', 0.7, a, a + 0.18, m, slide ? 'Glide the back foot straight back on the slider.' : o.curtsy ? 'Step back and across, behind the front leg.' : 'Step back and land on the ball of the foot.'], ['Lower', 0.7, a + 0.18, a + 0.3, m, 'Sink straight down; the weight stays on the front foot.'],
          ['Drive up', 0.8, a + 0.3, a + 0.42, mg, 'Push through the front heel and stand up.'], ['Step in', 0.45, a + 0.42, a + 0.5, m, slide ? 'Pull the slider back in under the hip.' : 'Bring the back foot in beside the front one.']]), []);
      return Object.assign({ zs: 10, keys: K, equip: eq, load: _mLoad(eq, [20, 10], 18), dbAxis: 'x', track: eq === 'barbell' ? null : 'hip', rise: df, deficit: !!df, cam: { k: oh ? 0.74 : 0.84 }, kbUp: oh,
        props: df ? [['box', 12, 54, 0, df, -26, 26, 'wood']] : null }, _mSeq(rows, walk ? [0, 1, 2, 3] : [1, 2, 5, 6])); }
  }
  /* feat 733 — warrior: the yoga holds. 1: a long lunge, the back foot flat and turned out, the hips square, the arms
     overhead and the gaze up. 2: the feet wide apart across the body, the front knee bent out over its foot (turned to the
     side), the back leg straight, the arms out level and the head turned over the front hand. */
  if (o.warrior) { const two = +o.warrior === 2;
    const ft = two ? [{ to: [0, RS.ankleY, 62], pole: [0, 0.2, 1], toeOut: 90 }, { to: [0, RS.ankleY, 62], pole: [1, 0.3, 0.2], toeOut: -5, flat: true }] : [{ to: [40, RS.ankleY, 10], pole: [1, 0.3, 0.2] }, { to: [-60, RS.ankleY, 12], pole: [1, 0.2, 0.2], toeOut: 45, flat: true }];
    const st = two ? { pelvis: [0, 76], pz: 0, trunk: 90, legs: ft, arms: { f: 0, a: 30, e: 6 }, look: 0, hy: 0 } : { pelvis: [-10, 77], trunk: 90, legs: ft, arms: { f: 174, a: 6, e: 2 }, look: 8 };
    const w = two ? { pelvis: [0, 65], pz: 12, trunk: 90, legs: ft, arms: { f: 0, a: 90, e: 0 }, look: 0, hy: 70 } : { pelvis: [0, 69], trunk: 93, legs: ft, arms: { f: 174, a: 6, e: 2 }, look: 22 };
    return _mSpec({ keys: [[0, st], [1, w]], zs: two ? 62 : 11, equip: 'none', noPath: true, cam: { k: two ? 0.8 : 0.84 }, view0: two ? 'front' : 'three' },
      { start: 'bottom', t: [1.5, 0.5, 1.5, 30], m: two ? { quads: 0.9, glutes: 0.7, adductors: 0.6, delts: 0.5, abs: 0.3 } : { quads: 0.9, glutes: 0.7, hipFlexors: 0.5, delts: 0.5, abs: 0.4 }, lab: ['Release', 'Set', 'Sink', 'Hold'],
        cue: two ? ['Straighten the front leg and lower the arms.', 'Feet wide, the front foot turned out, the back foot in a little.', 'Bend the front knee out over the ankle; the hips sink and open to the side.', 'Arms long and level, the gaze over the front hand; the back leg stays strong.']
          : ['Straighten the front leg; lower the arms.', 'A long stance, the back foot flat and turned out, the hips square to the front.', 'Bend the front knee over the ankle and reach the arms overhead.', 'Lift through the chest and look up; press the back heel down.'] });
  }
  if (o.atg) { legs[1] = { to: [-40, 17 - df, 10], pole: [1, -1, 0.1], fdir: -62 }; }
  if (o.twist) {   /* feat 734 — twist: the plate held at arm's length; at the bottom the trunk turns toward the front leg (tw -35 turns the chest toward +z, where the front foot is) and the plate goes with it */
    const T = 35 * Math.PI / 180, lat = [-Math.sin(T), Math.cos(T)], fw = [Math.cos(T), Math.sin(T)], sc = [4.6, 102.7], c = [sc[0] + 62 * fw[0], 96.7, 62 * fw[1]];
    const bot = { pelvis: [1, 51], trunk: 86, twist: -35, legs, arms: [{ to: [c[0] + 22 * lat[0], c[1], c[2] + 22 * lat[1]], pole: [0, -1, 0.3] }, { to: [c[0] - 22 * lat[0], c[1], -(c[2] - 22 * lat[1])], pole: [0, -1, 0.3] }] };
    const top = { pelvis: [-2, 84], trunk: 88, twist: 0, legs, arms: { to: [61.8, 129.8, 22], pole: [0, -1, 0.3] } };
    return _mSpec({ keys: [[0, bot], [1, top]], equip: eq, load: 10, noPath: true, view0: 'three' }, { t: [1.8, 0.6, 1.3, 0.4], m: { quads: 1, glutes: 0.9, obliques: 0.8, abs: 0.6, delts: 0.6 }, lab: ['Lower', 'Turn', 'Drive', 'Stand'],
      cue: ['Drop the back knee, the plate held out at chest height.', 'Turn the trunk and the plate over the front leg; the hips stay square.', 'Turn back to the middle and drive up through the front foot.', 'Stand tall, arms long.'] }); }   // feat 733 — atg: the knees-over-toes split squat, the hips forward and low, the front knee well past the toes, the back knee to the floor
  return _mSpec({ keys: [[0, Object.assign({ pelvis: o.atg ? [18, 45] : [1, 51 - df * 0.6], trunk: o.atg ? 90 : 86, legs, arms }, bar)], [1, Object.assign({ pelvis: [-2, 84], trunk: 88, legs, arms }, bar)]], equip: eq, cam: oh ? { k: 0.74 } : undefined, kbUp: oh, load: _mLoad(eq, [20, 10], 18), dbAxis: 'x', track: eq === 'barbell' ? null : 'hip',
    rise: df, deficit: !!df, props: bg ? rsProp.bench(-96, -52, 46) : df ? [['box', 12, 54, 0, df, -6, 26, 'wood']] : null },
    { t: [1.8, 0.3, 1.3, 0.5], m: { quads: 1, glutes: 0.9, adductors: 0.5, hams: 0.4, calves: 0.3, abs: 0.4 }, lab: ['Lower', 'Bottom', 'Drive', 'Stand'],
      cue: ['Drop the back knee straight down. Front shin near vertical, trunk tall.', 'Back knee hovers above the floor; weight through the whole front foot.', 'Push the floor away through the front heel and mid-foot: hips rise straight up.', 'Stand tall with the hips square to the front.'] });
};

// ---- hinge (everything that is not one of the 27 hand-solved deadlifts) ----
RS_MOTIONS['hinge'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell');
  if (o.swing) {   /* feat 658 — a swing is not a slow hinge: the bell is hiked back between the legs, the hips snap, and it floats up to chest height on straight arms */
    const e2 = eq === 'dumbbell' ? 'dumbbell' : 'kettlebell', one = !!(o.alt || o.uni), off = { f: -8, a: 16, e: 14, free: true }, arm = (f, e) => one ? [{ f, a: 3, e }, off] : { f, a: -12, e };   // a one-arm or alternating swing: the other arm hangs free
    /* feat 730 — hth: hand to hand. Two swings per cycle; at the top the bell changes hands (the alternating swing, the
       juggles), drawn under whichever hand holds it. dbl: a bell in each hand. stag: one foot half a step back. amer: the
       American swing, up to straight arms overhead. */
    const ft = o.stag ? [{ to: [10, RS.ankleY, 13], pole: [1, 0.3, 0.2] }, { to: [-26, RS.ankleY + 4, 13], pole: [1, 0.3, 0.2], fdir: -40 }] : _mFeet(17);
    if (o.hth) { const B = (h, f, e) => [h ? off : { f, a: 3, e }, h ? { f, a: 3, e } : off], top = { pelvis: [-1, RS_HIP - 0.5], trunk: 91, legs: ft, arms: { f: 88, a: -15, e: 6 }, look: 0 },
        bot = h => ({ pelvis: [-25, 88], trunk: 33, legs: ft, arms: B(h, -30, 4), look: 16 }), mid = h => ({ pelvis: [-6, RS_HIP - 2], trunk: 78, legs: ft, arms: B(h, 30, 5), look: 4 });
      const bell = J => { const a = J.arms[J.s >= 0.25 && J.s < 0.75 ? 1 : 0], g = a.grip, u = _rv.norm([g[0] - a.sh[0], g[1] - a.sh[1], 0]), c = [g[0] + u[0] * 11, g[1] + u[1] * 11, g[2]];
        return [['ball', c, 8.5, 'iron', 0.3], ['cap', [g[0], g[1], g[2] - 5], [g[0], g[1], g[2] + 5], 1.3, 1.3, 'iron']]; };
      const m = { glutes: 1, hams: 0.9, erectors: 0.6, abs: 0.6, forearms: 0.7, obliques: 0.3 };
      return Object.assign({ zs: 17, keys: [[0, bot(0)], [0.125, mid(0)], [0.25, top], [0.375, mid(1)], [0.5, bot(1)], [0.625, mid(1)], [0.75, top], [0.875, mid(0)], [1, bot(0)]], equip: 'none', noPath: true, view0: 'three', props: bell },
        _mSeq([['Snap', 0.5, 0, 0.25, m, 'Snap the hips; the bell floats up in one hand.'], ['Switch', 0.5, 0.25, 0.5, m, 'At the top the other hand takes it, and it falls back between the legs.'],
          ['Snap', 0.5, 0.5, 0.75, m, 'Hike, then snap again with the other hand.'], ['Switch', 0.5, 0.75, 1, m, 'Hand it back at the top; let it fall into the next hike.']], [0, 2])); }
    /* feat 769 — the bell continues the line of the arm (it was drawn straight up from the hands, even between the legs).
       stop: each rep parked on the floor a foot ahead and hiked from a dead stop; walk: a step through on every swing, the
       lead foot changing; ship: pirate ships, the bell held by the horns at arm's length and swung from side to side like a
       pendulum, high at each end; combo: a swing, then a reverse lunge with the bell hanging, then a high pull. */
    const line = (J, i, a) => { const g = e2 === 'kettlebell' && !one && !o.dbl ? [(J.arms[0].grip[0] + J.arms[1].grip[0]) / 2, (J.arms[0].grip[1] + J.arms[1].grip[1]) / 2, 0] : a.grip, s0 = e2 === 'kettlebell' && !one && !o.dbl ? [J.shd[0], J.shd[1], 0] : a.sh; return _rv.norm(_rv.sub(g, s0)); };
    const swingM = { glutes: 1, hams: 0.9, erectors: 0.6, abs: 0.5, forearms: 0.5 }, kb1 = e2 === 'kettlebell' && !one && !o.dbl;
    if (o.stop) { const K = q => ({ pelvis: q[0], trunk: q[1], legs: ft, arms: arm(q[2], 4), look: q[3] }), F0 = K([[-26, 70], 22, 14, 20]), HK = K([[-25, 88], 33, -30, 16]), MD = K([[-6, RS_HIP - 2], 78, 30, 4]), TP = K([[-1, RS_HIP - 0.5], 91, 88, 0]);
      return Object.assign({ zs: 17, keys: [[0, F0], [0.2, HK], [0.4, MD], [0.55, TP], [0.7, MD], [0.85, HK], [1, F0]], equip: e2, load: 24, kbOne: kb1, uni: one, dbAxis: 'z', kbDir: line },
        _mSeq([['Hike', 0.5, 0, 0.2, swingM, 'From the bell parked a foot ahead, hike it back between the legs.'], ['Snap', 0.45, 0.2, 0.55, swingM, 'Snap the hips; it floats to chest height.'], ['Float', 0.25, 0.55, 0.55, swingM, 'Tall and tight at the top.'],
          ['Fall', 0.45, 0.55, 0.85, swingM, 'Let it fall back between the legs.'], ['Park', 0.6, 0.85, 1, { hams: 0.6, glutes: 0.5 }, 'Swing it forward and set it down on the floor.'], ['Dead stop', 1.0, 1, 1, { hams: 0.4 }, 'A full stop: no rebound into the next rep.']], [0, 1])); }
    if (o.walk) { const st = (a, b) => [{ to: [a, RS.ankleY, 14], pole: [1, 0.3, 0.2], fdir: 0 }, { to: [b, RS.ankleY, 14], pole: [1, 0.3, 0.2], fdir: 0 }], SQ = st(0, 0), RF = st(10, -16), LF = st(-16, 10);
      const HK = L => ({ pelvis: [-22, 84], trunk: 33, legs: L, arms: arm(-30, 4), look: 16 }), TP = L => ({ pelvis: [-1, RS_HIP - 2], trunk: 90, legs: L, arms: arm(86, 6), look: 0 });
      return Object.assign({ zs: 17, keys: [[0, HK(SQ)], [1 / 6, TP(RF)], [2 / 6, HK(RF)], [3 / 6, TP(LF)], [4 / 6, HK(LF)], [5 / 6, TP(SQ)], [1, HK(SQ)]], equip: e2, load: 24, kbOne: kb1, uni: one, dbAxis: 'z', kbDir: line, view0: 'three' },
        _mSeq([['Swing and step', 0.6, 0, 1 / 6, swingM, 'Snap the hips and step one foot forward as the bell floats.'], ['Hike', 0.5, 1 / 6, 2 / 6, swingM, 'Hike it back between the feet in the new stance.'], ['Swing and step', 0.6, 2 / 6, 3 / 6, swingM, 'Swing again and bring the back foot through.'],
          ['Hike', 0.5, 3 / 6, 4 / 6, swingM, 'Hike between the feet.'], ['Swing and step', 0.6, 4 / 6, 5 / 6, swingM, 'Swing and square the feet.'], ['Hike', 0.5, 5 / 6, 1, swingM, 'Hike and go again.']], [0, 1])); }
    if (o.ship) { const P = (tw, a, b) => ({ pelvis: [-2, RS_HIP - 5], trunk: 88, twist: tw, legs: ft, arms: [{ to: a, pole: [0, -1, 0.4] }, { to: b, pole: [0, -1, 0.4] }], look: 0 }), m = { obliques: 0.9, delts: 0.7, abs: 0.7, forearms: 0.5 };   /* the hands placed: an angle-form arm does not follow the trunk's turn */
      return Object.assign({ zs: 17, keys: [[0, P(-38, [38, 124, -23], [38, 124, 33])], [0.5, P(0, [46, 96, 5], [46, 96, 5])], [1, P(38, [38, 124, 33], [38, 124, -23])]], equip: e2, load: 16, kbOne: kb1, uni: one, dbAxis: 'z', kbDir: line, view0: 'front', cam: { k: 0.8 } },
        _mSeq([['Swing', 0.8, 0, 1, m, 'Swing the bell down through the middle and up to the other side, arms long, the trunk turning with it.'], ['Swing back', 0.8, 1, 0, m, 'And back: high at each end like a ship rocking, feet planted.']], [0, 0])); }
    if (o.combo) { const SQ = [0, 1].map(() => ({ to: [0, RS.ankleY, 17], pole: [1, 0.3, 0.2], fdir: 0 })), LG = [{ to: [16, RS.ankleY, 13], pole: [1, 0.3, 0.2], fdir: 0 }, { to: [-58, 16, 12], pole: [0.3, -1, 0], fdir: -50 }];
      const K = (pv, tr, h, pl, L, lk) => ({ pelvis: pv, trunk: tr, legs: L || SQ, arms: { to: h, pole: pl }, look: lk || 0 }), dn = [0, -1, 0.5];
      const seq = [[0, K([-25, 88], 33, [-2, 56, 4], [0, -0.3, 1], null, 16), 'line'], [0.12, K([-6, RS_HIP - 2], 78, [30, 90, 6], dn), 'line'], [0.24, K([-1, RS_HIP - 0.5], 91, [56, 122, 6], dn), 'line'], [0.36, K([-1, RS_HIP - 0.6], 90, [10, 84, 6], dn), 'hang'],
        [0.52, K([-8, 52], 86, [8, 44, 6], dn, LG), 'hang'], [0.68, K([-1, RS_HIP - 0.6], 90, [10, 84, 6], dn), 'hang'], [0.84, K([-1, RS_HIP - 0.6], 90, [16, 130, 6], [0.2, 0.8, 1]), 'hang'], [1, K([-25, 88], 33, [-2, 56, 4], [0, -0.3, 1], null, 16), 'line']];
      const sm = x => x * x * (3 - 2 * x), dirAt = (J, i, a) => { const k = Math.max(0, seq.findIndex((q, j) => j < seq.length - 1 && J.s >= q[0] && J.s <= seq[j + 1][0])), f = sm((J.s - seq[k][0]) / (seq[k + 1][0] - seq[k][0])), d = md => md === 'hang' ? [0, -1, 0] : line(J, i, a), p = d(seq[k][2]), q = d(seq[k + 1][2]);
        return _rv.norm([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]); };
      const m = { glutes: 0.9, hams: 0.7, quads: 0.6, traps: 0.5, delts: 0.5 };
      return Object.assign({ zs: 17, keys: seq.map(q => [q[0], q[1]]), equip: e2, load: 16, kbOne: kb1, uni: one, dbAxis: 'z', kbDir: dirAt, view0: 'three' },
        _mSeq([['Swing', 0.8, 0, 0.24, swingM, 'Swing the bell up to chest height.'], ['Settle', 0.5, 0.24, 0.36, { abs: 0.4 }, 'Let it come down to hang in front of the hips.'], ['Reverse lunge', 0.8, 0.36, 0.52, { quads: 0.9, glutes: 0.8 }, 'Step one foot back into a lunge, the bell hanging.'],
          ['Stand', 0.7, 0.52, 0.68, { quads: 0.8, glutes: 0.8 }, 'Drive up through the front foot.'], ['High pull', 0.5, 0.68, 0.84, { traps: 1, delts: 0.8 }, 'Pull the bell to the chest, elbows high and wide.'], ['Hike', 0.6, 0.84, 1, swingM, 'Drop it back between the legs and go again.']], [0, 0])); }
    const arm2 = (f, e) => o.dbl ? { f, a: 9, e } : arm(f, e);
    return _mSpec({ keys: [[0, { pelvis: [-25, 88], trunk: 33, legs: ft, arms: arm2(-30, 4), look: 16 }], [0.55, { pelvis: [-6, RS_HIP - 2], trunk: 78, legs: ft, arms: arm2(30, 5), look: 4 }], [1, { pelvis: [-1, RS_HIP - 0.5], trunk: o.amer ? 93 : 91, legs: ft, arms: o.amer ? { f: 172, a: 3, e: 4 } : arm2(88, 6), look: o.amer ? 6 : 0 }]],
      equip: e2, load: 24, zs: 17, cam: o.amer ? { k: 0.74, dy: 24 } : undefined, kbOne: e2 === 'kettlebell' && !one && !o.dbl, oneDb: e2 === 'dumbbell' && !one, uni: one, kbUp: true, kbDir: line, dbAxis: 'z' },   // one bell in two hands, unless it is a one-arm or alternating swing
      { start: 'bottom', t: [0.75, 0.12, 0.5, 0.22], m: { glutes: 1, hams: 0.9, erectors: 0.6, abs: 0.5, delts: 0.3, forearms: 0.5, lats: 0.3 }, lab: ['Hike back', 'Loaded', 'Snap', 'Float'],
        cue: ['Let the bell fall and hike it back high between the legs; the forearms touch the inner thighs.', 'Hips back, shins near vertical, back flat. This is a hinge, not a squat.', 'Snap the hips forward and stand tall; the arms are ropes.', 'The bell floats to chest height on its own. Glutes and abs tight, then let it fall.'] });
  }
  /* feat 736 — gm: the good morning. The load rides on the upper back (barS turns with the trunk: 5 behind, 3 up along it),
     the hands holding the bar wide; hips back with soft knees until the trunk is nearly level, then drive them through.
     seat: on a bench, the hips stay put and only the trunk folds forward over the thighs. A band runs from under the feet
     to the bar's place on the neck; a sandbag or a mace sits where the bar would. */
  if (o.gm) { const bs = t => { const r = t * Math.PI / 180; return [-5 * Math.sin(r) + 3 * Math.cos(r), 5 * Math.cos(r) + 3 * Math.sin(r)]; }, A = { grip: 40, pole: [-0.6, -1, 0.3] }, seat = !!o.seat;
    const sl = { to: [40, RS.ankleY, 18], pole: [0.3, 1, 0.2] }, k = (p, t, lk) => ({ pelvis: p, trunk: t, legs: seat ? sl : _mFeet(13), arms: A, barS: bs(t), look: lk });
    return _mSpec({ keys: [[0, k(seat ? [0, 56] : [-24, 86], seat ? 30 : 18, 22)], [1, k(seat ? [0, 56] : [-2, RS_HIP - 0.5], seat ? 90 : 87, 0)]], equip: eq === 'band' ? 'band' : 'barbell', load: _mLoad('barbell', [20, 10], 20), zs: 13,
      lineFrom: [0, 2, 0], seated: seat, props: seat ? rsProp.seat(-16, 16, 50) : null },
      { t: [2.6, 0.5, 1.4, 0.5], m: { hams: 1, glutes: 0.9, erectors: 0.9, abs: 0.3 }, lab: ['Hinge', 'Stretch', 'Drive up', 'Top'],
        cue: seat ? ['Fold forward from the hips over the thighs, the back flat.', 'Chest toward the thighs; feel the hamstrings and low back stretch.', 'Lift the chest back up with the back and glutes.', 'Sit tall, the bar on the traps.']
          : ['Push the hips back with soft knees; the bar stays on the traps.', 'Stop when the trunk is nearly level or the back wants to round.', 'Drive the hips forward to stand; the hamstrings and glutes do it.', 'Tall, the bar tight on the back.'] }); }
  /* feat 734 — pdl: the plate deadlift. A plate lies flat on the floor in front of the toes; hinge and bend the knees to
     grip its rim at 3 and 9, then stand, holding it flat at arm's length in front of the thighs. */
  if (o.pdl) { const ft = _mFeet(13), k0 = { pelvis: [-24, 52], trunk: 18, legs: ft, arms: { to: [40, 4.5, 22], pole: [-0.2, 0.2, 1] }, look: 22 }, k1 = { pelvis: [-2, RS_HIP - 0.5], trunk: 87, legs: ft, arms: { to: [34, 90, 22], pole: [-0.3, -1, 0.4] }, look: 0 };
    const km = { pelvis: [-14, 72], trunk: 45, legs: ft, arms: { to: [37, 45, 22], pole: [-0.3, -0.4, 1] }, look: 12 };   // halfway: the hands rise in front of the knees, within reach the whole way
    return _mSpec({ keys: [[0, k0], [0.5, km], [1, k1]], equip: 'dumbbell', load: 20, zs: 13 },
      { start: 'bottom', t: [1.8, 0.4, 1.2, 0.6], m: { glutes: 0.9, hams: 0.8, erectors: 0.7, quads: 0.6, forearms: 0.9, traps: 0.4 }, lab: ['Lower', 'Grip', 'Stand', 'Top'],
        cue: ['Hinge and bend the knees to set the plate back down flat.', 'Fingers under the rim at 3 and 9 o\'clock, back flat, arms long.', 'Stand up; the plate stays flat and close.', 'Tall, the plate level at arm\'s length; the grip is the hard part.'] }); }
  /* feat 721 — floor: a deadlift from the floor, the plates resting on it at the bottom (hips low, knees bent, shoulders over
     the bar); sumo: feet wide and turned out, the hands inside the knees, the chest more upright. stretch: a standing
     hamstring stretch, no weight, the hands toward the feet. */
  /* feat 752 — clean: the clean's start, the hips lower and the chest up, pulled slowly. car: the handles of a car-deadlift
     frame at the sides, a car on its far end. axle: a thick axle. */
  if (o.floor) { const R = Math.PI / 180, tr = o.car ? 46 : o.clean ? 42 : o.sumo ? 48 : o.trap ? 44 : 34, py = (o.car ? 44 : 24) + RS.arm - RS.trunk * Math.sin(tr * R), px = 5 - RS.trunk * Math.cos(tr * R), ft = o.sumo ? Object.assign(_mFeet(38), { toeOut: 40 }) : _mFeet(13), ar = { f: 0, a: o.clean ? 15 : o.car ? 4 : o.sumo ? 3 : o.trap ? 6 : 11, e: 3 },
      trap = J => { const g = J.arms.map(a => a.grip), c = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], y = c[1], V = [[30, 0], [15, 34], [-15, 34], [-30, 0], [-15, -34], [15, -34]].map(v => [c[0] + v[0], y, v[1]]);   // the trap bar: a hexagon round the feet, handles at the sides, sleeves out to the plates
        return V.map((v, i) => ['cap', v, V[(i + 1) % 6], 1.6, 1.6, 'steel']).concat([1, -1].reduce((r, k) => r.concat([['cap', [c[0] - 8, y, 27 * k], [c[0] + 8, y, 27 * k], 1.9, 1.9, 'steel'], ['cap', [c[0] - 15, y, 27 * k], [c[0] - 8, y, 27 * k], 1.6, 1.6, 'steel'], ['cap', [c[0] + 8, y, 27 * k], [c[0] + 15, y, 27 * k], 1.6, 1.6, 'steel'], ['cap', [c[0], y, 34 * k], [c[0], y, 72 * k], 2.4, 2.4, 'steel'], ['disc', [c[0], y, 54 * k], 22.5, 'z', 'p25', 4]]), [])); };
    const car = J => { const out = []; J.arms.forEach((a, i) => { const sd = i ? -1 : 1, g = a.grip; out.push(['cap', [g[0] - 8, g[1], g[2]], [g[0] + 8, g[1], g[2]], 1.9, 1.9, 'steel'], ['cap', [g[0] + 8, g[1], g[2]], [150, 8, sd * 32], 2.4, 2.4, 'machine']); });
      return out.concat([['cap', [150, 8, -34], [150, 8, 34], 2.4, 2.4, 'machine'], ['box', 150, 260, 24, 62, -74, 74, 'machine'], ['disc', [178, 31, 64], 31, 'z', 'iron', 18], ['disc', [178, 31, -64], 31, 'z', 'iron', 18]]); };
    return _mSpec({ keys: [[0, { pelvis: [px, py], trunk: tr, legs: ft, arms: ar, look: 16 }], [1, { pelvis: [-2, RS_HIP - 0.5], trunk: 87, legs: ft, arms: ar }]],
      equip: o.trap || o.car ? 'none' : eq, load: _mLoad(eq, [25, 20, 10], 24), dbAxis: 'z', zs: o.sumo ? 38 : 13, kbOne: eq === 'kettlebell', props: o.trap ? trap : o.car ? car : null, axle: !!o.axle },
      { start: 'bottom', t: o.clean ? [2.0, 0.5, 2.4, 0.5] : [1.8, 0.5, 1.3, 0.5], m: o.sumo ? { glutes: 1, quads: 0.7, adductors: 0.8, hams: 0.7, erectors: 0.7, forearms: 0.6, traps: 0.4 } : o.car ? { glutes: 1, quads: 0.8, hams: 0.8, erectors: 0.9, traps: 0.8, forearms: 0.9 } : { glutes: 1, hams: 0.9, erectors: 0.9, quads: o.clean ? 0.8 : 0.5, lats: 0.5, forearms: o.axle ? 1 : 0.6, traps: 0.5 },
        lab: ['Lower', 'Floor', 'Pull', 'Lockout'],
        cue: ['Lower it the way it came up, hips back first, bar close to the legs, back to the floor.', o.sumo ? 'Feet wide, toes out, shins near vertical; hands inside the knees, chest up.' : 'Bar over mid-foot, shins touching it, hips above the knees, back flat, lats tight.',
          o.sumo ? 'Push the floor apart with the feet; the hips and chest rise together.' : 'Push the floor away; the bar drags up the shins and thighs.', 'Stand tall: hips through, glutes squeezed, no lean back.'] }); }
  if (o.stretch) { const ar = { f: 0, a: 6, e: 4 };
    return _mSpec({ keys: [[0, { pelvis: [-2, RS_HIP - 0.5], trunk: 87, legs: _mFeet(10), arms: ar }], [1, { pelvis: [-20, RS_HIP - 2], trunk: -10, curl: 0.35, legs: _mFeet(10), arms: ar, look: 0 }]], equip: 'none', noPath: true },
      { start: 'top', t: [2.0, 1.0, 2.5, 20], m: { hams: 1, calves: 0.4, erectors: 0.3 }, lab: ['Rise', 'Tall', 'Fold', 'Hold'],
        cue: ['Roll back up slowly, head last.', 'Feet hip-width, knees soft.', 'Hinge at the hips and let the hands hang toward the feet.', 'Breathe out and let the hamstrings lengthen; no bouncing.'] }); }
  /* feat 752 — rackpull: the bar starts on a rack's pins at the knee and is pulled from a dead stop. */
  if (o.rackpull) { const pins = rsProp.uprights(-14, 190, 58).concat(rsProp.uprights(40, 190, 58), [1, -1].map(sd => ['cap', [-24, 50, sd * 52], [50, 50, sd * 52], 1.6, 1.6, 'steel']));
    return _mSpec({ keys: [[0, { pelvis: [-18, 89], trunk: 38, legs: _mFeet(13), arms: { f: 0, a: 11, e: 3 }, look: 16 }], [1, { pelvis: [-2, RS_HIP - 0.5], trunk: 87, legs: _mFeet(13), arms: { f: 0, a: 11, e: 3 } }]], equip: eq, load: _mLoad(eq, [25, 10], 24), dbAxis: 'z', zs: 13, kbOne: eq === 'kettlebell', props: pins },
      { start: 'bottom', t: [1.6, 0.6, 1.2, 0.6], m: { glutes: 1, erectors: 0.9, traps: 0.9, hams: 0.7, forearms: 0.8, lats: 0.6 }, lab: ['Lower', 'On the pins', 'Pull', 'Lockout'],
        cue: ['Lower it back onto the pins and let it settle.', 'The bar rests on the pins at the knees; shoulders over it, back flat.', 'Pull from a dead stop: drive the hips through.', 'Lock out tall, shoulders back, no lean.'] }); }
  return _mSpec({ keys: [[0, { pelvis: [-23, 87], trunk: 28, legs: _mFeet(13), arms: { f: 0, a: 11, e: 3 }, look: 20 }], [1, { pelvis: [-2, RS_HIP - 0.5], trunk: 87, legs: _mFeet(13), arms: { f: 0, a: 11, e: 3 } }]],
    equip: eq, load: _mLoad(eq, [25, 10], 24), dbAxis: 'z', zs: 13, kbOne: eq === 'kettlebell', lineFrom: eq === 'band' ? [0, 2, 0] : [-96, 14, 0], props: eq === 'cable' ? rsProp.tower(-100, 60) : null },
    { t: [2.6, 0.5, 1.4, 0.5], m: { hams: 1, glutes: 0.9, erectors: 0.8, lats: 0.4, forearms: 0.5 }, lab: ['Hinge down', 'Stretch', 'Drive up', 'Top'],
      cue: ['Push the hips straight back with soft knees; the weight stays close to the legs.', 'Stop when the hamstrings stop you, back still flat.', 'Hips forward to stand: pull with the hamstrings, finish with the glutes.', 'Tall and tight. Reset the breath.'] });
};

// ================= batch 2: shoulders, arms, chest isolation =================
const _mSeat = (t) => ({ pelvis: [0, 56], trunk: t || 90, legs: { to: [40, RS.ankleY, 14], pole: [0.3, 1, 0.2] } });
const _mBent = (t) => ({ pelvis: [-34, 84], trunk: t || 22, legs: _mFeet(14), look: 14 });
const _mSupine = (h) => ({ pelvis: [20, (h || 45) + 6], trunk: 177, legs: { to: [60, RS.ankleY, 24], pole: [0.4, 1, 0.3] }, look: 0 });
const _mTower = (x, h) => rsProp.tower(x, h);

RS_MOTIONS['shrug'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell'); const body = _mStand(), bb = eq === 'barbell' || eq === 'cable';
  if (o.upright) {      // the upright row: elbows lead, the bar climbs the body
    const hang = Math.sqrt(RS.arm ** 2 - 49);
    return _mSpec({ keys: [[0, Object.assign({}, body, { barS: [7, -hang], arms: { grip: 13, pole: [0, 0.3, 1] } })], [1, Object.assign({}, body, { barS: [9, -9], shrug: 3, arms: { grip: 13, pole: [0, 0.8, 1] } })]],
      equip: eq === 'dumbbell' ? 'dumbbell' : eq, load: _mLoad(eq, [10, 5], 14), smallPlates: true, dbAxis: 'z', lineFrom: eq === 'band' ? [0, 2, 0] : [40, 10, 0], props: eq === 'cable' ? _mTower(46, 40) : null },
      { start: 'bottom', t: [2.0, 0.3, 1.2, 0.6], m: { delts: 1, traps: 0.9, biceps: 0.5, forearms: 0.5 }, lab: ['Lower', 'Hang', 'Pull', 'Top'],
        cue: ['Lower slowly until the arms are long.', 'Stand tall, hands just inside shoulder width, bar against the thighs.', 'Lead with the elbows: they travel up and out, the bar stays close to the body.', 'Elbows at shoulder height, no higher. Wrists stay below them.'] });
  }
  /* feat 754 — trap: the trap bar, the hands at the sides in its handles. behind: the bar behind the hips. snatch: the
     wide snatch grip. hooks, fat: lifting hooks, thick grips. kelso: chest down on an incline bench, arms hanging, and
     the shoulder blades pinch back rather than up. */
  if (o.kelso) { const R = Math.PI / 180, pel = [-10, 93.5], tr = 45, cf = [Math.sin(tr * R), -Math.cos(tr * R)], sh = [pel[0] + RS.trunk * Math.cos(tr * R), pel[1] + RS.trunk * Math.sin(tr * R)], k = pr => ({ pelvis: pel, trunk: tr, legs: _mFeet(12), arms: { f: 0, a: 6, e: 3 }, prot: pr, look: -20 });
    const pad = [['cap', [pel[0] + cf[0] * 13, pel[1] + cf[1] * 13, 0], [sh[0] + cf[0] * 13 + 6, sh[1] + cf[1] * 13 + 6, 0], 6, 6, 'pad'], ['cap', [pel[0] + cf[0] * 13, pel[1] + cf[1] * 13 - 4, 0], [pel[0] + 6, 0, 0], 2.6, 2.6, 'machine'], ['cap', [sh[0] + cf[0] * 13, sh[1] + cf[1] * 13 - 4, 0], [sh[0] + 14, 0, 0], 2.6, 2.6, 'machine']];
    return _mSpec({ keys: [[0, k(3)], [1, k(-4)]], equip: eq, load: _mLoad(eq, [10, 5], 14), smallPlates: true, dbAxis: 'x', props: pad },
      { start: 'bottom', t: [1.4, 0.3, 1.0, 1.0], m: { traps: 1, delts: 0.5, lats: 0.3, forearms: 0.5 }, lab: ['Release', 'Spread', 'Pinch', 'Hold'],
        cue: ['Let the shoulder blades spread apart round the ribs.', 'Chest on the incline pad, arms hanging straight.', 'Pinch the shoulder blades together; the arms stay straight, the elbows do not bend.', 'Hold the squeeze for a second.'] }); }
  const arms = o.trap ? { f: 0, a: 6, e: 3 } : o.behind ? { f: -16, a: 6, e: 4 } : o.snatch ? { f: 0, a: 30, e: 3 } : { f: 0, a: bb ? 4 : 8, e: 3 };
  const tbar = J => { const g = J.arms.map(a => a.grip), c = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], y = c[1], V = [[30, 0], [15, 34], [-15, 34], [-30, 0], [-15, -34], [15, -34]].map(v => [c[0] + v[0], y, v[1]]);
    return V.map((v, i) => ['cap', v, V[(i + 1) % 6], 1.6, 1.6, 'steel']).concat([1, -1].reduce((r, k) => r.concat([['cap', [c[0] - 8, y, 27 * k], [c[0] + 8, y, 27 * k], 1.9, 1.9, 'steel'], ['cap', [c[0] - 15, y, 27 * k], [c[0] - 8, y, 27 * k], 1.6, 1.6, 'steel'], ['cap', [c[0] + 8, y, 27 * k], [c[0] + 15, y, 27 * k], 1.6, 1.6, 'steel'],
      ['cap', [c[0], y, 34 * k], [c[0], y, 70 * k], 2.2, 2.2, 'steel'], ['disc', [c[0], y, 56 * k], 22.5, 'z', 'p20', 4]]), [])); };
  const fatP = J => J.arms.map(a => ['cap', [a.grip[0], a.grip[1], a.grip[2] - 6], [a.grip[0], a.grip[1], a.grip[2] + 6], 3.1, 3.1, 'iron']);
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms, shrug: -1.5 })], [1, Object.assign({}, body, { arms, shrug: 6.5 })]], equip: o.trap ? 'none' : eq, load: _mLoad(eq, [25, 25], 36), dbAxis: 'x', lineFrom: eq === 'band' ? [0, 2, 0] : [40, 10, 0], hooks: !!o.hooks,
    props: o.trap ? tbar : o.fat ? fatP : eq === 'cable' ? _mTower(46, 40) : null },
    { start: 'bottom', t: [1.6, 0.3, 0.9, 1.0], m: { traps: 1, forearms: 0.7 }, lab: ['Lower', 'Hang', 'Shrug', 'Hold'],
      cue: ['Let the shoulders sink all the way down, arms long.', 'Stand tall with straight arms. The neck stays long.', 'Shoulders straight up toward the ears. No rolling, no elbow bend.', 'Hold the top for a full second and squeeze.'] });
};

RS_MOTIONS['lateral-raise'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell'); const body = Object.assign(_mStand(), { trunk: 85 });
  /* feat 753 — machine: the lateral raise machine, seated, the elbows bent on pads that pivot beside the shoulders. half:
     1.5 reps, a full rep and then a half rep at the top. y: up and forward into a Y, thumbs up. lu: out to the sides and
     on up overhead. scap: scaption, raised 30 degrees in front of the sides, thumbs up. */
  const lm = { delts: 1, traps: 0.45 }, hang = { to: [6, -64, 7], rel: true, pole: [0, 0, 1] };
  if (o.machine) { const sb = Object.assign(_mSeat(90), { look: 0 }), at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    const pads = J => rsProp.seat(-14, 18, 50).concat([['cap', [-26, 0, 0], [-26, 150, 0], 4, 4, 'machine']], J.arms.reduce((r, a, i) => { const sd = i ? -1 : 1, el = a.el || a.grip, pc = at(a.sh, el, 0.8), out = [pc[0], pc[1], pc[2] + sd * 6];
      return r.concat([['cap', [a.sh[0] - 6, a.sh[1], a.sh[2]], [a.sh[0] - 6, a.sh[1] - 8, a.sh[2]], 2.4, 2.4, 'machine'], ['cap', [a.sh[0] - 6, a.sh[1] - 8, a.sh[2]], out, 2.2, 2.2, 'machine'], ['cap', [out[0] + 5, out[1], out[2]], [out[0] - 5, out[1], out[2]], 4.2, 4.2, 'pad']]); }, []));
    return _mSpec({ keys: [[0, Object.assign({}, sb, { arms: { f: 10, a: 10, e: 88 } })], [1, Object.assign({}, sb, { arms: { f: 10, a: 84, e: 88 } })]], equip: 'machine', load: 30, props: pads },
      { start: 'bottom', t: [2.0, 0.2, 1.1, 0.5], m: lm, lab: ['Lower', 'Bottom', 'Raise', 'Top'], cue: ['Lower the pads slowly to the sides.', 'Seated, the arms bent against the pads, shoulders down.', 'Drive the elbows out and up against the pads.', 'Elbows at shoulder height; the hands are just along for the ride.'] }); }
  /* feat 774 — one-arm cable laterals. lean: holding a post with the free hand and leaning away from the cable; behind: the
     cable crossing behind the body from a pulley behind; cuff: a cuff round the wrist instead of a handle, the hand open; fm:
     the Freemotion's swivel pulley low at the side of its frame. */
  if (eq === 'cable' && (o.lean || o.behind || o.cuff || o.fm)) { const free = o.lean ? { to: [8, 104, 44], pole: [0, -1, 0.4] } : { f: 0, a: 6, e: 4 }, bd = o.lean ? Object.assign({}, body, { lean: -12 }) : body, pz = -42, px = o.behind ? -26 : 0;
    const props = [['cap', [px, 0, pz - 6], [px, o.fm ? 210 : 190, pz - 6], 4, 4, 'machine']].concat(o.fm ? [['cap', [px, 206, pz - 6], [px + 30, 214, pz - 6], 3, 3, 'machine']] : [], o.lean ? [['cap', [8, 0, -62], [8, 190, -62], 3, 3, 'machine']] : []);
    return _mSpec({ keys: [[0, Object.assign({}, bd, { arms: [{ f: 6, a: 7, e: 12 }, free] })], [1, Object.assign({}, bd, { arms: [{ f: 12, a: 86, e: 14 }, free] })]], equip: 'cable', load: _mLoad('cable', 0, 9), dbAxis: 'x', uni: true, lineSplit: true, lineFrom: [px, 6, pz],
      props: o.cuff ? (J => props.concat([['cap', _rv.add(J.arms[0].grip, _rv.mul(_rv.norm(_rv.sub(J.arms[0].el, J.arms[0].grip)), 3)), _rv.add(J.arms[0].grip, _rv.mul(_rv.norm(_rv.sub(J.arms[0].el, J.arms[0].grip)), 10)), 4.6, 4.6, 'pad']])) : props, cam: o.lean ? { k: 0.82 } : undefined },
      { start: 'bottom', t: [2.2, 0.2, 1.1, 0.5], m: { delts: 1, traps: 0.45 }, lab: ['Lower', 'Bottom', 'Raise', 'Top'],
        cue: ['Lower it slowly across the body.', o.lean ? 'Hold the post with the free hand and lean away from the cable, the working hand across the hips.' : o.behind ? 'Side-on to the pulley, the cable running behind the body to the far hand.' : o.cuff ? 'A cuff round the wrist, the hand open: no grip at all.' : 'Beside the swivel pulley, the handle low across the body.',
          'Raise the arm out and up to shoulder height, leading with the elbow.', o.lean ? 'Shoulder height: the lean gives the side delt a longer pull.' : 'Shoulder height; the shoulder stays down.'] }); }
  if (o.half) return Object.assign({ keys: [[0, Object.assign({}, body, { arms: { f: 6, a: 7, e: 12 } })], [1, Object.assign({}, body, { arms: { f: 12, a: 86, e: 14 } })]], equip: eq, load: _mLoad(eq, 0, 9), dbAxis: 'x', lineSplit: true, lineFrom: [0, 6, -42] },
    _mSeq([['Raise', 1.1, 0, 1, lm, 'Raise all the way to shoulder height.'], ['Half down', 0.6, 1, 0.5, lm, 'Lower only halfway.'], ['Raise', 0.6, 0.5, 1, lm, 'Back up to the top: that is one and a half.'], ['Lower', 2.0, 1, 0, lm, 'Now lower all the way, slowly.']], [0, 2]));
  if (o.y || o.lu || o.scap) { const top = o.y ? { to: [24, 50, 38], rel: true, pole: [0, -1, 0.3] } : o.lu ? { to: [6, 64, 14], rel: true, pole: [0, 0, 1] } : { to: [32, -2, 55], rel: true, pole: [0, -1, 0.2] }, mid = { to: [12, -2, 62], rel: true, pole: [0, -1, 0.2] };
    const K = [[0, Object.assign({}, body, { arms: hang })]].concat(o.lu ? [[0.5, Object.assign({}, body, { arms: mid })]] : [], [[1, Object.assign({}, body, { arms: top })]]);
    return _mSpec({ keys: K, equip: eq, load: _mLoad(eq, 0, o.lu ? 4 : o.y ? 5 : 8), dbAxis: 'x', lineSplit: true, lineFrom: [0, 6, -42], cam: o.lu || o.y ? { k: 0.76, dy: 20 } : undefined },
      { start: 'bottom', t: [2.2, 0.2, 1.3, 0.5], m: o.y ? { delts: 1, traps: 0.9 } : o.lu ? { delts: 1, traps: 0.8, abs: 0.3 } : lm, lab: ['Lower', 'Bottom', 'Raise', 'Top'],
        cue: [o.lu ? 'Lower back down the same wide path.' : 'Lower slowly the way they came.', 'Weights at the sides, thumbs forward.', o.y ? 'Raise them up and forward into a Y, thumbs up.' : o.lu ? 'Raise them out to the sides, thumbs up, past shoulder height and on overhead.' : 'Raise them about 30 degrees in front of the sides, thumbs up, to shoulder height.',
          o.y ? 'Arms in a Y overhead; shoulders down.' : o.lu ? 'Straight arms overhead, the weights almost touching.' : 'Stop at shoulder height; the shoulder blades stay quiet.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 6, a: 7, e: 12 } })], [1, Object.assign({}, body, { arms: { f: 12, a: 86, e: 14 } })]], equip: eq, load: _mLoad(eq, 0, 9), dbAxis: 'x', lineSplit: true, lineFrom: [0, 6, -42] },
    { start: 'bottom', t: [2.2, 0.2, 1.1, 0.5], m: { delts: 1, traps: 0.45 }, lab: ['Lower', 'Bottom', 'Raise', 'Top'],
      cue: ['Fight the weight down for two seconds.', 'A slight lean forward, elbows soft, weights just outside the thighs.', 'Reach out to the walls, not up: lead with the elbows, pinkies no higher than the thumbs.', 'Stop at shoulder height. Shoulders stay down, away from the ears.'] });
};

RS_MOTIONS['front-raise'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell', 'cable', 'band'], 'dumbbell'); const body = _mStand();
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 5, a: 5, e: 8 } })], [1, Object.assign({}, body, { arms: { f: 92, a: 4, e: 8 } })]], equip: eq, load: _mLoad(eq, [5], 9), smallPlates: true, dbAxis: 'z', lineFrom: eq === 'band' ? [0, 2, 0] : [-40, 8, 0], props: eq === 'cable' ? _mTower(-46, 30) : null },
    { start: 'bottom', t: [2.2, 0.2, 1.2, 0.5], m: { delts: 1, pecs: 0.3, traps: 0.3, abs: 0.3 }, lab: ['Lower', 'Bottom', 'Raise', 'Top'],
      cue: ['Lower under control; do not let it drop.', 'Ribs down, glutes tight: the trunk will not rock.', 'Lift with straight-ish arms to eye level. No swing from the hips.', 'Pause level with the shoulders.'] });
};

RS_MOTIONS['rear-delt'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'cable', 'band', 'machine'], 'dumbbell');
  if (eq === 'machine' || o.seat) {     // reverse pec deck: seated facing the pad, arms sweep back level with the shoulders
    const body = Object.assign(_mSeat(88), { look: 0 });
    return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 88, a: 6, e: 12 } })], [1, Object.assign({}, body, { arms: { f: 88, a: 98, e: 14 } })]], equip: 'machine', load: 30, track: null,
      props: (J) => rsProp.seat(-14, 18, 50).concat([['cap', [16, 60, 0], [16, 128, 0], 5, 5, 'pad'], ['cap', [30, 0, 0], [30, 150, 0], 3.5, 3.5, 'machine']], J.arms.map(a => ['cap', [30, 150, a.grip[2] * 0.25], a.grip, 1.6, 1.6, 'machine'])) },
      { start: 'bottom', t: [2.0, 0.2, 1.1, 0.6], m: { delts: 1, traps: 0.7, lats: 0.2 }, lab: ['Return', 'Start', 'Sweep back', 'Squeeze'],
        cue: ['Return slowly; keep tension, do not let the stack touch.', 'Chest on the pad, arms long at shoulder height.', 'Sweep the arms back in a wide arc. Lead with the elbows, shoulders down.', 'Squeeze the rear shoulders, not the neck.'] });
  }
  const body = _mBent(20);
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 2, a: 5, e: 14 } })], [1, Object.assign({}, body, { arms: { f: 2, a: 84, e: 18 } })]], equip: eq, load: _mLoad(eq, 0, 7), dbAxis: 'x', lineSplit: true, lineFrom: [10, 6, -40] },
    { start: 'bottom', t: [2.0, 0.2, 1.1, 0.5], m: { delts: 1, traps: 0.7, erectors: 0.5, hams: 0.3 }, lab: ['Lower', 'Hang', 'Raise', 'Squeeze'],
      cue: ['Lower slowly to a hang.', 'Hinge to a flat back. Arms hang under the shoulders, elbows soft.', 'Raise out to the sides, pinkies leading, as if spreading the floor apart.', 'Pause level with the back. The trunk does not lift.'] });
};

RS_MOTIONS['triceps-ext'] = (eq, o) => {
  const body = Object.assign(_mStand(), { trunk: 84, pelvis: [-4, RS_HIP - 0.5] });
  /* feat 753 — rope: the rope, the ends spreading apart at the bottom. dual: a handle on each of two high pulleys. cross:
     the cables crossed in front of the face, each hand pulling the opposite one out and down. latbar: the long lat bar at
     the pulldown station. */
  if (o.rope || o.dual || o.cross || o.latbar) { const tm = { triceps: 1, forearms: 0.4, abs: 0.3 }, stack = [['cap', [52, 0, 0], [52, 212, 0], 4, 4, 'machine'], ['cap', [52, 210, 0], [32, 210, 0], 3, 3, 'machine']];
    const A0 = o.cross ? { to: [26, 8, -30], rel: true, pole: [0, 0.3, 1] } : { f: 6, a: o.rope ? 2 : 5, e: 112, hint: [1, 0.2, 0] }, A1 = o.cross ? { to: [4, -60, 30], rel: true, pole: [0, 0.3, 1] } : { f: 4, a: o.rope ? 13 : 5, e: 6, hint: [1, 0.2, 0] };
    const kit = J => { const g0 = J.arms[0].grip, g1 = J.arms[1].grip, out = [];
      if (o.rope) { const k = [(g0[0] + g1[0]) / 2 + 2, Math.max(g0[1], g1[1]) + 14, 0]; out.push(['cap', k, [34, 208, 0], 0.7, 0.7, 'cable'], ['cap', k, g0, 1.5, 1.5, 'canvas'], ['cap', k, g1, 1.5, 1.5, 'canvas'], ['ball', [g0[0], g0[1] - 4, g0[2]], 2.4, 'iron'], ['ball', [g1[0], g1[1] - 4, g1[2]], 2.4, 'iron']); }
      if (o.latbar) [g0, g1].forEach((g, i) => { const sd = i ? -1 : 1; out.push(['cap', g, [g[0], g[1], sd * 44], 1.3, 1.3, 'steel'], ['cap', [g[0], g[1], sd * 44], [g[0], g[1] - 4, sd * 55], 1.3, 1.3, 'steel']); });
      return out; };
    const frame = o.dual || o.cross ? [['cap', [40, 0, 66], [40, 212, 66], 4, 4, 'machine'], ['cap', [40, 0, -66], [40, 212, -66], 4, 4, 'machine'], ['cap', [40, 210, -66], [40, 210, 66], 3, 3, 'machine'], ['ball', [34, 206, 30], 4, 'steel'], ['ball', [34, 206, -30], 4, 'steel']]
      : o.latbar ? [['cap', [-40, 0, 0], [-40, 224, 0], 4, 4, 'machine'], ['cap', [-40, 224, 0], [34, 224, 0], 3, 3, 'machine'], ['ball', [34, 222, 0], 4, 'steel']] : stack.concat([['ball', [34, 208, 0], 4, 'steel']]);
    return _mSpec({ keys: [[0, Object.assign({}, body, { arms: A0 })], [1, Object.assign({}, body, { arms: A1 })]], equip: o.rope ? 'none' : eq === 'band' ? 'band' : 'cable', load: 30, cam: { k: 0.8 },
      lineSplit: !!(o.dual || o.cross), lineFrom: o.cross ? [34, 206, -30] : o.dual ? [34, 206, 30] : o.latbar ? [34, 222, 0] : [34, 208, 0], props: (o.rope || o.latbar) ? (J => frame.concat(kit(J))) : frame },
      { start: 'bottom', t: [2.0, 0.2, 1.0, 0.6], m: o.cross ? { triceps: 1, delts: 0.4, forearms: 0.4 } : tm, lab: ['Return', 'Top', 'Press down', 'Lockout'],
        cue: o.cross ? ['Let the cables draw the hands back up and across in front of the face.', 'Hands crossed in front of the face, each holding the opposite cable.', 'Pull each hand out and down to its own side, straightening the elbows.', 'Arms straight down by the sides; squeeze the triceps.']
          : ['Let the ' + (o.rope ? 'rope' : 'handles') + ' rise until the forearms pass level; elbows stay put.', 'Elbows pinned to the ribs, chest up.', o.rope ? 'Press down and pull the rope ends apart at the bottom.' : 'Press down by straightening the elbows only.', o.rope ? 'Hands apart beside the thighs; squeeze.' : 'Lock out and squeeze.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 6, a: 5, e: 112, hint: [1, 0.2, 0] } })], [1, Object.assign({}, body, { arms: { f: 4, a: 5, e: 6, hint: [1, 0.2, 0] } })]], equip: eq === 'band' ? 'band' : 'cable', load: 30, lineFrom: [34, 208, 0], cam: { k: 0.8 },
    props: [['cap', [52, 0, 0], [52, 212, 0], 4, 4, 'machine'], ['cap', [52, 210, 0], [32, 210, 0], 3, 3, 'machine'], ['ball', [34, 208, 0], 4, 'steel']] },
    { start: 'bottom', t: [2.0, 0.2, 1.0, 0.6], m: { triceps: 1, forearms: 0.4, abs: 0.3 }, lab: ['Return', 'Top', 'Press down', 'Lockout'],
      cue: ['Let the hands rise until the forearms pass level; elbows stay put.', 'Elbows pinned to the ribs, chest up, a slight lean in.', 'Press down by straightening the elbows only. The upper arms do not move.', 'Lock out and squeeze. Shoulders stay down, wrists straight.'] });
};

RS_MOTIONS['overhead-ext'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell', 'cable', 'band'], 'dumbbell'); const body = o.seat ? _mSeat(90) : _mStand();
  /* feat 717 — one arm: the hand behind the head on its own side, the elbow by the ear; the other hand rests */
  const one = (x, y, pl) => o.uni ? { arms: [{ to: [x, y, -10], rel: true, pole: pl }, { f: 0, a: 8, e: 6 }] } : {};
  return _mSpec({ keys: [[0, Object.assign({}, body, { barS: [-13, 4], arms: { grip: 5, pole: [0.6, 1, 0.5] }, look: 6 }, one(-15, 4, [0.6, 1, 0.3]))], [1, Object.assign({}, body, { barS: [-1, 66], arms: { grip: 5, pole: [0.6, 0.6, 0.5] }, look: 0 }, one(-1, 64, [0.6, 0.6, 0.3]))]],
    equip: eq, seated: true, load: _mLoad(eq, [10], 20), smallPlates: true, oneDb: !o.uni, uni: !!o.uni, dbAxis: 'y', kbOne: !o.uni, cam: { k: 0.76 }, lineFrom: eq === 'band' ? [0, 2, 0] : [-50, 30, 0], props: (o.seat ? rsProp.seat(-16, 18, 50, { h: 50 }) : []).concat(eq === 'cable' ? _mTower(-56, 60) : []) },
    { start: 'bottom', t: [2.4, 0.3, 1.2, 0.5], m: { triceps: 1, abs: 0.4, delts: 0.3 }, lab: ['Lower', 'Stretch', 'Extend', 'Lockout'],
      cue: ['Lower behind the head slowly; elbows keep pointing up.', 'Deep stretch in the triceps. Ribs down, no arch in the lower back.', 'Straighten the elbows; the upper arms stay beside the ears.', 'Lock out overhead and squeeze.'] });
};

RS_MOTIONS['skull'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'cable'], 'barbell');
  if (o.support) { const st = _mStand({ zs: 12, trunk: 80 }), e2 = eq === 'cable' ? 'barbell' : eq;   // feat 633
    const pad = (J) => { const a = J.arms[0], el = a.el || a.grip, u = _rv.norm([el[0] - a.sh[0], el[1] - a.sh[1], 0]), n = [u[1], -u[0]], at = (t) => [a.sh[0] + (el[0] - a.sh[0]) * t + n[0] * 10.5, a.sh[1] + (el[1] - a.sh[1]) * t + n[1] * 10.5], p = at(0.12), q = at(1.12);
      return [-13, 0, 13].map(z => ['cap', [p[0], p[1], z], [q[0], q[1], z], 5.2, 5.2, 'pad']).concat([['cap', [(p[0] + q[0]) / 2 + 4, 0, 0], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 5, 0], 3, 3, 'machine'], ['box', (p[0] + q[0]) / 2 - 10, (p[0] + q[0]) / 2 + 18, 0, 3, -18, 18, 'machine']]); };
    return _mSpec({ keys: [[0, Object.assign({}, st, { arms: { f: 48, a: 5, e: 132, hint: [1, 0.3, 0] } })], [1, Object.assign({}, st, { arms: { f: 48, a: 5, e: 12, hint: [1, 0.3, 0] } })]], equip: e2, load: _mLoad(e2, [10], 12), smallPlates: true, dbAxis: 'z', supported: true, props: pad },
      { start: 'bottom', t: [2.4, 0.3, 1.2, 0.5], m: { triceps: 1, forearms: 0.3 }, lab: ['Lower', 'Stretch', 'Extend', 'Lockout'],
        cue: ['Let the weight come back toward the forehead slowly; the upper arms stay on the pad.', 'Elbows bent deep, upper arms pinned to the pad.', 'Straighten the elbows only: nothing else moves.', 'Arms long, triceps squeezed. Do not let the elbows lift off the pad.'] }); }
  const body = _mSupine(45), R = Math.PI / 180, sh = [20 + RS.trunk * Math.cos(177 * R), 51 + RS.trunk * Math.sin(177 * R)];
  return _mSpec({ keys: [[0, Object.assign({}, body, { bar: [sh[0] - 17, sh[1] + 9], arms: { grip: 13, pole: [0.2, 1, 0.3] } })], [1, Object.assign({}, body, { bar: [sh[0] - 6, sh[1] + 66.5], arms: { grip: 13, pole: [0.6, 0.6, 0.4] } })]],
    equip: eq === 'cable' ? 'barbell' : eq, load: _mLoad(eq === 'cable' ? 'barbell' : eq, [10], 12), smallPlates: true, dbAxis: 'x', props: rsProp.bench(sh[0] - 30, 38, 45) },
    { start: 'bottom', t: [2.4, 0.3, 1.2, 0.5], m: { triceps: 1, forearms: 0.3 }, lab: ['Lower', 'Stretch', 'Extend', 'Lockout'],
      cue: ['Bend only at the elbows; lower the bar to the forehead or just behind it.', 'Elbows point at the ceiling, shoulder-width apart. They do not flare.', 'Straighten the arms without moving the upper arms.', 'Finish with the bar over the eyes, not the chest: the triceps stay loaded.'] });
};

RS_MOTIONS['kickback'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'cable', 'band'], 'dumbbell'); const body = _mBent(18);
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: -76, a: 5, e: 92, hint: [0, -1, 0] } })], [1, Object.assign({}, body, { arms: { f: -76, a: 5, e: 4, hint: [0, -1, 0] } })]], equip: eq, load: _mLoad(eq, 0, 7), dbAxis: 'x', lineSplit: true, lineFrom: [70, 10, 20] },
    { start: 'bottom', t: [2.0, 0.2, 1.0, 0.7], m: { triceps: 1, delts: 0.4, erectors: 0.4 }, lab: ['Return', 'Start', 'Kick back', 'Squeeze'],
      cue: ['Bend the elbow back to a right angle, slowly.', 'Flat back; upper arm level with the trunk and glued to the ribs.', 'Straighten the arm behind you. Only the forearm moves.', 'Hold the lockout a beat with the arm level.'] });
};

RS_MOTIONS['face-pull'] = (eq, o) => {
  const body = Object.assign(_mStand(), { pelvis: [-6, RS_HIP - 2], trunk: 94, legs: _mFeet(15) });
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { to: [61, 8, -11], rel: true, pole: [0, 0.4, 1] } })], [1, Object.assign({}, body, { arms: { to: [9, 14, 9], rel: true, pole: [-0.3, 0.5, 1] } })]], equip: eq === 'band' ? 'band' : 'cable', load: 22, lineFrom: [96, 168, 0], cam: { k: 0.86 },
    props: [['cap', [100, 0, 0], [100, 190, 0], 4, 4, 'machine'], ['ball', [96, 168, 0], 4, 'steel']] },
    { start: 'bottom', t: [2.0, 0.2, 1.1, 0.8], m: { delts: 1, traps: 0.9, biceps: 0.4, forearms: 0.3 }, lab: ['Return', 'Reach', 'Pull', 'Squeeze'],
      cue: ['Reach forward again under control; let the blades spread.', 'Arms long at eye level, a small lean back against the cable.', 'Pull the rope to the face and pull it apart: elbows high, hands finish beside the ears.', 'Squeeze the blades together and rotate the knuckles back.'] });
};

RS_MOTIONS['fly'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'cable', 'band'], 'cable');
  if (eq === 'dumbbell' || eq === 'kettlebell') {
    const inc = o.tilt > 0 ? 30 : 0, body = inc ? { pelvis: [16, 52], trunk: 177 - inc, legs: { to: [56, RS.ankleY, 24], pole: [0.4, 1, 0.3] }, look: 0 } : _mSupine(45), sx = 20 - RS.trunk;   // feat 656 — an incline fly lies on the incline bench
    return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 180, a: 80, e: 22, hint: [0, 1, 0] } })], [1, Object.assign({}, body, { arms: { f: 180, a: 6, e: 14, hint: [0, 1, 0] } })]], equip: eq, load: 14, dbAxis: 'x', kbUp: true, props: inc ? rsProp.incline(10, 40, 46, inc + 3, 84) : rsProp.bench(sx - 30, 38, 45) },
      { t: [2.4, 0.3, 1.3, 0.5], m: { pecs: 1, delts: 0.5, biceps: 0.3 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
        cue: ['Open the arms wide in an arc, elbows slightly bent and fixed.', 'Stop when the chest is stretched and the hands are level with it. Blades pinned.', 'Hug a barrel: the hands sweep up and in on the same arc.', 'Squeeze the chest; stop before the weights touch.'] });
  }
  const hi = o.plane === 'mid' ? 128 : o.plane === 'up' ? 30 : 196, f = o.plane === 'up' ? 62 : o.plane === 'mid' ? 86 : 58, body = { pelvis: [-8, RS_HIP - 3.5], trunk: 80, legs: [{ to: [16, RS.ankleY, 10], pole: [1, 0.2, 0.2] }, { to: [-26, 12, 10], pole: [1, -0.6, 0.1], fdir: -40 }] };   // feat 753 — knees a touch softer: the front foot was 1 cm out of reach
  /* feat 753 — seat: seated on the Freemotion station, the cables coming from behind at shoulder height (dome: on a half
     dome, the hips a little higher). incline: lying on an incline bench between two pulleys at the floor. */
  if (o.seat) { const py = o.dome ? 62 : 56, sb = { pelvis: [0, py], trunk: 90, legs: { to: [40, RS.ankleY, 14], pole: [0.3, 1, 0.2] }, look: 0 };
    return _mSpec({ keys: [[0, Object.assign({}, sb, { arms: { f: 86, a: 72, e: 22 } })], [1, Object.assign({}, sb, { arms: { f: 86, a: 6, e: 14 } })]], equip: eq, load: 18, lineSplit: true, lineFrom: [-26, 132, 70], cam: { k: 0.8 }, seated: true,
      props: rsProp.seat(-14, 18, 50, { h: 56 }).concat([['cap', [-30, 0, 70], [-30, 150, 70], 3.5, 3.5, 'machine'], ['cap', [-30, 0, -70], [-30, 150, -70], 3.5, 3.5, 'machine'], ['ball', [-26, 132, 70], 4, 'steel'], ['ball', [-26, 132, -70], 4, 'steel']], o.dome ? [['ball', [0, 49, 0], 13, 'swiss']] : []) },
      { t: [2.4, 0.3, 1.3, 0.6], m: { pecs: 1, delts: 0.5, abs: o.dome ? 0.7 : 0.3 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
        cue: ['Let the handles draw the arms open and back, the elbows soft.', o.dome ? 'Sit tall on the dome; the chest stretched, the core holding you still.' : 'Back against the pad, chest up and stretched.', 'Sweep the handles together in front of the chest.', 'Squeeze, the hands meeting at chest height.'] }); }
  if (o.incline) { const ib = { pelvis: [16, 52], trunk: 147, legs: { to: [56, RS.ankleY, 24], pole: [0.4, 1, 0.3] }, look: 0 };
    return _mSpec({ keys: [[0, Object.assign({}, ib, { arms: { f: 180, a: 80, e: 22, hint: [0, 1, 0] } })], [1, Object.assign({}, ib, { arms: { f: 180, a: 6, e: 14, hint: [0, 1, 0] } })]], equip: eq, load: 14, lineSplit: true, lineFrom: [-27, 12, 92],
      props: rsProp.incline(10, 40, 46, 33, 84).concat([1, -1].reduce((r, sd) => r.concat([['cap', [-27, 0, sd * 96], [-27, 30, sd * 96], 3, 3, 'machine'], ['ball', [-27, 12, sd * 92], 4, 'steel']]), [])) },
      { t: [2.4, 0.3, 1.3, 0.6], m: { pecs: 1, delts: 0.6, biceps: 0.3 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
        cue: ['Let the cables draw the arms down and open beside the bench.', 'A deep stretch across the upper chest, the elbows soft.', 'Sweep the hands up and together over the upper chest.', 'Squeeze at the top; the cables keep pulling.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: f, a: 72, e: 22 } })], [1, Object.assign({}, body, { arms: { f: f, a: 6, e: 14 } })]], equip: eq, load: 18, lineSplit: true, lineFrom: [-22, hi, 98], cam: { k: 0.8 },
    props: [['cap', [-24, 0, 98], [-24, 204, 98], 4, 4, 'machine'], ['cap', [-24, 0, -98], [-24, 204, -98], 4, 4, 'machine'], ['cap', [-24, 204, -98], [-24, 204, 98], 3, 3, 'machine']] },
    { t: [2.4, 0.3, 1.3, 0.6], m: { pecs: 1, delts: 0.5, abs: 0.3 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
      cue: ['Let the arms open on a wide arc; the elbow angle does not change.', 'Chest up and stretched, hands level with the shoulders.', 'Sweep the hands together in front of the chest as if hugging a tree.', 'Squeeze and hold; hands can cross slightly.'] });
};

RS_MOTIONS['pec-deck'] = (eq, o) => {
  const body = Object.assign(_mSeat(92), { look: -2 });
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 86, a: 84, e: 24 } })], [1, Object.assign({}, body, { arms: { f: 86, a: 8, e: 18 } })]], equip: 'machine', load: 45,
    props: (J) => rsProp.seat(-14, 18, 50, { h: 66, lean: 2 }).concat([['cap', [-26, 0, 0], [-26, 170, 0], 3.5, 3.5, 'machine'], ['cap', [-26, 170, -34], [-26, 170, 34], 3, 3, 'machine']], J.arms.map((a, i) => ['cap', [-26, 170, (i ? -1 : 1) * 34], [a.grip[0], a.grip[1] + 8, a.grip[2]], 1.8, 1.8, 'machine']), J.arms.map(a => ['cap', [a.grip[0], a.grip[1] - 12, a.grip[2]], [a.grip[0], a.grip[1] + 10, a.grip[2]], 2.6, 2.6, 'pad'])) },
    { t: [2.2, 0.3, 1.2, 0.7], m: { pecs: 1, delts: 0.4 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'],
      cue: ['Open slowly until the chest is stretched; do not let the stack rest.', 'Back flat on the pad, shoulders down and back.', 'Bring the handles together with the chest, not the hands.', 'Hold the squeeze for a beat.'] });
};

RS_MOTIONS['chest-press'] = (eq, o) => {
  const body = o.seat ? _mSeat(94) : { pelvis: [-6, RS_HIP - 4], trunk: 84, legs: [{ to: [16, RS.ankleY, 10], pole: [1, 0.2, 0.2] }, { to: [-26, 12, 10], pole: [1, -0.6, 0.1], fdir: -40 }] };   // feat 743 — knees a touch soft: the front foot was just out of reach
  /* feat 774 — angle: the pulleys low for the incline press (pressing up and in) or high for the decline (down and in).
     serr: the serratus punch, on the back with dumbbells straight up over the chest, the shoulder blades punching them a
     few centimetres higher. */
  if (o.serr) { const b = { pelvis: [22, 11], trunk: 178, look: 0, legs: { to: [62, RS.ankleY, 12], pole: [0, 1, 0.2] } };
    return _mSpec({ keys: [[0, Object.assign({}, b, { prot: 0, arms: { to: [-30, 74, 12], pole: [0, 0, 1] } })], [1, Object.assign({}, b, { prot: 1, arms: { to: [-30, 80, 12], pole: [0, 0, 1] } })]], equip: 'dumbbell', load: _mLoad('dumbbell', 0, 6), dbAxis: 'x', props: rsProp.mat(-90, 110) },
      { start: 'bottom', t: [1.2, 0.3, 0.8, 0.6], m: { serratus: 1, pecs: 0.3, delts: 0.3 }, lab: ['Lower', 'Blades back', 'Punch', 'Reach'], cue: ['Let the shoulder blades settle back to the floor.', 'On the back, dumbbells straight up over the chest, elbows locked.', 'Punch them toward the ceiling with the shoulder blades alone; the arms stay straight.', 'Reach, then let them back down a few centimetres.'] }); }
  const ang = o.angle, A0 = ang === 'up' ? [8, -14, 7] : ang === 'down' ? [10, -2, 7] : [10, -8, o.ball ? -9 : 7], A1 = ang === 'up' ? [50, 30, -8] : ang === 'down' ? [52, -36, -8] : [63, -4, o.ball ? -9 : -8], py = ang === 'up' ? 22 : ang === 'down' ? 196 : 132;
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { to: A0, rel: true, pole: [-0.5, -0.3, 1] } })], [1, Object.assign({}, body, { arms: { to: A1, rel: true, pole: [-0.2, -0.4, 1] } })]], equip: o.ball ? 'ball' : eq === 'band' ? 'band' : 'cable', seated: true, onBall: !!o.ball, ballR: 11, load: o.ball ? 5 : 25, lineSplit: true, lineFrom: o.wrap ? [-12, 136, 24] : [-58, py, 42],   // feat 626 — a chest pass: a medicine ball, no cables; feat 743 — wrap: a band round the upper back
    props: (o.ball || o.wrap ? [] : [['cap', [-60, 0, 42], [-60, 206, 42], 4, 4, 'machine'], ['cap', [-60, 0, -42], [-60, 206, -42], 4, 4, 'machine']]).concat(o.seat ? rsProp.seat(-14, 18, 50, { h: 60 }) : []) },   /* the towers tall enough for a high pulley */
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.5], m: { pecs: 1, triceps: 0.7, delts: 0.6, abs: 0.5 }, lab: ['Return', 'Loaded', 'Press', 'Reach'],
      cue: ['Let the hands come back beside the chest, elbows below the shoulders.', 'Staggered stance, ribs down. The cables must not pull you backward.', ang === 'up' ? 'Press up and in on an upward angle from the low pulleys.' : ang === 'down' ? 'Press down and in toward the hips from the high pulleys.' : 'Press straight ahead from the chest; the trunk stays still.', 'Reach long without shrugging; the hands finish close together.'] });
};

/* feat 710 — Roc-It machines: the seat and back pad pivot with the body (the trunk rocks through the rep). */
const rsTrunkDeg = J => Math.atan2(J.shd[1] - J.hip[1], J.shd[0] - J.hip[0]) * 180 / Math.PI;
const rsTurn = (q, c, deg) => { const r = deg * Math.PI / 180, dx = q[0] - c[0], dy = q[1] - c[1]; return [c[0] + dx * Math.cos(r) - dy * Math.sin(r), c[1] + dx * Math.sin(r) + dy * Math.cos(r), q[2] || 0]; };
RS_MOTIONS['machine-press'] = (eq, o) => {
  const inc = +o.angle || 0, body = Object.assign(_mSeat(98), { look: 4 });
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { to: [12, -9 + inc * 0.25, 8], rel: true, pole: [-0.5, -0.4, 1] } })], [1, Object.assign({}, body, o.rock ? { trunk: 86 } : {}, { arms: { to: (q => q.map(v => v * Math.min(1, 61.5 / Math.hypot(q[0], q[1]))))([61, -6 + inc * 0.8, 2]), rel: true, pole: [-0.2, -0.5, 1] } })]], equip: 'machine', load: 60,
    props: (J) => rsProp.seat(-14, 18, 50, { h: 70, lean: o.rock ? -70 / Math.tan(rsTrunkDeg(J) * Math.PI / 180) : 8 }).concat([['cap', [-34, 0, 0], [-34, 178, 0], 4, 4, 'machine'], ['cap', [-34, 176, -30], [-34, 176, 30], 3, 3, 'machine']], J.arms.map((a, i) => ['cap', [-34, 176, (i ? -1 : 1) * 30], [a.grip[0], a.grip[1] + 14, a.grip[2]], 2, 2, 'machine']), J.arms.map(a => ['cap', [a.grip[0], a.grip[1] + 14, a.grip[2]], [a.grip[0], a.grip[1] - 6, a.grip[2]], 1.8, 1.8, 'machine'])) },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.5], m: { pecs: 1, triceps: 0.75, delts: 0.6 }, lab: ['Return', 'Loaded', 'Press', 'Lockout'],
      cue: ['Lower until the handles are level with the chest; keep the stack off the rest.', 'Seat set so the handles line up with mid-chest. Blades back against the pad.', 'Press forward and squeeze the chest; the shoulders stay on the pad.', 'Straighten without slamming the elbows.'] });
};

/* feat 714 — the Power Twister: a spring bar with a handle at each end, bent by driving the handles together. The bar is drawn
   as two straight halves that bow out as the ends close (64 cm long). Where it is held: in front of the chest (default), low
   and underhand (low), overhead (over), behind the head or the hips (behind: 'neck' | 'back'), near the middle so the wrists
   bend it (wrist), or one handle braced at the hip and the other driven down by one arm (uni). */
RS_MOTIONS['twister'] = (eq, o) => {
  const L = 32, W = o.wrist ? 18 : 0, body = _mStand({ zs: 14 }), at = (x, y, z, pl) => ({ to: [x, y, z], rel: true, pole: pl || [0, -0.4, 1] });
  const P = o.uni ? [[30, -6, 0], [24, -40, 0]] : o.low ? [[34, -48, 14], [34, -44, -13]] : o.over ? [[8, 62, 14], [8, 64, -13]] : o.behind === 'neck' ? [[-14, 30, 16], [-14, 32, -11]]
    : o.behind ? [[-24, -58, 14], [-24, -56, -12]] : o.wrist ? [[38, -12, -6], [38, -12, -10]] : [[40, -10, 14], [42, -8, -13]];
  const pl = o.behind ? [0, 0.3, 1] : o.over ? [0, -0.2, 1] : [0, -0.4, 1], bow = o.uni ? [1, 0, 0] : o.low || o.behind === 'back' ? (o.low ? [0, -1, 0] : [-1, 0, 0]) : o.over || o.behind ? [0, 1, 0] : [1, 0, 0];
  const arms = i => o.uni ? [at(P[i][0], P[i][1], 2, [0, -0.3, 1]), { f: 10, a: 8, e: 10 }] : at(P[i][0], P[i][1], P[i][2], pl);
  const props = J => { const g = J.arms.map(a => a.grip), e = o.uni ? [[16, RS_HIP - 4, 12], g[0]] : g.map(q => [q[0], q[1], q[2] + Math.sign(q[2] || 1) * W]),
      m = _rv.mul(_rv.add(e[0], e[1]), 0.5), h = Math.sqrt(Math.max(0, L * L - Math.pow(_rv.len(_rv.sub(e[1], e[0])) / 2, 2))), mid = _rv.add(m, _rv.mul(bow, h));
    return [['cap', e[0], mid, 1.5, 1.5, 'steel'], ['cap', mid, e[1], 1.5, 1.5, 'steel']].concat(e.map(q => ['cap', _rv.add(q, [0, -4, 0]), _rv.add(q, [0, 4, 0]), 2.2, 2.2, 'pad'])); };
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: arms(0) })], [1, Object.assign({}, body, { arms: arms(1) })]], equip: 'none', noPath: true, uni: !!o.uni, cam: { k: 0.86 }, view0: 'three', props },
    { start: 'bottom', t: [1.6, 0.3, 1.0, o.tempo === 'hold' ? 10 : 0.8], m: o.wrist ? { forearms: 1, biceps: 0.4 } : o.behind || o.over ? { delts: 1, traps: 0.7, triceps: 0.6, pecs: 0.3 } : o.low ? { biceps: 0.9, forearms: 0.8, pecs: 0.7 } : { pecs: 1, delts: 0.6, triceps: 0.5, biceps: 0.4, forearms: 0.5 },
      lab: ['Release', 'Set', 'Bend', 'Squeeze'],
      cue: ['Let the bar straighten slowly; do not let it spring open.', o.uni ? 'One handle braced against the hip, the other in one hand above it.' : o.wrist ? 'Hands close in on the bar, near the middle.' : o.behind ? 'The bar held behind you, a handle in each hand.' : o.over ? 'The bar overhead, a handle in each hand, arms nearly straight.' : 'Hold a handle in each hand, the bar in front of the chest.',
        o.uni ? 'Drive the top handle down toward the hip.' : 'Drive the handles together; the bar bows in the middle.', 'Squeeze hard at the bend, ribs down, then let it open with control.'] });
};

/* feat 722 — a kettlebell passed from hand to hand. Default: around the waist (the around-the-back pass), standing tall.
   fig8: in a half squat, passed back between the legs and taken by the other hand reaching round the outside of that leg,
   brought forward, and passed back again: a figure 8. One hand holds it at a time; at a hand-off both hands meet. */
RS_MOTIONS['kb-pass'] = (eq, o) => {
  const f8 = !!o.fig8, body = f8 ? { pelvis: [-18, 68], trunk: 36, legs: Object.assign(_mFeet(24), { toeOut: 10 }), look: 14 } : Object.assign(_mStand({ zs: 12 }), { look: 0 }),
    pl = [0.2, -1, 0.4], H = (x, y, z, p) => ({ to: [x, y, z], pole: p || pl }), y0 = f8 ? 44 : 84,   // feat 735 — a deeper half squat and the hand-off a little higher and less far back: it was 14 cm out of reach
    P = f8 ? { fr: [20, y0, 16], mid: [-2, y0 - 2, 0], fl: [20, y0, -16] } : { fr: [26, y0, 2], sd: [0, y0, 28], bk: [-26, y0, 2], sd2: [0, y0, -28] },
    rest = f8 ? H(14, y0 + 14, 20) : H(6, 80, 24);   // the free hand waits near its own side (z is mirrored for the second hand)
  const K = f8 ? [[0, H(P.fr[0], P.fr[1], 16), rest], [0.25, H(P.mid[0], P.mid[1], 3, [0.6, -1, 0.4]), H(P.mid[0], P.mid[1], 3, [-0.6, -1, 0.6])], [0.5, rest, H(P.fl[0], P.fl[1], 16)], [0.75, H(P.mid[0], P.mid[1], 3, [-0.6, -1, 0.6]), H(P.mid[0], P.mid[1], 3, [0.6, -1, 0.4])], [1, H(P.fr[0], P.fr[1], 16), rest]]
    : [[0, H(P.fr[0], y0, 3), H(P.fr[0], y0, 3)], [0.25, H(P.sd[0], y0, 28), rest], [0.5, H(P.bk[0], y0, 3, [-0.2, -1, 0.6]), H(P.bk[0], y0, 3, [-0.2, -1, 0.6])], [0.75, rest, H(P.sd2[0], y0, 28)], [1, H(P.fr[0], y0, 3), H(P.fr[0], y0, 3)]];
  const bell = J => { const g = J.arms[(f8 ? J.s >= 0.25 && J.s < 0.75 : J.s >= 0.5) ? 1 : 0].grip, c = [g[0], g[1] - 12, g[2]];   // the hand that holds it: hand-offs at s 0 and 0.5 round the waist, at 0.25 and 0.75 between the legs
    return [['ball', c, 9, 'iron', 0.3], ['cap', [g[0], g[1], g[2] - 5], [g[0], g[1], g[2] + 5], 1.3, 1.3, 'iron'], ['cap', [g[0], g[1], g[2] - 5], [c[0], c[1] + 6, c[2] - 6], 1.3, 1.3, 'iron'], ['cap', [g[0], g[1], g[2] + 5], [c[0], c[1] + 6, c[2] + 6], 1.3, 1.3, 'iron']]; };
  const m = f8 ? { glutes: 0.7, hams: 0.6, quads: 0.6, abs: 0.7, forearms: 0.6, erectors: 0.5 } : { abs: 0.8, obliques: 0.8, forearms: 0.7, delts: 0.4 };
  return Object.assign({ zs: f8 ? 24 : 12, keys: K.map(k => [k[0], Object.assign({}, body, { arms: [k[1], k[2]] })]), equip: 'none', noPath: true, cam: { k: f8 ? 0.84 : 0.8 }, view0: 'three', props: bell },
    _mSeq(f8 ? [['Pass back', 0.5, 0, 0.25, m, 'Pass the bell back between the legs; the other hand reaches round the outside of that leg to take it.'], ['Bring round', 0.5, 0.25, 0.5, m, 'Bring it forward round the outside of the leg; hips back, back flat.'],
      ['Pass back', 0.5, 0.5, 0.75, m, 'Back between the legs to the first hand, which reaches round its own leg.'], ['Bring round', 0.5, 0.75, 1, m, 'Round to the front again: a figure 8 through the legs.']]
      : [['Pass', 0.5, 0, 0.25, m, 'Take the bell in one hand and carry it round the side.'], ['Hand off', 0.5, 0.25, 0.5, m, 'Behind the back, hand it to the other hand.'], ['Pass', 0.5, 0.5, 0.75, m, 'The other hand carries it round its side.'], ['Hand off', 0.5, 0.75, 1, m, 'Meet in front and hand it over; the hips stay square.']], [0, 1, 2, 3]));
};

RS_MOTIONS['pull-apart'] = (eq, o) => {
  const body = _mStand();
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 88, a: 6, e: 6 } })], [1, Object.assign({}, body, { arms: { f: 88, a: 82, e: 8 } })]], equip: 'none', noPath: true, props: (J) => [['cap', J.arms[0].grip, J.arms[1].grip, 1.1, 1.1, 'band', 0.6]] },
    { start: 'bottom', t: [1.8, 0.2, 1.0, 0.8], m: { delts: 0.9, traps: 1, lats: 0.2 }, lab: ['Return', 'Start', 'Pull apart', 'Squeeze'],
      cue: ['Bring the hands back together slowly; keep tension on the band.', 'Arms straight out at chest height, shoulders down.', 'Pull the band apart to the chest by squeezing the shoulder blades together.', 'Hold with the band on the chest; no rib flare.'] });
};

RS_MOTIONS['wrist'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell'], 'dumbbell'); const body = Object.assign(_mSeat(72), { look: 20 });
  /* feat 760 — behind: standing, a barbell behind the hips, palms back, curled up a few centimetres by the wrists.
     fingers: the bar rolls down to the fingertips before the curl. dev: 'radial' or 'ulnar', standing with an end-loaded
     handle at the side, its weighted end in front (lifted toward the thumb) or behind (toward the little finger).
     prosup: the forearm along a bench, an end-loaded handle turning from palm up to palm down. */
  const wm = { forearms: 1 };
  if (o.behind) { const st = _mStand({ zs: 12 }), A = dy => ({ to: [-14, -66 + dy, 7], rel: true, pole: [1, 0, 0.3] });
    return _mSpec({ keys: [[0, Object.assign({}, st, { arms: A(0) })], [1, Object.assign({}, st, { arms: A(5) })]], equip: 'barbell', load: [10], smallPlates: true },
      { start: 'bottom', t: [1.4, 0.3, 0.9, 0.6], m: wm, lab: ['Lower', 'Open', 'Curl', 'Squeeze'], cue: ['Let the bar sink into the fingers.', 'The bar behind the hips, palms facing back, arms straight.', 'Curl the bar up with the wrists only.', 'Squeeze; the arms do not bend.'] }); }
  if (o.dev) { const st = _mStand({ zs: 12 }), arm = { to: [2, -64, 6], rel: true, pole: [0, 0, 1] }, back = o.dev === 'ulnar';
    const stick = J => { const g = J.arms[0].grip, a = (back ? (180 + 50 - 40 * J.s) : (-40 + 50 * J.s)) * Math.PI / 180, e = [g[0] + 34 * Math.cos(a), g[1] + 34 * Math.sin(a), g[2]]; return [['cap', g, e, 1.4, 1.4, 'wood'], ['cap', _rv.add(e, [-5 * Math.cos(a), -5 * Math.sin(a), 0]), _rv.add(e, [3 * Math.cos(a), 3 * Math.sin(a), 0]), 5, 5, 'iron']]; };
    return _mSpec({ keys: [[0, Object.assign({}, st, { arms: [arm, { f: 0, a: 8, e: 6 }] })], [1, Object.assign({}, st, { arms: [arm, { f: 0, a: 8, e: 6 }] })]], equip: 'none', uni: true, noPath: true, props: stick },
      { start: 'bottom', t: [1.4, 0.3, 1.0, 0.5], m: wm, lab: ['Lower', 'Down', 'Lift', 'Top'], cue: ['Lower the end slowly.', back ? 'Arm straight at the side, the weighted end behind.' : 'Arm straight at the side, the weighted end in front.', back ? 'Lift the back end up toward the little-finger side; only the wrist moves.' : 'Lift the front end up toward the thumb; only the wrist moves.', 'Hold, then lower.'] }); }
  if (o.prosup) { const sb = Object.assign(_mSeat(88), { look: 10 }), arm = { to: [40, 58, 30], pole: [-1, -1, 0.2] };
    const stick = J => { const g = J.arms[0].grip, a = (-86 + 172 * J.s) * Math.PI / 180, e = [g[0], g[1] + 30 * Math.cos(a), g[2] + 30 * Math.sin(a)]; return [['box', 2, 44, 46, 52, 18, 40, 'pad'], ['cap', g, e, 1.4, 1.4, 'wood'], ['cap', _rv.add(e, [0, -4 * Math.cos(a), -4 * Math.sin(a)]), _rv.add(e, [0, 3 * Math.cos(a), 3 * Math.sin(a)]), 5, 5, 'iron']]; };
    return _mSpec({ keys: [[0, Object.assign({}, sb, { arms: [arm, { f: 0, a: 8, e: 60 }] })], [1, Object.assign({}, sb, { arms: [arm, { f: 0, a: 8, e: 60 }] })]], equip: 'none', uni: true, noPath: true, props: J => rsProp.seat(-14, 18, 50).concat(stick(J)) },
      { start: 'bottom', t: [1.5, 0.3, 1.5, 0.3], m: wm, lab: ['Turn back', 'Palm down', 'Turn', 'Palm up'], cue: ['Turn the hand back the other way, slowly.', 'The forearm flat on the bench, the hand past its edge.', 'Rotate the forearm so the weighted end swings over to the other side.', 'Palm up; the elbow has not moved.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { bar: o.fingers ? [48, 49] : [47, 55], arms: { grip: 12, pole: [0, -1, 0.3] } })], [1, Object.assign({}, body, { bar: [46, 64], arms: { grip: 12, pole: [0, -1, 0.3] } })]], equip: eq, load: _mLoad(eq, [5], 8), smallPlates: true, dbAxis: 'z', props: rsProp.bench(-18, 20, 50) },   // feat 760 — fingers: down to the fingertips first
    { start: 'bottom', t: [1.8, 0.3, 1.0, 0.6], m: { forearms: 1 }, lab: ['Lower', 'Stretch', 'Curl', 'Squeeze'],
      cue: ['Let the weight roll down toward the fingertips.', 'Forearms rest on the thighs; only the hands hang past the knees.', 'Close the fingers, then curl the wrists up as far as they go.', 'Squeeze the forearms hard at the top.'] });
};

RS_MOTIONS['wrist-roller'] = (eq, o) => {
  /* feat 765 — THE ROLLER TURNS. A stripe on it goes round with every wrist turn (six turns to wind the cord up), and the
     cord leaves its far side rolling forward, its near side rolling back (rev), so the direction shows. under: palms up,
     the elbows bent at the sides. over: the arms straight overhead, a long cord. fat: a thick roller. rack: its sleeve on a
     bar resting in a rack at shoulder height, so the arms only turn it. band: a band to a floor anchor instead of a plate;
     cable: a cable from a low pulley. ladder: up a third at a time, pausing at each; iso: wound halfway and held; ecc: the
     unwinding slowed right down (the slow tempo its name gives it); two: rolled up forward, then rolled back down the other way. */
  const body = _mStand(), low = o.low || o.under, dir = o.rev ? -1 : 1, R0 = o.fat ? 3.6 : 2;
  const arm = o.over ? f => ({ f: f + 88, a: 4, e: 4 }) : low ? f => ({ f: f - 66, a: 4, e: 84 }) : f => ({ f, a: 2, e: 5 });   // feat 712 — low: the elbows bent at the sides, forearms level
  const props = (J) => { const X = J.xf || (q => q), g0 = X(J.arms[0].grip), g1 = X(J.arms[1].grip), c = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, 0], sx = X(J.shd)[0];   // feat 712 — J.xf: the seated body is drawn lower
    const out = o.support ? [-14, 0, 14].map(z => ['cap', [sx + 16, c[1] - 9.5, z], [c[0] - 10, c[1] - 9.5, z], 5, 5, 'pad']).concat([['cap', [(sx + c[0]) / 2 + 6, 0, 0], [(sx + c[0]) / 2 + 3, c[1] - 15, 0], 3, 3, 'machine']]) : [];
    const a = dir * J.s * 6 * 2 * Math.PI, st = [c[0] + (R0 + 0.3) * Math.sin(a), c[1] + (R0 + 0.3) * Math.cos(a)], cx = c[0] + dir * R0;
    out.push(['cap', [c[0], c[1], -22], [c[0], c[1], 22], R0, R0, 'steel', 0.6], ['cap', [st[0], st[1], -19], [st[0], st[1], -11], 0.7, 0.7, 'iron'], ['cap', [st[0], st[1], 11], [st[0], st[1], 19], 0.7, 0.7, 'iron']);
    if (o.band) out.push(['cap', [cx, c[1], 0], [c[0] + 3, 2, 0], 0.9, 0.9, 'band'], ['box', c[0] - 6, c[0] + 12, 0, 2, -8, 8, 'machine']);
    else if (o.cable) { const px = c[0] + 46; out.push(['cap', [cx, c[1], 0], [px - 5, 14, 0], 0.5, 0.5, 'cable', 0.3]); out.push(...rsProp.tower(px, 206)); }
    else { const y = 36 + (c[1] - 44) * J.s; out.push(['cap', [cx, c[1], 0], [cx, y, 0], 0.5, 0.5, 'cable', 0.3], ['disc', [cx, y - 2, 0], 11, 'y', 'p10', 3]); }
    if (o.rack) out.push(['cap', [c[0], c[1], -104], [c[0], c[1], 104], 1.4, 1.4, 'steel'], ...rsProp.uprights(c[0] + 2, c[1] - 2, 60));
    return out; };
  const cam = o.over ? { k: 0.74 } : o.cable ? { k: 0.86, dx: -22 } : undefined;   // the hands overhead, or the cable's tower, in frame
  const keys = [[0, Object.assign({}, body, { arms: arm(86) })], [1, Object.assign({}, body, { arms: arm(88) })]], fm = { forearms: 1, delts: o.over ? 0.8 : o.rack || low ? 0.2 : 0.6 };
  const set = o.rack ? 'The roller on a bar resting in a rack at shoulder height; only the wrists work.' : o.over ? 'Arms straight overhead, the roller between the hands, the cord hanging long.' : low ? (o.under ? 'Palms up, the elbows bent at the sides, the forearms level.' : 'Elbows bent at the sides, the forearms level.') : 'Arms straight out at shoulder height. They stay there.';
  const load = o.band ? 'the band stretches' : o.cable ? 'the cable winds in' : 'the weight climbs';
  if (o.ladder || o.iso) return Object.assign({ keys, equip: 'none', noPath: true, props, cam, supported: !!o.support, holdAt: o.iso ? 'p1' : undefined },   /* holdAt: a held tempo holds the halfway row */ _mSeq(o.iso ? [['Roll halfway', 2.6, 0, 0.5, fm, 'Roll it halfway up, hand over hand.'], ['Hold', 20, 0.5, 0.5, fm, 'Hold it there: the wrists locked, the arms still.'], ['Unwind', 2.6, 0.5, 0, fm, 'Unwind slowly to the floor.']]
    : [['A third up', 1.8, 0, 0.34, fm, 'Roll a third of the way up.'], ['Pause', 1.2, 0.34, 0.34, fm, 'Pause there, the wrists still.'], ['Two thirds', 1.8, 0.34, 0.67, fm, 'Roll on to two thirds.'], ['Pause', 1.2, 0.67, 0.67, fm, 'Pause again.'],
      ['To the top', 1.8, 0.67, 1, fm, 'Roll to the top.'], ['Unwind', 5.0, 1, 0, fm, 'Unwind slowly all the way down.']], [0, o.iso ? 1 : 4]));
  return _mSpec({ keys, equip: 'none', noPath: true, props, cam, supported: !!o.support },
    { start: 'bottom', t: [5.0, 0.5, 5.0, 0.5], m: fm, lab: [o.two ? 'Roll back down' : 'Unwind', 'Bottom', 'Roll up', 'Top'],
      cue: [o.ecc ? 'Unwind as slowly as you can, ten seconds down, the forearms braking every turn.' : o.two ? 'Roll it back down the other way, hand over hand: the backs of the forearms work now.' : 'Unwind just as slowly: the forearms control the weight all the way down.', set,
        o.rev ? 'Roll the top of the roller away from you, hand over hand; ' + load + '.' : 'Roll the bar hand over hand with full wrist turns; ' + load + '.', o.over ? 'The weight at the bar overhead; the arms have not bent.' : 'At the top. The shoulders will want to drop: do not let them.'] });
};
RS_MOTIONS['grip'] = (eq, o) => {
  const body = _mStand();
  if (o.bucket) { const b = { pelvis: [-18, 80], trunk: 36, look: 24, legs: _mFeet(14) }, h = y => [{ to: [40, y, 4], pole: [0, -1, 0.4] }, _mHang];   // the bucket on a low stool (26), rim at 54   // feat 712 — rice bucket: the hand down in a bucket on a stool, grabbing, spreading and twisting
    return _mSpec({ keys: [[0, Object.assign({}, b, { arms: h(52) })], [1, Object.assign({}, b, { arms: h(45) })]], equip: 'none', noPath: true, uni: true,
      props: [['cap', [44, 0, 0], [44, 26, 0], 3, 3, 'machine'], ['box', 30, 58, 26, 30, -14, 14, 'pad'], ['box', 30, 58, 30, 54, -14, 14, 'iron'], ['box', 32, 56, 50, 51, -12, 12, 'wood']] },
      { start: 'bottom', t: [1.0, 0.2, 1.0, 0.3], m: { forearms: 1 }, lab: ['Open', 'In', 'Grab', 'Squeeze'],
        cue: ['Spread the fingers wide against the rice.', 'Hand buried in the rice to the wrist.', 'Grab a fistful and crush it; then twist the wrist.', 'Squeeze hard, then open again.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: [{ f: 20, a: 6, e: 84 }, _mHang] })], [1, Object.assign({}, body, { arms: [{ f: 22, a: 6, e: 88 }, _mHang] })]], equip: 'none', noPath: true,
    props: (J) => { const g = J.arms[0].grip, k = 1 - J.s; return [['cap', [g[0] + 1, g[1] + 6, g[2] - 2 - 3 * k], [g[0] + 1, g[1] - 5, g[2] - 2 - 3 * k], 1, 1, 'steel', 0.7], ['cap', [g[0] + 1, g[1] + 6, g[2] + 2 + 3 * k], [g[0] + 1, g[1] - 5, g[2] + 2 + 3 * k], 1, 1, 'steel', 0.7]]; } },
    { start: 'bottom', t: [1.5, 0.3, 1.0, 2.0], m: { forearms: 1 }, lab: ['Open', 'Set', 'Crush', 'Hold'],
      cue: ['Open the hand slowly and fully.', 'Set the handle deep in the palm, low on the fingers.', 'Crush: little finger first, wrist straight, all four fingers together.', 'Handles touching. Hold and keep squeezing.'] });
};

RS_MOTIONS['neck'] = (eq, o) => {
  const pos = o.pos || '';
  if (!pos) { const body = _mStand();   // chin tucks, stretches, the jaw: the head nodding, nothing in the hands
    return _mSpec({ keys: [[0, Object.assign({}, body, { look: -28 })], [1, Object.assign({}, body, { look: 34 })]], equip: 'none', track: 'head' },
      { start: 'bottom', t: [2.5, 1.0, 2.5, 1.0], m: { traps: 0.6 }, lab: ['Back', 'Extended', 'Forward', 'Chin down'],
        cue: ['Lift the chin slowly and look up; the shoulders stay down.', 'Long neck, no crunching at the base of the skull.', 'Tuck the chin and roll the head forward one segment at a time.', 'Chin toward the chest. Slow, small and pain-free.'] }); }
  /* feat 667 — WHAT LOADS THE NECK, DRAWN. A plate is held on the head with both hands (on the forehead lying face up,
     on the back of the head face down, on the side lying on the side); a harness is straps over the head with a chain
     to a plate hanging free; a band runs from the harness to a post; a hand pushes on the forehead. Each pose is the
     rig's own sums, so the hands land on the plate. */
  const R = Math.PI / 180, imp = o.imp || '', iso = !!o.iso, HR = RS.headR, L = RS.neck + HR * 0.8;
  const headAt = b => { const up = [Math.cos(b.trunk * R), Math.sin(b.trunk * R)], cf = [up[1], -up[0]], lk = (b.look || 0) * R, a = (b.hs || 0) * R, cs = Math.cos(a), sn = Math.sin(a);
    const hu = [up[0] * Math.cos(lk) + cf[0] * Math.sin(lk), up[1] * Math.cos(lk) + cf[1] * Math.sin(lk)], fw = [hu[1], -hu[0]], nk = [b.pelvis[0] + up[0] * (RS.trunk + 2), b.pelvis[1] + up[1] * (RS.trunk + 2)];
    const c = [nk[0] + hu[0] * cs * L, nk[1] + hu[1] * cs * L, sn * L];
    return (fo, uo, z) => [c[0] + fw[0] * fo + hu[0] * (uo * cs - z * sn), c[1] + fw[1] * fo + hu[1] * (uo * cs - z * sn), c[2] + uo * sn + z * cs]; };
  const headOf = J => { const hx = J.head[0] - J.neck[0], hy = J.head[1] - J.neck[1], hl = Math.hypot(hx, hy) || 1, hu = [hx / hl, hy / hl], fw = [hu[1], -hu[0]], a = J.hs || 0, cs = Math.cos(a), sn = Math.sin(a), h = J.head, z0 = a || J.hy ? h[2] : 0, yc = Math.cos(J.hy || 0), ys = Math.sin(J.hy || 0);
    return (f0, uo, z1) => { const fo = f0 * yc - z1 * ys, z = f0 * ys + z1 * yc; return [h[0] + fw[0] * fo + hu[0] * (uo * cs - z * sn), h[1] + fw[1] * fo + hu[1] * (uo * cs - z * sn), z0 + uo * sn + z * cs]; }; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  // the head harness: a strap round the head, one over the crown, and (hang) two chains to a ring and a plate hanging under it
  const harness = (J, hang, X, loop) => { const at = headOf(J), x = X || (q => q), out = [], RR = HR + 0.7, seg = (a, b, r, m) => out.push(['cap', x(a), x(b), r, r, m]);
    const ring = Array.from({ length: 14 }, (_, i) => at(RR * Math.cos(i / 14 * 2 * Math.PI), 2, RR * Math.sin(i / 14 * 2 * Math.PI)));
    ring.forEach((q, i) => seg(q, ring[(i + 1) % 14], loop ? 1.0 : 1.3, loop ? 'band' : 'pad'));
    if (loop) return out;   // feat 668 — a band looped round the head, no harness
    const crown = [-90, -50, -18, 18, 50, 90].map(b => at(0, 2 + (RR - 0.6) * Math.cos(b * R), RR * Math.sin(b * R)));
    crown.forEach((q, i) => { if (i) seg(crown[i - 1], q, 1.15, 'pad'); });
    if (hang) { const sL = at(1.5, 0.5, RR), sR = at(1.5, 0.5, -RR), m = [(sL[0] + sR[0]) / 2, (sL[1] + sR[1]) / 2, 0], f = sub(at(1, 0, 0), at(0, 0, 0)), j = [m[0] + f[0] * 5, m[1] - 15, 0], pc = [j[0], j[1] - 40, 0];
      seg(sL, j, 0.7, 'iron'); seg(sR, j, 0.7, 'iron'); out.push(['ball', x(j), 1.6, 'steel']); seg(j, [pc[0], pc[1] + 10, 0], 0.7, 'iron');
      out.push(['disc', x(pc), 11, 'z', 'p10', 2.8]); }
    return out; };
  let base, A = null, B = null, lab, cue, t = iso ? [1.0, 1.0, 1.0, 5.0] : [2.4, 0.8, 2.0, 1.0], props, track = 'head';
  if (pos === 'supine') {   // face up on a bench, the head off the end: flexion
    base = { pelvis: [20, 51], trunk: 177, legs: { to: [60, RS.ankleY, 24], pole: [0.4, 1, 0.3] } }; A = { look: -30 }; B = { look: 48 };
    const at = b => headAt(b)(HR + 1.6, 3, 0);
    base.arms = b => imp === 'plate' ? { to: (q => [q[0], q[1] + 1.5, 9])(at(b)), pole: [0.3, 1, 0.8] } : { to: [6, 63, 7], pole: [0.2, 1, 0.6] };
    props = J => { const hf = headOf(J); return rsProp.bench(-30, 62, 45).concat(imp === 'plate' ? [['disc', hf(HR + 1.6, 3, 0), 11, sub(hf(1, 0, 0), hf(0, 0, 0)), 'p10', 3.4]] : []); };
    lab = ['Lower', 'Head back', 'Curl', 'Chin tucked'];
    cue = [imp === 'plate' ? 'Lower the head back slowly, the plate held on the forehead with both hands.' : 'Lower the head back slowly over the end of the bench.', 'Just past level: a gentle stretch, never a hang.',
      imp === 'plate' ? 'Nod the chin to the chest, the plate pinned to the forehead.' : 'Nod the chin to the chest.', 'Pause with the chin tucked; the shoulders stay on the bench.'];
  } else if (pos === 'prone') {   // face down, the head off the end: extension
    base = { pelvis: [-24, 51], trunk: 3, legs: { to: [-110, 49, 10], pole: [0, -1, 0.2] } }; A = { look: 42 }; B = { look: -24 };
    const at = b => headAt(b)(-(HR + 1.6), 2, 0);
    base.arms = b => imp === 'plate' ? { to: (q => [q[0], q[1] + 1.5, 9])(at(b)), pole: [-0.3, 1, 0.8] } : { to: [20, 30, 17], pole: [-0.3, -1, 0.6] };
    props = J => { const hf = headOf(J); return rsProp.bench(-112, 26, 45).concat(imp === 'plate' ? [['disc', hf(-(HR + 1.6), 2, 0), 11, sub(hf(1, 0, 0), hf(0, 0, 0)), 'p10', 3.4]] : []); };
    lab = ['Lower', 'Chin down', 'Lift', 'Level'];
    cue = [imp === 'plate' ? 'Let the head lower toward the floor, the plate held on the back of the head.' : 'Let the head lower toward the floor under control.', 'Chin toward the chest at the bottom: a stretch, not a drop.',
      imp === 'plate' ? 'Lift the head to look ahead; the plate rides on the back of the head.' : 'Lift the head to look ahead.', 'Pause level with the bench; no cranking back.'];
  } else if (pos === 'side') {   // on the side, the head off the end: the ear toward the ceiling
    const c = 62; base = { pelvis: [14, c], trunk: 178, roll: 90, rollC: c, look: 0, legs: { to: [100, c, 7], pole: [0, 1, 0] } }; A = { hs: 24 }; B = { hs: -34 };
    const at = b => headAt(b)(1, 1.5, -(HR + 2.6));
    base.arms = b => [{ to: [-12, c + 30, 17], pole: [0.2, 0.4, 1] }, imp === 'plate' ? { to: (q => [q[0], q[1], -q[2]])(at(b)), pole: [0.4, 1, 0.6] } : { to: [6, c + 8, 17], pole: [0.2, 1, 0.4] }];
    props = J => { const hf = headOf(J), x = J.xf || (q => q); return rsProp.bench(-34, 112, 45).concat(imp === 'plate' ? [['disc', x(hf(1, 1.5, -(HR + 1.6))), 11, sub(x(hf(0, 0, -1)), x(hf(0, 0, 0))), 'p10', 3.4]] : []); };
    lab = ['Lower', 'Ear down', 'Raise', 'Ear up'];
    cue = ['Lower the ear toward the floor slowly.', 'A gentle stretch at the bottom; the shoulder stays on the bench.',
      imp === 'plate' ? 'Raise the ear toward the ceiling, the plate held on the side of the head.' : 'Raise the ear toward the ceiling-side shoulder.', 'Pause, then lower. Both sides, the same reps.'];
  } else if (pos === 'seat' || pos === 'hinge') {   // the head harness, a plate hanging from it: extension, or held level
    base = pos === 'seat' ? { pelvis: [0, 56], trunk: 52, legs: { to: [40, RS.ankleY, 16], pole: [0.3, 1, 0.2] }, arms: { to: [31, 55, 15], pole: [-0.2, -1, 0.7] } }
      : { pelvis: [-28, 86], trunk: 38, legs: { to: [4, RS.ankleY, 14], pole: [1, 0.1, 0.35] }, arms: { to: [-2, 60, 15], pole: [-0.2, -1, 0.7] } };
    A = { look: iso ? 6 : 52 }; B = { look: iso ? -4 : -12 };
    props = J => (pos === 'seat' ? rsProp.bench(-34, 16, 50) : []).concat(harness(J, true));
    lab = iso ? ['Ease off', 'Settle', 'Brace', 'Hold'] : ['Lower', 'Chin down', 'Raise', 'Head up'];
    cue = iso ? ['Ease off without letting the plate swing.', 'Chain straight, the plate still.', 'Bring the head level, eyes on a spot ahead.', 'Hold still: the plate hangs, the head does not move.']
      : ['Let the plate draw the head down slowly, chin toward the chest.', 'A stretch at the bottom; the chain hangs still, no swinging.', 'Raise the head to look ahead, extending against the harness.', 'Pause with the head in line, not thrown back.'];
  } else if (pos === 'band') {   // the harness tied to a post by a band: held, nodded or tilted against it
    const side = !!o.lat || !!o.rot, ext = !!o.ext, loop = imp === 'band'; base = _mStand({ trunk: side ? 88 : ext ? 92 : 85 });
    A = o.rot ? { hy: 0 } : side ? { hs: 0, look: 0 } : { look: iso ? -2 : 0 }; B = o.rot ? { hy: 62 } : side ? { hs: -26, look: 0 } : { look: iso ? 2 : ext ? -30 : 36 };
    props = J => { const hf = headOf(J), a = side ? hf(0, 2, -(HR + (loop ? 0.4 : 0.7))) : hf((ext ? 1 : -1) * (HR + (loop ? 0.4 : 0.7)), 2, 0), post = side ? [J.head[0], 0, -84] : [ext ? 82 : -82, 0, 0], tip = [post[0], a[1], post[2]];
      return rsProp.tower(post[0], 176, post[2]).concat(harness(J, false, null, loop), [['cap', a, tip, loop ? 1.0 : 1.2, loop ? 1.0 : 1.2, 'band']], loop ? [] : [['ball', a, 1.6, 'steel']]); };
    lab = iso ? ['Ease off', 'Set', 'Brace', 'Hold'] : o.rot ? ['Return', 'Face ahead', 'Turn', 'Turned'] : side ? ['Return', 'Upright', 'Tilt', 'Ear down'] : ext ? ['Return', 'Level', 'Look up', 'Head back'] : ['Return', 'Tall', 'Nod', 'Chin tucked'];
    cue = iso ? ['Ease off: step back toward the post.', 'Stand tall, the band taut from the harness.', 'Step out until the band pulls; brace the head.', 'Hold still against the pull. Turn to face a new way each set: front, back, both sides.']
      : o.rot ? ['Let the band turn the head back to face ahead, slowly.', 'Stand side-on to the post, the band round the head above the ears.', 'Turn the head away from the post, chin level: a turn, not a tilt.', 'Pause looking over the shoulder. Both sides.']
      : ext ? ['Let the band draw the head back to level.', 'Face the post, the band round the forehead, the chin level.', 'Lift the chin and look up against the band; the shoulders stay put.', 'Pause, the neck long, then return slowly.']
      : side ? ['Let the band draw the head back upright.', 'Stand tall, the post to one side.', 'Tilt the ear away from the post, toward the other shoulder.', 'Pause, then return. Both sides.']
      : ['Let the band draw the head back to level.', 'Stand tall, the post behind you.', 'Nod the chin down against the band.', 'Pause with the chin tucked.'];
  } else if (pos === 'bridge') {   // feat 669 — the wrestler's front bridge: face down, the forehead on the mat, feet behind, hands beside the head
    const HX = 58, HY = HR + 1.6;
    base = { trunk: -40, pelvis: [0, 0], fix: b => { const c = headAt(Object.assign({}, b, { pelvis: [0, 0] }))(0, 0, 0); b.pelvis = [HX - c[0], HY - c[1]];
      b.legs = { to: [b.pelvis[0] - 70, RS.ankleY, 10], pole: [0, 1, 0.2] }; b.arms = { to: [HX - 12, 3, 19], pole: [-0.3, 1, 0.8] }; } };
    A = { look: iso ? -22 : -30 }; B = { look: iso ? -18 : -8 };
    props = () => rsProp.mat(-66, 94);
    lab = iso ? ['Ease off', 'Set', 'Brace', 'Hold'] : ['Roll back', 'On the hairline', 'Roll forward', 'On the brow'];
    cue = iso ? ['Lower the knees to the mat to finish.', 'Forehead on the padded mat, hands flat beside the head.', 'Lift the knees: weight shared between the forehead and the feet.', 'Hold still. The hands stay ready to take the weight.']
      : ['Roll back toward the hairline, slowly, the hands ready.', 'Weight on the forehead and feet, hips high.', 'Roll forward toward the brow; the neck extends.', 'Small range, slow and pain-free. Knees down to finish.'];
  } else if (pos === 'machine') {   // feat 668 — the 4-way neck machine: the forehead against a pad on a lever, a stack behind
    base = { pelvis: [0, 56], trunk: 88, legs: { to: [40, RS.ankleY, 15], pole: [0.3, 1, 0.2] }, arms: { to: [16, 50, 21], pole: [-0.2, -1, 0.8] } }; A = { look: -12 }; B = { look: 34 };
    props = J => { const hf = headOf(J), pc = hf(HR + 2.6, 2, 0), pv = [J.neck[0] + 2, J.neck[1] + 4], out = [['cap', [pc[0], pc[1], -5], [pc[0], pc[1], 5], 3, 3, 'pad']];
      [-1, 1].forEach(z => { out.push(['cap', [pc[0], pc[1], z * 5], [pc[0], pc[1], z * 17], 1.3, 1.3, 'machine'], ['cap', [pc[0], pc[1], z * 17], [pv[0], pv[1], z * 17], 1.5, 1.5, 'machine'], ['ball', [pv[0], pv[1], z * 17], 2.4, 'steel']); });
      out.push(['cap', [pv[0], pv[1], -17], [pv[0], pv[1], -28], 1.8, 1.8, 'machine'], ['cap', [pv[0], 0, -28], [pv[0], pv[1] + 34, -28], 3, 3, 'machine'], ['cap', [-42, 0, -28], [-42, 124, -28], 3, 3, 'machine'],
        ['cap', [-42, 124, -28], [pv[0], pv[1] + 34, -28], 2.4, 2.4, 'machine'], ['cap', [-42, 120, -28], [-42, 54 + 8 * J.s, -28], 0.5, 0.5, 'cable', 0.3], ['box', -50, -34, 10, 48, -36, -20, 'iron'], ['box', -50, -34, 48 + 8 * J.s, 54 + 8 * J.s, -36, -20, 'iron'],
        ['cap', [16, 46, 21], [16, 56, 21], 1.2, 1.2, 'steel'], ['cap', [16, 46, -21], [16, 56, -21], 1.2, 1.2, 'steel']);
      return rsProp.seat(-16, 18, 50).concat(out); };
    lab = ['Return', 'Head back', 'Curl', 'Chin down'];
    cue = ['Let the pad push the head back slowly, the stack never touching down.', 'Forehead on the pad, shoulders down, hands on the handles.', 'Nod the chin toward the chest against the pad; only the neck moves.',
      'Pause, then return. Turn the seat to train the back and both sides the same way.'];
  } else if (pos === 'jaw') {   // feat 674 — the jaw: a fist under the chin, a palm on the side of the jaw, or just the clench
    const j = o.jaw || 'clench'; base = _mStand(); A = { look: j === 'open' ? -2 : 0 }; B = { look: j === 'open' ? -6 : 0 };
    if (j === 'open' || j === 'side') { const at = b => j === 'open' ? headAt(b)(HR * 0.5, -(HR + 2.2), 0) : headAt(b)(HR * 0.45, -HR * 0.5, HR + 2.4);
      base.arms = b => [{ to: at(b), pole: j === 'open' ? [0.4, -1, 0.5] : [-0.2, -0.5, 1] }, { f: 0, a: 6, e: 8 }]; }
    t = j === 'clench' ? [1.0, 1.0, 1.0, 5.0] : [2.0, 0.6, 2.0, 2.0];
    lab = j === 'clench' ? ['Release', 'Rest', 'Bite', 'Hold'] : ['Close', 'Set', j === 'open' ? 'Open' : 'Shift', 'Hold'];
    cue = j === 'open' ? ['Close the mouth slowly against nothing.', 'Fist or two fingers under the chin, head level.', 'Open the mouth slowly against the hand.', 'Hold near the end of comfortable range; stop at any click or pain.']
      : j === 'side' ? ['Let the jaw slide back to the middle.', 'Palm on the side of the jaw, head level.', 'Slide the lower jaw sideways into the hand.', 'Hold, then the other side. Gentle effort only.']
      : ['Release the bite completely; let the jaw hang.', 'Teeth apart, tongue on the roof of the mouth.', o.gum ? 'Chew the gum on the back teeth, both sides.' : 'Bite down evenly on the back teeth.', o.gum ? 'Keep chewing at an even pace; switch sides.' : 'Hold the clench, breathing; nothing else tightens.'];
  } else {   // 'hand': the palm on the forehead, the head pushing into it
    base = _mStand(); A = { look: 1 }; B = { look: -1 };
    const at = b => headAt(b)(HR + 2.6, 3, 3);
    base.arms = b => [{ to: at(b), pole: [0.3, -0.6, 1] }, { f: 0, a: 6, e: 8 }];
    lab = ['Release', 'Set', 'Push', 'Hold'];
    cue = ['Release the push slowly.', 'Palm on the forehead, the neck neutral.', 'Push the head into the hand while the hand pushes back: nothing moves.', 'Hold and breathe. Then the back of the head and both sides.'];
  }
  const pose = s => { const b = Object.assign({}, base, { arms: undefined }); ['look', 'hs', 'hy'].forEach(k => { if (A[k] != null) b[k] = A[k] + (B[k] - A[k]) * s; }); if (b.fix) { b.fix(b); delete b.fix; }
    const arms = typeof base.arms === 'function' ? base.arms(b) : b.arms || base.arms; if (arms) b.arms = arms; else delete b.arms; return b; };
  return _mSpec({ keys: (iso ? [0, 1] : [0, 0.5, 1]).map(k => [k, pose(k)]), equip: 'none', track, props, gearKind: imp || pos },
    { start: 'bottom', t, m: { traps: 0.7 }, lab, cue });
};

// ================= batch 3: legs, hips, lower-body machines =================
const _mPadAt = (J, r) => { const a = J.legs[0].ankle, b = J.legs[1].ankle; return ['cap', [a[0], a[1], a[2] + 6], [b[0], b[1], b[2] - 6], r || 4.5, r || 4.5, 'pad', 0.4]; };

RS_MOTIONS['leg-press'] = (eq, o) => {
  const body = { pelvis: [-10, 40], trunk: 138, look: 30, arms: { to: [12, -44, 8], rel: true, pole: [-1, 0, 0.6] } }, leg = (x, y, fd) => ({ to: [x, y, 13], pole: [-0.3, 1, 0.5], fdir: fd || 135, toeOut: 0 });
  const off = { to: [22, 50, 13], pole: [-0.3, 1, 0.5], fdir: 120 }, L = l => o.leg1 ? [l, off] : l;   // feat 717 — one foot on the plate
  const K = o.calf ? [[0, Object.assign({}, body, { legs: L(leg(47, 97, 150)) })], [1, Object.assign({}, body, { legs: L(leg(50, 100, 112)) })]]   // feat 682 — the calf raise in the sled: legs nearly straight, only the ankles work
    : [[0, Object.assign({}, body, { legs: leg(24, 74) })], [1, Object.assign({}, body, { legs: leg(49, 99) })]];
  return _mSpec({ keys: K, equip: 'machine', load: 180, track: 'foot', cam: { k: 0.9, dx: -10 },
    props: (J) => { const a = J.legs[0].ankle, c = [a[0] + 5, a[1] + 5]; return [['cap', [-12, 30, 0], [-52, 86, 0], 6.5, 6.5, 'pad'], ['cap', [-12, 30, 10], [-52, 86, 10], 6, 6, 'pad'], ['cap', [-12, 30, -10], [-52, 86, -10], 6, 6, 'pad'], ['box', -20, 6, 22, 28, -16, 16, 'pad'],
      ['cap', [-30, 4, 34], [96, 130, 34], 2.6, 2.6, 'machine'], ['cap', [-30, 4, -34], [96, 130, -34], 2.6, 2.6, 'machine'], ['cap', [c[0] + 17, c[1] - 17, -26], [c[0] + 17, c[1] - 17, 26], 3, 3, 'machine', 0.2], ['cap', [c[0] - 12, c[1] + 12, -26], [c[0] - 12, c[1] + 12, 26], 3, 3, 'machine', 0.2],
      ['cap', [c[0] + 17, c[1] - 17, 26], [c[0] - 12, c[1] + 12, 26], 3, 3, 'machine', 0.2], ['cap', [c[0] + 17, c[1] - 17, -26], [c[0] - 12, c[1] + 12, -26], 3, 3, 'machine', 0.2], ['disc', [c[0] + 14, c[1] + 14, 42], 22.5, 'z', 'p25', 4], ['disc', [c[0] + 14, c[1] + 14, -42], 22.5, 'z', 'p25', 4]]; } },
    { t: [2.2, 0.3, 1.4, 0.5], m: { quads: 1, glutes: 0.8, hams: 0.4, adductors: 0.4, calves: 0.3 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
      cue: ['Lower the sled until the knees come toward the armpits. Hips stay glued to the seat.', 'Lower back still on the pad: stop before the pelvis tucks under.', 'Push through the whole foot; knees track over the toes.', 'Straighten without snapping the knees locked.'] });
};

RS_MOTIONS['leg-extension'] = (eq, o) => {
  const body = { pelvis: [0, 62], trunk: 102, look: 6, arms: { to: [6, -52, 6], rel: true, pole: [-1, 0, 0.6] } }, leg = (k) => ({ f: 88, a: 3, k, hint: [0, -1, 0], toeOut: o.toes === 'out' ? 35 : o.toes === 'in' ? -15 : undefined });
  /* feat 761 — toes 'out' / 'in': the feet turned out or in. stacks: each leg on its own lever and stack. bandExt: seated on
     a bench, a band from one ankle to an anchor behind, one leg at a time. rock: the Roc-It seat rocks back as the legs
     straighten. */
  if (o.bandExt) { const sb = { pelvis: [0, 58], trunk: 92, look: 4, arms: { to: [4, -50, 8], rel: true, pole: [-1, 0, 0.6] } }, ext = k => [{ f: 88, a: 3, k, hint: [0, -1, 0] }, { to: [24, RS.ankleY, 12], pole: [1, 0.2, 0.2] }];
    return _mSpec({ keys: [[0, Object.assign({}, sb, { legs: ext(96) })], [1, Object.assign({}, sb, { legs: ext(4) })]], equip: 'none', track: 'foot', uni: true,
      props: J => rsProp.bench(-40, 30, 52).concat([['cap', J.legs[0].ankle, [-30, 6, 12], 1.3, 1.3, 'loop'], ['cap', [-30, 0, 12], [-30, 10, 12], 2.4, 2.4, 'machine']]) },
      { start: 'bottom', t: [2.0, 0.2, 1.1, 0.8], m: { quads: 1 }, lab: ['Lower', 'Start', 'Extend', 'Squeeze'], cue: ['Bend the knee back slowly against the band.', 'Sitting on the bench, the band round the ankle and anchored behind.', 'Straighten the knee against the band.', 'Squeeze the quad at the top.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: leg(96) })], [1, Object.assign({}, body, o.rock ? { trunk: 114, look: 0 } : {}, { legs: leg(4) })]], equip: 'machine', load: 55, track: 'foot',
    props: (J) => rsProp.seat(-16, 34, 56, { h: 64, lean: 12 }).concat([_mPadAt(J), ['cap', [44, 56, 20], [J.legs[0].ankle[0], J.legs[0].ankle[1], 20], 1.8, 1.8, 'machine'], ['cap', [44, 56, -20], [J.legs[0].ankle[0], J.legs[0].ankle[1], -20], 1.8, 1.8, 'machine'], ['cap', [-30, 0, 0], [-30, 60, 0], 4, 4, 'machine']],
      o.stacks ? [1, -1].map(sd => ['box', -60, -42, 0, 140, sd > 0 ? 8 : -26, sd > 0 ? 26 : -8, 'machine']) : []) },
    { start: 'bottom', t: [2.4, 0.2, 1.2, 0.8], m: { quads: 1 }, lab: ['Lower', 'Start', 'Extend', 'Squeeze'],
      cue: ['Lower for a slow count; do not let the stack drop.', 'Knees in line with the machine pivot, back against the pad, grip the handles.', 'Straighten the knees; lift with the thighs, not by rocking back.', 'Lock out and squeeze the quads hard for a beat.'] });
};

RS_MOTIONS['leg-curl'] = (eq, o) => {
  if (o.seat) {
    const body = { pelvis: [0, 62], trunk: 104, look: 6, arms: { to: [6, -52, 6], rel: true, pole: [-1, 0, 0.6] } }, leg = (k) => ({ f: 84, a: 3, k, hint: [0, -1, 0] });
    return _mSpec({ keys: [[0, Object.assign({}, body, { legs: leg(8) })], [1, Object.assign({}, body, { legs: leg(104) })]], equip: 'machine', load: 45, track: 'foot',
      props: (J) => rsProp.seat(-16, 30, 56, { h: 64, lean: 14 }).concat([_mPadAt(J), ['cap', [40, 68, -18], [40, 68, 18], 4.5, 4.5, 'pad'], ['cap', [-30, 0, 0], [-30, 60, 0], 4, 4, 'machine']]) },
      { start: 'bottom', t: [2.4, 0.2, 1.2, 0.7], m: { hams: 1, calves: 0.4 }, lab: ['Return', 'Start', 'Curl', 'Squeeze'],
        cue: ['Let the legs straighten slowly; feel the hamstrings lengthen.', 'Thigh pad snug, back against the seat.', 'Pull the heels down and back under the seat.', 'Squeeze with the knees fully bent.'] });
  }
  const kn = !!o.kneel, st = { to: [0, RS.ankleY, 9], pole: [1, 0.1, 0.3] };   // feat 626 — the kneeling / standing machine: lean on the chest pad, one leg curls
  /* feat 761 — toes 'out': the feet turned out. mid: held at 90 degrees of knee bend. floorBand: face down on a mat, a band
     from the ankles to a post past the feet. dbFeet: face down on a bench, a dumbbell held between the feet. */
  if (o.floorBand) { const fb = { pelvis: [0, 13], trunk: 3, look: -6, arms: { to: [20, -8, 4], rel: true, pole: [-1, 1, 0.4] } }, L = k => ({ f: -90, a: 3, k, hint: [0, 1, 0] });
    return _mSpec({ keys: [[0, Object.assign({}, fb, { legs: L(6) })], [1, Object.assign({}, fb, { legs: L(112) })]], equip: 'none', track: 'foot', cam: { dx: 10 },
      props: J => rsProp.mat(-120, 80).concat(J.legs.map(l => ['cap', l.ankle, [-128, 8, l.ankle[2] * 0.5], 1.2, 1.2, 'loop']), [['cap', [-130, 0, 0], [-130, 16, 0], 2.6, 2.6, 'machine']]) },
      { start: 'bottom', t: [2.2, 0.2, 1.2, 0.7], m: { hams: 1, calves: 0.3, glutes: 0.3 }, lab: ['Lower', 'Start', 'Curl', 'Squeeze'], cue: ['Lower slowly against the band.', 'Face down on the mat, the band round the ankles, anchored past the feet.', 'Curl the heels toward the glutes, the hips staying down.', 'Squeeze the hamstrings.'] }); }
  const body = kn ? { pelvis: [-8, RS_HIP - 2], trunk: 62, look: 12, arms: { to: [30, -26, 8], rel: true, pole: [-1, -0.4, 0.6] } } : { pelvis: [0, 57], trunk: 2, look: -10, arms: { to: [16, -14, 10], rel: true, pole: [-1, 0, 1] } }, leg = (k) => kn ? [{ f: -6, a: 3, k: k + 4, hint: [-1, 0, 0] }, st] : ({ f: -90, a: 3, k, hint: [0, 1, 0] });
  const legT = k => { const l = leg(k); return o.toes === 'out' ? (Array.isArray(l) ? l : Object.assign({}, l, { toeOut: 35 })) : l; };
  const dbF = J => { const m = [(J.legs[0].ankle[0] + J.legs[1].ankle[0]) / 2, (J.legs[0].ankle[1] + J.legs[1].ankle[1]) / 2, 0], u = _rv.norm(_rv.sub(J.legs[0].ankle, J.legs[0].knee)), at = d => _rv.add(m, _rv.mul(u, d));
    return [['cap', at(-4), at(10), 1.3, 1.3, 'steel'], ['cap', at(10), at(17), 6.2, 6.2, 'iron'], ['cap', at(-10), at(-4), 6.2, 6.2, 'iron']]; };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: legT(6) })], [1, Object.assign({}, body, { legs: legT(o.mid ? 84 : 112) })]], equip: o.dbFeet ? 'none' : 'machine', load: 40, track: 'foot', cam: { dx: 10 },
    props: (J) => o.dbFeet ? rsProp.bench(-30, 70, 50).concat(dbF(J)) : (kn ? [['cap', [J.shd[0] + 4, J.shd[1] - 20, -13], [J.shd[0] + 4, J.shd[1] - 20, 13], 6, 6, 'pad'], ['cap', [J.shd[0] + 8, 0, 0], [J.shd[0] + 6, J.shd[1] - 26, 0], 3, 3, 'machine'], ['cap', [J.legs[0].knee[0] + 9, J.legs[0].knee[1] + 4, -4], [J.legs[0].knee[0] + 9, J.legs[0].knee[1] + 4, 22], 4.5, 4.5, 'pad']] : rsProp.bench(-50, 70, 50)).concat([_mPadAt(J), ['cap', [-44, 50, 22], [J.legs[0].ankle[0], J.legs[0].ankle[1], 22], 1.8, 1.8, 'machine']]) },
    { start: 'bottom', t: [2.4, 0.2, 1.2, 0.7], m: { hams: 1, calves: 0.4, glutes: 0.3 }, lab: ['Lower', 'Start', 'Curl', 'Squeeze'],
      cue: ['Lower slowly to straight legs; the hips stay down.', 'Hips pressed into the bench, knees just off the edge.', 'Pull the heels to the glutes without the hips lifting.', 'Squeeze the hamstrings at the top.'] });
};

RS_MOTIONS['calf-raise'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'machine'], 'none');
  const P8 = 8, sit = !!o.seat, pose = (ay, fd) => sit
    ? { pelvis: [-41, 57], trunk: 88, legs: { to: [0, ay, 11], pole: [0.3, 1, 0.2], fdir: fd, toeOut: 6 }, arms: { to: [-6, ay + RS.shank + 5, 11], pole: [-1, -0.2, 0.6] } }   // feat 626 — seated: the knees are bent, so the soleus does the work
    : o.hinge ? { pelvis: [-1, ay + RS.shank + RS.thigh - 0.6], trunk: 6, look: -20, legs: { to: [0, ay, 11], pole: [1, 0, 0.3], fdir: fd, toeOut: 6 }, arms: { to: [52, 92, 16], pole: [-1, -0.3, 0.3] } }   // feat 693 — the donkey raise: hinged flat over a support
    : Object.assign({ pelvis: [-1, ay + RS.shank + RS.thigh - 0.6], trunk: 89, legs: { to: [0, ay, 11], pole: [1, 0, 0.3], fdir: fd, toeOut: 6 } }, eq === 'barbell' ? { barS: [-5, 3], arms: { grip: 40, pole: [-0.6, -1, 0.3] } } : { arms: { f: 0, a: 8, e: 5 } });
  if (o.tib) { const fx = 30, b = { pelvis: [0, RS.ankleY + Math.sqrt(Math.pow(RS.thigh + RS.shank - 1.5, 2) - fx * fx)], trunk: 94, look: 0, arms: { f: 0, a: 8, e: 5 } }, ft = fd => ({ legs: { to: [fx, RS.ankleY + fd * 0.16, 11], pole: [1, 0, 0.3], fdir: fd, toeOut: 6 } });   // feat 720 — the tibialis raise
    return _mSpec({ keys: [[0, Object.assign({}, b, ft(0))], [1, Object.assign({}, b, ft(34))]], equip: 'none', noPath: true, cam: { k: 0.92 }, props: [['box', -24, -14, 0, 200, -50, 50, 'wall']] },
      { start: 'bottom', t: [1.4, 0.3, 1.0, 1.0], m: { shins: 1 }, lab: ['Lower', 'Flat', 'Lift', 'Hold'],
        cue: ['Lower the toes slowly back to the floor.', 'Back and hips against the wall, heels a foot in front of it, legs straight.', 'Pull the toes up toward the shins as high as they go; the heels stay down.', 'Hold the top a second; feel it in the front of the shins.'] }); }
  const kneePad = (J) => { const k = J.legs[0].knee; return eq === 'machine' ? [['cap', [k[0] - 4, k[1] + 9, -20], [k[0] - 4, k[1] + 9, 20], 4.5, 4.5, 'pad'], ['cap', [k[0] - 4, k[1] + 9, 0], [k[0] + 30, k[1] + 16, 0], 2.4, 2.4, 'machine']] : []; };
  /* feat 757 — hack: on a hack-squat sled, leaning back along it, the shoulders under its pads. bandCalf: a band from
     under the feet to the hands at the shoulders. rackIso: rising into a bar pinned in a rack, an isometric. wallBent:
     the hands on a wall and the knees bent, the soleus raise. heelDrop: the Alfredson drop, up on two feet and down
     slowly on one. tibBar: seated, a tib bar hooked over the feet, the toes pulled up. heelWalk: walking on the heels,
     the toes up. */
  const cm7 = { calves: 1 }, step = [['box', 6, 42, 0, P8, -30, 30, 'wood']], lo = P8 + 4, hi = P8 + 18.6;
  if (o.hack) { const ln = 18 * Math.PI / 180, L = RS.shank + RS.thigh - 0.6, K = (ay, fd) => ({ pelvis: [-1 - Math.sin(ln) * L, ay + Math.cos(ln) * L], trunk: 108, legs: { to: [0, ay, 11], pole: [1, 0, 0.3], fdir: fd, toeOut: 6 }, arms: { to: [12, 4, 4], rel: true, pole: [0, -1, 0.5] }, look: -6 });
    const sled = J => { const h = J.hip, sh = J.shd, u = [Math.cos(108 * Math.PI / 180), Math.sin(108 * Math.PI / 180)], b = [-u[1], u[0]], off = (p, k, j) => [p[0] + b[0] * k + u[0] * j, p[1] + b[1] * k + u[1] * j];
      const p0 = off(h, -12, -6), p1 = off(sh, -12, 8); return [['cap', [p0[0], p0[1], 0], [p1[0], p1[1], 0], 7, 7, 'pad']].concat([1, -1].map(sd => { const a = off(sh, -4, 7), c = off(sh, 9, 7); return ['cap', [a[0], a[1], sd * 16], [c[0], c[1], sd * 16], 4, 4, 'pad']; }),
        [1, -1].map(sd => ['cap', [p0[0] - 8, 0, sd * 28], [p1[0] - 8, p1[1] + 30, sd * 28], 3, 3, 'machine']), [['box', -8, 34, 0, P8, -28, 28, 'machine']]); };
    return _mSpec({ keys: [[0, K(lo, 12)], [1, K(hi, -35)]], equip: 'none', track: 'hip', cam: { k: 0.9 }, props: sled }, { start: 'bottom', t: [2.2, 0.8, 1.0, 1.0], m: cm7, lab: ['Lower', 'Stretch', 'Rise', 'Squeeze'],
      cue: ['Let the heels sink below the platform edge.', 'Back on the sled, shoulders under the pads, the balls of the feet on the edge.', 'Push up onto the toes, the knees straight.', 'Squeeze at the top.'] }); }
  if (o.bandCalf) return _mSpec({ keys: [[0, Object.assign({}, pose(lo, 12), { arms: { to: [12, 0, 2], rel: true, pole: [0, -1, 0.6] } })], [1, Object.assign({}, pose(hi, -35), { arms: { to: [12, 0, 2], rel: true, pole: [0, -1, 0.6] } })]], equip: 'band', lineSplit: true, lineFrom: [4, P8 + 1, 12], track: 'hip', cam: { k: 0.92 }, props: step },
    { start: 'bottom', t: [2.0, 0.6, 1.0, 1.0], m: cm7, lab: ['Lower', 'Stretch', 'Rise', 'Squeeze'], cue: ['Lower the heels slowly.', 'The band under the balls of the feet, the handles at the shoulders.', 'Rise onto the toes against the band.', 'Hold the top.'] });
  if (o.rackIso) { const by = hi + RS.shank + RS.thigh - 0.6 + RS.trunk * Math.sin(89 * Math.PI / 180) + 3, rack = rsProp.uprights(-24, 210, 58).concat(rsProp.uprights(16, 210, 58), [1, -1].map(sd => ['cap', [-30, by + 3, sd * 52], [22, by + 3, sd * 52], 1.6, 1.6, 'steel']));
    return _mSpec({ keys: [[0, pose(lo, 12)], [1, pose(hi, -35)]], equip: 'barbell', load: [10], track: 'hip', cam: { k: 0.86 }, props: step.concat(rack) },
      { start: 'bottom', t: [1.6, 0.6, 1.0, 10], m: cm7, lab: ['Lower', 'Set', 'Rise', 'Push'], cue: ['Lower the heels and step out.', 'The bar on the back, just under the rack pins.', 'Rise onto the toes until the bar meets the pins.', 'Push up into the pins as hard as you can and hold.'] }); }
  if (o.wallBent) { const K = (ay, fd) => ({ pelvis: [-8, ay + 80], trunk: 78, legs: { to: [0, ay, 11], pole: [1, 0, 0.3], fdir: fd, toeOut: 6 }, arms: { to: [62, 140, 22], pole: [-0.3, -1, 0.5] }, look: 0 });
    return _mSpec({ keys: [[0, K(RS.ankleY + 1, 2)], [1, K(RS.ankleY + 13, -40)]], equip: 'none', track: 'hip', cam: { k: 0.9 }, props: rsProp.wall(64) },
      { start: 'bottom', t: [1.6, 0.4, 1.0, 0.8], m: cm7, lab: ['Lower', 'Bottom', 'Rise', 'Top'], cue: ['Lower the heels to the floor.', 'Hands on the wall, the knees bent and staying bent.', 'Rise onto the toes; the knees do not straighten.', 'Hold the top; feel it low in the calf.'] }); }
  if (o.heelDrop) { const dn = P8 + 1, two = (ay, fd) => pose(ay, fd), one = (ay, fd) => { const k = pose(ay, fd); return Object.assign({}, k, { legs: [k.legs, { to: [-16, ay + 26, 11], pole: [1, -0.3, 0.2], fdir: -10 }] }); };
    return Object.assign({ keys: [[0, two(dn, 24)], [0.3, two(hi, -35)], [0.5, one(hi, -35)], [0.8, one(dn, 24)], [1, two(dn, 24)]], equip: 'none', track: 'hip', cam: { k: 0.92 }, deficit: true, props: [['box', 6, 42, 0, P8 + 5, -30, 30, 'wood']] },
      _mSeq([['Rise on two', 0.8, 0, 0.3, { calves: 0.7 }, 'Rise onto the toes on both feet.'], ['One foot off', 0.5, 0.3, 0.5, { calves: 0.6 }, 'Lift one foot off the step.'], ['Lower on one', 4.0, 0.5, 0.8, cm7, 'Lower slowly on one leg, the heel sinking below the step.'],
        ['Both feet', 0.6, 0.8, 1, { calves: 0.4 }, 'Put the other foot back down; rise on two again.']], [2, 2])); }
  if (o.tibBar) { const seat = { pelvis: [-4, 62], trunk: 90, arms: { to: [-6, 64, 26], pole: [-1, -0.2, 0.4] }, look: 0 }, F = fd => Object.assign({}, seat, { legs: { to: [40, 22, 11], pole: [1, 1, 0.1], fdir: fd } });
    const tb = J => { const a0 = J.legs[0].ankle, a1 = J.legs[1].ankle, m = [(a0[0] + a1[0]) / 2 + 9, (a0[1] + a1[1]) / 2 + 4, 0], e = [m[0] + 30, m[1] - 8, 0];
      return [['cap', [m[0], m[1], -14], [m[0], m[1], 14], 1.8, 1.8, 'steel'], ['cap', m, e, 1.8, 1.8, 'steel'], ['disc', e, 11, 'x', 'p10', 3]]; };
    return _mSpec({ keys: [[0, F(-40)], [1, F(15)]], equip: 'none', noPath: true, cam: { k: 0.9 }, props: J => [['box', -26, 12, 0, 56, -20, 20, 'pad']].concat(tb(J)) },
      { start: 'bottom', t: [1.4, 0.3, 1.0, 1.0], m: { shins: 1 }, lab: ['Lower', 'Down', 'Lift', 'Top'], cue: ['Let the bar pull the toes down slowly.', 'Seated high, the tib bar hooked over the tops of the feet.', 'Pull the toes up toward the shins, lifting the bar.', 'Hold the top a second.'] }); }
  if (o.heelWalk) { const L = (x, y) => ({ to: [x, RS.ankleY + 3 + y, 11], pole: [1, 0, 0.3], fdir: 30 }), K = (a, b) => ({ pelvis: [-1, RS_HIP - 3], trunk: 88, arms: { f: 6, a: 8, e: 10 }, legs: [a, b], look: 0 });
    return Object.assign({ keys: [[0, K(L(12, 0), L(-12, 0))], [0.25, K(L(0, 0), L(0, 8))], [0.5, K(L(-12, 0), L(12, 0))], [0.75, K(L(0, 8), L(0, 0))], [1, K(L(12, 0), L(-12, 0))]], equip: 'none', noPath: true, cam: { k: 0.92 } },
      _mSeq([['Step', 0.5, 0, 0.5, { shins: 1, calves: 0.2 }, 'Walk on the heels, the toes and the balls of the feet pulled up.'], ['Step', 0.5, 0.5, 1, { shins: 1, calves: 0.2 }, 'Small steps; the toes never touch down.']], [0, 1])); }
  return _mSpec({ keys: [[0, pose(o.deficit ? P8 + 1 : P8 + 4, o.deficit ? 24 : 12)], [1, pose(P8 + (sit ? 15 : 18.6), sit ? -30 : -35)]], equip: eq === 'machine' ? 'none' : (sit && eq === 'barbell') ? 'dumbbell' : eq, load: _mLoad(eq, [25, 20], 24), dbAxis: 'x', track: sit ? 'foot' : 'hip', cam: { k: 0.92 }, seated: sit, deficit: !!o.deficit,
    props: sit ? (J) => [['box', 6, 42, 0, P8, -30, 30, 'wood']].concat(rsProp.seat(-58, -26, 51), kneePad(J)) : [['box', 6, 42, 0, o.deficit ? P8 + 5 : P8, -30, 30, 'wood']].concat(o.hinge ? [['box', 44, 74, 0, 90, -24, 24, 'pad']] : []) },
    { start: 'bottom', t: [2.2, 0.8, 1.0, 1.0], m: { calves: 1 }, lab: ['Lower', 'Stretch', 'Rise', 'Squeeze'],
      cue: ['Lower the heels slowly below the edge.', 'Full stretch; pause so there is no bounce out of the bottom.', 'Rise straight up onto the big-toe side of the foot. Knees stay straight.', 'As high as the ankles go. Hold a full second.'] });
};

RS_MOTIONS['hip-thrust'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell'], 'none'); const legs = { to: [66, RS.ankleY, 14], pole: [0, 1, 0.2] }, arms = eq === 'barbell' ? { grip: 30, pole: [0, -0.3, 1] } : { f: 60, a: 20, e: 10, local: true };
  /* feat 756 — machine: a hip-thrust machine, its padded lever across the hips. db: a dumbbell held across the hips. kas:
     the Kas glute bridge, a short range near the top. frog: the soles together and the knees open. kneeBand: a band
     above the knees. curlpad: face up on a lying leg-curl machine, the heels on its roller pad. */
  const ht = { glutes: 1, hams: 0.6, quads: 0.4, abs: 0.4, erectors: 0.3 };
  if (o.curlpad) { const lg = { to: [72, 58, 12], pole: [0, 1, 0.2], fdir: 0 }, k = (p, t) => ({ pelvis: p, trunk: t, legs: lg, arms: { to: [-6, 52, 26], pole: [0, 1, 0.4] }, look: 6 });
    const mach = rsProp.bench(-60, 58, 45).concat([['cap', [72, 52, -18], [72, 52, 18], 5, 5, 'pad'], ['cap', [72, 52, 0], [64, 20, 0], 2.4, 2.4, 'machine'], ['cap', [64, 0, 0], [64, 20, 0], 3, 3, 'machine']]);
    return _mSpec({ keys: [[0, k([25, 51], 180)], [1, k([22, 70], 201.5)]], equip: 'none', track: 'hip', props: mach },
      { start: 'bottom', t: [1.8, 0.3, 1.1, 1.0], m: { glutes: 1, hams: 0.9, abs: 0.3 }, lab: ['Lower', 'Flat', 'Bridge', 'Top'],
        cue: ['Lower the hips back onto the bench.', 'Face up on the leg-curl bench, the heels on the roller pad.', 'Drive the heels down into the pad and lift the hips.', 'A straight line from the knees to the shoulders; squeeze.'] }); }
  const lgF = o.frog ? { to: [44, RS.ankleY + 2, 3], pole: [0, 1, 2.2], toeOut: 40 } : legs, armsD = o.db ? [{ to: [18, 32, 14], pole: [0, 1, 0.4] }, { to: [23, 59, 14], pole: [0, 1, 0.4] }] : o.machine ? [{ to: [18, 33, 27], pole: [0, 1, 0.5] }, { to: [25, 60, 27], pole: [0, 1, 0.5] }] : null;   // the hands on the dumbbell, or on the ends of the machine's pad
  const K0 = Object.assign({ pelvis: o.kas ? [19, 38] : [14.5, 21.5], trunk: o.kas ? 168 : 149.3, legs: lgF, arms: armsD ? armsD[0] : arms, look: 28 }, eq === 'barbell' ? { barH: [6, 11] } : {}), K1 = Object.assign({ pelvis: o.kas ? [21.4, 46] : [21.8, 48], trunk: o.kas ? 177 : 180, legs: lgF, arms: armsD ? armsD[1] : arms, look: 34 }, eq === 'barbell' ? { barH: [1, 13] } : {});
  const extra = J => { const out = [], h = J.hip;
    if (o.machine) out.push(['cap', [h[0] + 3, h[1] + 12, -22], [h[0] + 3, h[1] + 12, 22], 5, 5, 'pad'], ['cap', [h[0] + 3, h[1] + 12, 24], [70, 22, 24], 2.6, 2.6, 'machine'], ['cap', [h[0] + 3, h[1] + 12, -24], [70, 22, -24], 2.6, 2.6, 'machine'], ['cap', [70, 0, 26], [70, 24, 26], 3, 3, 'machine'], ['cap', [70, 0, -26], [70, 24, -26], 3, 3, 'machine']);
    if (o.db) out.push(['cap', [h[0] + 4, h[1] + 10, -9], [h[0] + 4, h[1] + 10, 9], 1.3, 1.3, 'steel'], ['cap', [h[0] + 4, h[1] + 10, 9], [h[0] + 4, h[1] + 10, 17], 6.4, 6.4, 'iron'], ['cap', [h[0] + 4, h[1] + 10, -9], [h[0] + 4, h[1] + 10, -17], 6.4, 6.4, 'iron']);
    if (o.kneeBand) { const at = (l) => _rv.add(l.knee, _rv.mul(_rv.sub(l.hip, l.knee), 0.12)); out.push(['cap', at(J.legs[0]), at(J.legs[1]), 1.6, 1.6, 'loop']); }
    return out; };
  return _mSpec({ keys: [[0, K0], [1, K1]],
    equip: eq === 'barbell' ? 'barbell' : 'none', load: _mLoad(eq, [25, 25, 10], 0), track: eq === 'barbell' ? null : 'hip', props: (o.machine || o.db || o.kneeBand) ? (J => rsProp.bench(-72, -22, 42).concat(extra(J))) : rsProp.bench(-72, -22, 42) },
    { start: 'bottom', t: [1.8, 0.3, 1.1, 1.0], m: { glutes: 1, hams: 0.6, quads: 0.4, abs: 0.4, erectors: 0.3 }, lab: ['Lower', 'Bottom', 'Thrust', 'Lockout'],
      cue: ['Lower the hips under control; the shoulder blades stay on the bench.', 'Chin tucked, ribs down, feet flat with the shins near vertical at the top.', 'Drive through the heels and push the hips straight up.', 'Squeeze the glutes until hips are level with the knees. Do not arch the lower back.'] });
};

RS_MOTIONS['bridge'] = (eq, o) => {
  /* feat 776 — sbk, the stability-ball bridges (they played a floor bridge over a small ball). sh: the shoulders and upper
     back on the ball, the hips driven up to a tabletop; heel: on the floor, the heels on the ball, the body lifted to a
     straight line; march: from the ball bridge, one foot lifted at a time; ext: face down over the ball, the hands on the
     floor, the legs lifted to level; tilt: sat on the ball, the pelvis tilting back and forward. */
  if (o.sbk) { const K = o.sbk, R0 = 32, armsL = { f: 40, a: 30, e: 70, local: true }, plant = { to: [62, RS.ankleY, 14], pole: [0, 1, 0.2] }; let A, B, M, props, lab, cue, t = [1.6, 0.4, 1.1, 1.0], m = { glutes: 1, hams: 0.6, abs: 0.5 };
    if (K === 'sh' || K === 'march') { const wide = y => ({ to: [-26, y, 74], pole: [0, 1, 0.2] }), top = { pelvis: [20, 70], trunk: 180, look: 20, arms: wide(62) };   /* the arms out to the sides for balance */
      if (K === 'sh') { A = { pelvis: [16, 44], trunk: 150, look: 0, legs: plant, arms: wide(58) }; B = Object.assign({}, top, { legs: plant }); lab = ['Lower', 'Sagged', 'Bridge', 'Tabletop'];
        cue = ['Let the hips sink toward the floor.', 'The shoulders and upper back on the ball, the feet flat on the floor.', 'Drive the hips up until the trunk is level, a tabletop.', 'Hold the tabletop: glutes tight, the ball still.']; }
      else { const lift = { to: [46, 40, 14], pole: [0, 1, 0.2] }; A = Object.assign({}, top, { legs: [lift, plant] }); B = Object.assign({}, top, { legs: [plant, lift] }); t = [0.9, 0.4, 0.9, 0.4]; lab = ['Switch', 'One foot up', 'Switch', 'Other foot up'];
        cue = ['Put the foot down and lift the other.', 'In the ball bridge, one foot lifted off the floor.', 'Switch feet without the hips dropping or turning.', 'Hips level; the ball does not roll.']; }
      props = rsProp.mat(-90, 100).concat(rsProp.swiss([-30, R0, 0], R0)); }
    else if (K === 'heel') { const hl = x => ({ to: [x, 60, 12], pole: [0, 1, 0.2] }); A = { pelvis: [26, 11], trunk: 180, look: 0, legs: hl(98), arms: { f: 92, a: 14, e: 4 } }; B = { pelvis: [23, 29], trunk: 200, look: 30, legs: hl(104), arms: { f: 92, a: 14, e: 4 } };   /* the trunk pivots about the shoulders, the heels on top of the ball, which rolls out a little so the legs stay straight */
      props = J => rsProp.mat(-70, 140).concat(rsProp.swiss([J.legs[0].ankle[0] + 4, 27, 0], 27)); lab = ['Lower', 'Floor', 'Lift', 'Straight line'];
      cue = ['Lower the hips to the floor.', 'Lying down, the heels on top of the ball, arms on the floor.', 'Lift the hips until shoulders, hips and heels make a straight line.', 'Hold; the ball tries to roll away and you do not let it.']; }
    else if (K === 'ext') { const hands = { to: [62, 3, 22], pole: [-0.5, 0.2, 1] }; A = { pelvis: [0, 72], trunk: -35, look: -20, legs: { to: [-58, 12, 12], pole: [0, -1, 0], fdir: -60 }, arms: hands }; B = { pelvis: [0, 72], trunk: -35, look: -20, legs: { to: [-86, 74, 12], pole: [0, -1, 0], fdir: 180 }, arms: hands };
      props = rsProp.mat(-100, 90).concat(rsProp.swiss([0, R0, 0], R0)); m = { glutes: 1, hams: 0.8, erectors: 0.5 }; lab = ['Lower', 'Toes down', 'Lift', 'Level'];
      cue = ['Lower the legs back toward the floor.', 'Face down over the ball, the hips on it, the hands on the floor.', 'Lift both legs until they are level with the body, squeezing the glutes.', 'Hold level; no arching the low back.']; }
    else { const feet = { to: [44, RS.ankleY, 16], pole: [0.3, 1, 0.2] }, hands = { to: [26, 72, 16], pole: [0, -1, 0.3] }; A = { pelvis: [-3, 72], trunk: 96, curl: 0.15, look: 0, legs: feet, arms: hands }; B = { pelvis: [3, 72], trunk: 86, curl: -0.15, look: 0, legs: feet, arms: hands };
      props = rsProp.mat(-60, 80).concat(rsProp.swiss([0, R0, 0], R0)); t = [1.4, 0.3, 1.4, 0.3]; m = { abs: 0.6, erectors: 0.5 }; lab = ['Tilt back', 'Tucked', 'Tilt forward', 'Arched'];
      cue = ['Roll the pelvis back under you, the ball rolling a little forward.', 'Sat tall on the ball, the feet flat, the hands on the thighs.', 'Tilt the pelvis forward, the low back arching a little.', 'Then back; small and smooth, the shoulders still.']; }
    return _mSpec({ keys: M ? [[0, A], [0.5, M], [1, B]] : [[0, A], [1, B]], equip: 'none', noPath: true, onBall: true, track: 'hip', cam: { dx: -6 }, props }, { start: 'bottom', t, m, lab, cue }); }
  if (o.march) {   /* feat 693 — the march: the hips stay up and the knees lift in turn */
    const plant = { to: [62, RS.ankleY, 12], pole: [0, 1, 0.2] }, lift = { to: [44, 52, 12], pole: [0, 1, 0.2] }, arms = { f: 92, a: 14, e: 4 }, top = { pelvis: [17, 32], trunk: 205, look: 42, arms };
    return _mSpec({ keys: [[0, Object.assign({}, top, { legs: [lift, plant] })], [1, Object.assign({}, top, { legs: [plant, lift] })]], equip: 'none', track: 'hip', props: rsProp.mat(-60, 80) },
      { start: 'bottom', t: [0.9, 0.4, 0.9, 0.4], m: { glutes: 1, hams: 0.6, abs: 0.6 }, lab: ['Switch', 'Left up', 'Switch', 'Right up'],
        cue: ['Put the foot down and lift the other knee.', 'Hips up in a bridge, one knee lifted toward the chest.', 'Switch legs slowly; the hips do not drop or tilt.', 'Hold the hips level, squeezing the standing-side glute.'] });
  }
  const legs = { to: [62, RS.ankleY, 12], pole: [0, 1, 0.2] }, arms = { f: 92, a: 14, e: 4 };
  /* feat 702 — single: the free leg held out straight in line with the other thigh. curl: the hips stay up while the
     heels slide out and back in (sliders, straps) or roll a stability ball in and out. */
  const free = (px, py) => ({ to: [px + 72, py + 46, 12], pole: [0, 1, 0.2] });
  if (o.curl) { const bl = !!o.ball, hy = bl ? 44 : RS.ankleY, out = { to: [96, hy, 12], pole: [0, 1, 0.2] }, inn = { to: [60, hy, 12], pole: [0, 1, 0.2] }, P0 = bl ? [8, 42] : [10, 26], P1 = bl ? [16, 44] : [17, 32];
    const lg = (lw, P) => o.single ? [free(P[0], P[1]), lw] : lw;
    return _mSpec({ keys: [[0, { pelvis: P0, trunk: bl ? 192 : 186, legs: lg(out, P0), arms, look: 20 }], [1, { pelvis: P1, trunk: 208, legs: lg(inn, P1), arms, look: 42 }]], equip: 'none', track: 'hip', onBall: true, cam: { dx: -10 },
      props: J => rsProp.mat(-60, 90).concat(bl ? rsProp.swiss([J.legs[o.single ? 1 : 0].ankle[0] + 8, 27, 0], 27) : []) },
      { start: 'bottom', t: [1.6, 0.3, 1.2, 0.5], m: { hams: 1, glutes: 0.8, abs: 0.4 }, lab: ['Extend', 'Long', 'Curl', 'In'],
        cue: ['Slide the heels back out slowly until the legs are nearly straight; the hips stay up.', bl ? 'Heels on the ball, hips lifted, arms on the floor.' : 'Heels on the sliders or in the straps, hips lifted.', 'Pull the heels in toward the glutes, lifting the hips higher.', 'Squeeze the hamstrings, knees over the hips.'] }); }
  /* feat 746 — lever: the feet far out, the legs nearly straight. raised: the feet up on a bench. kneeBand: a band round
     the thighs above the knees. frog: the soles together, the knees dropped open, a short pump. wrestler: the wrestler's
     bridge, the body arched up from the feet onto the top of the head, the arms crossed. */
  if (o.lever || o.raised || o.frog) { const L = o.lever ? { to: [94, RS.ankleY, 12], pole: [0, 1, 0.2] } : o.raised ? { to: [64, 45 + RS.ankleY, 12], pole: [0, 1, 0.2] } : { to: [44, RS.ankleY + 2, 3], pole: [0, 1, 2.2], toeOut: 40 };
    const lo = o.raised ? { pelvis: [21.5, 11], trunk: 177 } : { pelvis: [21.5, 11], trunk: 177 }, hi = o.lever ? { pelvis: [22, 30], trunk: 196 } : o.raised ? { pelvis: [20, 46], trunk: 212 } : { pelvis: [18, 26], trunk: 200 };
    return _mSpec({ keys: [[0, Object.assign({ legs: L, arms, look: 0 }, lo)], [1, Object.assign({ legs: L, arms, look: 40 }, hi)]], equip: 'none', track: 'hip', cam: { dx: -6 }, props: o.raised ? rsProp.mat(-60, 60).concat(rsProp.bench(48, 96, 45)) : rsProp.mat(-60, 100) },
      { start: 'bottom', t: o.frog ? [0.7, 0.1, 0.6, 0.3] : [1.8, 0.3, 1.1, 1.2], m: { glutes: 1, hams: o.lever ? 1 : 0.7, adductors: o.frog ? 0.5 : 0.2, abs: 0.3 }, lab: ['Lower', 'Floor', 'Bridge', 'Hold'],
        cue: o.frog ? ['Lower a little.', 'Soles together, knees open, heels near the glutes.', 'Pump the hips up hard.', 'Squeeze at the top; short, quick reps.'] : o.raised ? ['Lower the hips to the floor.', 'Heels up on the bench.', 'Drive through the heels on the bench and lift the hips high.', 'A straight line from knees to shoulders.'] : ['Lower the hips.', 'Feet far out, the legs nearly straight.', 'Lift through the heels; the hamstrings do more here.', 'Hold, hips level.'] }); }
  if (o.wrestler) { const pl = { to: [72, RS.ankleY, 18], pole: [0, 1, 0.3] }, cross = { f: 30, a: -14, e: 150, local: true };
    return _mSpec({ keys: [[0, { pelvis: [28, 40], trunk: 222, legs: pl, arms: cross, look: 20 }], [1, { pelvis: [32, 62], trunk: 238, legs: pl, arms: cross, look: 30 }]], equip: 'none', track: 'hip', cam: { dx: -6 }, props: rsProp.mat(-60, 100) },
      { start: 'bottom', t: [2.0, 0.5, 2.0, 10], m: { neck: 1, glutes: 0.8, erectors: 0.8, hams: 0.4 }, lab: ['Lower', 'Set', 'Bridge', 'Hold'],
        cue: ['Ease the hips down, the head still on the mat.', 'Feet planted wide, the top of the head on the mat.', 'Drive the hips up and roll onto the top of the head.', 'Hold the arch, the neck strong; breathe.'] }); }
  if (o.single) return _mSpec({ keys: [[0, { pelvis: [21.5, 11], trunk: 177, legs: [free(21.5, 11), legs], arms, look: 0 }], [1, { pelvis: [17, 32], trunk: 205, legs: [free(17, 32), legs], arms, look: 42 }]], equip: 'none', track: 'hip', cam: { dx: -6 }, props: rsProp.mat(-60, 80) },
    { start: 'bottom', t: [1.8, 0.3, 1.1, 1.2], m: { glutes: 1, hams: 0.75, abs: 0.4 }, lab: ['Lower', 'Floor', 'Bridge', 'Hold'],
      cue: ['Lower the hips without letting them tilt.', 'One foot planted, the other leg held out straight.', 'Drive through the planted heel; the hips rise level.', 'Squeeze the glute; the free leg stays in line with the other thigh.'] });
  return _mSpec({ keys: [[0, { pelvis: [21.5, 11], trunk: 177, legs, arms, look: 0 }], [1, { pelvis: [17, 32], trunk: 205, legs, arms, look: 42 }]], equip: 'none', track: 'hip', cam: { dx: -6 },
    props: o.kneeBand ? (J => rsProp.mat(-60, 80).concat([['cap', _rv.add(J.legs[0].knee, _rv.mul(_rv.sub(J.legs[0].hip, J.legs[0].knee), 0.12)), _rv.add(J.legs[1].knee, _rv.mul(_rv.sub(J.legs[1].hip, J.legs[1].knee), 0.12)), 1.6, 1.6, 'loop']])) : rsProp.mat(-60, 80) },   // feat 746 — kneeBand: a band round the thighs above the knees
    { start: 'bottom', t: [1.8, 0.3, 1.1, 1.2], m: { glutes: 1, hams: 0.75, erectors: 0.3, abs: 0.3 }, lab: ['Lower', 'Floor', 'Bridge', 'Hold'],
      cue: ['Lower one vertebra at a time.', 'Flatten the lower back, heels a hand-length from the glutes.', 'Push through the heels and lift the hips until knees, hips and shoulders line up.', 'Squeeze the glutes; ribs stay down.'] });
};

RS_MOTIONS['back-ext'] = (eq, o) => {
  /* feat 736 — horiz: the horizontal bench (a GHD turned round), the legs level under the rollers and the trunk hanging
     straight down, rising to level. ball: the belly on a Swiss ball, the feet against a wall. twist: up turning one
     shoulder to the ceiling, alternating. glute: the upper back rounded and the chin tucked at the top, the feet turned
     out. bar: a bar across the upper back (the Roman-chair good morning). A plate is hugged through o.plate. */
  const m = { erectors: 1, glutes: 0.9, hams: 0.8 }, cr = { f: 30, a: -14, e: 150, local: true };
  if (o.horiz) { const G = rsProp.ghd(6, 100).map(q => q[0] === 'cap' ? ['cap', [-q[1][0], q[1][1], q[1][2]], [-q[2][0], q[2][1], q[2][2]], q[3], q[4], q[5]] : q[0] === 'box' ? ['box', -q[2], -q[1], q[3], q[4], q[5], q[6], q[7]] : q);
    const b = t => ({ pelvis: [0, 100], trunk: t, legs: { f: -90, a: 2, k: 2, fdir: 180 }, arms: cr, look: t < -30 ? 10 : 0 });
    return _mSpec({ keys: [[0, b(-84)], [1, b(2)]], equip: 'none', track: 'head', cam: { dx: 10, k: 0.84 }, props: G },
      { start: 'bottom', t: [2.2, 0.4, 1.3, 0.8], m, lab: ['Lower', 'Hang', 'Extend', 'Level'],
        cue: ['Fold at the hips and lower until the trunk hangs straight down.', 'Hips on the pad, the ankles locked under the rollers.', 'Squeeze the glutes and raise the trunk to level.', 'Level with the legs: a straight line, no higher.'] }); }
  if (o.ball) { const R = 27.5, b = t => ({ pelvis: [0, 2 * R + 8], trunk: t, legs: { to: [-66, RS.ankleY, 14], pole: [0, -1, 0.2], fdir: -60 }, arms: cr, look: t < 0 ? 10 : 0 });
    return _mSpec({ keys: [[0, b(-38)], [1, b(32)]], equip: 'none', track: 'head', onBall: true, cam: { dx: 10 }, props: rsProp.swiss([4, R, 0], R).concat(rsProp.wall(-82)) },
      { start: 'bottom', t: [2.2, 0.4, 1.3, 0.8], m, lab: ['Lower', 'Drape', 'Extend', 'In line'],
        cue: ['Curl forward over the ball.', 'The hips on top of the ball, the toes pressed against the wall.', 'Lift the chest until the body is one line from the heels.', 'In line with the legs; no arching past it.'] }); }
  const bs = t => { const r = t * Math.PI / 180; return [-5 * Math.sin(r) + 3 * Math.cos(r), 5 * Math.cos(r) + 3 * Math.sin(r)]; };
  const body = (t) => Object.assign({ pelvis: [0, 92], trunk: t, legs: Object.assign({ f: -45, a: 2, k: 2 }, o.glute ? { toeOut: 30 } : {}), arms: o.bar ? { grip: 40, pole: [-0.6, -1, 0.3] } : cr, look: t < 0 ? 10 : 0 }, o.bar ? { barS: bs(t) } : {}, o.glute && t > 0 ? { curl: 0.3, look: -14 } : {});
  if (o.twist) { const up = tw => Object.assign(body(40), { twist: tw });
    return Object.assign({ zs: 12, keys: [[0, body(-42)], [0.5, up(32)], [1, up(-32)]], equip: 'none', track: 'head', cam: { dx: 16 }, props: rsProp.roman45(0, 92) },
      _mSeq([['Extend and turn', 1.3, 0, 0.5, Object.assign({ obliques: 0.7 }, m), 'Come up turning one shoulder toward the ceiling.'], ['Lower', 2.0, 0.5, 0, m, 'Lower back down, square.'],
        ['Extend and turn', 1.3, 0, 1, Object.assign({ obliques: 0.7 }, m), 'Up again, turning the other way.'], ['Lower', 2.0, 1, 0, m, 'Down with control.']], [0, 2])); }
  return _mSpec({ keys: [[0, body(-42)], [1, body(45)]], equip: o.bar ? 'barbell' : 'none', load: o.bar ? [10] : undefined, track: 'head', cam: { dx: 16 },
    props: rsProp.roman45(0, 92) },
    { start: 'bottom', t: [2.2, 0.4, 1.3, 0.8], m: { erectors: 1, glutes: 0.9, hams: 0.8 }, lab: ['Lower', 'Hang', 'Extend', 'In line'],
      cue: ['Fold at the hips and lower slowly.', 'Pad just below the hip crease so the hips can hinge freely.', 'Squeeze the glutes and raise the trunk until it is in line with the legs.', 'Stop in a straight line: no leaning back past it.'] });
};

RS_MOTIONS['machine-back-ext'] = (eq, o) => {
  const body = (t, f) => ({ pelvis: [0, 56], trunk: t, legs: { to: f || [42, 16, 14], pole: [0.3, 1, 0.2], fdir: 30 }, arms: { f: 30, a: -14, e: 150, local: true } });
  return _mSpec({ keys: [[0, body(62)], [1, o.rock ? body(118, [44, 30, 14]) : body(112)]],   // rock: the seat tips back, so the feet rise with it equip: 'machine', load: 60, track: 'shd',
    props: (J) => rsProp.seat(-14, 18, 50).concat([['cap', [J.shd[0] - 12, J.shd[1] - 8, -14], [J.shd[0] - 12, J.shd[1] - 8, 14], 5.5, 5.5, 'pad'], ['cap', [0, 50, 22], [J.shd[0] - 12, J.shd[1] - 8, 22], 2, 2, 'machine'], (q => ['box', q[0] - 10, q[0] + 10, q[1] - 10, q[1] - 4, -18, 18, 'machine'])(o.rock ? J.legs[0].ankle : [46, 16])]) },
    { start: 'bottom', t: [2.2, 0.3, 1.3, 0.8], m: { erectors: 1, glutes: 0.6, hams: 0.4 }, lab: ['Return', 'Forward', 'Extend', 'Back'],
      cue: ['Come forward slowly, hinging at the hips.', 'Pad across the upper back, feet braced, spine long.', 'Push back into the pad by extending the hips and back together.', 'Finish just past upright; do not crank the lower back.'] });
};

RS_MOTIONS['reverse-hyper'] = (eq, o) => {
  const body = { pelvis: [0, 104], trunk: 2, look: -8, arms: { to: [22, -9, 10], rel: true, pole: [-1, 0.3, 1] } };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: { f: 14, a: 2, k: 6 } })], [1, Object.assign({}, body, { legs: { f: -90, a: 3, k: 3 } })]], equip: 'machine', load: 40, track: 'foot', cam: { k: 0.86, dx: 10 },
    props: [['box', 3, 84, 90, 97, -22, 22, 'pad'], ['cap', [12, 0, 18], [12, 90, 18], 3, 3, 'machine'], ['cap', [12, 0, -18], [12, 90, -18], 3, 3, 'machine'], ['cap', [76, 0, 18], [76, 90, 18], 3, 3, 'machine'], ['cap', [76, 0, -18], [76, 90, -18], 3, 3, 'machine']] },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.8], m: { glutes: 1, hams: 0.8, erectors: 0.8 }, lab: ['Lower', 'Hang', 'Swing up', 'Squeeze'],
      cue: ['Lower with control and let the legs swing just under the table.', 'Hips at the edge of the pad, grip the handles, trunk still.', 'Lift the legs by squeezing the glutes, not by arching the back.', 'Legs level with the trunk. Squeeze and hold a beat.'] });
};

RS_MOTIONS['nordic'] = (eq, o) => {
  const pose = (th) => { const r = th * Math.PI / 180; return { pelvis: [44.1 * Math.sin(r), 6 + 44.1 * Math.cos(r)], trunk: 90 - th, legs: { f: -th, a: 2, k: 90 - th, hint: [-1, 0, 0], fdir: 180 }, arms: { f: 70, a: 8, e: 80, local: true }, look: -10 }; };
  return _mSpec({ keys: [[0, pose(58)], [1, pose(3)]], equip: 'none', track: 'shd', cam: { dx: -30 }, props: rsProp.mat(-60, 110).concat([['cap', [-42, 14, -18], [-42, 14, 18], 4, 4, 'pad'], ['cap', [-42, 0, -20], [-42, 14, -20], 2, 2, 'machine'], ['cap', [-42, 0, 20], [-42, 14, 20], 2, 2, 'machine']]) },
    { t: [4.0, 0.3, 1.5, 0.6], m: { hams: 1, glutes: 0.6, calves: 0.5, erectors: 0.5, abs: 0.4 }, lab: ['Lower', 'Catch', 'Pull back', 'Tall'],
      cue: ['Fall forward as slowly as you can: a straight line from knees to head, hips do not break.', 'Catch yourself on the hands when the hamstrings give out.', 'Push off lightly and pull back up with the hamstrings.', 'Tall kneeling, glutes squeezed.'] });
};

RS_MOTIONS['step-up'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell'], 'none'); const H = o.stairs ? 20 : 40, arms = eq === 'barbell' ? { grip: 40, pole: [-0.6, -1, 0.3] } : { f: 0, a: 9, e: 5 }, bar = eq === 'barbell' ? { barS: [-5, 3] } : {};
  return _mSpec({ keys: [[0, Object.assign({ pelvis: [6, 89], trunk: 76, legs: [{ to: [30, H + RS.ankleY, 10], pole: [1, 0.3, 0.2] }, { to: [-8, RS.ankleY, 10], pole: [1, 0, 0.2] }], arms }, bar)], [1, Object.assign({ pelvis: [28, H + RS_HIP - 0.8], trunk: 88, legs: [{ to: [30, H + RS.ankleY, 10], pole: [1, 0.3, 0.2] }, { to: [22, H + 12, 10], pole: [1, 0, 0.2], fdir: -25 }], arms }, bar)]],
    equip: eq, load: _mLoad(eq, [15, 10], 16), dbAxis: 'x', track: 'hip', cam: { k: 0.8, dx: -14 }, props: o.stairs ? [1, 2, 3, 4].reduce((a, i) => a.concat(rsProp.box(14 + 30 * (i - 1), 200, 20 * i, 40)), []) : rsProp.box(14, 62, H, 26) },   // feat 705 — stairs: a flight of 20 cm steps
    { start: 'bottom', t: [2.2, 0.3, 1.3, 0.5], m: { quads: 1, glutes: 0.9, hams: 0.4, calves: 0.4, abs: 0.3 }, lab: ['Step down', 'Loaded', 'Step up', 'Tall'],
      cue: ['Lower slowly on the same leg; the back foot touches down softly.', 'Whole foot on the box, knee over the mid-foot, lean slightly into it.', 'Stand up through the top leg only: no push off the floor foot.', 'Finish tall with the hip fully straight.'] });
};

RS_MOTIONS['lateral-lunge'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'plate'], 'none'); const legs = { to: [0, RS.ankleY, 42], pole: [1, 0.2, 0.6], toeOut: 28 }, held = eq !== 'none';
  /* feat 703 — jump: skater bounds, landing on one foot side to side, the other leg crossing behind. walk: band walks and
     side steps, a quarter squat stepping out and following in. (The rig mirrors the second leg's z.) */
  /* feat 758 — two: two-foot hops side to side over a mini hurdle ('hurdle') or a kettlebell ('kb'). oneLeg: hopping
     sideways off one leg and landing on it. boxSide: a jump sideways up onto a box, then a step down. ski: downhill on
     skis with poles, carving side to side. glide: skating strides, pushing out to the side, no flight. */
  const lm8 = { glutes: 1, quads: 0.9, adductors: 0.6, calves: 0.7 };
  if (o.jump && o.two) { const P = (pz, y, up) => ({ pelvis: [-4, (up ? 100 : 80) + y], pz, trunk: up ? 80 : 70, legs: [{ to: [0, RS.ankleY + (up ? 22 : 0), pz + 8], pole: [1, 0.2, 0.2] }, { to: [0, RS.ankleY + (up ? 22 : 0), -(pz - 8)], pole: [1, 0.2, 0.2] }], arms: { f: 30, a: 12, e: 50 } });
    const obst = o.two === 'kb' ? [['ball', [0, 10, 0], 10, 'iron'], ['cap', [-5, 21, 0], [5, 21, 0], 1.5, 1.5, 'iron']] : [1, -1].map(sd => ['cap', [sd * 20, 0, 0], [sd * 20, 24, 0], 1.3, 1.3, 'machine']).concat([['cap', [-20, 24, 0], [20, 24, 0], 1.3, 1.3, 'band']]);
    return Object.assign({ zs: 8, keys: [[0, P(26, 0)], [0.25, P(0, 0, 1)], [0.5, P(-26, 0)], [0.75, P(0, 0, 1)], [1, P(26, 0)]], equip: 'none', noPath: true, view0: 'front', cam: { k: 0.82 }, props: obst },
      _mSeq([['Hop', 0.35, 0, 0.5, lm8, 'Both feet together, hop sideways over the ' + (o.two === 'kb' ? 'kettlebell.' : 'hurdle.')], ['Hop back', 0.35, 0.5, 1, lm8, 'Land light and hop straight back over.']], [0, 1])); }
  if (o.jump && o.oneLeg) { const P = (pz, up) => ({ pelvis: [-4, up ? 98 : 84], pz, trunk: 78, legs: [{ to: [0, RS.ankleY + (up ? 14 : 0), pz + 9], pole: [1, 0.2, 0.3] }, { to: [-22, 38 + (up ? 14 : 0), 9 - pz], pole: [1, -0.2, 0.2], fdir: -30 }], arms: { f: 28, a: 16, e: 50 } });
    return Object.assign({ zs: 9, keys: [[0, P(14)], [0.25, P(0, 1)], [0.5, P(-14)], [0.75, P(0, 1)], [1, P(14)]], equip: 'none', noPath: true, view0: 'front', cam: { k: 0.82 } },
      _mSeq([['Hop', 0.45, 0, 0.5, lm8, 'Off one leg, hop sideways.'], ['Stick', 0.6, 0.5, 0.5, Object.assign({}, lm8, { glutes: 0.8 }), 'Land on the same leg and hold still.'], ['Hop back', 0.45, 0.5, 1, lm8, 'And back the other way, sticking it again.']], [0, 2])); }
  if (o.jump && o.boxSide) { const F = (z, y) => ({ to: [0, y, z], pole: [1, 0.2, 0.3] }), K = (pz, py, fy, tr, ar) => ({ pelvis: [-4, py], pz, trunk: tr, legs: [F(pz + 12, fy), F(-(pz - 12), fy)], arms: ar });
    return Object.assign({ zs: 12, keys: [[0, K(0, RS_HIP - 1, RS.ankleY, 88, { f: 10, a: 8, e: 10 })], [0.25, K(4, 68, RS.ankleY, 62, { f: -40, a: 8, e: 14 })], [0.5, K(-26, 128, 40, 84, { f: 150, a: 10, e: 10 })], [0.75, K(-50, 120, 47, 74, { f: 70, a: 8, e: 30 })], [1, K(0, RS_HIP - 1, RS.ankleY, 88, { f: 10, a: 8, e: 10 })]],
      equip: 'none', noPath: true, view0: 'front', cam: { k: 0.74 }, props: [['box', -25, 25, 0, 40, -76, -24, 'wood']] },
      _mSeq([['Load', 0.5, 0, 0.25, lm8, 'Side-on to the box: dip, arms back.'], ['Jump', 0.3, 0.25, 0.5, Object.assign({}, lm8, { calves: 1 }), 'Jump up and sideways.'], ['Land', 0.35, 0.5, 0.75, lm8, 'Land on top of the box on both feet, soft knees.'], ['Step down', 1.2, 0.75, 1, { quads: 0.4 }, 'Step back down and reset.']], [1, 2])); }
  if (o.ski) { const K = pz => ({ pelvis: [-10, 80], pz, trunk: 70, lean: -pz * 0.6, legs: [{ to: [0, RS.ankleY, pz * 0.4 + 12], pole: [1, 0.2, -pz * 0.03] }, { to: [0, RS.ankleY, -(pz * 0.4 - 12)], pole: [1, 0.2, pz * 0.03] }], arms: { f: 40, a: 14, e: 40 }, look: 0 });
    const gear = J => J.legs.map(l => ['cap', [l.ankle[0] - 70, 2, l.ankle[2]], [l.ankle[0] + 90, 2, l.ankle[2]], 2.4, 2.4, 'machine']).concat(J.arms.map(a => ['cap', a.grip, [a.grip[0] + 18, 0, a.grip[2] + (a.grip[2] > 0 ? 8 : -8)], 0.8, 0.8, 'steel']));
    return Object.assign({ zs: 12, keys: [[0, K(10)], [0.5, K(-10)], [1, K(10)]], equip: 'none', noPath: true, view0: 'front', cam: { k: 0.8 }, props: gear },
      _mSeq([['Carve', 1.2, 0, 0.5, { quads: 1, glutes: 0.8, adductors: 0.6, abs: 0.5 }, 'Knees bent, the skis parallel; roll the knees into the turn.'], ['Carve', 1.2, 0.5, 1, { quads: 1, glutes: 0.8, adductors: 0.6, abs: 0.5 }, 'And across into the next turn, the poles planting.']], [0, 1])); }
  if (o.glide) { const st = z => ({ to: [0, RS.ankleY, z], pole: [1, 0.2, 0.3] }), push = z => ({ to: [-24, RS.ankleY + 2, z], pole: [1, 0, 0.3], fdir: -20 });
    const K = [[0, { pelvis: [-10, 78], pz: 16, trunk: 50, legs: [st(26), push(-34)], arms: { f: 20, a: 14, e: 30 } }], [0.5, { pelvis: [-10, 82], pz: 0, trunk: 52, legs: [st(14), st(14)], arms: { f: 30, a: 14, e: 30 } }], [1, { pelvis: [-10, 78], pz: -16, trunk: 50, legs: [push(-34), st(26)], arms: { f: 20, a: 14, e: 30 } }]];
    return Object.assign({ zs: 26, keys: K, equip: 'none', noPath: true, view0: 'front', cam: { k: 0.82 } },
      _mSeq([['Stride', 0.8, 0, 1, Object.assign({}, lm8, { calves: 0.3 }), 'Glide on one leg, low, and push the other out to the side and back.'], ['Stride', 0.8, 1, 0, Object.assign({}, lm8, { calves: 0.3 }), 'Change legs; long, low strides.']], [0, 1])); }
  if (o.jump) { const st = z => ({ to: [0, RS.ankleY, z], pole: [1, 0.2, 0.3] }), tr = z => ({ to: [-36, 22, z], pole: [1, 0, 0.3] }), air = { to: [-6, 30, 12], pole: [1, 0, 0.3] };
    const K = [[0, { pelvis: [-8, 80], pz: 30, trunk: 66, legs: [st(36), tr(-22)], arms: { f: 24, a: 14, e: 30 } }], [0.5, { pelvis: [-4, 104], pz: 0, trunk: 74, legs: [air, air], arms: { f: 24, a: 14, e: 30 } }],
      [1, { pelvis: [-8, 80], pz: -30, trunk: 66, legs: [tr(-22), st(36)], arms: { f: 24, a: 14, e: 30 } }]];
    return Object.assign({ keys: K, equip: 'none', noPath: true, view0: 'front', zs: 36, cam: { k: 0.82 } },
      _mSeq([['Bound', 0.45, 0, 1, { glutes: 1, quads: 0.9, adductors: 0.6, calves: 0.6 }, 'Push off the outside foot and bound sideways.'], ['Bound back', 0.45, 1, 0, { glutes: 1, quads: 0.9, adductors: 0.6, calves: 0.6 }, 'Land soft on the other foot, the free leg sweeping behind, then bound back.']], [0, 1])); }
  /* feat 779 — style: walks that travel (they all stepped out and back in on the spot). 'side': a band round the thighs,
     three side-steps one way and three back, the lead foot out, then the trail foot in. 'monster': wide, small alternating
     steps forward, then back, the band on. 'carioca': sideways, the trailing leg crossing in front, then behind, the hips
     turning with it (yaw) while the shoulders stay square (twist), then back the other way. 'stairs': side-stepping up three
     stairs and back down, step-together. The feet are placed in the world: K turns each target into the body's frame, so
     a planted foot stays planted while the hips turn. */
  if (o.walk && o.style) { const st = o.style, Y = RS.ankleY, R = Math.PI / 180, F = (q, fd) => ({ to: q, pole: [1, 0.2, 0.4], fdir: fd || 0 });
    const K = (px, py, pz, A, B, yaw, more) => { const c = Math.cos((yaw || 0) * R), sn = Math.sin((yaw || 0) * R), body = q => { const dx = q[0] - px, dz = q[2] - pz; return [px + dx * c + dz * sn, q[1], pz - dx * sn + dz * c]; }, a = body(A), b = body(B);
      return Object.assign({ pelvis: [px, py], pz, yaw: yaw || 0, twist: yaw || 0, trunk: 78, look: 0, arms: { f: 30, a: 10, e: 60 }, legs: [F(a, A[1] > Y + 1 && !A[3] ? -12 : 0), F([b[0], b[1], -b[2]], B[1] > Y + 1 && !B[3] ? -12 : 0)] }, more || {}); };
    const band = J => { const X = J.xf || (q => q), at = l => X(_rv.add(l.knee, _rv.mul(_rv.sub(l.hip, l.knee), 0.12))); return [['cap', at(J.legs[0]), at(J.legs[1]), 1.6, 1.6, 'loop']]; };
    const gm = { glutes: 1, quads: 0.5, calves: 0.2 }, keys = [], rows = []; let props = null, view0 = 'front', cam = { k: 0.78 };
    const seg = (lab, sec, m, cue, n) => { const i = keys.length - 1; rows.push([lab, sec, i - n, i, m, cue]); };
    if (st === 'side' || st === 'monster') { let a = st === 'side' ? [0, Y, 14] : [0, Y, 18], b = st === 'side' ? [0, Y, -14] : [0, Y, -18]; const py = 86, push = (A, B) => keys.push(K((A[0] + B[0]) / 2 - 8, py, (A[2] + B[2]) / 2, A, B, 0, { trunk: 76 }));
      push(a, b); const mv = (foot, to, lab, cue) => { const cur = foot === 'a' ? a : b, mid = [(cur[0] + to[0]) / 2, Y + 5, (cur[2] + to[2]) / 2 + (st === 'monster' ? Math.sign(to[2]) * 3 : 0)];
        if (foot === 'a') { push(mid, b); a = to; push(a, b); } else { push(a, mid); b = to; push(a, b); } seg(lab, st === 'side' ? 0.45 : 0.4, gm, cue, 2); };
      if (st === 'side') [1, 1, 1, -1, -1, -1].forEach(d => { const lead = d > 0 ? 'a' : 'b', L = d > 0 ? a : b, T = d > 0 ? b : a;
          mv(lead, [0, Y, L[2] + 24 * d], 'Step out', 'Step sideways with the lead foot, staying low; knees pushed out against the band.'); mv(lead === 'a' ? 'b' : 'a', [0, Y, T[2] + 24 * d], 'Follow', 'Bring the trailing foot in, keeping tension: the feet never meet.'); });
      else [['a', 20], ['b', 40], ['a', 60], ['b', 60], ['a', 40], ['b', 20], ['a', 0], ['b', 0]].forEach(([f, x], i) => mv(f, [x, Y, f === 'a' ? 18 : -18], i < 4 ? 'Step forward' : 'Step back', i < 4 ? 'A small step forward and out, the feet staying wide.' : 'Walk it back the same way, small and wide.'));
      props = band; if (st === 'monster') { view0 = 'three'; cam = { k: 0.74, dx: -20 }; } else cam = { k: 0.74, fx: 36 }; }   /* fx: the front view's sideways shift (screen px), to centre the travel */
    else if (st === 'carioca') { const A = (x, z, up) => [x, Y + (up ? 7 : 0), z], P = (pz, yaw, a, b) => keys.push(K((a[0] + b[0]) / 2 - 4, 90, pz, a, b, yaw, { trunk: 84, arms: { f: 20, a: 42, e: 20 } }));
      const S = [[0, 0, A(0, 14), A(0, -14)], [6, 0, A(0, 26, 1), A(0, -14)], [12, 0, A(0, 38), A(0, -14)], [28, 15, A(0, 38), A(8, 12, 1)], [44, 25, A(0, 38), A(12, 50)], [53, 12, A(0, 56, 1), A(12, 50)], [62, 0, A(0, 74), A(12, 50)],
        [71, -12, A(0, 74), A(-8, 68, 1)], [80, -25, A(0, 74), A(-12, 86)], [89, -12, A(0, 92, 1), A(-12, 86)], [98, 0, A(0, 110), A(-12, 86)],
        [92, 0, A(0, 110), A(-4, 74, 1)], [86, 0, A(0, 110), A(0, 62)], [74, -15, A(8, 86, 1), A(0, 62)], [56, -25, A(12, 50), A(0, 62)], [47, -12, A(12, 50), A(0, 44, 1)], [38, 0, A(12, 50), A(0, 26)],
        [29, 12, A(-8, 32, 1), A(0, 26)], [20, 25, A(-12, 14), A(0, 26)], [11, 12, A(-12, 14), A(0, 8, 1)], [2, 0, A(-12, 14), A(0, -10)], [1, 0, A(-6, 14, 1), A(0, -12)], [0, 0, A(0, 14), A(0, -14)]];
      S.forEach(q => P(q[0], q[1], q[2], q[3]));
      const cm = { glutes: 0.8, adductors: 0.7, abs: 0.5, calves: 0.6, quads: 0.5 }, C = ['Step the lead foot out sideways.', 'The trailing leg crosses in front, the hips turning with it; the shoulders stay square.', 'Step out again, uncrossing.', 'Now the trailing leg crosses behind, the hips turning the other way.', 'Step out and keep the rhythm.'];
      [0, 1].forEach(h => ['Step out', 'Cross in front', 'Step out', 'Cross behind', 'Step out'].forEach((l, i) => rows.push([l, 0.24, h * 10 + i * 2, h * 10 + i * 2 + 2, cm, h && !i ? 'Back the other way: the other foot leads.' : C[i]])));
      rows.push(['Square up', 0.3, 20, 22, cm, 'Square the feet and go again.']); cam = { k: 0.74, fx: 55 }; }
    else { const H = 17, D = 34, onS = (k, z) => [0, H * k + Y, z], push = (a, b) => keys.push(K(-6, Math.min(a[1], b[1]) - Y + 86 + Math.abs(a[1] - b[1]) * 0.35, (a[2] + b[2]) / 2, a, b, 0, { trunk: 84, arms: { f: 20, a: 30, e: 20 } }));
      let a = onS(0, 10), b = onS(0, -10); push(a, b);
      const mv = (foot, to, lab, cue) => { const cur = foot === 'a' ? a : b, up = to[1] > cur[1], lo = Math.round((Math.min(cur[1], to[1]) - Y) / H), mid = [0, H * (lo + 1) + Y + (up ? 8 : 6), D * lo + (up ? 13 : 21)];   /* lifted clear at the edge of the higher stair */ if (foot === 'a') { push(mid, b); a = to; push(a, b); } else { push(a, mid); b = to; push(a, b); } rows.push([lab, 0.4, keys.length - 3, keys.length - 1, { glutes: 0.8, quads: 0.9, calves: 0.4 }, cue]); };
      [1, 2, 3].forEach(k => { mv('a', onS(k, D * k + 10), 'Step up', 'Side-on to the stairs: the lead foot steps up onto the next stair.'); mv('b', onS(k, D * k - 10), 'Follow', 'The other foot comes up beside it.'); });
      [2, 1, 0].forEach(k => { mv('b', onS(k, D * k - 10), 'Step down', 'Back down sideways, the lower foot leading.'); mv('a', onS(k, D * k + 10), 'Follow', 'The other foot follows down.'); });
      props = [1, 2, 3].map(k => ['box', -30, 30, 0, H * k, D * k - D / 2, D * k + D / 2, 'wood']); cam = { k: 0.7, fx: 47 }; }
    const n = keys.length - 1;
    return Object.assign({ zs: 14, keys: keys.map((q, i) => [i / n, q]), equip: 'none', noPath: true, view0, cam, props }, _mSeq(rows.map(r => [r[0], r[1], r[2] / n, r[3] / n, r[4], r[5]]), [0, 1])); }
  if (o.walk) { const f = z => ({ to: [0, RS.ankleY, z], pole: [1, 0.2, 0.4] }), b = { pelvis: [-8, 88], trunk: 74, arms: { f: 30, a: 10, e: 60 } };
    return _mSpec({ keys: [[0, Object.assign({ pz: 0 }, b, { legs: [f(14), f(14)] })], [1, Object.assign({ pz: 12 }, b, { legs: [f(38), f(14)] })]], equip: 'none', noPath: true, view0: 'front', zs: 30 },
      { start: 'bottom', t: [0.6, 0.1, 0.6, 0.1], m: { glutes: 1, quads: 0.5 }, lab: ['Follow', 'Narrow', 'Step out', 'Wide'],
        cue: ['Bring the trailing foot in, keeping tension; the feet never touch.', 'Quarter squat, feet hip-width, knees pressing out.', 'Step sideways with the lead foot, staying low.', 'Hips level; no rocking side to side.'] }); }
  return _mSpec({ keys: [[0, { pelvis: [-15, 46], pz: 30, trunk: 62, legs, arms: held ? { to: [16, -14, -13], rel: true, pole: [0, -1, 0.8] } : { f: 80, a: 6, e: 14 } }], [1, { pelvis: [-2, 84], pz: 0, trunk: 86, legs, arms: held ? { to: [15, -13, -13], rel: true, pole: [0, -1, 0.8] } : { f: 30, a: 8, e: 14 } }]],
    equip: eq === 'plate' ? 'plate' : eq, load: held ? 14 : 0, kbOne: true, oneDb: true, dbAxis: 'y', plateR: 14, zs: 42, track: 'hip', view0: 'front' },
    { t: [2.0, 0.4, 1.4, 0.5], m: { quads: 1, glutes: 0.9, adductors: 0.9, hams: 0.4 }, lab: ['Sink', 'Bottom', 'Push back', 'Stand'],
      cue: ['Sit back and down over one leg; the other leg stays long with its foot flat or toes up.', 'Heel down on the bent side, chest up, knee tracking over the toes.', 'Push the floor away with the bent leg to come back to the middle.', 'Stand tall between the feet before the next rep.'] });
};

RS_MOTIONS['leg-swing'] = (eq, o) => {
  const body = { pelvis: [-1, RS_HIP - 0.4], trunk: 84, arms: { to: [34, -30, 4], rel: true, pole: [0, -1, 0.5] } }, st = { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.3] };
  /* feat 683 — THE OTHER LEG SWINGS. Only the hamstring curl used to be drawn; a kickback, a hip flexion, a pendulum
     swing, a side raise, an adduction across the body and a terminal knee extension each move the leg their own way.
     A cable comes from a low pulley on the side the leg pulls away from. */
  const mode = o.tke ? 'tke' : o.add ? 'add' : o.side ? 'side' : o.back ? 'back' : o.fwd ? 'fwd' : o.swing ? 'swing' : null;
  if (mode) {
    const cable = eq === 'cable' || eq === 'machine', L = (f, a, k) => [{ f, a: a == null ? 3 : a, k: k == null ? 6 : k }, st];
    const P = { back: [L(4), L(-38), [40, 10, 10], { glutes: 1, hams: 0.5 }, ['Return', 'Start', 'Kick back', 'Squeeze'], 'Drive the heel back and up with the glute; the low back does not arch.'],
      fwd: [L(-6), L(70), [-40, 10, 10], { quads: 0.8, abs: 0.4 }, ['Lower', 'Start', 'Raise', 'Top'], 'Lift the straight leg forward to hip height; stand tall.'],
      swing: [L(-30), L(64), null, { glutes: 0.6, hams: 0.6 }, ['Back', 'Back', 'Forward', 'Forward'], 'Let the leg swing freely forward and back, a little higher each time; the trunk stays still.'],
      side: [L(2, 3), L(2, 40), [4, 10, -70], { glutes: 1, adductors: 0.2 }, ['Lower', 'Start', 'Out', 'Top'], 'Lift the leg out to the side, toes forward; the trunk stays upright.'],
      add: [L(2, 30), L(4, -14), [4, 10, 80], { adductors: 1 }, ['Out', 'Start', 'Across', 'Squeeze'], 'Sweep the leg in and across in front of the standing leg.'],
      tke: [[{ to: [8, RS.ankleY, 10], pole: [1, 0.1, 0.3] }, st], [{ to: [8, RS.ankleY, 10], pole: [1, 0.1, 0.3] }, st], null, { quads: 1 }, ['Bend', 'Soft knee', 'Lock out', 'Squeeze'], 'Straighten the knee hard against the band, squeezing the quad.'] }[mode];
    const lift = mode === 'tke' ? { pelvis: [-3, RS_HIP - 7] } : {};
    const props = J => { const out = mode === 'tke' ? [['cap', J.legs[0].knee, [70, J.legs[0].knee[1], J.legs[0].knee[2]], 1.2, 1.2, 'band'], ...rsProp.tower(72, 70, J.legs[0].knee[2])]
        : [['cap', [34, 0, 30], [34, 112, 30], 3, 3, 'machine'], ['cap', [34, 110, -30], [34, 110, 30], 2.2, 2.2, 'steel'], ['cap', [34, 0, -30], [34, 112, -30], 3, 3, 'machine']];
      if (cable && P[2]) out.push(['cap', J.legs[0].ankle, P[2], 0.5, 0.5, 'cable', 0.3], ['ball', P[2], 2.6, 'steel'], ['cap', [J.legs[0].ankle[0] - 3, J.legs[0].ankle[1] + 3, J.legs[0].ankle[2]], [J.legs[0].ankle[0] + 3, J.legs[0].ankle[1] + 3, J.legs[0].ankle[2]], 2.4, 2.4, 'pad']);
      return out; };
    return _mSpec({ keys: [[0, Object.assign({}, body, lift, { legs: P[0] })], [1, Object.assign({}, body, { legs: P[1] })]], equip: 'none', track: 'foot', props, noPath: mode === 'tke' },
      { start: 'bottom', t: mode === 'swing' ? [0.9, 0.05, 0.9, 0.05] : [1.8, 0.2, 1.1, 0.6], m: P[3], lab: P[4], cue: ['Return slowly, under control.', 'Stand tall on the other leg, a hand on the support, hips square.', P[5], 'Pause at the end of the range, then return.'] });
  }
  const frame = [['cap', [34, 0, 30], [34, 112, 30], 3, 3, 'machine'], ['cap', [34, 110, -30], [34, 110, 30], 2.2, 2.2, 'steel'], ['cap', [34, 0, -30], [34, 112, -30], 3, 3, 'machine']];
  const curlP = J => { const a = J.legs[0].ankle, d = _rv.norm(_rv.sub(a, J.legs[0].knee)), n = [d[1], -d[0], 0], c = _rv.add(a, _rv.mul(n, 6));   // feat 709 — curl: the pad or strap at the back of the ankle
    return frame.concat(eq === 'cable' ? [['cap', a, [40, 10, a[2]], 0.5, 0.5, 'cable', 0.3], ['ball', [40, 10, a[2]], 2.6, 'steel']] : [['cap', _rv.add(c, [0, 0, -7]), _rv.add(c, [0, 0, 7]), 3.2, 3.2, 'pad']]); };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: [{ f: 2, a: 3, k: 6, hint: [-1, 0, 0] }, st] })], [1, Object.assign({}, body, { legs: [{ f: 2, a: 3, k: 108, hint: [-1, 0, 0] }, st] })]], equip: eq === 'band' || eq === 'cable' ? 'none' : 'machine', load: 20, track: 'foot',
    props: o.curl ? curlP : frame },
    { start: 'bottom', t: [2.0, 0.2, 1.1, 0.7], m: { hams: 1, calves: 0.4, glutes: 0.3 }, lab: ['Lower', 'Start', 'Curl', 'Squeeze'],
      cue: ['Lower the foot slowly until the leg is straight.', 'Stand tall on the other leg, hands on the support, hips square.', 'Curl the heel to the glute; the thigh stays vertical.', 'Squeeze the hamstring at the top.'] });
};

RS_MOTIONS['machine-abduction'] = (eq, o) => {
  const body = { pelvis: [0, 58], trunk: 100, arms: { to: [6, -48, 6], rel: true, pole: [-1, 0, 0.6] } }, leg = (a) => ({ f: 86, a, k: 88, hint: [0, -1, 0] });
  const ad = o.dir < 0, side = ad ? -1 : 1;   // feat 702 — adduction (dir -1): the pads inside the knees, starting wide and squeezing in
  if (ad) return _mSpec({ keys: [[0, Object.assign({}, body, { legs: leg(38) })], [1, Object.assign({}, body, { legs: leg(4) })]], equip: 'machine', load: 50, noPath: true, view0: 'front',
    props: (J) => rsProp.seat(-16, 22, 52, { h: 62, lean: 10 }).concat(J.legs.map((l, i) => ['cap', [l.knee[0] - 4, l.knee[1] - 8, l.knee[2] - (i ? -8 : 8)], [l.knee[0] - 4, l.knee[1] + 10, l.knee[2] - (i ? -8 : 8)], 3.6, 3.6, 'pad', 0.4])) },
    { start: 'bottom', t: [2.2, 0.2, 1.2, 0.8], m: { adductors: 1 }, lab: ['Open', 'Wide', 'Squeeze', 'Hold'],
      cue: ['Let the knees open slowly against the weight.', 'Sit tall, pads on the inside of the knees, legs wide.', 'Squeeze the knees together with the inner thighs.', 'Hold together for a beat.'] });
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: leg(4) })], [1, Object.assign({}, body, { legs: leg(38) })]], equip: 'machine', load: 50, noPath: true, view0: 'front',
    props: (J) => rsProp.seat(-16, 22, 52, { h: 62, lean: 10 }).concat(J.legs.map((l, i) => ['cap', [l.knee[0] - 4, l.knee[1] - 8, l.knee[2] + side * (i ? -8 : 8)], [l.knee[0] - 4, l.knee[1] + 10, l.knee[2] + side * (i ? -8 : 8)], 3.6, 3.6, 'pad', 0.4])) },
    { start: 'bottom', t: [2.2, 0.2, 1.2, 0.8], m: { glutes: 1 }, lab: ['Return', 'Start', 'Push out', 'Hold'],
      cue: ['Bring the knees back together slowly.', 'Sit tall, back on the pad, pads on the outside of the knees.', 'Push the knees apart with the sides of the hips.', 'Hold wide for a beat; do not lean back to cheat.'] });
};

RS_MOTIONS['machine-kickback'] = (eq, o) => {
  const body = { pelvis: [-10, 92], trunk: 56, look: 16, arms: { to: [34, -30, 2], rel: true, pole: [0, -1, 0.6] } }, st = { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.3] };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: [{ f: 30, a: 2, k: 70, hint: [-1, 0, 0] }, st] })], [1, Object.assign({}, body, { legs: [{ f: -38, a: 2, k: 12, hint: [-1, 0, 0] }, st] })]], equip: 'machine', load: 35, track: 'foot',
    props: (J) => [['cap', [44, 0, 0], [44, 124, 0], 4, 4, 'machine'], ['cap', [44, 108, -24], [44, 108, 24], 2.2, 2.2, 'steel'], ['cap', [20, 104, -12], [20, 104, 12], 6, 6, 'pad'], ['cap', [44, 100, 0], [22, 104, 0], 2.5, 2.5, 'machine'], ['box', J.legs[0].ankle[0] - 6, J.legs[0].ankle[0] + 16, J.legs[0].ankle[1] - 12, J.legs[0].ankle[1] - 9, 2, 20, 'machine']] },
    { start: 'bottom', t: [2.0, 0.2, 1.1, 0.7], m: { glutes: 1, hams: 0.6 }, lab: ['Return', 'Tucked', 'Kick back', 'Squeeze'],
      cue: ['Bring the knee back under the hip slowly.', 'Chest on the pad, hips square, a soft bend in the standing knee.', 'Drive the heel back and up by squeezing the glute.', 'Stop when the hip is straight: the lower back does not arch.'] });
};

RS_MOTIONS['quadruped'] = (eq, o) => {
  const body = { pelvis: [0, 50], trunk: 12, look: -6, arms: { to: [50.7, 3, 19], pole: [-1, 0.2, 0.4] } }, down = { f: 0, a: 2, k: 90, hint: [-1, 0, 0], fdir: 180 };
  /* feat 700 — EVERY ALL-FOURS DRILL ITS OWN WAY (the options were declared but the 3D figure ignored them):
     dog (bird dog: the opposite arm and leg reach long), child (hips back to the heels, arms long), rot (thread the
     needle: one arm sweeps under and the chest turns), crawl (bear crawl: knees hovering, opposite hand and foot step),
     hold (a still table), and with no option the cat-cow (the spine rounding and arching). kick: the donkey kick. */
  const sup = { to: [50.7, 3, 19], pole: [-1, 0.2, 0.4] }, Q = (b, legs, arms) => Object.assign({}, body, b || {}, { legs, arms: arms || body.arms }), T = (lab, cue, m, t) => ({ start: 'bottom', t: t || [1.8, 0.4, 1.6, 1.2], m, lab, cue });
  if (o.dog) return _mSpec({ keys: [[0, Q(null, [{ f: 4, a: 2, k: 90, hint: [-1, 0.2, 0] }, down], [sup, sup])], [1, Q({ look: -2 }, [{ f: -88, a: 2, k: 4 }, down], [sup, { to: [116, 64, 17], pole: [0, -1, 0.3] }])]], equip: 'none', track: 'foot', cam: { dx: -20 }, props: rsProp.mat(-90, 140) },
    T(['Return', 'All fours', 'Reach', 'Hold'], ['Bring the hand and knee back under you without touching down.', 'Hands under shoulders, knees under hips, back flat.', 'Reach one arm forward and the opposite leg back, long and level.', 'Hold: hips square, no arch in the low back.'], { glutes: 0.8, erectors: 0.7, abs: 0.6, delts: 0.4 }));
  if (o.child) { const kn = { to: [-44, RS.ankleY, 11], pole: [1, 0, 0], fdir: 180 }; return _mSpec({ keys: [[0, Q(null, [kn, kn], [sup, sup])], [1, Q({ pelvis: [-30, 28], trunk: -16, look: -10 }, [{ to: [-34, RS.ankleY, 9], pole: [1, 0, 0], fdir: 180 }, { to: [-34, RS.ankleY, 9], pole: [1, 0, 0], fdir: 180 }], [{ to: [84, 3, 20], pole: [0, 1, 0.3] }, { to: [84, 3, 20], pole: [0, 1, 0.3] }])]], equip: 'none', track: 'hip', cam: { dx: -10 }, props: rsProp.mat(-90, 140) },
    T(['Rise', 'All fours', 'Sit back', 'Rest'], ['Come forward onto the hands again.', 'On hands and knees, knees a little wide.', 'Sit the hips back toward the heels, arms long on the floor.', 'Rest the forehead down and breathe into the back.'], { erectors: 0.3, lats: 0.4 }, [2.4, 1.0, 2.4, 4.0])); }
  if (o.rot) return _mSpec({ keys: [[0, Q({ twist: -20 }, [down, down], [{ to: [48, 70, 46], pole: [-1, 0, 0.3] }, sup])], [1, Q({ twist: 34 }, [down, down], [{ to: [52, 8, -24], pole: [-1, 0, 0.3] }, sup])]], equip: 'none', noPath: true, cam: { dx: -20 }, props: rsProp.mat(-90, 140) },
    T(['Open', 'Arm up', 'Thread', 'Under'], ['Sweep the arm up toward the ceiling, the chest turning open.', 'On all fours, one hand behind the head or reaching up.', 'Thread the arm under the body toward the other side.', 'Let the shoulder and side of the head come down; breathe.'], { obliques: 0.5, traps: 0.4 }, [2.0, 0.6, 2.0, 1.0]));
  if (o.crawl) { const kf = (x, up) => ({ to: [x, RS.ankleY + (up || 0), 11], pole: [1, 0.3, 0.2] }), hd = (x, up) => ({ to: [x, 3 + (up || 0), 19], pole: [-1, 0.2, 0.4] }), b = { pelvis: [0, 59], trunk: 4 };
    return _mSpec({ keys: [[0, Q(b, [kf(-44), kf(-56, 6)], [hd(54, 6), hd(44)])], [1, Q(Object.assign({}, b, { pelvis: [10, 59] }), [kf(-46, 6), kf(-44)], [hd(56), hd(64, 6)])]], equip: 'none', track: 'hip', cam: { dx: -20 }, props: rsProp.mat(-90, 160) },
      T(['Step', 'Hover', 'Step', 'Hover'], ['Step the other hand and opposite foot forward together.', 'Hands and feet down, knees hovering an inch off the floor.', 'Move one hand and the opposite foot a short step forward.', 'Back flat, hips low, knees never touch.'], { quads: 0.6, delts: 0.6, abs: 0.6, triceps: 0.3 }, [0.6, 0.15, 0.6, 0.15])); }
  if (!o.kick && !o.hydrant) {   // cat-cow (and a still table when held)
    const hold = o.tempo === 'hold' || o.hold;
    return _mSpec({ keys: [[0, Q({ curl: hold ? 0 : 0.5, look: hold ? -6 : -30 }, [down, down], [sup, sup])], [1, Q({ curl: hold ? 0.02 : -0.35, look: hold ? -6 : 24 }, [down, down], [sup, sup])]], equip: 'none', noPath: true, cam: { dx: -20 }, props: rsProp.mat(-90, 140) },
      hold ? T(['Release', 'Set', 'Brace', 'Hold'], ['Relax.', 'Hands under shoulders, knees under hips.', 'Brace the trunk: back flat as a table.', 'Hold still and breathe.'], { abs: 0.6, glutes: 0.3 }, [1, 0.5, 1, 10])
        : T(['Arch', 'Cow', 'Round', 'Cat'], ['Drop the belly and lift the chest and tailbone.', 'Long arched spine, eyes forward.', 'Round the back up toward the ceiling, chin to chest.', 'Push the floor away; move one segment at a time.'], { erectors: 0.4, abs: 0.4 }, [2.0, 0.6, 2.0, 0.6]));
  }
  const hyd = !!o.hydrant;   // feat 693 — the fire hydrant: the bent knee lifts out to the side, not back
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: [{ f: 4, a: 2, k: 90, hint: [-1, 0.2, 0] }, down] })], [1, Object.assign({}, body, { legs: [hyd ? { f: 4, a: 62, k: 90, hint: [-1, 0.2, 0] } : { f: -78, a: 2, k: 90, hint: [0, 1, 0] }, down] })]], equip: 'none', track: 'foot', cam: { dx: -20 }, props: rsProp.mat(-70, 90) },
    { start: 'bottom', t: [1.8, 0.2, 1.1, 0.8], m: { glutes: 1, hams: hyd ? 0.2 : 0.5, abs: 0.5, erectors: 0.3, delts: 0.3 }, lab: ['Lower', 'All fours', hyd ? 'Lift out' : 'Kick', 'Squeeze'],
      cue: ['Lower the knee back under the hip without touching down.', 'Hands under shoulders, knees under hips, back flat like a table.', hyd ? 'Lift the bent knee out to the side, as high as the hip allows.' : 'Press the sole of the foot to the ceiling with the knee bent.', 'Squeeze the glute; hips stay square and the back does not sag.'] });
};

RS_MOTIONS['balance'] = (eq, o) => {
  const st = { to: [0, RS.ankleY, 9], pole: [1, 0.1, 0.3] }, ss = { to: [40, RS.ankleY, 12], pole: [0.3, 1, 0.2] };   
  if (o.w3) return _mSpec({ keys: [[0, { pelvis: [-1, RS_HIP - 0.6], trunk: 88, legs: [{ to: [4, RS.ankleY + 4, 9], pole: [0, -1, 0.1] }, st], arms: { to: [4, 92, 22], pole: [0, -1, 0.3] } }], [1, { pelvis: [-4, RS_HIP - 3], trunk: 4, look: -4, legs: [{ to: [-88, RS_HIP - 1, 9], pole: [0, -1, 0.1] }, st], arms: { to: [112, RS_HIP - 2, 18], pole: [0, -1, 0.3] } }]], equip: 'none', noPath: true, cam: { k: 0.8 } },   // feat 702 — warrior III: trunk and back leg level, one line
    { start: 'bottom', t: [1.8, 0.5, 1.8, 6.0], m: { glutes: 0.9, hams: 0.8, erectors: 0.6, abs: 0.5 }, lab: ['Rise', 'Stand', 'Tip', 'Balance'],
      cue: ['Come back up to standing, the leg lowering with the trunk.', 'Stand on one leg, the knee soft.', 'Tip forward from the hip while the free leg lifts behind, one straight line.', 'Hold level: arms long, hips square to the floor.'] });
  return _mSpec({ keys: o.seat ? [[0, { pelvis: [0, 56], trunk: 90, legs: [ss, ss], arms: { f: 4, a: 14, e: 8 } }], [1, { pelvis: [0, 56], trunk: 91, legs: [{ to: [50, 34, 12], pole: [0.3, 1, 0.2], fdir: -20 }, ss], arms: { f: 6, a: 58, e: 10 } }]]   // feat 626 — sat down (on a ball): one foot leaves the floor
    : [[0, { pelvis: [-1, RS_HIP - 0.6], trunk: 88, legs: [{ f: 4, a: 3, k: 8 }, st], arms: { f: 4, a: 14, e: 8 } }], [1, { pelvis: [-1, RS_HIP - 0.4], trunk: 89, legs: [{ f: o.rooster ? 100 : 84, a: 3, k: 92 }, st], arms: o.rooster ? [{ f: 120, a: 6, e: 96 }, { f: 4, a: 12, e: 10 }] : { f: 6, a: 62, e: 10 } }]], equip: 'none', noPath: true, seated: !!o.seat, rise: o.bosu ? 22 : 0,   // feat 707 — bosu: standing on a pod (BOSU, board) 22 cm up; — rooster: the knee high, the same-side hand up over it, the other pressing down
    props: o.bosu ? [['box', -26, 26, 0, 22, -26, 26, 'pad'], ['disc', [0, 22, 0], 22, 'y', 'mat', 1]] : o.seat && !o.ball ? rsProp.seat(-14, 18, 50) : null },
    { start: 'bottom', t: [1.5, 0.5, 1.5, 6.0], m: { glutes: 0.7, calves: 0.7, abs: 0.6, quads: 0.5, shins: 0.6 }, lab: ['Lower', 'Two feet', 'Lift', 'Balance'],
      cue: ['Set the foot down softly.', 'Weight on one foot: big toe, little toe and heel all pressing down.', 'Lift the other knee to hip height without leaning.', 'Hold. Hips level, eyes on one point, standing knee soft.'] });
};

RS_MOTIONS['lunge-stretch'] = (eq, o) => {
  if (o.split) { const fr = y => ({ to: [y > 30 ? 64 : 84, RS.ankleY, 12], pole: [0, 1, 0.2], fdir: 70 }), bk = y => ({ to: [y > 30 ? -66 : -84, RS.ankleY, 10], pole: [0, -1, 0.2], fdir: -170 }), h = { to: [24, 26, 28], pole: [0, -1, 0.5] };   // feat 735 — the hands on blocks (they hovered above the floor); feat 715 — the front splits: one leg straight ahead, the other straight back, sliding down
    const k = y => ({ pelvis: [0, y], trunk: y > 30 ? 72 : 86, look: 0, legs: [fr(y), bk(y)], arms: h });
    return _mSpec({ keys: [[0, k(36)], [1, k(13)]], equip: 'none', noPath: true, cam: { k: 0.8 }, props: rsProp.mat(-100, 100).concat([1, -1].map(sd => ['box', 16, 31, 0, 23, sd > 0 ? 23 : -33, sd > 0 ? 33 : -23, 'pad'])) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 30], m: { hams: 0.9, hipFlexors: 0.9, quads: 0.4, glutes: 0.4 }, lab: ['Rise', 'Half split', 'Slide', 'Hold'],
        cue: ['Take weight into the hands and come up a little.', 'Front leg straight ahead, back knee down, hands either side.', 'Slide the front heel forward and the back knee back, hips square.', 'Hold where it is strong but not sharp; breathe.'] }); }
  if (o.couch) { const legs = [{ to: [38, RS.ankleY, 12], pole: [1, 0.4, 0.2] }, { to: [-42, 46, 10], pole: [0.3, -1, 0], fdir: 90 }], hands = { to: [30, 52, 18], pole: [0, -1, 0.4] };   // feat 704 — the couch stretch: back knee down at the wall, the shin up it, trunk upright
    return _mSpec({ keys: [[0, { pelvis: [-4, 44], trunk: 64, look: -6, legs, arms: hands }], [1, { pelvis: [-10, 50], trunk: 92, look: 0, legs, arms: hands }]], equip: 'none', noPath: true, cam: { k: 0.86 },
      props: rsProp.mat(-60, 70).concat([['box', -62, -50, 0, 70, -30, 30, 'pad']]) },
      { start: 'bottom', t: [2.0, 1.0, 2.0, 30], m: { quads: 0.6, hipFlexors: 0.9, glutes: 0.4 }, lab: ['Ease', 'Set', 'Rise', 'Hold'],
        cue: ['Ease forward a little if it is too strong.', 'Back knee at the wall or couch, that shin up it; front foot flat.', 'Squeeze the back glute and lift the chest upright.', 'Hold and breathe; ribs down, no arching.'] }); }
  /* feat 763 — kneel: the kneeling quad stretch. The back knee down, that foot held in the same-side hand and pulled toward
     the glute (the shin turning up about the knee on the floor); the front hand on the front knee. */
  if (o.kneel) { const foot = a => [-28.6 + 44.3 * Math.cos(a * Math.PI / 180), 7 + 44.3 * Math.sin(a * Math.PI / 180), 9];
    const q = a => { const f = foot(a); return { pelvis: [-8, 46], trunk: 90, look: 0, legs: [{ to: [38, RS.ankleY, 12], pole: [1, 0.4, 0.2] }, { to: f, pole: [0, -1, 0], fdir: 160 }], arms: [{ to: [38, 57, 16], pole: [0, -1, 0.4] }, { to: [f[0] - 3, f[1] + 7, 12], pole: [-0.2, -0.3, 1] }] }; };
    return _mSpec({ keys: [[0, q(118)], [1, q(98)]], equip: 'none', noPath: true, cam: { k: 0.86 }, props: rsProp.mat(-80, 70) },
      { start: 'bottom', t: [2.0, 1.0, 2.0, 20], m: { quads: 0.9, hipFlexors: 0.7, glutes: 0.4 }, lab: ['Ease', 'Hold the foot', 'Pull', 'Hold'],
        cue: ['Let the foot ease away a little.', 'Back knee down on a pad, that foot held in the same-side hand, front foot flat.', 'Pull the heel toward the glute and squeeze that glute; hips forward, chest tall.', 'Hold and breathe; the stretch runs down the front of the thigh.'] }); }
  if (!o.twist) { const legs = [{ to: [38, RS.ankleY, 12], pole: [1, 0.4, 0.2] }, { to: [-66, 19, 10], pole: [0.3, -1, 0], fdir: -76 }], hands = { to: [36, 60, 16], pole: [0, -1, 0.4] };   /* feat 763 — the back foot further back, its ankle up where the rigid foot's toes just meet the floor (as in the plank), and the hips higher: the knee sat 2 to 8 cm into the floor and the foot pointed through it */   // feat 712 — the low lunge hip-flexor stretch: back knee and shin down, hands on the front knee, the hips sinking forward
    const bandP = J => { const l = J.legs[1], a = l.hip.map((v, i) => v + (l.knee[i] - v) * 0.14); return [['cap', a, [112, 15, a[2]], 1.3, 1.3, 'loop'], ['cap', [115, 0, a[2]], [115, 46, a[2]], 2.4, 2.4, 'machine']]; };   /* feat 763 — band: a band high round the back thigh to a post ahead, pulling the hip forward */
    return _mSpec({ keys: [[0, { pelvis: [-12, 50], trunk: 86, look: 0, legs, arms: hands }], [1, { pelvis: [-2, 46], trunk: 92, look: 0, legs, arms: hands }]], equip: 'none', noPath: true, cam: { k: 0.86 }, props: o.band ? (J => rsProp.mat(-80, 70).concat(bandP(J))) : rsProp.mat(-80, 70) },
      { start: 'bottom', t: [2.0, 1.0, 2.0, 20], m: { hipFlexors: 0.9, quads: 0.5, glutes: 0.4 }, lab: ['Ease', 'Set', 'Sink', 'Hold'],
        cue: ['Ease the hips back a little.', 'Back knee down on a pad, front foot flat ahead of the knee.', 'Squeeze the back glute and let the hips sink forward.', 'Hold tall; feel the front of the back hip open.'] }); }
  const legs = [{ to: [40, RS.ankleY, 10], pole: [1, 0.4, 0.2] }, { to: [-84, 12, 10], pole: [0.4, -1, 0.1], fdir: -62 }];   // feat 677 — the back leg long, the knee just off the floor
  return _mSpec({ keys: [[0, { pelvis: [0, 33], trunk: 44, legs, arms: [{ to: [46, 3, 26], pole: [-0.5, 0.4, 1] }, { to: [46, 3, 26], pole: [-0.5, 0.4, 1] }], look: 0, twist: 0 }], [1, { pelvis: [0, 24], trunk: 46, legs, arms: [{ to: [36, 120, 30], pole: [-0.5, 0.4, 1] }, { to: [42, 3, 26], pole: [-0.5, 0.4, 1] }], look: -20, twist: 40 }]], equip: 'none', noPath: true, cam: { dx: 6 } },
    { start: 'bottom', t: [2.0, 1.0, 2.0, 2.0], m: { glutes: 0.5, adductors: 0.6, obliques: 0.6, quads: 0.5, hams: 0.4 }, lab: ['Return', 'Lunge', 'Open', 'Reach'],
      cue: ['Bring the hand back down beside the front foot.', 'Long lunge, both hands inside the front foot, back knee off the floor.', 'Rotate the chest toward the front knee and sweep that arm up.', 'Reach for the ceiling and follow the hand with the eyes. Breathe out.'] });
};

RS_MOTIONS['mobilize'] = (eq, o) => {
  /* feat 763 — MOBILITY DRILLS, EACH ITS OWN SHAPE (two dozen of them played the low-lunge stretch). kind:
     boxpigeon: the pigeon's front shin across a box at hip height, standing on the other leg, hinging over it.
     chair4: sat on a chair, an ankle on the other knee, hinging forward with a long back.
     kneepull: on the back, one knee hugged in both hands and pulled toward the opposite shoulder, the shin across.
     hipdist: on the back, a band from the ankle to a post past the feet pulling the leg long; the leg rolls in and out.
     quadir: on all fours, one foot swung out so that hip turns in, the hips rocking back (band: a band round that thigh
       to a post at the side).
     kneedrop: on the back, the feet wide, both knees falling in.  proneir: face down, the knees bent, the feet falling out.
     split: a standing split stance, the back leg long on the ball of the foot, the hips driving forward.
     ballerina: standing, the back foot on a bench behind, sinking.  calfwall: hands on a wall, the back leg straight with
       the heel down, the hips moving toward the wall.
     strap: on the back, one leg straight up in a strap: press into it, relax, pull it further.
     gap: kneeling, a rolled towel behind one knee, sitting back onto it.  point: kneeling on the tops of the feet,
       leaning back so the knees lift.  toes: kneeling on tucked toes, sitting back.
     ankle: half kneeling, the front knee driven out over the toes (band: 'front' or 'back', a band round that ankle to
       a post ahead or behind). A kneeling knee stays on the floor: the hip is placed by the thigh's angle about it. The
     foot is drawn rigid, 20.5 cm to the toe tip, so a tucked foot (fdir -76) has its ankle 19 cm up to leave the toes on
     the floor. */
  const k = o.kind || 'ankle', rad = d => d * Math.PI / 180, at = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const post = (x, z) => ['cap', [x, 0, z], [x, 46, z], 2.4, 2.4, 'machine'], band = (a, b) => ['cap', a, b, 1.3, 1.3, 'loop'];
  const sup = { pelvis: [22, 11], trunk: 178, look: 0 }, kneeHip = psi => [-RS.thigh * Math.cos(rad(psi)), 7 + RS.thigh * Math.sin(rad(psi))];
  const onThigh = (psi, f) => { const h = kneeHip(psi), d = [-h[0] / RS.thigh, (7 - h[1]) / RS.thigh]; return { to: [h[0] * (1 - f) - 7 * d[1], h[1] + (7 - h[1]) * f + 7 * d[0], 14], pole: [0, -1, 0.3] }; };   // a hand resting on the front of the thigh, f of the way from hip to knee
  let A, B, M, props = rsProp.mat(-100, 120), lab, cue, t = [2.0, 1.0, 2.0, 2.0], m = {}, extra = {};
  if (k === 'boxpigeon') { const front = { to: [18, 84, -4], pole: [0.6, -0.1, 1] }, stand = { to: [-12, RS.ankleY, 9], pole: [1, 0.1, 0.3], fdir: 0 };
    A = { pelvis: [-10, 92], trunk: 74, look: 0, legs: [front, stand], arms: { to: [26, 80, 26], pole: [0, -1, 0.4] } };
    B = { pelvis: [-14, 91], trunk: 38, look: -6, legs: [front, stand], arms: { to: [44, 80, 24], pole: [0, -1, 0.4] } };
    props = [['box', 2, 46, 0, 78, -36, 50, 'wood']]; t = [2.0, 1.0, 2.4, 20]; m = { glutes: 0.8, hams: 0.3 }; extra = { view0: 'three' }; lab = ['Rise', 'Set', 'Hinge', 'Hold'];
    cue = ['Come back up tall.', 'The shin across a box or table at hip height, standing on the other leg.', 'Hinge forward over the shin with a long, flat back, hands on the box.', 'Hold; try the knee a little higher or lower to change the angle.']; }
  else if (k === 'chair4') { const cross = { to: [40, 62, -11], pole: [0.3, 0.2, 1] }, floor = { to: [44, RS.ankleY, 12], pole: [1, 0.2, 0.2], fdir: 0 }, hands = [{ to: [28, 62, 34], pole: [0, -1, 0.5] }, { to: [42, 67, 11], pole: [0, -1, 0.5] }];
    A = { pelvis: [0, 54], trunk: 90, look: 0, legs: [cross, floor], arms: hands }; B = { pelvis: [-2, 54], trunk: 54, look: -4, legs: [cross, floor], arms: hands };
    props = rsProp.seat(-18, 16, 48); t = [2.0, 1.0, 2.4, 20]; m = { glutes: 0.8 }; extra = { view0: 'three' }; lab = ['Sit up', 'Set', 'Hinge', 'Hold'];
    cue = ['Sit back up tall.', 'Sat on a chair, one ankle on the other knee, the shin as level as it will go.', 'Hinge forward from the hips with a long back, pressing the knee gently down.', 'Hold and breathe; the stretch is deep in the crossed-leg hip.']; }
  else if (k === 'kneepull') { const flat = { to: [109, 8, 11], pole: [0, 1, 0.2] }, hug = (x, y, z) => [{ to: [x + 2, y + 5, z + 4], pole: [0, -1, 0.6] }, { to: [x + 2, y + 5, 4 - z], pole: [0, -1, 0.6] }];   // the hands either side of the knee, which IK puts at (x, y, z)
    A = Object.assign({}, sup, { legs: [{ to: [40, 46, 24], pole: [-0.2, 1, -0.3] }, flat], arms: hug(9, 50, -8) }); B = Object.assign({}, sup, { legs: [{ to: [26, 44, 24], pole: [-0.6, 0.8, -0.6] }, flat], arms: hug(0, 43, -12) });
    t = [2.0, 1.0, 2.4, 20]; m = { glutes: 0.8 }; extra = { view0: 'three' }; lab = ['Ease', 'Knee up', 'Pull across', 'Hold'];
    cue = ['Let the knee ease away a little.', 'On the back, one knee drawn up and held in both hands, the shin across.', 'Pull the knee toward the opposite shoulder: the hip folds deep and turns out.', 'Hold; if the front of the hip pinches, change the angle, not the effort.']; }
  else if (k === 'hipdist') { const leg = r => ({ to: [106, 15, 11], pole: [0, 1, 0.2], toeOut: r }), bent = { to: [62, RS.ankleY, 12], pole: [0, 1, 0.2] }, arms = { to: [12, 3, 28], pole: [0, 1, 0.2] };
    A = Object.assign({}, sup, { legs: [leg(30), bent], arms }); B = Object.assign({}, sup, { legs: [leg(-14), bent], arms });
    props = J => rsProp.mat(-90, 130).concat([band(J.legs[0].ankle, [150, 12, 11]), post(152, 11)]); t = [2.0, 1.0, 2.0, 1.0]; m = { glutes: 0.3, hipFlexors: 0.3 }; lab = ['Roll out', 'Out', 'Roll in', 'In'];
    cue = ['Let the whole leg roll out, the band keeping it long.', 'On the back, a band round the ankle to a post past the feet; scoot back until it pulls the leg long.', 'Roll the leg in, gently.', 'Let the hip hang in the band and breathe; small, easy movements.']; }
  else if (k === 'quadir') { const kn = { to: [-44, RS.ankleY, 11], pole: [1, 0, 0], fdir: 180 }, ir = { to: [-30, 9, 44], pole: [1, -0.3, -0.4], fdir: 180 }, hands = { to: [50.7, 3, 19], pole: [-1, 0.2, 0.4] };
    A = { pelvis: [0, 50], trunk: 12, look: -6, legs: [ir, kn], arms: hands }; B = { pelvis: [-12, 48], trunk: 22, look: -10, legs: [ir, kn], arms: hands };
    if (o.band) props = J => rsProp.mat(-100, 120).concat([band(at(J.legs[0].hip, J.legs[0].knee, 0.3), [-6, 18, 92]), post(-6, 94)]);
    t = [1.6, 0.6, 1.6, 1.4]; m = { glutes: 0.4, adductors: 0.3 }; extra = { view0: 'three' }; lab = ['Forward', 'Set', 'Rock back', 'Hold'];
    cue = ['Come forward over the hands again.', o.band ? 'On all fours, a band round the top of the thigh pulling it out to the side; swing that foot out.' : 'On all fours, swing one foot out to the side so that hip turns in; the knee stays put.',
      'Rock the hips back toward the heel, keeping the foot out.', 'Hold at the end of the range and breathe, then rock again.']; }
  else if (k === 'kneedrop') { const f = p => ({ to: [62, RS.ankleY, 36], pole: p }), arms = { to: [-30, 3, 62], pole: [0, 1, 0.2] };
    A = Object.assign({}, sup, { legs: f([0, 1, 0.3]), arms }); B = Object.assign({}, sup, { legs: f([0.1, 1, -0.75]), arms });
    t = [2.0, 0.6, 2.0, 2.0]; m = { glutes: 0.3, adductors: 0.4 }; extra = { view0: 'three' }; lab = ['Open', 'Knees up', 'Drop in', 'Hold'];
    cue = ['Bring the knees back up.', 'On the back, the feet flat and wider than the hips.', 'Let both knees fall in toward each other; the feet stay put.', 'Hold and breathe; the hips turn in.']; }
  else if (k === 'proneir') { const shin = (y, z, pole) => ({ to: [-44, y, z], pole }), arms = { to: [64, 9, 7], pole: [0, -0.1, 1] };   // the shin turned 40 degrees about the knee on the floor
    A = { pelvis: [0, 12], trunk: 2, look: -4, legs: shin(51, 11, [-0.7, -0.7, 0]), arms }; B = Object.assign({}, A, { legs: shin(41, 39.5, [-0.67, -0.6, -0.4]) }); M = Object.assign({}, A, { legs: shin(48.6, 26.2, [-0.69, -0.65, -0.2]) });
    t = [2.0, 0.6, 2.0, 2.0]; m = { glutes: 0.3 }; extra = { view0: 'three' }; lab = ['Bring in', 'Feet up', 'Let them fall', 'Hold'];
    cue = ['Bring the feet back up together.', 'Face down, forehead on the hands, the knees bent to 90 degrees.', 'Let the feet fall out to the sides; the knees stay down.', 'Hold and let gravity do it; no forcing the knees.']; }
  else if (k === 'split') { const legs = [{ to: [40, RS.ankleY, 10], pole: [1, 0.3, 0.2], fdir: 0 }, { to: [-56, 13.5, 10], pole: [0.2, -1, 0], fdir: -40 }];
    A = { pelvis: [-6, 80], trunk: 90, look: 0, legs, arms: { to: [-6, 92, 24], pole: [-0.6, 0, 1] } }; B = { pelvis: [2, 74], trunk: 92, look: 0, legs, arms: { to: [2, 86, 24], pole: [-0.6, 0, 1] } };
    props = null; t = [2.0, 1.0, 2.0, 15]; m = { hipFlexors: 0.9, glutes: 0.6, quads: 0.4 }; lab = ['Ease', 'Split stance', 'Drive forward', 'Hold'];
    cue = ['Ease the hips back.', 'A long split stance, the back heel up, the back knee almost straight.', 'Tuck the pelvis and squeeze the back glute first, then drive the hips forward.', 'Hold; the front of the back hip opens.']; }
  else if (k === 'ballerina') { const legs = [{ to: [22, RS.ankleY, 10], pole: [1, 0.3, 0.2], fdir: 0 }, { to: [-66, 51, 10], pole: [0.2, -1, 0], fdir: 180 }];
    A = { pelvis: [-6, 88], trunk: 90, look: 0, legs, arms: { to: [-6, 99, 24], pole: [-0.6, 0, 1] } }; B = { pelvis: [-2, 80], trunk: 92, look: 0, legs, arms: { to: [-2, 91, 24], pole: [-0.6, 0, 1] } };
    props = rsProp.bench(-112, -48, 46); t = [2.0, 1.0, 2.0, 15]; m = { quads: 0.8, hipFlexors: 0.8, glutes: 0.4 }; lab = ['Rise', 'Foot up', 'Sink', 'Hold'];
    cue = ['Rise a little to ease off.', 'Standing, the back foot up on a bench behind, the top of the foot down.', 'Bend the standing knee and sink, the chest staying tall.', 'Hold; squeeze the back glute so the low back does not arch.']; }
  else if (k === 'calfwall') { const legs = [{ to: [16, RS.ankleY, 10], pole: [1, 0.3, 0.2], fdir: 0 }, { to: [-52, RS.ankleY, 10], pole: [1, 0, 0.2], fdir: 0 }], arms = { to: [58, 132, 24], pole: [-0.3, -1, 0.5] };
    A = { pelvis: [-16.6, 86.5], trunk: 66, look: 0, legs, arms }; B = { pelvis: [-5.9, 80.8], trunk: 58, look: 0, legs, arms };
    props = rsProp.wall(60); t = [2.0, 1.0, 2.0, 20]; m = { calves: 0.9 }; lab = ['Ease', 'Set', 'Lean in', 'Hold'];
    cue = ['Ease the hips back from the wall.', 'Hands on the wall, the back leg straight, its foot pointing straight ahead.', 'Move the hips toward the wall, the back heel pinned down.', 'Hold; bend the back knee a little to move the stretch lower.']; }
  else if (k === 'strap') { const up = (x, y) => ({ to: [x, y, 10], pole: [1, 0.2, 0.2], fdir: 90 }), flat = { to: [109, 8, 11], pole: [0, 1, 0.2] }, hold = (x, y) => ({ to: [x, y, 9], pole: [0, -1, 0.4] });
    A = Object.assign({}, sup, { legs: [up(52, 93), flat], arms: hold(-2, 40) }); B = Object.assign({}, sup, { legs: [up(40, 96), flat], arms: hold(-6, 46) });
    props = J => { const a = J.legs[0].ankle, f = [a[0] + 4, a[1] + 9, a[2]]; return rsProp.mat(-90, 130).concat(J.arms.map(r => band(r.grip, f))); };
    t = [1.5, 5.0, 2.0, 10]; m = { hams: 0.9, calves: 0.3 }; lab = ['Ease', 'Press', 'Relax and pull', 'Hold'];
    cue = ['Let the leg ease down a little.', 'On the back, one leg straight up in a strap: press the leg into it for five seconds without moving.', 'Relax, breathe out, and pull the leg into the new range.', 'Hold there, then press again.']; }
  else if (k === 'gap') { const kn = { to: [-RS.shank, RS.ankleY, 11], pole: [1, 0, 0], fdir: 180 };
    A = { pelvis: kneeHip(70), trunk: 90, look: 0, legs: kn, arms: onThigh(70, 0.35) }; M = { pelvis: kneeHip(50), trunk: 85, look: 0, legs: kn, arms: onThigh(50, 0.42) }; B = { pelvis: kneeHip(30), trunk: 80, look: 0, legs: kn, arms: onThigh(30, 0.5) };
    props = J => { const l = J.legs[0], u = [0, 1].map(i => l.hip[i] - l.knee[i]), v = [0, 1].map(i => l.ankle[i] - l.knee[i]), nu = Math.hypot(...u), nv = Math.hypot(...v), d = [u[0] / nu + v[0] / nv, u[1] / nu + v[1] / nv], nd = Math.hypot(...d) || 1, c = [l.knee[0] + d[0] / nd * 9, l.knee[1] + d[1] / nd * 9];
      return rsProp.mat(-100, 60).concat([['cap', [c[0], c[1], l.knee[2] - 11], [c[0], c[1], l.knee[2] + 11], 3.8, 3.8, 'canvas']]); };
    t = [1.5, 0.6, 2.0, 3.0]; m = { quads: 0.4 }; lab = ['Rise', 'Set', 'Sit back', 'Hold'];
    cue = ['Come back up onto the knees.', 'Kneeling, a rolled towel or band jammed deep behind one knee.', 'Sit back toward the heels, onto the towel; the knee gaps open around it.', 'Hold a few breaths, then rise and sit again.']; }
  else if (k === 'point') { const kn = p => ({ to: [-RS.shank, RS.ankleY, 11], pole: p, fdir: 180 });
    A = { pelvis: kneeHip(28), trunk: 90, look: 0, legs: kn([1, 0, 0]), arms: onThigh(28, 0.5) }; B = { pelvis: [-45.3, 24], trunk: 116, look: 10, legs: kn([1, 0.3, 0]), arms: { to: [-72, 6, 22], pole: [-1, 0, 0.3] } };
    t = [2.0, 1.0, 2.4, 15]; m = { shins: 0.8 }; lab = ['Lower', 'Sit', 'Lean back', 'Hold'];
    cue = ['Bring the knees back down.', 'Kneeling, sat on the heels, the tops of the feet flat on the floor.', 'Lean back onto the hands so the knees lift off the floor.', 'Hold; the stretch runs over the top of the foot and up the shin.']; }
  else if (k === 'toes') { const kn = { to: [-42.6, 19, 11], pole: [1, 0, 0], fdir: -76 };   // the toes just on the floor, the heel up
    A = { pelvis: kneeHip(65), trunk: 90, look: 0, legs: kn, arms: onThigh(65, 0.35) }; M = { pelvis: kneeHip(51.5), trunk: 89, look: 0, legs: kn, arms: onThigh(51.5, 0.4) }; B = { pelvis: kneeHip(38), trunk: 88, look: 0, legs: kn, arms: onThigh(38, 0.45) };
    t = [2.0, 1.0, 2.4, 20]; m = { calves: 0.3 }; lab = ['Rise', 'Toes tucked', 'Sit back', 'Hold'];
    cue = ['Come up off the heels.', 'Kneeling with every toe tucked under, the heels up.', 'Sit back toward the heels, spreading the toes as the weight comes on.', 'Hold; the forefoot and toes open up.']; }
  else if (k === 'wallsq') { const pl = o.rot === 'er' ? [0, 0.6, 1] : o.rot === 'ir' ? [0, 1, 0] : [0, 1, 0.2], feet = { to: [56, 46, o.rot === 'ir' ? 26 : 20], pole: pl, fdir: 90 };   /* feat 776 — legs up a wall in a deep squat shape */
    A = Object.assign({}, sup, { legs: feet, arms: { to: [-20, 3, 50], pole: [0, 1, 0.2] } }); B = Object.assign({}, sup, { pelvis: [26, 11], legs: feet, arms: { to: [-16, 3, 50], pole: [0, 1, 0.2] } });
    props = rsProp.mat(-100, 60).concat(rsProp.wall(60)); t = [2.0, 1.0, 2.0, 20]; m = { adductors: 0.6, glutes: 0.5 }; lab = ['Ease', 'Set', 'Sink', 'Hold'];
    cue = ['Ease the hips away from the wall a little.', 'On the back, the hips near the wall, the feet flat on it in a deep squat shape.', o.rot === 'er' ? 'Drive the knees out and let the hips open.' : o.rot === 'ir' ? 'Let the knees fall in toward each other, the feet still on the wall.' : 'Shuffle the hips closer and let gravity open the hips.', 'Hold and breathe; no balance to worry about.']; }
  else { const back = { to: [-56, 19, 10], pole: [0.3, -1, 0], fdir: -76 }, front = { to: [30, RS.ankleY, 12], pole: [1, 0.4, 0.2], fdir: 0 }, knee = (x, y) => [{ to: [x, y, 20], pole: [0, -1, 0.4] }, { to: [x, y, -4], pole: [0, -1, 0.4] }];
    A = { pelvis: [-14, 50], trunk: 88, look: 0, legs: [front, back], arms: knee(30, 58) }; M = { pelvis: [-2, 49.5], trunk: 87, look: -2, legs: [front, back], arms: knee(42, 54) }; B = { pelvis: [10, 44], trunk: 86, look: -4, legs: [front, back], arms: knee(54, 50) };
    if (o.band) { const fx = o.band === 'back' ? -118 : 116; props = J => rsProp.mat(-100, 120).concat([band(J.legs[0].ankle, [fx, 9, 12]), post(fx + Math.sign(fx) * 2, 12)]); }
    t = [1.0, 0.4, 1.4, 1.0]; m = { calves: 0.5, shins: 0.3 }; lab = ['Back', 'Half kneel', 'Drive the knee', 'Hold'];
    cue = ['Let the knee come back over the ankle.', o.band ? (o.band === 'back' ? 'Half kneeling, a band round the front of the ankle pulling back to a post behind.' : 'Half kneeling, a band round the back of the ankle pulling forward to a post ahead.') : 'Half kneeling, the front foot flat.',
      'Drive the front knee forward out over the toes, the heel pinned down.', 'Hold at the end, then rock back.']; }
  return _mSpec(Object.assign({ keys: M ? [[0, A], [0.5, M], [1, B]] : [[0, A], [1, B]], equip: 'none', noPath: true, props }, extra), { start: 'bottom', t, m, lab, cue });   // M: a middle key, so a kneeling hip travels on its arc about the knee
};

// ================= batch 4: core =================
const _mKneesUp = { to: [62, RS.ankleY, 12], pole: [0, 1, 0.2] };
const _mPlankLine = (deg, ay) => { const r = deg * Math.PI / 180, L = RS.shank + RS.thigh; return { pelvis: [Math.cos(r) * L, (ay || 19) + Math.sin(r) * L], trunk: deg }; };

RS_MOTIONS['crunch'] = (eq, o) => {
  /* feat 723 — vert: the legs straight up; frog: the soles together, the knees dropped open; twist: the curl turns to
     one side, then the other (oblique and cross-body crunches: an elbow toward the opposite knee). */
  const legs = o.vert ? { to: [24, 11 + RS.thigh + RS.shank - 3, 12], pole: [1, 0, 0.2], fdir: 90 } : o.frog ? { to: [50, RS.ankleY + 2, 3], pole: [0, 1, 2.2], fdir: 0, toeOut: 40 } : _mKneesUp;
  const body = { pelvis: [20, 11], legs, arms: { f: 150, a: 38, e: 150, local: true, hint: [0, 0, 1] } };
  /* feat 745 — bike: the bicycle crunch, an elbow to the opposite knee while the legs cycle, one drawn in and one long.
     heel: heel touches, the shoulders up and the trunk bending side to side to reach each heel. mcgill: the McGill
     curl-up, one knee bent, the hands under the low back, only the head and shoulders lifting a little. cocoon: from long
     on the back, the knees and arms fold into a ball. */
  const mat = rsProp.mat(-60, 110), cm = { abs: 1, obliques: 0.6 };
  if (o.bike) { const inK = { to: [52, 46, 10], pole: [0, 1, 0.1], fdir: 20 }, out = { to: [104, 24, 10], pole: [0, 1, 0], fdir: 30 }, k = (tw, l) => Object.assign({}, body, { trunk: 176, curl: 0.55, twist: tw, look: 10, legs: l });
    return Object.assign({ zs: 10, keys: [[0, k(30, [inK, out])], [0.5, k(-30, [out, inK])], [1, k(30, [inK, out])]], equip: 'none', track: 'head', noPath: true, props: mat },
      _mSeq([['Twist', 0.8, 0, 0.5, Object.assign({}, cm, { obliques: 1, hipFlexors: 0.5 }), 'Bring the elbow toward the opposite knee as that knee draws in; the other leg reaches long.'], ['Twist', 0.8, 0.5, 1, Object.assign({}, cm, { obliques: 1, hipFlexors: 0.5 }), 'Switch: the other elbow to the other knee, slowly.']], [0, 1])); }
  if (o.heel) { const k = ln => Object.assign({}, body, { trunk: 178, curl: 0.35, lean: ln, look: 10, arms: { f: 0, a: 10, e: 4, local: true } });
    return Object.assign({ zs: 12, keys: [[0, k(18)], [0.5, k(-18)], [1, k(18)]], equip: 'none', track: 'head', noPath: true, props: mat },
      _mSeq([['Reach', 0.7, 0, 0.5, Object.assign({}, cm, { obliques: 1 }), 'Shoulders up off the floor; reach down the side to touch one heel.'], ['Reach', 0.7, 0.5, 1, Object.assign({}, cm, { obliques: 1 }), 'Over to the other heel; the shoulders stay up.']], [0, 1])); }
  if (o.mcgill) { const lg = [_mKneesUp, { to: [106, RS.ankleY, 12], pole: [0, 1, 0.2] }], hands = { to: [8, 4, 9], pole: [0, 1, 1] }, k = c => Object.assign({}, body, { trunk: 180, curl: c, look: 0, legs: lg, arms: hands });
    return _mSpec({ keys: [[0, k(0)], [1, k(0.2)]], equip: 'none', track: 'head', props: mat }, { start: 'bottom', t: [1.0, 0.5, 1.0, 8], m: { abs: 0.8, obliques: 0.5 }, lab: ['Lower', 'Rest', 'Lift', 'Hold'],
      cue: ['Lower the head and shoulders back down.', 'One knee bent, one leg long, the hands under the low back.', 'Lift just the head and shoulders, as a unit; the low back does not move.', 'Hold, breathing; then lower.'] }); }
  if (o.cocoon) { const lng = Object.assign({}, body, { trunk: 180, curl: 0, look: 0, legs: { to: [107, 12, 14], pole: [0, 1, 0.2] }, arms: { f: 176, a: 8, e: 4, local: true } }),   /* the legs held by a target in both keys, so the fold blends instead of snapping */ ball = Object.assign({}, body, { pelvis: [20, 13], trunk: 168, curl: 0.6, look: 16, legs: { to: [30, 36, 12], pole: [-1, 0.6, 0], fdir: 30 }, arms: { f: 40, a: 10, e: 90, local: true } });
    return _mSpec({ keys: [[0, lng], [1, ball]], equip: 'none', track: 'head', props: mat }, { start: 'bottom', t: [1.6, 0.4, 1.2, 0.6], m: { abs: 1, hipFlexors: 0.6, obliques: 0.4 }, lab: ['Open', 'Long', 'Fold', 'Ball'],
      cue: ['Open back out long, the low back pressed down.', 'Long on the floor, arms overhead, legs straight and just off it.', 'Fold the knees and arms in together into a tight ball.', 'Hug in, then open out again under control.'] }); }
  if (o.twist) { const fl = Object.assign({}, body, { trunk: 180, curl: 0, look: 0 }), up = tw => Object.assign({}, body, { trunk: 176, curl: 0.62, twist: tw, look: 12 });
    return Object.assign({ keys: [[0, fl], [0.5, up(32)], [1, up(-32)]], equip: 'none', track: 'head', props: rsProp.mat(-60, 80) },
      _mSeq([['Crunch and turn', 0.9, 0, 0.5, { abs: 0.9, obliques: 1 }, 'Curl up and turn: one elbow toward the opposite knee.'], ['Lower', 1.0, 0.5, 0, { abs: 0.4, obliques: 0.4 }, 'Lower back down with control.'],
        ['Crunch and turn', 0.9, 0, 1, { abs: 0.9, obliques: 1 }, 'Curl up and turn the other way.'], ['Lower', 1.0, 1, 0, { abs: 0.4, obliques: 0.4 }, 'Lower down; the lower back stays on the floor.']], [0, 2])); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { trunk: 180, curl: 0, look: 0 })], [1, Object.assign({}, body, { trunk: 178, curl: 0.72, look: 12 })]], equip: 'none', track: 'head', props: rsProp.mat(-60, 80) },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.8], m: { abs: 1, obliques: 0.4 }, lab: ['Lower', 'Floor', 'Crunch', 'Squeeze'],
      cue: ['Uncurl one vertebra at a time; the head touches last.', 'Lower back pressed into the floor, fingertips at the temples, elbows wide.', 'Ribs to hips: peel the shoulder blades off the floor. The lower back stays down.', 'Breathe out hard and hold. Chin off the chest: a fist of space.'] });
};

RS_MOTIONS['situp'] = (eq, o) => {
  if (o.ghd) {   /* feat 653 — on the GHD or a roman chair: hips on the pad, legs out straight with the feet locked, and the trunk drops BELOW level before it comes up */
    const hy = 100, b = { pelvis: [0, hy], legs: { to: [86, hy - 1, 9], pole: [0, 1, 0.1], fdir: 90 }, arms: { f: 40, a: -12, e: 150, local: true } };
    return _mSpec({ keys: [[0, Object.assign({}, b, { trunk: 204, curl: -0.12, look: -6 })], [0.5, Object.assign({}, b, { trunk: 160, curl: 0.35, look: 8 })], [1, Object.assign({}, b, { trunk: 100, curl: 0.2, look: 4 })]], equip: 'none', track: 'head', cam: { dx: -14, k: 0.9 }, props: rsProp.ghd(0, hy) },
      { start: 'bottom', t: [2.6, 0.4, 1.8, 0.5], m: { abs: 1, obliques: 0.4, quads: 0.8 }, lab: ['Lower', 'Hang', 'Sit up', 'Top'],
        cue: ['Lower back past level slowly; the feet stay locked in the rollers.', 'Hips on the pad, trunk a little below level, ribs down. Do not hang on the lower back.', 'Squeeze the thighs straight and curl the trunk up from the ribs.', 'Sit tall, then go straight into the next lowering.'] });
  }
  const body = { pelvis: [20, 11], legs: _mKneesUp, arms: { f: 40, a: -12, e: 150, local: true } };
  /* feat 762 — janda: no foot anchor; a strap behind the calves, pulled toward the feet, keeps the hamstrings on.
     decline: on a decline bench, the feet hooked at its high end. rollup: the Pilates roll-up, legs long, from arms
     overhead to reaching past the toes. toss: a medicine ball held overhead, thrown at the top. ybell: a YBell held at the
     chest (press: and pressed overhead at the top). */
  const sm = { abs: 1, obliques: 0.4, quads: 0.5 };
  if (o.decline) { const D = 20 * Math.PI / 180, hip = [6, 62], lg = { to: [70, 86, 9], pole: [0, 1, 0.1], fdir: 70 }, b = { pelvis: hip, legs: lg, arms: { f: 40, a: -12, e: 150, local: true } };
    const bench = [['cap', [-70, 62 - 76 * Math.tan(D), 0], [56, 62 + 50 * Math.tan(D), 0], 6, 6, 'pad'], ['cap', [-50, 0, 0], [-50, 62 - 56 * Math.tan(D), 0], 3, 3, 'machine'], ['cap', [50, 0, 0], [50, 62 + 44 * Math.tan(D), 0], 3, 3, 'machine'], ['cap', [74, 92, -16], [74, 92, 16], 3.6, 3.6, 'pad'], ['cap', [62, 80, -16], [62, 80, 16], 3.6, 3.6, 'pad']];
    return _mSpec({ keys: [[0, Object.assign({}, b, { trunk: 200, curl: 0, look: 0 })], [0.45, Object.assign({}, b, { trunk: 170, curl: 0.55, look: 10 })], [1, Object.assign({}, b, { trunk: 104, curl: 0.2, look: 4 })]], equip: 'none', track: 'head', cam: { k: 0.86 }, props: bench },
      { start: 'bottom', t: [2.4, 0.3, 1.6, 0.5], m: sm, lab: ['Lower', 'Bottom', 'Sit up', 'Top'], cue: ['Lower back down the bench under control.', 'Head low, the feet hooked under the pads at the high end.', 'Curl up from the ribs against the slope.', 'Sit tall, then lower slowly.'] }); }
  if (o.rollup) { const lg = { f: 92, a: 3, k: 3 }, K = (tr, c, ar, lk) => ({ pelvis: [20, 11], trunk: tr, curl: c, legs: lg, arms: ar, look: lk });
    return _mSpec({ keys: [[0, K(180, 0, { f: 176, a: 8, e: 6, local: true }, 0)], [0.5, K(150, 0.75, { f: 80, a: 8, e: 6, local: true }, 14)], [1, K(62, 0.55, { f: 70, a: 8, e: 4, local: true }, 20)]], equip: 'none', track: 'head', props: rsProp.mat(-90, 110) },
      { start: 'bottom', t: [3.0, 0.5, 3.0, 0.8], m: { abs: 1, obliques: 0.3, hams: 0.3 }, lab: ['Roll down', 'Long', 'Roll up', 'Reach'], cue: ['Roll back down one vertebra at a time.', 'Long on the mat, the arms overhead, the legs straight.', 'Bring the arms up and peel the spine off the mat, chin first.', 'Reach past the toes, the back rounded.'] }); }
  if (o.toss) { const K = (tr, c, ar, lk) => Object.assign({}, body, { trunk: tr, curl: c, arms: ar, look: lk });
    return _mSpec({ keys: [[0, K(180, 0, { f: 172, a: 4, e: 20, local: true }, 0)], [0.45, K(158, 0.5, { f: 150, a: 4, e: 30, local: true }, 10)], [1, K(100, 0.15, { f: 60, a: 4, e: 6, local: true }, 4)]], equip: 'ball', ballR: 12, track: 'head',
      props: rsProp.mat(-90, 80).concat([['cap', [64, 16, -16], [64, 16, 16], 3.5, 3.5, 'pad']]) },
      { start: 'bottom', t: [1.6, 0.2, 0.6, 0.4], m: Object.assign({}, sm, { pecs: 0.4, lats: 0.5 }), lab: ['Lower', 'Ball overhead', 'Sit up and throw', 'Release'], cue: ['Catch it and ride it back down.', 'Lying back, the ball held overhead.', 'Sit up hard and throw the ball forward from overhead.', 'Let it go at the top, the arms following through.'] }); }
  if (o.ybell) { const chest = { to: [16, -14, -12], rel: true, pole: [0, -1, 0.6] }, over = { to: [4, 60, -12], rel: true, pole: [0, -0.3, 1] }, K = (tr, c, ar, lk) => Object.assign({}, body, { trunk: tr, curl: c, arms: ar, look: lk });
    const KK = [[0, K(180, 0, chest, 0)], [0.4, K(158, 0.6, chest, 10)]].concat(o.ybell === 'press' ? [[0.8, K(104, 0.25, chest, 4)], [1, K(100, 0.1, over, 6)]] : [[1, K(104, 0.25, chest, 4)]]);
    return _mSpec({ keys: KK, equip: 'dumbbell', oneDb: true, load: 10, dbAxis: 'x', track: 'head', props: rsProp.mat(-60, 80).concat([['cap', [64, 16, -16], [64, 16, 16], 3.5, 3.5, 'pad']]) },
      { start: 'bottom', t: [2.2, 0.3, 1.8, 0.5], m: o.ybell === 'press' ? Object.assign({}, sm, { delts: 0.8, triceps: 0.6 }) : sm, lab: ['Lower', 'Floor', 'Sit up', 'Top'], cue: ['Lower back down, the bell at the chest.', 'The YBell held at the chest.', o.ybell === 'press' ? 'Sit up, then press the bell straight overhead.' : 'Sit up with the bell held close.', o.ybell === 'press' ? 'Arms locked overhead; bring it back to the chest.' : 'Sit tall, the bell still at the chest.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { trunk: 180, curl: 0, look: 0 })], [0.45, Object.assign({}, body, { trunk: 158, curl: 0.6, look: 10 })], [1, Object.assign({}, body, { trunk: 104, curl: 0.25, look: 4 })]], equip: 'none', track: 'head',
    props: o.janda ? (J => rsProp.mat(-60, 80).concat([['cap', J.legs[0].knee, J.legs[1].knee, 1.4, 1.4, 'loop'], ['cap', [(J.legs[0].knee[0] + J.legs[1].knee[0]) / 2 - 6, J.legs[0].knee[1] - 8, 0], [96, 12, 0], 1.2, 1.2, 'loop'], ['cap', [100, 0, 0], [100, 20, 0], 2.4, 2.4, 'machine']])) : rsProp.mat(-60, 80).concat([['cap', [64, 16, -16], [64, 16, 16], 3.5, 3.5, 'pad']]) },   /* feat 762 — janda: no anchor; a strap behind the calves */
    { start: 'bottom', t: [2.2, 0.3, 1.5, 0.5], m: { abs: 1, obliques: 0.4, quads: 0.5 }, lab: ['Lower', 'Floor', 'Sit up', 'Top'],
      cue: ['Roll back down with control, lower back first.', 'Feet anchored, arms crossed on the chest.', 'Curl the ribs up first, then let the hips finish the lift. No yank from the neck.', 'Sit tall at the top; do not flop forward to rest.'] });
};

RS_MOTIONS['leg-raise'] = (eq, o) => {
  if (!o.hang && !o.bar) {   /* feat 678 — lying leg raises, hollow holds, V-ups and flutter kicks are on the back on the floor, not on a bar */
    const hold = o.tempo === 'hold', fold = !!o.fold, base = { pelvis: [8, 11], trunk: 178, look: 0, arms: hold || fold ? { to: [-84, 14, 20], pole: [0, 1, 0.3] } : { to: [18, 3, 24], pole: [0, 1, 0.2] } };
    const A = Object.assign({}, base, hold ? { legs: { f: 104, a: 3, k: 2 }, curl: 0.25 } : { legs: { f: 94, a: 3, k: 2 } });   // f is from straight down: 90 is flat along the floor
    /* feat 745 — rev: the reverse crunch, the knees to the chest and the hips curling up off the floor. flag: the dragon
       flag, on a bench gripping behind the head, the body straight from the shoulders and lowered as one piece. flutter /
       scissor: small alternating kicks up and down, or crossing over. wiper: the legs straight up, lowered to one side
       and the other. ballFeet: a ball held between the feet. */
    const mat = rsProp.mat(-90, 110), lm = { abs: 1, hipFlexors: 0.7, obliques: 0.4 }, feetBall = J => o.ballFeet ? [['ball', [(J.legs[0].ankle[0] + J.legs[1].ankle[0]) / 2 + 6, (J.legs[0].ankle[1] + J.legs[1].ankle[1]) / 2, 0], 24, 'swiss']] : [];
    const P = J => mat.concat(feetBall(J));
    if (o.rev) { const tuck = { to: [18, 40, 12], pole: [-1, 0.6, 0], fdir: 40 }, k90 = { to: [52, 56, 12], pole: [-1, 1, 0], fdir: 10 };   // 90/90: thighs up, shins level toward the feet; then the knees in over the chest
      return _mSpec({ keys: [[0, Object.assign({}, base, { legs: k90 })], [1, Object.assign({}, base, { pelvis: [8, 17], trunk: 174, legs: tuck })]], equip: 'none', noPath: true, onBall: true, props: o.ballFeet ? P : mat },
        { start: 'bottom', t: [1.8, 0.3, 1.2, 0.5], m: Object.assign({}, lm, { abs: 1 }), lab: ['Lower', 'Start', 'Curl', 'Top'],
          cue: ['Lower the hips back to the floor, knees still bent.', 'Thighs vertical, knees at 90 degrees, the low back down.', 'Curl the knees toward the chest and roll the hips up off the floor.', 'Squeeze; lower slowly without swinging.'] }); }
    if (o.flag) { const S = [-20, 52], k = t => { const r = t * Math.PI / 180; return { pelvis: [S[0] - RS.trunk * Math.cos(r), S[1] - RS.trunk * Math.sin(r)], trunk: t, look: 0, legs: { f: t - 90, a: 2, k: 2 }, arms: { to: [-52, 50, 10], pole: [0, 1, 0.4] } }; };
      return _mSpec({ keys: [[0, k(194)], [1, k(266)]], equip: 'none', noPath: true, cam: { k: 0.78 }, props: rsProp.bench(-64, 12, 46) }, { start: 'bottom', t: [3.0, 0.4, 1.4, 0.4], m: { abs: 1, obliques: 0.6, lats: 0.6, glutes: 0.4 }, lab: ['Lower', 'Hover', 'Raise', 'Top'],
        cue: ['Lower the straight body slowly, pivoting on the shoulders.', 'Hover just above the bench, hips not piking.', 'Raise back up as one straight line.', 'Up over the shoulders, gripping the bench behind the head.'] }); }
    if (o.flutter || o.scissor) { const up = o.flutter ? { f: 118, a: 3, k: 2 } : { f: 106, a: 16, k: 2 }, dn = o.flutter ? { f: 100, a: 3, k: 2 } : { f: 106, a: -10, k: 2 }, k = l => Object.assign({}, base, { curl: 0.15, look: 10, legs: l });
      return Object.assign({ zs: 10, keys: [[0, k([up, dn])], [0.5, k([dn, up])], [1, k([up, dn])]], equip: 'none', noPath: true, props: mat },
        _mSeq([['Kick', 0.3, 0, 0.5, lm, o.flutter ? 'Small quick kicks: one leg up, the other down, the low back pressed down.' : 'Cross one leg over the other, legs straight and just off the floor.'], ['Kick', 0.3, 0.5, 1, lm, o.flutter ? 'And switch, never touching the floor.' : 'Uncross and cross the other way.']], [0, 1])); }
    if (o.wiper) { const L = RS.thigh + RS.shank - 2, leg = (th, sd) => ({ to: [base.pelvis[0] + 4, base.pelvis[1] + L * Math.cos(th), sd * (9 * sd + L * Math.sin(th))], pole: [1, 0, 0] }), k = d => { const th = d * Math.PI / 180; return Object.assign({}, base, { arms: { to: [-30, 3, 44], pole: [0, 1, 0.4] }, legs: [leg(th, 1), leg(th, -1)] }); };
      return Object.assign({ zs: 10, keys: [[0, k(55)], [0.5, k(0)], [1, k(-55)]], equip: 'none', noPath: true, onBall: true, props: o.ballFeet ? P : mat, view0: 'front' },
        _mSeq([['Lower', 1.2, 0.5, 0, Object.assign({}, lm, { obliques: 1 }), 'Lower the legs together to one side; the shoulders stay down.'], ['Raise', 1.0, 0, 0.5, Object.assign({}, lm, { obliques: 1 }), 'Bring them back up to vertical.'],
          ['Lower', 1.2, 0.5, 1, Object.assign({}, lm, { obliques: 1 }), 'Now to the other side.'], ['Raise', 1.0, 1, 0.5, Object.assign({}, lm, { obliques: 1 }), 'Back up to the middle.']], [0, 2])); }
    if (o.rock) { const H = Object.assign({}, base, { arms: { to: [-84, 14, 20], pole: [0, 1, 0.3] }, legs: { f: 108, a: 3, k: 2 }, curl: 0.3, tiltP: [8, 0] });   // feat 718 — the hollow rock
      return _mSpec({ keys: [[0, Object.assign({}, H, { tilt: 12 })], [1, Object.assign({}, H, { tilt: -12 })]], equip: 'none', noPath: true, props: rsProp.mat(-90, 110) },
        { start: 'bottom', t: [0.6, 0.1, 0.6, 0.1], m: { abs: 1, obliques: 0.5, quads: 0.5, hipFlexors: 0.5 }, lab: ['Rock back', 'Shoulders', 'Rock forward', 'Hips'],
          cue: ['Rock back toward the shoulders; the shape does not change.', 'Hollow banana: arms past the ears, legs long, low back pressed in.', 'Rock forward toward the hips like a rocking chair.', 'Only the floor contact moves: no bending at the hips.'] }); }
    const B = Object.assign({}, base, hold ? { legs: { f: 108, a: 3, k: 2 }, curl: 0.3 } : fold ? { legs: { f: 150, a: 3, k: 4 }, trunk: 120, curl: 0.2, arms: { to: [40, 66, 14], pole: [0, 1, 0.3] } }   /* feat 735 — a V: the trunk sits up to 60 degrees off the floor to meet the legs (it stayed flat and only curled, the hands 29 cm short) */ : { legs: { f: 176, a: 3, k: o.knee ? 90 : 4 } });
    return _mSpec({ keys: [[0, A], [1, B]], equip: 'none', track: 'foot', props: rsProp.mat(-90, 110) },
      { start: 'bottom', t: hold ? [1.0, 0.5, 1.0, 20] : [2.4, 0.4, 1.3, 0.6], m: { abs: 1, obliques: 0.5, quads: 0.6 }, lab: hold ? ['Release', 'Flat', 'Hollow', 'Hold'] : ['Lower', 'Down', fold ? 'Fold' : 'Raise', 'Top'],
        cue: hold ? ['Lower everything to the floor and breathe.', 'On the back, low back pressed into the floor.', 'Lift the shoulders and legs a few inches; arms long past the ears.', 'Hold the banana shape: low back glued down, ribs pulled in.']
          : ['Lower the legs slowly; the low back stays pressed down.', 'On the back, hands by the hips, legs long.', fold ? 'Lift legs and chest together and reach for the toes.' : 'Raise straight legs to vertical with the abs.', 'Pause, then lower without arching.'] });
  }
  const by = 228, zg = 30, hang = by - Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2), body = { pelvis: [0, hang - RS.trunk], trunk: 90, bar: [0, by], arms: { grip: zg, pole: [0.2, -1, 0.8] } };
  /* feat 754 — knee: the hanging knee raise, the knees to the chest. t2b: toes to bar, the body folding back under the
     bar until the toes touch it. wiper: the legs raised and swung from side to side. twist: the knees raised up to one
     side and then the other. chair: the captain's chair, forearms on its pads and the back against its pad (with knee:
     the knees up; else straight legs, the Roman-chair leg raise). */
  const hm = { abs: 1, obliques: 0.5, hipFlexors: 0.7, forearms: 0.5, lats: 0.3 }, hy = hang - RS.trunk, bar = rsProp.highbar(0, by, 64);
  if (o.chair) { const sh = 174, pel = [0, sh - RS.trunk], arm = { to: [30, 143, 24], pole: [-1, -1, 0.2] }, cb = { pelvis: pel, trunk: 90, arms: arm, look: 0 };
    const chair = [['box', -22, -14, 100, 186, -17, 17, 'pad'], ['box', -6, 36, 134, 139, 17, 31, 'pad'], ['box', -6, 36, 134, 139, -31, -17, 'pad'], ['cap', [-24, 0, 30], [-24, 186, 30], 3, 3, 'machine'], ['cap', [-24, 0, -30], [-24, 186, -30], 3, 3, 'machine'],
      ['cap', [-24, 132, 30], [36, 132, 30], 2.4, 2.4, 'machine'], ['cap', [-24, 132, -30], [36, 132, -30], 2.4, 2.4, 'machine'], ['box', -8, 30, 30, 34, -26, 26, 'machine']];
    return _mSpec({ keys: [[0, Object.assign({}, cb, { legs: { f: 4, a: 3, k: 6 } })], [1, Object.assign({}, cb, { legs: o.knee ? { f: 112, a: 4, k: 110 } : { f: 92, a: 3, k: 6 }, curl: 0.2 })]], equip: 'none', track: 'foot', cam: { k: 0.76 }, props: chair },
      { start: 'bottom', t: [2.2, 0.4, 1.2, 0.6], m: Object.assign({}, hm, { forearms: 0.2 }), lab: ['Lower', 'Hang', 'Raise', 'Top'],
        cue: ['Lower the legs slowly; no swinging.', 'Forearms on the pads, back flat against the back pad, shoulders down.', o.knee ? 'Draw the knees up to the chest, rolling the pelvis under.' : 'Raise the straight legs to hip height with the abs.', 'Pause; the back stays on the pad.'] }); }
  if (o.knee || o.twist) {
    if (o.twist) { const T = sd => Object.assign({}, body, { pelvis: [-4, hy + 4], curl: 0.3, legs: [{ to: [34, hy - 12, sd > 0 ? 34 : -14], pole: [1, 1, sd * 0.6], fdir: 20 }, { to: [34, hy - 12, sd > 0 ? -14 : 34], pole: [1, 1, -sd * 0.6], fdir: 20 }], twist: sd * 10 }), H = Object.assign({}, body, { legs: [0, 1].map(() => ({ to: [6, hy - 86, 10], pole: [1, 1, 0.3], fdir: 20 })) });   /* feat 763 — one leg form in every key */
      return Object.assign({ zs: 12, keys: [[0, H], [0.5, T(1)], [1, T(-1)]], equip: 'none', track: 'foot', cam: { k: 0.74 }, props: bar, view0: 'front' },
        _mSeq([['Raise', 1.2, 0, 0.5, Object.assign({}, hm, { obliques: 1 }), 'Bring the knees up and across to one side.'], ['Lower', 1.6, 0.5, 0, hm, 'Lower to the hang without swinging.'], ['Raise', 1.2, 0, 1, Object.assign({}, hm, { obliques: 1 }), 'Now up to the other side.'], ['Lower', 1.6, 1, 0, hm, 'Back down, slowly.']], [0, 2])); }
    return _mSpec({ keys: [[0, Object.assign({}, body, { legs: { f: 4, a: 3, k: 4 } })], [1, Object.assign({}, body, { pelvis: [-4, hy + 4], legs: { f: 115, a: 4, k: 112 }, curl: 0.35 })]], equip: 'none', track: 'foot', cam: { k: 0.74 }, props: bar },
      { start: 'bottom', t: [2.0, 0.4, 1.1, 0.6], m: hm, lab: ['Lower', 'Hang', 'Raise', 'Top'], cue: ['Lower the legs slowly to a still hang.', 'Active hang: shoulders down, ribs down.', 'Draw the knees up to the chest, rolling the pelvis under.', 'Knees at the chest; pause, no swing.'] }); }
  if (o.t2b) { const R = Math.PI / 180, sh = [-30, 170], pel = [sh[0] - RS.trunk * Math.cos(150 * R), sh[1] - RS.trunk * Math.sin(150 * R)], top = { pelvis: pel, trunk: 150, bar: [0, by], arms: { grip: zg, pole: [0.6, -1, 0.6] }, legs: { to: [8, 222, 10], pole: [1, 0.3, 0.1], fdir: 30 }, look: -30 };
    const hangT = Object.assign({}, body, { legs: { to: [6, hy - 86, 10], pole: [1, 0.3, 0.1], fdir: 30 } }), ell = { pelvis: [-3, 112], trunk: 98, bar: [0, by], arms: { grip: zg, pole: [0.3, -1, 0.8] }, legs: { to: [83, 118, 10], pole: [1, 0.3, 0.1], fdir: 30 }, look: -12 };   // through an L-hang: the legs keep one form, so they rise instead of jumping
    return _mSpec({ keys: [[0, hangT], [0.55, ell], [1, top]], equip: 'none', track: 'foot', cam: { k: 0.72 }, props: bar },
      { start: 'bottom', t: [2.2, 0.4, 1.2, 0.4], m: Object.assign({}, hm, { lats: 0.8 }), lab: ['Lower', 'Hang', 'Raise', 'Toes to bar'], cue: ['Lower the legs under control to a still hang.', 'Active hang, legs together.', 'Pull the bar down with straight arms as the legs come up; the body folds back under it.', 'The toes touch the bar.'] }); }
  if (o.wiper) { const W = (z, y) => Object.assign({}, body, { pelvis: [-6, hy + 6], curl: 0.3, legs: [{ to: [54, hy + y, z + 9], pole: [1, 0.3, 0], fdir: 30 }, { to: [54, hy + y, -(z - 9)], pole: [1, 0.3, 0], fdir: 30 }] });
    return Object.assign({ zs: 12, keys: [[0, W(44, 30)], [0.5, W(0, 46)], [1, W(-44, 30)]], equip: 'none', track: 'foot', cam: { k: 0.74 }, props: bar, view0: 'front' },
      _mSeq([['Sweep', 1.2, 0, 0.5, Object.assign({}, hm, { obliques: 1 }), 'Legs up and together; sweep them up to the middle.'], ['Sweep', 1.2, 0.5, 1, Object.assign({}, hm, { obliques: 1 }), 'And on down to the other side, under control.'],
        ['Sweep', 1.2, 1, 0.5, Object.assign({}, hm, { obliques: 1 }), 'Back up through the middle.'], ['Sweep', 1.2, 0.5, 0, Object.assign({}, hm, { obliques: 1 }), 'Over to the first side; the hips turn, the shoulders stay square.']], [0, 1])); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: { f: 4, a: 3, k: 4 }, curl: 0 })], [1, Object.assign({}, body, { pelvis: [-3, hang - RS.trunk + 2], legs: { f: 96, a: 3, k: 6 }, curl: 0.3 })]], equip: 'none', track: 'foot', cam: { k: 0.74 }, props: rsProp.highbar(0, by, 64) },
    { start: 'bottom', t: [2.4, 0.4, 1.3, 0.6], m: { abs: 1, obliques: 0.5, quads: 0.6, forearms: 0.5, lats: 0.3 }, lab: ['Lower', 'Hang', 'Raise', 'Hold'],
      cue: ['Lower slowly and stop the swing at the bottom.', 'Active hang: shoulders down, ribs down, legs together.', 'Tilt the pelvis under and lift the legs with the abs. No kick, no swing.', 'Legs at hip height or higher with the pelvis rolled up.'] });
};

RS_MOTIONS['plank'] = (eq, o) => {
  const arms = { f: 0, a: 4, e: 90, hint: [1, 0, 0] }, legs = { to: [0, 19, 8], pole: [0, 1, 0], fdir: -76 };
  /* feat 728 — high: arms straight. updown: forearms to hands one arm at a time and back down. lift: one leg lifts,
     then the other. saw: the body slides back and forth over the forearms. jack: high plank, the feet jump out and in.
     lever: the elbows further forward than the shoulders. */
  const R = Math.PI / 180, hx = Math.cos(20 * R) * (RS.shank + RS.thigh + RS.trunk) + 2, hi = { to: [hx, 3, 22], pole: [-1, 0.3, 0.6] }, fa = (dx) => ({ to: [173 + (dx || 0), 4, 22], pole: [0.1, -1, 0] }),
    P = (deg, x) => Object.assign(_mPlankLine(deg), { look: -8 }, x), M = { abs: 1, obliques: 0.6, glutes: 0.6, quads: 0.5, delts: 0.5 }, base = { cam: { dx: -92, k: 0.9 }, equip: 'none', noPath: true, props: rsProp.mat(-20, 200) };
  if (o.high || o.jack) { const w = z => ({ to: [0, 19, z], pole: [0, 1, 0], fdir: -76 });
    if (o.high) return _mSpec(Object.assign({ keys: [[0, P(19.4, { legs, arms: hi })], [1, P(20, { legs, arms: hi })]] }, base), { start: 'bottom', t: [1.0, 0.5, 1.0, 30], m: Object.assign({ triceps: 0.4 }, M), lab: ['Release', 'Set up', 'Lift', 'Hold'],
      cue: ['Lower the knees to rest.', 'Hands under the shoulders, arms straight.', 'Lift into one straight line from heels to head.', 'Push the floor away; glutes tight, hips level.'] });
    return Object.assign({ keys: [[0, P(20, { legs: w(8), arms: hi })], [0.5, P(19, { legs: w(32), arms: hi })], [1, P(20, { legs: w(8), arms: hi })]] }, base, { noPath: false, track: 'hip' }, _mSeq([['Out', 0.35, 0, 0.5, Object.assign({ adductors: 0.5, calves: 0.4 }, M), 'Jump the feet wide; the hips stay level.'], ['In', 0.35, 0.5, 1, Object.assign({ adductors: 0.7 }, M), 'And back together, the shoulders over the hands.']], [0, 1])); }
  if (o.updown) { const fo = P(7.1, { legs, arms: [fa(), fa()] }), mid = (a0, a1) => P(13, { legs, arms: [a0, a1] }), up = P(20, { legs, arms: hi });
    return Object.assign({ keys: [[0, fo], [0.25, mid(hi, fa(-6))], [0.5, up], [0.75, mid(fa(-6), hi)], [1, fo]] }, base, _mSeq([['Up', 0.7, 0, 0.25, Object.assign({ triceps: 0.9 }, M), 'Press one hand into the floor and straighten that arm.'], ['Up', 0.7, 0.25, 0.5, Object.assign({ triceps: 0.9 }, M), 'Then the other: a high plank. Hips stay level, no rocking.'],
        ['Down', 0.7, 0.5, 0.75, Object.assign({ triceps: 0.7 }, M), 'Lower one forearm to the floor.'], ['Down', 0.7, 0.75, 1, Object.assign({ triceps: 0.7 }, M), 'Then the other, back on the forearms.']], [0, 1, 2, 3])); }
  if (o.lift) { const up = { to: [2, 44, 8], pole: [0, 1, 0], fdir: -60 } /* feat 735 — behind the hip and up, a straight leg (it was out of reach) */, k = l => P(7.1, { legs: l, arms });
    return Object.assign({ keys: [[0, k(legs)], [0.5, k([up, legs])], [1, k([legs, up])]] }, base, _mSeq([['Lift', 0.8, 0, 0.5, Object.assign({}, M, { glutes: 1 }), 'Lift one straight leg; the hips do not tilt.'], ['Lower', 0.8, 0.5, 0, M, 'Lower it.'], ['Lift', 0.8, 0, 1, Object.assign({}, M, { glutes: 1 }), 'Now the other leg.'], ['Lower', 0.8, 1, 0, M, 'Lower it; stay in one line.']], [0, 2])); }
  if (o.saw) { const k = dx => { const q = P(7.1, { legs: { to: [dx, 19, 8], pole: [0, 1, 0], fdir: -76 }, arms: [fa(), fa()] }); q.pelvis = [q.pelvis[0] + dx, q.pelvis[1]]; return q; };
    return Object.assign({ keys: [[0, k(0)], [1, k(-16)]] }, base, { noPath: false, track: 'hip' }, _mSeq([['Saw back', 1.2, 0, 1, Object.assign({ lats: 0.5 }, M, { abs: 1 }), 'Push back from the forearms so the shoulders pass the elbows; the body stays straight.'], ['Pull through', 1.2, 1, 0, Object.assign({ lats: 0.5 }, M, { abs: 1 }), 'Pull forward again to the plank.']], [0, 1])); }
  if (o.lever) return _mSpec(Object.assign({ keys: [[0, P(4.2, { legs, arms: [fa(20), fa(20)] })], [1, P(4.6, { legs, arms: [fa(20), fa(20)] })]] }, base), { start: 'bottom', t: [1.0, 0.5, 1.0, 30], m: Object.assign({}, M, { abs: 1 }), lab: ['Release', 'Set up', 'Lift', 'Hold'],
      cue: ['Lower the knees to rest.', 'Elbows a hand-width ahead of the shoulders: a longer lever.', 'Lift into one straight line from heels to head.', 'Squeeze the glutes and pull the elbows toward the toes without moving them.'] });
  return _mSpec({ keys: [[0, Object.assign(_mPlankLine(7.1), { legs, arms, look: -8 })], [1, Object.assign(_mPlankLine(7.6), { legs, arms, look: -8 })]]   /* feat 677 — elbows on the mat, not under it */, equip: 'none', noPath: true, cam: { dx: -92, k: 0.9 }, props: rsProp.mat(-20, 200) },
    { start: 'bottom', t: [1.0, 0.5, 1.0, 30], m: { abs: 1, obliques: 0.6, glutes: 0.6, quads: 0.5, delts: 0.5 }, lab: ['Release', 'Set up', 'Lift', 'Hold'],
      cue: ['Lower the knees to rest.', 'Elbows under the shoulders, forearms parallel.', 'Lift into one straight line from heels to head.', 'Squeeze the glutes, pull the ribs down, push the floor away. Hips neither sag nor pike.'] });
};

RS_MOTIONS['side-plank'] = (eq, o) => {
  const c = 56.5, sx = RS.shank + RS.thigh + RS.trunk, base = { trunk: 0, legs: { to: [0, c, 6], pole: [0, -1, 0] }, arms: [{ f: -84, a: 6, e: 12 }, { f: 0, a: 90, e: 73.7, hint: [1, 0, 0] }], roll: -90, rollC: c, tilt: 16.6, tiltP: [sx, 3], look: 0 };
  /* feat 706 â€” star: the top leg lifts away into a star. cope: the Copenhagen plank, the top leg on a bench, the bottom leg under it. */
  if (o.star) base.legs = [{ to: [10, c, 36], pole: [0, -1, 0] }, base.legs];   // feat 735 — just within reach
  if (o.cope) Object.assign(base, { tilt: 0, legs: [base.legs, { to: [2, c, 24], pole: [0, -1, 0] }] });
  if (o.flag) { const y = 110, P = RS.trunk + 58, f = { roll: -90, rollC: y, trunk: 0, pelvis: [0, y], look: 0, arms: [{ to: [P, y, 38], pole: [0, 1, 0] }, { to: [P, y, 38], pole: [0, 1, 0] }] };   // feat 718 — the human flag
    return _mSpec({ keys: [[0, Object.assign({}, f, { legs: { to: [-34, y, 9], pole: [0, -1, 0] } })], [1, Object.assign({}, f, { legs: { to: [-(RS.thigh + RS.shank) + 2, y, 9], pole: [0, -1, 0] } })]], equip: 'none', noPath: true, cam: { k: 0.78 }, view0: 'front',
      props: [['cap', [P, 0, 0], [P, 230, 0], 3.5, 3.5, 'machine'], ['box', P - 16, P + 16, 0, 2, -16, 16, 'machine']] },
      { start: 'bottom', t: [1.2, 0.5, 1.2, 10], m: { obliques: 1, lats: 0.9, delts: 0.9, abs: 0.6, triceps: 0.4 }, lab: ['Tuck', 'Tuck flag', 'Extend', 'Flag'],
        cue: ['Bring the knees back in.', 'Top hand pulls, bottom hand pushes; the hips up level with the shoulders, knees tucked.', 'Extend the legs out to straight.', 'Body level like a flag: lock the bottom arm, pull with the top one.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, base, { pelvis: [RS.shank + RS.thigh, c], pz: -13, lean: 14 })], [1, Object.assign({}, base, { pelvis: [RS.shank + RS.thigh, c], pz: 0, lean: 0 })]], equip: 'none', track: 'hip', cam: { dx: -92, k: 0.9 }, props: o.cope ? rsProp.mat(-20, 200).concat([['box', -22, 18, 0, 52, -25, 25, 'pad']]) : rsProp.mat(-20, 200) },
    { start: 'bottom', t: [1.5, 0.5, 1.2, 20], m: { obliques: 1, abs: 0.6, glutes: 0.6, delts: 0.5 }, lab: ['Lower', 'Hip down', 'Lift', 'Hold'],
      cue: ['Lower the hip to just above the floor.', 'Elbow under the shoulder, feet stacked.', 'Lift the hips until the body is one straight line.', 'Top hip stacked over the bottom one. Push the floor away; do not sink into the shoulder.'] });
};

RS_MOTIONS['mountain-climber'] = (eq, o) => {
  const pl = _mPlankLine(20), hx = Math.cos(20 * Math.PI / 180) * (RS.shank + RS.thigh + RS.trunk) + 2, arms = { to: [hx, 3, 22], pole: [-1, 0.3, 0.6] };
  const up = { to: [66, 20, 8], pole: [1, -0.4, 0], fdir: -70 }, back = { to: [0, 19, 8], pole: [1, -0.4, 0], fdir: -76 };   // the same pole as the driving knee: two poles blended through each other flipped the knee mid-switch
  if (o.tap) { const st = { to: [0, 19, 14], pole: [1, -0.4, 0], fdir: -76 }, tap = { to: [hx - 6, 54, -14], pole: [0, 1, 0.6] };   // feat 705 — shoulder taps: a high plank, one hand touches the other shoulder
    return _mSpec({ keys: [[0, Object.assign({}, pl, { arms: [tap, arms], legs: st, look: -8 })], [1, Object.assign({}, pl, { arms: [arms, tap], legs: st, look: -8 })]], equip: 'none', noPath: true, cam: { dx: -92, k: 0.9 } },
      { start: 'bottom', t: [0.6, 0.15, 0.6, 0.15], m: { abs: 1, obliques: 0.7, delts: 0.6 }, lab: ['Switch', 'Left tap', 'Switch', 'Right tap'],
        cue: ['Place the hand back and tap with the other.', 'High plank, feet a little wide.', 'Lift one hand and tap the opposite shoulder.', 'Hips stay square; no rocking.'] }); }
  if (o.tuck) return _mSpec({ keys: [[0, Object.assign({}, pl, { arms, legs: back, look: -8 })], [1, Object.assign({}, pl, { arms, legs: Object.assign({}, up, { to: [56, 22, 8] }), look: -8 })]], equip: 'none', track: 'foot', cam: { dx: -92, k: 0.9 } },   // feat 704 — both knees tuck together (feet on a ball, in straps or on sliders)
    { start: 'bottom', t: [1.0, 0.2, 0.8, 0.4], m: { abs: 1, hipFlexors: 0.6, delts: 0.5 }, lab: ['Extend', 'Plank', 'Tuck', 'In'],
      cue: ['Push the feet back out to a straight plank.', 'Plank, shoulders over the hands, feet together.', 'Pull both knees in under the chest at once.', 'Round the back a little at the top; the shoulders stay over the hands.'] });
  if (o.row) { const st = { to: [0, 12, 20], pole: [0, 1, 0.1], fdir: -76 };   // feat 702 — the renegade row: a wide plank on the bells, one hand rows to the ribs
    return _mSpec({ keys: [[0, Object.assign({}, pl, { arms, legs: st, look: -8 })], [1, Object.assign({}, pl, { arms: [{ to: [hx - 26, 36, 20], pole: [-1, 1, 0.4] }, arms], legs: st, look: -8 })]], equip: 'dumbbell', load: 16, uni: true, dbAxis: 'x', cam: { dx: -92, k: 0.9 } },
      { start: 'bottom', t: [1.0, 0.3, 1.0, 0.3], m: { lats: 1, abs: 0.9, obliques: 0.7, delts: 0.5, biceps: 0.4 }, lab: ['Lower', 'Plank', 'Row', 'Top'],
        cue: ['Set the bell down softly.', 'High plank on the bells, feet wide.', 'Row one bell to the ribs; the hips stay square to the floor.', 'Pause; no twisting.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, pl, { arms, legs: [up, back], look: -8 })], [1, Object.assign({}, pl, { arms, legs: [back, up], look: -8 })]], equip: 'none', track: 'foot', cam: { dx: -92, k: 0.9 } },
    { start: 'bottom', t: [0.45, 0.05, 0.45, 0.05], m: { abs: 1, quads: 0.7, delts: 0.6, obliques: 0.5, glutes: 0.4 }, lab: ['Switch', 'Left', 'Switch', 'Right'],
      cue: ['Switch legs: drive the other knee to the chest.', 'Shoulders over the wrists, hips level with the shoulders.', 'Drive the knee forward fast; the hips do not bounce.', 'Light feet, tight middle.'] });
};

RS_MOTIONS['rollout'] = (eq, o) => {
  const legs = { to: [-45, 7, 9], pole: [0.3, -1, 0], fdir: 180 }, sb = !!o.ball;   // feat 677 — knees on the mat
  /* feat 756 — standing: from the feet, a pike out to a near-horizontal body. diag: out on a diagonal, one side and then
     the other. raised: the wheel on a bench, the far end higher. wall: a wall where the wheel stops. bandBack: a band from
     the wheel to a post behind, helping it back. A hold is held out at full length. */
  const rm = { abs: 1, lats: 0.7, obliques: 0.5, delts: 0.4, triceps: 0.4 }, wheel = (g, z) => [['disc', [g[0], g[1] - 2, z], 10, 'z', 'p5', 4], ['cap', [g[0], g[1] - 1, z - 17], [g[0], g[1] - 1, z + 17], 1.3, 1.3, 'steel', 0.4]];
  if (o.standing) { const ft = { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.2] };
    const arc = (deg, tr, wx) => { const r = deg * Math.PI / 180; return { pelvis: [87.6 * Math.cos(r), RS.ankleY + 87.6 * Math.sin(r)], trunk: tr, legs: ft, arms: { to: [wx, 12, 13], pole: [0, 1, 0.3] }, look: tr < 0 ? 16 : -4 }; };   // the hips swing round the feet on straight legs
    return _mSpec({ keys: [[0, arc(10, 10, 201)], [0.25, arc(30, -2.5, 176)], [0.5, arc(50, -15, 150)], [0.75, arc(70, -27.5, 115)], [1, arc(91, -40, 82)]], equip: 'none', cam: { dx: -95, k: 0.62 }, holdAt: 'bottom',
      props: J => rsProp.mat(-40, 220).concat(wheel(J.bar3, 0)) },
      { t: [3.0, 0.4, 2.0, 0.5], m: Object.assign({}, rm, { abs: 1, lats: 0.9 }), lab: ['Roll out', 'Long', 'Pull back', 'Pike'], cue: ['From a pike, roll the wheel out until the body is long and almost level.', 'Straight from the feet to the hands; the back does not sag.', 'Pull it back with the abs and lats, the hips rising into a pike.', 'Hips high, the wheel under the shoulders.'] }); }
  if (o.diag) { const out = z => ({ pelvis: [28, 37], trunk: 8, legs, arms: { to: [128, 12, z], pole: [0, 1, 0.3] }, look: -4, twist: z > 13 ? -10 : 10 }), top = { pelvis: [6, 49], trunk: 20, curl: 0.25, legs, arms: { to: [60, 12, 13], pole: [0, 1, 0.3] }, look: 6 };
    return Object.assign({ zs: 9, keys: [[0, top], [0.5, out(40)], [1, out(-14)]], equip: 'none', cam: { dx: -40 }, view0: 'three', props: J => rsProp.mat(-60, 170).concat(wheel(J.bar3, J.bar3[2] || 0)) },
      _mSeq([['Out', 2.4, 0, 0.5, Object.assign({}, rm, { obliques: 1 }), 'Roll out on a diagonal toward one side.'], ['Back', 1.6, 0.5, 0, rm, 'Pull it back to the middle.'], ['Out', 2.4, 0, 1, Object.assign({}, rm, { obliques: 1 }), 'Now out toward the other side.'], ['Back', 1.6, 1, 0, rm, 'And back.']], [0, 2])); }
  return _mSpec({ keys: sb ? [[0, { pelvis: [26, 44], trunk: 14, legs, arms: { to: [112, 47, 11], pole: [0, -1, 0.4] }, look: -4 }], [1, { pelvis: [8, 51], trunk: 24, curl: 0.2, legs, arms: { to: [74, 47, 11], pole: [0, -1, 0.4] }, look: 6 }]]   // feat 626 — on a stability ball: the hands ride on top of it
    : o.raised ? [[0, { pelvis: [22, 46], trunk: 22, legs, arms: { to: [118, 57, 13], pole: [0, 1, 0.3] }, look: -4 }], [1, { pelvis: [4, 52], trunk: 40, curl: 0.2, legs, arms: { to: [66, 57, 13], pole: [0, 1, 0.3] }, look: 6 }]]   /* feat 756 — the wheel on a bench */
    : [[0, { pelvis: [30, 36], trunk: 8, legs, arms: { to: [136, 12, 13], pole: [0, 1, 0.3] }, look: -4 }], [1, { pelvis: [6, 49], trunk: 20, curl: 0.25, legs, arms: { to: [60, 12, 13], pole: [0, 1, 0.3] }, look: 6 }]], equip: 'none', cam: { dx: -40 }, onBall: sb, holdAt: 'bottom',
    props: (J) => { const g = o.uni ? J.arms[0].grip : J.bar3, z = o.uni ? g[2] : 0, w = o.uni ? 7 : 17;   // feat 716 — one arm: the wheel rolls under the working hand
      const surf = o.raised ? rsProp.bench(50, 140, 45) : [], wl = o.wall ? rsProp.wall(147) : [], band = o.bandBack ? [['cap', [g[0], 10, 0], [-96, 12, 0], 1.3, 1.3, 'loop'], ['cap', [-100, 0, 0], [-100, 30, 0], 3, 3, 'machine']] : [];   /* feat 756 */
      return rsProp.mat(-60, 170).concat(surf, wl, band, sb ? rsProp.swiss([g[0] - 6, 23.5, z], 23.5) : [['disc', [g[0], g[1] - 2, z], 10, 'z', 'p5', 4], ['cap', [g[0], g[1] - 1, z - w], [g[0], g[1] - 1, z + w], 1.3, 1.3, 'steel', 0.4]]); } },
    { t: [3.0, 0.4, 1.8, 0.5], m: { abs: 1, lats: 0.7, obliques: 0.5, delts: 0.4, triceps: 0.4 }, lab: ['Roll out', 'Long', 'Pull back', 'Top'],
      cue: ['Roll out slowly; hips and shoulders travel forward together. Ribs tucked.', 'As far as you can go without the lower back sagging.', 'Pull the wheel back with the lats and abs, not by bending at the hips first.', 'Finish with the back slightly rounded and tight.'] });
};

RS_MOTIONS['dead-bug'] = (eq, o) => {
  const body = { pelvis: [20, 11], trunk: 180, look: 0 }, tab = { f: 180, a: 3, k: 90, hint: [1, 0, 0] };
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: [{ f: 180, a: 4, e: 4 }, { f: 180, a: 4, e: 4 }], legs: [tab, tab] })], [1, Object.assign({}, body, { arms: [{ f: 262, a: 4, e: 4 }, { f: 180, a: 4, e: 4 }], legs: [tab, { f: 100, a: 3, k: 6, hint: [1, 0, 0] }] })]], equip: 'none', noPath: true, props: rsProp.mat(-90, 120) },
    { start: 'bottom', t: [2.5, 0.5, 2.5, 1.0], m: { abs: 1, obliques: 0.6 }, lab: ['Return', 'Tabletop', 'Reach', 'Long'],
      cue: ['Bring the arm and leg back to the start, slowly.', 'Lower back pressed flat into the floor; knees over hips, arms over shoulders.', 'Reach one arm overhead and the opposite leg long. The back does not lift.', 'Hover just off the floor. Breathe out fully.'] });
};

RS_MOTIONS['kneel-crunch'] = (eq, o) => {
  const legs = { to: [-50, 7, 9], pole: [0.3, -1, 0], fdir: 180 }, arms = { f: 160, a: 14, e: 140, local: true, hint: [1, 0, 0] };   // feat 677 — knees on the mat
  if (o.stand) { const st = { to: [0, RS.ankleY, 14], pole: [1, 0.2, 0.3] };   // feat 704 — the standing cable crunch: facing away from the pulley, rope by the ears, curling down
    return _mSpec({ keys: [[0, { pelvis: [-4, RS_HIP - 3], trunk: 86, curl: 0, legs: st, arms, look: 0 }], [1, { pelvis: [-10, RS_HIP - 6], trunk: 64, curl: 0.95, legs: st, arms, look: 20 }]], equip: 'cable', load: 30, lineFrom: [-40, 214, 0], cam: { k: 0.78 },
      props: [['cap', [-56, 0, 0], [-56, 218, 0], 4, 4, 'machine'], ['cap', [-56, 216, 0], [-40, 216, 0], 3, 3, 'machine'], ['ball', [-40, 214, 0], 4, 'steel']] },
      { start: 'bottom', t: [2.2, 0.3, 1.3, 0.8], m: { abs: 1, obliques: 0.4 }, lab: ['Return', 'Tall', 'Crunch', 'Squeeze'],
        cue: ['Uncurl slowly against the cable.', 'Stand facing away from a high pulley, the rope held by the ears.', 'Curl the ribs down toward the hips; the hips stay put.', 'Round hard and breathe out.'] }); }
  return _mSpec({ keys: [[0, { pelvis: [-6, 49], trunk: 82, curl: 0, legs, arms, look: 0 }], [1, { pelvis: [-8, 48], trunk: 62, curl: 0.95, legs, arms, look: 20 }]], equip: 'cable', load: 40, lineFrom: [26, 214, 0], cam: { k: 0.8 },
    props: rsProp.mat(-70, 40).concat([['cap', [44, 0, 0], [44, 218, 0], 4, 4, 'machine'], ['cap', [44, 216, 0], [24, 216, 0], 3, 3, 'machine'], ['ball', [26, 214, 0], 4, 'steel']]) },
    { start: 'bottom', t: [2.2, 0.3, 1.3, 0.8], m: { abs: 1, obliques: 0.4 }, lab: ['Return', 'Tall', 'Crunch', 'Squeeze'],
      cue: ['Uncurl slowly and let the abs stretch.', 'Kneel a step back from the pulley, rope beside the ears, hips still.', 'Curl the ribs down toward the hips. The hips do not sit back.', 'Round hard, breathe out, hold.'] });
};

RS_MOTIONS['machine-crunch'] = (eq, o) => {
  const legs = { to: [38, 14, 14], pole: [0.3, 1, 0.2] }, arms = { f: 150, a: 16, e: 120, local: true, hint: [1, 0, 0] };
  return _mSpec({ keys: [[0, { pelvis: [0, 56], trunk: 98, curl: 0, legs, arms }], [1, { pelvis: [0, 56], trunk: 84, curl: 0.85, legs, arms, look: 14 }]], equip: 'machine', load: 50, track: 'shd',
    props: (J) => rsProp.seat(-14, 18, 50, { h: 50, lean: 6 }).concat([['cap', [J.shd[0] + 12, J.shd[1] - 6, -14], [J.shd[0] + 12, J.shd[1] - 6, 14], 5, 5, 'pad'], ['cap', [-30, 0, 0], [-30, 150, 0], 4, 4, 'machine'], ['box', 30, 50, 4, 10, -18, 18, 'machine']]) },
    { start: 'bottom', t: [2.2, 0.3, 1.3, 0.8], m: { abs: 1, obliques: 0.4 }, lab: ['Return', 'Tall', 'Crunch', 'Squeeze'],
      cue: ['Come back up slowly until the abs are stretched.', 'Sit tall, feet hooked, chest on the pad.', 'Curl the ribs down to the hips; pull with the abs, not the arms.', 'Hold the squeeze, breathe out.'] });
};

RS_MOTIONS['side-bend'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'cable', 'band', 'plate'], 'dumbbell'); const body = _mStand({ zs: 14 });
  if (o.windmill) {   /* feat 700 — the windmill: the weight locked out overhead and the hips pushed toward it, hinging down until the free hand reaches the far foot */
    const up = { to: [0, 66, 4], rel: true, pole: [0, -0.2, 1] }, legs = [{ to: [6, RS.ankleY, 24], pole: [1, 0.1, 0.3] }, { to: [10, RS.ankleY, 24], pole: [1, 0.1, 0.3], toeOut: 40 }];
    /* feat 735 — the hips push back toward the weight and the trunk hinges forward turned toward it (twist -80): the
       shoulder line stands up, the weight arm vertical over the top shoulder, the free hand down the inside of the far
       leg to the shin. A sideways lean could not take the free hand below the hips; it missed the foot by half a metre. */
    return _mSpec({ keys: [[0, Object.assign({}, body, { legs, arms: [up, { to: [0, -66.5, 5], rel: true, pole: [0, -1, 0.3] }] })], [1, Object.assign({}, body, { pelvis: [-16, 84], pz: 12, trunk: 12, twist: -80, look: 0, legs, arms: [up, { to: [-23.7, -54, 28.6], rel: true, pole: [0, -1, 0.3] }] })]], equip: eq === 'plate' ? 'dumbbell' : eq, load: 16, uni: true, kbUp: true, dbAxis: 'x', view0: 'front', cam: { k: 0.76 } },
      { start: 'bottom', t: [2.0, 0.4, 2.0, 0.6], m: { obliques: 1, glutes: 0.7, hams: 0.6, delts: 0.6, abs: 0.6 }, lab: ['Rise', 'Bottom', 'Hinge', 'Top'],
        cue: ['Drive the hips back under you and stand up, the weight still overhead.', 'Free hand at the far foot, eyes on the weight, the arm vertical.', 'Push the hips toward the weight and hinge sideways down the far leg.', 'Stand tall with the weight locked out overhead.'] });
  }
  return _mSpec({ keys: [[0, Object.assign({}, body, { lean: 20, arms: [{ f: 0, a: 14, e: 3 }, { f: 0, a: 30, e: 130, hint: [0, 1, 0.3] }] })], [1, Object.assign({}, body, { lean: -16, arms: [{ f: 0, a: 26, e: 3 }, { f: 0, a: 30, e: 130, hint: [0, 1, 0.3] }] })]], equip: eq === 'plate' ? 'dumbbell' : eq, load: 22, uni: true, dbAxis: 'x', view0: 'front', lineFrom: [0, 8, 70] },
    { start: 'bottom', t: [2.2, 0.4, 1.4, 0.6], m: { obliques: 1, abs: 0.4, erectors: 0.4, forearms: 0.4 }, lab: ['Lower', 'Stretch', 'Bend away', 'Top'],
      cue: ['Slide the weight down the thigh; bend straight to the side, not forward.', 'Feel the opposite side stretch. Hips stay over the feet.', 'Pull back up with the side opposite the weight.', 'A little past upright, then stop.'] });
};

RS_MOTIONS['rotation'] = (eq, o) => {
  eq = _mEq(eq, ['cable', 'band', 'dumbbell', 'kettlebell', 'plate'], 'cable'); const body = _mStand({ zs: 20 }), held = eq === 'dumbbell' || eq === 'kettlebell' || eq === 'plate';
  const hi = o.plane === 'up', mid0 = o.plane === 'mid', a = mid0 ? [36, 126, 36] : hi ? [24, 96, 32] : [24, 156, 38], b = mid0 ? [36, 126, -36] : hi ? [28, 162, -38] : [28, 94, -36];   /* feat 676 — the low end at the knee; feat 774 — mid: level at the chest, and the ends a little in so the far hand reaches across (both ends were out of reach) */
  const both = (x, y, z, p) => [{ to: [x, y, z], pole: p || [0, -1, 0.5] }, { to: [x, y, -z], pole: p || [0, -1, 0.5] }];   // the second arm's targets are mirrored by the rig
  const base = { equip: held ? (eq === 'plate' ? 'plate' : eq) : eq, load: 18, oneDb: true, kbOne: true, dbAxis: 'y', plateR: 14, uni: !held, zs: 20 };
  /* feat 700 — the options the 3D figure ignored. seatFloor: the Russian twist, sat on the floor leaning back, feet up,
     the weight passing side to side. iso: the Pallof press, square to the cable, pressing out and in without turning.
     orbit: the halo, the weight circling the head. */
  if (o.seatFloor) return _mSpec(Object.assign({}, base, { keys: [[0, { pelvis: [0, 14], trunk: 122, look: 10, twist: -34, legs: { to: [44, 22, 12], pole: [0, 1, 0.3] }, arms: both(28, 60, 24) }], [1, { pelvis: [0, 14], trunk: 122, look: 10, twist: 34, legs: { to: [44, 22, 12], pole: [0, 1, 0.3] }, arms: both(30, 60, -18) }]], view0: 'three', props: rsProp.mat(-80, 80), lineFrom: [0, 10, 118] }),
    { start: 'bottom', t: [1.0, 0.2, 1.0, 0.2], m: { obliques: 1, abs: 0.8 }, lab: ['Turn', 'Left', 'Turn', 'Right'],
      cue: ['Turn the other way, the weight passing in front of the belly.', 'Sat leaning back, feet off the floor, back long.', 'Rotate the ribs and touch the weight beside the hip.', 'Shoulders turn, not just the arms.'] });
  if (o.iso) return _mSpec(Object.assign({}, base, { keys: [[0, Object.assign({}, body, { arms: both(14, 124, 2) })], [1, Object.assign({}, body, { arms: both(46, 128, 2) })]], view0: 'front', lineFrom: [0, 124, 118], props: held ? null : [['cap', [0, 0, 122], [0, 206, 122], 4, 4, 'machine']] }),
    { start: 'bottom', t: [1.2, 0.4, 1.2, 3.0], m: { obliques: 1, abs: 0.8, delts: 0.3 }, lab: ['In', 'Chest', 'Press', 'Hold'],
      cue: ['Bring the handle back to the sternum without turning.', 'Side-on to the cable, handle at the chest, square to the front.', 'Press straight out; the cable tries to turn you and you do not let it.', 'Hold with the arms long, hips and shoulders square.'] });
  if (o.orbit) { const R = 20, key = s => { const t = s * 2 * Math.PI, x = 4 + R * Math.cos(t), z = R * Math.sin(t); return [s, Object.assign({}, body, { arms: both(x, 166 - 6 * Math.cos(t), z + 2, [0, -1, 0.5]) })]; };
    return Object.assign(Object.assign({}, base, { keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), view0: 'three', noPath: true, cam: { k: 0.8 } }),
      _mSeq([['Around', 1.0, 0, 0.5, { delts: 0.8, traps: 0.5, abs: 0.6 }, 'Circle the weight close around the head, past one ear and behind.'], ['Back round', 1.0, 0.5, 1, { delts: 0.8, abs: 0.6 }, 'Bring it round the other side to the front. Hips and ribs still.']], [0, 1])); }
  /* feat 774 — punch: the alternating press with a turn, each hand punching forward as the trunk turns into it, a cable to
     each hand from a tower behind; pdrot: a one-arm pulldown from a high pulley finished with the trunk turning to that side;
     lm: the landmine, both hands on the end of the bar, swung in an arc over the top (180) or hip to hip (low); plane 'mid':
     a horizontal turn at chest height, the arms locked out in front (it fell back to the high-to-low chop). */
  const two = (x, y, z, p) => [{ to: [x, y, z + 3], pole: p || [0, -1, 0.5] }, { to: [x, y, -(z - 3)], pole: p || [0, -1, 0.5] }];
  if (o.punch) { const P = (tw, a, b) => Object.assign({}, body, { twist: tw, pelvis: [-2, RS_HIP - 3], arms: [{ to: a, pole: [-0.3, -0.5, 1] }, { to: b, pole: [-0.3, -0.5, 1] }] });
    return _mSpec(Object.assign({}, base, { keys: [[0, P(30, [58, 128, 4], [10, 122, 22])], [1, P(-30, [10, 122, 22], [58, 128, 4])]], uni: false, view0: 'three', lineSplit: true, lineFrom: [-60, 128, 42], props: held ? null : [['cap', [-60, 0, 42], [-60, 206, 42], 4, 4, 'machine'], ['cap', [-60, 0, -42], [-60, 206, -42], 4, 4, 'machine']] }),
      { start: 'bottom', t: [0.6, 0.15, 0.6, 0.15], m: { pecs: 0.8, obliques: 0.9, triceps: 0.6, delts: 0.5 }, lab: ['Punch', 'Left', 'Punch', 'Right'], cue: ['Turn the other way and punch with the other hand.', 'Punch landed: the trunk and back foot turned into it.', 'Drive the hand forward as the hips and ribs turn into it, a punch, not a bench press.', 'The other hand back at the chest, ready.'] }); }
  if (o.pdrot) { const free = { f: 0, a: 8, e: 6 };
    return _mSpec(Object.assign({}, base, { keys: [[0, Object.assign({}, body, { twist: -16, arms: [{ to: [12, 200, 16], pole: [0, -0.4, 1] }, free] })], [1, Object.assign({}, body, { twist: 30, arms: [{ to: [14, 104, 24], pole: [-0.5, -0.5, 1] }, free] })]], uni: true, view0: 'three', lineFrom: [34, 232, 18], props: held ? null : [['cap', [40, 0, 26], [40, 236, 26], 4, 4, 'machine']] }),
      { start: 'bottom', t: [1.6, 0.3, 1.0, 0.5], m: { lats: 1, obliques: 0.8, biceps: 0.4 }, lab: ['Return', 'Reach', 'Pull and turn', 'Finish'], cue: ['Let the arm go back up to the pulley.', 'One hand on the high handle, the arm long.', 'Pull it down to the hip and turn the trunk toward that side as it arrives.', 'Elbow by the ribs, the chest turned.'] }); }
  if (o.lm) { const hi = o.lm === '180', side = (z, tw) => Object.assign({}, body, { twist: tw, pelvis: [-4, RS_HIP - 6], arms: two(hi ? 30 : 24, hi ? 104 : 96, z) }), mid = Object.assign({}, body, { pelvis: [-2, RS_HIP - 2], arms: two(hi ? 34 : 38, hi ? 176 : 114, 0, [0, -0.4, 1]) });
    return Object.assign(Object.assign({}, base, { equip: 'none', gear: 'landmine', keys: [[0, side(-28, 40)], [0.5, mid], [1, side(28, -40)]], uni: false, view0: 'front', noPath: true, cam: { k: 0.78 } }),
      _mSeq([['Arc', 0.9, 0, 1, { obliques: 1, delts: 0.7, abs: 0.7 }, hi ? 'Arc the bar up over the top and down to the other hip, the hips turning with it.' : 'Swing the bar across from hip to hip in a big arc at waist height, pivoting the feet.'], ['Arc back', 0.9, 1, 0, { obliques: 1, delts: 0.7, abs: 0.7 }, 'And back again; brake it, do not let it pull you round.']], [0, 0])); }
  if (o.swing) { const k = (tw, x, y, z, pl) => Object.assign({}, body, { twist: tw, pelvis: [-8, RS_HIP - 8], trunk: 58, arms: both(x, y, z, pl) });   // feat 735 — bent over the ball (58), knees soft: upright, the hands could not reach it   // feat 709 — the golf swing: club up behind, down through the ball, round to the finish
    return Object.assign(Object.assign({}, base, { uni: false, keys: [[0, k(-70, 4, 150, 40)], [0.45, k(-10, 40, 76, 0)], [1, k(70, 4, 150, -40)]], view0: 'front', noPath: true, cam: { k: 0.82 }, lineFrom: [0, 200, 118], props: held ? null : [['cap', [0, 0, 122], [0, 206, 122], 4, 4, 'machine']] }),
      _mSeq([['Backswing', 1.0, 0.45, 0, { obliques: 0.6, delts: 0.5 }, 'Turn the shoulders away, the hands up behind the back shoulder.'], ['Swing', 0.5, 0, 0.45, { obliques: 1, abs: 0.7, glutes: 0.6, lats: 0.5 }, 'Turn the hips first, then the ribs: the hands come down past the front leg.'],
        ['Finish', 0.5, 0.45, 1, { obliques: 0.8, abs: 0.5 }, 'Rotate through to face the target, hands high over the front shoulder.'], ['Reset', 1.0, 1, 0.45, {}, 'Come back to the address.']], [1, 2])); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { twist: -44, pelvis: [-1, mid0 ? RS_HIP - 2 : hi ? RS_HIP - 9.5 : RS_HIP - 1.2], arms: [{ to: a, pole: [0, -1, 0.5] }, o.alt ? { f: -8, a: 12, e: 96 } : { to: [a[0], a[1], -a[2]], pole: [0, -1, 0.5] }] })], [1, Object.assign({}, body, { twist: 44, pelvis: [-1, mid0 ? RS_HIP - 2 : hi ? RS_HIP - 1.2 : RS_HIP - 9.5], arms: [{ to: b, pole: [0, -1, 0.5] }, o.alt ? { f: -8, a: 12, e: 96 } : { to: [b[0], b[1], -b[2]], pole: [0, -1, 0.5] }] })]], alt: !!o.alt,
    equip: held ? (eq === 'plate' ? 'plate' : eq) : eq, load: 18, oneDb: true, kbOne: true, dbAxis: 'y', plateR: 14, uni: !held, view0: 'front', zs: 20, cam: { k: 0.82 }, lineFrom: [0, hi ? 10 : 200, 118],
    props: held ? null : [['cap', [0, 0, 122], [0, 206, 122], 4, 4, 'machine']] },
    { start: 'bottom', t: [2.0, 0.3, 1.1, 0.6], m: { obliques: 1, abs: 0.7, delts: 0.5, glutes: 0.4, lats: 0.3 }, lab: ['Return', 'Loaded', 'Rotate', 'Finish'],
      cue: ['Return along the same diagonal, resisting the pull.', 'Arms long, weight on the side of the load, hips and shoulders turned toward it.', 'Turn the ribs, not the arms: rotate through the trunk and pivot the back foot.', 'Finish across the body with the arms still long. Hips face where the hands point.'] });
};

RS_MOTIONS['lsit'] = (eq, o) => {
  if (o.boat || o.seat) { const L = (x, y) => ({ to: [x, y, 12], pole: [0, 1, 0.2] }), arm = { to: [64, 4, 2.5], rel: true, pole: [0, -1, 0.3] }, tuck = !!o.tuck;   // feat 735 — from the shoulders (the hands were 8 cm out of reach)   // feat 702 — on the floor: boat pose / teaser (a V on the sit bones), the seated tuck
    return _mSpec({ keys: [[0, { pelvis: [0, 12], trunk: tuck ? 120 : 140, look: 6, legs: tuck ? L(52, 10) : L(70, 12), arms: arm }], [1, { pelvis: [0, 12], trunk: 124, look: 10, legs: tuck ? L(34, 40) : L(58, 66), arms: arm }]], equip: 'none', props: rsProp.mat(-80, 80), cam: { k: 0.86 } },
      { start: 'bottom', t: [1.6, 0.4, 1.4, tuck ? 0.5 : 5], m: { abs: 1, hipFlexors: 0.8, quads: 0.4 }, lab: ['Lower', 'Seated', tuck ? 'Tuck' : 'Lift', 'Hold'],
        cue: ['Lower the legs without letting the feet touch.', 'Sit on the floor, leaning back a little, chest lifted.', tuck ? 'Draw the knees in toward the chest.' : 'Lift straight legs into a V, balancing on the sit bones.', 'Arms reach forward, back long; breathe.'] }); }
  const hy = 100, sy = hy + Math.sqrt(RS.arm ** 2 - 36), body = { pelvis: [0, sy - RS.trunk], trunk: 90, arms: { to: [2, hy, 25.5], pole: [-1, 0, 0.3] } };
  const top = o.tuck ? { f: 112, a: 2, k: 120 } : o.v ? { f: 138, a: 2, k: 2 } : { f: 90, a: 2, k: 2 };   // feat 706 — tuck: the knees drawn in; v: the legs past level toward the face
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: { f: 6, a: 2, k: 4 } })], [1, Object.assign({}, body, { pelvis: [o.v ? -8 : -3, sy - RS.trunk + 1], trunk: o.v ? 100 : 90, legs: top, curl: o.v ? 0.35 : 0.15 })]], equip: 'none', track: 'foot', cam: { k: 0.86 },
    props: [1, -1].reduce((a, sd) => a.concat([['cap', [-22, 97, sd * 25.5], [26, 97, sd * 25.5], 2.2, 2.2, 'steel'], ['cap', [-20, 0, sd * 25.5], [-20, 97, sd * 25.5], 2.6, 2.6, 'machine'], ['cap', [24, 0, sd * 25.5], [24, 97, sd * 25.5], 2.6, 2.6, 'machine']]), []) },
    { start: 'bottom', t: [2.0, 0.5, 1.5, 10], m: { abs: 1, quads: 0.8, triceps: 0.6, delts: 0.5, lats: 0.4 }, lab: ['Lower', 'Support', 'Lift', 'Hold'],
      cue: ['Lower the legs slowly; stay tall on the arms.', 'Lock the elbows and push the shoulders down away from the ears.', 'Lift straight legs to hip height.', 'Hold: toes pointed, knees locked, chest proud. Keep pushing the bars down.'] });
};

RS_MOTIONS['prone-ext'] = (eq, o) => {
  const body = { pelvis: [-20, 11] }, flat = { f: -90, a: 4, k: 2 };
  /* feat 713 — face down, five ways. ball: draped over a stability ball, feet on the floor (cobra sweep, Y raise, or one arm
     and the other leg). cobra: the hands under the shoulders press the chest up, hips down. bow: the hands hold the ankles and
     the legs kick back into them. angel: the arms sweep from the hips round to overhead, hovering. superman: arms and legs lift
     together. None of these: the chest lifts, the legs held down (the partner-anchored floor back extension). */
  if (o.ball) { const R = 30, b = { pelvis: [-16, 2 * R + 8] }, ft = { to: [-74, RS.ankleY, 16], pole: [0, -1, 0.3], fdir: -76 }, up = { to: [-102, 2 * R + 12, 10], pole: [0, -1, 0.3], fdir: -20 };
    const hang = { to: [50, 3, 20], pole: [-1, 0.4, 0.4] }, top = o.superman ? { trunk: -14, legs: [ft, up], arms: [{ to: [100, 64, 18], pole: [0, -1, 0.3] }, hang] }
      : o.ytw ? { trunk: -6, legs: ft, arms: { to: [94, 96, 36], pole: [0, -1, 0.3] } } : { trunk: 0, legs: ft, arms: { to: [-10, 74, 26], pole: [0, 1, 0.3] } };
    return _mSpec({ keys: [[0, Object.assign({}, b, { trunk: -34, curl: 0, legs: o.superman ? [ft, ft] : ft, arms: o.superman ? [hang, hang] : hang, look: 0 })], [1, Object.assign({}, b, top, { curl: -0.2, look: -8 })]], equip: 'none', onBall: true, noPath: true, cam: { dx: 4 }, props: rsProp.swiss([-8, R, 0], R) },
      { start: 'bottom', t: [1.8, 0.4, 1.2, 1.2], m: o.superman ? { erectors: 1, glutes: 0.8, delts: 0.4, abs: 0.4 } : { traps: 1, rhomboids: 0.8, delts: 0.6, erectors: 0.5 }, lab: ['Lower', 'Draped', 'Lift', 'Hold'],
        cue: ['Lower back over the ball with control.', 'Face down over the ball, feet wide on the floor, arms hanging.',
          o.superman ? 'Lift one arm and the other leg to level with the body.' : o.ytw ? 'Raise the arms overhead into a Y, thumbs up.' : 'Lift the chest and sweep the arms back by the hips, thumbs up.',
          'Squeeze the shoulder blades down and hold; the ball does not roll.'] }); }
  if (o.cobra) { const h = { to: [24, 2, 22], pole: [-1, 1, 0.3] };
    return _mSpec({ keys: [[0, Object.assign({}, body, { trunk: 0, curl: 0, arms: h, legs: flat, look: 0 })], [1, Object.assign({}, body, { trunk: 30, curl: -0.5, arms: h, legs: flat, look: -12 })]], equip: 'none', track: 'head', cam: { dx: 4 }, props: rsProp.mat(-120, 110) },
      { start: 'bottom', t: [2.0, 0.6, 2.0, 2.0], m: { erectors: 0.8, abs: 0.4, hipFlexors: 0.4, triceps: 0.3 }, lab: ['Lower', 'Floor', 'Press up', 'Hold'],
        cue: ['Lower the chest back down slowly.', 'Face down, hands under the shoulders, legs long, tops of the feet down.', 'Press the chest up and forward; the hips stay on the floor.', 'Shoulders down from the ears, breathe into the front of the body.'] }); }
  if (o.bow) { const lg = (x, y, pl) => ({ to: [x, y, 9], pole: pl, fdir: 60 }), hd = (x, y) => ({ to: [x, y, 12], pole: [0, 1, 0.3] });
    return _mSpec({ keys: [[0, Object.assign({}, body, { trunk: 16, curl: -0.2, arms: hd(-32, 41), legs: lg(-36, 38, [0, -1, 0.2]), look: 0 })], [1, Object.assign({}, body, { trunk: 30, curl: -0.6, arms: hd(-38, 60), legs: lg(-42, 57, [-1, -0.6, 0.2]), look: -14 })]], equip: 'none', track: 'head', cam: { dx: 4 }, props: rsProp.mat(-120, 110) },
      { start: 'bottom', t: [2.0, 0.6, 2.0, 3.0], m: { erectors: 1, glutes: 0.7, quads: 0.5, delts: 0.4, pecs: 0.3 }, lab: ['Release', 'Hold the ankles', 'Kick', 'Bow'],
        cue: ['Lower the chest and knees, still holding the ankles.', 'Face down, knees bent, the hands holding the ankles.', 'Kick the feet back into the hands: the chest and the thighs lift together.', 'Hold the bow and breathe; knees no wider than the hips.'] }); }
  if (o.angel) { const b = Object.assign({}, body, { trunk: 4, curl: -0.3, legs: flat, look: -4 }), hd = (x, z) => ({ to: [x, 15, z], pole: [0, 1, 0] }), k = (s, x, z) => [s, Object.assign({}, b, { arms: hd(x, z) })];
    return Object.assign({ keys: [k(0, -32, 34), k(0.25, -15, 65), k(0.5, 30, 83), k(0.75, 75, 65), k(1, 92, 34)], equip: 'none', noPath: true, cam: { dx: 4 }, view0: 'three', props: rsProp.mat(-120, 110) },
      _mSeq([['Sweep up', 1.6, 0, 1, { traps: 0.9, rhomboids: 0.7, delts: 0.7, erectors: 0.5 }, 'Arms hovering, sweep them out wide and round to overhead.'], ['Sweep down', 1.6, 1, 0, { traps: 0.9, rhomboids: 0.7, delts: 0.6, erectors: 0.5 }, 'Sweep them back round to the hips, still off the floor.']], [0, 1])); }
  const lift = o.superman ? { f: -102, a: 5, k: 4 } : flat;
  if (o.rock) { const A = Object.assign({}, body, { trunk: 2, curl: -0.42, arms: { f: 172, a: 30, e: 10, local: true }, legs: lift, look: -6, tiltP: [-10, 0] });   // feat 718 — the arch rock
    return _mSpec({ keys: [[0, Object.assign({}, A, { tilt: 10 })], [1, Object.assign({}, A, { tilt: -10 })]], equip: 'none', noPath: true, cam: { dx: 4 }, props: rsProp.mat(-120, 110) },
      { start: 'bottom', t: [0.6, 0.1, 0.6, 0.1], m: { erectors: 1, glutes: 0.8, traps: 0.5, delts: 0.4 }, lab: ['Rock forward', 'Chest', 'Rock back', 'Thighs'],
        cue: ['Rock forward onto the chest; the arch holds.', 'Superman arch: arms long overhead, legs lifted, squeeze the glutes.', 'Rock back onto the thighs.', 'Rock like a rocking chair; no bending to make it move.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { trunk: 0, curl: 0, arms: { f: 178, a: 22, e: 6, local: true }, legs: flat, look: 0 })], [1, Object.assign({}, body, { trunk: 2, curl: -0.42, arms: { f: 172, a: 30, e: 10, local: true }, legs: lift, look: -6 })]], equip: 'none', track: 'head', cam: { dx: 4 }, props: rsProp.mat(-120, 110) },
    { start: 'bottom', t: [2.0, 0.4, 1.4, 1.5], m: { erectors: 1, glutes: 0.8, traps: 0.7, delts: 0.5, hams: 0.4 }, lab: ['Lower', 'Floor', 'Lift', 'Hold'],
      cue: ['Lower with control; forehead back to the floor.', 'Face down, arms in a Y, neck long.', 'Lift the chest, arms and thighs together. Reach long rather than high.', 'Squeeze the glutes and the upper back. Eyes on the floor.'] });
};

RS_MOTIONS['side-lying'] = (eq, o) => {
  const c = 20, base = { pelvis: [10, c], trunk: 178, roll: 90, rollC: c, look: 0, arms: [{ f: 178, a: 0, e: 60, local: true, hint: [0, 1, 0] }, { f: 20, a: 8, e: 70, local: true }] };
  const bent = (a) => ({ f: 50, a, k: 88, hint: [-1, -0.4, 0] });
  if (o.arm) return _mSpec({ keys: [[0, Object.assign({}, base, { legs: [bent(2), bent(4)], arms: [base.arms[0], { f: 70, a: 6, e: 6, local: true }] })], [1, Object.assign({}, base, { legs: [bent(2), bent(4)], arms: [base.arms[0], { f: 70, a: 92, e: 6, local: true }] })]], equip: 'dumbbell', load: 4, uni: false, noPath: true, props: rsProp.mat(-90, 110) },   // feat 704 — on the side, the legs still: the top arm lifts toward the ceiling
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.6], m: { delts: 1, traps: 0.4, rotators: 0.6 }, lab: ['Lower', 'Down', 'Raise', 'Top'],
      cue: ['Lower the arm slowly, under control.', 'Lie on the side, head on the bottom arm, hips stacked.', 'Raise the top arm toward the ceiling with the back of the shoulder.', 'Pause at the top; the body does not roll back.'] });
  const band = J => J.legs.map(l => (J.xf || (q => q))(_rv.add(l.knee, _rv.mul(_rv.sub(l.hip, l.knee), 0.12))));   // feat 709 — clam: a mini band round the thighs just above the knees
  return _mSpec({ keys: [[0, Object.assign({}, base, { legs: [bent(2), bent(4)] })], [1, Object.assign({}, base, { legs: [bent(2), bent(44)] })]], equip: 'none', noPath: true, props: o.clam ? J => { const b = band(J); return rsProp.mat(-90, 110).concat([['cap', b[0], b[1], 1.1, 1.1, 'band', 0.2]]); } : rsProp.mat(-90, 110) },
    { start: 'bottom', t: [2.0, 0.2, 1.2, 1.0], m: { glutes: 1, obliques: 0.3 }, lab: ['Lower', 'Closed', 'Open', 'Hold'],
      cue: ['Close slowly; do not let the knee drop.', 'On the side, hips stacked, knees bent, heels together.', 'Lift the top knee like a clamshell. Feet stay touching, pelvis does not roll back.', 'Hold at the top; feel it in the side of the hip.'] });
};

RS_MOTIONS['down-dog'] = (eq, o) => {
  const legs = { to: [-42, 13, 10], pole: [1, 0.2, 0.2], fdir: -32 }, arms = (p) => ({ to: [70, 3, 24], pole: p });
  /* feat 700 — press is the pike push-up (what this used to be for everyone). pike: from a plank the hips lift to a pike
     (inchworms, sun salutations, pikes on a ball, sliders or straps). With neither: downward dog, held, breathing. */
  if (o.pike) return _mSpec({ keys: [[0, { pelvis: [19, 47], trunk: 26, legs: { to: [-60, 9, 10], pole: [0, 1, 0.2], fdir: -60 }, arms: arms([-0.2, 0.4, 1]), look: -8 }], [1, { pelvis: [6, 80], trunk: -66, legs, arms: arms([-0.2, 0.4, 1]), look: 0 }]], equip: 'none', track: 'hip', cam: { dx: -10 } },
    { start: 'bottom', t: [1.6, 0.4, 1.6, 0.6], m: { abs: 0.9, delts: 0.7, hams: 0.6 }, lab: ['Lower', 'Plank', 'Pike', 'Top'],
      cue: ['Let the hips come back down to a straight plank.', 'Plank: hands under the shoulders, body in a line.', 'Lift the hips high, the legs straight, into a pike.', 'Hips over the shoulders, then lower with control.'] });
  if (!o.press) return _mSpec({ keys: [[0, { pelvis: [6, 76], trunk: -66, legs, arms: arms([-0.2, 0.4, 1]), look: 0 }], [1, { pelvis: [2, 80], trunk: -62, legs, arms: arms([-0.2, 0.4, 1]), look: 0 }]], equip: 'none', noPath: true, cam: { dx: -10 } },
    { start: 'bottom', t: [3.0, 2.0, 3.0, 2.0], m: { hams: 0.6, calves: 0.6, delts: 0.5, lats: 0.4 }, lab: ['Ease', 'Dog', 'Lengthen', 'Hold'],
      cue: ['Ease the knees a little and breathe out.', 'Hands and feet down, hips high: an upside-down V.', 'Push the floor away and send the hips up and back; heels toward the floor.', 'Hold and breathe, the head between the arms.'] });
  return _mSpec({ keys: [[0, { pelvis: [6, 76], trunk: -66, legs, arms: arms([-0.2, 0.4, 1]), look: 0 }], [1, { pelvis: [-8, 88], trunk: -52, legs, arms: arms([-0.2, 0.4, 1]), look: 0 }]], equip: 'none', track: 'head', cam: { dx: -10 } },
    { t: [2.2, 0.3, 1.4, 0.5], m: { delts: 1, triceps: 0.8, traps: 0.5, pecs: 0.4, abs: 0.4 }, lab: ['Lower', 'Bottom', 'Press', 'Top'],
      cue: ['Bend the elbows and lower the crown of the head toward the floor in front of the hands.', 'Head, hands and feet make a tripod shape; elbows about 45° out.', 'Press the floor away and push the hips back up and high.', 'Arms straight, head between the arms, hips high.'] });
};

// ================= batch 5: pulls on cables and machines, dips, gymnastics holds =================
const _mShd = (pel, t) => [pel[0] + RS.trunk * Math.cos(t * Math.PI / 180), pel[1] + RS.trunk * Math.sin(t * Math.PI / 180)];

RS_MOTIONS['seated-row'] = (eq, o) => {
  const legs = { to: [62, 24, 14], pole: [0, 1, 0.3], fdir: 62 };
  /* feat 751 — what is on the cable. vbar: the close V-bar, its two handles joined in front. wide: a long bar, the hands
     wide and the elbows out. dual: a handle on each of two cables. dh: one D-handle or stirrup, one arm working while the
     other rests on the thigh, the trunk turning with the reach. spider: a multi-grip bar. rot: two handles spinning on a
     carabiner. low: the pulley at the floor. */
  const py = o.low ? 14 : 46;
  let A0 = { to: [61, -16, -9], rel: true, pole: [0, -1, 0.4] }, A1 = { to: [13, -33, 1], rel: true, pole: [-1, -0.3, 0.5] }, tw = [0, 0];
  if (o.wide) { A0 = { to: [60, -14, 12], rel: true, pole: [0, -1, 0.6] }; A1 = { to: [12, -24, 14], rel: true, pole: [-0.5, 0.4, 1] }; }
  if (o.dual || o.rot || o.spider) { A0 = { to: [60, -16, -2], rel: true, pole: [0, -1, 0.4] }; A1 = { to: [13, -32, 4], rel: true, pole: [-1, -0.3, 0.5] }; }
  if (o.dh) { const rest = { to: [40, -44, 2], rel: true, pole: [0, -1, 0.3] }; A0 = [{ to: [62, -16, -12], rel: true, pole: [0, -1, 0.4] }, rest]; A1 = [{ to: [8, -30, 4], rel: true, pole: [-1, -0.2, 0.5] }, rest]; tw = [16, -10]; }
  const base = [['box', -18, 26, 24, 30, -15, 15, 'pad'], ['cap', [4, 0, 0], [4, 24, 0], 3, 3, 'machine'], ['box', 66, 74, 6, 44, -22, 22, 'machine'], ['cap', [108, 0, 0], [108, 60, 0], 4, 4, 'machine']].concat(o.dual ? [['cap', [106, py, -28], [106, py, 28], 2.4, 2.4, 'machine'], ['ball', [104, py, 24], 4, 'steel'], ['ball', [104, py, -24], 4, 'steel']] : [['ball', [104, py, 0], 4, 'steel']]);
  const kit = J => { const out = [], g0 = J.arms[0].grip, g1 = J.arms[1].grip, mid = [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, 0];
    if (o.vbar) { const ap = [mid[0] + 12, mid[1], 0]; [g0, g1].forEach(g => out.push(['cap', [g[0] - 5, g[1], g[2]], [g[0] + 5, g[1], g[2]], 1.4, 1.4, 'steel'], ['cap', [g[0] + 5, g[1], g[2]], ap, 1.2, 1.2, 'steel'])); }
    if (o.spider) [g0, g1].forEach((g, i) => out.push(['cap', [g[0], g[1] - 5, g[2]], [g[0], g[1] + 5, g[2]], 1.3, 1.3, 'steel'], ['cap', g, [g[0] - 3, g[1] + 6, g[2] + (i ? -10 : 10)], 1.3, 1.3, 'steel']));
    if (o.dh) out.push(['cap', [g0[0], g0[1] - 5, g0[2]], [g0[0], g0[1] + 5, g0[2]], 1.4, 1.4, 'iron'], ['disc', [g0[0] + 6, g0[1], g0[2]], 4, 'z', 'iron', 1.2]);
    if (o.rot) { const k = [mid[0] + 14, mid[1], 0]; out.push(['cap', k, [104, py, 0], 0.7, 0.7, 'cable'], ['ball', k, 1.8, 'steel']); [g0, g1].forEach(g => out.push(['cap', k, g, 1.0, 1.0, 'canvas'], ['cap', [g[0], g[1] - 5, g[2]], [g[0], g[1] + 5, g[2]], 1.6, 1.6, 'iron'])); }
    return base.concat(out); };
  return _mSpec({ keys: [[0, { pelvis: [0, 36], trunk: 82, legs, arms: A0, look: -4, twist: tw[0] }], [1, { pelvis: [0, 36], trunk: 96, legs, arms: A1, look: -4, twist: tw[1] }]], equip: o.rot ? 'none' : eq === 'band' ? 'band' : 'cable', load: 55, lineFrom: [104, py, o.dual ? 24 : 0],   // feat 708 — low: the pulley at the floor, the cable rising to the hands
    lineSplit: !!o.dual, uni: !!o.dh, noPath: !!o.dh, props: (o.vbar || o.spider || o.dh || o.rot) ? kit : base },
    { start: 'bottom', t: [2.0, 0.3, 1.1, 0.7], m: { lats: 1, traps: 0.85, biceps: 0.7, delts: 0.5, erectors: 0.5, forearms: 0.5 }, lab: ['Return', 'Reach', 'Pull', 'Squeeze'],
      cue: ['Let the handle go forward slowly; the blades spread, the back stays long.', 'Sit tall with soft knees. Reach without rounding the lower back.', 'Pull the handle to the navel: elbows brush the ribs and travel straight back.', 'Chest proud, blades squeezed. Only a slight lean back.'] });
};

RS_MOTIONS['machine-row'] = (eq, o) => {
  const body = Object.assign(_mSeat(88), { look: 0 });
  const pad = J => { const d = o.rock ? rsTrunkDeg(J) - 88 : 0; return ['cap', rsTurn([15, 62, 0], J.hip, d), rsTurn([15, 124, 0], J.hip, d), 5.5, 5.5, 'pad']; };   // rock: the chest pad pivots back with the seat
  /* feat 751 — hgrip: 'wide' (the outer handles, palms down, elbows out), 'neutral' (the inner handles, elbows in), 'sup'
     (palms up, elbows tight, pulled lower); cycle: one set run through neutral, supinated and wide. iso: 'plate' (a plate
     on a horn at each lever's end) or 'mts' (a weight stack each side). high: the handles start up in front and pull
     down and back. low: they start low and forward and finish by the hips. */
  const GR = { wide: [[60, -10, 12], [8, -14, 14], [-0.6, 0.3, 1]], neutral: [[60, -10, -4], [10, -18, -2], [-1, -0.3, 0.3]], sup: [[60, -14, -2], [8, -26, 0], [-1, -0.5, 0.2]] }, gr = GR[o.hgrip];
  const aR = gr ? { to: gr[0], rel: true, pole: [0, -1, 0.5] } : o.high ? { to: [40, 46, 6], rel: true, pole: [0, -1, 0.6] } : o.low ? { to: [50, -40, 2], rel: true, pole: [0, -1, 0.4] } : { to: [60, -10, -2], rel: true, pole: [0, -1, 0.5] };
  const aP = gr ? { to: gr[1], rel: true, pole: gr[2] } : o.high ? { to: [6, -6, 8], rel: true, pole: [-1, -0.6, 0.6] } : o.low ? { to: [-2, -40, 8], rel: true, pole: [-1, 0.2, 0.4] } : { to: [10, -18, 5], rel: true, pole: [-1, -0.2, 0.6] };
  const mprops = J => { const out = rsProp.seat(-14, 18, 50).concat([pad(J), ['cap', [20, 0, 0], [20, 128, 0], 3, 3, 'machine'], ['cap', [74, 0, 0], [74, 170, 0], 4, 4, 'machine']]);
    J.arms.forEach((a, i) => { const pv = [74, 168, (i ? -1 : 1) * 20], g = [a.grip[0], a.grip[1] + 6, a.grip[2]]; out.push(['cap', pv, g, 1.9, 1.9, 'machine']);
      if (o.iso === 'plate') { const d = _rv.norm(_rv.sub(g, pv)), e = _rv.add(g, _rv.mul(d, 16)); out.push(['cap', g, e, 1.9, 1.9, 'machine'], ['disc', e, 16, 'z', 'p20', 4]); } });
    if (o.iso === 'mts') [1, -1].forEach(sd => out.push(['box', 82, 98, 0, 150, sd > 0 ? 14 : -30, sd > 0 ? 30 : -14, 'machine']));
    return out; };
  if (o.cycle) { const R = k => ({ to: GR[k][0], rel: true, pole: [0, -1, 0.5] }), Pl = k => ({ to: GR[k][1], rel: true, pole: GR[k][2] }), K = (a, tr) => Object.assign({}, body, { arms: a }, tr ? { trunk: tr } : {}), mm = { lats: 1, traps: 0.8, biceps: 0.7, delts: 0.5, forearms: 0.5 };
    return Object.assign({ keys: [[0, K(R('neutral'))], [0.17, K(Pl('neutral'))], [0.33, K(R('sup'))], [0.5, K(Pl('sup'))], [0.67, K(R('wide'))], [0.83, K(Pl('wide'))], [1, K(R('neutral'))]], equip: 'machine', load: 60, noPath: true, props: mprops },
      _mSeq([['Neutral', 1.1, 0, 0.17, mm, 'Neutral handles first: row until no more will come.'], ['Switch', 1.4, 0.17, 0.33, { lats: 0.4 }, 'Straight to the palms-up handles, the same weight.'], ['Palms up', 1.1, 0.33, 0.5, Object.assign({}, mm, { biceps: 1 }), 'Row with the elbows tight to the sides.'],
        ['Switch', 1.4, 0.5, 0.67, { lats: 0.4 }, 'Now the wide handles, palms down.'], ['Wide', 1.1, 0.67, 0.83, Object.assign({}, mm, { delts: 0.9, traps: 1 }), 'Elbows out: the upper back finishes the set.'], ['Release', 1.4, 0.83, 1, { lats: 0.3 }, 'Let go and back to the first handles for the next set.']], [0, 2, 4])); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: aR })], [1, Object.assign({}, body, o.rock ? { trunk: 102 } : {}, { arms: aP })]], equip: 'machine', load: 60,
    props: mprops },
    { start: 'bottom', t: [2.0, 0.3, 1.1, 0.7], m: { lats: 1, traps: 0.85, biceps: 0.7, delts: 0.5, forearms: 0.5 }, lab: ['Return', 'Reach', 'Pull', 'Squeeze'],
      cue: ['Let the handles go forward until the arms are long.', 'Chest on the pad, seat set so the handles are level with the lower ribs.', 'Drive the elbows back; pull with the back, hands are just hooks.', 'Squeeze the shoulder blades together and pause. Chest stays on the pad.'] });
};

RS_MOTIONS['machine-curl'] = (eq, o) => {
  const body = Object.assign(_mSeat(80), { look: 6 });
  /* feat 755 — rock: the Roc-It seat rocks back with the curl. stacks: a weight stack each side (each arm its own). */
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 52, a: 3, e: 12, hint: [0, 1, 0] } })], [1, Object.assign({}, body, o.rock ? { trunk: 94, look: 0 } : {}, { arms: { f: o.rock ? 62 : 52, a: 3, e: 128, hint: [0, 1, 0] } })]], equip: eq === 'barbell' || eq === 'dumbbell' ? eq : 'machine', load: _mLoad(eq, [10], 12) || 30, smallPlates: true, dbAxis: 'z',
    props: (J) => { const sh = J.shd, g0 = J.arms[0].grip, g1 = J.arms[1].grip; return rsProp.seat(-14, 18, 50).concat([['cap', [sh[0] + 8, sh[1] - 12, 0], [sh[0] + 36, sh[1] - 44, 0], 6, 6, 'pad'], ['cap', [sh[0] + 8, sh[1] - 12, 12], [sh[0] + 36, sh[1] - 44, 12], 5.5, 5.5, 'pad'], ['cap', [sh[0] + 8, sh[1] - 12, -12], [sh[0] + 36, sh[1] - 44, -12], 5.5, 5.5, 'pad'], ['cap', [sh[0] + 30, 0, 0], [sh[0] + 30, sh[1] - 44, 0], 3, 3, 'machine']], eq === 'barbell' || eq === 'dumbbell' ? [] : [['cap', g0, g1, 1.4, 1.4, 'steel', 0.5]], o.stacks ? [1, -1].map(sd => ['box', sh[0] + 58, sh[0] + 74, 0, 140, sd > 0 ? 14 : -30, sd > 0 ? 30 : -14, 'machine']) : []); } },   /* feat 755 — stacks */
    { start: 'bottom', t: [2.6, 0.3, 1.2, 0.7], m: { biceps: 1, forearms: 0.6 }, lab: ['Lower', 'Stretch', 'Curl', 'Squeeze'],
      cue: ['Lower slowly until the arms are almost straight. Do not relax at the bottom.', 'Armpits on the top of the pad, whole upper arm resting on it.', 'Curl without lifting the elbows off the pad.', 'Squeeze the biceps; wrists stay straight.'] });
};

RS_MOTIONS['machine-triceps'] = (eq, o) => {
  const body = Object.assign(_mSeat(82), { look: 6 });
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 50, a: 3, e: 128, hint: [0, 1, 0] } })], [1, Object.assign({}, body, { arms: { f: 50, a: 3, e: 8, hint: [0, 1, 0] } })]], equip: 'machine', load: 35,
    props: (J) => { const sh = J.shd; return rsProp.seat(-14, 18, 50, { h: 44 }).concat([['cap', [sh[0] + 8, sh[1] - 12, 0], [sh[0] + 34, sh[1] - 42, 0], 6, 6, 'pad'], ['cap', [sh[0] + 30, 0, 0], [sh[0] + 30, sh[1] - 42, 0], 3, 3, 'machine'], ['cap', J.arms[0].grip, J.arms[1].grip, 1.4, 1.4, 'steel', 0.5]]); } },
    { start: 'bottom', t: [2.2, 0.3, 1.1, 0.7], m: { triceps: 1 }, lab: ['Return', 'Bent', 'Extend', 'Lockout'],
      cue: ['Let the handles come back up slowly.', 'Upper arms flat on the pad, elbows in line with the pivot.', 'Press down by straightening the elbows; the shoulders do not roll forward.', 'Lock out and squeeze.'] });
};

RS_MOTIONS['machine-pullover'] = (eq, o) => {
  const body = Object.assign(_mSeat(96), { look: 0 });
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: { f: 196, a: 6, e: 84, local: true, hint: [0, 1, 0] } })], [0.5, Object.assign({}, body, { arms: { f: 116, a: 6, e: 84, local: true, hint: [0, 1, 0] } })], [1, Object.assign({}, body, { arms: { f: 36, a: 6, e: 84, local: true, hint: [1, 0, 0] } })]], equip: 'machine', load: 50, cam: { k: 0.86 },
    props: (J) => rsProp.seat(-14, 18, 50, { h: 66, lean: 4 }).concat([['cap', [-30, 0, 0], [-30, 150, 0], 4, 4, 'machine'], ['cap', J.arms[0].el, J.arms[1].el, 4.5, 4.5, 'pad', 0.3], ['cap', [J.shd[0], J.shd[1], 30], J.arms[0].el, 1.9, 1.9, 'machine'], ['cap', [J.shd[0], J.shd[1], -30], J.arms[1].el, 1.9, 1.9, 'machine']]) },
    { start: 'bottom', t: [2.4, 0.4, 1.3, 0.7], m: { lats: 1, pecs: 0.4, triceps: 0.4, abs: 0.4 }, lab: ['Return', 'Stretch', 'Pull over', 'Squeeze'],
      cue: ['Let the elbows travel back up and behind the head, slowly.', 'Seat belt on, elbows on the pads, a deep stretch through the lats.', 'Drive the elbows down in an arc with the lats; hands stay relaxed.', 'Elbows at the ribs. Squeeze.'] });
};

RS_MOTIONS['pullover'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell', 'cable'], 'dumbbell'); const body = _mSupine(45), sh = _mShd([20, 51], 177), arms = { grip: 5, pole: [0, 1, 0.5] };
  return _mSpec({ keys: [[0, Object.assign({}, body, { bar: [sh[0] - 62, sh[1] + 2], arms })], [0.5, Object.assign({}, body, { bar: [sh[0] - 44, sh[1] + 46], arms })], [1, Object.assign({}, body, { bar: [sh[0] - 3, sh[1] + 64], arms })]], equip: eq === 'cable' ? 'dumbbell' : eq, load: _mLoad(eq, [10], 22) || 22, smallPlates: true, oneDb: true, dbAxis: 'x', kbOne: true,
    props: rsProp.bench(sh[0] - 22, 38, 45), cam: { dx: 16 } },
    { start: 'bottom', t: [2.6, 0.4, 1.4, 0.5], m: { lats: 1, pecs: 0.7, triceps: 0.4, abs: 0.4 }, lab: ['Lower', 'Stretch', 'Pull over', 'Top'],
      cue: ['Lower the weight back over the head in an arc; elbows stay softly bent.', 'Ribs down: feel the stretch in the lats and chest, not the lower back.', 'Pull the arms back over the chest with the elbow angle unchanged.', 'Stop over the face, not the belly, to keep the tension.'] });
};

RS_MOTIONS['inverted-row'] = (eq, o) => {
  const H = [138.5, 6], L = RS.shank + RS.thigh, pose = (th) => { const r = th * Math.PI / 180; return { pelvis: [H[0] - L * Math.cos(r), H[1] + L * Math.sin(r)], trunk: 180 - th, legs: { to: [H[0], 8, 8], pole: [0, 1, 0], fdir: 62 }, bar: [14, 92], look: 6 }; };
  return _mSpec({ keys: [[0, Object.assign(pose(9), { arms: { grip: 28, pole: [0.2, -1, 0.9] } })], [1, Object.assign(pose(32.6), { arms: { grip: 28, pole: [0.4, -1, 0.9] } })]], equip: 'none', track: 'shd', cam: { dx: -84, k: 0.9 }, props: rsProp.highbar(14, 92, 60) },
    { start: 'bottom', t: [2.0, 0.3, 1.1, 0.6], m: { lats: 1, traps: 0.9, biceps: 0.7, delts: 0.5, abs: 0.5, glutes: 0.4 }, lab: ['Lower', 'Hang', 'Pull', 'Chest to bar'],
      cue: ['Lower as one plank until the arms are straight.', 'Heels on the floor, body straight, glutes squeezed.', 'Pull the chest to the bar; elbows back, blades together. The hips do not sag.', 'Touch the bar with the chest and pause.'] });
};

/* feat 708 — the assisted pull-up / dip machine: a pad under the knees on a post, riding up and down with them */
function rsAssistPad(J) { const k = J.legs.map(l => l.knee), x = (k[0][0] + k[1][0]) / 2, y = Math.min(k[0][1], k[1][1]) - 5;
  return [['box', x - 26, x + 12, y - 5, y, -20, 20, 'pad'], ['cap', [x - 7, 0, 0], [x - 7, y - 5, 0], 3.2, 3.2, 'machine']]; }
RS_MOTIONS['dips'] = (eq, o) => {
  if (o.behind) {   /* feat 694 — the Korean dip: a straight bar behind the hips, the body leaning forward as it lowers in front of it */
    const arm = { to: [-16, 119, 22], pole: [-1, 0.3, 0.3] }, legs = { f: -4, a: 2, k: 62, hint: [-1, 0, 0] };
    return _mSpec({ keys: [[0, { pelvis: [8, 90], trunk: 62, legs, arms: arm, look: -10 }], [1, { pelvis: [4, 124], trunk: 84, legs, arms: arm, look: -6 }]], equip: 'none', track: 'shd', cam: { k: 0.78 },
      props: [['cap', [-16, 117, -44], [-16, 117, 44], 2.2, 2.2, 'steel'], ['cap', [-16, 0, 44], [-16, 117, 44], 2.8, 2.8, 'machine'], ['cap', [-16, 0, -44], [-16, 117, -44], 2.8, 2.8, 'machine']] },
      { t: [2.2, 0.3, 1.2, 0.5], m: { triceps: 1, delts: 0.9, pecs: 0.6, abs: 0.3 }, lab: ['Lower', 'Bottom', 'Press', 'Lockout'],
        cue: ['Lower in front of the bar, leaning forward, the bar sliding up the back.', 'As deep as the shoulders allow; chest open.', 'Press the bar down behind you and drive back up.', 'Arms straight, the bar against the hips.'] });
  }
  const hy = 120, arms = (p) => ({ to: [0, hy, 25.5], pole: p }), dl = o.assist ? { f: 4, a: 2, k: 92, hint: [-1, 0, 0] } : { f: -4, a: 2, k: 62, hint: [-1, 0, 0] };   // feat 708 — assist: kneeling on the pad
  const bars = [1, -1].reduce((a, sd) => a.concat([['cap', [-26, 117, sd * 25.5], [30, 117, sd * 25.5], 2.2, 2.2, 'steel'], ['cap', [-24, 0, sd * 25.5], [-24, 117, sd * 25.5], 2.8, 2.8, 'machine'], ['cap', [28, 0, sd * 25.5], [28, 117, sd * 25.5], 2.8, 2.8, 'machine']]), []);
  /* feat 746 — rings: rings on straps instead of bars. weighted: a dip belt, a plate hanging between the thighs. band: a
     band across the bars under the knees. straight: one straight bar in front, the body leaning over it. russian: down,
     back onto the forearms on the bars, forward again and up. shrug: straight arms, only the shoulders move. bottomHold:
     held at the bottom. */
  const dm = { triceps: 1, pecs: 0.9, delts: 0.7, abs: 0.3 }, gear = J => { const out = [], h = J.hip, k = J.legs.map(l => l.knee);
    if (o.rings) J.arms.forEach(a => { const g = a.grip; out.push(['disc', [g[0], g[1] - 1, g[2]], 9, 'x', 'wood', 2.4], ['cap', [g[0], g[1] + 8, g[2]], [g[0], 232, g[2]], 1.1, 1.1, 'canvas']); });
    if (o.weighted) out.push(['cap', [h[0] + 8, h[1], -16], [h[0] + 8, h[1], 16], 2.4, 2.4, 'band'], ['cap', [h[0] + 10, h[1] - 4, 0], [h[0] + 10, h[1] - 32, 0], 0.8, 0.8, 'steel'], ['disc', [h[0] + 10, h[1] - 38, 0], 16, 'z', 'p20', 4]);
    if (o.band) out.push(['cap', [-20, 117, 25.5], [k[0][0], k[0][1] - 5, k[0][2]], 1.3, 1.3, 'loop'], ['cap', [-20, 117, -25.5], [k[1][0], k[1][1] - 5, k[1][2]], 1.3, 1.3, 'loop'], ['cap', [k[0][0], k[0][1] - 5, k[0][2]], [k[1][0], k[1][1] - 5, k[1][2]], 1.3, 1.3, 'loop']);
    return out; };
  if (o.straight) { const sa = { to: [16, 120, 24], pole: [-1, 0.3, 0.3] }, sb = [['cap', [16, 117, -46], [16, 117, 46], 2.2, 2.2, 'steel'], ['cap', [16, 0, 46], [16, 117, 46], 2.8, 2.8, 'machine'], ['cap', [16, 0, -46], [16, 117, -46], 2.8, 2.8, 'machine']];
    return _mSpec({ keys: [[0, { pelvis: [-18, 104], trunk: 60, legs: dl, arms: sa, look: -12 }], [1, { pelvis: [-8, 132], trunk: 78, legs: dl, arms: sa, look: -8 }]], equip: 'none', track: 'shd', cam: { k: 0.78 }, props: sb },
      { t: [2.2, 0.3, 1.2, 0.5], m: dm, lab: ['Lower', 'Bottom', 'Press', 'Lockout'], cue: ['Lean over the bar and lower the chest toward it.', 'The bar at the stomach, elbows back.', 'Press down on the bar and push back up.', 'Arms straight, the hips against the bar.'] }); }
  if (o.russian) { const fa = { to: [24, 120, 25.5], pole: [-1, -1, 0.2] }, top = { pelvis: [-6, 135.5], trunk: 83, legs: dl, arms: arms([-1, 0.3, 0.3]), look: -6 }, bot = { pelvis: [-8, 108.5], trunk: 72, legs: dl, arms: arms([-1, 0.3, 0.3]), look: -10 }, fore = { pelvis: [-17, 103], trunk: 80, legs: dl, arms: fa, look: -6 };
    return Object.assign({ zs: 12, keys: [[0, top], [0.33, bot], [0.55, fore], [0.75, bot], [1, top]], equip: 'none', track: 'shd', cam: { k: 0.78 }, props: bars },
      _mSeq([['Lower', 1.2, 0, 0.33, dm, 'Lower into the bottom of a dip.'], ['Onto the forearms', 0.8, 0.33, 0.55, Object.assign({}, dm, { triceps: 0.7 }), 'Roll back onto the forearms, the elbows on the bars.'], ['Off the forearms', 0.8, 0.55, 0.75, Object.assign({}, dm, { triceps: 1 }), 'Roll forward back onto the hands.'], ['Press', 1.0, 0.75, 1, dm, 'Press up to straight arms.']], [0, 3])); }
  if (o.shrug) return _mSpec({ keys: [[0, { pelvis: [-6, 131], trunk: 83, legs: dl, arms: arms([-1, 0.3, 0.3]), shrug: 5, look: -6 }], [1, { pelvis: [-6, 137], trunk: 83, legs: dl, arms: arms([-1, 0.3, 0.3]), shrug: -1, look: -6 }]], equip: 'none', track: 'shd', cam: { k: 0.78 }, props: bars },
    { start: 'bottom', t: [1.0, 0.4, 0.8, 0.6], m: { traps: 0.9, lats: 0.6, pecs: 0.5, triceps: 0.4 }, lab: ['Sink', 'Shrugged', 'Push down', 'Tall'], cue: ['Let the body sink between the shoulders; the arms stay straight.', 'Shoulders up by the ears.', 'Push the shoulders down away from the ears; the body rises.', 'Tall, the neck long.'] });
  return _mSpec({ keys: [[0, { pelvis: [-8, 108.5], trunk: 72, legs: dl, arms: arms([-1, 0.3, 0.3]), look: -10 }], [1, { pelvis: [-6, 135.5], trunk: 83, legs: dl, arms: arms([-1, 0.3, 0.3]), look: -6 }]], equip: 'none', track: 'shd', cam: { k: 0.78 }, holdAt: o.bottomHold ? 'bottom' : undefined,
    props: o.assist ? (J => bars.concat(rsAssistPad(J))) : o.rings ? gear : (o.weighted || o.band) ? (J => bars.concat(gear(J))) : bars },
    { t: [2.2, 0.3, 1.2, 0.5], m: { triceps: 1, pecs: 0.9, delts: 0.7, abs: 0.3 }, lab: ['Lower', 'Bottom', 'Press', 'Lockout'],
      cue: ['Lean slightly forward and lower until the shoulders are just below the elbows.', 'Shoulders down and back; do not let them roll forward at the bottom.', 'Press the bars down and drive up; elbows track back, not out.', 'Lock out with the shoulders pushed down away from the ears.'] });
};

RS_MOTIONS['ski-erg'] = (eq, o) => {
  /* feat 775 — erg: the SkiErg, a double-pole pull: from tall with the arms up, the handles on two cords from the top of
     the machine pulled down past the hips as the hips hinge and the knees bend (it played the straight-arm pulldown).
     xc: cross-country skiing, double poling on skis: the poles planted by the feet and pushed back past the hips. */
  if (o.erg || o.xc) { const up = { pelvis: [-3, RS_HIP - 1.5], trunk: 82, legs: _mFeet(13), look: 4 }, dn = { pelvis: [-16, RS_HIP - 13], trunk: 42, legs: _mFeet(13), look: -10 };
    const A = o.xc ? { to: [40, 140, 22], pole: [0, -1, 0.4] } : { to: [26, 198, 14], pole: [0, -1, 0.4] }, B = o.xc ? { to: [-12, 78, 22], pole: [0, -1, 0.4] } : { to: [-4, 70, 18], pole: [0, -1, 0.4] };
    const poles = J => J.arms.map(a => { const g = a.grip, d = Math.sqrt(Math.max(0, 140 * 140 - g[1] * g[1])); return ['cap', g, [g[0] - d - 4, 1, g[2] + Math.sign(g[2]) * 6], 0.9, 0.9, 'steel']; });
    const xcProps = J => [['box', -170, 170, -1, 0, -70, 70, 'p5']].concat([13, -13].map(z => ['box', -96, 104, 0, 2, z - 4.5, z + 4.5, 'wood']), poles(J));
    const erg = [['box', 60, 72, 0, 4, -24, 24, 'machine'], ['cap', [66, 0, 0], [66, 224, 0], 5, 5, 'machine'], ['ball', [60, 222, 12], 4, 'steel'], ['ball', [60, 222, -12], 4, 'steel']];
    return _mSpec({ keys: [[0, Object.assign({}, up, { arms: A })], [1, Object.assign({}, dn, { arms: B })]], equip: o.xc ? 'none' : 'cable', load: 25, lineSplit: true, lineFrom: [60, 222, 12], cam: { k: 0.74 }, props: o.xc ? xcProps : erg },
      { start: 'bottom', t: o.xc ? [0.7, 0.1, 0.5, 0.2] : [0.9, 0.1, 0.5, 0.2], m: { lats: 1, triceps: 0.8, abs: 0.9, glutes: 0.5, quads: 0.3 }, lab: ['Recover', 'Reach', o.xc ? 'Double pole' : 'Pull', 'Finish'],
        cue: [o.xc ? 'Swing the arms forward and plant the poles by the feet again, standing tall.' : 'Let the handles rise and stand tall, arms reaching up.', o.xc ? 'On the skis, tall, the poles planted beside the feet.' : 'Tall on the feet, the handles high, the arms nearly straight.',
          o.xc ? 'Crunch the trunk down over the poles and push them back past the hips.' : 'Drive the handles down as the hips hinge and the knees bend: abs and lats, not just the arms.', o.xc ? 'Arms long behind, then glide.' : 'Handles past the hips, the trunk folded over.'] }); }
  return _mSpec({ keys: [[0, { pelvis: [-3, RS_HIP - 0.6], trunk: 84, legs: _mFeet(13), arms: { f: 152, a: 6, e: 10 } }], [1, { pelvis: [-10, RS_HIP - 4], trunk: 66, legs: _mFeet(13), arms: { f: 12, a: 6, e: 8 } }]], equip: eq === 'band' ? 'band' : 'cable', load: 25, lineFrom: [62, 218, 0], cam: { k: 0.76 },
    props: [['cap', [80, 0, 0], [80, 222, 0], 4, 4, 'machine'], ['cap', [80, 220, 0], [60, 220, 0], 3, 3, 'machine'], ['ball', [62, 218, 0], 4, 'steel']] },
    { start: 'bottom', t: [2.0, 0.3, 1.1, 0.6], m: { lats: 1, triceps: 0.6, abs: 0.7, delts: 0.4 }, lab: ['Return', 'Reach', 'Sweep down', 'Squeeze'],
      cue: ['Let the arms rise back up under control.', 'Arms long overhead, a slight hinge at the hips, ribs down.', 'Sweep straight arms down to the thighs. The lats do it; the elbows do not bend.', 'Hands at the thighs, lats squeezed, abs tight.'] });
};

RS_MOTIONS['handstand'] = (eq, o) => {
  const pose = (sy) => ({ pelvis: [0, sy + RS.trunk], trunk: -90, legs: { f: 180, a: 2, k: 2 }, arms: { to: [-4, 3, 26], pole: [-0.5, 0.2, 1] }, look: 0 });
  if (o.walk) { const p = pose(69.5), h = (x, up) => ({ to: [x, 3 + up, 26], pole: [-0.5, 0.2, 1] });   // feat 705 — walking on the hands: one hand lifts and steps at a time, no wall
    return _mSpec({ keys: [[0, Object.assign({}, p, { arms: [h(10, 8), h(-10, 0)] })], [1, Object.assign({}, p, { arms: [h(-10, 0), h(10, 8)] })]], equip: 'none', noPath: true, cam: { k: 0.74 } },
      { start: 'bottom', t: [0.5, 0.1, 0.5, 0.1], m: { delts: 1, traps: 0.7, abs: 0.6, forearms: 0.6 }, lab: ['Step', 'Left', 'Step', 'Right'],
        cue: ['Shift onto the other hand and step it forward.', 'Upside down on straight arms, body stacked.', 'Lean a little and take small steps with the hands.', 'Squeeze the legs together; fingers grip the floor.'] }); }
  return _mSpec({ keys: [[0, pose(32)], [1, pose(69.5)]], equip: 'none', track: 'hip', cam: { k: 0.74 }, props: rsProp.wall(17) },
    { t: [2.4, 0.3, 1.4, 0.6], m: { delts: 1, triceps: 0.9, traps: 0.7, abs: 0.5 }, lab: ['Lower', 'Head down', 'Press', 'Lockout'],
      cue: ['Lower the head to the floor slowly, between and a little in front of the hands.', 'Elbows about 45° out, ribs down, glutes tight, heels on the wall.', 'Press the floor away; the body rises as one piece.', 'Lock out and push the shoulders up into the ears.'] });
};

RS_MOTIONS['lever'] = (eq, o) => {
  const by = 228, zg = 28, hang = by - Math.sqrt(RS.arm ** 2 - (zg - RS.shHalf) ** 2), arms = { grip: zg, pole: [0.2, -1, 0.8] };
  if (o.back) return _mSpec({ keys: [[0, { pelvis: [0, hang - RS.trunk], trunk: 90, legs: { f: 6, a: 2, k: 10, local: true }, bar: [0, by], arms, look: 0 }], [1, { pelvis: [-46, 176], trunk: -2, legs: { f: 0, a: 2, k: 3, local: true }, bar: [0, by], arms: { grip: zg, pole: [-1, -0.2, 0.6] }, look: -10 }]], equip: 'none', track: 'hip', cam: { k: 0.8 }, props: rsProp.highbar(0, by, 64) },   // feat 703 — the back lever: face down under the bar, the arms straight behind
    { start: 'bottom', t: [2.5, 0.5, 2.0, 6.0], m: { lats: 0.8, delts: 0.8, biceps: 0.7, abs: 0.6, glutes: 0.6, erectors: 0.6 }, lab: ['Lower', 'Hang', 'Lever', 'Hold'],
      cue: ['Lower back to the hang slowly.', 'Hang from the bar, arms straight.', 'Turn the body face down under the bar, arms straight behind.', 'Hold level: glutes tight, body one straight line.'] });
  return _mSpec({ keys: [[0, { pelvis: [0, hang - RS.trunk], trunk: 90, legs: { f: 6, a: 2, k: 10, local: true }, bar: [0, by], arms, look: 0 }], [0.55, { pelvis: [30, 146], trunk: 138, legs: o.tuck ? { f: 100, a: 2, k: 120, local: true } : { f: 40, a: 2, k: 30, local: true }, bar: [0, by], arms, look: 10 }], [1, { pelvis: [51.8, 167], trunk: 180, legs: o.tuck ? { f: 112, a: 2, k: 128, local: true } : { f: 0, a: 2, k: 3, local: true }, bar: [0, by], arms, look: 12 }]], equip: 'none', track: 'hip', cam: { k: 0.74 }, props: rsProp.highbar(0, by, 64) },
    { start: 'bottom', t: o.raise ? [2.0, 0.4, 1.6, 0.6] : [2.5, 0.5, 2.0, 6.0], m: { lats: 1, abs: 0.9, traps: 0.5, triceps: 0.4, forearms: 0.6 }, lab: ['Lower', 'Hang', 'Lever up', o.raise ? 'Top' : 'Hold'],   // feat 706 — the full lever is a straight line; tuck keeps the knees in; raise is a rep
      cue: ['Lower slowly back to a hang.', 'Active hang, arms straight.', o.tuck ? 'Pull the bar toward the hips with straight arms and tuck the knees to the chest.' : 'Pull the bar toward the hips with straight arms, the body rising in one straight line.', 'Back flat and level with the floor. Arms locked, ribs down.'] });
};

RS_MOTIONS['planche'] = (eq, o) => {
  const L = RS.shank + RS.thigh, pose = (deg, dx) => { const r = deg * Math.PI / 180; return { pelvis: [dx + Math.cos(r) * L, 19 + Math.sin(r) * L], trunk: deg, legs: { to: [dx, 19, 8], pole: [0, 1, 0], fdir: -76 }, arms: { to: [118, 3, 24], pole: [-1, 0.3, 0.4] }, look: -8 }; };
  if (o.elbow) { const hx = 40, fore = RS.arm - RS.upArm, ey = 3 + fore, pel = [hx + RS.upArm - RS.trunk, ey + 6], arms = { to: [hx, 3, 9], pole: [-1, 0, 0.2] };   // feat 715 — the elbow lever: the elbows dug into the belly, the body balanced level on the bent arms
    return _mSpec({ keys: [[0, { pelvis: [pel[0] - 4, pel[1] - 4], trunk: -10, look: -6, arms, legs: { to: [pel[0] - 80, RS.ankleY, 8], pole: [0, -1, 0.2], fdir: -76 } }], [1, { pelvis: pel, trunk: -2, look: -6, arms, legs: { to: [pel[0] - 88, pel[1] + 4, 8], pole: [0, 1, 0] } }]], equip: 'none', noPath: true, cam: { dx: -40, k: 0.9 }, props: rsProp.mat(-80, 100) },
      { start: 'bottom', t: [1.2, 0.5, 1.4, 8.0], m: { abs: 1, delts: 0.8, forearms: 0.7, erectors: 0.6, glutes: 0.5 }, lab: ['Down', 'Set', 'Tip', 'Hold'],
        cue: ['Lower the toes back to the floor.', 'Hands down, fingers turned back, elbows dug into the belly.', 'Lean forward over the elbows until the feet float.', 'Hold the body level and straight; squeeze everything.'] }); }
  if (o.tuck) { const hands = { to: [62, 3, 20], pole: [-1, 0.3, 0.6] }, crow = { pelvis: [16, 62], trunk: -18, look: 0, arms: hands, legs: { to: [8, 46, 7], pole: [1, 0, 0.5] } };   // feat 703 — crow, frog stand, tuck planche: knees tucked on the arms, the feet off the floor
    return _mSpec({ keys: [[0, Object.assign({}, crow, { pelvis: [6, 54], trunk: -10, legs: { to: [8, RS.ankleY, 11], pole: [1, 0.2, 0.5] } })], [1, crow]], equip: 'none', noPath: true, cam: { dx: -40, k: 0.9 }, props: rsProp.mat(-40, 100) },
      { start: 'bottom', t: [1.4, 0.5, 1.4, 8.0], m: { delts: 1, abs: 0.8, triceps: 0.6, forearms: 0.5 }, lab: ['Down', 'Squat', 'Tip', 'Hold'],
        cue: ['Lower the feet back to the floor.', 'Squat with the hands flat on the floor, knees wide.', 'Rest the knees on the backs of the upper arms and tip forward until the feet float.', 'Hold, eyes a little ahead, fingers gripping the floor.'] }); }
  if (!o.lean) { const sh = [40, 3 + Math.sqrt(RS.arm ** 2 - 24 ** 2)], pel = [sh[0] - RS.trunk, sh[1]];   // feat 709 — the full planche: body level at shoulder height, feet off the floor, legs straddled
    return _mSpec({ keys: [[0, pose(15, 20)], [1, { pelvis: pel, trunk: 0, look: -8, legs: { to: [pel[0] - 84, pel[1] + 2, 30], pole: [0, 1, 0] }, arms: { to: [sh[0] - 24, 3, 24], pole: [-1, 0.3, 0.4] } }]], equip: 'none', track: 'shd', cam: { dx: -60, k: 0.86 } },
      { start: 'bottom', t: [1.6, 0.5, 1.6, 6.0], m: { delts: 1, abs: 0.9, pecs: 0.6, triceps: 0.6, biceps: 0.5, glutes: 0.4 }, lab: ['Lower', 'Lean', 'Lift', 'Hold'],
        cue: ['Lower the feet back to the floor under control.', 'Lean the shoulders well past the hands, arms locked.', 'Lift the legs, straddled, until the body is level.', 'Hold the body flat at shoulder height; arms straight.'] }); }
  return _mSpec({ keys: [[0, pose(20, 0)], [1, pose(15, 20)]], equip: 'none', track: 'shd', cam: { dx: -92, k: 0.9 } },
    { start: 'bottom', t: [2.0, 0.5, 2.0, 8.0], m: { delts: 1, abs: 0.8, pecs: 0.6, triceps: 0.6, biceps: 0.5 }, lab: ['Return', 'Plank', 'Lean', 'Hold'],
      cue: ['Shift back until the shoulders are over the hands again.', 'Top of a push-up, arms locked, fingers turned out a little.', 'Lean forward so the shoulders travel well past the hands. Arms stay straight.', 'Round the upper back, tuck the pelvis, and hold the lean.'] });
};

RS_MOTIONS['climb'] = (eq, o) => {
  if (o.ladder) { const P = y => [-30 + 110 * y / 170, y], hd = y => ({ to: [P(y)[0], y, 20], pole: [0, -1, 0.5] }), ft = y => ({ to: [P(y)[0], y, 10], pole: [1, 0.2, 0.2] }), b = { pelvis: [-30, 82], trunk: 50, look: 10 };   // feat 704 — Jacob's ladder: hands and feet climbing an inclined ladder in turn
    return _mSpec({ keys: [[0, Object.assign({}, b, { arms: [hd(140), hd(118)], legs: [ft(40), ft(16)] })], [1, Object.assign({}, b, { arms: [hd(118), hd(140)], legs: [ft(16), ft(40)] })]], equip: 'none', noPath: true, cam: { k: 0.8 },
      props: [1, -1].map(z => ['cap', [-34, 0, z * 26], [84, 182, z * 26], 2, 2, 'steel']).concat([10, 32, 54, 76, 98, 120, 142, 164].map(y => ['cap', [P(y)[0], y, -26], [P(y)[0], y, 26], 1.6, 1.6, 'wood'])) },
      { start: 'bottom', t: [0.5, 0.05, 0.5, 0.05], m: { quads: 0.8, glutes: 0.7, lats: 0.6, delts: 0.5, calves: 0.5 }, lab: ['Climb', 'Left', 'Climb', 'Right'],
        cue: ['Reach the next rung with the other hand and foot.', 'Hands and feet on the rungs, leaning into the incline.', 'Climb steadily: opposite hand and foot together.', 'Hips close to the ladder; keep a rhythm.'] }); }
  const hi = { to: [8, 216, 3], pole: [0.3, -1, 0.8] }, lo = { to: [8, 184, 3], pole: [0.3, -1, 0.8] };
  /* feat 711 — not every climb is a rope. boulder: a wall in front with holds, hands and feet on them in turn (top-rope adds the
     rope from the harness); versa: the VersaClimber, upright on pedals with the handles on a mast; endless: the standing rope
     trainer, pulling an endless rope down hand over hand. */
  if (o.boulder || o.versa || o.endless) {
    const H = (x, y, z) => ({ to: [x, y, z], pole: [0, -1, 0.5] }), F = (x, y, z) => ({ to: [x, y, z], pole: [1, 0.2, 0.3] }), st = F(0, RS.ankleY, 14);
    const P = o.boulder ? { b: { pelvis: [-6, 96], trunk: 84, look: -14 }, k: [[H(18, 196, 22), H(18, 168, 18)], [F(12, 48, 16), F(12, 22, 12)]], k2: [[H(18, 168, 18), H(18, 196, 22)], [F(12, 22, 12), F(12, 48, 16)]] }
      : o.versa ? { b: { pelvis: [-8, RS_HIP + 6], trunk: 86, look: -4 }, k: [[H(20, 170, 12), H(20, 134, 12)], [F(10, 44, 12), F(10, 12, 12)]], k2: [[H(20, 134, 12), H(20, 170, 12)], [F(10, 12, 12), F(10, 44, 12)]] }
      : { b: { pelvis: [-2, RS_HIP - 4], trunk: 84, look: -6 }, k: [[H(28, 172, 2), H(28, 112, -2)], [st, st]], k2: [[H(28, 112, 2), H(28, 172, -2)], [st, st]] };
    const props = o.boulder ? [['box', 24, 32, 0, 260, -80, 80, 'pad']].concat([[22, 196, 22], [22, 168, -18], [22, 140, 30], [22, 48, 16], [22, 22, -12], [22, 220, -26], [22, 92, -30]].map(q => ['ball', q, 3.4, 'iron']), o.rope ? [['cap', [-4, 92, 0], [-4, 300, 0], 0.6, 0.6, 'band', 0.2]] : [])
      : o.versa ? [['cap', [30, 0, 0], [24, 220, 0], 4, 4, 'machine'], ['box', 10, 40, 0, 4, -24, 24, 'machine']].concat([12, -12].map(z => ['cap', [24, 120, z], [24, 190, z], 1.6, 1.6, 'steel']))
      : [['cap', [30, 70, 0], [30, 240, 0], 1.5, 1.5, 'wood', 0.3], ['box', 24, 40, 50, 74, -12, 12, 'machine'], ['cap', [32, 0, 0], [32, 74, 0], 4, 4, 'machine']];
    return _mSpec({ keys: [[0, Object.assign({}, P.b, { arms: P.k[0], legs: P.k[1] })], [1, Object.assign({}, P.b, { arms: P.k2[0], legs: P.k2[1] })]], equip: 'none', noPath: true, cam: { k: 0.74 }, props },
      { start: 'bottom', t: o.boulder ? [1.0, 0.4, 1.0, 0.4] : [0.5, 0.05, 0.5, 0.05], m: o.endless ? { lats: 1, biceps: 0.8, forearms: 0.8, abs: 0.4 } : { lats: 0.9, forearms: 0.8, biceps: 0.6, quads: 0.6, glutes: 0.5, calves: 0.4 },
        lab: o.endless ? ['Pull', 'Left', 'Pull', 'Right'] : ['Move', 'Left', 'Move', 'Right'],
        cue: o.endless ? ['Reach up and pull the rope down with the other hand.', 'Stand tall facing the rope trainer, knees soft.', 'Hand over hand: pull down to the hip, then reach high again.', 'Steady rhythm; the trunk stays braced.']
          : o.versa ? ['Drive the other handle up as that foot steps down.', 'Upright on the pedals, hands on the handles.', 'Opposite hand and foot together: reach and step.', 'Long strokes, a steady rhythm.']
          : ['Move the next hand and foot to the next holds.', 'On the wall, hips close, arms long.', 'Push with the legs, then reach for the next hold.', 'Weight on the feet; straight arms rest the grip.'] }); }
  const L = o.legless ? [{ f: 4, a: 6, k: 6 }, { f: 6, a: 6, k: 8 }] : [{ f: 38, a: 6, k: 60 }, { f: 78, a: 6, k: 104 }];   // feat 694 — legless: arms only, legs hanging
  const up = o.legless ? 26 : 0;
  return _mSpec({ keys: [[0, { pelvis: [-8, 112 + up], trunk: 86, legs: L[0], arms: [{ to: [8, 216 + up, 3], pole: hi.pole }, { to: [8, 184 + up, 3], pole: lo.pole }], look: -12 }], [1, { pelvis: [-8, 122 + up], trunk: 86, legs: L[1], arms: [{ to: [8, 184 + up, 3], pole: lo.pole }, { to: [8, 216 + up, 3], pole: hi.pole }], look: -12 }]], equip: 'none', noPath: true, cam: { k: 0.7 }, props: [['cap', [10, 0, 0], [10, 268, 0], 2.2, 2.2, 'wood']] },
    { start: 'bottom', t: [0.9, 0.2, 0.9, 0.2], m: { lats: 1, biceps: 0.9, forearms: 0.9, abs: 0.6, quads: 0.4 }, lab: ['Reach', 'Lock feet', 'Stand and pull', 'Reach'],
      cue: ['Reach the lower hand up past the other.', 'Bring the knees up and clamp the rope between the feet.', 'Stand up on the foot lock while pulling with both arms.', 'Hands as high as they go, then re-lock the feet.'] });
};

// ================= batch 6: power and conditioning =================
// explicit phases: [label, seconds, from, to, muscles, cue]; main = the phases to check the positions by
const _mSeq = (rows, main) => ({ phases: rows.map((r, i) => ({ id: 'p' + i, label: r[0], sec: r[1], from: r[2], to: r[3], m: r[4] || {}, cue: r[5] })), main });
const _mAbs = (pel, t, off) => { const s = _mShd(pel, t); return [s[0] + off[0], s[1] + off[1]]; };
const _mPull = { quads: 0.9, glutes: 0.8, hams: 0.7, erectors: 0.9, traps: 0.6, lats: 0.6, forearms: 0.7 };

RS_MOTIONS['oly'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'dumbbell', 'kettlebell'], 'barbell'); const g = eq === 'barbell' ? 27 : 20, feet = _mFeet(14), rackA = { grip: g, pole: eq === 'barbell' ? [1, -0.4, 0.2] : [1, -0.3, 0.7] }, pullA = { grip: g, pole: eq === 'barbell' ? [0, 0.6, 1] : [0.3, 0.3, 1] };   // with dumbbells or a kettlebell the two poles were opposite and the elbow flipped between them: a quarter-turn apart it sweeps under
  /* feat 680 — WHERE THE BAR ENDS UP. A snatch catches overhead (wide grip, arms locked); a pull stops at the shrug; a
     jerk starts in the rack, dips, drives and catches overhead (split: one foot forward, one back); a clean and press
     (or jerk, or ground to overhead) finishes the clean, then goes overhead. The plain clean is unchanged. */
  const snatch = !!o.snatch, G = snatch && eq === 'barbell' ? 44 : g, reach = Math.sqrt(RS.arm ** 2 - (G - RS.shHalf) ** 2) - 0.6, overA = { grip: G, pole: [0.5, -1, 0.9] }, OV = (pl, t) => _mAbs(pl, t, [1, reach]);
  const W = G > g ? 6 : 0, pullS = Object.assign({}, pullA, { grip: G }),   // W: a wide grip sits a little lower to reach the bar
    split = [{ to: [30, RS.ankleY, 14], pole: [1, 0.1, 0.35] }, { to: [-34, 12, 14], pole: [1, 0.1, 0.35] }];   // no fdir: the feet key has none, and blending to a missing one snapped the foot
  /* feat 777 — ext: a key with a shrug is the jump at the top of the pull: up on the toes, the legs straight (it stood flat
     at a hip height the legs could not reach). Every other key outside the jerks says its foot is flat, so the blend to
     and from the toes has an fdir at both ends. */
  const flat = Object.assign({}, feet, { fdir: 0 }), toes = { to: [2, RS.ankleY + 6, 14], pole: [1, 0.1, 0.35], fdir: -38 }, ext = k => !o.jerk && k[5] > 0 && !k[6], pel = k => ext(k) ? [k[1][0], RS.ankleY + 93] : k[1];
  const two = [feet, feet], mk = K => ({ zs: 14, keys: K.map(k => [k[0], { pelvis: pel(k), trunk: k[2], legs: k[6] || (o.jerk === 'split' ? two : o.jerk ? feet : ext(k) ? toes : flat),   // a split blends only from a pair of legs, not from one shared setting
    bar: k[3] || _mAbs(k[1], k[2], [9, 1]), arms: k[4], shrug: k[5] }]), equip: eq, load: _mLoad(eq, [25, 15], 20), dbAxis: 'z', cam: { k: snatch || o.jerk || o.over ? 0.76 : 0.86 } });
  if (o.pull) return Object.assign(mk([[0, [-28, 59 - W], 35 - W, [7.5, eq === 'barbell' ? 22.5 : 24], pullS, 0], [0.55, [-29, 80 - W], 36 - W, [8, 44], pullS, 0], [1, [-1, 97 - W / 2], 94, [11, 104], pullS, 7]]),
    _mSeq([['Set', 1.0, 0, 0, { erectors: 0.6, lats: 0.6, abs: 0.6, forearms: 0.5 }, 'Shoulders over the bar, back flat, arms long.'], ['First pull', 0.8, 0, 0.55, _mPull, 'Push the floor away; the bar stays close and the shoulders stay over it past the knees.'],
      ['Extend', 0.4, 0.55, 1, Object.assign({}, _mPull, { glutes: 1, calves: 0.9, traps: 1 }), 'Snap tall onto the toes and shrug hard. Arms stay straight: no catch.'], ['Lower', 1.4, 1, 0, { erectors: 0.6, hams: 0.5 }, 'Lower the bar back down the thighs to the floor.']], [1, 2]));
  /* feat 768 — KETTLEBELL CLEANS AND SNATCHES SWING (they were barbell pulls from the floor with a barbell catch). One bell
     in one hand (dbl: one in each): hiked back between the legs, the hips snap, the bell floats up close and the hand
     punches through into the rack, the bell rolling onto the back of the forearm, or on up overhead for a snatch (spec.kbDir
     blends the bell from hanging to resting on the forearm, or with bu to standing upside down on the hand). dead: each rep
     from the floor; hang: from a hang in front of the thighs; half (a snatch): lowered to the rack, then dropped into the
     swing. press: clean, press overhead, back to the rack; over (the long cycle): clean, dip and jerk overhead; armor
     (two bells): clean, press, front squat. */
  if (eq === 'kettlebell') { if (!o.jerk) {
    const dbl = !!o.dbl, f2 = _mFeet(dbl ? 20 : 14), z = dbl ? 4 : 0, dy = dbl ? 1.6 : 0,   /* the wider stance for two bells stands a little lower */ A = (q, pl) => ({ to: [q[0], q[1], q[2] + z], pole: pl }), free = q => ({ to: q, pole: [0, -0.4, 1] });
    const pose = { hike: [[-24, 74], 36, A([-4, 52, 6], [0, -0.2, 1]), [-2, 60, 22]], floor: [[-26, 64], 28, A([12, 26, 5], [0, -0.3, 1]), [4, 34, 22]], hang: [[-10, 88], 58, A([14, 70, 7], [0, -0.3, 1]), [6, 74, 24]],
      snap: [[-1, RS_HIP - 0.4 - dy], 92, A([16, 98, 9], [0.2, 0.6, 1]), [4, 84, 25]], rack: [[-2, RS_HIP - 0.6 - dy], 88, A([14, 140, 6], [0, -1, 0]), [4, 84, 24]], dip: [[-3, RS_HIP - 10], 88, A([14, 131, 6], [0, -1, 0]), [4, 76, 24]],   /* the upper arm down the ribs, the hand at the chin */
      over: [[-1, RS_HIP - 0.4 - dy], 90, A([4, 211 - dy, 16], [0.2, -0.3, 1]), [6, 86, 26]], top: [[-1, RS_HIP - 0.5 - dy], 91, A([56, 122, 8], [0, -1, 0.5]), [4, 84, 24]],   /* feat 769 — top: a swing's float, the arm straight out at chest height */ squat: [[-10, 52], 78, A([16, 97, 6], [0, -1, 0]), [14, 50, 26]] };
    const start = o.dead ? 'floor' : o.hang ? 'hang' : 'hike', snatch = !!o.snatch, up = snatch ? 'over' : 'rack';
    /* feat 769 — h2h: the hand-to-hand clean, the bell changing hands at the bottom of each swing (both hands meet on it
       there), cleaned with one hand, then the other. flip: the bell flips over the hand on the way up before it lands in the
       rack. chain: a swing, a clean and a snatch in a row on one arm. */
    const seq = o.chain ? [start, 'top', start, 'snap', 'rack', start, 'snap', 'over', start] : o.h2h ? [start, 'snap', 'rack', start, 'snap', 'rack', start] : o.armor ? [start, 'snap', 'rack', 'over', 'rack', 'squat', 'rack', start] : o.over ? [start, 'snap', 'rack', 'dip', 'over', 'rack', start] : o.press ? [start, 'snap', 'rack', 'over', 'rack', start] : snatch && o.half ? [start, 'snap', 'over', 'rack', start] : [start, 'snap', up, start];
    const n = seq.length - 1, both = q => { const t = q.to; return { to: [t[0], t[1], 0], pole: q.pole }; }, keys = seq.map((q, i) => { const P = pose[q], two = o.h2h && (i === 0 || i === n / 2 || i === n), second = o.h2h && i > n / 2 && i < n;
      return [i / n, { pelvis: P[0], trunk: P[1], legs: f2, arms: dbl ? P[2] : two ? [both(P[2]), both(P[2])] : second ? [free(P[3]), P[2]] : [P[2], free(P[3])], look: q === 'hike' || q === 'floor' ? -10 : 0 }]; });   /* h2h: both hands on the bell at each hike, the left hand cleaning in the second half */
    const sm = x => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }, mode = { hike: 'line', top: 'line', floor: 'hang', hang: 'hang', snap: o.flip ? 'sky' : 'hang', rack: o.bu ? 'up' : 'rack',   /* flip: straight up over the hand mid-flight */ over: o.bu ? 'up' : 'over', dip: 'rack', squat: 'rack' };
    /* each pose says where its bell points: hanging, along the arm (swinging), outside the forearm (racked), behind it
       (overhead) or along the forearm (bottoms up); between poses the bell turns from one to the next, swinging out and
       forward on the way, the more so the more opposite the two are (a straight blend of opposites passes through nothing) */
    const dirOf = (md, a, sd) => md === 'hang' ? [0, -1, 0] : md === 'sky' ? [0, 1, 0] : md === 'line' ? _rv.norm(_rv.sub(a.grip, a.sh)) : md === 'up' ? _rv.norm(_rv.sub(a.grip, a.el || a.sh)) : md === 'over' ? _rv.norm([-0.85, -0.25, sd * 0.45]) : _rv.norm([-0.35, -0.3, sd * 0.88]);
    const mix = (p, q, f) => _rv.norm([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]);
    const kbDir = (J, i, a) => { const sd = i ? -1 : 1, x = Math.min(n - 1e-6, Math.max(0, J.s * n)), k = Math.floor(x), f = sm(x - k), d0 = dirOf(mode[seq[k]], a, sd), d1 = dirOf(mode[seq[k + 1]], a, sd);
      const w = Math.max(0, -(d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2])) * 4 * f * (1 - f), mid = [0.7, 0, sd * 0.7];   /* the more opposite, the further out it swings on the way */
      return _rv.norm([d0[0] + (d1[0] - d0[0]) * f + mid[0] * w, d0[1] + (d1[1] - d0[1]) * f + mid[1] * w, d0[2] + (d1[2] - d0[2]) * f + mid[2] * w]); };
    const lab = { top: 'Swing', snap: o.flip ? 'Snap and flip' : 'Snap', rack: 'Rack', over: snatch ? 'Punch overhead' : 'Press', dip: 'Dip', squat: 'Front squat', hike: 'Drop', floor: 'Lower', hang: 'Lower' };
    const cue = { top: 'Swing it up to chest height on a straight arm, then let it fall.', snap: o.flip ? 'Snap the hips and let go for an instant: the bell flips over the hand before you catch it in the rack.' : (o.dead ? 'From a dead stop on the floor, snap the hips' : o.hang ? 'From the hang, snap the hips' : 'Hike it back between the legs, then snap the hips') + ' and let the bell float up close to the body.',
      rack: o.bu ? 'Punch the hand through and crush the handle: the bell lands upside down, base to the ceiling.' : 'Punch the hand through around the bell so it rolls onto the back of the forearm, the elbow on the ribs. No banging the wrist.',
      over: snatch ? 'Keep it close and punch it straight up; the bell rolls over onto the back of the forearm, arm locked.' : o.over ? 'Dip and drive, then punch under it: the arm locks overhead.' : 'Press it straight up from the rack to lockout.',
      dip: 'Dip a few inches, the bell still racked, heels down.', squat: 'Sit into a front squat with the bells racked, elbows in.', hike: 'Let it drop back into the swing, the bell passing high between the legs.', floor: 'Hinge it back down to the floor; a full stop.', hang: 'Lower it to the hang in front of the thighs.' };
    const mm = { top: { glutes: 1, hams: 0.8, forearms: 0.5 }, snap: { glutes: 1, hams: 0.8, forearms: 0.6, abs: 0.5 }, rack: { delts: 0.4, forearms: 0.7, abs: 0.5, biceps: 0.3 }, over: { delts: 1, triceps: 0.8, abs: 0.6 }, dip: { quads: 0.7, abs: 0.5 }, squat: { quads: 1, glutes: 0.7, abs: 0.6 }, hike: { hams: 0.7, glutes: 0.5, forearms: 0.5 }, floor: { hams: 0.6, glutes: 0.5 }, hang: { hams: 0.5 } };
    const sec = { top: 0.5, snap: 0.35, rack: 0.4, over: snatch ? 0.35 : 0.8, dip: 0.3, squat: 1.2, hike: 0.6, floor: 1.0, hang: 0.6 };
    const rows = []; seq.slice(1).forEach((q, i) => { rows.push([lab[q], sec[q], i / n, (i + 1) / n, mm[q], cue[q]]); if ((q === 'rack' || q === 'over') && i + 1 < n) rows.push([q === 'over' ? 'Lockout' : 'Hold', q === 'over' ? 0.6 : 0.4, (i + 1) / n, (i + 1) / n, mm[q], q === 'over' ? 'Locked out overhead, biceps by the ear; pause.' : 'Pause in the rack, the bell resting on the forearm.']); });
    const sp = mk(keys.map(k => [k[0], k[1].pelvis, k[1].trunk, null, k[1].arms, 0])); sp.keys.forEach((k, i) => Object.assign(k[1], { legs: f2, look: keys[i][1].look }));   // the bells' own stance and gaze
    const bellP = o.h2h ? (J => { const i = J.s < 0.5 ? 0 : 1, a = J.arms[i], g = a.grip, d = kbDir(J, i, a), at = k => [g[0] + d[0] * k, g[1] + d[1] * k, g[2] + d[2] * k];   /* drawn under the hand that has it */
      return [['ball', at(11.5), 9.2, 'iron', 0.45], ['cap', [g[0] + d[0] * 4, g[1] + d[1] * 4, g[2] - 4], g, 1.4, 1.4, 'iron'], ['cap', [g[0] + d[0] * 4, g[1] + d[1] * 4, g[2] + 4], g, 1.4, 1.4, 'iron']]; }) : undefined;
    return Object.assign(sp, { uni: !dbl && !o.h2h, kbDir, cam: { k: snatch || o.press || o.over || o.armor || o.chain ? 0.74 : 0.82 } }, o.h2h ? { equip: 'none', props: bellP } : {}, _mSeq(rows, [0, 1])); }
    else if (o.jerk) { /* the racked bells rest on the forearms through the jerk */ } }
  if (o.jerk) { const R0 = [-2, RS_HIP - 0.6], dip = [-3, RS_HIP - 10], catchP = o.jerk === 'split' ? [-4, RS_HIP - 16] : o.jerk === 'squat' ? [-8, 52] : [-3, RS_HIP - 12];
    return Object.assign(eq === 'kettlebell' ? { kbHold: ['rack', 'rack'] } : {}, mk([[0, R0, 88, null, rackA, 0], [0.22, dip, 88, null, rackA, 0], [0.36, [-1, RS_HIP - 0.2], 90, _mAbs([-1, RS_HIP - 0.2], 90, [4, 34]), rackA, 4], [0.52, catchP, 88, OV(catchP, 88), overA, 0, o.jerk === 'split' ? split : null], [0.74, R0, 90, OV(R0, 90), overA, 0], [1, R0, 88, null, rackA, 0]]),   // one way round: lowering goes straight back to the rack, not back through the catch
      _mSeq([['Rack', 0.8, 0, 0, { abs: 0.6, quads: 0.4 }, 'Bar on the shoulders, elbows a little in front, weight on the whole foot.'], ['Dip', 0.4, 0, 0.22, { quads: 0.8, abs: 0.6 }, 'Dip straight down a few inches, torso upright, knees out.'],
        ['Drive', 0.2, 0.22, 0.36, { quads: 1, glutes: 0.8, calves: 0.8, delts: 0.7 }, 'Drive up hard through the legs; the bar leaves the shoulders.'], ['Catch', 0.3, 0.36, 0.52, { delts: 1, triceps: 0.8, quads: 0.8, abs: 0.7 }, o.jerk === 'split' ? 'Punch under it into a split, front shin vertical, arms locked.' : 'Punch under it, arms locking overhead as the knees bend.'],
        ['Recover', 0.8, 0.52, 0.74, { quads: 0.7, delts: 0.7, abs: 0.6 }, o.jerk === 'split' ? 'Step the front foot back, then the back foot in. Bar overhead.' : 'Stand up with the bar locked overhead.'], ['Lower', 1.2, 0.74, 1, { delts: 0.4, quads: 0.3 }, 'Bring the bar back down to the shoulders, absorbing with the knees.']], [1, 4])); }
  if (o.over) return Object.assign(mk([[0, [-28, 59], 35, [7.5, eq === 'barbell' ? 22.5 : 24], pullA, 0], [0.22, [-29, 80], 36, [8, 44], pullA, 0], [0.4, [-1, 97], 94, [11, 104], pullA, 7], [0.55, [-12, 78], 82, null, rackA, 0], [0.7, [-2, RS_HIP - 0.6], 88, null, rackA, 0], [0.8, [-3, RS_HIP - 8], 88, null, rackA, 0], [1, [-1, RS_HIP - 0.4], 90, OV([-1, RS_HIP - 0.4], 90), overA, 0]]),
    _mSeq([['Set', 1.0, 0, 0, { erectors: 0.6, lats: 0.6, abs: 0.6, forearms: 0.5 }, 'Shoulders over the bar, back flat, arms long and loose.'], ['Pull', 0.9, 0, 0.4, Object.assign({}, _mPull, { traps: 1 }), 'Push the floor away, then jump and shrug: the bar floats up close.'],
      ['Catch', 0.3, 0.4, 0.55, { quads: 0.9, abs: 0.7, delts: 0.6 }, 'Pull under and whip the elbows through; catch on the shoulders.'], ['Stand', 0.6, 0.55, 0.7, { quads: 0.9, glutes: 0.7 }, 'Stand tall with the load racked.'],
      ['Overhead', 0.7, 0.7, 1, { delts: 1, triceps: 0.8, quads: 0.5, abs: 0.6 }, 'Dip and drive it overhead, arms locked, head through.'], ['Lower', 1.6, 1, 0, { erectors: 0.6, delts: 0.4, hams: 0.5 }, 'Lower to the shoulders, then to the thighs and back to the floor.']], [1, 4]));
  if (snatch) { const C = o.squat ? [-16, 41] : [-12, 80];   /* feat 777 — a full squat: the hips below the knees (it stopped above parallel) */
    return Object.assign(mk([[0, [-28, 59 - W], 35 - W, [7.5, eq === 'barbell' ? 22.5 : 24], pullS, 0], [0.32, [-29, 80 - W], 36 - W, [8, 44], pullS, 0], [0.56, [-1, 97 - W / 2], 94, [11, 106], pullS, 7], [0.78, C, 84, OV(C, 84), overA, 0], [1, [-1, RS_HIP - 0.4], 90, OV([-1, RS_HIP - 0.4], 90), overA, 0]]),
      _mSeq([['Set', 1.0, 0, 0, { erectors: 0.6, lats: 0.6, abs: 0.6, forearms: 0.5 }, 'Wide grip, shoulders over the bar, back flat, arms long.'], ['First pull', 0.7, 0, 0.32, _mPull, 'Push the floor away and keep the bar close past the knees.'],
        ['Explode', 0.28, 0.32, 0.56, Object.assign({}, _mPull, { glutes: 1, calves: 0.9, traps: 1 }), 'Jump and shrug as the bar reaches the hips; arms still straight.'], ['Catch', 0.3, 0.56, 0.78, { delts: 1, triceps: 0.8, quads: 0.9, abs: 0.7 }, o.squat ? 'Pull under into a full squat and punch the arms locked overhead.' : 'Pull under and punch the arms locked overhead, knees soft.'],
        ['Stand', 0.8, 0.78, 1, { quads: 0.9, glutes: 0.7, delts: 0.7 }, 'Stand up with the bar locked overhead, over the middle of the foot.'], ['Lower', 1.4, 1, 0, { erectors: 0.6, delts: 0.4, hams: 0.5 }, 'Bring it down to the hips, then hinge it back to the floor.']], [1, 3])); }
  /* feat 777 — from: 'hang' stands with the bar at the thighs and hinges it down to just above the knees before the jump;
     'blocks' starts from a dead stop with the bar resting on blocks at that height, so there is no first pull. squat: the
     bar is received in a full front squat and stood up from there (a power clean catches it high). */
  if (o.from || o.squat) { const HG = [[-24, 85], 50, [11, 60], pullA, 0], TOP = [[-1, 97], 94, [11, 104], pullA, 7], CA = o.squat ? [[-17, 39], 74, null, rackA, 0] : [[-12, 78], 82, null, rackA, 0], ST = [[-2, RS_HIP - 0.6], 88, null, rackA, 0];
    const hang = o.from === 'hang', blk = o.from === 'blocks', seq = hang ? [[[-2, RS_HIP - 0.6], 88, [5, 83], pullA, 0], HG] : blk ? [HG] : [[[-28, 59], 35, [7.5, eq === 'barbell' ? 22.5 : 24], pullA, 0], [[-29, 80], 36, [8, 44], pullA, 0]];
    const n = seq.length + 2, at = i => i / n, j = seq.length - 1, sp = mk(seq.concat([TOP, CA, ST]).map((k, i) => [at(i)].concat(k)));   /* j: the key the jump starts from */
    const rows = [['Set', 1.0, 0, 0, { erectors: 0.6, lats: 0.6, abs: 0.6, forearms: 0.5 }, hang ? 'Stand tall with the bar at the thighs, a hook grip, the arms long.' : blk ? 'The bar resting on blocks just above the knees; the shoulders over it, the back flat, the arms long.' : 'Shoulders over the bar, back flat, arms long and loose like ropes.']];
    if (hang) rows.push(['Hinge to the hang', 0.8, 0, at(1), { hams: 0.6, erectors: 0.6, lats: 0.5 }, 'Push the hips back and slide the bar down the thighs to just above the knees, the shoulders over it.']);
    else if (!blk) rows.push(['First pull', 0.7, 0, at(1), _mPull, 'Push the floor away and keep the bar close. Shoulders stay over the bar until it passes the knees.']);
    rows.push(['Explode', blk ? 0.32 : 0.28, at(j), at(j + 1), Object.assign({}, _mPull, { glutes: 1, calves: 0.9, traps: 1 }), blk ? 'From a dead stop on the blocks, jump: hips, knees and ankles snap straight, then shrug.' : 'Jump: hips, knees and ankles snap straight together, then shrug hard. Arms are still straight.'],
      ['Catch', o.squat ? 0.36 : 0.3, at(j + 1), at(j + 2), { quads: 0.9, abs: 0.7, delts: 0.6, traps: 0.5 }, o.squat ? 'Pull yourself under into a full front squat, the elbows whipping through; the bar lands on the shoulders at the bottom.' : 'Pull yourself under and whip the elbows through. Catch on the shoulders with soft knees.'],
      ['Stand', o.squat ? 1.3 : 0.8, at(j + 2), 1, { quads: o.squat ? 1 : 0.9, glutes: 0.7, abs: 0.6 }, o.squat ? 'Stand up out of the front squat, the elbows high.' : 'Stand tall with the elbows high and the bar resting on the shoulders.'],
      ['Lower', 1.4, 1, 0, { erectors: 0.6, forearms: 0.5, hams: 0.5 }, hang ? 'Lower the bar back down to the thighs.' : blk ? 'Lower the bar to the thighs, then set it back down on the blocks.' : 'Lower the bar to the thighs, then hinge it back to the floor under control.']);
    if (blk) sp.props = [1, -1].map(sd => ['box', -15, 37, 0, 60 - RS.plateR, Math.min(sd * 48, sd * 84), Math.max(sd * 48, sd * 84), 'wood']);   /* under the plates */
    return Object.assign(sp, _mSeq(rows, blk ? [1, 2] : hang ? [2, 3] : [1, 3])); }
  const K = [[0, [-28, 59], 35, [7.5, eq === 'barbell' ? 22.5 : 24], pullA, 0], [0.32, [-29, 80], 36, [8, 44], pullA, 0], [0.56, [-1, 97], 94, [11, 104], pullA, 7], [0.78, [-12, 78], 82, null, rackA, 0], [1, [-2, RS_HIP - 0.6], 88, null, rackA, 0]];
  return Object.assign(mk(K),
    _mSeq([['Set', 1.0, 0, 0, { erectors: 0.6, lats: 0.6, abs: 0.6, forearms: 0.5 }, 'Shoulders over the bar, back flat, arms long and loose like ropes.'],
      ['First pull', 0.7, 0, 0.32, _mPull, 'Push the floor away and keep the bar close. Shoulders stay over the bar until it passes the knees.'],
      ['Explode', 0.28, 0.32, 0.56, Object.assign({}, _mPull, { glutes: 1, calves: 0.9, traps: 1 }), 'Jump: hips, knees and ankles snap straight together, then shrug hard. Arms are still straight.'],
      ['Catch', 0.3, 0.56, 0.78, { quads: 0.9, abs: 0.7, delts: 0.6, traps: 0.5 }, 'Pull yourself under and whip the elbows through. Catch on the shoulders with soft knees.'],
      ['Stand', 0.8, 0.78, 1, { quads: 0.9, glutes: 0.7, abs: 0.6 }, 'Stand tall with the elbows high and the bar resting on the shoulders.'],
      ['Lower', 1.4, 1, 0, { erectors: 0.6, forearms: 0.5, hams: 0.5 }, 'Lower the bar to the thighs, then hinge it back to the floor under control.']], [1, 3]));
};

RS_MOTIONS['thruster'] = (eq, o) => {
  eq = o.ball ? 'ball' : _mEq(eq, ['barbell', 'dumbbell', 'kettlebell', 'ball'], 'barbell'); const g = eq === 'barbell' ? 27 : eq === 'ball' ? 9 : 22, feet = Object.assign(_mFeet(20), { toeOut: 22 }), reach = Math.sqrt(RS.arm ** 2 - (g - RS.shHalf) ** 2);
  const K = [[0, [-17, 47], 70, [9, 1], [1, -0.5, 0.2]], [0.55, [-2, RS_HIP - 0.6], 88, [9, 1], [1, -0.5, 0.2]], [1, [-1, RS_HIP - 0.4], 90, [0, reach - 0.6], [0.5, -1, 0.9]]];
  return Object.assign({ zs: 20, keys: K.map(k => [k[0], { pelvis: k[1], trunk: k[2], legs: feet, bar: _mAbs(k[1], k[2], k[3]), arms: { grip: g, pole: k[4] } }]), equip: eq, load: _mLoad(eq, [15, 10], 16), dbAxis: 'z', ballR: 12, cam: { k: 0.72 }, onBall: !!o.ball },
    _mSeq([['Descend', 1.2, 0.55, 0, { quads: 0.7, glutes: 0.6, abs: 0.6 }, 'Sit straight down with the elbows high and the chest tall.'],
      ['Drive', 0.7, 0, 0.55, { quads: 1, glutes: 0.9, abs: 0.7, erectors: 0.6 }, 'Explode up out of the squat; the legs launch the weight.'],
      ['Press', 0.6, 0.55, 1, { delts: 1, triceps: 0.9, traps: 0.6, abs: 0.6 }, 'As the hips finish, punch the weight straight overhead in one motion.'],
      ['Lockout', 0.3, 1, 1, { delts: 0.7, triceps: 0.6, traps: 0.6 }, 'Arms locked, biceps by the ears, ribs down.'],
      ['Return', 0.7, 1, 0.55, { delts: 0.6, biceps: 0.3 }, 'Bring it back to the shoulders and flow straight into the next squat.']], [1, 2]));
};

RS_MOTIONS['jump'] = (eq, o) => {
  if (o.alt) {   // feat 626 — alternating: a skip from one foot to the other
    const up = { to: [-4, 30, 9], pole: [1, 0.2, 0.2], fdir: -40 }, dn = (h) => ({ to: [0, RS.ankleY + h, 9], pole: [1, 0.1, 0.3], fdir: h ? -30 : 0 }), arms = { f: 4, a: 10, e: 86, hint: [1, 0, 0] };
    return Object.assign({ zs: 9, keys: [[0, { pelvis: [0, RS_HIP - 3], trunk: 88, legs: [dn(0), up], arms }], [0.5, { pelvis: [0, RS_HIP + 5], trunk: 88, legs: [dn(8), dn(8)], arms }], [1, { pelvis: [0, RS_HIP - 3], trunk: 88, legs: [up, dn(0)], arms }]], equip: 'none', track: 'hip', alt: true },
      _mSeq([['Hop', 0.3, 0, 1, { calves: 1, quads: 0.5, glutes: 0.4, abs: 0.4 }, 'Stay on the balls of the feet: a small quick hop from one foot to the other.'], ['Hop', 0.3, 1, 0, { calves: 1, quads: 0.5, glutes: 0.4, abs: 0.4 }, 'Soft knees, elbows close to the ribs, the wrists do the turning.']], [0, 1]));
  }
  /* feat 777 — depth: 'jump' steps off a box, lands and jumps straight back up; 'drop' steps off and freezes in the
     landing; both then step back up onto the box. snapd: the snap-down, no box: up onto the toes with the arms high, then
     snapped down into the landing and held. boxover: onto the box and off its far side, then two steps on to the next box
     in the row, so each rep ends where the next begins (the camera follows the hips). Every key gives both feet, each
     with an fdir, so nothing snaps between keys. */
  if (o.depth || o.snapd || o.boxover) { const Y = RS.ankleY, F = (x, y, fd) => ({ to: [x, y, 12], pole: [1, 0.1, 0.3], fdir: fd || 0 }), two = (x, y, fd) => [F(x, y, fd), F(x, y, fd)];
    const up = { f: 150, a: 8, e: 10 }, back = { f: -42, a: 8, e: 14 }, fwd = { f: 60, a: 8, e: 30 }, side = { f: 10, a: 8, e: 10 }, P = (x, y, tr, legs, arms, look) => ({ pelvis: [x, y], trunk: tr, legs, arms, look: look || 0 });
    const jm = { quads: 1, glutes: 1, calves: 1, hams: 0.5 }, lm = { quads: 0.9, glutes: 0.8, calves: 0.6 }, sm = { quads: 0.3, glutes: 0.2 };
    let poses, rows, props = null, main, cam = { k: 0.74, dx: -20 };
    if (o.snapd) { const st = P(-1, RS_HIP - 1, 88, two(0, Y), side);
      poses = [st, P(1, RS_HIP + 3, 90, two(0, Y + 5, -26), up), P(-14, 64, 52, two(0, Y), back, -10), st]; cam = { k: 0.8 }; main = [0, 1];
      rows = [['Rise', 0.7, 0, 1, { calves: 0.6, delts: 0.3 }, 'Rise up onto the toes and reach the arms high.'], ['Snap down', 0.22, 1, 2, lm, 'Snap the arms down and drop the hips back fast into the landing position.'],
        ['Stick', 1.0, 2, 2, lm, 'Freeze: hips back, knees over the toes, chest up, the whole foot on the floor.'], ['Stand', 0.8, 2, 3, sm, 'Stand tall and reset.']]; }
    else if (o.depth) { const H = 30, Hy = H + Y, box = P(-59, H + RS_HIP - 1, 88, two(-58, Hy), side), drop = o.depth === 'drop';
      const step = P(-53, H + RS_HIP - 3, 86, [F(-38, Hy + 12, -20), F(-52, Hy)], { f: 30, a: 10, e: 20 }), fall = P(-27, H + RS_HIP - 10, 86, two(-24, Hy + 4, -30), { f: 70, a: 10, e: 20 }), land = P(-26, drop ? 66 : 70, drop ? 56 : 60, two(-14, Y), back, -10);
      const stand = P(-14, RS_HIP - 1, 88, two(-13, Y), side), lift = P(-18, RS_HIP - 2, 88, [F(-13, Y), F(-34, Hy + 8, -10)], side), bstep = P(-24, RS_HIP - 4, 84, [F(-13, Y), F(-46, Hy)], side), rise = P(-44, H + RS_HIP - 8, 86, [F(-30, Hy + 14, -10), F(-46, Hy)], side);
      poses = drop ? [box, step, fall, land, stand, lift, bstep, rise, box] : [box, step, fall, land, P(-14, RS_HIP + 26, 88, two(-13, Y + 26, -30), up), P(-26, 66, 56, two(-13, Y), fwd), stand, lift, bstep, rise, box];
      const k = drop ? 0 : 2; main = [1, drop ? 3 : 4];
      rows = [['Stand on the box', 0.8, 0, 0, sm, 'Stand tall at the front edge of the box.'], ['Step off', 0.35, 0, 1, sm, 'Step off forward. No jump up first: just drop.'], ['Drop', 0.32, 1, 3, lm, drop ? 'Land on both feet at once, softly.' : 'Land on both feet at once, on the balls of the feet.']];
      if (drop) rows.push(['Stick', 1.2, 3, 3, lm, 'Freeze in the landing straight away: hips back, knees over the toes, chest up. No bounce, no jump.']);
      else rows.push(['Jump', 0.3, 3, 4, jm, 'Rebound straight up as fast as you can: as little time on the floor as possible.'], ['Land', 0.35, 4, 5, lm, 'Land softly, hips back, knees over the toes.']);
      rows.push(['Stand', 0.5, 3 + k, 4 + k, sm, 'Stand tall.'], ['Step back up', 1.4, 4 + k, 8 + k, sm, 'Step back up onto the box and reset.']);
      props = rsProp.box(-100, -36, H, 30); cam = { k: 0.74, dx: 6 }; }
    else { const BH = 50, F3 = (y, z, fd) => ({ to: [0, y, z], pole: [1, 0.1, 0.3], fdir: fd || 0 });
      /* sideways over the box and back: z runs across it (the box spans z -26..26). sd 1 travels toward +z, the +z foot
         (leg 0) leading; sd -1 travels back, leg 1 leading. Positions are given along the travel, lead foot first; the
         feet rise beside the box before they cross its edge, so they never pass through it. */
      const half = sd => { const Q = (x, y, pt, tr, arms, L, T, fd) => ({ pelvis: [x, y], pz: sd * pt, trunk: tr, arms, look: 0, legs: sd > 0 ? [F3(L[0], sd * L[1], fd), F3(T[0], -sd * T[1], fd)] : [F3(T[0], sd * T[1], fd), F3(L[0], -sd * L[1], fd)] });
        return [Q(-1, RS_HIP - 1, -52, 88, side, [Y, -40], [Y, -64]), Q(-10, 66, -52, 56, back, [Y, -40], [Y, -64]), Q(2, RS_HIP + 10, -48, 84, up, [46, -36], [46, -60], -30), Q(0, RS_HIP + 34, -30, 84, up, [84, -18], [84, -42], -20),
          Q(-10, BH + 66, 0, 60, fwd, [BH + Y, 12], [BH + Y, -12]), Q(0, BH + RS_HIP + 3, 40, 84, up, [80, 52], [80, 30], -20), Q(-10, 66, 52, 56, fwd, [Y, 64], [Y, 40])]; };
      poses = half(1).concat(half(-1), [half(1)[0]]);
      rows = []; [0, 7].forEach((k, h) => rows.push(['Load', 0.4, k, k + 1, { quads: 0.6, glutes: 0.6, hams: 0.5 }, h ? 'Dip again on this side.' : 'Stand side-on to the box; dip, the arms swinging back.'],
        ['Jump on', 0.45, k + 1, k + 4, jm, 'Jump sideways onto the box, the knees up to clear its edge.'], ['Jump off', 0.35, k + 4, k + 5, jm, 'Straight off the far side: no pause on top.'],
        ['Land', 0.3, k + 5, k + 6, lm, 'Land softly on both feet beside the box.'], ['Stand', 0.4, k + 6, k + 7, sm, h ? 'Stand tall: back where you started.' : 'Stand, then go back over the other way.']));
      main = [1, 3]; props = rsProp.box(-28, 28, BH, 26); cam = { k: 0.72 }; }
    const n = poses.length - 1;
    return Object.assign({ zs: 12, keys: poses.map((q, i) => [i / n, Object.assign({ pz: 0 }, q)]), equip: 'none', track: o.snapd ? undefined : 'hip', cam, props }, o.boxover ? { view0: 'front' } : {}, _mSeq(rows.map(r => [r[0], r[1], r[2] / n, r[3] / n, r[4], r[5]]), main)); }
  if (o.mode) {   /* feat 686 — JUMPS THAT DO NOT LAND ON A BOX: a jump squat (straight up and back down), a tuck jump (knees to the chest in the air), a broad jump (out along the floor, then walk back) and pogo hops (small, stiff, quick). single: on one leg. */
    /* feat 758 — hold: what the hands carry through the jump instead of swinging ('db' at the sides, 'trap' a trap bar,
       'goblet' a bell at the chest, 'sumo' a bell hanging between wide feet). mode 'hurdle': forward over a mini hurdle,
       knees tucked, then walk back. mode 'hop': small two-foot hops forward and back over a plate on the floor. */
    if (o.mode === 'hop') { const F = (x, y) => ({ to: [x, RS.ankleY + y, 12], pole: [1, 0.1, 0.3], fdir: y ? -25 : 0 }), K = (x, y) => ({ pelvis: [x - 1, RS_HIP - 6 + y], trunk: 84, legs: F(x, y), arms: { f: 40, a: 8, e: 40 }, look: -6 });
      return Object.assign({ zs: 12, keys: [[0, K(-14, 0)], [0.25, K(0, 16)], [0.5, K(14, 0)], [0.75, K(0, 16)], [1, K(-14, 0)]], equip: 'none', track: 'hip', cam: { k: 0.8 }, props: [['disc', [0, 1.5, 0], 22.5, 'y', 'p20', 3]] },
        _mSeq([['Hop over', 0.32, 0, 0.5, { calves: 1, quads: 0.6, glutes: 0.4 }, 'Hop forward over the plate on both feet.'], ['Hop back', 0.32, 0.5, 1, { calves: 1, quads: 0.6, glutes: 0.4 }, 'And straight back over it, light and quick.']], [0, 1])); }
    const m = o.mode, one = !!(o.single || o.leg1), H = m === 'pogo' ? 8 : m === 'broad' ? 22 : m === 'hurdle' ? 30 : 34, X = m === 'broad' ? 70 : m === 'hurdle' ? 50 : 0, zf = o.hold === 'sumo' ? 26 : 12, py0 = o.hold === 'sumo' ? RS_HIP - 4.5 : RS_HIP - 1;
    const L = (x, y, fd, bend) => { const st = { to: [x, y, zf], pole: [1, 0.1, 0.3], fdir: fd || 0 }; return one ? [st, { to: [x - 24, y + 30, 12], pole: [1, 0.2, 0.2], fdir: -40 }] : bend ? { to: [x + 16, y + 34, zf], pole: [1, 0.3, 0.2], fdir: -10 } : st; };
    const HA = { db: { f: 2, a: 9, e: 6 }, trap: { f: 0, a: 6, e: 4 }, goblet: { to: [15, -13, -12.5], rel: true, pole: [0, -1, 0.8] }, sumo: { to: [6, -62, -18], rel: true, pole: [0, -1, 0.3] } }[o.hold];
    const tbar = J => { const g = J.arms.map(a => a.grip), c = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], y = c[1], V = [[30, 0], [15, 34], [-15, 34], [-30, 0], [-15, -34], [15, -34]].map(v => [c[0] + v[0], y, v[1]]);
      return V.map((v, i) => ['cap', v, V[(i + 1) % 6], 1.6, 1.6, 'steel']).concat([1, -1].reduce((r, k) => r.concat([['cap', [c[0] - 8, y, 27 * k], [c[0] + 8, y, 27 * k], 1.9, 1.9, 'steel'], ['cap', [c[0] - 15, y, 27 * k], [c[0] - 8, y, 27 * k], 1.6, 1.6, 'steel'], ['cap', [c[0] + 8, y, 27 * k], [c[0] + 15, y, 27 * k], 1.6, 1.6, 'steel'], ['cap', [c[0], y, 34 * k], [c[0], y, 60 * k], 2.2, 2.2, 'steel'], ['disc', [c[0], y, 50 * k], 22.5, 'z', 'p10', 4]]), [])); };
    const hurdle = [1, -1].map(sd => ['cap', [25, 0, sd * 30], [25, 30, sd * 30], 1.4, 1.4, 'machine']).concat([['cap', [25, 30, -30], [25, 30, 30], 1.3, 1.3, 'band']]);
    const armsUp = { f: 150, a: 8, e: 10 }, armsBack = { f: -42, a: 8, e: 14 }, armsFwd = { f: 60, a: 8, e: 30 };
    const K2 = m === 'pogo'
      ? [[0, [-1, RS_HIP - 4], 88, L(0, RS.ankleY, -20), armsFwd], [0.5, [-1, RS_HIP - 4 + H], 88, L(0, RS.ankleY + H, -30), armsFwd], [1, [-1, RS_HIP - 4], 88, L(0, RS.ankleY, -20), armsFwd]]
      : [[0, [-1, py0], 88, L(0, RS.ankleY), { f: 10, a: 8, e: 10 }], [0.22, [-14, 62], 52, L(0, RS.ankleY), armsBack], [0.42, [X * 0.45, py0 + 1 + H], 86, L(X * 0.45 + 2, RS.ankleY + H + 0.5, -30, m === 'tuck' || m === 'hurdle'), armsUp],   /* feat 758 — the feet in the air where straight legs can reach (they were 6 cm short) */
        [0.6, [X - 12, 66], 58, L(X, RS.ankleY), armsFwd], [0.78, [X - 1, py0], 88, L(X, RS.ankleY), { f: 10, a: 8, e: 10 }], [1, [-1, py0], 88, L(0, RS.ankleY), { f: 10, a: 8, e: 10 }]];
    if (m !== 'broad' && m !== 'hurdle' && m !== 'pogo') K2.splice(4, 1);
    /* feat 778 — spin: two jumps a loop, each turning 180 degrees in the air (yaw), landing facing the other way */
    const yw = [0, 0, 90, 180, 180], KK = o.spin ? K2.map((k, i) => [k[0] / 2, k, yw[i]]).concat(K2.slice(1).map((k, i) => [0.5 + k[0] / 2, k, 180 + yw[i + 1]])) : K2.map(k => [k[0], k, 0]);
    const spinR = rows => !o.spin ? rows : [0, 0.5].reduce((a, h, j) => a.concat(rows.map(r => [r[0], r[1], h + r[2] / 2, h + r[3] / 2, r[4], r[0] === 'Jump' ? (j ? 'Jump and turn back round, the same way.' : 'Explode up and turn 180 degrees in the air, the arms and head leading.') : r[0] === 'Land' ? 'Land softly facing the other way, knees over the toes.' : r[5]])), []);
    return Object.assign({ zs: o.hold === 'sumo' ? 26 : 12, keys: KK.map(([t, k, y]) => [t, { pelvis: k[1], trunk: k[2], legs: k[3], arms: HA || k[4], yaw: y }]), track: 'hip', cam: m === 'broad' || m === 'hurdle' ? { k: 0.72, dx: -34 } : { k: 0.78 },
      equip: o.hold === 'db' ? 'dumbbell' : (o.hold === 'goblet' || o.hold === 'sumo') ? 'kettlebell' : 'none', load: o.hold ? 8 : 0, dbAxis: 'x', kbOne: o.hold === 'goblet' || o.hold === 'sumo', kbUp: false, props: o.hold === 'trap' ? tbar : m === 'hurdle' ? hurdle : null },
      m === 'pogo' ? _mSeq([['Hop', 0.18, 0, 0.5, { calves: 1, quads: 0.3 }, one ? 'Quick stiff hops on one foot, the knee barely bending.' : 'Quick stiff hops off the ankles, knees barely bending, minimal time on the floor.'], ['Land', 0.18, 0.5, 1, { calves: 1 }, 'Land on the balls of the feet and bounce straight back up.']], [0, 1])
      : _mSeq(spinR([['Load', 0.5, 0, 0.22, { glutes: 0.6, quads: 0.6, hams: 0.4 }, 'Dip quickly, arms swinging back, chest up.'], ['Jump', 0.3, 0.22, 0.42, { quads: 1, glutes: 1, calves: 0.9 }, m === 'tuck' ? 'Explode up and pull the knees to the chest at the top.' : m === 'broad' ? 'Swing the arms and drive out and forward along the floor.' : 'Drive straight up through the floor, arms reaching high.'],
        ['Land', 0.3, 0.42, 0.6, { quads: 0.9, glutes: 0.7 }, 'Land softly, knees bending over the toes, hips back.'], ['Reset', m === 'broad' ? 1.2 : 0.6, 0.6, 1, { quads: 0.3 }, m === 'broad' ? 'Stand tall, then walk back to the start.' : 'Stand tall and reset before the next jump.']]), [1, 3]));
  }
  const B = o.kneel ? 0 : 50, K = o.kneel
    ? [[0, [-28, 39], 60, [-RS.shank, 4.6], 180, { f: -42, a: 8, e: 14 }], [0.3, [-10, 66], 86, [-30, 16], 120, { f: 150, a: 8, e: 10 }], [0.62, [-2, 76], 80, [2, 26], -16, { f: 120, a: 8, e: 30 }], [1, [-14, 62], 56, [0, RS.ankleY], 0, { f: 70, a: 8, e: 30 }]]   // from the knees to the feet
    : [[0, o.seat ? [-34, 47] : [-14, 62], o.seat ? 78 : 52, [0, RS.ankleY], 0, { f: -42, a: 8, e: 14 }], [0.3, [2, 99], 86, [0, 12], -34, { f: 150, a: 8, e: 10 }], [0.62, [34, 132], 80, [36, 78], -20, { f: 120, a: 8, e: 30 }], [1, [52, B + 68], 62, [66, B + RS.ankleY], 0, { f: 70, a: 8, e: 30 }]];
  /* feat 633 — the rep now ends where it began: the jump takes the first four fifths, then a step back down (or back
     onto the knees). It used to cut from the top of the box to the floor when the loop restarted. */
  K.forEach(k => { k[0] *= 0.8; }); if (!o.kneel) K.push([0.9, [22, B + 66], 80, [36, B + RS.ankleY + 4], 0, { f: 20, a: 8, e: 20 }]); K.push([1].concat(K[0].slice(1)));
  const leg = (k, i) => { const st = { to: [k[3][0], k[3][1], 13], pole: o.kneel && i === 0 ? [1, -0.7, 0] : [1, 0.1, 0.3], fdir: k[4] };   // feat 716 — single-leg: off one foot and onto it, the other knee bent behind
    return o.leg1 && !o.kneel ? [st, { to: [k[3][0] - 24, k[3][1] + 34, 13], pole: [1, 0.2, 0.2], fdir: -40 }] : st; };
  return Object.assign({ zs: 13, keys: K.map((k, i) => [k[0], { pelvis: k[1], trunk: k[2], legs: leg(k, i), arms: k[5] }]), equip: 'none', track: 'hip', cam: o.kneel ? { k: 0.86 } : { k: 0.72, dx: -30 }, seated: !!o.seat,
    props: o.kneel ? rsProp.mat(-70, 40) : rsProp.box(44, 100, B, 30).concat(o.seat ? rsProp.box(-56, -22, 41, 24) : []) },
    _mSeq([['Load', 0.5, 0, 0, { quads: 0.6, glutes: 0.6, hams: 0.5 }, 'Dip fast: hips back, arms swing behind you.'],
      ['Explode', 0.25, 0, 0.3, { quads: 1, glutes: 1, calves: 1, hams: 0.6 }, 'Throw the arms up and push the floor away until the ankles are fully extended.'],
      ['Flight', 0.35, 0.3, 0.62, { abs: 0.6, quads: 0.5 }, 'Pull the knees up; eyes on the landing spot.'],
      ['Land', 0.35, 0.62, 1, { quads: 0.9, glutes: 0.8, calves: 0.5 }, 'Land softly on the whole foot in a quarter squat, knees over the toes.'],
      ['Stand', 0.8, 1, 1, { quads: 0.5, glutes: 0.5 }, 'Stand tall on the box, then step down: never jump down backward.'],
      ['Reset', 1.1, 1, 1.25, { quads: 0.3, calves: 0.2 }, o.kneel ? 'Kneel back down and set up for the next one.' : 'Step down one foot at a time and set up again.']].map(r => { r[2] *= 0.8; r[3] *= 0.8; return r; }), [1, 3]));
};

RS_MOTIONS['burpee'] = (eq, o) => {
  /* feat 762 — the burpee is now a list of named poses joined in order. pushUp: the chest to the floor and back up.
     noJump: the squat thrust, standing up without a jump. travel: after standing, a jump that goes somewhere ('box' over a
     box, 'broad' forward, 'bar' sideways over a bar on the floor), then the way back. bagUnder: a sandbag under the chest.
     sitout: from all fours with the knees up, a leg threads through under the body and kicks out, one side then the other.
     A reach-down pose between standing and the squat keeps the hands within reach on the way down. */
  if (o.sitout) { const hand = (z, up) => ({ to: [44, up ? 70 : 3, z], pole: [-1, 0.3, 0.6] }), bear = { pelvis: [-8, 46], trunk: 8, look: -14, legs: { to: [-42, RS.ankleY, 13], pole: [1, -1, 0.2], fdir: 0 }, arms: { to: [44, 3, 20], pole: [-1, 0.3, 0.6] } };
    const out = sd => ({ pelvis: [-4, 34], pz: -sd * 6, trunk: 14, twist: sd * 40, look: -6, legs: sd > 0 ? [{ to: [30, 12, -40], pole: [0, 1, 0.4], fdir: 0 }, { to: [-36, RS.ankleY, 13], pole: [1, -1, 0.2] }] : [{ to: [-36, RS.ankleY, 13], pole: [1, -1, 0.2] }, { to: [30, 12, -40], pole: [0, 1, 0.4], fdir: 0 }],
      arms: sd > 0 ? [hand(20, 1), hand(20)] : [hand(20), hand(20, 1)] });
    return Object.assign({ zs: 13, keys: [[0, bear], [0.25, out(1)], [0.5, bear], [0.75, out(-1)], [1, bear]], equip: 'none', noPath: true, view0: 'three', cam: { k: 0.8 } },
      _mSeq([['Sit out', 0.6, 0, 0.25, { abs: 0.8, obliques: 1, delts: 0.6, glutes: 0.4 }, 'From all fours, knees up, thread one leg through under the body and kick it out, turning.'], ['Back', 0.5, 0.25, 0.5, { abs: 0.6, delts: 0.5 }, 'Bring it back to all fours.'],
        ['Sit out', 0.6, 0.5, 0.75, { abs: 0.8, obliques: 1, delts: 0.6, glutes: 0.4 }, 'Now the other leg, the other way.'], ['Back', 0.5, 0.75, 1, { abs: 0.6, delts: 0.5 }, 'Back to all fours.']], [0, 2])); }
  /* feat 778 — over: the box or the bar lies across in front, beyond the hands of the burpee (it sat under them, the feet
     stayed put while a sideways jump over the bar moved the body, and the walk back went through the box). The athlete
     jumps over it (onto the box and off), turns round, does the next burpee facing it from the far side, jumps back and
     turns round again. M: the middle of the obstacle; the far half is the near half mirrored about it, turned 180. */
  const st = [0, RS.ankleY], up = [1, 0.1, 0.3], dn = [0, 1, 0], tr = o.travel, over = tr === 'box' || tr === 'bar', M = tr === 'box' ? 102 : 78, TX = tr === 'broad' ? 70 : 0, bm = { quads: 0.6, glutes: 0.5 }, jm = { quads: 1, glutes: 1, calves: 0.9 };
  const P = { stand: [[-1, RS_HIP - 0.4], 88, st, 0, [1, 81, 24], [0, -1, 0.3], up], reach: [[-12, 66], 55, st, 0, [24, 44, 22], [-0.3, -0.2, 1], up], squat: [[-20, 32], 40, st, 0, [36, 3, 20], [-0.3, 0.3, 1], up],
    plank: [[-11, 49], 20, [-93.8, 19], -76, [40, 3, 20], [-1, 0.3, 0.6], dn], chest: [[-6, 23.9], 3.2, [-93.8, 19], -76, [40, 3, 20], [-1, 0.5, 0.7], dn], air: [[-1, 116], 90, [0, 28], -62, [0, 232, 16], [0.4, -0.3, 1], up],
    load: [[-12, 66], 50, st, 0, [-20, 70, 24], [0, -1, 0.3], up], tair: [[TX * 0.5, RS_HIP + (tr === 'box' ? 40 : 26)], 84, [TX * 0.5 + 4, tr === 'box' ? 62 : 40], -30, [TX * 0.5 + 10, 150, 20], [0.3, -0.3, 1], up], tland: [[TX - 12, 66], 58, [TX, RS.ankleY], 0, [TX + 30, 90, 20], [0, -1, 0.3], up] };
  const steps = [['stand']], add = (q, lab, sec, m, cue, pz, yaw) => steps.push([q, lab, sec, m, cue, pz || 0, yaw || 0]);
  add('reach', 'Drop', 0.25, bm, 'Bend and reach for the floor in front of the feet.'); add('squat', 'Drop', 0.25, bm, 'Hands to the floor just in front of the feet.');
  add('plank', 'Kick back', 0.4, { abs: 0.8, delts: 0.6, pecs: 0.5, triceps: 0.5 }, 'Jump the feet back to a straight plank. No sagging hips.');
  if (o.pushUp) { add('chest', 'Chest down', 0.35, { pecs: 1, triceps: 0.8, delts: 0.6, abs: 0.6 }, 'Lower the chest all the way to the floor.'); add('plank', 'Push up', 0.35, { pecs: 1, triceps: 0.9, delts: 0.6, abs: 0.6 }, 'Push back up to the plank.'); }
  add('squat', 'Jump in', 0.4, { abs: 0.9, quads: 0.6, delts: 0.5 }, 'Snap the feet back under the hips, landing flat-footed.');
  if (over) { const Pq = (q, dx) => [[q[0][0] + dx, q[0][1]], q[1], [q[2][0] + dx, q[2][1]], q[3], [q[4][0] + dx, q[4][1], q[4][2]], q[5], q[6]], mir = q => Pq(q, 2 * (M - q[0][0])), what = tr === 'box' ? 'box' : 'bar', sh = 22, squatF = [[sh - 20, 32], 40, [sh, RS.ankleY], 0, [sh + 22, 3, 20], [-0.3, 0.3, 1], up];
    steps.forEach(x => { x[0] = x[0] === 'stand' ? Pq(P.stand, sh) : x[0] === 'reach' ? Pq(P.reach, sh) : x[0] === 'squat' ? squatF : x[0]; });   /* the feet jump in close to the hands: the athlete stands nearer the obstacle, and the head stays short of it on the way down */
    Object.assign(P, tr === 'box' ? { jon: [[M - 36, RS_HIP + 38], 84, [M - 30, 62], -30, [M - 34, 236, 16], [0.4, -0.3, 1], up], onbox: [[M - 10, 116], 60, [M, 57], 0, [M + 20, 140, 20], [0, -1, 0.3], up], joff: [[M + 36, 50 + RS_HIP - 4], 84, [M + 36, 66], -30, [M + 38, 246, 16], [0.4, -0.3, 1], up] }
      : { tair: [[M, RS_HIP + 22], 84, [M + 2, 38], -30, [M + 4, 226, 16], [0.4, -0.3, 1], up] }, { far: [[2 * M - sh - 12, 66], 58, [2 * M - sh, RS.ankleY], 0, [2 * M - sh + 30, 90, 20], [0, -1, 0.3], up] });
    add(Pq(P.reach, sh), 'Stand', 0.2, bm, 'Rise, the chest coming up.'); add(Pq(P.stand, sh), 'Stand', 0.2, bm, 'Stand up tall, facing the ' + what + '.'); add(Pq(P.load, sh), 'Load', 0.35, { quads: 0.6, glutes: 0.6 }, 'Dip and swing the arms back.');
    if (tr === 'box') { add('jon', 'Jump on', 0.3, jm, 'Jump onto the box, the knees driving up.'); add('onbox', 'On the box', 0.25, { quads: 0.7, glutes: 0.6 }, 'Both feet land on top.'); add('joff', 'Jump off', 0.3, jm, 'Straight off the far side.'); }
    else add('tair', 'Jump over', 0.4, jm, 'Jump forward over the bar, both feet together.');
    add('far', 'Land', 0.35, { quads: 0.8, glutes: 0.6 }, 'Land softly on both feet.'); add(Pq(P.stand, 2 * M - sh), 'Stand', 0.3, bm, 'Stand up.');
    const near = steps.slice(1); add(mir(Pq(P.stand, sh)), 'Turn round', 0.5, bm, 'Turn round to face the ' + what + ' again.', 0, 180);
    near.forEach(x => { const q = typeof x[0] === 'string' ? P[x[0]] : x[0]; add(mir(q), x[1], x[2], x[3], x[4], 0, 180); });
    add(Pq(P.stand, sh), 'Turn round', 0.5, bm, 'Turn round: back where you started.', 0, 360); }
  else if (tr) { add('reach', 'Stand', 0.2, bm, 'Rise, the chest coming up.'); add('stand', 'Stand', 0.2, bm, 'Stand up tall.'); add('load', 'Load', 0.35, { quads: 0.6, glutes: 0.6 }, 'Dip and swing the arms back.');
    add('tair', 'Jump', 0.4, jm, 'Jump forward as far as you can.'); add('tland', 'Land', 0.35, { quads: 0.8, glutes: 0.6 }, 'Land softly on both feet.'); add('stand', 'Back', 0.9, { quads: 0.3 }, 'Walk back for the next one.'); }
  else if (o.noJump) { add('reach', 'Stand', 0.25, bm, 'Rise, the chest coming up.'); add('stand', 'Stand', 0.25, bm, 'Stand up; no jump.'); }
  else { add('air', 'Jump', 0.4, { quads: 1, glutes: 0.9, calves: 0.9 }, 'Drive up and leave the floor, arms overhead.'); add('stand', 'Land', 0.4, { quads: 0.6, calves: 0.5 }, 'Land softly and go straight into the next rep.'); }
  const n = steps.length - 1, Q = q => typeof q === 'string' ? P[q] : q;
  const keys = steps.map((x, i) => { const q = Q(x[0]); return [i / n, { pelvis: q[0], pz: x[5] || 0, yaw: x[6] || 0, trunk: q[1], legs: { to: [q[2][0], q[2][1], 12], pole: q[6], fdir: q[3] }, arms: { to: q[4], pole: q[5] } }]; });
  const rows = steps.slice(1).map((x, i) => [x[1], x[2], i / n, (i + 1) / n, x[3], x[4]]), mA = 0, mB = rows.findIndex(r => r[0] === 'Jump' || r[0] === 'Stand');
  const props = (tr === 'box' ? rsProp.box(M - 25, M + 25, 50, 30) : tr === 'bar' ? [['cap', [M, 22.5, -100], [M, 22.5, 100], 1.4, 1.4, 'steel'], ['disc', [M, 22.5, -92], 22.5, 'z', 'p20', 4], ['disc', [M, 22.5, 92], 22.5, 'z', 'p20', 4]] : []).concat(o.bagUnder ? [['cap', [26, 12, -22], [26, 12, 22], 11, 11, 'canvas']] : []);
  return Object.assign({ zs: 13, keys, equip: o.load ? 'dumbbell' : 'none', load: o.load ? 15 : 0, dbAxis: 'x', track: 'hip', cam: over ? { k: 0.46, dx: -Math.round(M * 0.62) } : tr ? { k: 0.62, dx: -20 } : { k: 0.7, dx: 24 }, props: props.length ? props : undefined },   // feat 705 — load: a dumbbell in each hand (devil press, man maker)
    _mSeq(rows, [mA, mB]));
};

RS_MOTIONS['slam'] = (eq, o) => {
  const feet = _mFeet(16), reach = RS.arm - 3;
  /* feat 705 — hammer: a sledgehammer (the handle along the arms, the head at the end) struck onto a tyre in front. */
  const hammer = o.hammer ? (J => { const a = J.arms[0], d = _rv.norm(_rv.sub(a.grip, a.sh)), h0 = _rv.add(a.grip, _rv.mul(d, 72)), head = [h0[0], Math.max(h0[1], 27), h0[2]];   // the head lands on the tyre, not through the floor
    return [['cap', _rv.sub(a.grip, _rv.mul(d, 6)), head, 1.6, 1.6, 'wood', 0.3], ['cap', _rv.add(head, [0, 0, -8]), _rv.add(head, [0, 0, 8]), 5, 5, 'steel', 0.3], ['box', 58, 142, 0, 22, -42, 42, 'pad']]; }) : null;
  return Object.assign({ zs: 16, keys: [[0, { pelvis: [-16, 58], trunk: 40, legs: feet, arms: { to: o.hammer ? [50, 62, 8] : [16, 28, 8], pole: [0, -1, 0.6] }, look: 20 }], [0.5, { pelvis: [-9, 86], trunk: 74, legs: feet, arms: { to: [44, 120, 8], pole: [0.2, -0.8, 0.7] }, look: 6 }], [1, { pelvis: [-1, RS_HIP + 1], trunk: 92, legs: Object.assign({}, feet, { to: [0, RS.ankleY + 3, 16], fdir: -18 }), arms: o.swing ? [{ to: [-16, 178, 30], pole: [0.2, -0.8, 0.7] }, { to: [-12, 160, -24], pole: [0.2, -0.8, 0.7] }] : { to: [-4, RS_HIP + 1 + RS.trunk + reach, 8], pole: [0.5, -0.3, 1] }, look: -8 }]], equip: hammer ? 'none' : 'ball', ballR: 12, load: 9, props: hammer, cam: { k: 0.72 } },
    _mSeq([['Lift', 0.9, 0, 1, { delts: 0.8, traps: 0.5, glutes: 0.6, quads: 0.5, abs: 0.5 }, 'Scoop the ball up and reach tall, rising onto the toes.'],
      ['Overhead', 0.2, 1, 1, { abs: 0.7, lats: 0.7, delts: 0.5 }, 'Fully stretched: arms long, ribs down.'],
      ['Slam', 0.3, 1, 0, { abs: 1, lats: 1, triceps: 0.6, glutes: 0.5 }, 'Throw the ball at the floor with the whole body: hips back, abs crunch, arms follow through.'],
      ['Catch', 0.5, 0, 0, { quads: 0.5, erectors: 0.5 }, 'Hinge and squat to pick it up with a flat back.']], [2, 2]));
};

RS_MOTIONS['throw'] = (eq, o) => {
  const feet = _mFeet(18);
  return Object.assign({ zs: 18, keys: [[0, { pelvis: [-22, 54], trunk: 48, legs: feet, arms: { to: [2, 26, 7], pole: [0, -1, 0.6] }, look: 16 }], [1, { pelvis: [-1, RS_HIP + 1], trunk: o.back ? 112 : 96, legs: Object.assign({}, feet, { to: [0, RS.ankleY + 3, 18], fdir: -18 }), arms: { to: o.back ? [-34, 196, 7] : o.swing ? [62, 136, 4] : [10, 204, 7], pole: [0.5, -0.5, 1] }, look: o.back ? 36 : o.swing ? 0 : -20 }]], equip: o.swing ? 'kettlebell' : 'ball', ballR: 12, load: o.swing ? 12 : 6, kbOne: true, cam: { k: 0.72 } },   // feat 709 — swing: a kettlebell, let go forward at chest height
    _mSeq([['Load', 0.7, 1, 0, { quads: 0.6, glutes: 0.6, hams: 0.5, erectors: 0.5 }, 'Hinge and swing the ball back between the legs; arms long.'],
      ['Throw', 0.35, 0, 1, { glutes: 1, quads: 0.9, hams: 0.7, delts: 0.7, erectors: 0.6, calves: 0.7 }, 'Jump the hips through and let the arms carry the ball up and away.'],
      ['Release', 0.4, 1, 1, { delts: 0.5, abs: 0.5 }, 'Let go at full extension; follow through with the arms.']], [1, 1]));
};

RS_MOTIONS['load'] = (eq, o) => {
  const feet = Object.assign(_mFeet(24), { toeOut: 22 }), K = [[0, [-26, 52], 40, [24, 24]], [0.45, [-22, 50], 62, [22, 68]], [1, [-3, RS_HIP - 0.6], 96, [24, 128]]];   // feat 710 — the hands hug the bag in front, not inside the body
  const sh = !!o.shoulder, arm = (k) => sh && k[0] === 1 ? [{ to: [2, 150, 34], pole: [-0.3, -0.5, 1] }, { to: [4, 146, 2], pole: [-0.3, -0.5, 1] }] : { to: [k[3][0], k[3][1], 15], pole: [-0.3, -0.5, 1] };   // feat 705 — shoulder: the bag ends on one shoulder (the rig mirrors the second arm's z)
  if (o.over) K[2] = [1, [2, RS_HIP + 2], 96, [44, 150]];   // feat 710 — over: the bag is pushed up and over a bar in front
  return Object.assign({ zs: 24, keys: K.map(k => [k[0], { pelvis: k[1], trunk: k[2], legs: feet, arms: arm(k) }]), equip: 'ball', ballR: 19, load: 60, cam: { k: 0.9 },
    props: o.over ? [['cap', [54, 0, -60], [54, 128, -60], 3, 3, 'machine'], ['cap', [54, 0, 60], [54, 128, 60], 3, 3, 'machine'], ['cap', [54, 126, -60], [54, 126, 60], 2.4, 2.4, 'steel']] : null },
    _mSeq([['Hug', 0.8, 0, 0, { erectors: 0.6, forearms: 0.7, biceps: 0.5 }, 'Straddle it. Arms long under the widest part, chest on top.'],
      ['Lap', 1.2, 0, 0.45, _mPull, 'Pull it up the shins and sit it on the thighs. Re-grip over the top.'],
      ['Stand', 1.0, 0.45, 1, { glutes: 1, quads: 0.9, erectors: 0.8, biceps: 0.7, abs: 0.6 }, 'Drive the hips through and roll it up the chest.'],
      ['Top', 0.5, 1, 1, { glutes: 0.6, abs: 0.6, biceps: 0.6 }, 'Stand tall with it tight against the body.'],
      ['Lower', 1.5, 1, 0, { erectors: 0.6, quads: 0.5, biceps: 0.5 }, 'Reverse it: to the lap, then to the floor.']], [1, 2]));
};

RS_MOTIONS['tire-flip'] = (eq, o) => {
  const legs = (x) => [{ to: [x, RS.ankleY, 12], pole: [1, 0.1, 0.3] }, { to: [x - 34, 12, 12], pole: [1, -0.4, 0.2], fdir: -40 }];
  const tire = (J) => { const g = J.bar3, e = [150, 15, 0]; return [-30, 0, 30].map(z => ['cap', [g[0] + 4, g[1], z], [e[0], e[1], z], 15, 15, 'iron', -0.2]); };
  return Object.assign({ zs: 14, keys: [[0, { pelvis: [-24, 44], trunk: 40, legs: legs(8), arms: { to: [30, 14, 22], pole: [0, -1, 0.4] }, look: -10 }], [0.55, { pelvis: [10, 88], trunk: 60, legs: legs(30), arms: { to: [66, 104, 22], pole: [0, -1, 0.6] } }], [1, { pelvis: [34, 90], trunk: 62, legs: legs(52), arms: { to: [112, 128, 22], pole: [-0.4, -1, 0.6] } }]], equip: 'none', props: tire, cam: { k: 0.8, dx: -50 } },
    _mSeq([['Set', 0.8, 0, 0, { erectors: 0.6, quads: 0.5, biceps: 0.5 }, 'Chest against the tire, hands under it, hips low, back flat.'],
      ['Lift', 1.1, 0, 0.55, Object.assign({}, _mPull, { biceps: 0.6 }), 'Drive forward and up at 45°, like a tackle: push with the legs, do not curl it.'],
      ['Push over', 0.9, 0.55, 1, { pecs: 0.8, delts: 0.8, triceps: 0.8, quads: 0.7, glutes: 0.6 }, 'Flip the hands, step in and push it over.'],
      ['Reset', 1.5, 1, 0, {}, 'Walk up to it and set again.']], [1, 2]));
};

RS_MOTIONS['sled'] = (eq, o) => {
  if (o.pull) { const sx = 150, b = { pelvis: [-10, 82], trunk: 100, look: 6, arms: { to: [30, 90, 18], pole: [0, -1, 0.4] } }, f = { to: [14, RS.ankleY, 10], pole: [1, 0.2, 0.2] }, bk = { to: [-36, RS.ankleY + 10, 10], pole: [1, 0.2, 0.2] };   // feat 704 — the drag: facing the sled, leaning back, walking backwards
    return _mSpec({ keys: [[0, Object.assign({}, b, { legs: [f, bk] })], [1, Object.assign({}, b, { legs: [bk, f] })]], equip: 'none', noPath: true, cam: { dx: 70, k: 0.74 },
      props: J => [['box', sx - 20, sx + 40, 2, 8, -22, 22, 'iron'], ['disc', [sx + 10, 12, 0], 22.5, 'y', 'p25', 4]].concat(J.arms.map(a => ['cap', a.grip, [sx - 20, 8, 0], 0.8, 0.8, 'band', 0.2])) },
      { start: 'bottom', t: [0.6, 0.05, 0.6, 0.05], m: { quads: 1, glutes: 0.8, calves: 0.6, forearms: 0.6, traps: 0.4 }, lab: ['Step', 'Left', 'Step', 'Right'],
        cue: ['Step back with the other foot.', 'Face the sled, straps in the hands, arms long, sitting back.', 'Drive back through the front foot; quads do the work.', 'Short, steady steps; keep the straps tight.'] }); }
  const body = { pelvis: [-34, 78], trunk: 38, arms: { to: [44, 92, 20], pole: [0, -1, 0.4] }, look: -24 }, front = { to: [-18, RS.ankleY + 4, 9], pole: [1, 0.2, 0.2], fdir: -28 }, back = { to: [-92, 16, 9], pole: [1, -0.2, 0.2], fdir: -62 };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: [front, back] })], [1, Object.assign({}, body, { legs: [back, front] })]], equip: 'none', noPath: true, cam: { dx: 10 },
    props: [['box', 34, 96, 2, 8, -22, 22, 'iron'], ['cap', [46, 6, 20], [46, 104, 20], 2.4, 2.4, 'steel'], ['cap', [46, 6, -20], [46, 104, -20], 2.4, 2.4, 'steel'], ['disc', [72, 12, 0], 22.5, 'y', 'p25', 4], ['disc', [72, 17, 0], 22.5, 'y', 'p20', 4]] },
    { start: 'bottom', t: [0.6, 0.05, 0.6, 0.05], m: { quads: 1, glutes: 1, calves: 0.8, hams: 0.5, abs: 0.6, delts: 0.4 }, lab: ['Drive', 'Left', 'Drive', 'Right'],
      cue: ['Drive the other knee through.', 'Arms locked, body one straight line at 45° from head to back heel.', 'Push the ground back with each step: short, powerful strides.', 'Stay low; the hips never rise above the shoulders.'] });
};

RS_MOTIONS['carry'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell'], 'dumbbell');
  /* feat 689 — WHERE THE LOAD IS CARRIED: at the sides (farmer's), one side only (suitcase: the trunk leans a touch away
     and fights it), hugged or racked at the chest (front, zercher), or locked out overhead. It was always at the sides. */
  /* feat 739 — more holds. rack 'rack': a bell racked at each shoulder, resting outside the forearm; bottomsUp: one bell
     upside down at the shoulder, the forearm vertical; cross: one bell overhead, the other racked; zercher: the load in the
     crooks of the elbows; 'shoulder': a sandbag on one shoulder, both hands steadying it; bagHang: a sandbag hanging from
     one handle; 'bar': a (thick) barbell held at the thighs; frame / rickshaw / trapbar: the frame the hands lift; a hold
     (tempo 'hold') stands still instead of walking. */
  const zer = o.rack === 'zercher', rk2 = o.rack === 'rack', bu = !!o.bottomsUp, shoulder = o.rack === 'shoulder', bar = o.rack === 'bar', still = o.tempo === 'hold';
  if (zer || bar) eq = 'barbell'; if (o.trapbar || o.frame) eq = 'none';
  const front = o.rack === 'front', oh = !!o.overhead, one = !!o.uni || bu || shoulder;
  const side = { f: 0, a: 8, e: 4 }, chest = { to: [15, -13, -12.5], rel: true, pole: [0, -1, 0.8] }, up = { f: 176, a: 14, e: 4 }, rack = { to: [12, -4, -6], rel: true, pole: [0, -1, 0.2] };
  const back = o.rack === 'back', pack = !!o.pack, arms = back ? { grip: 40, pole: [-0.6, -1, 0.3] } : pack ? { to: [10, 140, 14], pole: [0, -1, 0.3] } : zer ? { grip: 18, pole: [-0.2, -1, 0.6] } : bar ? { grip: 24, pole: [-0.4, -1, 0.3] }
    : shoulder ? [{ to: [-2, 16, 4], rel: true, pole: [0, -1, 0.6] }, { to: [12, 12, -30], rel: true, pole: [0, -1, 0.2] }] : bu ? [{ to: [16, 6, -2], rel: true, pole: [0, -1, 0.3] }, side] : o.cross ? [up, rack] : rk2 ? rack
    : oh ? (one ? [up, { f: 0, a: 30, e: 10 }] : up) : front ? chest : one ? [side, { f: 0, a: 26, e: 8 }] : side;   // cross: one overhead, one racked; back: a yoke across the shoulders; pack: hands on the straps
  const body = Object.assign({ pelvis: [-1, 92], trunk: back ? 84 : 89, lean: one && !oh && !bu && !shoulder ? -3 : shoulder ? 3 : 0, arms, shrug: front || oh || back || pack || zer || rk2 || bu || shoulder || o.cross ? 0 : 1 }, back ? { barS: [-5, 3] } : zer ? { barS: [13, -31] } : bar ? { barH: [12, -12] } : {}),
    fwd = { to: [22, RS.ankleY, 9], pole: [1, 0.1, 0.2] }, bk = { to: [-26, 13, 9], pole: [1, -0.3, 0.2], fdir: -36 }, st = _mFeet(12);
  const trapP = J => { const g = J.arms.map(a => a.grip), c = [(g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2], y = c[1], V = [[30, 0], [15, 34], [-15, 34], [-30, 0], [-15, -34], [15, -34]].map(v => [c[0] + v[0], y, v[1]]);
    return V.map((v, i) => ['cap', v, V[(i + 1) % 6], 1.6, 1.6, 'steel']).concat([1, -1].reduce((r, k) => r.concat([['cap', [c[0] - 8, y, 29 * k], [c[0] + 8, y, 29 * k], 1.9, 1.9, 'steel'], ['cap', [c[0], y, 34 * k], [c[0], y, 72 * k], 2.4, 2.4, 'steel'], ['disc', [c[0], y, 54 * k], 22.5, 'z', 'p25', 4]]), [])); };
  const frameP = J => { const a = J.arms[0].grip, b = J.arms[1].grip, ta = o.rickshaw ? [a[0] - 118, 6, a[2]] : [a[0] - 100, a[1], a[2]], tb = o.rickshaw ? [b[0] - 118, 6, b[2]] : [b[0] - 100, b[1], b[2]];
    return [['cap', [a[0] + 14, a[1], a[2]], ta, 2.2, 2.2, 'machine'], ['cap', [b[0] + 14, b[1], b[2]], tb, 2.2, 2.2, 'machine'], ['cap', ta, tb, 2.2, 2.2, 'machine'], ['disc', [(ta[0] + tb[0]) / 2 + 12, (ta[1] + tb[1]) / 2 + 20, 0], 22.5, 'z', 'p25', 5]]; };
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: still ? st : [fwd, bk] })], [1, Object.assign({}, body, { legs: still ? st : [bk, fwd] })]], equip: back ? 'barbell' : pack ? 'none' : eq, load: back ? [25, 25, 25] : _mLoad(eq, [25, 20], 36), dbAxis: 'x', noPath: true,
    props: pack ? J => [['box', J.shd[0] - 22, J.shd[0] - 6, J.shd[1] - 40, J.shd[1] + 2, -14, 14, 'pad']] : o.trapbar ? trapP : o.frame ? frameP : null,   // a yoke's frame is drawn by the yoke implement (named in the title)
    uni: one || front, kbUp: oh || !!o.cross || bu, kbHold: o.cross ? ['up', 'rack'] : rk2 ? ['rack', 'rack'] : bu ? ['up', 'down'] : null, cam: oh || o.cross ? { k: 0.76 } : undefined,
    gearAt: shoulder ? (J => [J.arms[0].sh[0] - 2, J.arms[0].sh[1] + 10, J.arms[0].sh[2] + 3]) : undefined, gearAxis: shoulder ? 'x' : o.bagHang ? 'y' : undefined, noHug: oh || !!o.bagHang || zer || shoulder },   // uni: only the first hand draws its weight (one bell at the chest, or the one suitcase)
    { start: 'bottom', t: still ? [0.6, 0.4, 0.6, 20] : [0.55, 0.05, 0.55, 0.05], m: { forearms: 1, traps: 0.9, abs: 0.7, obliques: 0.6, glutes: 0.5, calves: 0.5 }, lab: still ? ['Set down', 'Grip', 'Lift', 'Hold'] : ['Step', 'Left', 'Step', 'Right'],
      cue: ['Short, quick steps.', 'Stand tall: shoulders back and down, ribs stacked over the hips.', 'Crush the handles. The weights must not swing or pull you sideways.', 'Eyes ahead, breathe behind the brace.'] });
};

RS_MOTIONS['getup'] = (eq, o) => {
  const K = [
    [0, [20, 11], 180, [{ to: [56, RS.ankleY, 14], pole: [0, 1, 0.2] }, { to: [108, 6, 14], pole: [0, 1, 0], fdir: 80 }], [-31.8, 78, 20], [-10, 5, 58]],
    [0.3, [20, 11], 140, [{ to: [56, RS.ankleY, 14], pole: [0, 1, 0.2] }, { to: [108, 6, 14], pole: [0, 1, 0], fdir: 80 }], [-19.7, 110, 20], [-30, 4, 44]],
    [0.55, [18, 30], 136, [{ to: [56, RS.ankleY, 14], pole: [0, 1, 0.2] }, { to: [100, 6, 14], pole: [0, 1, 0], fdir: 80 }], [-6, 141, 20], [-26, 4, 40]],
    [0.8, [10, 52], 90, [{ to: [40, RS.ankleY, 12], pole: [1, 0.3, 0.2] }, { to: [-32, 8, 12], pole: [0.3, -1, 0], fdir: 180 }], [10, 169, 20], [11, 44, 26]],
    [1, [-1, RS_HIP - 0.4], 89, [{ to: [0, RS.ankleY, 12], pole: [1, 0.1, 0.3] }, { to: [0, RS.ankleY, 12], pole: [1, 0.1, 0.3] }], [-1, 213, 20], [0, 82, 25]]];
  const all = { glutes: 0.7, abs: 0.9, obliques: 0.8, delts: 0.9, triceps: 0.6, quads: 0.6 };
  /* feat 770 — the bell rests on the back of the forearm, behind the wrist (it stood straight up from the fist, which is
     the bottoms-up get-up; bu keeps that). half: up to the hand and the bridge, then back; situp: only the roll to the
     elbow, repeated; bent: the old style, the arm bent with the bell at the shoulder on the floor, pressed out as the body
     comes up; stand: the get-up with nothing in the fist. */
  const KS = o.situp ? [K[0], K[1]] : o.half ? [K[0], K[1], K[2]] : K, n = KS.length - 1, bell = o.stand ? 'none' : eq === 'dumbbell' ? 'dumbbell' : 'kettlebell';
  const wArm = i => o.bent && i < 2 ? { to: i ? [10, 50, 6] : [12, 32, 8], rel: true, pole: [0.3, -0.3, 1] } : { to: [0, 66.5, 0.5], rel: true, pole: [0.3, -0.3, 1] };   /* bent: pressed out of the bottom */
  const kbDir = o.bu ? undefined : (J, i, a) => { const u = _rv.norm(_rv.sub(a.grip, a.el || a.sh)); return _rv.norm([-0.85 - 0.35 * u[0], -0.25 - 0.35 * u[1], 0.45 - 0.35 * u[2]]); };
  if (o.situp || o.half) return Object.assign({ zs: 12, keys: KS.map((k, i) => [i / n, { pelvis: k[1], trunk: k[2], legs: k[3], arms: [wArm(i), { to: k[5], pole: [-1, 0, 0.5] }], look: -12 }]), equip: bell, uni: true, kbUp: true, kbDir, dbAxis: 'z', load: 16, cam: { k: 0.76, dx: -10 } },
    _mSeq(o.situp ? [['To the elbow', 1.5, 0, 1, all, 'Punch the bell at the ceiling and roll up onto the opposite elbow, eyes on the bell.'], ['Back down', 1.5, 1, 0, all, 'Lower back to the floor just as slowly, the arm still vertical.']]
      : [['To the elbow', 1.5, 0, 0.5, all, 'Punch the bell at the ceiling and roll up onto the opposite elbow.'], ['To the hand, bridge', 1.5, 0.5, 1, all, 'Straighten the support arm and drive the hips high.'], ['Reverse', 3.0, 1, 0, all, 'Lower the hips, back to the elbow and down; the arm stays locked.']], o.situp ? [0, 0] : [0, 1]));
  return Object.assign({ zs: 12, keys: K.map((k, i) => [k[0], { pelvis: k[1], trunk: k[2], legs: k[3], arms: [wArm(i), { to: k[5], pole: [-1, 0, 0.5] }], look: -12 }]) /* feat 735 — the weight arm straight up from its shoulder in every position (its fixed points were out of reach) */, equip: bell, uni: true, kbUp: true, kbDir, dbAxis: 'z', load: 16, cam: { k: 0.72, dx: -10 } },
    _mSeq([['To the elbow', 1.5, 0, 0.3, all, o.bent ? 'The bell at the shoulder, the elbow bent; roll up onto the opposite elbow as the arm starts to press.' : 'Punch the weight at the ceiling and roll up onto the opposite elbow. Eyes on the bell.'],
      ['To the hand, bridge', 1.5, 0.3, 0.55, all, 'Straighten the support arm, then drive the hips high off the planted foot.'],
      ['Sweep to the knee', 1.5, 0.55, 0.8, all, 'Sweep the straight leg back under you and kneel. Take the hand off the floor and come tall.'],
      ['Stand', 1.5, 0.8, 1, Object.assign({}, all, { quads: 1, glutes: 1 }), o.bent ? 'Stand up out of the lunge, the arm locked now: it was pressed out on the way up.' : 'Stand up out of the lunge. The arm stays locked and vertical the whole way.'],
      ['Reverse', 6.0, 1, 0, all, o.stand ? 'Go back down through every position; the fist stays up as if it held the bell.' : 'Go back down through every position, just as slowly.']], [0, 3]));
};

RS_MOTIONS['mace'] = (eq, o) => {
  const body = _mStand({ zs: 16 }), a0 = o.coil ? [13, 127, 3.5] : [16, 122, 3.5], a1 = o.coil ? [-2, 160, 6] : [-5, 166, 7];   /* feat 773 — coil: choked up, wound tight to the head */
  /* feat 701 — club: an Indian club (wooden, short, swelling to a fat end) instead of the steel mace. mode pendulum:
     the club or mace hangs down in front and swings side to side like a pendulum, the hands low. */
  const club = !!o.club, L = club ? 62 : o.coil ? 72 : 100, imp = (g, d) => { const tip = [g[0] + L * d[0], g[1] + L * d[1], (g[2] || 0) + L * d[2]], b0 = [g[0] - 8 * d[0], g[1] - 8 * d[1], (g[2] || 0) - 8 * d[2]];
    return club ? [['cap', b0, tip, 1.6, 5.5, 'wood', 0.3]] : [['cap', b0, tip, 1.6, 1.6, 'steel', 0.3], ['ball', tip, 9, 'iron', 0.3]]; };
  /* feat 719 — clubs in one hand (one) or a club in each hand (pair); otherwise both hands on one club */
  const one = club && !!(o.one || o.uni), pair = club && !!o.pair, A = (t, pl) => { const a = { to: [t[0], t[1], pair ? 17 : one ? t[2] + 8 : t[2]], pole: pl }; return one ? [a, { f: 0, a: 8, e: 6 }] : a; },
    clubs = (J, d) => (one ? [J.arms[0].grip] : pair ? J.arms.map(a => a.grip) : [J.bar3]).reduce((r, g) => r.concat(imp(g, d)), []);
  /* feat 744 — mode '102': the 10-to-2. The hands stay up in front of the forehead, shifting a little from side to side,
     while the mace hangs behind the back and swings across it like a pendulum, never coming round to the front. */
  /* feat 772 — CLUB PATTERNS AS POSES. pat: a list of poses, each the hands (one hand, two on one club, or a club in each)
     and where the club points; between poses it turns from one to the next, swinging out on the way the more the two
     directions oppose. mill (side 'in' or 'out'): up past the head, dropped behind the back, round the inside or the outside
     and back to the order; altmill: the two clubs milling in turn, one behind the back while the other is in front;
     shield: the club swept up across the body to the far shoulder, upright like a shield (ordshield: a short front
     pendulum first); order: the front rest and its short pendulum; flag: out to the side at arm's length, level; booster:
     dip and drive it overhead; swipe: from overhead down between the legs and back up (plus: then a cast); halo: the club
     carried flat round the head, weighted end leading; anyhow: one club pressed overhead, then the other; gama: both cast
     behind the back at once, the clubs crossing; side: swung out and in across one hip; cross: swung diagonally across
     the body. */
  const sm = x => { const c = Math.min(1, Math.max(0, x)); return c * c * (3 - 2 * c); }, F = { f: 0, a: 8, e: 6 }, UP = [0.1, 1, 0];
  const turn = (p, q, f, sd) => { const w = Math.max(0, -(p[0] * q[0] + p[1] * q[1] + p[2] * q[2])) * 4 * f * (1 - f); return _rv.norm([p[0] + (q[0] - p[0]) * f + 0.7 * w, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f + sd * 0.7 * w]); };
  const flow = (P, rows, main, more) => { const keys = P.map(q => [q[0], Object.assign({}, body, q[3] || {}, { arms: q[1] })]), held = J => one ? [J.arms[0].grip] : pair ? J.arms.map(a => a.grip) : [J.arms[0].grip.map((v, i) => (v + J.arms[1].grip[i]) / 2)];
    const dirAt = (s0, k) => { let i = 0; while (i < P.length - 2 && s0 > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], f = sm((s0 - a[0]) / ((b[0] - a[0]) || 1)), pk = d => Array.isArray(d[0]) ? d[k] : d; return turn(_rv.norm(pk(a[2])), _rv.norm(pk(b[2])), f, k ? -1 : 1); };
    return Object.assign({ zs: 16, keys, equip: 'none', noPath: true, cam: { k: 0.74 }, uni: one, props: J => held(J).reduce((r, g, k) => r.concat(imp(g, dirAt(J.s, k))), []) }, more || {}, _mSeq(rows, main)); };
  const W1 = (q, pl) => [{ to: q, pole: pl || [0, -1, 0.5] }, F], W2 = (c, pl) => [{ to: [c[0], c[1], c[2] + 3.5], pole: pl || [0, -1, 0.5] }, { to: [c[0], c[1], -(c[2] - 3.5)], pole: pl || [0, -1, 0.5] }];
  const ORD = [22, 118, 18], BEH = [-2, 170, 14], OVR = [4, 206, 18], BEHd = [-0.3, -0.95, 0.05], cm = { delts: 0.8, forearms: 0.9, lats: 0.5, abs: 0.5, obliques: 0.4 };
  if (club && o.pat) { const P2 = o.pat;
    if (P2 === 'mill') { const inside = o.side === 'in', SIDE = inside ? W1([22, 128, -8]) : W1([6, 144, 62], [0, -1, 0.3]), SIDEd = inside ? [0.1, -0.5, -0.86] : [0.1, -0.5, 0.86];
      return flow([[0, W1(ORD), UP], [0.25, W1(OVR, [0.3, -0.3, 1]), [0, 1, 0]], [0.5, W1(BEH, [0.3, 1, 1]), BEHd], [0.75, SIDE, SIDEd], [1, W1(ORD), UP]],
        [['Up', 0.6, 0, 0.25, cm, 'From the order, lift the club up past the head.'], ['Drop behind', 0.6, 0.25, 0.5, cm, 'Let it drop behind the back, the hand by the ear, the elbow high.'], ['Round', 0.6, 0.5, 0.75, cm, inside ? 'Circle it round the inside, across in front of the body.' : 'Circle it round the outside of the shoulder.'], ['To the order', 0.6, 0.75, 1, cm, 'Bring it back up to the order, upright.']], [0, 2]); }
    if (P2 === 'altmill') { const OUTd = [0.1, -0.5, 0.86], OUTd1 = [0.1, -0.5, -0.86], BEHd1 = [-0.3, -0.95, -0.05], A = (a, b) => [{ to: a[0], pole: a[1] }, { to: b[0], pole: b[1] }], o2 = [ORD, [0, -1, 0.5]], b2 = [BEH, [0.3, 1, 1]], v2 = [OVR, [0.3, -0.3, 1]], s2 = [[6, 144, 62], [0, -1, 0.3]];
      return flow([[0, A(b2, o2), [BEHd, UP]], [0.25, A(s2, v2), [OUTd, [0, 1, 0]]], [0.5, A(o2, b2), [UP, BEHd1]], [0.75, A(v2, s2), [[0, 1, 0], OUTd1]], [1, A(b2, o2), [BEHd, UP]]],
        [['Round', 0.7, 0, 0.25, cm, 'One club circles out round the shoulder while the other rises past the head.'], ['Switch', 0.7, 0.25, 0.5, cm, 'The first comes up to the front as the second drops behind the back.'], ['Round', 0.7, 0.5, 0.75, cm, 'And the other way: the second circles out, the first rises.'], ['Switch', 0.7, 0.75, 1, cm, 'Keep them turning in turn, never both behind at once.']], [0, 1], { uni: false }); }
    if (P2 === 'shield' || P2 === 'ordshield') { const SH = W1([20, 150, -4], [0.2, -1, 0.3]), SHd = [-0.15, 1, -0.2], DP = W1([26, 112, 18]), DPd = [0.85, -0.5, 0];
      const P = P2 === 'shield' ? [[0, W1(ORD), UP], [0.5, SH, SHd], [1, W1(ORD), UP]] : [[0, W1(ORD), UP], [0.25, DP, DPd], [0.5, W1(ORD), UP], [0.75, SH, SHd], [1, W1(ORD), UP]];
      return flow(P, P2 === 'shield' ? [['Shield', 0.9, 0, 0.5, cm, 'Sweep the club up across the body to the far shoulder, upright, like raising a shield.'], ['Back', 0.9, 0.5, 1, cm, 'And back down across to the order.']]
        : [['Pendulum', 0.5, 0, 0.25, cm, 'From the order, let the club tip forward in a short pendulum.'], ['Order', 0.5, 0.25, 0.5, cm, 'Back up to the order.'], ['Shield', 0.8, 0.5, 0.75, cm, 'Then straight into the shield: up across to the far shoulder.'], ['Back', 0.8, 0.75, 1, cm, 'And back to the order.']], [0, P2 === 'shield' ? 0 : 2]); }
    if (P2 === 'order') return flow([[0, W2([20, 124, 0]), UP], [0.5, W2([24, 118, 0]), [0.85, -0.5, 0]], [1, W2([20, 124, 0]), UP]],
      [['Pendulum', 0.6, 0, 0.5, cm, 'From the order, let the club tip forward and down in a short pendulum.'], ['Back to the order', 0.6, 0.5, 1, cm, 'Bring it back up to the order: upright, close, the club\'s neutral home.']], [0, 0]);
    if (P2 === 'flag') return flow([[0, W1(ORD), UP], [0.5, W1([2, 146, 84], [0, -1, 0.2]), [0, 0.05, 1]], [1, W1(ORD), UP]],
      [['Flag', 0.9, 0, 0.5, cm, 'Take the club out to the side at arm\'s length, its weighted end level and pointing out.'], ['Back', 0.9, 0.5, 1, cm, 'Bring it back in to the order.']], [0, 0], { cam: { k: 0.72 } });
    if (P2 === 'booster') return flow([[0, W2([20, 124, 0]), UP], [0.3, W2([20, 115, 0]), UP, { pelvis: [-3, RS_HIP - 9] }], [0.6, W2([4, 200, 0], [0.3, -0.3, 1]), [-0.1, 1, 0]], [1, W2([20, 124, 0]), UP]],
      [['Dip', 0.4, 0, 0.3, { quads: 0.7, abs: 0.5 }, 'Both hands on the club at the chest: dip at the knees.'], ['Drive', 0.4, 0.3, 0.6, Object.assign({}, cm, { quads: 0.9, glutes: 0.7 }), 'Drive up through the legs and send the club overhead.'], ['Lower', 0.9, 0.6, 1, cm, 'Bring it back down to the chest.']], [0, 1]);
    if (P2 === 'swipe') { const OV = W2([2, 196, 0], [0.3, -0.3, 1]), OVd = [-0.3, 0.95, 0], MD = W2([30, 108, 0]), MDd = [0.8, 0.6, 0], HK = W2([-4, 56, 0], [0, -0.3, 1]), HKd = [-0.55, -0.84, 0], mb = { pelvis: [-8, RS_HIP - 4], trunk: 72 }, hb = { pelvis: [-24, 80], trunk: 36, look: -10 };
      const P = o.plus ? [[0, OV, OVd], [0.15, MD, MDd, mb], [0.3, HK, HKd, hb], [0.45, MD, MDd, mb], [0.6, OV, OVd], [0.8, W2([-2, 172, 0], [0.3, 1, 1]), [-0.3, -0.95, 0]], [1, OV, OVd]] : [[0, OV, OVd], [0.25, MD, MDd, mb], [0.5, HK, HKd, hb], [0.75, MD, MDd, mb], [1, OV, OVd]];
      const sw = Object.assign({}, cm, { glutes: 0.9, hams: 0.8 });
      return flow(P, o.plus ? [['Swipe down', 0.5, 0, 0.3, sw, 'Drive the club down from overhead and between the legs.'], ['Swipe up', 0.5, 0.3, 0.6, sw, 'Snap the hips and swing it back up overhead.'], ['Cast', 0.6, 0.6, 0.8, cm, 'Let it drop behind the back in a cast.'], ['Up', 0.6, 0.8, 1, cm, 'And back up overhead, into the next swipe.']]
        : [['Swipe down', 0.6, 0, 0.5, sw, 'Drive the club down from overhead, between the legs as the hips hinge back.'], ['Swipe up', 0.6, 0.5, 1, sw, 'Snap the hips and swing it back up overhead.']], [0, 1]); }
    if (P2 === 'halo') { const C = (th, d) => [th / 360, W2([16 * Math.cos(th * Math.PI / 180), 168 + 4 * Math.abs(Math.sin(th * Math.PI / 180)), 16 * Math.sin(th * Math.PI / 180)], [0.3, -0.3, 1]), d];
      return flow([C(0, [0, 0, 1]), C(90, [-1, 0, 0]), C(180, [0, 0, -1]), C(270, [1, 0, 0]), C(360, [0, 0, 1])],
        [['Round', 0.6, 0, 0.5, cm, 'Carry the club flat round the head, weighted end leading.'], ['Round', 0.6, 0.5, 1, cm, 'Close to the head all the way round; the trunk stays square.']], [0, 1]); }
    if (P2 === 'anyhow') { const A = (a, b) => [{ to: a, pole: a === OVR ? [0.3, -0.3, 1] : [0, -1, 0.5] }, { to: b, pole: b === OVR ? [0.3, -0.3, 1] : [0, -1, 0.5] }];
      return flow([[0, A(ORD, ORD), [UP, UP]], [0.33, A(OVR, ORD), [[0, 1, 0], UP]], [0.66, A(OVR, OVR), [[0, 1, 0], [0, 1, 0]]], [1, A(ORD, ORD), [UP, UP]]],
        [['First up', 0.9, 0, 0.33, cm, 'A club in each hand at the shoulders: press one overhead.'], ['Second up', 0.9, 0.33, 0.66, cm, 'Hold it there and get the other one up too.'], ['Down', 1.2, 0.66, 1, cm, 'Lower both, under control.']], [0, 1], { uni: false }); }
    if (P2 === 'gama') { const A = (q, pl) => [{ to: q, pole: pl }, { to: q, pole: pl }];
      return flow([[0, A(ORD, [0, -1, 0.5]), [UP, UP]], [0.4, A(BEH, [0.3, 1, 1]), [[-0.3, -0.9, -0.32], [-0.3, -0.9, 0.32]]], [0.7, A(OVR, [0.3, -0.3, 1]), [[0, 1, 0], [0, 1, 0]]], [1, A(ORD, [0, -1, 0.5]), [UP, UP]]],
        [['Cast', 0.7, 0, 0.4, cm, 'Both clubs over the shoulders and down behind the back, one leading, crossing behind.'], ['Up', 0.6, 0.4, 0.7, cm, 'Pull them out and up overhead.'], ['Down', 0.6, 0.7, 1, cm, 'Down to the order; switch the lead next time.']], [0, 1], { uni: false }); }
    if (P2 === 'side' || P2 === 'cross') { const a = P2 === 'side' ? [W1([8, 92, 30], [0, 1, 0.5]), [0, -0.45, 0.89]] : [W1([10, 92, 26], [0, 1, 0.5]), [0.1, -0.6, 0.79]], b = P2 === 'side' ? [W1([16, 94, 4], [0, 1, 0.5]), [0.1, -0.45, -0.89]] : [W1([18, 146, -8]), [0.2, 0.7, -0.7]];
      return flow([[0, a[0], a[1]], [0.5, b[0], b[1]], [1, a[0], a[1]]],
        [['Swing', 0.6, 0, 0.5, cm, P2 === 'side' ? 'Swing the club in across the front of the hips, in the frontal plane.' : 'Swing it up diagonally across the body, the weighted end crossing the midline.'], ['Swing back', 0.6, 0.5, 1, cm, P2 === 'side' ? 'And back out past the hip: a pendulum to the side.' : 'And back down past the hip on the same side.']], [0, 0], { view0: 'front' }); } }
  /* feat 773 — MACE PATTERNS AS POSES (two hands on the handle). pat: tomahawk (tipped back over the head, then chopped
     forward and down), insout (a 360 entering inside the arms, then one entering outside), switch (360s over one shoulder,
     then the other, the lead hand changing), bull (wrapped behind the head and driven down in front), flowm (a 360, a squat
     with the mace upright, a press, a 360 the other way), curl / hammer (curled from the handle's end: hanging and swinging
     up in front, or held upright like a hammer and tipped back over the shoulder), dig (the grave digger: from over one
     shoulder driven down and across to the other hip), chop (from high on one side to low on the other), shovel (low
     scoops across the hips), rainbow (a semicircle overhead from one side to the other). */
  if (!club && o.pat) { const P2 = o.pat, mc = { delts: 0.9, lats: 0.7, forearms: 0.9, abs: 0.7, obliques: 0.7, triceps: 0.5 }, FR = W2([16, 122, 0]), FRd = [0.05, 1, 0];
    const BR = W2([-5, 166, 7], [0.6, 0.6, 1]), BL = W2([-5, 166, -7], [0.6, 0.6, 1]), dn = (z) => [-0.2, -0.95, z];
    if (P2 === 'tomahawk') return flow([[0, FR, FRd], [0.4, W2([8, 160, 6], [0.3, -0.3, 1]), [-0.6, 0.8, 0]], [0.7, W2([34, 100, 0]), [0.7, -0.7, 0]], [1, FR, FRd]],
      [['Tip back', 1.2, 0, 0.4, mc, 'Raise the hands and let the head of the mace tip slowly back over the shoulder.'], ['Chop', 0.7, 0.4, 0.7, mc, 'Chop it forward and down in front, the grip doing the work.'], ['Back up', 0.9, 0.7, 1, mc, 'Bring it back up to upright in front.']], [0, 1]);
    if (P2 === 'insout' || P2 === 'switch') { const B2 = P2 === 'switch' ? BL : BR, d1 = P2 === 'switch' ? dn(0.1) : dn(-0.3), d2 = P2 === 'switch' ? dn(-0.1) : dn(0.3);
      return flow([[0, FR, FRd], [0.25, BR, d1], [0.5, FR, FRd], [0.75, B2, d2], [1, FR, FRd]],
        P2 === 'switch' ? [['Behind', 0.7, 0, 0.25, mc, 'Over one shoulder and down behind the back.'], ['Switch', 0.7, 0.25, 0.5, mc, 'Back to the front, letting go to change the lead hand.'], ['Behind', 0.7, 0.5, 0.75, mc, 'Now over the other shoulder.'], ['Switch', 0.7, 0.75, 1, mc, 'Back to the front and change hands again.']]
          : [['Inside', 0.7, 0, 0.25, mc, 'The ball enters the arc from inside the arms.'], ['Front', 0.7, 0.25, 0.5, mc, 'Round to the front, upright.'], ['Outside', 0.7, 0.5, 0.75, mc, 'Now it enters from outside the arms; feel the difference in braking it.'], ['Front', 0.7, 0.75, 1, mc, 'Back to upright.']], [0, 1]); }
    if (P2 === 'bull') return flow([[0, FR, FRd], [0.4, BR, dn(-0.2)], [0.7, W2([30, 96, 0]), [0.5, -0.86, 0]], [1, FR, FRd]],
      [['Wrap', 0.6, 0, 0.4, mc, 'Wrap the ball tight round the head.'], ['Strike', 0.4, 0.4, 0.7, mc, 'Drive it down in front like a strike.'], ['Recover', 0.7, 0.7, 1, mc, 'Back to upright.']], [0, 1]);
    if (P2 === 'flowm') return flow([[0, FR, FRd], [0.14, BR, dn(0)], [0.28, FR, FRd], [0.43, W2([18, 100, 0]), FRd, { pelvis: [-10, 52], trunk: 78 }], [0.57, FR, FRd], [0.71, W2([4, 200, 0], [0.3, -0.3, 1]), [0, 1, 0]], [0.86, BL, dn(0)], [1, FR, FRd]],
      [['360', 0.8, 0, 0.28, mc, 'A 360 over one shoulder.'], ['Squat', 0.9, 0.28, 0.57, Object.assign({}, mc, { quads: 0.9, glutes: 0.7 }), 'Squat with the mace upright in front, and stand.'], ['Press', 0.7, 0.57, 0.71, mc, 'Press it overhead.'], ['360 the other way', 1.0, 0.71, 1, mc, 'Drop into a 360 over the other shoulder; never rack it.']], [0, 1]);
    if (P2 === 'curl' || P2 === 'hammer') { const hm = P2 === 'hammer', B = W2([12, 92, 0], [0, -1, 0.3]), T = W2([20, 128, 0], [0, -1, 0.3]), bd = hm ? [0.2, 0.98, 0] : [0.15, -0.99, 0], td = hm ? [-0.7, 0.7, 0] : [-0.15, 0.99, 0];
      return flow([[0, B, bd], [0.5, T, td], [1, B, bd]], [[o.pop ? 'Pop' : 'Curl', o.pop ? 0.4 : 1.2, 0, 0.5, { biceps: 1, forearms: 0.9 }, hm ? 'Hold it like a hammer, handle upright, and curl: the head tips back over the shoulder.' : o.pop ? 'Pop the head of the mace up and catch it at the top.' : 'Gripping the end of the handle, curl: the ball swings up out in front.'],
        ['Lower', o.pop ? 0.6 : 1.6, 0.5, 1, { biceps: 0.7, forearms: 0.8 }, o.pop ? 'Let it fall back and flow straight into the next.' : 'Lower slowly; the long lever is the point.']], [0, 0]); }
    if (P2 === 'dig' || P2 === 'chop' || P2 === 'shovel') { const D = { dig: [[10, 140, 14], [-0.3, 0.95, 0.1], [30, 84, -12], [0.4, -0.8, -0.45]], chop: [[6, 176, 18], [0.1, 0.9, 0.4], [30, 82, -12], [0.4, -0.75, -0.5]], shovel: [[22, 92, 20], [0.6, -0.6, 0.5], [26, 100, -18], [0.7, 0.3, -0.6]] }[P2];
      const lo = { dig: { pelvis: [-6, RS_HIP - 8], trunk: 80 }, chop: { pelvis: [-6, RS_HIP - 14], trunk: 74 }, shovel: { pelvis: [-6, RS_HIP - 10], trunk: 76 } }[P2], st0 = P2 === 'shovel' ? lo : null;   /* the hips sink as it goes low */
      return flow([[0, W2(D[0]), D[1], st0], [0.5, W2(D[2]), D[3], lo], [1, W2(D[0]), D[1], st0]],
        [[P2 === 'dig' ? 'Dig' : P2 === 'chop' ? 'Chop' : 'Scoop', P2 === 'shovel' ? 0.5 : 0.8, 0, 0.5, mc, P2 === 'dig' ? 'Drive the mace down and across from the shoulder to the opposite hip, like digging.' : P2 === 'chop' ? 'Chop from high on one side to low on the other, following the ball.' : 'Scoop it across the body at hip height, light and quick.'],
          ['Reset', P2 === 'shovel' ? 0.5 : 0.9, 0.5, 1, mc, 'Decelerate it and bring it back: the braking is the hard part.']], [0, 0], { view0: 'front' }); }
    if (P2 === 'rainbow') { const R = W2([4, 170, 12], [0.3, -0.3, 1]), T = W2([4, 186, 0], [0.3, -0.3, 1]), Lf = W2([4, 170, -12], [0.3, -0.3, 1]);
      return flow([[0, R, [0, 0.1, 1]], [0.25, T, [0, 1, 0]], [0.5, Lf, [0, 0.1, -1]], [0.75, T, [0, 1, 0]], [1, R, [0, 0.1, 1]]],
        [['Over', 0.8, 0, 0.5, mc, 'Arc the mace overhead from one side to the other, a wide semicircle.'], ['Back over', 0.8, 0.5, 1, mc, 'And back over the top; the trunk stays square.']], [0, 0], { view0: 'front' }); } }
  if (o.mode === '102') { const H = z => [{ to: [10, 160, z + 2.5], pole: [0.3, -0.4, 1] }, { to: [10, 160, -(z - 2.5)], pole: [0.3, -0.4, 1] }];
    return _mSpec({ keys: [[0, Object.assign({}, body, { arms: H(8), look: 4 })], [1, Object.assign({}, body, { arms: H(-8), look: 4 })]], equip: 'none', zs: 16, cam: { k: 0.74 }, noPath: true, view0: 'back',
      props: J => { const g = J.bar3, sw = (g[2] || 0) / 8; return imp(g, _rv.norm([-0.45, -0.85, 0.62 * sw])); } },
      { start: 'bottom', t: [0.9, 0.25, 0.9, 0.25], m: { delts: 0.8, lats: 0.7, triceps: 0.5, obliques: 0.6, forearms: 0.9, abs: 0.6 }, lab: ['Swing', '10 o\'clock', 'Swing', '2 o\'clock'],
        cue: [club ? 'Let the club swing across behind the back.' : 'Let the head of the mace swing across behind the back.', club ? 'Hands up by the forehead, the club hanging behind one shoulder.' : 'Hands up by the forehead, the mace hanging behind one shoulder.', 'Guide it back across with the hands; the trunk stays square.', 'The other side: a pendulum behind the back, elbows close to the head.'] }); }
  if (o.mode === 'pendulum') { const lo = A([one ? 8 : 22, club ? 96 : 124, one ? 14 : 3.5], [0, -1, 0.7]);
    return _mSpec({ keys: [[0, Object.assign({}, body, { arms: lo })], [1, Object.assign({}, body, { arms: lo })]], equip: 'none', zs: 16, cam: { k: 0.8 }, noPath: true, view0: 'front', uni: one,
      props: J => { const a = (-44 + 88 * J.s) * Math.PI / 180; return clubs(J, [0, -Math.cos(a), Math.sin(a)]); } },
      { start: 'bottom', t: [1.0, 0.2, 1.0, 0.2], m: { forearms: 0.8, delts: 0.5, abs: 0.5 }, lab: ['Swing', 'Left', 'Swing', 'Right'],
        cue: ['Let it swing back across, arms long and loose.', 'The head swings out to one side, hands low in front.', 'Swing it the other way through the bottom, controlling it with the grip.', 'Ribs down; the arc stays smooth and even.'] }); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: A(a0, [0, -1, 0.7]) })], [1, Object.assign({}, body, { arms: A(a1, [0.6, 0.6, 1]) })]], equip: 'none', zs: 16, cam: { k: 0.74 }, noPath: true, uni: one,
    props: (J) => { const th = (90 + 172 * J.s) * Math.PI / 180, sz = o.side === 'in' ? -0.55 : o.side === 'out' ? 0.55 : 0; return clubs(J, _rv.norm([Math.cos(th), Math.sin(th), sz * Math.sin(Math.PI * J.s)])); } },   /* feat 772 — side: the club enters the back arc inside or outside the shoulder line */
    { start: 'bottom', t: o.rock ? [1.6, 0.3, 1.9, 1.2] : [1.3, 0.3, 1.3, 0.3], m: { delts: 0.9, lats: 0.8, triceps: 0.7, abs: 0.8, obliques: 0.8, forearms: 0.8 }, lab: ['Pull over', 'Front', o.rock ? 'Drop and catch' : 'Swing behind', o.rock ? 'Rock' : 'Back'],   /* feat 772 — rock: the club let down slowly behind and caught, a rocking pause */
      cue: club ? ['Pull it back over the shoulder to the front; the club follows.', 'The club upright in front, ribs down.', o.rock ? 'Let it down slowly behind the back and catch it there.' : 'Push over the shoulder and let the club drop behind the back.', o.rock ? 'Rock it back up out of the catch.' : 'Elbow high and close to the head; the club hangs straight down behind. The trunk does not twist.']
        : ['Pull the hands back over the shoulder to the front; the head of the mace follows.', 'Hands stacked at the chest, mace vertical, ribs down.', 'Push the hands over one shoulder and let the mace swing down behind the back.', 'Elbows high and close to the head. The mace hangs straight down; the trunk does not twist.'] });
};

RS_MOTIONS['battle-rope'] = (eq, o) => {
  const body = { pelvis: [-12, 78], trunk: 70, legs: Object.assign(_mFeet(20), { toeOut: 16 }) }, up = { f: 62, a: 6, e: 46 }, dn = { f: 18, a: 6, e: 62 };
  const rope = (J) => J.arms.reduce((a, arm, i) => { const g = arm.grip, sd = i ? -1 : 1, ph = (i ? Math.PI : 0) + J.s * Math.PI, n = 7; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, w = (t) => Math.sin(t * Math.PI * 3 - ph) * 16 * (1 - t) * (t > 0 ? 1 : 0);
      a.push(['cap', [g[0] + (170 - g[0]) * t0, g[1] + (4 - g[1]) * t0 + (k ? w(t0) : 0), sd * 20], [g[0] + (170 - g[0]) * t1, Math.max(3, g[1] + (4 - g[1]) * t1 + w(t1)), sd * 20], 2, 2, 'wood', 0.2]); } return a; }, [['cap', [172, 0, 0], [172, 16, 0], 4, 4, 'machine']]);
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: [up, dn] })], [1, Object.assign({}, body, { arms: [dn, up] })]], equip: 'none', noPath: true, zs: 20, props: rope, cam: { dx: -40, k: 0.9 } },
    { start: 'bottom', t: [0.28, 0.02, 0.28, 0.02], m: { delts: 1, forearms: 0.9, abs: 0.8, lats: 0.6, quads: 0.6, biceps: 0.5 }, lab: ['Whip', 'Left up', 'Whip', 'Right up'],
      cue: ['Whip the other arm down.', 'Athletic quarter squat, chest up, ropes with a little slack.', 'Alternate fast: drive each wave down hard so it reaches the anchor.', 'Hips and trunk stay still; breathe.'] });
};

RS_MOTIONS['boxing'] = (eq, o) => {
  const legs = [{ to: [22, RS.ankleY, 12], pole: [1, 0.2, 0.3] }, { to: [-22, 10, 12], pole: [1, -0.2, 0.3], fdir: -24 }], body = { pelvis: [0, 88], trunk: 84, legs }, guard = { to: [14, 4, -9], rel: true, pole: [0, -1, 0.4] };
  /* feat 707 — speed: the speed bag (or double-end bag), the fists rolling it at eye height in turn. kick: a rear-leg round kick in place of the cross. */
  if (o.speed) { const sb = { pelvis: [30, RS_HIP - 2], trunk: 88, legs: { to: [30, RS.ankleY, 14], pole: [1, 0.2, 0.3] } }, hi = { to: [24, 28, -4], rel: true, pole: [0, -1, 0.6] }, lo = { to: [20, 18, -4], rel: true, pole: [0, -1, 0.6] };
    return _mSpec({ keys: [[0, Object.assign({}, sb, { arms: [hi, lo] })], [1, Object.assign({}, sb, { arms: [lo, hi] })]], equip: 'none', noPath: true, cam: { k: 0.8 } },
      { start: 'bottom', t: [0.15, 0.02, 0.15, 0.02], m: { delts: 1, forearms: 0.6, traps: 0.5 }, lab: ['Roll', 'Left', 'Roll', 'Right'],
        cue: ['Keep the fists rolling in small circles.', 'Stand square under the bag, fists at eye height.', 'Hit with the side of the fist as the bag comes back; a rhythm of threes.', 'Shoulders loose; small circles, not big swings.'] }); }
  const kick = o.kick ? { twist: -40, pelvis: [2, 90], trunk: 74, legs: [legs[0], { to: [46, 112, 30], pole: [0.4, 1, 0.6] }], arms: [guard, { to: [-4, -30, -14], rel: true, pole: [0, -1, 0.4] }] } : null;
  return Object.assign({ zs: 12, keys: [[0, Object.assign({}, body, { twist: 10, arms: [guard, guard] })], [0.5, Object.assign({}, body, { twist: 26, arms: [{ to: [64, 6, -12], rel: true, pole: [0, -0.4, 1] }, guard] })], [1, kick || Object.assign({}, body, { twist: -34, pelvis: [3, 87], arms: [guard, { to: [66, 6, -14], rel: true, pole: [0, -0.4, 1] }] })]], equip: 'none', noPath: true },
    _mSeq([['Jab', 0.22, 0, 0.5, { delts: 0.9, triceps: 0.8, abs: 0.5, calves: 0.4 }, 'Snap the lead hand straight out and turn the knuckles over. The other glove stays on the chin.'],
      ['Recover', 0.22, 0.5, 0, { biceps: 0.4, delts: 0.5 }, 'Bring it straight back to the guard, as fast as it went out.'],
      o.kick ? ['Kick', 0.34, 0, 1, { glutes: 1, obliques: 0.9, hipFlexors: 0.8, quads: 0.7, calves: 0.6 }, 'Pivot on the front foot and swing the rear leg round, hitting with the shin; the rear hand swings down to balance.'] : ['Cross', 0.3, 0, 1, { obliques: 1, glutes: 0.8, delts: 0.9, triceps: 0.8, pecs: 0.6, calves: 0.6 }, 'Drive off the back foot: the hip and shoulder turn and the rear hand goes straight down the middle.'],
      ['Recover', 0.3, 1, 0, { obliques: 0.5, delts: 0.5 }, 'Rotate back to the stance, hands high, chin tucked.']], [0, 2]));
};

RS_MOTIONS['jumping-jack'] = (eq, o) => {
  return _mSpec({ keys: [[0, { pelvis: [-1, RS_HIP - 0.6], trunk: 89, legs: { to: [0, RS.ankleY, 9], pole: [1, 0.1, 0.3] }, arms: { f: 2, a: 8, e: 6 } }], [0.5, { pelvis: [-1, RS_HIP + 5], trunk: 89, legs: { to: [0, RS.ankleY + 9, 24], pole: [1, 0.1, 0.3], fdir: -30 }, arms: { f: 2, a: 90, e: 8 } }], [1, { pelvis: [-1, RS_HIP - 5.5], trunk: 89, legs: { to: [0, RS.ankleY, 38], pole: [1, 0.1, 0.6], toeOut: 20 }, arms: { f: 2, a: 166, e: 12 } }]], equip: 'none', noPath: true, view0: 'front', cam: { k: 0.76 }, zs: 38 },
    { start: 'bottom', t: [0.4, 0.05, 0.4, 0.05], m: { calves: 1, delts: 0.8, glutes: 0.6, quads: 0.5, adductors: 0.5 }, lab: ['Jump in', 'Together', 'Jump out', 'Wide'],
      cue: ['Jump the feet back together as the arms come down.', 'Land softly on the balls of the feet, knees soft.', 'Jump the feet wide as the arms sweep overhead.', 'Light and quick. Stay tall through the middle.'] });
};

// ================= batch 7: cardio, mobility, recovery =================
RS_MOTIONS['run'] = (eq, o) => {
  /* feat 726 — ellip: the elliptical (and arc trainer). The feet stay on two pedals that trace an oval, opposite each
     other; the hands push and pull two moving handles, each arm going forward as the same-side foot goes back. rev: pedalling
     backwards. */
  if (o.ellip) { const cx = 4, cy = 24, rx = o.arc ? 30 : 22, ry = o.arc ? 5 : 9, py = cy + 74, ped = th => ({ to: [cx + rx * Math.cos(th), cy + ry * Math.sin(th), 10], pole: [1, 0.1, 0.2], fdir: -6 * Math.sin(th) }),
      hnd = th => ({ to: [40 - 12 * Math.cos(th), 118, 24], pole: [-0.2, -1, 0.5] }), dir = o.rev ? -1 : 1;
    const K = [0, 0.25, 0.5, 0.75, 1].map(k => { const th = dir * k * 2 * Math.PI; return [k, { pelvis: [-6, py], trunk: 86, look: 0, legs: [ped(th), ped(th + Math.PI)], arms: [hnd(th), hnd(th + Math.PI)] }]; });
    const props = J => { const pd = J.legs.map(l => { const a = l.ankle; return ['box', a[0] - 13, a[0] + 15, a[1] - RS.ankleY - 3, a[1] - RS.ankleY, a[2] - 7, a[2] + 7, 'machine']; }),
      hd = J.arms.map(a => ['cap', a.grip, [62, 60, a.grip[2]], 2.2, 2.2, 'machine']);
      return [['box', -60, 90, 0, 6, -24, 24, 'iron'], ['cap', [66, 6, 0], [66, 120, 0], 3.5, 3.5, 'machine'], ['box', 58, 76, 118, 130, -14, 14, 'machine']].concat(pd, hd, J.legs.map(l => ['cap', [l.ankle[0] + 10, l.ankle[1] - RS.ankleY - 2, l.ankle[2]], [62, 60, l.ankle[2]], 1.6, 1.6, 'machine'])); };
    return Object.assign({ zs: 10, keys: K, equip: 'none', noPath: true, cam: { dy: -4 }, props },
      _mSeq([['Push', 0.5, 0, 0.5, { quads: 0.8, glutes: 0.8, hams: 0.5, calves: 0.4, pecs: 0.3, lats: 0.3 }, 'Push the pedal down and back through the whole foot; the heel stays down.'],
        ['Pull', 0.5, 0.5, 1, { quads: 0.8, glutes: 0.8, hams: 0.6, delts: 0.3, lats: 0.4 }, o.rev ? 'Pedalling backwards: sit the hips back a little and drive through the heels.' : 'The other foot drives; push and pull the handles with the opposite arm.']], [0, 1])); }
  /* feat 740 — outdoor: on the ground, no machine (track: a lane underfoot). sprint: a sprinter's lean, a higher knee
     drive, a bigger arm swing, quicker. The drills, in place: high (high knees, the thigh to level), kick (butt kicks, the
     heel to the glute), askip (the A-skip: a high knee, a skip on the other foot) and bound (big leaps, the legs split in
     the air). back: walking backward (the reverse treadmill). pack: a pack on the back. cuffs: blood-flow cuffs on the
     upper thighs. */
  const walk = !!o.walk, sp = !!o.sprint && !walk, B = o.outdoor ? 0 : 5, body = { pelvis: [-4, (walk ? 92 : sp ? 89 : 90) + B], trunk: walk ? (o.pack ? 84 : 87) : sp ? 76 : 82 }, st = { to: [-16, RS.ankleY + 1 + B, 8], pole: [1, 0.1, 0.2], fdir: -8 },
    sw = walk ? { to: [24, RS.ankleY + 2 + B, 8], pole: [1, 0.1, 0.2], fdir: 14 } : sp ? { to: [22, 50 + B, 8], pole: [1, 0.2, 0.1], fdir: -34 } : { to: [18, 42 + B, 8], pole: [1, 0.2, 0.1], fdir: -30 };   // feat 726 — B: on the belt (6 cm up), not in it
  if (o.back) { st.to = [18, RS.ankleY + 1 + B, 8]; st.fdir = 6; sw.to = [-24, RS.ankleY + 3 + B, 8]; sw.fdir = -24; }   // walking backward: the free foot reaches back, toes first
  const af = { f: walk ? 24 : sp ? 62 : 38, a: 5, e: walk ? 24 : sp ? 80 : 88 }, ab = { f: walk ? -20 : sp ? -52 : -34, a: 5, e: walk ? 20 : sp ? 84 : 86 };
  const mill = [['box', -70, 70, 0, 6, -26, 26, 'iron'], ['cap', [62, 6, 24], [72, 118, 24], 2.6, 2.6, 'machine'], ['cap', [62, 6, -24], [72, 118, -24], 2.6, 2.6, 'machine'], ['box', 64, 80, 112, 122, -26, 26, 'machine']];
  const ground = o.track ? [['box', -90, 90, 0, 0.6, -34, 34, 'p25'], ['box', -90, 90, 0.6, 0.9, 30, 33, 'p5'], ['box', -90, 90, 0.6, 0.9, -33, -30, 'p5']] : [];
  const extra = J => (o.pack ? [['box', J.shd[0] - 22, J.shd[0] - 6, J.shd[1] - 40, J.shd[1] + 2, -14, 14, 'pad']] : []).concat(o.cuffs ? J.legs.map(l => ['cap', _rv.add(l.hip, _rv.mul(_rv.sub(l.knee, l.hip), 0.12)), _rv.add(l.hip, _rv.mul(_rv.sub(l.knee, l.hip), 0.24)), 7.4, 7.4, 'band']) : []);
  const base = o.outdoor ? ground : mill, props = o.pack || o.cuffs ? (J => base.concat(extra(J))) : base;
  if (o.high || o.kick || o.askip || o.bound) {
    const m = { quads: 0.8, hipFlexors: 0.9, glutes: 0.7, calves: 0.9, hams: o.kick ? 1 : 0.5, abs: 0.5 }, toes = x => ({ to: [x, RS.ankleY + 4, 8], pole: [1, 0.1, 0.2], fdir: -34 }), knee = { to: [16, 48, 8], pole: [1, 0.2, 0.1], fdir: -40 }, heel = { to: [-16, 80, 8], pole: [0.2, -1, 0.1], fdir: 120 };
    const pa = { f: 56, a: 5, e: 86 }, pb = { f: -46, a: 5, e: 84 }, P = (y, l0, l1, flip, tr) => ({ pelvis: [-2, y], trunk: tr || 88, look: 0, legs: [l0, l1], arms: flip ? [pa, pb] : [pb, pa] });
    let K, rows;
    if (o.bound) { const fl = { to: [30, 48, 8], pole: [1, 0.2, 0.1], fdir: -30 }, tr = { to: [-42, 32, 8], pole: [1, -0.4, 0.1], fdir: -64 }, land = { to: [10, RS.ankleY, 8], pole: [1, 0.2, 0.2] }, trail = { to: [-30, 22, 8], pole: [1, -0.3, 0.1], fdir: -50 };
      K = [[0, P(104, fl, tr, false, 80)], [0.25, P(88, land, trail, false, 82)], [0.5, P(104, tr, fl, true, 80)], [0.75, P(88, trail, land, true, 82)], [1, P(104, fl, tr, false, 80)]];
      rows = [['Land', 0.25, 0, 0.25, m, 'Land on the front foot under the hips and load it.'], ['Leap', 0.35, 0.25, 0.5, Object.assign({}, m, { glutes: 1 }), 'Drive off it into a long leap, the other knee driving forward.'], ['Land', 0.25, 0.5, 0.75, m, 'Land on that foot.'], ['Leap', 0.35, 0.75, 1, Object.assign({}, m, { glutes: 1 }), 'And leap again: distance, not speed.']]; }
    else if (o.askip) { K = [[0, P(96, knee, toes(-2), false)], [0.25, P(92, toes(0), toes(-2), false)], [0.5, P(96, toes(-2), knee, true)], [0.75, P(92, toes(-2), toes(0), true)], [1, P(96, knee, toes(-2), false)]];
      rows = [['Knee up', 0.22, 0, 0.25, m, 'Drive one knee up as you skip on the other foot.'], ['Strike', 0.18, 0.25, 0.5, m, 'Snap that foot down under the hips; the other knee comes up.'], ['Knee up', 0.22, 0.5, 0.75, m, 'Skip, knee high, toes up.'], ['Strike', 0.18, 0.75, 1, m, 'Down under the hips again: active, quick ground contacts.']]; }
    else { const up = o.kick ? heel : knee; K = [[0, P(93, up, toes(-2), false)], [1, P(93, toes(-2), up, true)]];
      rows = [[o.kick ? 'Kick' : 'Knee', 0.22, 0, 1, m, o.kick ? 'Pull the heel up to the glute; the knee points down.' : 'Drive the knee up to hip height; land on the ball of the foot.'], [o.kick ? 'Kick' : 'Knee', 0.22, 1, 0, m, 'The other one: quick and light, arms pumping.']]; }
    return Object.assign({ zs: 10, keys: K, equip: 'none', noPath: true, props: o.outdoor ? ground : mill, cam: { dy: -4 } }, _mSeq(rows, rows.map((r, i) => i))); }
  return _mSpec({ keys: [[0, Object.assign({}, body, { legs: [sw, st], arms: [ab, af] })], [1, Object.assign({}, body, { legs: [st, sw], arms: [af, ab] })]], equip: 'none', noPath: true,
    props, plat: 0, cam: { dy: -4 } },
    { start: 'bottom', t: walk ? [0.5, 0.03, 0.5, 0.03] : sp ? [0.24, 0.02, 0.24, 0.02] : [0.33, 0.02, 0.33, 0.02], m: { glutes: 0.8, hams: 0.8, quads: 0.7, calves: 0.9, abs: 0.4, shins: 0.4 }, lab: ['Stride', 'Left', 'Stride', 'Right'],
      cue: ['Drive the other knee through.', 'Tall posture with a slight lean from the ankles, not the waist.', 'Land under the hips, not out in front; quick, light contacts.', 'Arms swing front to back, hands relaxed, shoulders down.'] });
};

RS_MOTIONS['bike'] = (eq, o) => {
  /* feat 759 — stand: out of the saddle on a climb, the body over the bars and rocking. fast: a quicker cadence. recline:
     a recumbent, sat back against a backrest, the pedals out in front. air: an air bike, the handles pushing and pulling
     with the legs, a fan in front. road: a road bike outdoors, low on the drops, two wheels. mtb: a mountain bike, wide
     bars, fat tyres, more upright. */
  if (o.recline) { const C = [52, 44], r = 17, ped = a => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], body = { pelvis: [-20, 58], trunk: 116, arms: { to: [-14, 56, 30], pole: [-1, -0.3, 0.4] }, look: 10 };
    const key = s => { const a = -s * 2 * Math.PI, p0 = ped(a), p1 = ped(a + Math.PI); return [s, Object.assign({}, body, { legs: [{ to: [p0[0] - 4, p0[1] + 2, 10], pole: [0, 1, 0.2], fdir: 70 }, { to: [p1[0] - 4, p1[1] + 2, 10], pole: [0, 1, 0.2], fdir: 70 }] })]; };
    return Object.assign({ zs: 10, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', track: 'foot', cam: { k: 0.86 },
      props: J => [['box', -40, -2, 50, 56, -18, 18, 'pad'], ['cap', [-38, 56, 0], [-58, 110, 0], 7, 7, 'pad'], ['cap', [-20, 0, 0], [-20, 50, 0], 3, 3, 'machine'], ['cap', [-20, 20, 0], [C[0], C[1], 0], 3, 3, 'machine'], ['disc', [C[0] + 8, C[1], 0], 14, 'z', 'machine', 18],
        ['cap', [-14, 50, 30], [-14, 60, 30], 1.6, 1.6, 'iron'], ['cap', [-14, 50, -30], [-14, 60, -30], 1.6, 1.6, 'iron'], ['cap', [-14, 50, 30], [-14, 50, -30], 2, 2, 'machine'], ['box', -50, 70, 0, 4, -24, 24, 'machine'],
        ['cap', [C[0], C[1], 10], [J.legs[0].ankle[0] + 4, J.legs[0].ankle[1] - 2, 10], 1.3, 1.3, 'steel', 0.2], ['cap', [C[0], C[1], -10], [J.legs[1].ankle[0] + 4, J.legs[1].ankle[1] - 2, -10], 1.3, 1.3, 'steel', 0.2]] },
      _mSeq([['Push', 0.4, 0, 0.5, { quads: 1, glutes: 0.7 }, 'Push the pedal away; the back stays against the rest.'], ['Return', 0.4, 0.5, 1, { hams: 0.7, quads: 0.5 }, 'Let the knee come back as the other leg pushes.']], [0, 1])); }
  const C = [4, 32], r = 17, ped = (a) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a)], body = o.stand ? { pelvis: [6, 107], trunk: 56, arms: { to: [44, 112, 22], pole: [0, -1, 0.5] }, look: -20 }
    : o.road ? { pelvis: [-18, 102], trunk: 30, arms: { to: [50, 98, 20], pole: [-0.3, -1, 0.6] }, look: -10 } : o.mtb ? { pelvis: [-18, 102], trunk: 52, arms: { to: [44, 114, 30], pole: [-0.3, -1, 0.7] }, look: -20 } : { pelvis: [-18, 102], trunk: 48, arms: { to: [42, 116, 20], pole: [0, -1, 0.5] }, look: -26 };
  const key = (s) => { const a = Math.PI / 2 - s * 2 * Math.PI, p0 = ped(a), p1 = ped(a + Math.PI), sw = o.stand ? 5 * Math.sin(a) : 0, ar = o.air ? [{ to: [42 + 9 * Math.cos(a), 116 + 3 * Math.sin(a), 22], pole: [0, -1, 0.5] }, { to: [42 - 9 * Math.cos(a), 116 - 3 * Math.sin(a), 22], pole: [0, -1, 0.5] }] : body.arms;
    return [s, Object.assign({}, body, { pz: sw, arms: ar, legs: [{ to: [p0[0] - 6, p0[1] + 9, 10 - sw * 0.6], pole: [1, 0.2, 0.2], fdir: -12 }, { to: [p1[0] - 6, p1[1] + 9, 10 + sw * 0.6], pole: [1, 0.2, 0.2], fdir: -12 }] })]; };
  const cranks = J => [['cap', [C[0], C[1], 10], [J.legs[0].ankle[0] + 6, J.legs[0].ankle[1] - 9, 10], 1.3, 1.3, 'steel', 0.2], ['cap', [C[0], C[1], -10], [J.legs[1].ankle[0] + 6, J.legs[1].ankle[1] - 9, -10], 1.3, 1.3, 'steel', 0.2]];
  const cycle = (wt, bar) => J => [['disc', [-40, 34, 0], 34, 'z', 'iron', wt], ['disc', [62, 34, 0], 34, 'z', 'iron', wt], ['cap', [C[0], C[1], 0], [-20, 94, 0], 2.2, 2.2, 'machine'], ['cap', [-16, 92, 0], [44, 98, 0], 2.2, 2.2, 'machine'], ['cap', [C[0], C[1], 0], [44, 92, 0], 2.6, 2.6, 'machine'],
    ['cap', [C[0], C[1], 4], [-40, 34, 4], 1.6, 1.6, 'machine'], ['cap', [-16, 88, 4], [-40, 34, 4], 1.4, 1.4, 'machine'], ['cap', [44, 98, 0], [62, 34, 0], 2, 2, 'machine'], ['cap', [44, 98, 0], [48, 104, 0], 2, 2, 'machine'], ['box', -30, -8, 94, 98, -6, 6, 'pad']].concat(bar, cranks(J));
  const roadBar = [['cap', [48, 104, -21], [48, 104, 21], 1.4, 1.4, 'steel'], ['cap', [48, 104, 21], [54, 96, 21], 1.4, 1.4, 'steel'], ['cap', [48, 104, -21], [54, 96, -21], 1.4, 1.4, 'steel']], mtbBar = [['cap', [46, 112, -36], [46, 112, 36], 1.6, 1.6, 'steel'], ['cap', [44, 98, 0], [46, 112, 0], 2, 2, 'machine']];
  const fan = J => [['disc', [70, 62, 0], 32, 'z', 'machine', 16], ['cap', [-18, 92, 0], [4, 32, 0], 3, 3, 'machine'], ['cap', [4, 32, 0], [70, 62, 0], 3, 3, 'machine'], ['box', -30, -8, 90, 95, -9, 9, 'pad'], ['box', -40, 80, 0, 4, -24, 24, 'machine']].concat(J.arms.map(a => ['cap', [a.grip[0], a.grip[1] - 4, a.grip[2]], [30, 36, a.grip[2]], 2.2, 2.2, 'machine']), cranks(J));
  if (o.road || o.mtb || o.air) return Object.assign({ zs: 10, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', track: 'foot', cam: { k: o.air ? 0.86 : 0.8 }, props: o.air ? fan : cycle(o.mtb ? 6 : 2.5, o.mtb ? mtbBar : roadBar) },
    _mSeq([['Push down', 0.35, 0, 0.5, o.air ? { quads: 1, glutes: 0.8, delts: 0.6, lats: 0.6, pecs: 0.5 } : { quads: 1, glutes: 0.9, calves: 0.6 }, o.air ? 'Push the pedal down and the handle away together.' : o.road ? 'Low on the drops, push over the top of the stroke.' : 'Push down, weight balanced over the bike.'],
      ['Pull through', 0.35, 0.5, 1, o.air ? { hams: 0.8, quads: 0.5, lats: 0.7, biceps: 0.4 } : { hams: 0.9, calves: 0.6, quads: 0.5, glutes: 0.5 }, o.air ? 'Pull the other handle back as the other leg pushes; arms and legs together.' : 'Pull through the bottom while the other leg pushes.']], [0, 1]));
  const base = Object.assign({ zs: 10, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', track: 'foot', cam: { k: 0.9 },
    props: (J) => [['disc', [58, 34, 0], 28, 'z', 'iron', 5], ['cap', [-18, 92, 0], [4, 32, 0], 3, 3, 'machine'], ['cap', [4, 32, 0], [58, 34, 0], 3, 3, 'machine'], ['cap', [4, 32, 0], [46, 108, 0], 3, 3, 'machine'], ['cap', [46, 108, -22], [46, 112, 22], 1.8, 1.8, 'steel'], ['box', -30, -8, 90, 95, -9, 9, 'pad'], ['cap', [-30, 0, 0], [4, 32, 0], 3, 3, 'machine'], ['box', -40, -20, 0, 4, -24, 24, 'machine'], ['box', 50, 70, 0, 4, -24, 24, 'machine'],
      ['cap', [C[0], C[1], 10], [J.legs[0].ankle[0] + 6, J.legs[0].ankle[1] - 9, 10], 1.3, 1.3, 'steel', 0.2], ['cap', [C[0], C[1], -10], [J.legs[1].ankle[0] + 6, J.legs[1].ankle[1] - 9, -10], 1.3, 1.3, 'steel', 0.2]] },
    _mSeq([['Push down', o.fast ? 0.22 : o.stand ? 0.5 : 0.35, 0, 0.5, o.stand ? { quads: 1, glutes: 1, calves: 0.7, abs: 0.4 } : { quads: 1, glutes: 0.9, calves: 0.6 }, o.stand ? 'Out of the saddle, the weight over the pedals: push down, rocking with the bike.' : 'Push over the top and down with the whole leg; knee tracks straight over the pedal.'],
      ['Pull through', o.fast ? 0.22 : o.stand ? 0.5 : 0.35, 0.5, 1, { hams: 0.9, calves: 0.6, quads: 0.5, glutes: 0.5 }, o.stand ? 'The other leg drives down; hands light on the bars.' : 'Scrape back through the bottom while the other leg pushes. Hips stay still on the saddle.']], [0, 1]));
  return base;
};

RS_MOTIONS['row-erg'] = (eq, o) => {
  const legs = { to: [40, 22, 11], pole: [0, 1, 0.3], fdir: 52 }, arms = (p) => ({ grip: 18, pole: p });
  const K = [[0, [-2, 34], 68, [48, 62], [0, -1, 0.5]], [0.5, [-40, 34], 80, [14, 62], [0, -1, 0.5]], [1, [-46, 34], 106, [-34, 66], [-1, -0.3, 0.6]]];
  return Object.assign({ zs: 11, keys: K.map(k => [k[0], { pelvis: k[1], trunk: k[2], legs, bar: k[3], arms: arms(k[4]), look: -6 }]), equip: 'cable', lineFrom: [70, 44, 0], load: 0, cam: { dx: 16 },
    props: (J) => [['box', -90, 62, 20, 25, -5, 5, 'machine'], ['box', J.hip[0] - 12, J.hip[0] + 12, 25, 29, -13, 13, 'pad'], ['disc', [78, 42, 0], 24, 'z', 'iron', 6], ['cap', [-86, 0, 0], [-86, 22, 0], 2.5, 2.5, 'machine'], ['cap', [70, 0, 0], [70, 22, 0], 2.5, 2.5, 'machine'], ['box', 44, 50, 12, 36, -18, 18, 'machine']] },
    _mSeq([['Catch', 0.3, 0, 0, { quads: 0.4, lats: 0.4, abs: 0.4 }, 'Shins vertical, arms long, chest against the thighs, back flat.'],
      ['Legs', 0.45, 0, 0.5, { quads: 1, glutes: 0.9, hams: 0.5, erectors: 0.7, lats: 0.5, forearms: 0.5 }, 'Push with the legs first. Arms stay straight; the trunk angle holds.'],
      ['Swing and pull', 0.4, 0.5, 1, { lats: 1, traps: 0.8, biceps: 0.7, glutes: 0.6, erectors: 0.7 }, 'As the legs finish, swing the trunk back and draw the handle to the lower ribs.'],
      ['Recover', 1.3, 1, 0, { hams: 0.3, abs: 0.4 }, 'Arms away, then body over, then knees bend: twice as slow as the drive.']], [1, 2]));
};

RS_MOTIONS['swim'] = (eq, o) => {
  const body = { pelvis: [-22, 112], trunk: 2, look: -14 }, key = (s) => [s, Object.assign({}, body, { twist: 22 * Math.sin(s * 2 * Math.PI), arms: [{ f: 180 - 360 * s, a: 8, e: 14, local: true }, { f: 0 - 360 * s, a: 8, e: 14, local: true }], legs: [{ f: -90 + 9 * Math.sin(s * 8 * Math.PI), a: 3, k: 8 }, { f: -90 - 9 * Math.sin(s * 8 * Math.PI), a: 3, k: 8 }] })];
  return Object.assign({ zs: 9, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', noPath: true, cam: { dx: 6, k: 0.9 }, props: [['box', -150, 150, 100, 105, -60, 60, 'swiss']] },
    _mSeq([['Catch and pull', 0.75, 0, 0.5, { lats: 1, pecs: 0.6, triceps: 0.7, delts: 0.6, abs: 0.6, glutes: 0.4 }, 'Reach long, tip the fingertips down, and pull the water straight back past the hip with a high elbow.'],
      ['Other arm', 0.75, 0.5, 1, { lats: 1, pecs: 0.6, triceps: 0.7, delts: 0.6, abs: 0.6, glutes: 0.4 }, 'Rotate from the hips as the other arm catches. Head still, eyes down; kick small and fast.']], [0, 1]));
};

RS_MOTIONS['paddle'] = (eq, o) => {
  const up = o.stand ? 68 : 0, body = o.stand ? { pelvis: [-2, RS_HIP - 8], trunk: 78, legs: { to: [0, RS.ankleY + 10, 18], pole: [1, 0.2, 0.2] } } : { pelvis: [0, 20], trunk: 96, legs: { f: 82, a: 5, k: 16, hint: [0, 1, 0] } };   // feat 704 — stand: on a board, knees soft
  const shaft = (J) => { const a = J.arms[0].grip, b = J.arms[1].grip, d = _rv.norm(_rv.sub(a, b)); return [['cap', _rv.add(a, _rv.mul(d, 62)), _rv.sub(b, _rv.mul(d, 62)), 1.5, 1.5, 'wood', 0.5], ['ball', _rv.add(a, _rv.mul(d, 64)), 7, 'p15', 0.5], ['ball', _rv.sub(b, _rv.mul(d, 64)), 7, 'p15', 0.5], ['box', -50, 110, 0, 12, -24, 24, 'p20']]; };
  return _mSpec({ keys: [[0, Object.assign({}, body, { twist: 30, arms: [{ to: [40, 66 + up * 0.6, 34], pole: [0, -1, 0.5] }, { to: [8, 128 + up, -4], pole: [0, -1, 0.5] }] })], [1, Object.assign({}, body, { twist: -30, arms: [{ to: [8, 128 + up, -4], pole: [0, -1, 0.5] }, { to: [40, 66 + up * 0.6, 34], pole: [0, -1, 0.5] }] })]], equip: 'none', noPath: true, props: shaft, cam: { dx: -20 }, view0: 'three' },
    { start: 'bottom', t: [0.9, 0.05, 0.9, 0.05], m: { lats: 1, obliques: 1, abs: 0.7, delts: 0.7, biceps: 0.5, forearms: 0.6 }, lab: ['Stroke', 'Left', 'Stroke', 'Right'],
      cue: ['Plant the other blade and rotate back.', 'Sit tall. The top hand pushes at eye level while the lower hand pulls.', 'Turn the trunk to move the paddle; the arms mostly hold it in place.', 'Blade exits at the hip.'] });
};

RS_MOTIONS['mobility'] = (eq, o) => {
  const body = _mStand(), key = (s) => [s, Object.assign({}, body, { arms: { f: 360 * s, a: 8 + 10 * Math.sin(s * Math.PI), e: 6 } })];
  return Object.assign({ zs: 12, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', cam: { k: 0.72 } },
    _mSeq([['Forward and up', 2.0, 0, 0.5, { delts: 0.7, traps: 0.5 }, 'Sweep the arms forward and overhead as far as they go without the ribs flaring.'],
      ['Back and down', 2.0, 0.5, 1, { delts: 0.7, traps: 0.6, lats: 0.3 }, 'Turn the palms out and circle back and down. Make the biggest circle you can, slowly.']], [0, 1]));
};

RS_MOTIONS['smash'] = (eq, o) => {
  const at = o.at || 'back';
  /* feat 731 — glute: sat on the roller, one ankle crossed over the other knee, leaning back on the hands, rolling the
     glute of the crossed leg. add: face down on the forearms, one leg out to the side with the knee bent, the inner thigh
     on a roller laid lengthways. */
  /* feat 732 — the side-lying smashes. fr(x0, h0, T, limbs): a frame rolled onto the side (roll -90) and tilted by the
     trunk's incline T about the pelvis at (x0, h0). limbs(W, D) names the hands and feet where they are in the room: W
     maps a point into the frame (sd -1 for a second limb, whose z the rig mirrors), D a direction. So a forearm or a foot
     planted on the floor stays put while the body slides over the tool.
     side: on the bottom forearm, the top leg crossed in front with the foot down, the top hand on the hip; a roller under
     the outer thigh (the IT band) or, with ball, a ball at the side of the hip above the bony point.
     ribs: the oblique smash. The roller under the ribs, the bottom arm overhead and the head resting toward it, the top
     arm sweeping from overhead to the floor in front to floss. */
  if (at === 'side' || at === 'ribs' || at === 'triceps') {
    const c = 56.5, fr = (x0, h0, T, limbs, more) => { const t = T * Math.PI / 180, ct = Math.cos(t), st = Math.sin(t);
      const W = (X, Y, Z, sd) => { const dx = X - x0, dy = Y - h0; return [x0 + dx * ct + dy * st, c - Z, (-dx * st + dy * ct + h0 - c) * (sd || 1)]; },
        D = (X, Y, Z, sd) => [X * ct + Y * st, -Z, (-X * st + Y * ct) * (sd || 1)];
      return Object.assign({ roll: -90, rollC: c, tilt: T, tiltP: [x0, h0], pelvis: [x0, c], pz: h0 - c, trunk: 0, look: 0 }, limbs(W, D), more || {}); };
    if (at === 'ribs') {
      const k = (dx, h) => fr(80 + dx, 19, 18, (W, D) => ({ legs: [{ to: W(dx - 7.8, 15, 1, 1), pole: D(0, 0.2, 1, 1) }, { to: W(dx - 2.2, 6, 3, -1), pole: D(0, 0, 1, -1) }],
        arms: [{ to: W(h[0] + dx, h[1], h[2], 1), pole: D(-0.2, 1, -0.6, 1) }, { to: W(dx + 199.3, 4, 6, -1), pole: D(0, 1, 0, -1) }] }), { hs: -30 });
      const m = { obliques: 0.5, lats: 0.4, delts: 0.3 };
      return Object.assign({ zs: 12, keys: [[0, k(-4, [184, 73, 5])], [0.5, k(0, [126, 108, 34])], [1, k(4, [120, 10, 45])]], equip: 'none', noPath: true, cam: { dx: -40, k: 0.88 }, view0: 'three',
        props: rsProp.mat(-40, 210).concat(o.ball ? [['ball', [108, 6.5, 2], 6.5, 'pad']] : [['cap', [108, 7.5, -22], [108, 7.5, 22], 7.5, 7.5, 'pad', 0.2]]) },
        _mSeq([['Sweep over', 1.8, 0, 1, m, 'Sweep the top arm over and down to the floor in front; the ribs roll over the tool.'], ['Reach back', 1.8, 1, 0, m, 'Reach back overhead and breathe into the side; roll a little further along.']], [0, 1]));
    }
    /* feat 764 — triceps: on the side, the bottom arm overhead with the back of its upper arm on a ball; the elbow bends,
       the hand coming back toward the head, and straightens again over it. */
    if (at === 'triceps') {
      const hand = deg => { const r = deg * Math.PI / 180; return W(168 + RS_FORE * Math.cos(r), 13 + RS_FORE * Math.sin(r), 6, -1); };   // the forearm turning about an elbow resting on the ball
      const k = deg => fr(80, 17, 15, (W2, D) => ({ legs: [{ to: W2(-7.8, 15, 1, 1), pole: D(0, 0.2, 1, 1) }, { to: W2(-2.2, 6, 3, -1), pole: D(0, 0, 1, -1) }],
        arms: [{ to: W2(96, 34, 30, 1), pole: D(0, 1, 0, 1) }, { to: hand(deg), pole: D(1, -0.6, 0, -1) }] }), { hs: -24 });
      let W = null; fr(80, 17, 15, (W2) => { W = W2; return {}; });
      return _mSpec({ keys: [[0, k(4)], [0.5, k(65)], [1, k(125)]], equip: 'none', noPath: true, cam: { dx: -40, k: 0.88 }, view0: 'three',
        props: J => { const X = J.xf || (q => q), a = J.arms[1], sh = X(a.sh), el = X(a.el || a.grip), b = [sh[0] + (el[0] - sh[0]) * 0.62, 4.2, sh[2] + (el[2] - sh[2]) * 0.62]; return rsProp.mat(-40, 210).concat([['ball', b, 4.2, 'pad']]); } },
        { start: 'bottom', t: [1.6, 0.6, 1.6, 0.6], m: { triceps: 0.5, lats: 0.3 }, lab: ['Straighten', 'Arm long', 'Bend', 'Bent'],
          cue: ['Straighten the elbow over the ball.', 'On the side, the bottom arm overhead, the back of the upper arm on a ball.', 'Bend the elbow, the hand coming back toward the head; the ball stays where it is.', 'Shift the arm an inch along the ball and go again.'] }); }
    const ball = !!o.ball, h0 = 32, T = 31, R = ball ? 5 : 10;
    const k = dx => fr(76 + dx, h0, T, (W, D) => ({ legs: [{ to: W(36, RS.ankleY, 26, 1), pole: D(0.3, 0.8, 0.6, 1) }, { to: W(dx - 4.4, 8, -3, -1), pole: D(0, 0, 1, -1) }],
      arms: [{ to: W(78 + dx, h0 + 16, 4, 1), pole: D(0.2, 1, -0.6, 1) }, { to: W(131, 3.5, 33, -1), pole: D(0, -1, -0.3, -1) }] }));
    return _mSpec({ keys: [[0, k(-R)], [1, k(R)]], equip: 'none', noPath: true, cam: { dx: -30, k: 0.9 }, view0: 'three',
      props: rsProp.mat(-40, 200).concat(ball ? [['ball', [88, 6.5, -2], 6.5, 'pad']] : [['cap', [58, 7.5, -24], [58, 7.5, 24], 7.5, 7.5, 'pad', 0.2]]) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { obliques: 0.5, delts: 0.5, abs: 0.3 }, lab: ['Roll down', 'Pause', 'Roll up', 'Pause'],
        cue: ball ? ['Ease the hip down onto the ball, just above the bony point.', 'Hold on a hot spot; swing the top leg to floss.', 'Shift a little toward the glute, slowly.', 'Breathe out and let the hip sink.'] :
          ['Roll down toward the knee; stop short of it.', 'Hold on a tender spot and breathe out.', 'Roll up toward the hip, an inch at a time.', 'The top foot and the forearm take weight off if it is too much.'] });
  }
  /* feat 732 — addbar: the adductor barbell smash. Sat, one leg out to the side with the knee bent (the inner thigh up), a
     light barbell rolled along it by both hands, its plates on the floor. */
  if (at === 'addbar') { const pose = z => ({ pelvis: [0, 12], trunk: 84, lean: 18, legs: [{ to: [36, RS.ankleY + 2, 14], pole: [0, 0.2, 1], toeOut: 70 }, { to: [86, RS.ankleY + 1, 13], pole: [0, 1, 0] }],
      arms: [{ to: [27, 22.5, z], pole: [-0.3, 1, 0.6] }, { to: [-9, 22.5, -z], pole: [-0.3, 1, 0.6] }], look: 24 });
    const bar = J => { const z = (J.arms[0].grip[2] + J.arms[1].grip[2]) / 2; return [['cap', [-66, 22.5, z], [86, 22.5, z], 1.4, 1.4, 'steel'], ['disc', [-52, 22.5, z], 22.5, 'x', 'p20', 4], ['disc', [72, 22.5, z], 22.5, 'x', 'p20', 4]]; };
    return _mSpec({ keys: [[0, pose(22)], [1, pose(42)]], equip: 'none', noPath: true, cam: { dx: 10, k: 0.86 }, view0: 'three', props: J => rsProp.mat(-60, 100).concat(bar(J)) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { forearms: 0.3, delts: 0.2 }, lab: ['Roll in', 'Pause', 'Roll out', 'Pause'],
        cue: ['Roll the bar back up the inner thigh; stop short of the groin.', 'Pause on a tight spot; bend and straighten the knee under it.', 'Roll it out toward the knee, slowly.', 'Breathe; let the leg relax under the weight.'] });
  }
  /* feat 732 — glute: on a ball (ball) the hips sit lower; high: leaning further back with the ball higher on the glute.
     The crossed knee rotates in and out to floss as the hips rock. */
  if (at === 'glute') { const ball = !!o.ball, hi = !!o.high, y = ball ? 20 : 24, pose = (x, open) => ({ pelvis: [x, y], trunk: hi ? 128 : 118, legs: [{ to: [26, y + 21, -9], pole: open ? [0, 0.4, 1] : [0.1, 1, 0], fdir: 10 }, { to: [46, RS.ankleY, 13], pole: [0, 1, 0.2] }], arms: { to: [hi ? -42 : -34, 3, 26], pole: [-1, 0, 0.3] }, look: 0 });
    return _mSpec({ keys: [[0, pose(-6, 1)], [1, pose(6, 0)]], equip: 'none', track: 'hip', cam: { dx: 10 }, view0: 'three', props: rsProp.mat(-80, 90).concat(ball ? [['ball', [hi ? -5 : 0, 6, 9], 6, 'pad']] : [['cap', [0, 8.5, -24], [0, 8.5, 24], 8.5, 8.5, 'pad', 0.2]]) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { triceps: 0.3, delts: 0.3, abs: 0.3 }, lab: ['Roll down', 'Pause', 'Roll up', 'Pause'],
        cue: ['Roll toward the top of the hip; the crossed knee opens.', 'Lean toward the crossed leg and hold on a tender spot.', 'Roll slowly down toward the top of the thigh, the knee turning in.', 'Breathe out and let the glute soften over it.'] }); }
  if (at === 'add') { const pose = z => ({ pelvis: [0, 22], pz: z, trunk: 16, legs: [{ to: [-34, 9, 50 + z], pole: [0.2, 0.3, 1], fdir: -60 }, { to: [-86, 8, 10 - z], pole: [0, -1, 0] }], arms: { f: 0, a: 4, e: 90, hint: [1, 0, 0] }, look: -8 });
    return _mSpec({ keys: [[0, pose(-6)], [1, pose(8)]], equip: 'none', track: 'hip', cam: { dx: 20 }, view0: 'three', props: rsProp.mat(-120, 100).concat([['cap', [-44, 8.5, 32], [12, 8.5, 32], 8.5, 8.5, 'pad', 0.2]]) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { abs: 0.4, delts: 0.4 }, lab: ['Roll in', 'Pause', 'Roll out', 'Pause'],
        cue: ['Shift the hips away so the roller moves toward the knee.', 'Hold on a tight spot; bend and straighten the knee.', 'Shift back toward the roller, up the inner thigh toward the groin.', 'Breathe; let the inner thigh relax onto it.'] }); }
  /* feat 767 — THE QUAD, HIP AND SHIN SMASHES, each its own way (eight played the quad roll). how: knee (face down on
     the forearms, one thigh on the roller, that knee bending and straightening), supra (a ball just above the kneecap, the
     knee bending), psoas (lying on a ball low on the belly beside the hip bone, that knee bending), pec (the anterior
     compartment: face down, a ball under the front of the shoulder, the arm sweeping along the floor from the side to
     overhead), bar (sat with the legs long, a loaded barbell rolled down the thighs by both hands), partner (on the back,
     the legs long for a partner's foot on the thigh, the heel sliding in), shin (on all fours, the front of one shin on a
     roller, rocking along it). */
  if (at === 'quad' && o.how) {
    const H = o.how, fore = { to: [88, 2, 22], pole: [-0.3, -1, 0] }, arcKeys = (b, kn0) => { const hp = b.pelvis, v = [kn0[0] - hp[0], kn0[1] - hp[1]], L = Math.hypot(v[0], v[1]), kn = [hp[0] + v[0] / L * (RS.thigh - 0.5), hp[1] + v[1] / L * (RS.thigh - 0.5)];   /* the knee rests a hair short of full reach, so the straight leg is reachable */
      return [0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1].map(f => { const th = 3.03 + (1.2 - 3.03) * f,   /* from a relaxed leg (14 degrees short of straight: near straight, a chord moves the knee a lot) */ an = [kn[0] + RS.shank * Math.cos(th), kn[1] + RS.shank * Math.sin(th), 11], md = [(hp[0] + an[0]) / 2, (hp[1] + an[1]) / 2];   /* the heel on an arc about the knee; the pole aims at the knee so it stays there */
        const pv = [kn[0] - md[0], kn[1] - md[1]], pl = Math.hypot(pv[0], pv[1]);   /* nearly straight, the aim is noise: the knee points down */
        return [f, Object.assign({}, b, { legs: [{ to: an, pole: pl < 4 ? [0, -1, 0] : [pv[0] / pl, pv[1] / pl, 0], fdir: th * 180 / Math.PI }, { f: -86, a: 4, k: 4, fdir: 180 }] })]; }); },   /* the feet pointed, as they lie face down */   /* face down, the heel lifting on an arc about the knee on the floor (an angle-form knee bend drove it into the floor) */ ball = (c, r) => ['ball', c, r || 4.2, 'pad'];
    let A, B, M, KS, props = rsProp.mat(-120, 110), t = [1.4, 0.6, 1.4, 0.8], m = { quads: 0.5, abs: 0.3 }, lab = ['Straighten', 'Leg long', 'Bend', 'Bent'], cue, extra = {};
    if (H === 'knee') { const b = { pelvis: [-2, 25], trunk: 12.6, look: -8, arms: fore }; KS = arcKeys(b, [-46, 22]);
      props = props.concat([['cap', [-30, 8.5, -24], [-30, 8.5, 24], 8.5, 8.5, 'pad', 0.2]]); extra = { cam: { dx: 20 } };
      cue = ['Straighten the knee back out over the roller.', 'Face down on the forearms, the roller under the middle of one thigh.', 'Bend the knee, the heel toward the glute, flossing the quad over the roller.', 'Then straighten; shift an inch and repeat.']; }
    else if (H === 'supra') { const b = { pelvis: [-12, 20], trunk: 7.6, look: -8, arms: fore }; KS = arcKeys(b, [-56, 17]);
      props = J => { const l = J.legs[0], q = l.hip.map((v, i) => v + (l.knee[i] - v) * 0.86); return rsProp.mat(-120, 110).concat([ball([q[0], 4.2, q[2]])]); }; extra = { cam: { dx: 20 } };
      cue = ['Straighten the knee over the ball.', 'Face down on the forearms, a ball just above one kneecap.', 'Bend the knee slowly; the ball works the tissue above the kneecap.', 'Straighten it fully again: the lockout is what this restores.']; }
    else if (H === 'psoas') { const b = { pelvis: [0, 16], trunk: 6, look: -10, arms: { to: [66, 8, 6], pole: [0, -0.2, 1] } }; KS = arcKeys(b, [-44, 13]);
      props = props.concat([ball([13, 6, 7], 6)]); m = { hipFlexors: 0.5, abs: 0.4 }; extra = { view0: 'three' };
      cue = ['Lower the foot back down.', 'Face down on a ball low on the belly, just inside the hip bone, the head resting on the hands.', 'Bend that knee slowly while breathing out into the ball.', 'Breathe and let the ball sink in; no forcing.']; }
    else if (H === 'pec') { const b = { pelvis: [0, 12], trunk: 4, look: -6, legs: { f: -88, a: 4, k: 2, fdir: 180 } }, arm = q => [{ to: q, pole: [0, 1, 0.2] }, { to: [62, 8, 4], pole: [0, -0.2, 1] }];
      A = Object.assign({}, b, { arms: arm([0, 4, 30]) }); M = Object.assign({}, b, { arms: arm([48, 4, 86]) }); B = Object.assign({}, b, { arms: arm([110, 6, 34]) });
      props = props.concat([ball([46, 5, 15], 5)]); t = [2.4, 0.6, 2.4, 0.6]; m = { pecs: 0.5, delts: 0.4 }; lab = ['Sweep down', 'Arm by the side', 'Sweep up', 'Overhead']; extra = { view0: 'three' };
      cue = ['Sweep the arm back down along the floor.', 'Face down, a ball under the front of one shoulder, that arm by the side.', 'Sweep the arm out along the floor and on overhead, over the ball.', 'Overhead; breathe into the front of the shoulder.']; }
    else if (H === 'bar') { const b = { pelvis: [0, 12], trunk: 86, look: 16, legs: { to: [86, 8, 13], pole: [0, 1, 0], fdir: 84 } }, h = x => ({ to: [x, 24, 30], pole: [0, -1, 0.4] });
      A = Object.assign({}, b, { arms: h(24) }); B = Object.assign({}, b, { arms: h(42) }); t = [2.4, 0.6, 2.4, 0.6]; m = { forearms: 0.3, delts: 0.3 }; lab = ['Roll up', 'Near the hip', 'Roll down', 'Near the knee'];
      props = J => { const x = J.arms[0].grip[0]; return rsProp.mat(-60, 120).concat([['cap', [x, 22.5, -70], [x, 22.5, 70], 1.4, 1.4, 'steel'], ['disc', [x, 22.5, 54], 22.5, 'z', 'p20', 4], ['disc', [x, 22.5, -54], 22.5, 'z', 'p20', 4]]); };
      cue = ['Roll the bar back up toward the hips.', 'Sat with the legs long, a loaded barbell across the thighs, a hand either side.', 'Roll it slowly down the thighs toward the knees, letting its weight sink in.', 'Pause on a tight spot and bend the knee under it.']; }
    else if (H === 'partner') { const b = { pelvis: [22, 11], trunk: 178, look: 0, arms: { to: [12, 3, 28], pole: [0, 1, 0.2] } }, lg = x => [{ to: [x, 8, 11], pole: [0, 1, 0.2], fdir: 84 }, { to: [109, 8, 11], pole: [0, 1, 0.2], fdir: 84 }];
      A = Object.assign({}, b, { legs: lg(109) }); B = Object.assign({}, b, { legs: lg(72) }); t = [1.8, 0.6, 1.8, 0.6]; m = { quads: 0.3 }; extra = { view0: 'three' };
      cue = ['Slide the heel back out, the leg long.', 'On the back, the legs long and relaxed; a partner stands a foot on the thigh.', 'Slide the heel in, bending the knee under the pressure.', 'Stay soft and breathe; the partner moves the foot along.']; }
    else { const kn = { to: [-44, RS.ankleY, 11], pole: [1, 0, 0], fdir: 180 }, sh = { to: [-44, 22, 11], pole: [1, 0, 0], fdir: 180 }, hands = { to: [50.7, 3, 19], pole: [-1, 0.2, 0.4] };
      A = { pelvis: [2, 52], trunk: 14, look: -6, legs: [sh, kn], arms: hands }; B = { pelvis: [-10, 50], trunk: 22, look: -8, legs: [sh, kn], arms: hands };
      props = props.concat([['cap', [-24, 7.5, 2], [-24, 7.5, 24], 7.5, 7.5, 'pad', 0.2]]); t = [2.0, 0.6, 2.0, 0.6]; m = { shins: 0.4, delts: 0.3 }; lab = ['Rock forward', 'Set', 'Rock back', 'Back'];
      cue = ['Rock forward again over the hands.', 'On all fours, the front of one shin on a roller just outside the bone.', 'Rock back so the roller travels up the shin toward the knee.', 'Turn the leg a little to reach the outside of the shin.']; }
    return _mSpec(Object.assign({ keys: KS || (M ? [[0, A], [0.5, M], [1, B]] : [[0, A], [1, B]]), equip: 'none', noPath: true, props }, extra), { start: 'bottom', t, m, lab, cue });
  }
  if (at === 'quad') {
    const arms = { f: 0, a: 4, e: 90, hint: [1, 0, 0] }, pose = (x) => ({ pelvis: [x, 25], trunk: 12.6, legs: { f: -86, a: 4, k: 4, fdir: 180 }, arms: { to: [88, 2, 22], pole: [-0.3, -1, 0] }, look: -8 });   // feat 677 — forearms on the mat; feat 732 — the hips at 25 (trunk 12.6 keeps the shoulders where they were): the thighs on the roller, not in it; the forearms planted while the body slides
    return _mSpec({ keys: [[0, pose(-6)], [1, pose(14)]], equip: 'none', track: 'hip', cam: { dx: 20 }, props: rsProp.mat(-120, 100).concat([['cap', [-30, 8.5, -24], [-30, 8.5, 24], 8.5, 8.5, 'pad', 0.2]]) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { quads: 0.5, abs: 0.5, delts: 0.4 }, lab: ['Roll down', 'Pause', 'Roll up', 'Pause'],
        cue: ['Roll slowly back toward the knee.', 'Stop on a tender spot and breathe until it eases.', 'Roll toward the hip an inch at a time; relax the leg.', 'Bend and straighten the knee on a tight spot.'] });
  }
  /* feat 766 — THE CALF, SHIN AND HAMSTRING SMASHES, each its own way (a dozen played the calf roll). how: ankle (one calf
     on a ball, the foot pointing and pulling back), plate (the roll with a plate lying on the shin), bar (the calves rolled
     over a loaded barbell lying on the floor), ham (sat on a box, a ball under the hamstring, the knee straightening and
     bending), monkey (the hamstring over a racked bar, the other foot down, the hands on the bar), shin (sat, one knee
     dropped out, the thumbs tacking the inside of the shin as the foot moves), shinchair (the same with the ankle on the
     other knee, sat on a chair), balls (kneeling, the front of one shin on two taped balls, sitting back), partner (face
     down, the calf relaxed for a partner's foot, the foot moving), saw (the calf sawn side to side across the other knee),
     whack (an ankle over the other knee, a ball pressed and struck round the ankle bone). */
  if (at === 'calf' && o.how && o.how !== 'plate' && o.how !== 'bar') {
    const H = o.how, sit = more => Object.assign({ pelvis: [0, 12], trunk: 120, look: 6, arms: { to: [-44, 3, 24], pole: [-1, 0.3, 0.3] } }, more), long = { to: [86, 8, 13], pole: [0, 1, 0], fdir: 84 }, ball = (c, r) => ['ball', c, r || 4.2, 'pad'];
    let A, B, props = rsProp.mat(-70, 130), t = [1.2, 0.4, 1.2, 0.4], m = { calves: 0.4, shins: 0.3 }, lab = ['Point', 'Toes pointed', 'Pull back', 'Toes up'], cue, extra = {};
    if (H === 'ankle') { const lg = f => [{ to: [86, 12, 13], pole: [0, 1, 0], fdir: f }, long]; A = sit({ legs: lg(40) }); B = sit({ legs: lg(110) }); props = props.concat([ball([58, 4.2, 13])]);
      cue = ['Point the toes away.', 'Sat back on the hands, one calf on a ball, the other leg long.', 'Pull the toes back toward the shin, the calf working over the ball.', 'Shift the ball an inch and go again; cross the other leg on top for more.']; }
    else if (H === 'ham') { const sh = k => [{ to: k, pole: [1, 0.4, 0.2], fdir: 20 }, { to: [40, RS.ankleY, 12], pole: [1, 0.3, 0.2], fdir: 0 }], seat = { pelvis: [-4, 55], trunk: 92, look: 0, arms: { to: [-16, 50, 24], pole: [-1, 0, 0.3] } };   /* the thigh resting on the ball */
      A = Object.assign({}, seat, { legs: sh([44, 16, 12]) }); B = Object.assign({}, seat, { legs: sh([82, 54, 12]) }); props = rsProp.box(-26, 26, 46).concat([ball([20, 50.2, 11])]); t = [1.4, 0.4, 1.4, 0.6]; m = { hams: 0.5, quads: 0.4 };
      lab = ['Bend', 'Knee bent', 'Straighten', 'Straight']; cue = ['Bend the knee back down.', 'Sat on a box, a ball under the middle of the hamstring.', 'Straighten the knee over the ball, flossing the tissue under it.', 'Then bend it again; move the ball an inch and repeat.']; }
    else if (H === 'monkey') { const st = { to: [-14, RS.ankleY, 12], pole: [1, 0.2, 0.3], fdir: 0 }, sh = k => [{ to: k, pole: [1, 0.4, 0.2], fdir: 20 }, st], hold = { to: [12, 73, 38], pole: [0, -1, 0.6] }, b = { pelvis: [-10, 79], trunk: 88,   /* the hands on the bar either side */ look: 0, arms: hold };
      A = Object.assign({}, b, { legs: sh([36, 40, 12]) }); B = Object.assign({}, b, { legs: sh([74, 76, 12]) }); props = [['cap', [12, 70, -104], [12, 70, 104], 1.4, 1.4, 'steel']].concat(rsProp.uprights(14, 68, 60)); t = [1.4, 0.4, 1.4, 0.6]; m = { hams: 0.5, quads: 0.4, forearms: 0.3 };
      lab = ['Bend', 'On the bar', 'Straighten', 'Straight']; cue = ['Bend the knee down again.', 'The back of one thigh over a bar racked at hip height, the other foot down, the hands on the bar.', 'Let the bodyweight sink onto the bar and straighten the knee.', 'Then bend it; inch along the bar and repeat.']; }
    else if (H === 'shin') { const lg = f => [{ to: [30, 8, -2], pole: [0, 0.2, 1], fdir: f }, long], hands = [{ to: [30, 17, 26], pole: [0, -1, 0.3] }, { to: [24, 17, -12], pole: [0, -1, 0.3] }];
      A = sit({ trunk: 84, look: 20, legs: lg(10), arms: hands }); B = sit({ trunk: 84, look: 20, legs: lg(60), arms: hands }); m = { shins: 0.4 };
      cue = ['Point the foot away.', 'Sat up, one knee dropped out so the inside of the shin faces up, the thumbs pressing in beside the bone.', 'Pull the foot up and in while the thumbs hold the tissue.', 'Move the thumbs an inch along the bone and repeat.']; }
    else if (H === 'shinchair') { const lg = f => [{ to: [40, 62, -11], pole: [0.3, 0.2, 1], fdir: f }, { to: [44, RS.ankleY, 12], pole: [1, 0.2, 0.2], fdir: 0 }], hands = [{ to: [34, 72, 22], pole: [0, -1, 0.5] }, { to: [40, 72, -6], pole: [0, -1, 0.5] }], b = { pelvis: [0, 54], trunk: 84, look: 16, arms: hands };
      A = Object.assign({}, b, { legs: lg(0) }); B = Object.assign({}, b, { legs: lg(50) }); props = rsProp.seat(-18, 16, 48); m = { shins: 0.4 };
      cue = ['Point the foot away.', 'Sat on a chair, one ankle on the other knee, the inside of the shin facing up.', 'Pull the foot up while the thumbs press in beside the shin bone.', 'Move along the bone an inch at a time.']; }
    else if (H === 'balls') { const ps = p => ({ to: [-RS.shank, 11, 11], pole: [1, 0, 0], fdir: p }), kn = { to: [-RS.shank, RS.ankleY, 11], pole: [1, 0, 0], fdir: 180 }, h = psi => [-RS.thigh * Math.cos(psi * Math.PI / 180), 7 + RS.thigh * Math.sin(psi * Math.PI / 180)];
      A = { pelvis: h(62), trunk: 90, look: 0, legs: [ps(180), kn], arms: { to: [-6, 36, 16], pole: [0, -1, 0.3] } }; B = { pelvis: h(36), trunk: 86, look: 0, legs: [ps(150), kn], arms: { to: [-14, 26, 16], pole: [0, -1, 0.3] } };
      props = rsProp.mat(-100, 60).concat([ball([-22, 4.2, 7]), ball([-22, 4.2, 15])]); t = [1.6, 0.6, 1.8, 2.0]; m = { shins: 0.4 }; lab = ['Rise', 'Shin on the balls', 'Sit back', 'Hold'];
      cue = ['Come up off the heel.', 'Kneeling, the front of one shin on two taped balls, the bone in the gap between them.', 'Sit back so the balls press in from both sides; work the foot up and down.', 'Hold on a tight spot, then move an inch along the shin.']; }
    else if (H === 'partner') { const lg = f => [{ to: [-88.2, 8, 12], pole: [0, -1, 0], fdir: f }, { to: [-88.2, 8, 12], pole: [0, -1, 0], fdir: 180 }],   /* the legs straight, the knees on the floor */ b = { pelvis: [0, 12], trunk: 2, look: -4, arms: { to: [64, 9, 7], pole: [0, -0.1, 1] } };
      A = Object.assign({}, b, { legs: lg(180) }); B = Object.assign({}, b, { legs: lg(235) }); props = rsProp.mat(-110, 90); t = [1.4, 0.6, 1.4, 0.6]; m = { calves: 0.3 }; extra = { view0: 'three' };
      cue = ['Let the foot point back again.', 'Face down, the legs long and relaxed; a partner stands a foot on the calf.', 'Pull the toes down and under while the partner keeps the pressure on.', 'Breathe and stay soft; the partner moves the foot an inch at a time.']; }
    else if (H === 'saw') { const lg = z => [{ to: [78, 24, z], pole: [0, 0.6, 1], fdir: 84 }, long];   /* this calf across the long leg's shin near the ankle, sliding over it; the knee stays on its own side */
      A = sit({ legs: lg(-18) }); B = sit({ legs: lg(-6) }); t = [1.0, 0.2, 1.0, 0.2]; m = { calves: 0.3, hipFlexors: 0.3 }; lab = ['Saw back', 'Across', 'Saw across', 'Across']; extra = { view0: 'three' };
      cue = ['Saw back the other way.', 'Sat back on the hands, the other leg long, this calf lying across its shin.', 'Drag the calf sideways across the shin bone: a sawing shear, not a roll.', 'Keep sawing; move along the calf an inch at a time.']; }
    else { const lg = [{ to: [24, 56, -10], pole: [0.3, 0.2, 1], fdir: 0 }, { to: [50, RS.ankleY, 12], pole: [0, 1, 0.2], fdir: 0 }], hand = y => [{ to: [24, y, -4], pole: [0, -1, 0.6] }, { to: [-30, 3, 24], pole: [-1, 0.3, 0.3] }];
      A = { pelvis: [0, 12], trunk: 100, look: 24, legs: lg, arms: hand(72) }; B = { pelvis: [0, 12], trunk: 98, look: 26, legs: lg, arms: hand(62) }; t = [0.5, 0.2, 0.3, 0.3]; m = { forearms: 0.3 }; lab = ['Lift', 'Up', 'Strike', 'On the ankle'];
      props = J => rsProp.mat(-70, 130).concat([['ball', [J.arms[0].grip[0], J.arms[0].grip[1] - 4, J.arms[0].grip[2]], 3.6, 'pad']]); extra = { view0: 'three' };
      cue = ['Lift the ball off again.', 'Sat up, one ankle across the other knee, a ball in the hand.', 'Press and strike the ball into the tissue round the ankle bone.', 'Work all round the ankle, two minutes at most.']; }
    return _mSpec(Object.assign({ keys: [[0, A], [1, B]], equip: 'none', noPath: true, props }, extra), { start: 'bottom', t, m, lab, cue });
  }
  if (at === 'calf') {
    const cl = { pole: [0, 1, 0], fdir: 84 }, bar = o.how === 'bar', ay = bar ? 29 : 21, py = bar ? 30 : 24, tr = bar ? 134 : 128;   /* feat 766 — bar: the calves over a loaded barbell (22.5 up) */
    const pose = (x) => ({ pelvis: [x, py], trunk: tr, legs: [Object.assign({ to: [x + 87.6, ay, 13] }, cl), Object.assign({ to: o.cross ? [x + 84, ay + 10, -11] : [x + 87.6, ay, 13] }, cl)], arms: { to: [-44, 3, 24], pole: [-1, 0.3, 0.3] } });   // feat 732 — the calves on top of the roller (they sank 3 cm into it), the legs long, the hands planted where they reach the floor; cross: the other leg on top
    const tool = bar ? [['cap', [66, 22.5, -100], [66, 22.5, 100], 1.4, 1.4, 'steel'], ['disc', [66, 22.5, 66], 22.5, 'z', 'p20', 4], ['disc', [66, 22.5, -66], 22.5, 'z', 'p20', 4]] : [['cap', [66, 7.5, -24], [66, 7.5, 24], 7.5, 7.5, 'mat', 0.2]];
    const plate = o.how === 'plate' ? (J => { const l = J.legs[0], c = l.knee.map((v, i) => v + (l.ankle[i] - v) * 0.5); return [['disc', [c[0], c[1] + 7.5, c[2]], 15, 'y', 'iron', 3]]; }) : null;   /* plate: a plate lying across the shin */
    return _mSpec({ keys: [[0, pose(-8)], [1, pose(8)]], equip: 'none', track: 'hip', cam: { dx: -24 }, props: plate ? (J => rsProp.mat(-70, 130).concat(tool, plate(J))) : rsProp.mat(-70, 130).concat(tool) },
      { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { triceps: 0.5, delts: 0.5, abs: 0.4 }, lab: ['Roll down', 'Pause', 'Roll up', 'Pause'],
        cue: ['Roll back toward the ankle.', 'Hold on a tight spot and circle the foot.', 'Lift the hips and roll toward the knee, slowly.', 'Cross the other leg on top for more pressure.'] });
  }
  /* feat 764 — THE UPPER-BACK SMASHES, EACH ITS OWN WAY (twenty played one roll). how: ext (the hips down, arching back
     over the roller at one segment of the mid-back), dball (the same over two balls taped either side of the spine), one (over
     one ball beside the spine), rock (arched, the shoulders rocking side to side across it), side (rolling the chest onto
     one side over it), over (arching with the arms overhead), ir (arching while one arm sweeps across the body), plate (a
     ball under the upper back, a plate held on the chest, the body sliding along), bar (the upper back over a loaded barbell
     lying on the floor, the hips up, rolling), wheel (back over a yoga wheel, rolling it toward the head as the arms reach
     overhead), keg (back over a keg, arching, the arms going overhead) and anchor (the keg, the hands holding a post behind),
     rotator (a ball under one shoulder blade, that arm sweeping along the floor from the side to overhead). peanut keeps
     the roll, on two taped balls. The back's surface is 9 cm from the trunk's line, so a trunk resting on a tool whose top
     is at y has its line at y + 9 there. */
  const tv = (px, py, top, xr) => 180 - Math.atan2(top + 9 - py, px - xr) * 180 / Math.PI, behind = { f: 150, a: 40, e: 150, local: true, hint: [0, 0, 1] }, feet = { to: [64, RS.ankleY, 13], pole: [0, 1, 0.2] };
  if (at === 'back' && o.how && o.how !== 'peanut') {
    const H = o.how, ball = (x, z, r) => ['ball', [x, r || 4.2, z], r || 4.2, 'pad'], mat = rsProp.mat(-100, 100);
    const lie = (tr, cu, lk, more) => Object.assign({ pelvis: [12, 11], trunk: tr, curl: cu, look: lk, legs: feet, arms: behind }, more || {});
    let A, B, M, props = mat.concat([['cap', [-24, 7.5, -24], [-24, 7.5, 24], 7.5, 7.5, 'mat', 0.2]]), t = [2.0, 0.6, 2.4, 2.0], m = { erectors: 0.4, abs: 0.3 }, extra = {};
    let lab = ['Curl up', 'Set', 'Extend', 'Hold'], cue = ['Curl the chest up a little, chin in, the hips staying down.', 'The roller across the mid-back, the hips on the floor, the hands behind the head.', 'Breathe out and arch back over it, one segment at a time.', 'Hold the extension; then move an inch along and go again.'];
    const T0 = tv(12, 11, 15, -24), T1 = tv(12, 11, 8.4, -24);
    A = lie(T0, 0.15, 14); B = lie(T0 + 2, -0.26, -30);   // as far back as leaves the head just on the floor
    if (H === 'dball' || H === 'one') { props = mat.concat(H === 'one' ? [ball(-24, 5)] : [ball(-24, -4.2), ball(-24, 4.2)]); A = lie(T1, 0.15, 14); B = lie(T1 + 1, -0.05, -24);   // the balls are low: a little arch already lays the head down
      cue[1] = H === 'one' ? 'One ball just beside the spine at the mid-back, the hips on the floor, the hands behind the head.' : 'Two balls taped together, one either side of the spine, at the mid-back.'; }
    else if (H === 'rock') { A = lie(T0, -0.2, -8, { twist: -22 }); B = lie(T0, -0.2, -8, { twist: 22 }); t = [1.6, 0.8, 1.6, 0.8]; lab = ['Rock', 'Over one side', 'Rock', 'Over the other'];
      cue = ['Rock back across the spine to the first side.', 'Arched over the roller, the shoulders rolled to one side of the spine.', 'Rock slowly across to the other side.', 'Pause on the muscle beside the spine and breathe.']; }
    else if (H === 'side') { A = lie(T0, -0.1, 0); B = lie(T0, -0.1, -10, { twist: 42 }); t = [2.0, 0.6, 2.0, 3.0]; lab = ['Roll back', 'Square', 'Roll onto the side', 'Hold'];
      cue = ['Roll back to square.', 'The roller across the mid-back, the hands behind the head.', 'Roll the chest onto one side over the roller, off the spine.', 'Hold on the muscle beside the spine; breathe into it.']; }
    else if (H === 'over') { const ov = { f: 178, a: 14, e: 6, local: true }; A = lie(T0, 0.1, 6, { arms: ov }); B = lie(T0 + 2, -0.26, -30, { arms: ov });
      cue = ['Curl up a little, the arms still long overhead.', 'The roller across the mid-back, the arms reaching overhead.', 'Arch back over the roller and let the arms go long toward the floor behind.', 'Hold: the overhead position you press and hang in.']; }
    else if (H === 'ir') { const a0 = [{ to: [-28, 3, 62], pole: [0, 1, 0.2] }, behind], a1 = [{ to: [2, 32, -10], pole: [0, 1, 0.6] }, behind];
      A = lie(T0 + 1, -0.24, -14, { arms: a0 }); B = lie(T0 + 1, -0.24, -14, { arms: a1 }); t = [1.6, 0.6, 1.6, 0.6]; lab = ['Open', 'Arm out', 'Sweep across', 'Across'];
      cue = ['Sweep the arm back out to the floor at the side.', 'Arched over the roller, one arm out on the floor.', 'Sweep the arm across the body, turning it in, over the roller.', 'The shoulder rolls in; the tissue under the roller floss.']; }
    else if (H === 'plate') { const tp = x => tv(x, 11, 8.4, -28), hug = (x) => { const r = (180 - tp(x)) * Math.PI / 180, c = [x - 36 * Math.cos(r) + 11 * Math.sin(r), 11 + 36 * Math.sin(r) + 11 * Math.cos(r)]; return { to: [c[0], c[1] + 2, 17], pole: [0, -0.4, 1] }; };
      A = lie(tp(14), 0, 4, { pelvis: [14, 11], arms: hug(14) }); B = lie(tp(6), 0, 4, { pelvis: [6, 11], arms: hug(6) }); t = [2.4, 1.0, 2.4, 1.0]; lab = ['Slide down', 'Pause', 'Slide up', 'Pause'];
      props = J => { const c = [J.hip[0] + (J.shd[0] - J.hip[0]) * 0.7, J.hip[1] + (J.shd[1] - J.hip[1]) * 0.7 + 12, 0]; return mat.concat([ball(-28, 6), ['disc', c, 17, 'y', 'iron', 3]]); };
      cue = ['Slide back the other way.', 'A ball under the upper back beside the spine, a plate held flat on the chest.', 'Slide along so the ball moves down the back, the plate pressing you onto it.', 'Pause on a stiff spot and breathe under the weight.']; }
    else if (H === 'bar') { const py = 30, k = x => lie(tv(x, py, 23.9, -26), 0, 6, { pelvis: [x, py] }); A = k(4); B = k(22); t = [3.0, 1.0, 3.0, 1.0]; lab = ['Roll down', 'Pause', 'Roll up', 'Pause']; extra = { track: 'hip' };
      props = mat.concat([['cap', [-26, 22.5, -100], [-26, 22.5, 100], 1.4, 1.4, 'steel'], ['disc', [-26, 22.5, 66], 22.5, 'z', 'p20', 4], ['disc', [-26, 22.5, -66], 22.5, 'z', 'p20', 4]]);
      cue = ['Push with the feet and roll back toward the shoulders.', 'A loaded barbell on the floor, the upper back across it, the hips up.', 'Roll down the back over the bar; its weight keeps it from moving.', 'Pause on a stiff spot and breathe.']; }
    else if (H === 'wheel') { A = lie(tv(20, 30, 32, -14), -0.2, 0, { pelvis: [20, 30], arms: { f: 150, a: 30, e: 120, local: true } }); B = lie(tv(12, 36, 32, -24), -0.5, -36, { pelvis: [12, 36], arms: { f: 178, a: 12, e: 6, local: true } });
      t = [2.0, 0.8, 2.6, 3.0]; m = { erectors: 0.4, abs: 0.4, delts: 0.3 }; lab = ['Roll back up', 'Set', 'Roll over', 'Hold']; extra = { track: 'hip' };
      props = J => { const x = J.hip[0] + (J.shd[0] - J.hip[0]) * 0.62; return mat.concat([['disc', [x, 16, 0], 16, 'z', 'swiss', 12]]); };
      cue = ['Roll the wheel back down toward the hips.', 'Sat against a yoga wheel, then lying back over it, the feet flat.', 'Push with the feet so the wheel rolls toward the head, the arms reaching overhead.', 'Hold the long arch: chest, abs and hip flexors open.']; }
    else if (H === 'keg' || H === 'anchor') { const kx = -6, kt = tv(26, 26, 40, kx), anc = H === 'anchor';
      A = lie(kt, -0.2, 0, { pelvis: [26, 26], legs: { to: [70, RS.ankleY, 13], pole: [0, 1, 0.2] }, arms: anc ? { to: [-70, 34, 10], pole: [0, 1, 0.3] } : { f: 150, a: 30, e: 120, local: true } });
      B = lie(kt + 2, -0.75, -40, { pelvis: [24, 24], legs: { to: [70, RS.ankleY, 13], pole: [0, 1, 0.2] }, arms: anc ? { to: [-70, 30, 10], pole: [0, 1, 0.3] } : { f: 178, a: 12, e: 6, local: true } });
      t = [2.0, 0.8, 2.6, 4.0]; m = { erectors: 0.4, abs: 0.4, lats: anc ? 0.5 : 0.2 }; lab = ['Lift', 'Set', 'Arch over', 'Hold'];
      props = mat.concat([['cap', [kx, 20, -28], [kx, 20, 28], 20, 20, 'steel']]).concat(anc ? [['cap', [-74, 0, 0], [-74, 60, 0], 2.6, 2.6, 'machine']] : []);
      cue = ['Lift the chest back up off the keg.', anc ? 'Lying back over a keg, the hands holding a post behind the head.' : 'Lying back over a keg, the feet flat, the hips off the floor.', anc ? 'Arch back over the keg, pulling long on the post overhead.' : 'Arch back over the keg and let the arms go overhead toward the floor.', 'Hold and breathe: the whole thoracic spine opens at once.']; }
    else if (H === 'rotator') { const flat = { pelvis: [22, 11], trunk: 178, look: 0, legs: feet }, side = { to: [10, 4, 26], pole: [0, 1, 0.2] }, sw = q => ({ arms: [q, side] });
      A = Object.assign({}, flat, sw({ to: [10, 4, 28], pole: [0, 1, 0.2] })); M = Object.assign({}, flat, sw({ to: [-38, 4, 86], pole: [0, 1, 0] })); B = Object.assign({}, flat, sw({ to: [-94, 6, 32], pole: [0, 1, 0] }));
      props = mat.concat([ball(-36, 12)]); t = [2.4, 0.6, 2.4, 0.6]; m = { delts: 0.4, lats: 0.3, traps: 0.3 }; lab = ['Sweep down', 'Arm by the side', 'Sweep up', 'Overhead'];
      cue = ['Sweep the arm back down along the floor to the side.', 'On the back, a ball under the shoulder blade, that arm by the side.', 'Sweep the arm along the floor out wide and on overhead, over the ball.', 'Overhead; pause and breathe on a tight spot.']; }
    return _mSpec(Object.assign({ keys: M ? [[0, A], [0.5, M], [1, B]] : [[0, A], [1, B]], equip: 'none', noPath: true, props }, extra), { start: 'bottom', t, m, lab, cue });
  }
  /* feat 764 — lowback: on the back, the knees bent, a ball (double: two, taped either side of the spine) under the low back,
     one knee (double: both) drawn up to floss. kneegap: sat, one knee bent hard over a ball in its crease (on the outside line of the joint), both hands
     pulling that shin in while the foot turns in and out. */
  if (at === 'lowback') { const dbl = !!o.double, up = { to: [36, 44, 13], pole: [0.3, 1, 0.2] }, arms = { to: [12, 3, 28], pole: [0, 1, 0.2] }, base = { pelvis: [22, 15], trunk: 176, look: 0, arms };
    return _mSpec({ keys: [[0, Object.assign({}, base, { legs: feet })], [1, Object.assign({}, base, { legs: dbl ? up : [up, feet] })]], equip: 'none', noPath: true,
      props: rsProp.mat(-90, 100).concat(dbl ? [['ball', [8, 4.2, -4.2], 4.2, 'pad'], ['ball', [8, 4.2, 4.2], 4.2, 'pad']] : [['ball', [8, 4.2, 5], 4.2, 'pad']]) },
      { start: 'bottom', t: [2.0, 0.8, 2.0, 1.2], m: { abs: 0.3, hipFlexors: 0.4, erectors: 0.3 }, lab: ['Lower', 'Set', dbl ? 'Knees in' : 'Knee in', 'Hold'],
        cue: [dbl ? 'Lower the feet back to the floor.' : 'Lower the foot back to the floor.', dbl ? 'On the back, two taped balls under the low back either side of the spine, knees bent.' : 'On the back, one ball under the low back just beside the spine, knees bent.',
          dbl ? 'Draw both knees up toward the chest, rocking a little over the balls.' : 'Draw the knee on that side up toward the chest; the ball digs in as the back moves.', 'Breathe out and let the back sink around the ball.'] }); }
  if (at === 'kneegap') { const pull = (x, tw) => ({ to: [x, 8, 13], pole: [0.4, 1, 0.3], toeOut: tw }), hold = x => [{ to: [x + 2, 16, 17], pole: [0, -0.5, 1] }, { to: [x + 2, 16, -9], pole: [0, -0.5, 1] }], long = { to: [86, 8, 11], pole: [0, 1, 0.2] };
    const base = { pelvis: [0, 12], trunk: 94, look: 6 };
    return _mSpec({ keys: [[0, Object.assign({}, base, { legs: [pull(30, -20), long], arms: hold(30) })], [1, Object.assign({}, base, { legs: [pull(21, 25), long], arms: hold(21) })]], equip: 'none', noPath: true,
      props: J => { const l = J.legs[0], u = [0, 1].map(i => l.hip[i] - l.knee[i]), v = [0, 1].map(i => l.ankle[i] - l.knee[i]), nu = Math.hypot(...u), nv = Math.hypot(...v), d = [u[0] / nu + v[0] / nv, u[1] / nu + v[1] / nv], nd = Math.hypot(...d) || 1;
        return rsProp.mat(-60, 110).concat([['ball', [l.knee[0] + d[0] / nd * 7, l.knee[1] + d[1] / nd * 7, l.knee[2] + 6], 3.6, 'pad']]); } },   // in the crease, on the outside line of the joint (the side the camera sees)
      { start: 'bottom', t: [1.6, 0.6, 1.6, 1.6], m: { hams: 0.3, quads: 0.3 }, lab: ['Ease', 'Ball in', 'Pull and turn', 'Hold'],
        cue: ['Ease the shin away a little.', 'Sat up, a ball deep in the crease behind one knee.', 'Pull the heel toward the glute so the knee gaps around the ball, turning the foot in and out.', 'Hold, then work the ball to the inside or outside of the joint line.'] }); }
  const peanut = o.how === 'peanut', top = peanut ? 8.4 : 15, py = peanut ? 12 : 18;   // feat 764 — the trunk angle keeps the back on the tool as the hips roll (it lifted 4 cm off the far end)
  const pose = (x) => ({ pelvis: [x, py], trunk: tv(x, py, top, -14), legs: { to: [72, RS.ankleY, 13], pole: [0, 1, 0.2] }, arms: behind, look: 0 });
  return _mSpec({ keys: [[0, pose(14)], [1, pose(34)]], equip: 'none', track: 'hip', props: rsProp.mat(-80, 100).concat(peanut ? [['ball', [-14, 4.2, -4.2], 4.2, 'pad'], ['ball', [-14, 4.2, 4.2], 4.2, 'pad']] : [['cap', [-14, 7.5, -24], [-14, 7.5, 24], 7.5, 7.5, 'mat', 0.2]]) },
    { start: 'bottom', t: [3.0, 1.0, 3.0, 1.0], m: { glutes: 0.4, abs: 0.5, quads: 0.3 }, lab: ['Roll down', 'Pause', 'Roll up', 'Pause'],
      cue: ['Push with the feet and roll back toward the shoulders.', 'Pause on a stiff spot, support the head, and let the upper back drape over the roller.', 'Roll slowly toward the middle of the back; stop above the lowest ribs.', 'Breathe out and soften.'] });
};

RS_MOTIONS['floor-stretch'] = (eq, o) => {
  /* feat 703 — butterfly: the soles together, knees open to the sides. straddle: the legs wide apart (middle splits). */
  const legs = o.butterfly ? { to: [26, RS.ankleY, 3], pole: [0, 0.4, 1] } : o.straddle ? { to: [36, RS.ankleY, 86], pole: [0, 1, 0] } : { f: 88, a: 4, k: 3, hint: [0, 1, 0] };
  return _mSpec({ keys: [[0, { pelvis: [0, 12], trunk: 96, curl: 0, legs, arms: { to: [34, 30, 14], pole: [0, 1, 0.5] }, look: 0 }], [1, { pelvis: [0, 12], trunk: 62, curl: 0.55, legs, arms: { to: [80, 16, 12], pole: [0, 1, 0.5] }, look: 12 }]], equip: 'none', track: 'head', cam: { dx: -20 }, props: rsProp.mat(-50, 120) },
    { start: 'bottom', t: [3.0, 1.0, 4.0, 30], m: { hams: 0.5, erectors: 0.3, calves: 0.3 }, lab: ['Release', 'Sit tall', 'Fold', 'Hold'],
      cue: ['Come up slowly, one vertebra at a time.', 'Sit on the sit bones with the legs long and the spine tall.', 'Hinge forward from the hips and reach for the feet; the chest leads, not the head.', 'Breathe out and sink a little further with each breath. No bouncing.'] });
};

RS_MOTIONS['seat'] = (eq, o) => {
  /* feat 647 — sitting still: cross-legged (the default), half lotus, full lotus, seiza (kneeling, sat on the heels)
     and on a chair. Nothing moves but the breath. A foot's target is written for the right leg; the left mirrors it,
     so a negative z is a foot that has crossed the midline. */
  const kind = o.seiza ? 'seiza' : o.chair ? 'chair' : o.lotus ? 'lotus' : o.half ? 'half' : 'cross';
  const under = { to: [20, 7.5, -4], pole: [0.55, 0.12, 1], fdir: 0 }, onThigh = { to: [15, 25, -9], pole: [0.75, -0.5, 1], fdir: -55 };
  const set = {
    cross: { py: 17, legs: [under, { to: [27, 7.5, -3], pole: [0.55, 0.12, 1], fdir: 0 }], hand: [28, 20, 34], props: rsProp.mat(-45, 60).concat([['box', -19, 9, 0, 7, -17, 17, 'pad']]) },
    half: { py: 17, legs: [onThigh, under], hand: [31, 18, 29], props: rsProp.mat(-45, 60).concat([['box', -19, 9, 0, 7, -17, 17, 'pad']]) },
    lotus: { py: 17, legs: [onThigh, { to: [17, 26, -8], pole: [0.75, -0.5, 1], fdir: -55 }], hand: [34, 16, 24], props: rsProp.mat(-45, 60).concat([['box', -19, 9, 0, 7, -17, 17, 'pad']]) },
    seiza: { py: 18, legs: { f: 73, a: 3, k: 163, hint: [0, -1, 0], fdir: 180 }, hand: [24, 24, 10], props: rsProp.mat(-45, 70) },
    chair: { py: 56, legs: { to: [40, RS.ankleY, 11], pole: [0.3, 1, 0.2] }, hand: [26, 62, 11], props: rsProp.seat(-16, 18, 50, { h: 46, lean: 3 }) },
  }[kind];
  const key = (k) => ({ pelvis: [0, set.py], trunk: 89.4 + 1.2 * k, curl: 0.015 - 0.03 * k, legs: set.legs, arms: { to: [set.hand[0], set.hand[1] + 0.8 * k, set.hand[2]], pole: [-0.5, -1, 0.7] }, look: 5 - 5 * k });
  return Object.assign({ zs: 12, keys: [[0, key(0)], [1, key(1)]], equip: 'none', noPath: true, seated: kind === 'chair', props: set.props, cam: { k: kind === 'chair' ? 0.95 : 1.15 } },
    _mSeq([['Breathe in', 4, 0, 1, { abs: 0.15, erectors: 0.2 }, 'In through the nose. The belly moves first; the spine grows a little taller.'],
      ['Pause', 1.5, 1, 1, { erectors: 0.2 }, 'A soft pause at the top. Shoulders down, jaw loose, hands heavy.'],
      ['Breathe out', 6, 1, 0, { abs: 0.3, erectors: 0.15 }, 'A long, unhurried breath out. Let the weight settle into the seat.'],
      ['Rest', 1.5, 0, 0, { erectors: 0.15 }, 'Rest empty for a moment before the next breath comes by itself.']], [0, 2]));
};

RS_MOTIONS['hack-squat'] = (eq, o) => {
  /* feat 660 — THE HACK SQUAT. The back lies on a pad that slides on two rails leaning back about 30 degrees from upright;
     the shoulders are under two pads and the feet on a plate tilted to match. The hips travel along the rails, so the
     squat is a slide: nothing about it is a leg press, which is what it used to be drawn as. `reverse`: facing the pad. */
  const R = Math.PI / 180, lean = 30, u = [-Math.sin(lean * R), Math.cos(lean * R)], n = [-u[1], u[0]], F = [o.feet === 'high' ? 14 : o.feet === 'low' ? -4 : 5, 16], top = [F[0] + u[0] * 80 - 6, F[1] + u[1] * 80], dep = 36;
  const key = (d) => { const h = [top[0] - u[0] * d, top[1] - u[1] * d], sh = [h[0] + u[0] * RS.trunk, h[1] + u[1] * RS.trunk];
    return { pelvis: h, trunk: 90 + lean, legs: { to: [F[0], F[1], o.feet === 'high' ? 17 : 12], pole: [1, 0.35, 0.25], fdir: lean }, arms: { to: [sh[0] + 9, sh[1] - 5, 22], pole: [0.2, -1, 0.6] }, look: 0 }; };
  const props = (J) => { const h = J.hip, sh = J.shd, at = (q, a, b2) => [q[0] + u[0] * a + n[0] * b2, q[1] + u[1] * a + n[1] * b2], r0 = at(top, -96, 15), r1 = at(top, 78, 15), list = [];
    [1, -1].forEach(sd => { list.push(['cap', [r0[0], r0[1], sd * 24], [r1[0], r1[1], sd * 24], 2.8, 2.8, 'machine']); list.push(['cap', [r1[0], r1[1], sd * 24], [r1[0] - 34, 0, sd * 24], 2.6, 2.6, 'machine']);   // the two rails and the legs that hold them up
      const p0 = at(sh, 8, 6), p1 = at(sh, 8, -9); list.push(['cap', [p0[0], p0[1], sd * 15], [p1[0], p1[1], sd * 15], 4.4, 4.4, 'pad']);                                                    // a pad over each shoulder
      const w = at(sh, -2, 17); list.push(['disc', [w[0], w[1], sd * 31], 17, 'z', 'p25', 3.6]); });                                                                                          // the plates ride on the carriage
    const b0 = at(h, -6, 9), b1 = at(sh, 4, 9); [-9, 0, 9].forEach(z => list.push(['cap', [b0[0], b0[1], z], [b1[0], b1[1], z], 5, 5, 'pad']));                                                  // the back pad
    const c0 = at(sh, -4, 15); list.push(['cap', [c0[0], c0[1], -24], [c0[0], c0[1], 24], 2.4, 2.4, 'machine']);
    const f0 = [F[0] - n[0] * 4 - u[0] * 9 + n[0] * 26, F[1] - n[1] * 4 - u[1] * 9 + n[1] * 26], f1 = [F[0] - u[0] * 9 - n[0] * 22, F[1] - u[1] * 9 - n[1] * 22]; [-20, 0, 20].forEach(z => list.push(['cap', [f0[0], f0[1], z], [f1[0], f1[1], z], 3, 3, 'machine']));   // the foot plate
    list.push(['box', r0[0] - 8, F[0] + 34, 0, 4, -28, 28, 'machine']); return list; };
  return _mSpec({ keys: [[0, key(dep)], [1, key(0)]], equip: 'machine', load: [25, 25], noPath: true, cam: { dx: 14, k: 0.84 }, props },
    { t: [2.2, 0.4, 1.5, 0.5], m: { quads: 1, glutes: 0.7, adductors: 0.4, hams: 0.3 }, lab: ['Lower', 'Bottom', 'Drive', 'Top'],
      cue: ['Slide down the rails under control; the knees track over the toes.', 'Hips below the knees if the hips allow it, back flat on the pad.', 'Push the plate away through the whole foot.', 'Stop just short of locking the knees.'] });
};

RS_MOTIONS['suspension'] = (eq, o) => {
  /* feat 654 — ON THE STRAPS. The feet stay where they are and the straight body leans on two straps from one anchor:
     back for a pull (row, face pull, curl, the Y T W I flies), forward for a push (press, fly, triceps extension). A
     key is a lean angle and where the hands are from the shoulder; the anchor is up and in front for a pull, up and
     behind for a push. Nothing here is new machinery: the straps are the band's two lines from a high point. */
  const mode = o.mode || 'row', push = mode === 'press' || mode === 'pressfly' || mode === 'triceps', L = 86, R = Math.PI / 180, AY = 226, ax = push ? -62 : 62;
  const nrm = v => { const d = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / d, v[1] / d, v[2] / d]; };
  const pose = (th, hand, pole, look) => { const px = -Math.sin(th * R) * L, py = RS.ankleY + Math.cos(th * R) * L, sx = px + Math.cos((90 + th) * R) * RS.trunk, sy = py + Math.sin((90 + th) * R) * RS.trunk;
    const h = hand === 'hang' ? (() => { const u = nrm([ax - sx, AY - sy, 0]); return [u[0] * 66, u[1] * 66, 17]; })() : hand.length === 4 ? (() => { const u = nrm([hand[0], hand[1], hand[2]]); return [u[0] * hand[3], u[1] * hand[3], Math.max(8, u[2] * hand[3])]; })() : hand;
    return { pelvis: [px, py], trunk: 90 + th, legs: { to: [0, RS.ankleY, 10], pole: [1, 0.2, 0.2] }, arms: { to: [sx + h[0], sy + h[1], h[2]], pole: pole || [-0.6, -0.8, 0.5] }, look: look || 0 }; };
  const M = {
    row:      { a: [36, 'hang'], b: [20, [12, -14, 17], [-1, -0.5, 0.4]], m: { lats: 1, biceps: 0.6, traps: 0.6, delts: 0.3, abs: 0.4 }, lab: ['Lower', 'Hang', 'Row', 'Squeeze'], cue: ['Let the arms go long slowly; the body stays one straight plank.', 'Arms straight, shoulders down, heels dug in. The further the feet walk forward, the heavier it is.', 'Pull the chest to the hands, elbows close to the ribs.', 'Squeeze the shoulder blades together; do not let the hips sag.'] },
    highrow:  { a: [34, 'hang'], b: [20, [8, 6, 26], [-0.6, 0.7, 1]], m: { traps: 1, delts: 0.8, biceps: 0.4, abs: 0.4 }, lab: ['Lower', 'Hang', 'Pull high', 'Squeeze'], cue: ['Lower with control.', 'Arms straight, body in one line.', 'Pull the hands to the face with the elbows high and wide.', 'Hands beside the ears, shoulder blades back.'] },
    curl:     { a: [32, 'hang'], b: [22, [8, 13, 11], [1, 0.2, 0.3]], m: { biceps: 1, forearms: 0.5, abs: 0.4 }, lab: ['Lower', 'Hang', 'Curl', 'Squeeze'], cue: ['Straighten the arms slowly; the elbows stay where they are.', 'Palms up, arms long, elbows high.', 'Curl the hands to the forehead. The elbows do not drop.', 'Squeeze the biceps hard.'] },
    y:        { a: [26, 'hang'], b: [10, [0.1, 0.85, 0.55, 64], [-0.4, -0.6, 0.6]], m: { traps: 1, delts: 0.9, erectors: 0.4 }, lab: ['Lower', 'Hang', 'Open to a Y', 'Hold'], cue: ['Lower slowly with straight arms.', 'A small lean is plenty: this is a light movement.', 'Arms straight, raise them up and out to a Y.', 'Thumbs back, ribs down.'] },
    t:        { a: [26, 'hang'], b: [10, [0.05, 0.2, 1, 64], [-0.6, -0.5, 0.4]], m: { delts: 1, traps: 0.9, erectors: 0.3 }, lab: ['Lower', 'Hang', 'Open to a T', 'Hold'], cue: ['Lower slowly with straight arms.', 'Small lean, arms straight in front of the chest.', 'Sweep the straight arms out to the sides.', 'A T shape; squeeze the shoulder blades.'] },
    w:        { a: [26, 'hang'], b: [12, [4, 8, 30], [-0.5, -0.7, 1]], m: { traps: 1, delts: 0.8, erectors: 0.3 }, lab: ['Lower', 'Hang', 'Pull to a W', 'Hold'], cue: ['Lower slowly.', 'Small lean, arms long.', 'Pull the elbows down and back and turn the hands up: a W.', 'Elbows below the shoulders, chest proud.'] },
    i:        { a: [24, 'hang'], b: [8, [0.2, 1, 0.12, 64], [-0.4, -0.6, 0.6]], m: { delts: 1, traps: 0.8, abs: 0.5 }, lab: ['Lower', 'Hang', 'Raise overhead', 'Hold'], cue: ['Lower slowly with straight arms.', 'Small lean.', 'Raise the straight arms straight overhead.', 'Biceps by the ears, ribs down.'] },
    press:    { a: [-40, [14, -10, 19], [-0.2, -0.6, 1]], b: [-26, [0.95, -0.2, 0.2, 64], [-0.2, -0.6, 1]], m: { pecs: 1, triceps: 0.7, delts: 0.6, abs: 0.6 }, lab: ['Lower', 'Bottom', 'Press', 'Lockout'], cue: ['Lower the chest between the hands, body straight.', 'Hands beside the chest, elbows about 45 degrees out.', 'Press the handles away until the arms are straight.', 'Do not let the straps rub the arms: hands a little higher.'] },
    pressfly: { a: [-36, [0.45, -0.15, 0.9, 62], [-0.2, -0.8, 0.6]], b: [-26, [0.95, -0.2, 0.1, 64], [-0.2, -0.8, 0.6]], m: { pecs: 1, delts: 0.6, abs: 0.6 }, lab: ['Open', 'Stretch', 'Close', 'Squeeze'], cue: ['Open the arms wide slowly, a soft bend in the elbows.', 'A stretch across the chest, no deeper than the shoulders allow.', 'Sweep the hands together in front of the chest.', 'Squeeze the chest; the body stays a plank.'] },
    triceps:  { a: [-38, [10, 15, 9], [1, -0.1, 0.1]], b: [-28, [0.9, 0.35, 0.14, 64], [1, -0.1, 0.1]], m: { triceps: 1, abs: 0.6, delts: 0.3 }, lab: ['Lower', 'Bottom', 'Extend', 'Lockout'], cue: ['Bend only at the elbows and let the body fall toward the hands.', 'Hands at the forehead, elbows pointing forward and narrow.', 'Straighten the arms and push the body back.', 'Arms straight; the elbows never flare.'] },
  }[mode] || null;
  const D = M || { a: [36, 'hang'], b: [20, [12, -14, 17]], m: { lats: 1 }, lab: ['Lower', 'Hang', 'Row', 'Squeeze'], cue: ['', '', '', ''] };
  const deep = o.deep ? 18 : 0;   // an inverted row: the feet walked further under the anchor
  return _mSpec({ keys: [[0, pose(D.a[0] + (push ? -deep : deep), D.a[1], D.a[2] || D.b[2], push ? -8 : 4)], [1, pose(D.b[0] + (push ? -deep : deep), D.b[1], D.b[2], push ? -4 : 0)]], equip: 'band', lineFrom: [ax, AY, 3], lineSplit: true, noPath: true,
    props: rsProp.anchor(ax, AY, push ? -1 : 1), cam: { dx: push ? 10 : -10, k: 0.86 } },
    { start: 'bottom', t: [2.0, 0.5, 1.3, 0.6], m: D.m, lab: D.lab, cue: D.cue });
};

/* feat 654 — pinned routes for the three-dimensional figure only, and equipment laid over a movement that is already
   right. RS_ROUTE: a variation that needs a different movement here than the flat figure's router gives it. RS_GEAR:
   options added to whatever the variation is routed to (straps: 'hands' | 'feet' | 'rear'). */
const RS_ROUTE = {}, RS_GEAR = {};
/* feat 655 — WHAT IS IN THE HANDS. The catalogue routes a sandbag squat to "squat, dumbbell" because the flat figure only
   knew bar, dumbbell, kettlebell and ball. The exercise's own name says what it really is, so the name picks the
   implement and the scene draws that in place of the dumbbell: same grips, same movement, the right object. First
   match wins. A movement that already draws its own (the mace swings) is left alone. */
const RS_IMPLEMENTS = [[/sandbag|bulgarian bag/i, 'sandbag'], [/\bkeg\b/i, 'keg'], [/\bstone\b/i, 'stone'], [/\byoke\b/i, 'yoke'], [/\blog\b/i, 'log'], [/sledgehammer|\bmace\b|\bgada\b/i, 'mace'], [/clubbell|\bclubs?\b|\bmeel\b/i, 'club'],
  [/landmine|t-bar|meadows/i, 'landmine'], [/\bsmith\b/i, 'smith'], [/med(icine)? ball|slam ball|wall ball/i, 'medball'], [/\bplate\b/i, 'plate']];
function rsImplementFor(title, spec) {
  const hit = RS_IMPLEMENTS.find(q => q[0].test(title || '')); if (!hit || !spec) return null; const g = hit[1], eq = spec.equip || 'none';
  if (spec.motion === 'mace' || spec.motion === 'tire-flip' || spec.motion === 'sled' || spec.motion === 'smash') return null;
  if (g === 'smith') return eq === 'barbell' ? g : null;
  if (g === 'landmine') return eq === 'barbell' ? g : null;
  if (g === 'plate') return (eq === 'dumbbell' || spec.plateHold) ? g : null;   // feat 734 — any equipment, once the hold is known
  return (eq === 'dumbbell' || eq === 'kettlebell' || eq === 'ball' || eq === 'barbell') ? g : null;
}
(() => { const S = (ids, mode, extra) => ids.forEach(id => { RS_ROUTE[id] = ['suspension', 'band', Object.assign({ mode }, extra || {})]; }), G = (ids, straps) => ids.forEach(id => { RS_GEAR[id] = { straps }; });
  ['sbag-back-squat'].forEach(id => { RS_ROUTE[id] = ['squat', 'barbell', {}]; });   // feat 655 — on the back, where the name puts it
  RS_ROUTE['burn-machine-rotation'] = ['burn', 'none', {}]; RS_ROUTE['burn-machine-extended'] = ['burn', 'none', { lvl: 'ext' }]; RS_ROUTE['burn-machine-overhead'] = ['burn', 'none', { lvl: 'over' }];   // feat 670
  /* feat 678 — EVERY NAME ON THE MOVEMENT THAT IS ITS OWN. A review of all 1918 variations against what they played found
     these on a different movement (a tai chi form drawn as a cable press, a reverse hyper swinging the trunk instead of the
     legs, a Kroc row with a barbell). Each goes to the movement that already exists for it. */
  Object.entries({ 'taichi-brush-knee': ['taichi', 'none', { form: 'push' }], 'taichi-standing-post': ['taichi', 'none', {}], 'zhan-zhuang': ['taichi', 'none', {}],
    'around-the-world-pull-up': ['pull-up', 'none', {}], 'inverted-row': ['inverted-row', 'none', {}], 'kroc-row': ['row', 'dumbbell', { uni: 1 }],
    'reverse-hyper': ['reverse-hyper', 'machine', {}], 'strict-reverse-hyper': ['reverse-hyper', 'machine', {}], 'banded-reverse-hyper': ['reverse-hyper', 'machine', {}], 'single-leg-reverse-hyper': ['reverse-hyper', 'machine', { leg1: 1 }],
    'single-leg-ball-curl': ['bridge', 'none', { curl: 1, ball: 1 }], 'standing-cable-leg-curl': ['leg-swing', 'cable', { curl: 1 }], 'trx-hamstring-runner': ['bridge', 'none', { curl: 1 }],
    'belt-squat': ['squat', 'none', {}], 'hindu-squat': ['squat', 'none', {}], 'pendulum-squat': ['hack-squat', 'machine', {}],
    'straight-bar-overhead-extension': ['overhead-ext', 'cable', {}], 'ez-bar-overhead-extension': ['overhead-ext', 'dumbbell', {}], 'katana-extension': ['overhead-ext', 'cable', { uni: 1 }],
    'neutral-db-lying-extension': ['skull', 'dumbbell', {}], 'smith-jm-press': ['skull', 'barbell', {}],
    'gada-swing': ['mace', 'none', {}], 'club-side-swing': ['mace', 'dumbbell', { club: 1, mode: 'pendulum' }], 'club-cross-swing': ['mace', 'dumbbell', { club: 1, mode: 'pendulum' }],
    'dip-shrug': ['dips', 'none', { tempo: 'hold' }], 'lying-db-curl': ['biceps-curl', 'dumbbell', { recline: 1 }], 'lying-cable-curl': ['biceps-curl', 'cable', { recline: 1 }],
    'concentration-curl': ['biceps-curl', 'dumbbell', { uni: 1, support: 1 }], 'mace-front-lever-raise': ['mace-wrist', 'none', {}], 'mace-side-lever-raise': ['mace-wrist', 'none', {}],
    'ms-shoulder-rotator-smash': ['smash', 'none', { at: 'back', ball: 1 }], 'jaw-exerciser-reps': ['neck', 'none', { pos: 'jaw', gum: 1 }],
    'russian-twist': ['rotation', 'dumbbell', { seatFloor: 1 }], 'roman-russian-twist': ['rotation', 'dumbbell', { seatFloor: 1 }], 'med-ball-russian-twist': ['rotation', 'dumbbell', { seatFloor: 1 }],
    'medicine-ball-rotational-throw': ['rotation', 'dumbbell', { plane: 'diag' }], 'med-ball-rotational-throw': ['rotation', 'dumbbell', { plane: 'diag' }], 'med-ball-lateral-toss': ['rotation', 'dumbbell', { plane: 'diag' }],
    'standing-arnold-press': ['vertical-press', 'dumbbell', {}], 'arnold-press': ['vertical-press', 'dumbbell', { seat: 1 }],
    'push-press': ['vertical-press', 'barbell', {}], 'kb-push-press': ['vertical-press', 'kettlebell', {}], 'yb-push-press': ['vertical-press', 'dumbbell', {}], 'sbag-push-press': ['vertical-press', 'dumbbell', {}], 'mace-push-press': ['vertical-press', 'dumbbell', {}],
    'keg-carry': ['carry', 'dumbbell', { rack: 'front' }], 'plate-bear-hug-carry': ['carry', 'dumbbell', { rack: 'front' }], 'plate-front-carry': ['carry', 'dumbbell', { rack: 'front' }], 'sbag-overhead-carry': ['carry', 'dumbbell', { overhead: 1 }],
    'clean-deadlift': ['hinge', 'barbell', {}], 'hook-free-top-set': ['hinge', 'barbell', {}], 'barbell-high-pull': ['shrug', 'barbell', { upright: 1 }],
    'cable-pullover': ['ski-erg', 'cable', { strict: 1 }], 'curtsy-lunge': ['lunge', 'dumbbell', {}],
    'ms-hip-capsule-mob': ['quadruped', 'none', {}], 'ms-super-frog': ['quadruped', 'none', { child: 1 }], 'puppy-pose': ['quadruped', 'none', { child: 1 }], 'roman-superman': ['back-ext', 'none', { tempo: 'hold' }],
    'trx-oblique-crunch': ['mountain-climber', 'none', { tuck: 1 }], 'club-bent-press': ['side-bend', 'dumbbell', { windmill: 1 }], 'kb-bent-press': ['side-bend', 'kettlebell', { windmill: 1 }],
    'shotgun-row': ['seated-row', 'cable', { uni: 1 }], 'meadows-row': ['row', 'barbell', { uni: 1 }], 'chest-supported-rear-delt-raise': ['rear-delt', 'dumbbell', { support: 1 }], 'cable-high-row': ['face-pull', 'cable', {}],
    'frankenstein-walks': ['leg-swing', 'none', { fwd: 1 }], 'pilates-hundred': ['leg-raise', 'none', { tempo: 'hold' }] }).forEach(([id, r]) => { RS_ROUTE[id] = r; });
  ['jump-rope', 'jr-basic-bounce', 'jr-cordless', 'jr-freestyle', 'jr-front-back', 'jr-heavy-rope', 'jr-speed-intervals', 'jr-tabata-emom', 'jr-side-swing'].forEach(id => { RS_ROUTE[id] = ['rope', 'none', {}]; });   // feat 679
  ['boxing-jump-rope', 'jr-boxer-skip', 'jr-high-knees'].forEach(id => { RS_ROUTE[id] = ['rope', 'none', { alt: 1 }]; }); ['double-under', 'jr-double-unders', 'jr-triple-unders'].forEach(id => { RS_ROUTE[id] = ['rope', 'none', { double: 1 }]; });
  RS_ROUTE['jr-single-leg'] = ['rope', 'none', { single: 1 }]; RS_ROUTE['jr-criss-cross'] = ['rope', 'none', { cross: 1 }];
  /* feat 680 — the snatch, the jerk, the pulls and the clean-and-press family, each finishing where the lift finishes */
  Object.entries({ 'power-snatch': ['barbell', { snatch: 1 }], 'hang-power-snatch': ['barbell', { snatch: 1 }], 'muscle-snatch': ['barbell', { snatch: 1 }], 'snatch-from-blocks': ['barbell', { snatch: 1 }], 'squat-snatch': ['barbell', { snatch: 1, squat: 1 }],
    'db-snatch': ['dumbbell', { snatch: 1, uni: 1 }], 'yb-snatch': ['dumbbell', { snatch: 1, uni: 1 }], 'mace-snatch': ['dumbbell', { snatch: 1 }], 'kb-snatch': ['kettlebell', { snatch: 1, uni: 1 }], 'kb-snatch-detailed': ['kettlebell', { snatch: 1, uni: 1 }],
    'kb-half-snatch': ['kettlebell', { snatch: 1, uni: 1 }], 'kb-hang-snatch': ['kettlebell', { snatch: 1, uni: 1 }], 'kb-dead-snatch': ['kettlebell', { snatch: 1, uni: 1 }], 'kb-double-snatch': ['kettlebell', { snatch: 1 }],
    'push-jerk': ['barbell', { jerk: 'push' }], 'power-jerk': ['barbell', { jerk: 'push' }], 'split-jerk': ['barbell', { jerk: 'split' }], 'squat-jerk': ['barbell', { jerk: 'squat' }], 'kb-jerk': ['kettlebell', { jerk: 'push', uni: 1 }], 'kb-double-jerk': ['kettlebell', { jerk: 'push' }],
    'clean-pull': ['barbell', { pull: 1 }], 'snatch-pull': ['barbell', { pull: 1, snatch: 1 }],
    'clean-and-jerk': ['barbell', { over: 1 }], 'kb-long-cycle': ['kettlebell', { over: 1 }], 'axle-clean-press': ['barbell', { over: 1 }], 'mace-clean-press': ['dumbbell', { over: 1 }], 'sbag-clean-press': ['dumbbell', { over: 1 }],
    'yb-clean-press': ['dumbbell', { over: 1 }], 'kb-clean-and-press-complex': ['kettlebell', { over: 1 }], 'plate-ground-to-overhead': ['dumbbell', { over: 1 }], 'sbag-ground-to-overhead': ['dumbbell', { over: 1 }] })
    .forEach(([id, [e, op]]) => { RS_ROUTE[id] = ['oly', e, op]; });
  Object.entries({ 'pistol-squat': {}, 'dragon-pistol-squat': {}, 'ms-banded-hip-single-leg-squat': {}, 'box-pistol-squat': { kind: 'box' }, 'shrimp-squat': { kind: 'shrimp' }, 'sprinter-squat': { kind: 'skater' },
    'single-leg-wall-sit': { kind: 'wall' }, 'sb-single-leg-wall-squat': { kind: 'wall' }, 'trx-single-leg-squat': { trx: 1 } }).forEach(([id, op]) => { RS_ROUTE[id] = ['pistol', 'none', op]; });   // feat 681
  ['leg-press-calf', 'horizontal-calf-raise', 'horizontal-calf-raise-single'].forEach(id => { RS_ROUTE[id] = ['leg-press', 'machine', { calf: 1 }]; });   // feat 682
  Object.entries({ 'reverse-nordic': 'revnordic', 'roman-reverse-nordic': 'revnordic', 'hyperext-reverse-nordic': 'revnordic', 'reverse-plank-hold': 'revplank', 'crab-walk': 'crab', 'back-bridge-hold': 'wheel', 'bench-dip': 'benchdip', 'pigeon-pose': 'pigeon' })
    .forEach(([id, kind]) => { RS_ROUTE[id] = ['floor-pose', 'none', { kind }]; });   // feat 682
  RS_ROUTE['cable-external-rotation'] = ['shoulder-rot', 'cable', {}]; RS_ROUTE['cable-internal-rotation'] = ['shoulder-rot', 'cable', { internal: 1 }]; RS_ROUTE['face-pull-l-fly'] = ['shoulder-rot', 'band', {}];
  RS_ROUTE['standing-hip-abduction'] = ['leg-swing', 'cable', { side: 1 }]; RS_ROUTE['cable-adduction'] = ['leg-swing', 'cable', { add: 1 }];   // feat 683
  ['banded-terminal-knee-extension', 'ms-terminal-knee-extension', 'ms-tke-voodoo'].forEach(id => { RS_ROUTE[id] = ['leg-swing', 'band', { tke: 1 }]; });
  Object.entries({ 'lacrosse-pec': 'pec', 'ms-barbell-shoulder-smash': 'pec', 'ms-global-gut-smash': 'gut', 'ms-targeted-gut-smash': 'gut', 'ms-jilly-gut-smash': 'gut', 'ms-plantar-smash': 'foot', 'ms-forefoot-strumming': 'foot', 'ms-forearm-double-ball': 'forearm' })
    .forEach(([id, at]) => { RS_ROUTE[id] = ['release', 'none', { at }]; });   // feat 684
  RS_ROUTE['ladder-icky-shuffle'] = ['ladder', 'none', { icky: 1 }]; RS_ROUTE['ladder-lateral-in-out'] = ['ladder', 'none', {}]; RS_ROUTE['ladder-two-in-two-out'] = ['ladder', 'none', {}]; RS_ROUTE['ladder-single-leg-hop'] = ['ladder', 'none', { single: 1 }];   // feat 685
  Object.entries({ 'jump-squat': { mode: 'squat' }, 'jump-squat-180': { mode: 'squat' }, 'trap-bar-jump': { mode: 'squat' }, 'db-jump-squat': { mode: 'squat' }, 'kb-goblet-jump-squat': { mode: 'squat' }, 'kb-sumo-jump-squat': { mode: 'squat' },
    'plate-jump-squat': { mode: 'squat' }, 'plate-overhead-jump-squat': { mode: 'squat' }, 'tuck-jump': { mode: 'tuck' }, 'broad-jump': { mode: 'broad' }, 'broad-jump-rebound': { mode: 'broad' }, 'frog-jump': { mode: 'broad' },
    'single-leg-broad-jump': { mode: 'broad', single: 1 }, 'pogo-hops': { mode: 'pogo' }, 'single-leg-pogo': { mode: 'pogo', single: 1 }, 'hurdle-hops': { mode: 'squat' }, 'plate-hop-overs': { mode: 'squat' } })
    .forEach(([id, op]) => { RS_ROUTE[id] = ['jump', 'none', op]; });   // feat 686
  /* feat 687 — the second review: one weight where the name says one (suitcase work, a concentration curl), the single-leg
     ball curl on one leg, stretches without a weight in the hand, the load where it is carried (hugged, front-racked), and
     a handful of movements that had the wrong pattern. */
  Object.entries({ 'suitcase-carry': ['carry', 'dumbbell', { uni: 1 }], 'sbag-suitcase-carry': ['carry', 'dumbbell', { uni: 1 }], 'suitcase-iso-hold': ['carry', 'kettlebell', { uni: 1, tempo: 'hold' }],
    'kb-suitcase-deadlift': ['hinge', 'kettlebell', { uni: 1 }], 'yb-concentration-curl': ['biceps-curl', 'dumbbell', { uni: 1, support: 1 }],
    'single-leg-ball-curl': ['bridge', 'none', { curl: 1, ball: 1, single: 1 }], 'sb-single-leg-curl': ['bridge', 'none', { curl: 1, ball: 1, single: 1 }],
    'walking-lunges-warm': ['lunge', 'none', {}], 'split-squat-jump-bulgarian': ['lunge', 'none', {}],
    'dead-bench': ['bench-press', 'barbell', { tempo: 'pause' }], 'jr-side-to-side': ['rope', 'none', {}], 'rear-delt-row': ['row', 'dumbbell', {}],
    'wall-push-up': ['push-up', 'none', { wallPush: 1 }], 'sb-wall-push-up': ['push-up', 'none', { wallPush: 1, wallBall: 1 }], 'partner-floor-back-extension': ['prone-ext', 'none', {}], 'reverse-snow-angel': ['prone-ext', 'none', { angel: 1 }], 'bulgarian-bag-spin': ['rotation', 'dumbbell', { orbit: 1 }], 'band-bench-press': ['chest-press', 'band', { wrap: 1 }], 'rack-press-isometric': ['vertical-press', 'barbell', { iso: 1, tempo: 'hold' }], 'rack-squat-isometric': ['squat', 'barbell', { iso: 1, tempo: 'hold' }], 'batwing-row': ['row', 'dumbbell', { recline: 1, holdTop: 1 }], 'good-morning': ['hinge', 'barbell', { gm: 1 }], 'seated-good-morning': ['hinge', 'barbell', { gm: 1, seat: 1 }], 'sb-push-up-hands': ['push-up', 'none', { tilt: 1, handsBall: 1 }], 'kb-around-back-pass': ['kb-pass', 'kettlebell', {}], 'kb-figure-8': ['kb-pass', 'kettlebell', { fig8: 1 }], 'kb-figure-8-hold': ['kb-pass', 'kettlebell', { fig8: 1 }], 'power-twister-behind-back': ['twister', 'none', { behind: 'back' }], 'power-twister-behind-neck': ['twister', 'none', { behind: 'neck' }], 'power-twister-bend': ['twister', 'none', {}], 'power-twister-iso-hold': ['twister', 'none', {}], 'power-twister-overhead-bend': ['twister', 'none', { over: 1 }], 'power-twister-reverse-bend': ['twister', 'none', { low: 1 }], 'power-twister-single-arm': ['twister', 'none', { uni: 1 }], 'power-twister-wrist-bend': ['twister', 'none', { wrist: 1 }], 'trx-reverse-crunch': ['mountain-climber', 'none', { tuck: 1 }],
    'jerk-dip-squat': ['squat', 'barbell', { rack: 'front' }], 'plate-bear-hug-squat': ['squat', 'dumbbell', { rack: 'front' }], 'sandbag-carry': ['carry', 'dumbbell', { rack: 'front' }],
    'sbag-shoulder-carry': ['carry', 'dumbbell', { rack: 'front' }], 'sbag-shouldered-squat': ['squat', 'dumbbell', { rack: 'front' }], 'sb-overhead-squat': ['squat', 'ball', { rack: 'overhead' }],
    'sbag-bear-crawl-drag': ['quadruped', 'none', {}], 'med-ball-overhead-forward-throw': ['slam', 'ball', {}], 'landmine-linear-jammer': ['thruster', 'barbell', {}], 'sb-incline-press': ['bench-press', 'dumbbell', { tilt: 18 }],
    'tibialis-leg-extension': ['calf-raise', 'none', { act: { shin: 1 }, seat: 1 }], 'elephant-walk': ['down-dog', 'none', { pike: 1 }], 'ms-banded-super-frog': ['quadruped', 'none', { child: 1 }],
    'z-press': ['vertical-press', 'barbell', { seat: 1 }], 'mace-z-press': ['vertical-press', 'dumbbell', { seat: 1 }], 'sbag-z-press': ['vertical-press', 'dumbbell', { seat: 1 }] })
    .forEach(([id, r]) => { RS_ROUTE[id] = r; });
  RS_ROUTE['hack-squat-1leg'] = ['hack-squat', 'machine', { leg1: 1 }];   // feat 688
  Object.entries({ 'plate-overhead-lunge': ['lunge', 'dumbbell', { rack: 'overhead' }], 'kb-overhead-lunge': ['lunge', 'kettlebell', { rack: 'overhead' }], 'plate-bear-hug-squat': ['squat', 'kettlebell', {}], 'sbag-shouldered-squat': ['squat', 'kettlebell', {}],
    'sandbag-carry': ['carry', 'kettlebell', { rack: 'front' }], 'sbag-shoulder-carry': ['carry', 'kettlebell', { rack: 'front' }], 'keg-carry': ['carry', 'kettlebell', { rack: 'front' }], 'plate-bear-hug-carry': ['carry', 'kettlebell', { rack: 'front' }], 'plate-front-carry': ['carry', 'kettlebell', { rack: 'front' }],
    'band-overhead-press': ['vertical-press', 'band', {}], 'cable-shoulder-press': ['vertical-press', 'cable', { seat: 1 }], 'cable-1arm-shoulder-press': ['vertical-press', 'cable', { uni: 1 }], 'cable-standing-shoulder-press': ['vertical-press', 'cable', {}] })
    .forEach(([id, r]) => { RS_ROUTE[id] = r; });   // feat 689 — the load where it is carried
  RS_ROUTE['sots-press'] = ['sots', 'barbell', {}]; RS_ROUTE['kb-sots-press'] = ['sots', 'kettlebell', {}]; RS_ROUTE['crucifix-curl'] = ['crucifix', 'cable', {}]; RS_ROUTE['bodyweight-triceps-extension'] = ['bw-tri', 'none', {}];   // feat 690
  RS_ROUTE['z-press'] = ['vertical-press', 'barbell', { floor: 1 }]; RS_ROUTE['mace-z-press'] = ['vertical-press', 'dumbbell', { floor: 1 }]; RS_ROUTE['sbag-z-press'] = ['vertical-press', 'dumbbell', { floor: 1 }];
  RS_ROUTE['massage-gun'] = ['release', 'none', { at: 'gun' }];   // feat 691
  Object.entries({ 'hangboard-half-crimp': ['pull-up', 'none', { tempo: 'hold', dead: 1 }], 'hangboard-open-hand': ['pull-up', 'none', { tempo: 'hold', dead: 1 }], 'hangboard-repeater': ['pull-up', 'none', { tempo: 'hold', dead: 1 }], 'towel-hang': ['pull-up', 'none', { tempo: 'hold', dead: 1 }],
    'dead-hang': ['pull-up', 'none', { tempo: 'hold', dead: 1 }], 'one-arm-dead-hang': ['pull-up', 'none', { tempo: 'hold', dead: 1, uni: 1 }], 'support-bar-hang': ['pull-up', 'none', { tempo: 'hold', dead: 1 }],
    'tricep-kickback': ['kickback', 'dumbbell', {}], 'ez-bar-overhead-extension': ['overhead-ext', 'barbell', {}], 'fixed-chest-supported-row': ['machine-row', 'machine', {}], 'tate-press': ['skull', 'dumbbell', {}],
    'circus-db-press': ['vertical-press', 'dumbbell', { uni: 1 }],
    'farmers-calf-raise': ['calf-raise', 'dumbbell', {}],
    'trx-jump-squat': ['jump', 'none', { mode: 'squat' }],
    'ab-rollout-crunch': ['mountain-climber', 'none', { tuck: 1 }], 'frog-stretch': ['quadruped', 'none', { child: 1 }], 'camel-pose': ['floor-pose', 'none', { kind: 'revnordic' }],
    'kb-bottoms-up-carry': ['carry', 'kettlebell', { rack: 'front', uni: 1 }],
    'yb-rotational-punch': ['rotation', 'dumbbell', { plane: 'mid' }], 'tempo-run': ['run', 'none', {}],
    'horizontal-calf-raise-single': ['leg-press', 'machine', { calf: 1, leg1: 1 }] }).forEach(([id, r]) => { RS_ROUTE[id] = r; });   // feat 692 — the third review
  Object.entries({ 'fire-hydrant': ['quadruped', 'none', { hydrant: 1 }], 'donkey-calf': ['calf-raise', 'none', { hinge: 1 }], 'glute-march': ['bridge', 'none', { march: 1 }], 'jump-lunge': ['lunge', 'none', { jump: 1 }], 'split-squat-jump-bulgarian': ['lunge', 'none', { jump: 1 }],
    'cuban-press-db': ['cuban', 'dumbbell', {}], 'cuban-press-ez': ['cuban', 'barbell', {}], 'cuban-press-cable': ['cuban', 'cable', {}], 'cuban-press-band': ['cuban', 'band', {}], 'cuban-press-single-arm': ['cuban', 'dumbbell', { uni: 1 }],
    'cuban-press-half-kneeling': ['cuban', 'dumbbell', { kneel: 'half' }], 'cuban-rotation-db': ['cuban', 'dumbbell', { rot: 1 }], '90-90-stretch': ['floor-pose', 'none', { kind: '9090' }],
    'jefferson-curl': ['jefferson', 'dumbbell', {}], 'kneeling-jefferson-curl': ['jefferson', 'dumbbell', {}], 'plate-jefferson-curl': ['jefferson', 'dumbbell', {}] }).forEach(([id, r]) => { RS_ROUTE[id] = r; });   // feat 693
  RS_ROUTE['legless-rope-climb'] = ['climb', 'none', { rope: 1, legless: 1 }]; RS_ROUTE['korean-dip'] = ['dips', 'none', { behind: 1 }]; RS_ROUTE['kb-cross-carry'] = ['carry', 'kettlebell', { cross: 1 }];   // feat 694
  RS_ROUTE['muscle-up'] = ['pull-up', 'none', { mu: 1 }]; RS_ROUTE['svend-press'] = ['chest-press', 'ball', { ball: 1 }]; RS_ROUTE['plate-press'] = ['chest-press', 'ball', { ball: 1 }];   // feat 695
  Object.entries({ 'ms-classic-spinal-twist': ['floor-pose', 'none', { kind: 'sptwist' }], 'lying-figure-4': ['floor-pose', 'none', { kind: 'fig4' }], 'ball-squeeze': ['floor-pose', 'none', { kind: 'squeeze' }],
    'kb-armbar': ['floor-pose', 'none', { kind: 'armbar' }], 'kb-bent-arm-bar': ['floor-pose', 'none', { kind: 'armbar' }], 'hercules-hold': ['crucifix', 'cable', { hold: 1 }] }).forEach(([id, r]) => { RS_ROUTE[id] = r; });   // feat 696
  RS_ROUTE['yoke-walk'] = ['carry', 'dumbbell', { rack: 'back' }]; RS_ROUTE['yoke-walk-carry'] = ['carry', 'dumbbell', { rack: 'back' }]; RS_ROUTE['rucking'] = ['carry', 'dumbbell', { pack: 1 }];   // feat 697
  RS_ROUTE['arm-over-arm-sled-pull'] = ['rope-pull', 'none', {}];
  RS_ROUTE['kb-deck-squat'] = ['deck', 'kettlebell', {}]; RS_ROUTE['tripod-headstand'] = ['floor-pose', 'none', { kind: 'headstand' }]; RS_ROUTE['roman-oblique-side-bend'] = ['floor-pose', 'none', { kind: 'romanside' }];   // feat 698
  RS_ROUTE['med-ball-supine-chest-throw'] = ['bench-press', 'dumbbell', { floor: 1 }];   // feat 699 — on the floor, the ball pressed up (the title draws the ball)
  RS_ROUTE['mace-balance'] = ['mace-wrist', 'none', { rot: 1, bal: 1 }];
  ['bear-crawl', 'lateral-crawl', 'slider-bear-crawl', 'bear-crawl-shoulder-tap', 'sbag-bear-crawl-drag'].forEach(id => { RS_ROUTE[id] = ['quadruped', 'none', { crawl: 1 }]; });   // feat 700
  RS_ROUTE['bear-plank-hold'] = ['quadruped', 'none', { hold: 1 }]; RS_ROUTE['sb-quadruped-hold'] = ['quadruped', 'none', { hold: 1 }]; ['kb-around-the-world', 'around-the-world', 'sbag-around-world'].forEach(id => { RS_ROUTE[id] = ['around-body', 'none', {}]; });
  RS_ROUTE['club-side-flag'] = ['mace', 'none', { club: 1 }]; RS_ROUTE['club-two-hands-anyhow'] = ['mace', 'none', { club: 1 }]; RS_ROUTE['zurkhaneh-sang'] = ['bench-press', 'dumbbell', { floor: 1 }];   // feat 701
  RS_ROUTE['hyrox-sled-pull'] = ['rope-pull', 'none', {}];   // feat 702 — the Hyrox sled pull is hand over hand on a rope
  RS_ROUTE['middle-splits'] = ['floor-stretch', 'none', { straddle: 1 }];   // feat 703
  RS_ROUTE['band-around-bar'] = ['squat', 'barbell', { barBands: 1 }]; RS_ROUTE['overcoming-iso'] = ['squat', 'barbell', { barBands: 1, tempo: 'hold' }];   // feat 678
  RS_ROUTE['mace-reverse-lever'] = ['mace-wrist', 'none', {}]; RS_ROUTE['mace-pronation-supination'] = ['mace-wrist', 'none', { rot: 1 }]; RS_ROUTE['yb-around-body'] = ['around-body', 'none', {}];   // feat 671
  RS_ROUTE['doorway-pec'] = ['wall-stretch', 'none', {}]; RS_ROUTE['trx-pec-stretch'] = ['wall-stretch', 'none', { trx: 1 }]; RS_ROUTE['wall-shoulder-stretch'] = ['wall-stretch', 'none', { kind: 'hinge' }];   // feat 672
  RS_ROUTE['trx-shoulder-opener'] = ['wall-stretch', 'none', { kind: 'hinge', trx: 1 }]; RS_ROUTE['wall-angel'] = ['wall-stretch', 'none', { kind: 'angel' }]; RS_ROUTE['wall-slide'] = ['wall-stretch', 'none', { kind: 'angel' }];
  RS_ROUTE['cow-face-arms'] = ['wall-stretch', 'none', { kind: 'cow' }]; RS_ROUTE['hip-circles'] = ['hip-car', 'none', {}];
  RS_ROUTE['resonance-breathing'] = ['rest', 'none', { seat: 1 }];
  [['trx-lat-stretch', { kind: 'lat' }], ['trx-thoracic-rotation', { kind: 'twist' }], ['ms-sink-mobilization', { kind: 'sink' }], ['ms-classic-triceps-lat', { kind: 'tri' }], ['ms-banded-bully', { kind: 'bully' }],
    ['ms-triple-bully', { kind: 'bully', triple: 1 }], ['ms-bully-extension', { kind: 'bully', ext: 1 }], ['ms-bilateral-ir', { kind: 'bully', both: 1 }], ['ms-banded-overhead-distraction', { kind: 'over' }], ['ms-overhead-er-bias', { kind: 'over', er: 1 }],
    ['ms-bilateral-shoulder-flexion', { kind: 'hinge' }], ['ms-banded-lateral-opener', { kind: 'opener' }], ['ms-voodoo-elbow', { kind: 'elbow' }], ['ms-banded-elbow-extension', { kind: 'elbow', dist: 1 }],
    ['ms-banded-elbow-distraction', { kind: 'elbow', dist: 1 }], ['ms-banded-wrist', { kind: 'elbow', wrist: 1 }],
    ['ms-overhead-rib', { kind: 'ballwall' }], ['ms-first-rib', { kind: 'ballwall', first: 1 }], ['ms-shoulder-capsule', { kind: 'capsule' }], ['ms-super-d-capsule', { kind: 'capsule', super: 1 }],
    ['ms-voodoo-superfriend', { kind: 'elbow', sh: 1 }], ['ms-super-front-rack', { kind: 'rack' }], ['ms-organizing-scapula', { kind: 'scap' }]].forEach(([id, op]) => { RS_ROUTE[id] = ['wall-stretch', 'none', op]; });   // feat 673
  RS_ROUTE['cyclic-sighing'] = ['rest', 'none', { seat: 1 }];
  RS_ROUTE['taichi-commencement'] = ['taichi', 'none', {}]; RS_ROUTE['taichi-cloud-hands'] = ['taichi', 'none', { form: 'cloud' }]; RS_ROUTE['taichi-grasp-sparrows-tail'] = ['taichi', 'none', { form: 'push' }];   // feat 674
  RS_ROUTE['systema-tension-wave'] = ['taichi', 'none', {}]; RS_ROUTE['systema-fluid-flow'] = ['taichi', 'none', { form: 'cloud' }];
  ['hack-squat', 'hack-squat-machine', 'reverse-hack-squat'].forEach(id => { RS_ROUTE[id] = ['hack-squat', 'machine', {}]; }); RS_ROUTE['hack-squat-high-feet'] = ['hack-squat', 'machine', { feet: 'high' }]; RS_ROUTE['hack-squat-low-feet'] = ['hack-squat', 'machine', { feet: 'low' }];   // feat 660
  ['bulgarian-split-squat', 'plate-bulgarian-split', 'sbag-split-squat'].forEach(id => { RS_GEAR[id] = { rearUp: 1 }; });
  RS_ROUTE['smith-squat'] = ['squat', 'barbell', {}]; ['smith-split-squat', 'smith-reverse-lunge'].forEach(id => { RS_ROUTE[id] = ['lunge', 'barbell', {}]; }); ['machine-bn-press', 'smith-machine-shoulder-press'].forEach(id => { RS_ROUTE[id] = ['vertical-press', 'barbell', {}]; });   // feat 657 — a Smith exercise has the bar
  RS_GEAR['prone-incline-ytw'] = { support: 1 };
  Object.entries({ 'ring-dip': { rings: 1 }, 'weighted-dip': { weighted: 1 }, 'band-assisted-dip': { band: 1 }, 'straight-bar-dip': { straight: 1 }, 'russian-dip': { russian: 1 }, 'dip-shrug': { shrug: 1 }, 'dip-bottom-hold': { bottomHold: 1, tempo: 'hold' },
    'long-lever-bridge-hold': { lever: 1, tempo: 'hold' }, 'feet-elevated-glute-bridge': { raised: 1 }, 'banded-glute-bridge': { kneeBand: 1 }, 'band-glute-bridge': { kneeBand: 1 }, 'frog-pump': { frog: 1 }, 'wrestler-bridge': { wrestler: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 746
  Object.entries({ 'bicycle-crunch': { bike: 1 }, 'heel-touches': { heel: 1 }, 'mcgill-curl-up': { mcgill: 1, tempo: 'hold' }, 'cocoon': { cocoon: 1 }, 'weighted-crunch': { plate: 'hug' }, 'reverse-crunch': { rev: 1 }, 'sb-reverse-crunch': { rev: 1, ballFeet: 1 }, 'dragon-flag': { flag: 1 },
    'flutter-kicks': { flutter: 1 }, 'scissor-kicks': { scissor: 1 }, 'lying-windshield-wiper': { wiper: 1 }, 'sb-windshield-wiper': { wiper: 1, ballFeet: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = v; });   // feat 745
  RS_GEAR['mace-10-2'] = { mode: '102' }; ['persian-meel', 'mugdar-jori'].forEach(id => { RS_GEAR[id] = { club: 1, pair: 1 }; });   // feat 744
  Object.entries({ 'kb-front-squat': { krack: 1 }, 'kb-double-front-squat': { krack: 1 }, 'kb-double-overhead-squat': { dbl: 1 }, 'kb-bottoms-up-goblet-squat': { bu: 1 }, 'sbag-shouldered-squat': { shoulder: 1 },
    'board-press': { boards: 1 }, 'pin-press': { pins: 1 }, 'dead-bench': { pins: 1 }, 'reverse-band-bench': { rband: 1 }, 'fat-grip-bench': { fat: 1 }, 'swiss-bar-press': { swiss: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 743
  Object.entries({ 'commando-pull-up': { commando: 1 }, 'towel-pull-up': { towel: 1 }, 'weighted-pull-up': { weighted: 1 }, 'band-assisted-pull-up': { band: 1 }, 'fat-grip-pull-up': { fat: 1 }, 'eccentric-pull-up': { tempo: 'slow' } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 742
  { const G = (ids, v) => ids.forEach(id => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 741
    G(['z-press', 'mace-z-press', 'sbag-z-press'], { floor: 1 }); G(['push-press', 'plate-push-press', 'kb-push-press', 'mace-push-press', 'yb-push-press', 'sbag-push-press'], { push: 1 }); G(['arnold-press', 'standing-arnold-press', 'yb-arnold-press'], { arnold: 1 });
    G(['bradford-press'], { bradford: 1 }); G(['machine-bn-press'], { behind: 1 }); G(['kb-see-saw-press'], { seesaw: 1 }); G(['kb-bottoms-up-press', 'yb-bottoms-up-press', 'half-kneeling-press'], { uni: 1 }); }
  { const G = (ids, v) => ids.forEach(id => { RS_GEAR[id] = Object.assign({}, v); });   // feat 740
    G(['outdoor-run', 'easy-recovery-run', 'zone-2-run', 'tempo-run', 'trail-run', 'nasal-breathing-cardio'], { outdoor: 1 }); G(['track-intervals'], { outdoor: 1, track: 1, sprint: 1 }); G(['flat-sprints', 'hill-sprint', 'shuttle-run', 'bronco-test'], { outdoor: 1, sprint: 1 });
    G(['tm-sprints', 'tm-intervals', 'curve-tm', 'curve-treadmill'], { sprint: 1 }); G(['outdoor-walk', 'active-recovery', 'japanese-interval-walking'], { outdoor: 1, walk: 1 }); G(['systema-breath-hold'], { outdoor: 1, walk: 1, tempo: null });
    G(['hiking'], { outdoor: 1, walk: 1, pack: 1 }); G(['bfr-walking'], { outdoor: 1, walk: 1, cuffs: 1 }); G(['twelve-three-thirty'], { walk: 1 }); G(['reverse-treadmill'], { walk: 1, back: 1 });
    G(['high-knees'], { outdoor: 1, high: 1 }); G(['butt-kicks'], { outdoor: 1, kick: 1 }); G(['a-skip'], { outdoor: 1, askip: 1 }); G(['bounds'], { outdoor: 1, bound: 1 }); }
  Object.entries({ 'kb-rack-walk': { rack: 'rack' }, 'front-rack-carry': { rack: 'rack' }, 'kb-bottoms-up-carry': { bottomsUp: 1 }, 'kb-bottoms-up-hold': { bottomsUp: 1 }, 'kb-cross-carry': { cross: 1 }, 'sbag-shoulder-carry': { rack: 'shoulder' }, 'sbag-overhead-carry': { overhead: 1 }, 'sbag-suitcase-carry': { uni: 1, bagHang: 1 },
    'thick-bar-hold': { rack: 'bar' }, 'fat-grip-hold': { rack: 'bar' }, 'fat-grip-thickness-ladder': { rack: 'bar' }, 'frame-carry': { frame: 1 }, 'rickshaw-carry': { frame: 1, rickshaw: 1 }, 'farmers-walk-trap-bar': { trapbar: 1 }, 'rucking': { pack: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = v; });   // feat 739
  Object.entries({ 'box-squat': { box: 1 }, 'heels-elevated-squat': { heels: 'plates' }, 'cyclist-squat': { heels: 'cyclist' }, 'slant-board-squat': { heels: 'slant' }, 'jefferson-squat': { straddle: 1 }, 'anderson-squat': { pins: 1, tempo: 'pause' }, 'safety-bar-squat': { ssb: 1 }, 'hatfield-squat': { hatfield: 1 },
    'belt-squat': { belt: 1 }, 'spanish-squat': { spanish: 1 }, 'garland-pose': { garland: 1, tempo: 'hold' }, 'hindu-squat': { hindu: 1 }, 'duck-walk': { duck: 1 }, 'band-squat': { bandsq: 1 }, 'cable-squat': { cablesq: 1 }, 'asymmetric-squat': { stagger: 1 }, 'one-and-quarter-squat': { quarter: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = v; });   // feat 738
  RS_GEAR['seal-row'] = { seal: 1 }; RS_GEAR['pendlay-row'] = { pendlay: 1 }; RS_GEAR['deficit-pendlay-row'] = { pendlay: 1, deficit: 1 }; ['chest-supported-tbar-row', 'chest-supported-db-row'].forEach(id => { RS_GEAR[id] = { recline: 1 }; }); ['helms-row', 'yates-row'].forEach(id => { RS_GEAR[id] = { upright: 1 }; });   // feat 737
  ['band-good-morning', 'sbag-good-morning', 'mace-good-morning'].forEach(id => { RS_GEAR[id] = { gm: 1 }; }); ['horizontal-back-extension', 'roman-horizontal-back-ext'].forEach(id => { RS_GEAR[id] = { horiz: 1 }; }); RS_GEAR['swiss-ball-back-extension'] = { ball: 1 };
  RS_GEAR['roman-twisting-back-ext'] = { twist: 1 }; ['glute-hyper', 'roman-glute-focus'].forEach(id => { RS_GEAR[id] = { glute: 1 }; }); RS_GEAR['roman-good-morning'] = { bar: 1 }; RS_GEAR['roman-weighted-back-ext'] = { plate: 'hug' };   // feat 736
  RS_GEAR['foam-it-band'] = { at: 'side' }; RS_GEAR['ms-side-hip-smashing'] = { at: 'side', ball: 1 }; RS_GEAR['ms-oblique-side-smash'] = { at: 'ribs' }; RS_GEAR['ms-adductor-barbell-smash'] = { at: 'addbar' }; RS_GEAR['ms-glute-smash'] = { at: 'glute', ball: 1 }; RS_GEAR['ms-high-glute-smash'] = { at: 'glute', ball: 1, high: 1 }; RS_GEAR['foam-calves'] = { at: 'calf', cross: 1 };   // feat 732
  RS_GEAR['ms-adductor-smash'] = { at: 'add' };   // feat 731
  ['kb-alt-swing', 'kb-juggle-flip', 'kb-juggling-flow'].forEach(id => { RS_GEAR[id] = { hth: 1 }; }); RS_GEAR['kb-double-swing'] = { dbl: 1 }; RS_GEAR['kb-staggered-swing'] = { stag: 1 }; RS_GEAR['kb-american-swing'] = { amer: 1 };   // feat 730
  RS_GEAR['l-sit-pull-up'] = { lsit: 1 }; RS_GEAR['scapular-pull-up'] = { scap: 1 }; RS_GEAR['flexed-arm-hang'] = { hang: 1 }; RS_GEAR['chest-to-bar-pull-up'] = { ctb: 1 };   // feat 729
  RS_GEAR['high-plank-hold'] = { high: 1 }; RS_GEAR['plank-up-down'] = { updown: 1 }; RS_GEAR['plank-leg-lifts'] = { lift: 1 }; RS_GEAR['long-lever-plank'] = { lever: 1 };   // feat 728
  RS_GEAR['spider-man-push-up'] = { spider: 1 }; RS_GEAR['typewriter-push-up'] = { typewriter: 1 }; RS_GEAR['staggered-push-up'] = { stag: 1 }; RS_GEAR['plyo-push-up-clap'] = { clap: 1 };   // feat 727
  ['tm-walk', 'incline-walk'].forEach(id => { RS_GEAR[id] = { walk: 1 }; }); RS_GEAR['ellip-steady'] = { ellip: 1 }; RS_GEAR['ellip-reverse'] = { ellip: 1, rev: 1 }; RS_GEAR['arc-trainer'] = { ellip: 1, arc: 1 };   // feat 726
  ['standing-hammer', 'yb-hammer-curl'].forEach(id => { RS_GEAR[id] = { hammer: 1 }; }); RS_GEAR['cross-body-hammer'] = { hammer: 1, cross: 1 }; RS_GEAR['waiter-curl'] = { waiter: 1 };   // feat 725
  RS_GEAR['horse-stance'] = { stance: 'horse', tempo: 'hold' }; RS_GEAR['goddess-hold'] = { stance: 'goddess', tempo: 'hold' }; RS_GEAR['chair-pose'] = { chair: 1, tempo: 'hold' }; RS_GEAR['prisoner-squat'] = { prisoner: 1 }; RS_GEAR['curtsy-lunge'] = { curtsy: 1 };   // feat 724
  ['oblique-crunch', 'cross-body-crunch'].forEach(id => { RS_GEAR[id] = { twist: 1 }; }); RS_GEAR['vertical-leg-crunch'] = { vert: 1 }; ['frog-crunch', 'butterfly-crunch'].forEach(id => { RS_GEAR[id] = { frog: 1 }; });   // feat 723
  ['conventional-dl', 'deficit-dl', 'snatch-grip-dl', 'paused-dl', 'speed-deadlift', 'axle-deadlift', 'hook-assisted-dl', 'hook-free-top-set', 'clean-deadlift'].forEach(id => { RS_GEAR[id] = { floor: 1 }; });   // feat 721
  RS_GEAR['sumo-dl'] = { floor: 1, sumo: 1 }; ['trap-bar-dl', 'trap-bar-everything'].forEach(id => { RS_GEAR[id] = { floor: 1, trap: 1 }; }); RS_GEAR['hamstring-stretch'] = { stretch: 1 };
  ['wide-push-up', 'perfect-pushup-wide'].forEach(id => { RS_GEAR[id] = { grip: 1.5 }; }); ['close-grip-push-up', 'perfect-pushup-close'].forEach(id => { RS_GEAR[id] = { grip: 0.55 }; }); RS_GEAR['diamond-push-up'] = { diamond: 1 };   // feat 720
  ['tibialis-raise', 'banded-tibialis', 'tibialis-raise-wall', 'cable-tibialis-raise'].forEach(id => { RS_GEAR[id] = { tib: 1 }; }); RS_GEAR['boxing-heavy-bag'] = { bag: 'heavy' }; RS_GEAR['boxing-speed-bag'] = { bag: 'speed' }; RS_GEAR['boxing-double-end'] = { bag: 'double' };
  ['sliding-leg-curl', 'slider-mountain-climber', 'slider-knee-tuck', 'slider-pike', 'slider-body-saw', 'slider-plank-jack', 'slider-hamstring-curl', 'slider-reverse-lunge', 'slider-lateral-lunge', 'slider-bear-crawl'].forEach(id => { RS_GEAR[id] = { sliders: 'feet' }; }); RS_GEAR['slider-body-saw'].saw = 1; RS_GEAR['slider-plank-jack'].jack = 1;   /* feat 728 */ RS_GEAR['slider-chest-fly'] = { sliders: 'hands' };
  // feat 733 — last of the RS_GEAR lines, so the steps merge onto the sliders, straps and curtsy set before
  ['reverse-lunge', 'plate-reverse-lunge', 'mace-reverse-lunge', 'deficit-reverse-lunge', 'slider-reverse-lunge', 'curtsy-lunge'].forEach(id => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, { step: 'back' }); });
  ['forward-lunge', 'mace-front-lunge'].forEach(id => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, { step: 'fwd' }); }); ['walking-lunge', 'walking-lunges-warm', 'hyrox-sandbag-lunge'].forEach(id => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, { step: 'walk' }); });
  RS_GEAR['warrior-1-hold'] = { warrior: 1, tempo: 'hold' }; RS_GEAR['warrior-2-hold'] = { warrior: 2, tempo: 'hold' }; RS_GEAR['atg-split-squat'] = { atg: 1 }; RS_GEAR['ffe-split-squat'] = { deficit: 1 };   // feat 733
  Object.entries({ 'janda-sit-up': { janda: 1 }, 'decline-sit-up': { decline: 1 }, 'pilates-rollup': { rollup: 1 }, 'pilates-roll-up': { rollup: 1 }, 'med-ball-toss-sit-up': { toss: 1 }, 'yb-situp-press': { ybell: 'press' }, 'yb-sit-up': { ybell: 1 },
    'burpee': { pushUp: 1 }, 'squat-thrust': { noJump: 1 }, 'sit-outs': { sitout: 1 }, 'burpee-box-jump-over': { pushUp: 1, travel: 'box' }, 'bar-facing-burpee': { pushUp: 1, travel: 'bar' }, 'hyrox-burpee-broad': { pushUp: 1, travel: 'broad' }, 'sbag-burpee': { bagUnder: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 762
  Object.entries({ 'ms-lateral-hip-opener': ['smash', 'none', { at: 'side', ball: 1 }], 'ms-side-hip-smashing': ['smash', 'none', { at: 'side', ball: 1 }],
    'ms-single-leg-flexion-er': ['mobilize', 'none', { kind: 'kneepull' }], 'ms-hip-er-flexion': ['mobilize', 'none', { kind: 'boxpigeon' }],
    'ms-executive-hip': ['mobilize', 'none', { kind: 'chair4' }], 'ms-executive-hip-workaround': ['floor-pose', 'none', { kind: 'fig4' }],
    'ms-gentle-hip-distraction': ['mobilize', 'none', { kind: 'hipdist' }], 'ms-hip-capsule-ir': ['mobilize', 'none', { kind: 'quadir' }], 'ms-cueing-ir-distraction': ['mobilize', 'none', { kind: 'quadir', band: 1 }],
    'ms-global-ir': ['mobilize', 'none', { kind: 'kneedrop' }], 'ms-ir-workaround': ['mobilize', 'none', { kind: 'proneir' }], 'ms-voodoo-knee': ['squat', 'none', { floss: 'knee' }],
    'ms-banded-hip-extension': ['lunge-stretch', 'none', { band: 1 }], 'ms-trailing-leg-extension': ['mobilize', 'none', { kind: 'split' }], 'ms-reverse-ballerina': ['mobilize', 'none', { kind: 'ballerina' }],
    'ms-voodoo-groin-hamstring': ['lateral-lunge', 'none', { floss: 'thigh' }], 'ms-super-plates': ['mobilize', 'none', { kind: 'strap' }], 'ms-flexion-gapping-knee': ['mobilize', 'none', { kind: 'gap' }],
    'ms-global-plantar-flexion': ['mobilize', 'none', { kind: 'point' }], 'ms-voodoo-calf': ['calf-raise', 'none', { floss: 'calf' }], 'ms-classic-calf-mob': ['mobilize', 'none', { kind: 'calfwall' }],
    'ms-banded-heel-cord-anterior': ['mobilize', 'none', { kind: 'ankle', band: 'front' }], 'ms-banded-heel-cord-posterior': ['mobilize', 'none', { kind: 'ankle', band: 'back' }],
    'ms-voodoo-ankle': ['mobilize', 'none', { kind: 'ankle', floss: 'ankle' }], 'ms-forefoot-mobilization': ['mobilize', 'none', { kind: 'toes' }] }).forEach(([id, r]) => { RS_ROUTE[id] = r; });   // feat 763
  Object.entries({ 'peanut-ball': 'peanut', 'yoga-wheel': 'wheel', 'thoracic-extension-roller': 'ext', 'ms-tspine-extension': 'ext', 'ms-tspine-side-to-side': 'rock', 'ms-tspine-side-roll': 'side', 'ms-tspine-double-ball': 'dball',
    'ms-tspine-plate-smash': 'plate', 'ms-tspine-overhead-bias': 'over', 'ms-tspine-ball-extension': 'one', 'ms-tspine-barbell': 'bar', 'ms-tspine-internal-rotation': 'ir', 'ms-tspine-keg-global': 'keg', 'ms-tspine-keg-anchor': 'anchor',
    'ms-shoulder-rotator-smash': 'rotator' }).forEach(([id, how]) => { RS_ROUTE[id] = ['smash', 'none', { at: 'back', how }]; });
  Object.entries({ 'wr-reverse-roll': { rev: 1 }, 'wr-underhand-roll': { under: 1 }, 'wr-two-way': { two: 1 }, 'wr-overhead': { over: 1 }, 'wr-barbell-mounted': { rack: 1 }, 'wr-fat-grip': { fat: 1 }, 'wr-band-resisted': { band: 1 },
    'wr-cable': { cable: 1 }, 'wr-eccentric-unroll': { ecc: 1 }, 'wr-ladder': { ladder: 1 }, 'wr-iso-hold': { iso: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 765
  Object.entries({ 'ms-calf-smash': 'ankle', 'ms-weighted-calf-smash': 'plate', 'ms-barbell-calf-smash': 'bar', 'ms-posterior-chain-smash': 'ham', 'ms-monkey-bar-death': 'monkey', 'ms-medial-shin-floss': 'shin', 'ms-executive-shin-floss': 'shinchair',
    'ms-shin-double-ball': 'balls', 'ms-superfriend-calf-smash': 'partner', 'ms-bone-saw-calf': 'saw', 'ms-ball-whack': 'whack' }).forEach(([id, how]) => { RS_ROUTE[id] = ['smash', 'none', { at: 'calf', how }]; });   // feat 766
  Object.entries({ 'kb-double-clean': { dbl: 1 }, 'kb-bottoms-up-clean': { bu: 1 }, 'kb-dead-clean': { dead: 1 }, 'kb-hang-clean': { hang: 1 }, 'kb-armor-building': { dbl: 1, armor: 1 }, 'kb-clean-press-ladder': { press: 1 },
    'kb-dead-snatch': { dead: 1 }, 'kb-hang-snatch': { hang: 1 }, 'kb-half-snatch': { half: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 768
  RS_ROUTE['kb-biathlon'] = ['oly', 'kettlebell', { jerk: 'push' }];   // feat 768 — the biathlon's first event, the jerk with two bells
  Object.entries({ 'macebell-tomahawk': 'tomahawk', 'mace-insides-outsides': 'insout', 'mace-hand-switch': 'switch', 'mace-bull-skull': 'bull', 'mace-flow': 'flowm', 'mace-curl': 'curl', 'mace-reverse-curl': 'curl', 'mace-hammer-curl': 'hammer', 'mace-ballistic-curl': 'curl',
    'mace-grave-digger': 'dig', 'mace-wood-chop': 'chop', 'mace-shovels': 'shovel', 'mace-rainbow': 'rainbow' }).forEach(([id, pat]) => { RS_ROUTE[id] = ['mace', 'none', Object.assign({ pat }, id === 'mace-ballistic-curl' ? { pop: 1 } : {})]; });   // feat 773
  RS_GEAR['mace-360-coiled'] = Object.assign(RS_GEAR['mace-360-coiled'] || {}, { coil: 1 }); RS_ROUTE['mace-front-lever-raise'] = ['mace-wrist', 'none', { lever: 'front' }]; RS_ROUTE['mace-side-lever-raise'] = ['mace-wrist', 'none', { lever: 'side' }];   // feat 773
  Object.entries({ 'cable-incline-press': { angle: 'up' }, 'cable-decline-press': { angle: 'down' }, 'leaning-cable-lateral': { lean: 1 }, 'behind-back-cable': { behind: 1 }, 'cuffed-cable-lateral': { cuff: 1 }, 'freemotion-lateral': { fm: 1 }, 'cable-y-raise': { y: 1 },
    'cable-alt-press-rotation': { punch: 1 }, 'freemotion-1arm-pulldown-rotation': { pdrot: 1 }, 'landmine-180': { lm: '180' }, 'landmine-rotation': { lm: 'low' } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 774
  RS_ROUTE['serratus-punch'] = ['chest-press', 'dumbbell', { serr: 1 }]; RS_ROUTE['expander-back-press'] = ['chest-press', 'band', { wrap: 1 }]; RS_ROUTE['yb-punch-press'] = ['vertical-press', 'dumbbell', { push: 1, uni: 1 }];   // feat 774
  Object.entries({ 'ski-erg': { erg: 1 }, 'hyrox-ski-erg': { erg: 1 }, 'skierg-machine': { erg: 1 }, 'cross-country-skiing': { xc: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 775
  Object.entries({ 'sb-bridge': { sbk: 'sh' }, 'sb-bridge-hold': { sbk: 'sh' }, 'sb-reverse-bridge': { sbk: 'heel' }, 'sb-marching-bridge': { sbk: 'march' }, 'sb-hip-extension': { sbk: 'ext' }, 'sb-pelvic-tilt': { sbk: 'tilt' },
    'spanish-squat-hold': { spanish: 1, wall: 0 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 776
  Object.entries({ 'ms-olympic-wall-squat': {}, 'ms-olympic-wall-squat-er': { rot: 'er' }, 'ms-olympic-wall-squat-ir': { rot: 'ir' } }).forEach(([id, op]) => { RS_ROUTE[id] = ['mobilize', 'none', Object.assign({ kind: 'wallsq' }, op)]; });   // feat 776
  Object.entries({ 'hang-clean': { from: 'hang' }, 'db-hang-power-clean': { from: 'hang' }, 'squat-clean': { squat: 1 }, 'hang-squat-clean': { from: 'hang', squat: 1 }, 'clean-from-blocks': { from: 'blocks' },
    'depth-jump': { depth: 'jump' }, 'depth-drop': { depth: 'drop' }, 'box-jump-over': { boxover: 1 }, 'snap-down': { snapd: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 777
  RS_GEAR['jump-squat-180'] = Object.assign(RS_GEAR['jump-squat-180'] || {}, { spin: 1 });   // feat 778
  Object.entries({ 'banded-walk-lateral': { style: 'side' }, 'banded-monster-walk': { style: 'side' }, 'monster-walk': { style: 'monster' }, 'carioca': { style: 'carioca' }, 'stair-side': { style: 'stairs' } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 779
  RS_ROUTE['indian-club-circle'] = ['mobility', 'none', { imp: 'club' }]; RS_ROUTE['indian-club-warmup'] = ['mobility', 'none', { imp: 'club' }];   // feat 772 — arm circles with a light club in each hand
  Object.entries({ 'double-clubbell-mill': { pat: 'altmill', pair: 1 }, 'persian-meel': { pat: 'altmill', pair: 1 }, 'mugdar-jori': { pat: 'altmill', pair: 1 }, 'club-mill-flow': { pat: 'altmill', pair: 1 }, 'club-inside-mill': { pat: 'mill', side: 'in' }, 'club-outside-mill': { pat: 'mill', side: 'out' },
    'club-inside-cast': { side: 'in' }, 'club-outside-cast': { side: 'out' }, 'club-shield-cast': { pat: 'shield' }, 'club-order-shield': { pat: 'ordshield', one: 1 }, 'club-head-cast': { pat: 'halo' }, 'club-order': { pat: 'order' }, 'club-swipe': { pat: 'swipe' }, 'club-swipe-complex': { pat: 'swipe', plus: 1 },
    'club-two-hands-anyhow': { pat: 'anyhow', pair: 1 }, 'club-side-flag': { pat: 'flag', one: 1 }, 'club-booster': { pat: 'booster' }, 'club-rockit': { rock: 1 }, 'club-gama-cast': { pat: 'gama' }, 'club-back-pendulum': { mode: '102' }, 'club-side-swing': { pat: 'side', one: 1 }, 'club-cross-swing': { pat: 'cross', one: 1 } })
    .forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 772
  Object.entries({ 'physio-sigh': { br: 'sigh' }, 'cyclic-sighing': { br: 'sigh', long: 1 }, '478-breathing': { br: '478' }, 'resonance-breathing': { br: 'res' }, 'stomach-vacuum-hold': { br: 'vac', seat: 0 }, 'sleep-protocol': { br: 'sleep' }, 'nap-protocol': { br: 'sleep', nap: 1 },
    'systema-slow-rolling': { br: 'roll' }, 'hydration': { br: 'drink', seat: 0 }, 'protein-target': { br: 'shake' }, 'cold-exposure': { br: 'cold' }, 'sauna': { br: 'sauna' } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 771
  Object.entries({ 'kb-half-getup': { half: 1 }, 'kb-getup-situp': { situp: 1 }, 'kb-bottoms-up-getup': { bu: 1 }, 'kb-bent-arm-getup': { bent: 1 }, 'kb-turkish-stand': { stand: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 770
  Object.entries({ 'kb-hand-to-hand-clean': { h2h: 1 }, 'kb-clean-flip': { flip: 1 }, 'kb-swing-clean-snatch': { chain: 1 } }).forEach(([id, op]) => { RS_ROUTE[id] = ['oly', 'kettlebell', op]; });   // feat 769
  Object.entries({ 'kb-dead-stop-swing': { stop: 1 }, 'kb-walking-swing': { walk: 1 }, 'kb-pirate-ships': { ship: 1 }, 'kb-swing-lunge-high-pull': { combo: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 769
  Object.entries({ 'ms-quad-smash': 'knee', 'ms-suprapatella-smash': 'supra', 'ms-psoas-smash': 'psoas', 'ms-anterior-compartment-smash': 'pec', 'ms-barbell-quad-smash': 'bar', 'ms-superfriend-quad-smash': 'partner', 'ms-lateral-anterior-shin': 'shin' })
    .forEach(([id, how]) => { RS_ROUTE[id] = ['smash', 'none', { at: 'quad', how }]; });   // feat 767
  Object.entries({ 'ms-overhead-tissue-smash': { at: 'ribs', ball: 1 }, 'ms-triceps-smash': { at: 'triceps' }, 'ms-low-back-single': { at: 'lowback' }, 'ms-low-back-double': { at: 'lowback', double: 1 }, 'ms-gap-and-smash': { at: 'kneegap' } })
    .forEach(([id, op]) => { RS_ROUTE[id] = ['smash', 'none', op]; });   // feat 764
  Object.entries({ 'toes-out-leg-ext': { toes: 'out' }, 'toes-in-leg-ext': { toes: 'in' }, 'mts-leg-extension': { stacks: 1 }, 'band-leg-extension': { bandExt: 1 }, 'roc-it-leg-extension': { rock: 1 },
    'toes-variations': { toes: 'out' }, 'banded-leg-curl': { floorBand: 1 }, 'db-leg-curl': { dbFeet: 1 }, 'leg-curl-iso-hold': { mid: 1 },
    'sissy-squat-bench': { sissyBench: 1 }, 'hyperext-sissy-squat': { sissyBench: 1 }, 'sissy-hack-squat': { sled: 1 }, 'sissy-squat-atg': { deep: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 761
  Object.entries({ 'behind-back-wrist-curl': { behind: 1 }, 'finger-curls': { fingers: 1 }, 'radial-deviation': { dev: 'radial' }, 'ulnar-deviation': { dev: 'ulnar' }, 'db-pronation-supination': { prosup: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 760
  RS_ROUTE['reverse-wrist-curl'] = ['wrist', 'barbell', {}];   // feat 760 — a barbell, as the name says
  Object.entries({ 'club-torch-press': { imp: 'club' }, 'club-flag-press': { imp: 'club', clubFlag: 1 }, 'club-snap-press': { imp: 'club', clubSnap: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 760 — the club presses draw their clubs
  Object.entries({ 'bike-hills': { stand: 1 }, 'bike-intervals': { fast: 1 }, 'recumbent-bike': { recline: 1 }, 'assault-steady': { air: 1 }, 'assault-intervals': { air: 1 }, 'assault-tabata': { air: 1 }, 'echo-bike': { air: 1 }, 'road-cycling': { road: 1 }, 'mountain-biking': { mtb: 1 },
    'jr-side-to-side': { lat: 1 }, 'jr-front-back': { fb: 1 }, 'jr-side-swing': { swing: 1 }, 'jr-heavy-rope': { heavy: 1 }, 'jr-cordless': { cordless: 1 }, 'jr-speed-intervals': { fast: 1 }, 'jr-freestyle': { cross: 1, alt: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 759
  Object.entries({ 'trap-bar-jump': { hold: 'trap' }, 'db-jump-squat': { hold: 'db' }, 'kb-goblet-jump-squat': { hold: 'goblet' }, 'kb-sumo-jump-squat': { hold: 'sumo' }, 'hurdle-hops': { mode: 'hurdle' }, 'plate-hop-overs': { mode: 'hop' },
    'lateral-hurdle-hops': { two: 'hurdle' }, 'kb-lateral-hop': { two: 'kb' }, 'single-leg-lateral-hop': { oneLeg: 1 }, 'lateral-box-jump': { boxSide: 1 }, 'downhill-skiing': { ski: 1 }, 'skating': { glide: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 758
  Object.entries({ 'hack-squat-calf': { hack: 1 }, 'band-calf-raise': { bandCalf: 1 }, 'bent-knee-wall-calf-raise': { wallBent: 1 }, 'eccentric-heel-drop': { heelDrop: 1 }, 'tib-bar': { tibBar: 1 }, 'toe-walk': { heelWalk: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 757
  RS_ROUTE['smith-calf'] = ['calf-raise', 'barbell', {}]; RS_ROUTE['rack-calf-isometric'] = ['calf-raise', 'barbell', { tempo: 'hold', rackIso: 1 }];   // feat 757 — a bar on the back: in the Smith machine, and pinned in a rack
  Object.entries({ 'nautilus-glute-bridge': { machine: 1 }, 'glute-drive-machine': { machine: 1 }, 'db-hip-thrust': { db: 1 }, 'kas-glute-bridge': { kas: 1 }, 'frog-hip-thrust': { frog: 1 }, 'banded-hip-thrust': { kneeBand: 1 }, 'leg-curl-glute-bridge': { curlpad: 1 },
    'ab-wheel-wall': { wall: 1 }, 'ab-wheel-incline': { raised: 1 }, 'ab-wheel-standing': { standing: 1 }, 'ab-wheel-oblique': { diag: 1 }, 'ab-wheel-band': { bandBack: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 756
  Object.entries({ 'spider-curl': { spider: 1 }, 'drag-curl': { drag: 1 }, '21s': { parts: 1 }, 'blaster-21s': { parts: 1, blaster: 1, support: 0 }, 'isometric-curl-hold': { mid: 1 }, 'wide-grip-curl': { wide: 1 }, 'narrow-grip-curl': { narrow: 1 },
    'blaster-bb-curl': { blaster: 1, support: 0 }, 'blaster-ez-curl': { blaster: 1, support: 0 }, 'blaster-reverse-curl': { blaster: 1, support: 0 }, 'fat-grip-hammer-curl': { hammer: 1, fat: 1 }, 'freemotion-curl': { dual: 1 }, 'freemotion-hammer-curl': { dual: 1, hammer: 1 }, 'freemotion-reverse-curl': { dual: 1 },
    'rope-hammer': { rope: 1 }, 'roc-it-biceps-curl': { rock: 1 }, 'roc-it-reverse-curl': { rock: 1 }, 'mts-bicep-curl': { stacks: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 755
  Object.entries({ 'hanging-knee-raise': { knee: 1 }, 'toes-to-bar': { t2b: 1 }, 'hanging-windshield-wiper': { wiper: 1 }, 'hanging-knee-raise-twist': { twist: 1 }, 'captains-chair-knee-raise': { chair: 1, knee: 1 }, 'roman-leg-raise': { chair: 1, knee: 0 },
    'trap-bar-shrug': { trap: 1 }, 'behind-back-bb-shrug': { behind: 1 }, 'snatch-grip-shrug': { snatch: 1 }, 'hook-shrug': { hooks: 1 }, 'fat-grip-shrug': { fat: 1 }, 'kelso-shrug': { kelso: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 754
  Object.entries({ 'cable-fly-mid': { plane: 'mid' }, 'cable-fly-low': { plane: 'up' }, 'freemotion-crossover': { plane: 'mid' }, 'freemotion-chest-fly': { seat: 1 }, 'freemotion-chest-fly-dome': { seat: 1, dome: 1 }, 'incline-cable-fly': { incline: 1 },
    'machine-lateral': { machine: 1 }, '15-rep-lateral': { half: 1 }, 'y-raise': { y: 1 }, 'lu-raise': { lu: 1 }, 'db-scaption': { scap: 1 }, 'lateral-raise-hold': { tempo: 'hold' },
    'rope-pushdown': { rope: 1 }, 'tricep-rope': { rope: 1 }, 'freemotion-pushdown': { dual: 1 }, 'cross-body-cable-extension': { cross: 1 }, 'pulldown-tricep-pushdown': { latbar: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 753
  Object.entries({ 'car-deadlift': { floor: 1, car: 1 }, 'rack-pull-from-knee': { rackpull: 1 }, 'clean-deadlift': { clean: 1 }, 'axle-deadlift': { axle: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 752 — the other deadlifts are REP_STUDIO's hand-solved lifts
  Object.entries({ 'seated-cable-row': { vbar: 1 }, 'v-bar': { vbar: 1 }, 'lf-dual-pulley-row': { dual: 1 }, 'freemotion-seated-row': { dual: 1 }, 'seated-low-row-machine': { low: 1 }, 'd-handle': { dh: 1 }, 'stirrup-attachment': { dh: 1 }, 'spider-handle': { spider: 1 }, 'rotating-handle': { rot: 1 },
    'plate-loaded-iso-row': { iso: 'plate' }, 'mts-iso-row': { iso: 'mts' }, 'mts-high-row': { high: 1, iso: 'mts' }, 'mts-low-row': { low: 1, iso: 'mts' }, 'lf-row-pronated': { hgrip: 'wide' }, 'lf-row-neutral': { hgrip: 'neutral' }, 'lf-row-supinated': { hgrip: 'sup' },
    'lf-row-grip-cycle': { cycle: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 751
  Object.entries({ 'standard-pulldown': { latbar: 1 }, 'lat-bar': { latbar: 1 }, 'hook-pulldown': { latbar: 1, hooks: 1 }, 'fat-grip-pulldown': { latbar: 1, fat: 1 }, 'reverse-grip-pulldown': { rev: 1 }, 'neutral-pulldown': { neutral: 'close' }, 'mag-grip': { neutral: 'wide' },
    'rope-pulldown': { rope: 1 }, 'freemotion-pulldown': { dual: 1 }, 'lf-dual-pulley-pulldown': { dual: 1 }, 'plate-loaded-pulldown': { iso: 'plate' }, 'mts-front-pulldown': { iso: 'mts' }, 'meadows-pulldown': { meadows: 1 }, 'band-lat-pulldown': { bandOver: 1, kneel: 1 },
    'expander-overhead-pulldown': { expander: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 750
  Object.entries({ 'box-squat-detailed': { box: 1 }, 'pin-squat-detailed': { pins: 1, tempo: 'pause' }, 'wedge-squat': { heels: 'slant' }, 'safety-squat-bar': { ssb: 1 }, '1.5-reps': { quarter: 'half' }, 'speed-squat': { tempo: 'fast' }, 'cluster-sets': { cluster: 1 },
    'bfr-leg-training': { bfr: 'legs' }, 'bfr-arm-training': { bfr: 'arms' }, 'cambered-bar-squat': { camber: 1 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 749
  Object.entries({ 'pull-up-pronated': { grip: 1.2 }, 'chin-up': { chin: 1 }, 'neutral-pull-up': { neutral: 1 }, 'mixed-grip-pull-up': { mixed: 1 }, 'typewriter-pull-up': { typewriter: 1 }, 'around-the-world-pull-up': { around: 1 }, 'negative-muscle-up': { mu: 1, neg: 1 },
    'sternum-chin-up': { sternum: 1 }, 'gorilla-chin-crunch': { gorilla: 1, chin: 1 }, 'active-hang': { scap: 1, tempo: 'hold' }, 'chin-up-90-hold': { mid: 1, chin: 1 }, 'kipping-pull-up': { kip: 1 }, 'fat-grip-work': { fat: 1 }, 'scap-pull-up': { scap: 1 }, 'explosive-pull-up': { ctb: 1, explode: 1 },
    'clapping-pull-up': { clap: 1 }, 'towel-hang': { towel: 1 }, 'hangboard-dead-hang': { board: 1, dead: 1, tempo: 'hold', grip: 0.65 }, 'hangboard-half-crimp': { board: 1, grip: 0.65 }, 'hangboard-open-hand': { board: 1, grip: 0.65 },
    'hangboard-repeater': { board: 1, repeat: 1, tempo: 0, dead: 0, grip: 0.65 } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 748
  Object.entries({ 'perfect-pushup-rotating': { hp: 'pp' }, 'perfect-pushup-wide': { hp: 'pp' }, 'perfect-pushup-close': { hp: 'pp' }, 'perfect-pushup-deep': { hp: 'pp', deep: 1 }, 'pseudo-planche-push-up': { lean: 1 }, 'planche-push-up': { lean: 2 }, 'maltese-push-up': { lean: 3 },
    'box-plyo-push-up': { boxPlyo: 1 }, 'ring-push-up': { hp: 'rings', deep: 1 }, 'trx-push-up': { hp: 'trx', deep: 1 }, 'knuckle-push-up': { hp: 'fist' }, 'fingertip-push-up': { hp: 'tips' }, 'scorpion-push-up': { scorpion: 1 }, 'sphinx-push-up': { sphinx: 1 }, 'tiger-bend-push-up': { sphinx: 'tiger' },
    'superman-push-up': { superman: 1 }, 'aztec-push-up': { aztec: 1 }, 'finger-grip-push-up': { walk: 1 }, 'band-resisted-pushup': { backBand: 1 }, 'push-up-bottom-hold': { bottomHold: 1, tempo: 'hold' }, 'bosu-push-up': { hp: 'bosu' }, 'push-up-plus': { plus: 1 }, 'scapular-push-up': { scap: 1 },
    'clap-push-up': { clap: 1 }, 'plate-push-up-hop': { hop: 1 }, 'kb-push-up': { hp: 'kb', deep: 1 }, 'med-ball-pushup': { hp: 'ball', one: 1 }, 'mace-grip-pushup': { hp: 'mace' }, 'yb-push-up': { hp: 'yb', deep: 1 }, 'yb-single-push-up': { hp: 'yb', one: 1 }, 'yb-spider-push-up': { hp: 'yb', deep: 1, spider: 1 },
    'slider-chest-fly': { fly: 1 }, 'systema-breathing-pushup': { tempo: 'slow' } }).forEach(([id, v]) => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, v); });   // feat 747 — after the sliders line, so the slider fly keeps its sliders
  S(['trx-row', 'trx-mid-row', 'trx-explosive-row', 'trx-power-pull', 'ring-row'], 'row'); S(['trx-single-arm-row'], 'row', { uni: 1 }); S(['trx-inverted-row'], 'row', { deep: 1 });
  S(['trx-high-row', 'trx-face-pull', 'trx-low-high-row'], 'highrow'); S(['trx-biceps-curl'], 'curl'); S(['trx-triceps-extension'], 'triceps');
  S(['trx-y-fly'], 'y'); S(['trx-t-fly', 'trx-reverse-fly'], 't'); S(['trx-w-fly'], 'w'); S(['trx-i-fly'], 'i');
  S(['trx-chest-press', 'trx-clock-press', 'trx-press-rotation'], 'press'); S(['trx-single-arm-chest-press'], 'press', { uni: 1 });   /* feat 691 — one strap, one arm. feat 747 — a line comment here used to swallow the calls after it: the flies are back on the straps (the ring fly lower), and the TRX and ring push-ups are push-ups with their hands in the straps */ S(['trx-chest-fly'], 'pressfly'); S(['ring-fly'], 'pressfly', { deep: 1 });
  G(['trx-squat', 'trx-single-leg-squat', 'trx-overhead-squat', 'trx-sumo-squat', 'trx-jump-squat', 'trx-deep-squat', 'trx-front-lunge', 'trx-side-lunge', 'trx-step-back-lunge', 'trx-hip-hinge', 'trx-single-leg-deadlift',
    /* feat 672-673 — the TRX stretches draw their own anchor */ 'trx-hamstring-stretch', 'trx-fallout', 'trx-sprinter-start', 'feet-elevated-ring-push-up'], 'hands');
  G(['trx-pike', 'trx-knee-tuck', 'trx-mountain-climber', 'trx-atomic-push-up', 'trx-hamstring-curl', 'trx-hamstring-runner', 'trx-hip-press', 'trx-single-leg-hip-press', 'trx-plank', 'trx-side-plank', 'trx-body-saw', 'trx-hip-drop',
    'trx-oblique-crunch', 'trx-reverse-crunch'], 'feet');
  G(['trx-split-squat', 'trx-balance-lunge', 'trx-crossing-balance-lunge', 'trx-hip-flexor-stretch', 'trx-burpee'], 'rear'); })();
{ const P = (ids, plate, more) => ids.forEach(id => { RS_GEAR[id] = Object.assign(RS_GEAR[id] || {}, { plate }, more || {}); });   // feat 734 — how each plate exercise holds its plate
  P(['plate-curl', 'plate-reverse-curl', 'plate-front-raise', 'plate-front-hold', 'plate-steering-wheel', 'plate-strict-press', 'plate-push-press', 'plate-overhead-hold', 'plate-overhead-lunge', 'plate-overhead-carry', 'plate-rdl', 'plate-jefferson-curl',
    'plate-bent-row', 'plate-shrug', 'plate-upright-row', 'plate-overhead-ext', 'plate-skullcrusher', 'plate-pullover', 'plate-russian-twist', 'plate-woodchop', 'plate-halo', 'plate-ground-to-overhead', 'plate-thruster', 'plate-burpee-overhead'], 'rim');
  P(['plate-overhead-squat', 'plate-overhead-jump-squat'], 'over'); P(['plate-front-carry'], 'front'); P(['plate-dead-bug', 'plate-toe-touch'], 'up'); P(['plate-lunge-twist'], 'keep', { twist: 1 });
  P(['plate-bear-hug-squat', 'plate-bear-hug-carry', 'plate-sissy-squat', 'plate-cossack-squat', 'plate-reverse-lunge', 'plate-step-up', 'plate-bulgarian-split', 'plate-calf-raise', 'plate-jump-squat', 'plate-sit-up'], 'hug');
  P(['plate-good-morning'], 'back'); P(['plate-hip-thrust', 'plate-glute-bridge'], 'hips'); P(['plate-press'], 'svend'); P(['plate-deadlift'], 'flat', { pdl: 1 });
  P(['plate-lateral-raise', 'plate-side-bend', 'plate-single-arm-row', 'plate-lever-deviation', 'plate-flip', 'plate-windmill', 'plate-get-up'], 'each'); P(['plate-pinch', 'plate-pinch-grip', 'plate-pinch-hold', 'plate-pinch-carry', 'plate-pinch-curl'], 'pinch'); }
RS_GEAR['trx-step-back-lunge'] = Object.assign(RS_GEAR['trx-step-back-lunge'] || {}, { step: 'back' }); RS_GEAR['trx-front-lunge'] = Object.assign(RS_GEAR['trx-front-lunge'] || {}, { step: 'fwd' });   // feat 733 — after the straps are set

RS_MOTIONS['rest'] = (eq, o) => {
  const up = o.kneel ? 'kneel' : (o.seat || o.ball) ? 'sit' : '', R0 = 30;   // feat 626 — sat or knelt (on a ball) instead of lying down
  const body = up === 'kneel' ? { pelvis: [0, (o.ball ? 2 * R0 - 3 : 0) + 5.6 + RS.thigh], trunk: 90, legs: { f: 0, a: 4, k: 96, hint: [-1, 0, 0], fdir: 180 }, look: 0 } : up === 'sit' ? { pelvis: [0, 56], trunk: 90, legs: { to: [40, RS.ankleY, 14], pole: [0.3, 1, 0.2] }, look: 0 } : { pelvis: [20, 11], trunk: 180, legs: _mKneesUp, look: 0 };
  const arm = (k) => up ? { f: 6, a: 20 + 26 * k, e: 12 } : { to: [8, 22 + 5 * k, 6], pole: [0, 0.3, 1] };
  /* feat 771 — EACH BREATH ITS OWN RHYTHM, EACH HABIT ITS OWN SCENE (ten played one 4-4-4-4 breath). br: sigh (the
     physiological sigh: in, a short top-up, a long breath out), 478 (in 4, hold 7, out 8), res (resonance: five in, five
     out), vac (the stomach vacuum: bent over, hands on the thighs, everything out and the belly held in), sleep (flat on
     the back, slow breaths; nap the same), roll (slow rolling on the floor, onto one side and the other), drink (a bottle
     raised to the mouth, standing), shake (a protein shake, sat), cold (sat in an ice bath to the chest), sauna (sat on a
     wooden bench, leaning back on the wall). With no br, box breathing. The stomach vacuum and the water bottle are done
     standing: their rows say seat 0, or the shared seated version would set the standing pose down on a stool. */
  const br = o.br, row = (l, sec, a, b, m, c) => [l, sec, a, b, m || {}, c];
  if (br === 'sigh' || br === '478' || br === 'res') { const K = [[0, Object.assign({}, body, { arms: arm(0) })], [br === 'sigh' ? 0.7 : 0.5, Object.assign({}, body, { arms: arm(br === 'sigh' ? 0.75 : 0.5) })], [1, Object.assign({}, body, { arms: arm(1) })]];
    const rows = br === 'sigh' ? [row('Breathe in', 2, 0, 0.7, { abs: 0.2 }, 'In through the nose, most of the way.'), row('Top up', 1, 0.7, 1, { abs: 0.2 }, 'A second short sniff on top to fill right up.'), row('Long breath out', 6, 1, 0, { abs: 0.5 }, 'Out through the mouth, long and slow, all the way.'), row('Pause', 1, 0, 0, {}, o.long ? 'Pause, then again: five minutes of it.' : 'Let it settle; once or twice is enough to calm down.')]
      : br === '478' ? [row('Breathe in', 4, 0, 1, { abs: 0.2 }, 'In quietly through the nose for four.'), row('Hold', 7, 1, 1, {}, 'Hold for seven.'), row('Breathe out', 8, 1, 0, { abs: 0.6 }, 'Out through the mouth for eight, with a soft whoosh.'), row('Pause', 0.5, 0, 0, {}, 'Straight into the next breath.')]
      : [row('Breathe in', 5, 0, 1, { abs: 0.2 }, 'In for five, smooth and even, no pause at the top.'), row('Turn', 0.3, 1, 1, {}, 'Turn the breath round gently.'), row('Breathe out', 5, 1, 0, { abs: 0.4 }, 'Out for five: about six breaths a minute.'), row('Turn', 0.3, 0, 0, {}, 'And round again.')];
    return Object.assign({ zs: 12, keys: K, equip: 'none', noPath: true, seated: up === 'sit', onBall: up === 'kneel', props: up === 'kneel' ? (o.ball ? rsProp.swiss([-14, R0, 0], R0) : rsProp.mat(-70, 40)) : up === 'sit' ? (o.ball ? null : rsProp.seat(-14, 18, 50)) : rsProp.mat(-90, 110) }, _mSeq(rows, [0, 2])); }
  if (br) { const st = _mStand(), seat = { pelvis: [0, 56], trunk: 90, legs: { to: [40, RS.ankleY, 14], pole: [0.3, 1, 0.2] }, look: 0 }, lieB = { pelvis: [20, 11], trunk: 180, look: 0, legs: { to: [108, 8, 12], pole: [0, 1, 0.2] }, arms: { to: [12, 3, 28], pole: [0, 1, 0.2] } };
    let A, B, M, props = null, rows, extra = {}, main = [0, 1];
    if (br === 'vac') { const b = { pelvis: [-10, RS_HIP - 8], trunk: 45, look: 14, legs: { to: [4, RS.ankleY, 14], pole: [1, 0.2, 0.3] }, arms: { to: [28, 64, 16], pole: [0, -0.5, 1] } }; A = Object.assign({}, b, { curl: 0 }); B = Object.assign({}, b, { curl: 0.2 });
      rows = [row('Breathe out', 4, 0, 1, { abs: 0.6 }, 'Bent over, hands on the thighs: blow every bit of air out.'), row('Vacuum', 15, 1, 1, { abs: 1 }, 'Draw the belly button hard in toward the spine and hold it there, not breathing in.'), row('Release', 2, 1, 0.5, { abs: 0.3 }, 'Let the belly go.'), row('Breathe in', 3, 0.5, 0, {}, 'Breathe in and reset.')]; extra = { holdAt: 'p1' }; }
    else if (br === 'sleep') { A = Object.assign({}, lieB, { curl: 0 }); B = Object.assign({}, lieB, { curl: 0.04 }); props = rsProp.mat(-90, 120);
      rows = [row('Breathe in', 5, 0, 1, {}, o.nap ? 'Lie down for twenty to thirty minutes, or ninety: in between leaves you groggy.' : 'Seven to nine hours: a cool, dark room, the same time every night.'), row('Pause', 0.5, 1, 1, {}, 'Slow, easy breaths.'), row('Breathe out', 7, 1, 0, {}, o.nap ? 'Set an alarm; no screens.' : 'No screens for the last hour.'), row('Pause', 1.5, 0, 0, {}, 'Let the next breath come on its own.')]; }
    else if (br === 'roll') { const L = rl => Object.assign({}, lieB, { roll: rl, rollC: 11, arms: { to: [-10, 22, 4], pole: [0, 1, 0.5] } }); A = L(-70); M = L(0); B = L(70); props = rsProp.mat(-90, 120); extra = { view0: 'front' };
      rows = [row('Roll', 3, 0, 0.5, { abs: 0.3, obliques: 0.3 }, 'Roll slowly onto the back, the whole body soft.'), row('Roll', 3, 0.5, 1, { abs: 0.3, obliques: 0.3 }, 'On over onto the other side, spreading the contact; breathe.'), row('Roll back', 3, 1, 0.5, { abs: 0.3, obliques: 0.3 }, 'Back across, smooth and quiet.'), row('Roll back', 3, 0.5, 0, { abs: 0.3, obliques: 0.3 }, 'And over to the first side.')]; }
    else if (br === 'drink' || br === 'shake') { const sat = br === 'shake', b = sat ? seat : Object.assign({}, st, { look: 0 }), hang = { f: 4, a: 10, e: 10 };
      A = Object.assign({}, b, { arms: [{ to: sat ? [24, 70, 12] : [14, 98, 14], pole: [0, -1, 0.3] }, sat ? { to: [26, 66, 16], pole: [0, -1, 0.3] } : hang] }); B = Object.assign({}, b, { look: 18, arms: [{ to: sat ? [12, 124, 6] : [12, 160, 6], pole: [0.3, -1, 0.5] }, sat ? { to: [26, 66, 16], pole: [0, -1, 0.3] } : hang] });
      props = J => { const g = J.arms[0].grip, t = J.s, ax = _rv.norm([-0.7 * t, 1, 0]), r = sat ? 4.4 : 3.4, L = sat ? 18 : 22; return (sat ? rsProp.seat(-14, 18, 50) : []).concat([['cap', [g[0] - ax[0] * 6, g[1] - ax[1] * 6, g[2]], [g[0] + ax[0] * (L - 6), g[1] + ax[1] * (L - 6), g[2]], r, r, sat ? 'p10' : 'swiss']]); };
      rows = [row('Lift', 1.0, 0, 1, { biceps: 0.2 }, sat ? 'Lift the shaker to the mouth.' : 'Lift the bottle to the mouth.'), row('Drink', 2.5, 1, 1, {}, sat ? 'Spread protein over four or five meals a day.' : 'Sip steadily; more on hot days and when you sweat.'), row('Lower', 1.0, 1, 0, {}, 'Lower it again.'), row('Rest', 2.5, 0, 0, {}, sat ? 'A shake is one way to reach the day\'s target, not the only one.' : 'Drink through the day rather than all at once.')]; }
    else if (br === 'cold') { const b = { pelvis: [0, 14], trunk: 94, look: 0, legs: { to: [64, 10, 14], pole: [0, 1, 0.2] }, arms: { to: [22, 58, 32], pole: [0, -1, 0.5] } }; A = Object.assign({}, b, { curl: 0 }); B = Object.assign({}, b, { curl: 0.05 });
      props = [['box', -32, 92, 0, 56, -36, 36, 'steel'], ['box', -30, 90, 50, 51.5, -34, 34, 'swiss']]; extra = { view0: 'three' };
      rows = [row('Breathe in', 4, 0, 1, {}, 'Sat in the ice bath to the chest: breathe in slowly through the nose and resist the gasp.'), row('Pause', 1, 1, 1, {}, 'Stay calm.'), row('Breathe out', 6, 1, 0, {}, 'A long, slow breath out; let the shoulders drop into the cold.'), row('Pause', 1, 0, 0, {}, 'One to three minutes in a cold shower, or five to ten in a bath. Not straight after lifting.')]; }
    else { const b = { pelvis: [-6, 56], trunk: 102, look: -4, legs: { to: [36, RS.ankleY, 14], pole: [0.3, 1, 0.2] }, arms: { to: [26, 64, 16], pole: [0, -1, 0.3] } }; A = Object.assign({}, b, { curl: 0 }); B = Object.assign({}, b, { curl: 0.05 });
      props = [['box', -30, 24, 0, 48, -40, 40, 'wood'], ['box', -40, -32, 0, 160, -40, 40, 'wood']]; extra = { view0: 'side' };
      rows = [row('Breathe in', 4, 0, 1, {}, 'On the sauna bench, leaning back on the wall: breathe in slowly.'), row('Pause', 1, 1, 1, {}, 'Easy.'), row('Breathe out', 6, 1, 0, {}, 'Breathe out slowly and let the heat in.'), row('Pause', 1, 0, 0, {}, 'Fifteen to thirty minutes, two to four times a week; drink afterwards.')]; }
    return Object.assign({ zs: 12, keys: M ? [[0, A], [0.5, M], [1, B]] : [[0, A], [1, B]], equip: 'none', noPath: true, props }, extra, _mSeq(rows, main)); }
  return Object.assign({ zs: 12, keys: [[0, Object.assign({}, body, { arms: arm(0) })], [1, Object.assign({}, body, { arms: arm(1) })]], equip: 'none', noPath: true, seated: up === 'sit', onBall: up === 'kneel',
    props: up === 'kneel' ? (o.ball ? rsProp.swiss([-14, R0, 0], R0) : rsProp.mat(-70, 40)) : up === 'sit' ? (o.ball ? null : rsProp.seat(-14, 18, 50)) : rsProp.mat(-90, 110) },
    _mSeq([['Breathe in', 4, 0, 1, { abs: 0.2 }, 'In through the nose for four. The belly rises into the hands first, then the ribs widen.'],
      ['Hold', 4, 1, 1, {}, 'Hold for four. Shoulders and jaw stay soft.'],
      ['Breathe out', 4, 1, 0, { abs: 0.6 }, 'Out for four, slow and steady, until the ribs come all the way down.'],
      ['Hold', 4, 0, 0, { abs: 0.4 }, 'Hold empty for four before the next breath.']], [0, 2]));
};

/* feat 670 — THE BURN MACHINE: a weighted frame with two cranked handles, spun hand over hand like a speed bag, at
   the chest, with the arms out straight, or overhead. The hands go round opposite each other, one way, for good. */
RS_MOTIONS['burn'] = (eq, o) => {
  const C = o.lvl === 'over' ? [22, 197] : o.lvl === 'ext' ? [52, 136] : [30, 124], r = 6.5, body = _mStand({ zs: 10 }), hand = (a, z) => [C[0] + r * Math.cos(a), C[1] + r * Math.sin(a), z];
  const pole = o.lvl === 'over' ? [-0.3, -0.2, 1] : [0, -1, 0.6];
  const key = s => { const a = Math.PI / 2 - s * 2 * Math.PI; return [s, Object.assign({}, body, { look: o.lvl === 'over' ? -18 : 0, arms: [{ to: hand(a, 9), pole }, { to: hand(a + Math.PI, 9), pole }] })]; };
  return Object.assign({ zs: 10, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', noPath: true, cam: o.lvl === 'over' ? { k: 0.8, dy: 14 } : undefined,
    props: J => { const g = J.arms.map(a => a.grip), out = [['cap', [C[0], C[1], -15], [C[0], C[1], 15], 1.4, 1.4, 'steel'], ['disc', [C[0], C[1], 0], 7.5, 'z', 'iron', 7]];
      g.forEach(q => { const z = q[2] > 0 ? 1 : -1; out.push(['cap', [C[0], C[1], z * 13], [q[0], q[1], z * 13], 1.2, 1.2, 'machine'], ['cap', [q[0], q[1], z * 5], [q[0], q[1], z * 13], 1.5, 1.5, 'pad']); });
      return out; } },
    _mSeq([['Over the top', 0.3, 0, 0.5, { delts: 1, forearms: 0.8, traps: 0.5 }, o.lvl === 'over' ? 'Frame overhead, ribs down: spin the handles hand over hand without letting the arms drift forward.' : o.lvl === 'ext' ? 'Arms straight out in front: the long lever is the point. Spin without letting the frame sink.' : 'Frame at chest height, elbows soft: spin hand over hand, like a speed bag.'],
      ['Round the bottom', 0.3, 0.5, 1, { delts: 1, forearms: 0.8, biceps: 0.4 }, 'Keep the rhythm even; the shoulders burn, the trunk stays still. Breathe.']], [0, 1]));
};

/* feat 671 — WRIST LEVERS: one hand on the mace handle, forearm level, the ball tipped by the wrist alone. The reverse
   lever lowers the ball back toward the face and lifts it upright; pronation and supination tip it side to side. */
RS_MOTIONS['mace-wrist'] = (eq, o) => {
  /* feat 773 — lever: 'front' (the arm hanging by the side, the mace levered from pointing down in front up to eye level
     by the wrist alone) or 'side' (the same out to the side, in the frontal plane). */
  const body = _mStand({ zs: 14 }), side = !!o.rot, L = 50, hangA = !!o.lever, arm = hangA ? { to: [4, 84, 22], pole: [0, -1, 0.3] } : { to: [44, 112, 16], pole: [0, -1, 0.4] };
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: [arm, _mHang] })], [1, Object.assign({}, body, { arms: [arm, _mHang] })]], equip: 'none', noPath: true, zs: 14,
    props: J => { const g = J.arms[0].grip, a = (o.lever ? -35 + 85 * J.s : o.bal ? -7 + 14 * J.s : side ? -40 + 80 * J.s : 90 + 38 * J.s) * Math.PI / 180,   /* bal: the mace balanced upright, swaying a little */
      d = o.lever === 'side' ? [0, Math.sin(a), Math.cos(a)] : o.lever ? [Math.cos(a), Math.sin(a), 0] : side ? [0, Math.cos(a), Math.sin(a)] : [Math.cos(a), Math.sin(a), 0], tip = [g[0] + d[0] * L, g[1] + d[1] * L, g[2] + d[2] * L];
      return [['cap', [g[0] - d[0] * 9, g[1] - d[1] * 9, g[2] - d[2] * 9], tip, 1.6, 1.6, 'steel', 0.3], ['ball', tip, 8, 'iron', 0.3]]; } },
    { start: 'bottom', t: side ? [1.6, 0.4, 1.6, 0.4] : [2.6, 0.4, 1.4, 0.4], m: { forearms: 1, biceps: 0.2 }, lab: o.lever ? ['Lower', 'Ball low', 'Raise', 'Eye level'] : o.bal ? ['Correct', 'Upright', 'Correct', 'Upright'] : side ? ['Tip in', 'Thumb side', 'Tip out', 'Little-finger side'] : ['Lower', 'Ball back', 'Raise', 'Upright'],
      cue: o.lever ? ['Let the ball back down slowly.', o.lever === 'side' ? 'The arm hanging by the side, the mace pointing out sideways, the ball low.' : 'The arm hanging by the side, the mace pointing forward, the ball low.', 'Lever the ball up to eye level with the wrist alone; the arm does not move.', 'Hold it level a moment.']
        : o.bal ? ['Small hand movements bring it back over the hand.', 'The mace stands upright on the hand; eyes on the head of it.', 'Feel it drift and catch it early with the wrist and fingers.', 'Breathe, stay soft; switch hands every set.'] : side ? ['Turn the forearm to tip the ball back the other way, slowly.', 'Elbow at the side, forearm level; only the forearm turns.', 'Tip the ball across, past upright, under control.', 'Pause at the end of the turn; the elbow does not swing out.']
        : ['Lower the ball back toward the face slowly: this eccentric is the point.', 'As far as the wrist allows, ball behind the hand.', 'Lift the ball back up with the wrist alone.', 'Mace upright, forearm still level.'] });
};

/* feat 671 — AROUND THE BODY: the bell passed hand to hand round the waist, one way, for good. */
RS_MOTIONS['around-body'] = (eq, o) => {
  const body = _mStand({ zs: 14 }), R = 23, Y = 92, at = a => [R * Math.cos(a), Y, R * Math.sin(a)];
  const key = s => { const a = -s * 2 * Math.PI, p = at(a), z = p[2], hold = sd => ({ to: [p[0] + 3, Y + 4, sd * (p[2] - sd * 3)], pole: [0, -1, 0.6] }), free = () => ({ to: [6, 88, 26], pole: [0, -1, 0.5] });   // the second arm's targets are mirrored by the rig
    const both = Math.abs(z) < 9; return [s, Object.assign({}, body, { arms: [both || z > 0 ? hold(1) : free(1), both || z < 0 ? hold(-1) : free(-1)] })]; };
  return Object.assign({ zs: 14, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', noPath: true,
    props: J => { const a = -J.s * 2 * Math.PI, p = at(a); return [['ball', [p[0], Y - 4, p[2]], 7.5, 'iron', 0.3], ['cap', [p[0], Y + 4, p[2] - 4], [p[0], Y + 4, p[2] + 4], 1.4, 1.4, 'steel']]; } },
    _mSeq([['Front to back', 0.9, 0, 0.5, { abs: 0.8, obliques: 0.9, delts: 0.5, forearms: 0.5 }, 'Pass the bell from hand to hand in front, then swing it round the side and reach back for it.'],
      ['Back to front', 0.9, 0.5, 1, { abs: 0.8, obliques: 0.9, delts: 0.5, forearms: 0.5 }, 'Hand it over behind the back and bring it round the other side. Hips square, trunk braced: the bell moves, you do not.']], [0, 1]));
};

/* feat 672 — STRETCHES AGAINST SOMETHING. A forearm on a door frame and a step through it; hands on a wall (or on the
   straps) and a hinge until the arms are in line with the back; the back to a wall, arms sliding from a goalpost to a
   Y; the cow-face clasp behind the back. Where a hand rests on something, it stays put and the body moves. */
RS_MOTIONS['wall-stretch'] = (eq, o) => {
  const k = o.kind || 'pec', trx = !!o.trx, st = _mStand({ zs: 11 }); let A, B, props = null, lab, cue, t = [3.0, 2.0, 3.0, 1.0], m = { pecs: 0.5, delts: 0.6 }, extra = {};
  if (k === 'pec') {
    const hand = trx ? { to: [-12, 150, 62], pole: [0, -1, 0.4] } : { to: [-6, 178, 52], pole: [0, -0.3, 1] }, arms = trx ? hand : [hand, _mHang];
    A = Object.assign({}, st, { arms }); B = Object.assign({}, st, { pelvis: [9, RS_HIP - 1], trunk: trx ? 80 : 86, arms });
    if (trx) { extra = { equip: 'band', lineFrom: [-90, 214, 3], lineSplit: true }; props = rsProp.anchor(-90, 214, -1); }
    else props = [['cap', [-8, 0, 58], [-8, 206, 58], 2.6, 2.6, 'wood'], ['cap', [-8, 206, 58], [-8, 206, 150], 2.6, 2.6, 'wood']];
    lab = ['Step back', 'Set', 'Step through', 'Hold'];
    cue = [trx ? 'Ease back toward the anchor and let the straps take the arms in.' : 'Step back out of the doorway to ease the stretch.', trx ? 'Face away from the anchor, a handle in each hand, arms wide.' : 'Forearm on the door frame, elbow at shoulder height.',
      trx ? 'Lean forward and let the arms open wide and back; the chest opens.' : 'Step through the doorway until the chest and front of the shoulder stretch.', 'Hold and breathe; no pain in the front of the shoulder. Try the elbow higher and lower.'];
  } else if (k === 'hinge') {
    const arms = { to: [86, 140, 13], pole: [0, -1, 0.4] };
    A = Object.assign({}, st, { pelvis: [-4, RS_HIP - 1], trunk: 55, look: -10, arms }); B = Object.assign({}, st, { pelvis: [-16, RS_HIP - 3], trunk: 18, look: -20, arms });
    if (trx) { extra = { equip: 'band', lineFrom: [150, 214, 3], lineSplit: true }; props = rsProp.anchor(150, 214, 1); } else props = rsProp.wall(90);
    m = { lats: 0.8, delts: 0.5, traps: 0.3 }; lab = ['Rise', 'Hands set', 'Sink', 'Hold'];
    cue = ['Come up a little to ease off.', trx ? 'Face the anchor, handles overhead, arms straight.' : 'Hands on the wall above head height, arms straight.',
      'Push the hips back and let the chest sink between the arms, back flat.', 'Hold: a long stretch down the lats and the backs of the arms.'];
  } else if (k === 'angel') {
    const W = { to: [-4, 176, 50], pole: [0, -0.3, 1] }, Y = { to: [-4, 197, 36], pole: [0, -0.3, 1] };
    A = Object.assign({}, st, { pelvis: [-1, RS_HIP - 3], arms: W }); B = Object.assign({}, st, { pelvis: [-1, RS_HIP - 3], arms: Y }); props = rsProp.wall(-18); t = [2.4, 0.5, 2.4, 0.5];
    m = { traps: 0.8, delts: 0.6 }; lab = ['Slide down', 'Goalpost', 'Slide up', 'Y'];
    cue = ['Slide the arms back down to the goalpost, pulling the shoulder blades down.', 'Head, upper back and low back on the wall; elbows and wrists touch it too.',
      'Slide the arms up the wall toward a Y without letting the wrists or low back lift off.', 'As high as contact allows. Ribs down.'];
  } else if (k === 'lat') {   // feat 673 — TRX lat stretch: both hands high on the straps, the hips pushed out to the side
    const arms = { to: [40, 186, 4], pole: [0, -1, 0.3] };
    A = Object.assign({}, st, { arms }); B = Object.assign({}, st, { lean: 24, pz: -8, arms }); extra = { equip: 'band', lineFrom: [130, 214, 3], lineSplit: true, cam: { k: 0.82 } }; props = rsProp.anchor(130, 214, 1);
    m = { lats: 0.9, obliques: 0.6 }; lab = ['Return', 'Hands up', 'Hips out', 'Hold'];
    cue = ['Bring the hips back under you.', 'Face the anchor, both handles high, arms straight.', 'Push the hips out to one side and let the side body lengthen into a C.', 'Hold and breathe into the stretched side. Then the other way.'];
  } else if (k === 'twist') {   // feat 673 — TRX thoracic rotation: one hand on the strap, the chest turning open
    A = Object.assign({}, st, { arms: [{ to: [44, 140, 4], pole: [0, -1, 0.4] }, { to: [44, 140, 4], pole: [0, -1, 0.4] }] });
    B = Object.assign({}, st, { twist: 50, arms: [{ to: [44, 140, 4], pole: [0, -1, 0.4] }, { to: [-24, 142, 50], pole: [0, -1, 0.4] }] });
    props = J => rsProp.anchor(130, 150, 1).concat([['cap', J.arms[0].grip, [130, 150, 0], 0.9, 0.9, 'band']]); t = [2.0, 0.5, 2.0, 1.5];
    m = { obliques: 0.8, traps: 0.5, delts: 0.4 }; lab = ['Return', 'Hands together', 'Open', 'Hold'];
    cue = ['Bring the free hand back to the strap.', 'Side-on to the anchor, both hands on one handle, hips square.', 'Sweep the free arm open and turn the chest after it, eyes following the hand.', 'Hold open; the hips stay facing forward. Then the other side.'];
  } else if (k === 'sink') {   // feat 673 — sink: hands on a counter behind, the body lowering away from them
    const arms = { to: [-24, 90, 17], pole: [-1, 0.2, 0.3] }, legs = { to: [14, RS.ankleY, 11], pole: [1, 0.1, 0.3] };
    A = Object.assign({}, st, { pelvis: [1, 92], arms, legs }); B = Object.assign({}, st, { pelvis: [2, 74], trunk: 86, arms, legs }); props = [['box', -44, -26, 0, 87, -34, 34, 'wood']];
    m = { pecs: 0.6, delts: 0.7, biceps: 0.3 }; lab = ['Rise', 'Hands set', 'Sink', 'Hold'];
    cue = ['Stand back up out of the stretch.', 'Hands on a counter behind you at hip height, fingers forward.', 'Bend the knees and let the body sink away from the hands; the chest stays up.', 'Hold where the front of the shoulders opens, without pain.'];
  } else if (k === 'tri') {   // feat 673 — the triceps and lat stretch: a hand behind the neck, the other pulling the elbow
    const arms = l => [{ to: [-8, 166, 3], pole: [0, 1, 0.3] }, { to: [-2, 180, -14 + l], pole: [0.2, -0.6, 0.6] }];
    A = Object.assign({}, st, { arms: arms(0) }); B = Object.assign({}, st, { lean: -8, arms: arms(-2) }); t = [2.0, 3.0, 2.0, 3.0];
    m = { triceps: 0.8, lats: 0.8 }; lab = ['Ease', 'Set', 'Pull', 'Hold'];
    cue = ['Ease the pull off the elbow.', 'One hand down behind the neck, elbow pointing up.', 'The other hand pulls the elbow behind the head; lean a little away from it.', 'Hold: long down the back of the arm and the side. Then the other arm.'];
  } else if (k === 'bully') {   // feat 673 — the bully: the hand behind the back, a band round the front of the shoulder pulling it back
    const both = !!o.both, ext = !!o.ext, hand = d => ({ to: [-17 - d - (ext ? 6 : 0), 104 + d + (ext ? 6 : 0), 4], pole: [-1, 0.1, 0.5] });
    A = Object.assign({}, st, { arms: both ? [hand(0), hand(0)] : [hand(0), _mHang] }); B = Object.assign({}, st, both ? { arms: [hand(6), hand(6)] } : { pelvis: [8, RS_HIP - 1], trunk: 84, arms: [hand(0), _mHang] });
    if (!both) props = J => rsProp.tower(-96, 170, 20).concat([['cap', [J.arms[0].sh[0] + 5, J.arms[0].sh[1] - 2, J.arms[0].sh[2] + 1], [-96, 146, 20], 1.3, 1.3, 'band']].concat(o.triple ? [['cap', J.arms[0].grip, [-96, 60, 20], 1.1, 1.1, 'band']] : []));
    m = { pecs: 0.5, delts: 0.7 }; lab = both ? ['Lower', 'Hands set', 'Lift', 'Hold'] : ['Step back', 'Set', 'Step away', 'Hold'];
    cue = both ? ['Lower the hands back to the low back.', 'Both hands behind the back, backs of the hands on the low back.', 'Ease the elbows forward and the hands away from the back.', 'Hold, shoulders down, chest up.']
      : ['Step back toward the anchor to ease the pull.', 'Hand behind the back, the band round the front of the shoulder, anchored behind you.', 'Step away so the band draws the shoulder back into the socket.', 'Hold and breathe; move the arm a little to find the tight spots.'];
  } else if (k === 'over') {   // feat 673 — banded overhead distraction: the band pulls the hand away, the body hinges under it
    const arms = [{ to: [56, 182, 16], pole: [0, -1, 0.4] }, { to: [30, 88, 18], pole: [0, -1, 0.4] }];
    A = Object.assign({}, st, { trunk: 80, arms }); B = Object.assign({}, st, { pelvis: [-14, RS_HIP - 2], trunk: 40, look: -14, arms });
    props = J => rsProp.tower(100, 196, 16).concat([['cap', J.arms[0].grip, [100, 182, 16], 1.3, 1.3, 'band']]);
    m = { lats: 0.9, delts: 0.6 }; lab = ['Rise', 'Band set', 'Sink', 'Hold'];
    cue = ['Come up to ease the pull.', o.er ? 'Band anchored high, hand through it, palm turned up: the arm turned out.' : 'Band anchored high, hand through it, arm straight.', 'Step back and hinge; let the band pull the arm overhead and out of the socket.', 'Hold, ribs down; move a little to find the tight spots.'];
  } else if (k === 'opener') {   // feat 673 — banded lateral opener: the band pulls the arm out to the side, the body leans away
    const arms = [{ to: [4, 150, 72], pole: [0, -1, 0.2] }, _mHang];
    A = Object.assign({}, st, { arms }); B = Object.assign({}, st, { lean: -10, arms });
    props = J => rsProp.tower(4, 170, 124).concat([['cap', J.arms[0].grip, [4, 150, 124], 1.3, 1.3, 'band']]);
    m = { pecs: 0.7, delts: 0.6 }; lab = ['Return', 'Band set', 'Lean away', 'Hold'];
    cue = ['Come back upright.', 'Band anchored to the side at shoulder height, the arm out straight in it.', 'Lean and turn away so the band pulls the arm wide and back.', 'Hold where the front of the shoulder and chest open.'];
  } else if (k === 'ballwall') {   // feat 675 — a ball pinned between the back and a wall: the arm goes overhead (ribs), or the head tilts away (first rib)
    const first = !!o.first, B0 = { pelvis: [-1, RS_HIP - 3] }, ballC = first ? [-16, 150, 13] : [-15, 128, 10];
    A = Object.assign({}, st, B0, { arms: [{ f: 4, a: 10, e: 6 }, _mHang] }); B = Object.assign({}, st, B0, first ? { hs: -22, arms: [{ f: 4, a: 10, e: 6 }, _mHang] } : { arms: [{ f: 168, a: 10, e: 6 }, _mHang] });
    props = rsProp.wall(-24).concat([['ball', ballC, 3.6, 'pad']]); t = [2.4, 0.8, 2.4, 1.6];
    m = { traps: 0.5, delts: 0.4, lats: 0.4 }; lab = first ? ['Return', 'Ball set', 'Tilt away', 'Hold'] : ['Lower', 'Ball set', 'Reach up', 'Hold'];
    cue = first ? ['Bring the head back upright.', 'A ball at the top of the shoulder blade, just off the base of the neck, pinned against the wall.', 'Tilt the ear away from the ball and breathe; let the rib drop under it.', 'Hold on the tight spot, then move the ball a little.']
      : ['Lower the arm back down slowly.', 'A ball against the wall between the shoulder blade and the spine; lean into it.', 'Take the arm overhead, keeping the ribs down; the ball works the rib as it moves.', 'Pause overhead, breathe, then move the ball an inch.'];
  } else if (k === 'capsule') {   // feat 675 — on the back, a ball under the shoulder blade, the arm reaching up and across
    const legs = { to: [52, RS.ankleY, 14], pole: [0, 1, 0.3] };
    A = { pelvis: [24, 12], trunk: 178, look: 0, legs, arms: [{ to: [-28, 74, 20], pole: [0, 0.2, 1] }, { to: [-6, 4, 26], pole: [0, 1, 0.3] }] };
    B = Object.assign({}, A, { arms: [{ to: [-22, 62, -14], pole: [0, 0.3, 1] }, { to: [-6, 4, 26], pole: [0, 1, 0.3] }] });
    props = rsProp.mat(-90, 80).concat([['ball', [-29, 3.6, 17], 3.6, 'pad']]); t = [2.4, 0.6, 2.4, 1.6];
    m = { delts: 0.6, traps: 0.3 }; lab = ['Return', 'Arm up', 'Across', 'Hold'];
    cue = ['Bring the arm back up to the ceiling.', 'On your back, a ball under the back of the shoulder, the arm reaching straight up.', o.super ? 'Pull the arm across the body, a band or partner drawing it further.' : 'Take the arm across the body, the shoulder heavy on the ball.', 'Hold at the tight spot and breathe; rock a little to work it.'];
  } else if (k === 'rack') {   // feat 675 — the front rack, the elbows lifting toward it
    const arm = el => ({ to: [16, 150, 16], pole: [1, el, 0.2] }); A = Object.assign({}, st, { arms: arm(-0.7) }); B = Object.assign({}, st, { arms: arm(0.7) }); t = [2.0, 0.6, 2.0, 2.0];
    props = J => [['cap', [J.arms[0].grip[0] + 1, J.arms[0].grip[1] + 1, 44], [J.arms[0].grip[0] + 1, J.arms[0].grip[1] + 1, -44], 1.4, 1.4, 'steel']];
    m = { lats: 0.7, triceps: 0.6, forearms: 0.4 }; lab = ['Lower', 'Rack', 'Elbows up', 'Hold'];
    cue = ['Let the elbows drop a little.', 'Bar on the front of the shoulders, fingertips under it.', 'Drive the elbows up and forward; a partner can lift them further.', 'Hold, chest tall, wrists relaxed.'];
  } else if (k === 'scap') {   // feat 675 — organizing the shoulder blades: arms long, palms turning out, blades set
    A = Object.assign({}, st, { arms: { f: 8, a: 6, e: 4 } }); B = Object.assign({}, st, { look: -4, arms: { f: 8, a: 20, e: 4 } }); t = [1.6, 0.8, 1.6, 2.0];
    m = { traps: 0.7, delts: 0.4 }; lab = ['Relax', 'Arms long', 'Set', 'Hold'];
    cue = ['Let the arms relax.', 'Stand tall, arms by the sides.', 'Turn the palms out and screw the shoulders back and down; the chest rises.', 'Hold that set position; it is the start of every press, hang and pull.'];
  } else if (k === 'elbow') {   // feat 673 — the elbow (or wrist) flossed or banded, bending and straightening
    const arm = e => [{ f: 24, a: 8, e }, _mHang]; A = Object.assign({}, st, { arms: o.sh ? [{ f: 4, a: 10, e: 6 }, _mHang] : arm(138) }); B = Object.assign({}, st, { arms: o.sh ? [{ f: 160, a: 12, e: 6 }, _mHang] : arm(4) }); t = [1.6, 0.4, 1.6, 0.4];
    props = J => { const a = J.arms[0], at = o.sh ? _rv.add(a.sh, _rv.mul(_rv.sub(a.el, a.sh), 0.35)) : o.wrist ? a.grip : a.el, dir = _rv.sub(o.wrist || o.sh ? a.el : a.sh, at), u = _rv.mul(dir, 1 / (_rv.len(dir) || 1));
      if (o.dist) return rsProp.tower(a.el[0], 170, 110).concat([['cap', _rv.add(a.el, _rv.mul(u, -4)), [a.el[0], a.el[1], 110], 1.3, 1.3, 'band']]);
      return [-1, 0, 1].map(i => ['cap', _rv.add(at, _rv.mul(u, i * 3 - 1.4)), _rv.add(at, _rv.mul(u, i * 3 + 1.4)), 4.1, 4.1, 'pad']); };
    m = o.wrist ? { forearms: 0.8 } : { biceps: 0.5, triceps: 0.5, forearms: 0.4 }; lab = ['Bend', 'Bent', 'Straighten', 'Straight'];
    cue = o.dist ? ['Bend the elbow back up.', 'Band round the forearm just below the elbow, anchored to the side, pulling the joint open.', 'Straighten the arm fully against the pull.', 'Hold the end range, then bend again.']
      : o.sh ? ['Lower the arm back to the side.', 'A partner wraps the floss band round the top of the arm and shoulder, firm, not numb.', 'Take the arm forward and overhead, then round; move through every direction.', 'Two minutes at most, then off.']
      : [o.wrist ? 'Curl the wrist and fingers back.' : 'Bend the elbow fully.', o.wrist ? 'Floss band wrapped round the wrist, firm, not numb.' : 'Floss band wrapped round the elbow, firm, not numb.', o.wrist ? 'Take the wrist through extension and rotation.' : 'Straighten all the way; then turn the hand both ways.', 'Two minutes at most, then off. Colour comes back fast.'];
  } else {   // cow-face arms: one hand down behind the neck, the other up the back, reaching for each other
    const pose = g => [{ to: [-11, 156 - g, 5], pole: [0.1, 1, 0.3] }, { to: [-12, 128 + g, -1], pole: [0, -1, 0.3] }];
    A = Object.assign({}, st, { arms: pose(0) }); B = Object.assign({}, st, { arms: pose(6) }); t = [2.0, 3.0, 2.0, 3.0];
    m = { triceps: 0.6, delts: 0.6, lats: 0.4 }; lab = ['Ease', 'Reach', 'Clasp', 'Hold'];
    cue = ['Ease the hands apart a little and breathe.', 'Top elbow pointing up, the hand down behind the neck; the other hand up the back.', 'Walk the fingers toward each other; clasp, or hold a towel between them.', 'Hold, head tall, elbow not pushing the head forward. Then the other side.'];
  }
  return _mSpec(Object.assign({ keys: [[0, A], [1, B]], equip: 'none', noPath: true, zs: 11, props }, extra), { start: 'bottom', t, m, lab, cue });
};

/* feat 672 — HIP CIRCLES (CARs): on one leg, a hand on a post, the knee drawn up, out, round behind and down. */
RS_MOTIONS['hip-car'] = (eq, o) => {
  const st = _mStand({ zs: 10 }), P = [[0, 7, 10, [1, 0.1, 0.3]], [42, 52, 12, [1, 0.3, 0.2]], [8, 54, 52, [0.3, 0.2, 1]], [-34, 64, 22, [0, -0.5, 1]], [0, 7, 10, [1, 0.1, 0.3]]];
  const at = s => { const f = s * 4, i = Math.min(3, Math.floor(f)), u = f - i, a = P[i], b = P[i + 1], l = (x, y) => x + (y - x) * u; return { to: [l(a[0], b[0]), l(a[1], b[1]), l(a[2], b[2])], pole: [l(a[3][0], b[3][0]), l(a[3][1], b[3][1]), l(a[3][2], b[3][2])] }; };
  const key = s => [s, Object.assign({}, st, { legs: [at(s), { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.35] }], arms: [{ f: 4, a: 14, e: 70 }, { to: [12, 112, 46], pole: [0, -1, 0.4] }] })];
  return Object.assign({ zs: 10, keys: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1].map(key), equip: 'none', noPath: true, props: rsProp.tower(14, 120, -52) },
    _mSeq([['Up and out', 2.4, 0, 0.5, { glutes: 0.7, quads: 0.5, adductors: 0.4 }, 'Draw the knee up in front, then open it out to the side as far as it goes; the pelvis stays level.'],
      ['Round and down', 2.4, 0.5, 1, { glutes: 0.9, hams: 0.4 }, 'Take the knee round behind you and lower it. Slow: make the biggest circle the hip owns. Then reverse, and the other leg.']], [0, 1]));
};

/* feat 674 — TAI CHI: soft knees, the weight sinking and shifting, the arms moving with the waist. Commencement floats
   the arms up and sinks; cloud hands turns the waist side to side, the hands passing high and low; grasp the sparrow's
   tail rocks back and pushes forward from a bow stance. */
RS_MOTIONS['taichi'] = (eq, o) => {
  const f = o.form || 'start', wide = { to: [0, RS.ankleY, 20], pole: [1, 0.15, 0.4] }; let A, B, lab, cue, t = [3.0, 0.6, 3.0, 0.6], m = { quads: 0.5, glutes: 0.3, delts: 0.3 };
  if (f === 'cloud') {
    const hi = { to: [46, 150, 10], pole: [0, -1, 0.5] }, lo = { to: [38, 104, 10], pole: [0, -1, 0.5] };
    A = { pelvis: [-1, 88], trunk: 88, twist: 28, legs: wide, arms: [hi, lo] }; B = { pelvis: [-1, 88], trunk: 88, twist: -28, legs: wide, arms: [lo, hi] }; m = { obliques: 0.6, quads: 0.5, delts: 0.4 };
    lab = ['Turn back', 'Left', 'Turn', 'Right']; cue = ['Turn the waist back the other way; the hands swap, top to bottom.', 'Knees soft, weight even, the upper hand at face height.', 'Turn from the waist; the arms ride on it like clouds passing.', 'The eyes follow the upper hand. Slow, even, breathing.'];
  } else if (f === 'push') {
    const legs = [{ to: [30, RS.ankleY, 12], pole: [1, 0.15, 0.3] }, { to: [-30, RS.ankleY, 12], pole: [1, 0.15, 0.3], fdir: -30 }];
    A = { pelvis: [-8, 84], trunk: 92, legs, arms: { to: [34, 126, 14], pole: [0, -1, 0.5] } }; B = { pelvis: [8, 84], trunk: 86, legs, arms: { to: [68, 130, 14], pole: [0, -1, 0.5] } };
    lab = ['Sit back', 'Back', 'Push', 'Forward']; cue = ['Shift the weight back into the rear leg; the hands draw in toward the chest.', 'Sit into the back leg, the front knee soft.', 'Shift forward into a bow stance and push the hands out at chest height.', 'Front knee over the foot, back leg long; the push comes from the legs.'];
  } else {
    A = { pelvis: [-1, 93], trunk: 88, legs: wide, arms: { to: [22, 88, 18], pole: [0, -1, 0.4] } }; B = { pelvis: [-1, 86], trunk: 88, legs: wide, arms: { to: [60, 136, 18], pole: [0, -1, 0.4] } };
    lab = ['Sink', 'Hands low', 'Float up', 'Shoulder height']; cue = ['Press the hands down as the knees bend and the weight sinks.', 'Feet shoulder-width, knees soft, arms hanging.', 'Let the arms float up in front, wrists leading, to shoulder height.', 'Shoulders down, elbows soft. Breathe in as they rise, out as they sink.'];
  }
  return _mSpec({ keys: [[0, A], [1, B]], equip: 'none', noPath: true, zs: 20 }, { start: 'bottom', t, m, lab, cue });
};

/* feat 679 — THE JUMP ROPE. The rope sweeps over the head and under the feet from the hands at the hips; the feet
   leave the floor just as it passes under them. Turned by the wrists, a small bounce on the balls of the feet. Options:
   alt (the boxer skip, one foot then the other), single (one leg), double (two turns a jump), cross (criss-cross). */
RS_MOTIONS['rope'] = (eq, o) => {
  const turns = o.double || o.lat || o.fb || o.swing ? 2 : 1, st = _mStand({ zs: 10 }), HY = 96, HX = 10, ZH = 24, R = 30;   // feat 759 — two turns to a loop when it alternates
  const lift = s => { const th = 2 * Math.PI * turns * s; return (o.double ? 9 : 5) * Math.max(0, -Math.cos(o.double ? Math.PI * 2 * s : th)); };
  /* feat 759 — lat / fb: a hop a few centimetres to one side and back, or forward and back, each turn. swing: no jump, the
     hands together swinging the rope round at one side and then the other. heavy: a thick rope. cordless: weighted balls
     on short cords, no rope. */
  const key = s => { const th = 2 * Math.PI * turns * s, h = o.swing ? 0 : lift(s), w = o.swing ? 9 : 3, sideZ = o.swing ? (Math.sin(Math.PI * 2 * s) >= 0 ? 1 : -1) : 0, hand = sd => ({ to: [HX + 4 + w * Math.sin(th), HY + 6 + h + w * Math.cos(th), o.swing ? 4 + sideZ * sd * 3 : (o.cross && Math.cos(th) > 0.5 ? -8 : ZH)], pole: [0, -1, 0.5] });
    const dz = o.lat ? 7 * Math.cos(Math.PI * 2 * s) : 0, dx = o.fb ? 7 * Math.cos(Math.PI * 2 * s) : 0;
    const up = o.single ? [{ to: [0, RS.ankleY + h, 10], pole: [1, 0.1, 0.35] }, { to: [-14, 46 + h, 10], pole: [1, 0.2, 0.3] }]
      : o.alt ? [{ to: [0, RS.ankleY + h, 10], pole: [1, 0.1, 0.35] }, { to: [2, RS.ankleY + h + 6 * Math.max(0, Math.sin(th)), 10], pole: [1, 0.1, 0.35] }]
      : [{ to: [dx, RS.ankleY + h, 10 + dz], pole: [1, 0.1, 0.35] }, { to: [dx, RS.ankleY + h, 10 - dz], pole: [1, 0.1, 0.35] }];
    return [s, Object.assign({}, st, { pelvis: [-1 + dx, RS_HIP - 2 + h], pz: dz, legs: up, arms: o.swing ? [hand(1), hand(-1)].map((a, i) => Object.assign({}, a, { to: [a.to[0], a.to[1], i ? 4 - sideZ * 3 : 4 + sideZ * 3] })) : [hand(1), hand(-1)] })]; };
  const N = o.double ? 16 : 8;
  return Object.assign({ zs: 10, keys: Array.from({ length: N + 1 }, (_, i) => key(i / N)), equip: 'none', noPath: true, cam: { k: 0.82 },
    props: J => { const th = 2 * Math.PI * turns * J.s, a = J.arms[0].grip, b = J.arms[1].grip, pts = [];
      if (o.cordless) return [a, b].reduce((r, g) => { const e = [g[0] + 13 * Math.sin(th), g[1] - 13 * Math.cos(th), g[2]]; return r.concat([['cap', [g[0], g[1] - 4, g[2]], [g[0], g[1] + 5, g[2]], 1.3, 1.3, 'pad'], ['cap', g, e, 0.5, 0.5, 'cable'], ['ball', e, 2.6, 'iron']]); }, []);
      if (o.swing) { const sd = Math.sin(Math.PI * 2 * J.s) >= 0 ? 1 : -1, c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], q = [c[0] + 70 * Math.sin(th), c[1] - 70 * Math.cos(th), sd * 50];
        const L = Math.hypot(q[0] - c[0], q[1] - c[1]), dr = [(q[0] - c[0]) / L, (q[1] - c[1]) / L], pp = [-dr[1], dr[0]], m2 = [(c[0] + q[0]) / 2, (c[1] + q[1]) / 2];   /* the loop: an ellipse from the hands out to the far side of its circle */
        for (let i = 0; i <= 14; i++) { const ph = Math.PI + 2 * Math.PI * i / 14, ca = Math.cos(ph), sa = Math.sin(ph); pts.push([m2[0] + dr[0] * ca * L / 2 + pp[0] * sa * L / 5, Math.max(1, m2[1] + dr[1] * ca * L / 2 + pp[1] * sa * L / 5), c[2] + (sd * 50 - c[2]) * (1 + ca) / 2]); }
        return pts.slice(1).map((p2, i) => ['cap', pts[i], p2, 0.6, 0.6, 'cable', 0.3]).concat([a, b].map(g => ['cap', [g[0], g[1] - 4, g[2]], [g[0], g[1] + 5, g[2]], 1.3, 1.3, 'pad'])); }
      const mid = [HX + R * Math.sin(th) * 1.3, HY + (HY - 2) * Math.cos(th), 0], rr = o.heavy ? 1.5 : 0.6;
      for (let i = 0; i <= 12; i++) { const u = i / 12, e = Math.sqrt(Math.sin(Math.PI * u)), base = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; pts.push([base[0] + (mid[0] - (a[0] + b[0]) / 2) * e, Math.max(0.6, base[1] + (mid[1] - (a[1] + b[1]) / 2) * e), base[2]]); }
      return pts.slice(1).map((q, i) => ['cap', pts[i], q, rr, rr, o.heavy ? 'iron' : 'cable', 0.3]).concat([a, b].map(g => ['cap', [g[0], g[1] - 4, g[2]], [g[0], g[1] + 5, g[2]], 1.3, 1.3, 'pad'])); } },
    _mSeq([['Jump', 0.22 * turns * (o.heavy ? 1.6 : o.fast ? 0.7 : 1), 0, 0.5, { calves: 1, quads: 0.4, delts: 0.3, forearms: 0.5 }, o.double ? 'A slightly higher bounce; the wrists whip the rope round twice before you land.' : o.alt ? 'Skip from foot to foot like a boxer, landing light on the balls of the feet.' : o.single ? 'Hop on one foot, the other knee up; small, quick, quiet hops.' : 'A small bounce on the balls of the feet as the rope passes under them.'],
      ['Turn', 0.22 * turns * (o.heavy ? 1.6 : o.fast ? 0.7 : 1), 0.5, 1, o.heavy ? { calves: 0.8, forearms: 1, delts: 0.8 } : { calves: 0.8, forearms: 0.6, delts: 0.3 }, o.swing ? 'Hands together, swing the rope round at one side, then the other: no jump.' : o.lat ? 'Hop a few centimetres to one side and back each turn.' : o.fb ? 'Hop a little forward, then back, each turn.' : 'Elbows in by the ribs, hands at the hips: the wrists turn the rope, not the arms.']], [0, 1]));
};

/* feat 681 — ONE LEG. The pistol (the free leg straight out in front), the box pistol (sitting back to a box), the
   shrimp (the free foot held behind, the back knee kissing the floor), the skater (the free leg behind, the body leaning
   over), and the single-leg wall sit. The standing foot stays planted; the other leg never touches down. */
RS_MOTIONS['pistol'] = (eq, o) => {
  const k = o.kind || 'pistol', stand = { to: [0, RS.ankleY, 10], pole: [1, 0.15, 0.3] }, hands = o.trx ? { to: [42, 122, 16], pole: [0, -1, 0.4] } : { to: [46, 118, 14], pole: [0, -1, 0.4] };
  let A, B, props = null, lab = ['Stand', 'Top', 'Lower', 'Bottom'], t = [1.4, 0.4, 2.2, 0.5], cue;
  if (k === 'shrimp') {
    A = { pelvis: [-2, RS_HIP - 2], trunk: 86, legs: [stand, { f: -8, a: 4, k: 100 }], arms: [hands, { f: -34, a: 10, e: 12 }] };
    B = { pelvis: [-8, 50], trunk: 62, legs: [{ to: [0, RS.ankleY, 10], pole: [1, 0.3, 0.3] }, { f: 4, a: 4, k: 118 }], arms: [hands, { f: -40, a: 10, e: 14 }] };
    cue = ['Drive up through the standing foot, still holding the back foot.', 'On one leg, the other foot held behind you in the hand.', 'Bend the standing knee and lower until the back knee touches the floor.', 'Back knee just kisses the floor; chest leans over the front foot.'];
  } else if (k === 'skater') {
    A = { pelvis: [-2, RS_HIP - 2], trunk: 86, legs: [stand, { f: -10, a: 4, k: 70 }], arms: hands };
    B = { pelvis: [-12, 58], trunk: 50, legs: [{ to: [0, RS.ankleY, 10], pole: [1, 0.3, 0.3] }, { f: -6, a: 4, k: 96 }], arms: { to: [52, 86, 14], pole: [0, -1, 0.4] } };
    cue = ['Stand back up tall on the one leg.', 'On one leg, the other knee bent and the foot behind you.', 'Lean the chest forward and lower until the back knee nearly reaches the floor.', 'Hover the back knee just above the floor, arms reaching forward.'];
  } else if (k === 'wall') {
    const W = { pelvis: [-18, 52], trunk: 92, legs: [{ to: [26, RS.ankleY, 10], pole: [1, 0.3, 0.3] }, { f: 88, a: 4, k: 4 }], arms: { to: [4, 92, 24], pole: [0, -1, 0.3] } };
    A = W; B = Object.assign({}, W, { pelvis: [-18, 51] }); props = rsProp.wall(-36); t = [1.0, 0.5, 1.0, 20]; lab = ['Release', 'Set', 'Sit', 'Hold'];
    cue = ['Put the free foot down and stand up the wall.', 'Back flat on the wall, the standing knee over the ankle at a right angle.', 'Lift the other leg straight out in front.', 'Hold, thigh level, the knee over the toes; breathe.'];
  } else {   // the pistol, and the box pistol
    const box = k === 'box';
    A = { pelvis: [-2, RS_HIP - 2], trunk: 88, legs: [stand, { f: 40, a: 4, k: 10 }], arms: hands };
    B = { pelvis: box ? [-22, 56] : [-16, 40], trunk: box ? 66 : 62, legs: [{ to: [0, RS.ankleY, 10], pole: [1, 0.3, 0.3] }, { f: box ? 104 : 110, a: 4, k: 4 }], arms: { to: [56, 92, 14], pole: [0, -1, 0.4] } };
    if (box) props = [['box', -40, -4, 0, 46, -22, 22, 'wood']];
    cue = ['Drive up through the whole standing foot; the free leg stays off the floor.', 'Balanced on one leg, the other a little in front, arms reaching forward.', box ? 'Sit back and down under control until you touch the box.' : 'Sit down on the one leg, the free leg lifting straight out in front.', box ? 'Touch the box without resting on it, then stand.' : 'All the way down, the heel flat and the free leg level, chest tall.'];
  }
  return _mSpec({ keys: [[0, A], [1, B]], equip: o.trx ? 'none' : 'none', track: 'hip', props }, { start: 'bottom', t, m: { quads: 1, glutes: 0.9, adductors: 0.5, abs: 0.5, calves: 0.4 }, lab, cue });
};

/* feat 682 — BODY POSITIONS the other movements could not take: kneeling tall and leaning back from the knees (the
   reverse nordic), face up on heels and hands (the reverse plank), face up on hands and feet with the knees bent (the
   crab walk), the full back bridge on the hands (the wheel), the bench dip, and the pigeon. */
RS_MOTIONS['floor-pose'] = (eq, o) => {
  const k = o.kind || 'revnordic'; let A, B, props = rsProp.mat(-100, 110), lab, cue, t = [2.4, 0.5, 1.6, 0.8], m = { quads: 0.6, abs: 0.5 }, track = 'hip', extra = {};
  if (k === 'revnordic') {   // tall kneeling, the body one straight line from the knees, leaning back
    const legs = { to: [-44, RS.ankleY, 9], pole: [1, -0.5, 0], fdir: 180 };   // the shins flat behind; the knee stays where the hip and ankle put it, on the floor
    A = { pelvis: [0, 49], trunk: 90, legs, arms: { f: 10, a: 12, e: 8 } };
    B = { pelvis: [-26, 41], trunk: 128, look: 22, legs, arms: { f: 40, a: 12, e: 8 } };
    m = { quads: 1, abs: 0.6 }; lab = ['Rise', 'Tall kneel', 'Lean back', 'Bottom'];
    cue = ['Pull back up to tall kneeling with the quads; the hips stay forward.', 'Kneeling tall, knees hip-width, one straight line from knee to head.', 'Lean back from the knees, hips staying open: the line does not bend at the hips.', 'As far as you control, then come back up.'];
  } else if (k === 'revplank') {   // face up, heels and hands, one straight line
    const line = (deg) => { const r = deg * Math.PI / 180, L = RS.thigh + RS.shank; return [58 - Math.cos(r) * L, RS.ankleY + Math.sin(r) * L]; };
    A = { pelvis: line(20), trunk: 154, look: -30, legs: { to: [58, RS.ankleY, 10], pole: [0, 1, 0.2] }, arms: { to: [-62, 3, 22], pole: [1, 0.2, 0.2] } };
    B = Object.assign({}, A, { pelvis: line(26) }); t = [1.0, 0.5, 1.0, 20];
    m = { glutes: 0.8, hams: 0.6, delts: 0.6, triceps: 0.5, erectors: 0.6 }; lab = ['Lower', 'Set', 'Lift', 'Hold'];
    cue = ['Lower the hips to the floor.', 'Sit with legs long, hands behind the hips, fingers toward the feet.', 'Push the hips up until heels, hips and shoulders make one straight line.', 'Hold: glutes tight, chest open, the head in line.'];
  } else if (k === 'crab') {   // the tabletop walk: face up on hands and feet, knees bent, hips up
    const leg = (x) => ({ to: [x, RS.ankleY, 14], pole: [0, 1, 0.3] }), arm = (x) => ({ to: [x, 3, 22], pole: [-1, 0.3, 0.2] });
    A = { pelvis: [8, 56], trunk: 170, look: 0, legs: [leg(48), leg(40)], arms: [arm(-52), arm(-44)] }; B = { pelvis: [16, 56], trunk: 170, look: 0, legs: [leg(48), leg(58)], arms: [arm(-36), arm(-44)] };
    t = [0.6, 0.1, 0.6, 0.1]; m = { triceps: 0.7, delts: 0.6, glutes: 0.6, hams: 0.5, abs: 0.5 }; lab = ['Step', 'Set', 'Step', 'Walk'];
    cue = ['Move the other hand and foot.', 'Face up on hands and feet, hips lifted level with the knees.', 'Step one hand and the opposite foot forward together.', 'Hips stay up the whole time; small, even steps.'];
  } else if (k === 'wheel') {   // the full back bridge: hands by the ears, feet flat, the hips pushed to the ceiling
    A = { pelvis: [12, 66], trunk: 218, curl: -0.3, look: 40, legs: { to: [44, RS.ankleY, 14], pole: [0, 1, 0.2] }, arms: { to: [-44, 3, 20], pole: [1, 0.3, 0.2] } };
    B = Object.assign({}, A, { pelvis: [12, 84], trunk: 226, curl: -0.45 }); t = [1.4, 0.5, 1.4, 15];
    m = { erectors: 0.9, glutes: 0.8, delts: 0.7, triceps: 0.6, quads: 0.5 }; lab = ['Lower', 'Set', 'Push up', 'Hold'];
    cue = ['Tuck the chin and lower to the floor, head first.', 'On your back, feet flat, hands by the ears, fingers toward the feet.', 'Press the floor away: hips to the ceiling, arms straightening.', 'Hold the arch, pushing the chest toward the wall behind you.'];
  } else if (k === 'benchdip') {   // hands behind on a bench, feet out in front
    const arms = { to: [-30, 46, 17], pole: [-1, 0.2, 0.2] }, legs = { to: [52, RS.ankleY, 12], pole: [0, 1, 0.3] };
    A = { pelvis: [-12, 60], trunk: 90, legs, arms }; B = { pelvis: [-12, 36], trunk: 88, legs, arms }; props = rsProp.bench(-80, -24, 46);
    m = { triceps: 1, delts: 0.6, pecs: 0.5 }; lab = ['Lower', 'Bottom', 'Press', 'Top'];
    cue = ['Bend the elbows straight back and lower the hips close to the bench.', 'Upper arms about level; shoulders down, not hunched.', 'Press back up through the palms.', 'Arms straight, hips just in front of the bench.'];
  } else if (k === 'sptwist' || k === 'fig4' || k === 'squeeze') {   // feat 696 — on the back: knees dropping to one side (the spinal twist), an ankle over the other knee pulled in (figure-4), a ball squeezed between the knees
    const base = { pelvis: [22, 11], trunk: 178, look: 0 }, foot = (x, z) => ({ to: [x, RS.ankleY, z], pole: [0, 1, 0.2] });
    if (k === 'sptwist') { A = Object.assign({}, base, { legs: [{ to: [52, 9, 12], pole: [0, 1, 0.2] }, { to: [52, 9, 12], pole: [0, 1, 0.2] }], arms: { to: [-32, 3, 64], pole: [0, 1, 0.2] } });
      B = Object.assign({}, base, { legs: [{ to: [50, 7, 44], pole: [0, 0.4, 1] }, { to: [50, 7, -20], pole: [0, 0.4, 1] }], arms: { to: [-32, 3, 64], pole: [0, 1, 0.2] }, look: 0 }); lab = ['Return', 'Knees up', 'Drop', 'Hold']; t = [2.4, 1.0, 2.4, 4.0];
      m = { obliques: 0.6, glutes: 0.3 }; cue = ['Bring the knees back up to the middle.', 'On the back, knees bent, arms out wide on the floor.', 'Let both knees fall to one side, the shoulders staying down.', 'Breathe and let the low back unwind. Then the other side.']; }
    else if (k === 'fig4') { A = Object.assign({}, base, { legs: [{ to: [40, 46, -8], pole: [0, 1, 1] }, foot(56, 12)], arms: { to: [16, 3, 26], pole: [0, 1, 0.2] } });
      B = Object.assign({}, base, { legs: [{ to: [30, 66, -8], pole: [0, 1, 1] }, { to: [26, 62, 12], pole: [0, 1, 0.2] }], arms: { to: [14, 50, 6], pole: [0, -1, 0.5] } }); lab = ['Ease', 'Ankle across', 'Pull in', 'Hold']; t = [2.0, 1.0, 2.0, 4.0];
      m = { glutes: 0.6 }; cue = ['Let the foot back down.', 'On the back, one ankle crossed over the other knee.', 'Lift the bottom foot and pull that thigh toward the chest.', 'Hold: the stretch is deep in the crossed-leg hip. Then switch.']; }
    else { const lg = foot(50, 7); A = Object.assign({}, base, { legs: lg, arms: { to: [16, 3, 26], pole: [0, 1, 0.2] } }); B = Object.assign({}, base, { legs: foot(50, 6), arms: { to: [16, 3, 26], pole: [0, 1, 0.2] } }); t = [1.0, 0.5, 1.0, 5.0];
      props = rsProp.mat(-90, 110).concat([['ball', [40, 46, 0], 7, 'swiss']]); m = { adductors: 1, abs: 0.4 }; lab = ['Relax', 'Set', 'Squeeze', 'Hold'];
      cue = ['Ease the squeeze off.', 'On the back, knees bent, a small ball between the knees.', 'Squeeze the ball with the knees, the low back flat.', 'Hold the squeeze and breathe.']; }
  } else if (k === 'armbar') {   // feat 696 — the kettlebell armbar: on the back, the bell pressed straight up, rolling onto the side with the arm locked
    const arm = { to: [-30, 74, 22], pole: [0, 0.2, 1] };
    A = { pelvis: [22, 12], trunk: 178, look: 0, legs: [{ to: [52, RS.ankleY, 12], pole: [0, 1, 0.2] }, { to: [70, RS.ankleY, 12], pole: [0, 1, 0.2] }], arms: [arm, { to: [-58, 3, 44], pole: [0, 1, 0.2] }] };
    B = Object.assign({}, A, { lean: 18, legs: [{ to: [48, 10, -14], pole: [0, 1, 0.8] }, { to: [72, RS.ankleY, 12], pole: [0, 1, 0.2] }] });   // the bent leg crosses over and the hips turn; the arm stays locked straight up t = [2.4, 1.0, 2.4, 3.0];
    extra = { equip: 'kettlebell', kbUp: true, uni: true, load: 12 }; m = { delts: 0.7, obliques: 0.5, traps: 0.4 }; lab = ['Roll back', 'Bell up', 'Roll over', 'Hold'];
    cue = ['Roll back onto the back, the bell still locked out.', 'On the back, the bell pressed straight up, eyes on it.', 'Cross the leg over and roll onto the side; the arm stays vertical.', 'Hold, the shoulder packed down. Then roll back.'];
  } else if (k === 'headstand') {   // feat 698 — the tripod headstand: head and hands on the floor in a triangle, the hips stacked, the legs going up
    const arms = { to: [22, 3, 20], pole: [-1, 0.4, 0.3] };
    A = { pelvis: [0, 74], trunk: -90, look: 0, arms, legs: { f: 150, a: 4, k: 120 } }; B = Object.assign({}, A, { pelvis: [0, 75], legs: { f: 178, a: 4, k: 4 } }); t = [1.4, 0.6, 1.4, 15];
    m = { delts: 0.8, abs: 0.8, triceps: 0.5, traps: 0.5 }; lab = ['Tuck', 'Stacked', 'Extend', 'Hold']; extra = { cam: { k: 0.8 } };
    cue = ['Bend the knees back down toward the chest.', 'Head and hands on the floor in a triangle, the hips stacked over the head.', 'Lift the legs straight up slowly.', 'Hold, pressing the hands into the floor so the neck takes little weight.'];
  } else if (k === 'romanside') {   // feat 698 — the Roman chair side bend: on the side across the pad, feet hooked, bending the trunk down and up
    const c = 84, legs = { to: [90, c - 4, 6], pole: [0, 1, 0] };
    A = { pelvis: [6, c], trunk: 178, lean: -24, roll: 90, rollC: c, look: 0, legs, arms: { f: 150, a: 10, e: 120 } }; B = Object.assign({}, A, { lean: 26 });   // on the side the bend is a lean (the roll turns it upright) t = [1.8, 0.4, 1.2, 0.6];
    props = [['box', -14, 24, c - 22, c - 10, -18, 18, 'pad'], ['cap', [4, 0, 0], [4, c - 22, 0], 3, 3, 'machine'], ['cap', [90, c - 10, -14], [90, c - 10, 14], 3.5, 3.5, 'pad'], ['cap', [90, 0, 0], [90, c - 14, 0], 3, 3, 'machine']];
    m = { obliques: 1, erectors: 0.4 }; lab = ['Lower', 'Bottom', 'Raise', 'Top'];
    cue = ['Lower the trunk sideways toward the floor, slowly.', 'On the side across the pad, the feet hooked, the hip on the pad.', 'Raise the trunk sideways as high as it goes with the obliques.', 'Pause at the top; no twisting.'];
  } else if (k === '9090') {   // feat 693 — 90/90: sat, the front shin across in front and the back shin out to the side, both knees bent at right angles; then folding forward
    const legs = [{ to: [12, 5, -18], pole: [1, 0.2, 1] }, { to: [-26, 5, 42], pole: [0.4, 0.2, -1] }];
    A = { pelvis: [-2, 16], trunk: 90, legs, arms: { to: [20, 3, 30], pole: [0, -1, 0.4] } }; B = { pelvis: [-2, 15], trunk: 46, look: 10, legs, arms: { to: [52, 3, 14], pole: [0, -1, 0.4] } }; t = [3.0, 2.0, 3.0, 4.0];
    m = { glutes: 0.6, adductors: 0.4 }; lab = ['Rise', 'Tall', 'Fold', 'Hold'];
    cue = ['Lift the chest back up.', 'Sit tall: front shin across in front, back shin out to the side, both knees at right angles.', 'Fold forward over the front shin with a long spine.', 'Hold and breathe into the hip, then switch sides.'];
  } else {   // the pigeon: the front shin folded across, the back leg long behind, then folding forward
    const legs = [{ to: [19, 8, -8], pole: [0.5, -0.1, 1] }, { to: [-85, 7, 10], pole: [0, -1, 0.1], fdir: 180 }];   /* feat 763 — the front knee out on the floor, the shin across; the back leg long enough that its knee is not in the floor */
    A = { pelvis: [2, 20], trunk: 70, legs, arms: { to: [24, 3, 24], pole: [0, -1, 0.4] } }; B = { pelvis: [2, 18], trunk: 34, look: 10, legs, arms: { to: [70, 3, 18], pole: [0, -1, 0.4] } }; t = [3.0, 2.0, 3.0, 4.0];
    m = { glutes: 0.6, adductors: 0.3 }; lab = ['Rise', 'Upright', 'Fold', 'Hold'];
    cue = ['Walk the hands back and lift the chest.', 'Front shin across the mat, back leg long behind, hips square.', 'Walk the hands forward and fold over the front shin.', 'Breathe into the outside of the front hip. Then the other side.'];
  }
  return _mSpec(Object.assign({ keys: [[0, A], [1, B]], equip: 'none', track, noPath: k === 'crab' ? false : true, props }, extra), { start: 'bottom', t, m, lab, cue });
};

/* feat 683 — SHOULDER ROTATION, standing: the elbow pinned at the side bent to a right angle, the forearm sweeping out
   (external) or in across the belly (internal), the cable or band from the other side or the same side. */
RS_MOTIONS['shoulder-rot'] = (eq, o) => {
  const inn = !!o.internal, R = Math.PI / 180, el = [1, 113, 23], hand = d => [el[0] + 32 * Math.cos(d * R), el[1] + 1, el[2] + 32 * Math.sin(d * R)], st = _mStand({ zs: 11 });
  const a0 = inn ? 60 : -40, a1 = inn ? -40 : 64, arm = d => [{ to: hand(d), pole: [-0.2, -1, 0.1] }, _mHang], pz = inn ? 110 : -100;
  return _mSpec({ keys: [[0, Object.assign({}, st, { arms: arm(a0) })], [1, Object.assign({}, st, { arms: arm(a1) })]], equip: 'none', noPath: true, zs: 11,
    props: J => rsProp.tower(4, 150, pz).concat([['cap', J.arms[0].grip, [4, 114, pz], eq === 'band' ? 1.1 : 0.5, eq === 'band' ? 1.1 : 0.5, eq === 'band' ? 'band' : 'cable', 0.3]]) },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.6], m: { delts: 0.8, traps: 0.3 }, lab: ['Return', 'Start', inn ? 'Rotate in' : 'Rotate out', 'Hold'],
      cue: ['Let the forearm come back slowly; the elbow never leaves the side.', 'Side-on to the pulley, elbow at the side bent to a right angle, a towel between the elbow and the ribs.',
        inn ? 'Turn the forearm in across the belly, like closing a door.' : 'Turn the forearm out away from the belly, like opening a door.', 'Pause at the end of the turn; the wrist stays straight.'] });
};

/* feat 684 — RELEASES ON THE RIGHT PART: a lacrosse ball under the chest (face down, the arm sweeping), a soft ball under
   the belly, a ball under the sole of the foot (standing, rolling heel to toe), and the forearms on two balls (kneeling). */
RS_MOTIONS['release'] = (eq, o) => {
  const k = o.at || 'pec'; let A, B, props, lab = ['Roll', 'Find it', 'Work', 'Breathe'], cue, t = [2.4, 1.0, 2.4, 1.0];
  if (k === 'gun') {   // feat 691 — the massage gun: seated, the gun swept slowly along the top of the thigh
    const legs = { to: [42, RS.ankleY, 14], pole: [0.3, 1, 0.2] }, hand = x => [{ to: [x, 66, 14], pole: [0, -1, 0.6] }, { f: 0, a: 10, e: 30 }];
    A = { pelvis: [-2, 56], trunk: 84, look: 30, legs, arms: hand(14) }; B = Object.assign({}, A, { arms: hand(38) }); t = [2.4, 0.5, 2.4, 0.5];
    props = J => rsProp.seat(-16, 18, 50).concat([['cap', J.arms[0].grip, [J.arms[0].grip[0], J.arms[0].grip[1] - 9, J.arms[0].grip[2]], 1.8, 1.8, 'pad'], ['cap', [J.arms[0].grip[0] - 4, J.arms[0].grip[1] + 2, J.arms[0].grip[2]], [J.arms[0].grip[0] + 6, J.arms[0].grip[1] + 2, J.arms[0].grip[2]], 2.6, 2.6, 'pad'], ['ball', [J.arms[0].grip[0], J.arms[0].grip[1] - 10, J.arms[0].grip[2]], 1.8, 'steel']]);
    cue = ['Bring the gun back up the thigh.', 'Seated, the gun held lightly against the front of the thigh, the muscle relaxed.', 'Glide it slowly along the muscle; let the gun do the work, no pressing.', 'A minute or two per muscle; skip bones and joints.'];
  } else if (k === 'foot') {
    const st = _mStand({ zs: 10 }), leg = x => [{ to: [x, RS.ankleY + 5, 12], pole: [1, 0.1, 0.3] }, { to: [0, RS.ankleY, 10], pole: [1, 0.1, 0.35] }];
    A = Object.assign({}, st, { legs: leg(-8) }); B = Object.assign({}, st, { legs: leg(10) }); props = [['ball', [4, 3.4, 12], 3.4, 'pad']];
    cue = ['Roll the ball back toward the heel.', 'Standing, one foot on a lacrosse ball under the arch, a hand on a wall if needed.', 'Press down and roll slowly toward the toes; pause on tender spots.', 'Curl and spread the toes over the ball, then switch feet.'];
  } else if (k === 'forearm') {
    const legs = { to: [-44, RS.ankleY, 9], pole: [1, -0.5, 0], fdir: 180 }, arms = x => [{ to: [x, 8, 16], pole: [0, 1, 0.4] }, { to: [x - 2, 15, 13], pole: [0, -0.4, 1] }];
    A = { pelvis: [-10, 44], trunk: 30, look: -20, legs, arms: arms(46) }; B = Object.assign({}, A, { arms: arms(58) }); props = rsProp.mat(-70, 90).concat([['ball', [44, 3.4, 13], 3.4, 'pad'], ['ball', [44, 3.4, 20], 3.4, 'pad']]);
    cue = ['Ease off and slide the forearm back.', 'Kneeling, the forearm on two lacrosse balls, the other hand pressing down on it.', 'Roll the forearm across the balls; turn the palm up and down on the tight spots.', 'Breathe and let the pressure sink in.'];
  } else {   // face down: the ball under the chest (pec) or a soft ball under the belly (gut)
    const gut = k === 'gut', ballC = gut ? [6, 8, 0] : [28, 3.4, 14], legs = { to: [-104, 6, 10], pole: [0, 1, 0.1], fdir: 180 };
    const arms = sw => gut ? { to: [60, 3, 22], pole: [0, 1, 0.3] } : [{ to: [30, 3, 24 + sw], pole: [0, 1, 0.3] }, { to: [62, 3, 20], pole: [0, 1, 0.3] }];
    A = { pelvis: [-20, gut ? 15 : 12], trunk: gut ? 4 : 3, look: -6, legs, arms: arms(0) }; B = Object.assign({}, A, { pelvis: [gut ? -16 : -20, gut ? 15 : 12], arms: arms(34) });
    props = rsProp.mat(-130, 90).concat([['ball', ballC, gut ? 8 : 3.4, gut ? 'swiss' : 'pad']]); t = gut ? [3.0, 2.0, 3.0, 2.0] : t;
    cue = gut ? ['Ease off and breathe out.', 'Face down, a soft ball under the belly beside the navel.', 'Breathe in deep against the ball, then rock slowly over it.', 'Contract and relax the belly against the ball; move it around.']
      : ['Bring the arm back in.', 'Face down, a lacrosse ball under the chest just inside the shoulder.', 'Sweep the arm out and up along the floor to floss the pec over the ball.', 'Hold on the tight spot and breathe.'];
  }
  return _mSpec({ keys: [[0, A], [1, B]], equip: 'none', noPath: true, props }, { start: 'bottom', t, m: { pecs: k === 'pec' ? 0.4 : 0, abs: k === 'gut' ? 0.4 : 0, forearms: k === 'forearm' ? 0.4 : 0, calves: k === 'foot' ? 0.3 : 0 }, lab, cue });
};

/* feat 685 — THE AGILITY LADDER: quick light steps through the rungs of a ladder on the floor, in place so the loop
   closes: in-in-out-out (both feet in a square, then both out to the sides), the icky shuffle (in, in, out to one
   side), and single-leg hops between squares. Arms pump, knees soft, on the balls of the feet. */
RS_MOTIONS['ladder'] = (eq, o) => {
  const one = !!o.single, st = { pelvis: [-1, RS_HIP - 5], trunk: 82, look: -8 }, foot = (x, z, up) => ({ to: [x, RS.ankleY + (up || 0), z], pole: [1, 0.15, 0.3] });
  const pump = p => [{ f: 30 * p, a: 10, e: 80 }, { f: -30 * p, a: 10, e: 80 }];
  const pat = one ? [[foot(0, 10), foot(-10, 10, 26)], [foot(10, 10, 6), foot(0, 10, 28)], [foot(20, 10), foot(10, 10, 26)], [foot(10, 10, 6), foot(0, 10, 28)]]
    : o.icky ? [[foot(0, 26), foot(0, 26)], [foot(0, 8), foot(0, 26, 8)], [foot(0, 8), foot(0, 8)], [foot(0, 26, 8), foot(0, 8)]]
    : [[foot(0, 8), foot(0, 8)], [foot(0, 30, 6), foot(0, 8)], [foot(0, 30), foot(0, 30)], [foot(0, 8, 6), foot(0, 30)]];
  const keys = pat.concat([pat[0]]).map((l, i) => [i / 4, Object.assign({}, st, { legs: l, arms: pump(i % 2 ? 1 : -1), pelvis: [-1 + (one ? l[0].to[0] * 0.5 : 0), RS_HIP - 5 + (one ? 3 : 0)] })]);
  const rungs = [-60, -20, 20, 60].map(x => ['cap', [x, 0.8, -20], [x, 0.8, 20], 0.9, 0.9, 'pad']), rails = [-20, 20].map(z => ['cap', [-80, 0.8, z], [80, 0.8, z], 0.9, 0.9, 'pad']);
  return Object.assign({ zs: 10, keys, equip: 'none', noPath: true, props: rungs.concat(rails), cam: { k: 0.85 } },
    _mSeq([['Feet', 0.3, 0, 0.5, { calves: 1, quads: 0.6, glutes: 0.4 }, one ? 'Hop on one foot from square to square, landing light.' : o.icky ? 'In, in, out: both feet into the square, then step out to the side and move on.' : 'In, in, out, out: both feet into a square, then both out wide.'],
      ['Feet', 0.3, 0.5, 1, { calves: 1, quads: 0.6, abs: 0.4 }, 'Stay on the balls of the feet, knees soft, arms pumping. Quick and quiet before fast.']], [0, 1]));
};

/* feat 690 — THE SOTS PRESS: down in the bottom of a front squat and staying there, the load pressed overhead and lowered
   back to the shoulders. The hardest overhead position there is. */
RS_MOTIONS['sots'] = (eq, o) => {
  eq = _mEq(eq, ['barbell', 'kettlebell', 'dumbbell'], 'barbell'); const bb = eq === 'barbell', g = bb ? 27 : 22, legs = Object.assign(_mFeet(20), { toeOut: 24 }), P = [-14, 44], reach = Math.sqrt(RS.arm ** 2 - (g - RS.shHalf) ** 2) - 0.6;
  return _mSpec({ keys: [[0, { pelvis: P, trunk: 76, legs, barS: [9, 1], arms: { grip: g, pole: [1, -0.5, 0.2] } }], [1, { pelvis: P, trunk: 82, legs, barS: [2, reach], arms: { grip: g, pole: [0.5, -1, 0.9] }, look: 0 }]],
    equip: eq, load: _mLoad(eq, [10, 5], 12), dbAxis: 'z', kbUp: true, zs: 20, cam: { k: 0.74 } },
    { start: 'bottom', t: [1.8, 0.5, 1.6, 0.6], m: { delts: 1, triceps: 0.7, traps: 0.7, quads: 0.6, abs: 0.7 }, lab: ['Lower', 'Rack', 'Press', 'Lockout'],
      cue: ['Bring the load back to the shoulders without coming up out of the squat.', 'In the bottom of the squat, chest tall, the load racked on the shoulders.', 'Press straight up while staying deep; the trunk stays upright.', 'Lock out overhead over the middle of the foot. Light weight: this is a mobility test.'] });
};

/* feat 690 — THE CRUCIFIX CURL: arms out to the sides at shoulder height on two high cables, curling the hands toward the
   ears without the elbows dropping. */
RS_MOTIONS['crucifix'] = (eq, o) => {
  const st = _mStand({ zs: 12 }), arm = e => ({ f: 0, a: o.hold ? 72 : 86, e, hint: [0, 1, 0] });   // hold: the Hercules hold, arms straight out between the handles
  return _mSpec({ keys: [[0, Object.assign({}, st, { arms: arm(6) })], [1, Object.assign({}, st, { arms: arm(o.hold ? 8 : 118) })]], equip: 'none', noPath: true,
    props: J => [1, -1].flatMap((sd, i) => rsProp.tower(0, 176, sd * 118).concat([['cap', J.arms[i].grip, [0, 168, sd * 114], 0.5, 0.5, 'cable', 0.3]])) },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.8], m: { biceps: 1, delts: 0.4, forearms: 0.4 }, lab: ['Lower', 'Arms out', 'Curl', 'Squeeze'],
      cue: ['Straighten the arms back out slowly; the elbows stay up.', 'Between two high pulleys, arms straight out to the sides at shoulder height.', 'Curl the hands in toward the ears; the upper arms do not move.', 'Squeeze the biceps hard, like a double-biceps pose.'] });
};

/* feat 690 — THE BODYWEIGHT TRICEPS EXTENSION: a leaning plank, hands on a bar about hip height; the elbows bend to bring
   the head under the bar, then straighten to push the body back. */
RS_MOTIONS['bw-tri'] = (eq, o) => {
  const feet = { to: [-62, RS.ankleY, 11], pole: [0, 1, 0.2], fdir: -40 }, BAR = [112, 88], line = (deg) => { const r = deg * Math.PI / 180; return [-62 + Math.cos(r) * 88, RS.ankleY + Math.sin(r) * 88]; };
  const arm = { to: [BAR[0], BAR[1] + 3, 16], pole: [-0.2, -1, 0.3] };
  return _mSpec({ keys: [[0, { pelvis: line(28), trunk: 28, look: -10, legs: feet, arms: arm }], [1, { pelvis: line(37), trunk: 37, look: -10, legs: feet, arms: arm }]], equip: 'none', noPath: true,
    props: [['cap', [BAR[0], BAR[1], -40], [BAR[0], BAR[1], 40], 1.4, 1.4, 'steel'], ['cap', [BAR[0], 0, 40], [BAR[0], BAR[1], 40], 2.4, 2.4, 'machine'], ['cap', [BAR[0], 0, -40], [BAR[0], BAR[1], -40], 2.4, 2.4, 'machine']] },
    { start: 'bottom', t: [2.0, 0.3, 1.2, 0.6], m: { triceps: 1, abs: 0.6, delts: 0.4 }, lab: ['Lower', 'Head under', 'Extend', 'Arms straight'],
      cue: ['Bend only the elbows and let the head go down under the bar.', 'Body in one straight line, the forehead just under the bar.', 'Press the bar away with the triceps until the arms are straight.', 'Plank held tight the whole time; walk the feet back to make it harder.'] });
};

/* feat 693 — THE CUBAN PRESS: an upright row to the elbows at shoulder height, the forearms rotated up (the external
   rotation), then pressed overhead. rot: only the rotation, from elbows high. */
RS_MOTIONS['cuban'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'barbell', 'cable', 'band', 'kettlebell'], 'dumbbell'); const st = _mStand({ zs: 11 });
  const hang = { to: [6, 82, 20], pole: [0, 0.4, 1] }, row = { to: [6, 128, 42], pole: [0, 0.6, 1] }, rot = { to: [6, 176, 42], pole: [0, -0.3, 1] }, up = { to: [2, 204, 26], pole: [0, -0.3, 1] };
  const K = o.rot ? [[0, row], [1, rot]] : [[0, hang], [0.33, row], [0.66, rot], [1, up]];
  return Object.assign({ zs: 11, keys: K.map(k => [k[0], Object.assign({}, st, { arms: k[1] })]), equip: eq === 'barbell' ? 'dumbbell' : eq, load: _mLoad(eq, [5], 6), smallPlates: true, dbAxis: 'z', kbUp: true, cam: { k: 0.76 },
    lineFrom: eq === 'band' ? [0, 2, 0] : [40, 10, 0], lineSplit: eq === 'band' || eq === 'cable', props: eq === 'cable' ? _mTower(46, 40) : null },
    o.rot ? _mSeq([['Rotate up', 1.2, 0, 1, { delts: 0.9, traps: 0.4 }, 'Elbows at shoulder height, rotate the forearms up until the hands are over the elbows.'], ['Rotate down', 1.6, 1, 0, { delts: 0.8 }, 'Rotate back down under control; the elbows stay where they are.']], [0, 1])
      : _mSeq([['Row', 0.9, 0, 0.33, { delts: 1, traps: 0.8 }, 'Upright row: lead with the elbows to shoulder height.'], ['Rotate', 0.8, 0.33, 0.66, { delts: 0.9, traps: 0.4 }, 'Rotate the forearms up: the hands come over the elbows.'],
        ['Press', 0.8, 0.66, 1, { delts: 1, triceps: 0.6 }, 'Press overhead from there.'], ['Lower', 2.2, 1, 0, { delts: 0.7 }, 'Reverse it all slowly: lower, rotate down, lower to the hang.']], [0, 2]));
};

/* feat 693 — THE JEFFERSON CURL: standing on a box, a light weight in the hands, rolling the spine down one segment at a
   time (the head first, then the upper back, then the lower back), and rolling back up. */
RS_MOTIONS['jefferson'] = (eq, o) => {
  eq = _mEq(eq, ['dumbbell', 'kettlebell', 'barbell'], 'dumbbell'); const legs = { to: [0, RS.ankleY + 30, 9], pole: [1, 0, 0.3] }, arms = { f: 0, a: 6, e: 4 };
  return _mSpec({ keys: [[0, { pelvis: [-1, RS_HIP + 29], trunk: 88, curl: 0, look: 0, legs, arms }], [1, { pelvis: [-12, RS_HIP + 27], trunk: 30, curl: 1.05, look: 60, legs, arms }]], equip: eq, load: _mLoad(eq, [10], 10), dbAxis: 'x',
    props: [['box', -24, 30, 0, 30, -28, 28, 'wood']], cam: { k: 0.8 } },
    { start: 'top', t: [4.0, 1.0, 4.0, 1.0], m: { erectors: 0.6, hams: 0.8, abs: 0.4 }, lab: ['Roll down', 'Bottom', 'Roll up', 'Tall'],
      cue: ['Chin to chest, then roll down one vertebra at a time, the weight close to the legs.', 'Hang heavy at the bottom; legs straight, the weight past the box.', 'Roll back up from the lower back first, the head last.', 'Stand tall, then go again. Light weight, slow, never forced.'] });
};

/* feat 697 — ARM OVER ARM: standing in a half squat, feet planted, pulling a rope from a sled hand over hand; one hand
   reaches forward and grabs while the other pulls back to the hip. */
RS_MOTIONS['rope-pull'] = (eq, o) => {
  const legs = Object.assign(_mFeet(20), { toeOut: 16 }), body = { pelvis: [-10, 80], trunk: 72, look: -10, legs }, F = { to: [54, 108, 6], pole: [0, -1, 0.5] }, Bk = { to: [6, 82, 10], pole: [0, -1, 0.5] };
  return _mSpec({ keys: [[0, Object.assign({}, body, { arms: [F, Bk] })], [1, Object.assign({}, body, { arms: [Bk, F] })]], equip: 'none', noPath: true, cam: { k: 0.8, dx: -30 },
    props: J => { const a = J.arms[0].grip, b = J.arms[1].grip, front = a[0] > b[0] ? a : b, back = a[0] > b[0] ? b : a; return [['cap', [190, 5, 0], [front[0], front[1], front[2] * 0.3], 1.4, 1.4, 'wood'], ['cap', [front[0], front[1], front[2] * 0.3], [back[0], back[1], back[2] * 0.3], 1.4, 1.4, 'wood'], ['cap', [back[0], back[1], back[2] * 0.3], [-40, 2, 0], 1.4, 1.4, 'wood'], ['box', 180, 214, 0, 14, -16, 16, 'pad']]; } },
    { start: 'bottom', t: [0.5, 0.05, 0.5, 0.05], m: { lats: 1, biceps: 0.8, forearms: 0.9, erectors: 0.5, quads: 0.4 }, lab: ['Pull', 'Grab', 'Pull', 'Grab'],
      cue: ['Pull the rope back to the hip with one arm.', 'Reach forward and grab with the other hand.', 'Hand over hand, fast; the hips stay low and the feet do not move.', 'Keep the rope moving: the sled should not stop.'] });
};

/* feat 698 — THE DECK SQUAT: squat down, roll back onto the back with the knees to the chest, roll forward again and
   stand straight up out of the squat. The bell stays at the chest throughout. */
RS_MOTIONS['deck'] = (eq, o) => {
  const legsSt = Object.assign(_mFeet(20), { toeOut: 24 }), arms = { to: [15, -13, -12.5], rel: true, pole: [0, -1, 0.8] };
  const K = [[0, { pelvis: [-2, RS_HIP - 0.6], trunk: 87, legs: legsSt }], [0.28, { pelvis: [-17, 47], trunk: 72, legs: legsSt }], [0.5, { pelvis: [-20, 14], trunk: 168, look: 30, legs: { to: [10, 52, 14], pole: [0, 1, 0.4] } }],
    [0.72, { pelvis: [-17, 47], trunk: 72, legs: legsSt }], [1, { pelvis: [-2, RS_HIP - 0.6], trunk: 87, legs: legsSt }]];
  return Object.assign({ zs: 20, keys: K.map(k => [k[0], Object.assign({ arms }, k[1])]), equip: 'kettlebell', kbOne: false, uni: true, load: 16, track: 'hip', props: rsProp.mat(-90, 60), cam: { k: 0.82 } },
    _mSeq([['Squat', 0.9, 0, 0.28, { quads: 0.7, glutes: 0.6 }, 'Squat all the way down, the bell at the chest.'], ['Roll back', 0.7, 0.28, 0.5, { abs: 0.6 }, 'Sit back and roll onto the back, the knees tucked to the chest.'],
      ['Roll up', 0.7, 0.5, 0.72, { abs: 1, hipFlexors: 0, quads: 0.5 }, 'Rock forward and land the feet flat in the bottom of the squat.'], ['Stand', 0.9, 0.72, 1, { quads: 1, glutes: 0.9 }, 'Stand straight up out of the squat without using the hands.']], [1, 3]));
};

RS_MOTIONS['generic'] = (eq, o) => {
  const body = _mStand({ zs: 16 }), arms = (z) => [{ to: [38, 126, z], pole: [0, -1, 0.5] }, { to: [38, 126, -z], pole: [0, -1, 0.5] }];
  return _mSpec({ keys: [[0, Object.assign({}, body, { twist: 34, arms: arms(34) })], [1, Object.assign({}, body, { twist: -34, arms: arms(-34) })]], equip: 'none', noPath: true, view0: 'front', zs: 16,
    props: (J) => [['cap', [J.arms[0].grip[0], J.arms[0].grip[1], J.arms[0].grip[2] + 12], [J.arms[1].grip[0], J.arms[1].grip[1], J.arms[1].grip[2] - 12], 1.6, 1.6, 'steel', 0.5]] },
    { start: 'bottom', t: [1.4, 0.2, 1.4, 0.2], m: { obliques: 1, abs: 0.7, delts: 0.6, forearms: 0.4 }, lab: ['Rotate', 'Left', 'Rotate', 'Right'],
      cue: ['Rotate back through the middle.', 'Arms long at chest height, soft knees, hips square to the front.', 'Turn from the ribs; the arms just carry the weight across.', 'Control the turn; do not let momentum pull you round.'] });
};

/* RS_MOTION_DEFS_END */
/* What a variation's name changes, for every movement: a paused rep holds the bottom, a slow one takes five seconds
   down, an isometric holds the hard position, a wide or close grip moves the hands, and a one-arm version works one
   arm while the other hangs. (Benches, racks, floors and seats are each movement's own business.) */
function rsApplyMods(spec, o) {
  const ph = id => spec.phases.find(p => p.id === id);
  if (o.tempo === 'pause' && ph('bottom')) { ph('bottom').sec = Math.max(ph('bottom').sec, 2); ph('bottom').label = 'Pause'; }
  if (o.tempo === 'slow' && ph('lower')) ph('lower').sec = Math.max(5, ph('lower').sec * 2);
  /* feat 749 — fast: the drive as quick as it can go (speed work). cluster: a rest of several seconds between reps.
     bfr: blood-flow cuffs, high on the thighs (legs) or the upper arms (arms). */
  if (o.clubFlag) spec.clubFlag = true; if (o.clubSnap) spec.clubSnap = true;   // feat 760
  if (o.tempo === 'fast' && ph('drive')) { ph('drive').sec = Math.min(ph('drive').sec, 0.45); ph('drive').label = 'Explode'; if (ph('lower')) ph('lower').sec = Math.min(ph('lower').sec, 1.2); }
  if (o.cluster) { const h = ph('top') || spec.phases[spec.phases.length - 1]; h.sec = 8; h.label = 'Rest'; h.cue = 'Rest 5 to 10 seconds between reps: stand tall, breathe, brace again.'; }
  if (o.bfr) { const p0 = spec.props, base = J => (typeof p0 === 'function' ? p0(J) : p0) || [], at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    spec.props = J => base(J).concat(o.bfr === 'arms' ? J.arms.map(a => ['cap', at(a.sh, a.el || a.grip, 0.12), at(a.sh, a.el || a.grip, 0.27), 7.2, 6.9, 'iron']) : J.legs.map(l => ['cap', at(l.hip, l.knee, 0.08), at(l.hip, l.knee, 0.24), 11.4, 10.9, 'iron'])); if (Array.isArray(spec.load) && spec.load.length) spec.load = [10]; }   /* light: 20 to 30 per cent */
  /* feat 763 — floss: a compression floss band wrapped round the first leg (voodoo flossing) while it moves: 'knee' (over
     the joint, a turn above and below it), 'thigh' (high on the thigh), 'calf' or 'ankle'. */
  if (o.floss) { const p0 = spec.props, base = J => (typeof p0 === 'function' ? p0(J) : p0) || [], at = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const W = { knee: [['hip', 'knee', 0.78, 1, 8.4], ['knee', 'ankle', 0, 0.22, 8.0]], thigh: [['hip', 'knee', 0.14, 0.38, 12.0]], calf: [['knee', 'ankle', 0.2, 0.6, 8.2]], ankle: [['knee', 'ankle', 0.8, 1, 6.0]] }[o.floss] || [];   // a turn or two of band just outside the leg's own surface there
    spec.props = J => base(J).concat(W.map(([a, b, t0, t1, r]) => ['cap', at(J.legs[0][a], J.legs[0][b], t0), at(J.legs[0][a], J.legs[0][b], t1), r, r, 'floss'])); spec.floss = o.floss; }
  if (o.tempo === 'hold' && o.dead && spec.motion === 'pull-up') { const k0 = spec.keys[0]; spec.keys = [[0, k0[1]], [1, k0[1]]]; }   // feat 692 — a dead hang stays hanging: no pull at all
  if (o.tempo === 'hold') { const h = (spec.holdAt && ph(spec.holdAt)) || ph('top') || spec.phases[spec.phases.length - 1]; /* a squat is held in the hole, not standing */ if (h.sec < 8) { h.sec = 10; h.label = 'Hold'; } }
  /* feat 734 — o.plate: how a weight plate is held. rim: one plate gripped at 3 and 9 o'clock, the hands brought in to its
     edge (z 22) and, hanging, a little in front so it clears the thighs; over / front / up: that grip overhead, at arm's
     length in front, or pointing at the ceiling (lying down); keep: the motion places the hands itself; hug: hugged to the
     chest; back: across the upper back, the hands on its rim behind the head; hips: lying across the hips; svend: squeezed
     between the palms; each / pinch: one plate, or two pinched smooth side out, in each working hand. Holds on the body
     turn with the trunk. The scene's plate gear reads spec.plateHold. */
  if (o.plate) { const H = spec.plateHold = String(o.plate), R = Math.PI / 180;
    const nz = a => !a ? a : a.grip != null ? Object.assign({}, a, { grip: Math.min(a.grip, 22) })
      : a.to ? Object.assign({}, a, { to: [a.to[0], a.to[1], H === 'svend' ? (a.rel ? -16 : 3.5) : a.rel ? Math.min(a.to[2], 2.5) : Math.sign(a.to[2] || 1) * Math.min(Math.abs(a.to[2]), 22)] })
      : Object.assign({}, a, { a: Math.min(a.a || 0, 2), f: (a.f || 0) < 12 && (a.f || 0) > -30 && !a.local ? 12 : a.f });
    spec.keys.forEach(k => { const q = k[1], t = (q.trunk != null ? q.trunk : 90) * R, sn = Math.sin(t), cs = Math.cos(t), pv = q.pelvis || [0, 0]; let A = q.arms;
      if (H === 'hug') A = { to: [15 * sn - 13 * cs, -15 * cs - 13 * sn, -12.5], rel: true, pole: [-cs, -sn, 0.8] };
      else if (H === 'back') A = { to: [-12 * sn + 6 * cs, 12 * cs + 6 * sn, 3], rel: true, pole: [sn, -cs, 1] };
      else if (H === 'hips') A = { to: [pv[0] + sn * 13, pv[1] - cs * 13, 22], pole: [0, -0.3, 1] };
      else if (H === 'over') A = { f: 176, a: 2, e: 2 };
      else if (H === 'front') A = { f: 88, a: 2, e: 0 };
      else if (H === 'up') A = { f: 180, a: 2, e: 0 };
      else if (H === 'rim' || H === 'svend') A = Array.isArray(A) ? A.map(nz) : nz(A);
      k[1] = Object.assign({}, q, { arms: A }); });
    spec.oneDb = false; spec.kbOne = false; if (H !== 'each') spec.uni = false; spec.gear = 'plate'; }   // feat 736 — the plate is drawn even when the name does not say "plate"
  const g = +o.grip; if (g && g !== 1 && spec.motion !== 'pull-up') spec.keys.forEach(k => { const a = k[1].arms; if (a && !Array.isArray(a) && a.grip != null) k[1].arms = Object.assign({}, a, { grip: a.grip * g }); });
  if (o.uni && (spec.equip === 'dumbbell' || spec.equip === 'kettlebell' || spec.equip === 'cable' || spec.equip === 'band') && !spec.oneDb && !spec.kbOne) {
    const fk = spec.keys.every(k => k[1].arms && !Array.isArray(k[1].arms) && (k[1].arms.f != null || (spec.motion === 'suspension' && k[1].arms.to)));   // feat 691 — a strap row or press on one arm too
    if (fk) { spec.keys.forEach(k => { k[1] = Object.assign({}, k[1], { arms: [k[1].arms, { f: 0, a: 6, e: 4 }] }); }); spec.uni = true; } }
  /* feat 716 — every other one-arm version: one arm works, the other rests. On a machine the resting hand stays on its handle
     where the rep starts (so the machine's other lever stays put); anywhere else it hangs at the side or lies along the body. */
  if (o.uni && !(o.archer && spec.keys[0][1].arms && spec.keys[0][1].arms.grip != null) && !spec.uni && !spec.oneDb && !spec.kbOne && !spec.alt && spec.keys.every(k => k[1].arms && !Array.isArray(k[1].arms))) {
    const a0 = spec.keys[0][1].arms, t0 = spec.keys[0][1].trunk, rest = o.archer && a0.to ? { to: [a0.to[0], a0.to[1], 82], pole: [0, 1, 0] } : spec.equip === 'machine' && a0.grip == null ? a0 : (t0 < 40 || t0 > 140) && spec.keys[0][1].pelvis[1] < 70 && (spec.equip === 'none' || !spec.equip) ? { f: -40, a: 20, e: 110, local: true } : { f: 0, a: 8, e: 6 };
    spec.keys.forEach(k => { k[1] = Object.assign({}, k[1], { arms: [k[1].arms, rest] }); }); spec.uni = true; }
  if (spec.uni && !o.archer && spec.keys.every(k => Array.isArray(k[1].arms) && k[1].arms[0].grip != null && JSON.stringify(k[1].arms[0]) === JSON.stringify(k[1].arms[1])))   // a one-arm hang, pull or row on a handle: the free arm lets go
    spec.keys.forEach(k => { k[1] = Object.assign({}, k[1], { arms: [k[1].arms[0], { f: 0, a: 8, e: 6 }] }); });
  /* feat 626 — the rest of what a name changes. Alternating: the arms take turns. Kneeling, half-kneeling and seated
     versions of a standing movement: the same upper body, set down on the knees or a bench (spec.low, applied in
     rsRigFrame). Against a wall, on a stability ball, chest-supported: the prop is added and the body meets it.
     Deficit work is each movement's own (the push-up raises the hands). */
  const k0 = spec.keys[0][1], kN = spec.keys[spec.keys.length - 1][1], oneLimb = v => v && !Array.isArray(v);
  const standing = spec.keys.every(k => k[1].pelvis[1] > 84 && oneLimb(k[1].legs) && k[1].legs.to && Math.abs(k[1].legs.to[1] - RS.ankleY) < 1 && !k[1].roll);
  if (o.alt && !spec.alt && spec.keys.length === 2 && oneLimb(k0.arms) && oneLimb(kN.arms) && k0.arms.grip == null && !spec.oneDb && JSON.stringify(k0.arms) === JSON.stringify(kN.arms)) {
    if (k0.arms.f != null) { spec.keys.forEach(k => { k[1] = Object.assign({}, k[1], { arms: [k[1].arms, { f: -6, a: 10, e: 14 }] }); }); spec.uni = true; spec.kbOne = false; spec.alt = true; }   // the arms do not move, so there is nothing to take turns with: one hand holds the weight (it changes hands rep to rep)
    else if (k0.arms.to && !k0.arms.rel) { const t = k0.arms.to; spec.keys.forEach(k => { const a = k[1].arms; k[1] = Object.assign({}, k[1], { arms: [Object.assign({}, a, { to: [a.to[0], a.to[1] + 11, a.to[2]] }), a] }); });   // hands planted: one of them is up on a block (or a kettlebell), swapping sides rep to rep
      const p0 = spec.props, pb = (J) => (typeof p0 === 'function' ? p0(J) : p0) || []; spec.props = (J) => pb(J).concat([['box', t[0] - 10, t[0] + 10, 0, t[1] + 8, t[2] - 9, t[2] + 9, 'wood']]); spec.alt = true; } }
  if (o.alt && !spec.alt && spec.keys.length === 2 && oneLimb(k0.arms) && oneLimb(kN.arms) && k0.arms.grip == null && !spec.oneDb && !spec.kbOne) {
    const a0 = k0.arms, a1 = kN.arms; spec.keys[0][1] = Object.assign({}, k0, { arms: [a0, a1] }); spec.keys[1][1] = Object.assign({}, kN, { arms: [a1, a0] }); spec.alt = true; }
  if (standing && !spec.low && (o.kneel || (o.seat && !spec.seated))) {
    spec.low = o.kneel ? { dy: RS_HIP - 0.4 - 50.2, kind: o.kneel === 'half' ? 'half' : 'kneel' } : { dy: RS_HIP - 0.4 - 56, kind: 'seat' };
    const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || [];
    spec.props = (J) => base(J).concat(spec.low.kind === 'seat' ? rsProp.seat(-14, 18, 50) : rsProp.mat(-70, 60)); }
  if (o.deficit && !spec.deficit && !spec.low && spec.keys.every(k => oneLimb(k[1].legs) && k[1].legs.to && Math.abs(k[1].legs.to[1] - RS.ankleY) < 1 && !k[1].roll && !k[1].tilt)) {   // deficit: stood on a block, so the weight travels further
    const fx = k0.legs.to[0], p0 = spec.props, pb = (J) => (typeof p0 === 'function' ? p0(J) : p0) || []; spec.rise = 8; spec.deficit = true; spec.props = (J) => pb(J).concat([['box', fx - 20, fx + 24, 0, 8, -28, 28, 'wood']]); }
  if (o.wall) { const xs = spec.keys.map(k => k[1].pelvis[0]), x = Math.min.apply(null, xs.concat(spec.keys.map(k => k[1].pelvis[0] + RS.trunk * Math.cos(k[1].trunk * Math.PI / 180)))) - 15;
    const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || []; spec.props = (J) => base(J).concat(rsProp.wall(x - 4)); }
  if (o.ball && !spec.onBall && (spec.motion !== 'smash' || o.ball === 'sb')) { const py = k0.pelvis[1], p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || [];   // a movement that holds or rides the ball itself says onBall; a massage ball is the smash's own
    const padded = spec.seated || base(rsRigFrame(spec, 0)).some(q => q[5] === 'pad' || q[7] === 'pad');
    const noSeat = (J) => base(J).filter(q => q[5] !== 'pad' && q[7] !== 'pad' && !(q[0] === 'cap' && q[5] === 'machine' && q[1][1] === 0 && q[3] <= 3 && q[2][1] < 60));
    if (spec.low && spec.low.kind === 'seat') spec.props = (J) => noSeat(J).concat(rsProp.swiss([2, 27, 0], 27));                                // a standing movement sat down: it sits on the ball
    else if (spec.low) { /* kneeling beside it: nothing to add */ }
    else if (py >= 40 && py < 70 && padded) { const r = Math.max(22, Math.min(33, (py - 8) / 2 + 4));      // sat or lying on it: the ball replaces the bench
      spec.props = (J) => noSeat(J).concat(rsProp.swiss([(J.hip[0] + (py > 50 && k0.trunk > 150 ? J.shd[0] : J.hip[0])) / 2, r, 0], r)); }
    else if (o.wall && py > 40) spec.props = (J) => base(J).concat(rsProp.swiss([J.hip[0] - 17, J.hip[1] + 20, 0], 13));                           // a wall squat: the ball rolls between the back and the wall
    else if (py < 55 && (k0.trunk < 45 || k0.trunk > 135) && spec.keys.every(k => oneLimb(k[1].legs) && k[1].legs.to && k[1].legs.to[1] < 25 && !k[1].roll)) { const r = 24, prone = k0.trunk < 45;   // on the floor, face up or in a plank: the feet go up onto it
      spec.keys.forEach(k => { const q = k[1], t = q.legs.to, up = 2 * r - 2 - t[1], A = q.arms, fl = a => a && a.to && !a.rel && a.to[1] < 8, floor = prone && (Array.isArray(A) ? A.every(fl) : fl(A));
        if (floor) {   /* feat 735 — hands on the floor: the shoulders stay over them and the body pivots up onto the ball, the feet sliding back to keep the legs as they were. Lifted whole, the hands no longer reached the floor. */
          const R = Math.PI / 180, S = [q.pelvis[0] + RS.trunk * Math.cos(q.trunk * R), q.pelvis[1] + RS.trunk * Math.sin(q.trunk * R)], P1 = [q.pelvis[0], q.pelvis[1] + up * 0.37], d = [S[0] - P1[0], S[1] - P1[1]], n = Math.hypot(d[0], d[1]);
          const pel = [S[0] - d[0] / n * RS.trunk, S[1] - d[1] / n * RS.trunk], D = Math.hypot(t[0] - q.pelvis[0], t[1] - q.pelvis[1]), fy = 2 * r - 2, fx = pel[0] + Math.sign(t[0] - q.pelvis[0] || -1) * Math.sqrt(Math.max(0, D * D - (pel[1] - fy) ** 2));
          k[1] = Object.assign({}, q, { pelvis: pel, trunk: Math.atan2(d[1], d[0]) / R, legs: Object.assign({}, q.legs, { to: [fx, fy, t[2]] }) }); return; }
        k[1] = Object.assign({}, q, { legs: Object.assign({}, q.legs, { to: [t[0] + (prone ? 0 : 14), 2 * r - 2, t[2]], fdir: prone ? q.legs.fdir : 40 }) }, prone ? { pelvis: [q.pelvis[0], q.pelvis[1] + up * 0.55] } : {}); });
      const fx = k0.legs.to[0] + (prone ? -2 : 18); spec.props = prone ? (J) => base(J).concat(rsProp.swiss([(J.legs[0].ankle[0] + J.legs[1].ankle[0]) / 2 - 2, r, 0], r)) : (J) => base(J).concat(rsProp.swiss([fx, r, 0], r));   // feat 735 — the ball rolls with the feet
      if (o.leg1 && prone) spec.keys.forEach(k => { const l = k[1].legs, h = k[1].pelvis, d = [l.to[0] - h[0], l.to[1] - h[1]], n = Math.hypot(d[0], d[1]), c = Math.cos(0.45), s = Math.sin(0.45),   // feat 717 — one foot on the ball, the other lifted in line
          u = [(d[0] * c + d[1] * s) / n, (-d[0] * s + d[1] * c) / n], v = [(d[0] * c - d[1] * s) / n, (d[0] * s + d[1] * c) / n], w = u[1] > v[1] ? u : v;
        k[1] = Object.assign({}, k[1], { legs: [l, Object.assign({}, l, { to: [h[0] + w[0] * 86, h[1] + w[1] * 86, l.to[2]] })] }); }); }
    else if (py > 45 && Array.isArray(k0.legs) && k0.legs[1] && k0.legs[1].to && spec.keys.every(k => Array.isArray(k[1].legs) && k[1].legs[1] && k[1].legs[1].to)) { const r = 19, t0 = k0.legs[1].to;   // a split stance: the back foot rests on it
      spec.keys.forEach(k => { const l = k[1].legs; k[1] = Object.assign({}, k[1], { legs: [l[0], Object.assign({}, l[1], { to: [l[1].to[0], 2 * r + 3, l[1].to[2]], fdir: 172 })] }); });
      spec.props = (J) => base(J).concat(rsProp.swiss([t0[0] - 6, r, -t0[2]], r)); }
    else if (Math.max.apply(null, spec.keys.map(k => k[1].pelvis[1])) > 70 && k0.trunk > 45 && k0.trunk < 135 && (spec.equip === 'none' || !spec.equip || (o.ball === 'sb' && (spec.equip === 'dumbbell' || spec.equip === 'kettlebell')))) { spec.equip = 'ball'; spec.ballR = 17; spec.oneDb = false; spec.kbOne = false; spec.uni = false; }                                         // standing with nothing else in the hands: the ball is held
    else if (k0.roll || k0.tilt) { spec.props = (J) => { const x = J.xf || (q => q), h = x([J.hip[0], J.hip[1], 0]), sh = x([J.shd[0], J.shd[1], 0]), r = Math.max(8, Math.min(28, ((h[1] + sh[1]) / 2 - 10) / 2)); return base(J).concat(rsProp.swiss([(h[0] + sh[0]) / 2, r, (h[2] + sh[2]) / 2], r)); }; }   // rolled or tipped: under the trunk, wherever that is
    else if (!k0.roll && !k0.tilt) { const J0 = rsRigFrame(spec, 0), r0 = ((J0.hip[1] + J0.shd[1]) / 2 - 10) / 2;                                      // anything else: the trunk rests on it
      if (r0 > 30) { if (spec.equip === 'none' || !spec.equip || o.ball === 'sb') { if (spec.equip === 'cable' || spec.equip === 'band') spec.props = null; spec.equip = 'ball'; spec.ballR = 17; spec.oneDb = false; spec.kbOne = false; spec.uni = false; } }
      else if (r0 >= 9) spec.props = (J) => { const r = Math.max(9, Math.min(30, ((J.hip[1] + J.shd[1]) / 2 - 10) / 2)); return base(J).concat(rsProp.swiss([(J.hip[0] + J.shd[0]) / 2, r, 0], r)); };
      else { spec.rise = 30; spec.props = (J) => base(J).concat(rsProp.swiss([J.hip[0] + (k0.trunk > 90 ? -10 : 10), 17, 0], 17)); } }   // lying flat: lifted onto it
  }
  if (o.support && !spec.supported && spec.keys.every(k => k[1].trunk > 5 && k[1].trunk < 80 && !k[1].roll)) {                                    // chest-supported: an incline pad under the chest
    const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || [];
    spec.props = (J) => { const u = _rv.norm([J.shd[0] - J.hip[0], J.shd[1] - J.hip[1], 0]), cf = [u[1], -u[0]], at = (t) => [J.hip[0] + u[0] * RS.trunk * t + cf[0] * 15, J.hip[1] + u[1] * RS.trunk * t + cf[1] * 15, 0], a = at(0.25), c = at(0.98);
      return base(J).concat([['cap', a, c, 5.5, 5.5, 'pad'], ['cap', [a[0], a[1], 9], [c[0], c[1], 9], 5, 5, 'pad'], ['cap', [a[0], a[1], -9], [c[0], c[1], -9], 5, 5, 'pad'], ['cap', [c[0] + 4, 0, 0], [c[0], c[1] - 5, 0], 3, 3, 'machine'], ['cap', [a[0] - 2, 0, 0], [a[0], a[1] - 5, 0], 3, 3, 'machine']]); }; }
  if (o.bag) { const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || []; spec.props = (J) => base(J).concat(rsProp.bag(o.bag === 'heavy' ? 66 : 58, o.bag)); }   // feat 657
  if (o.sliders) spec.sliders = o.sliders;
  /* feat 688 — ONE LEG. On a machine the other leg stays where it started (off the platform, under the pad); standing or
     bridging, it lifts clear (thigh up, knee bent). Only movements whose keys give both legs one shared setting. */
  if (o.leg1 && ['hip-thrust', 'leg-press', 'hack-squat', 'leg-extension', 'leg-curl', 'calf-raise', 'reverse-hyper', 'back-ext'].includes(spec.motion) && spec.keys.every(k => k[1].legs && !Array.isArray(k[1].legs))) {
    const rest = ['leg-press', 'leg-extension', 'leg-curl', 'reverse-hyper'].includes(spec.motion) ? spec.keys[0][1].legs : spec.motion === 'back-ext' ? { f: 0, a: 6, k: 2 } : { f: 90, a: 4, k: 90 };
    spec.keys = spec.keys.map(k => [k[0], Object.assign({}, k[1], { legs: [k[1].legs, rest] })]); spec.leg1 = true; }
  else if (o.leg1 && standing && !spec.low) {   // feat 716 — any other standing move done on one leg: the other foot lifts behind, knee bent
    spec.keys = spec.keys.map(k => [k[0], Object.assign({}, k[1], { legs: [k[1].legs, { to: [k[1].legs.to[0] - 22, 42, 9], pole: [1, 0.2, 0.3] }] })]); spec.leg1 = true; }
  if (o.barBands) { const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || [];   /* feat 678 — accommodating resistance: a band from each end of the bar to the floor */
    spec.props = (J) => base(J).concat(J.bar3 ? [1, -1].map(sd => ['cap', [J.bar3[0], J.bar3[1], sd * 80], [J.bar3[0] + 2, 1, sd * 80], 1.2, 1.2, 'band']) : []); }
  if (o.straps) {   /* feat 654 — a suspension trainer on a movement that is already right: the straps and what they hang from */
    let J0 = null; try { J0 = rsFrameAt(spec, 0); } catch (e) {}
    const xf = (J0 && J0.xf) || (q => q), AY = 226, p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || [];
    if (o.straps === 'hands') { const g = J0 ? xf(J0.arms[0].grip) : [40, 120, 0], ax = g[0] + 46;
      if (!spec.equip || spec.equip === 'none' || spec.equip === 'band') { spec.equip = 'band'; spec.lineFrom = [ax, AY, 3]; spec.lineSplit = true; }
      spec.props = (J) => base(J).concat(rsProp.anchor(ax, AY, 1)); }
    else { const k = o.straps === 'rear' ? 1 : 0, a = J0 ? xf(J0.legs[k].ankle) : [-60, 20, 0], ax = a[0] - (o.straps === 'rear' ? 4 : 0), dir = a[0] < (J0 ? xf(J0.hip)[0] : 0) ? -1 : 1;
      spec.footStraps = { from: [ax, AY, 0], only: o.straps === 'rear' ? 1 : null }; spec.props = (J) => base(J).concat(rsProp.anchor(ax, AY, dir)); } }
  return spec;
}
const _rsRouted = new Map(), _rsBallIds = new Set(); let _rsIdToUuid = null;
function rsRoutedSpec(variationId) {
  if (_rsRouted.has(variationId)) return _rsRouted.get(variationId);
  if (!_rsIdToUuid) { _rsIdToUuid = new Map(); ((typeof FAMILIES !== 'undefined' && FAMILIES) || []).forEach(f => (f.variations || []).forEach(v => { if (v.uuid && !_rsIdToUuid.has(v.id)) { _rsIdToUuid.set(v.id, v.uuid); if (f.id === 'swiss-ball-work') _rsBallIds.add(v.id); } })); }
  let spec = null;
  try { const u = _rsIdToUuid.get(variationId), pin = RS_ROUTE[variationId], r = pin ? { motion: pin[0], equip: pin[1], opts: pin[2] } : (u && typeof motionForVariation === 'function' && motionForVariation(u)), mk = r && RS_MOTIONS[r.motion];
    const o = Object.assign({}, (r && r.opts) || {}, RS_GEAR[variationId] || {}); if (o.prone && o.support == null) o.support = 1; if (o.sit && o.seat == null) o.seat = 1;   /* feat 656 — the flat figure's words for a chest pad and a seat */ if (_rsBallIds.has(variationId)) o.ball = o.ball || 'sb';   // feat 626
    if (mk) { spec = mk(r.equip || 'none', o); if (spec) { spec.rig = true; spec.motion = r.motion; if (!spec.equip) spec.equip = 'none'; rsApplyMods(spec, o);
      if (spec.equip === 'cable' && !spec.props) { const lf = Array.isArray(spec.lineFrom) ? spec.lineFrom : [100, 12, 0]; spec.props = rsProp.tower(lf[0] + (lf[0] < 0 ? -4 : 4), 206, lf[2] || 0); }   // feat 657 — a cable comes from a tower
      const inf = u && VAR_INDEX.get(u), gear = o.imp || rsImplementFor(inf && inf.variation && inf.variation.title, spec);   /* feat 760 — imp: the implement named outright, for a title that does not say it */   // feat 655
      if (gear === 'smith') { let x = 0; try { x = rsFrameAt(spec, 0).bar[0]; } catch (e) {} const p0 = spec.props, base = (J) => (typeof p0 === 'function' ? p0(J) : p0) || []; spec.props = (J) => base(J).concat(rsProp.smith(x)); }
      else if (gear) { spec.gear = gear; if (gear === 'landmine' && (spec.motion === 'row' || spec.motion === 'hinge')) spec.gearBehind = true;   /* one side for the whole rep: chosen per frame, the bar swapped ends as the hands passed the hips */ if (spec.motion === 'carry' && (gear === 'sandbag' || gear === 'keg' || gear === 'stone') && !spec.noHug) spec.gearHug = true;   /* feat 739 — unless the carry holds it elsewhere */ } } } } catch (e) { spec = null; }   // a carried bag, keg or stone is hugged to the chest, not held by the thighs
  _rsRouted.set(variationId, spec); return spec;
}
/* RS_RIG_END */
/* ---------------- drawing ---------------- */
const RS_VIEWS = { side: { yaw: 0, pitch: 0 }, three: { yaw: 26, pitch: 9 }, front: { yaw: -80, pitch: 6 }, back: { yaw: 80, pitch: 6 } };
const RS_MAT = {
  skin: ['#ffe08a', '#d9a22e', '#7d520c'], skinFar: ['#e2bd62', '#b17f1c', '#5f3d08'],   // feat 622 — cast in gold
  shorts: ['#363c4e', '#262b3a', '#1a1e2a'], shoe: ['#5a5f68', '#32363d', '#1b1d22'], hair: ['#e9a93c', '#a8660f', '#553005'], mane: ['#f3bb4e', '#cf8f25', '#9a6410'], skinS: ['#ffe08a', '#e6b445', '#b98a26'], skinFarS: ['#e2bd62', '#c2932e', '#96701c'],
  pad: ['#59607a', '#333a50', '#161a26'], wall: ['#3a3f4a', '#2c3039', '#20232a'], mat: ['#4b6a8c', '#34506e', '#223649'], swiss: ['#8fc0ea', '#4f8fc9', '#275a8c'],
  canvas: ['#c2b084', '#8f7f56', '#574b30'], lens: ['#5a6474', '#1f2530', '#06080b'], steel: ['#f4f6f8', '#aeb6bf', '#5d6670'], iron: ['#6b7078', '#3b3f46', '#1d1f24'], machine: ['#7fa0c4', '#4a6c93', '#2a4563'],
  wood: ['#c9a071', '#a57b4d', '#7a5632'], band: ['#f1c14a', '#d19a1c', '#96690a'], loop: ['#a77be6', '#7748c0', '#432774'],   /* feat 747 — a loop band round the body: violet, so it shows on the gold figure */ floss: ['#5fe0c4', '#22a68c', '#0e5c4e'],   /* feat 763 — a voodoo floss band wrapped round a limb: teal, not red, which is the colour of a working muscle */ cable: ['#d5d8dc', '#8c939b', '#4b5158'],
  p25: ['#f0625a', '#c9302c', '#8a1b18'], p20: ['#5b9bea', '#2c6cc4', '#17427f'], p15: ['#f4d35e', '#d6a91c', '#96730a'], p10: ['#5fc27a', '#2f9a4e', '#1a6630'], p5: ['#f2f2f2', '#bdbdbd', '#7a7a7a'],
};
const RS_MUSCLE_IDLE = '#b0584c', RS_MUSCLE_HOT = '#ff3b2f';
/* feat 649 — THE AVATAR. Each figure has its own look: a skin (a statue material or a natural tone, or any colour),
   a hair colour, a hair style and a hat. Gold skin with the gold mane is the default and is drawn from the hand-picked
   tones exactly as before; every other skin is DERIVED from one colour (lit, mid, shadow, the far side, the soft
   variants, and its own warm shadow and rim light, which for gold are constants). A stored look is outside data (it
   syncs), so rsLook takes only names it knows and six-digit hex colours. */
[RS_MAT.skin, RS_MAT.skinFar, RS_MAT.skinS, RS_MAT.skinFarS].forEach(m => { m.sk = true; m.metal = true; });   // feat 664 — gold is polished metal
const RS_SKIN_TONES = { gold: null, bronze: '#b06a35', silver: '#aab1bb', marble: '#dcd6ca', porcelain: '#f0cdb4', fair: '#e2b08c', tan: '#c68a5c', brown: '#96603a', deep: '#6a4128', ebony: '#472c20' };
const RS_HAIR_TONES = { gold: null, black: '#2a2523', brown: '#5b3a21', blonde: '#d8b266', red: '#a44420', grey: '#8f9296', white: '#e8e6e1', blue: '#3b6fc4', pink: '#d55c9a' };
const RS_HAT_TONES = { red: '#c9302c', blue: '#2c6cc4', green: '#2f9a4e', black: '#2b2d33', white: '#e9e9e6', purple: '#7a4fc0' };
/* feat 650 — THE WARDROBE. A hat, a hair style or a beard is a list of parts in the head's own frame (forward, up,
   sideways; the skull is about 9.4 across and its top is at 11 up), so a new one is a few lines of numbers:
     ['r', up, ring, r, from, to, step, mat]            a ring of balls round the head (0 = the front, degrees)
     ['v', up0, up1, ring0, ring1, r0, r1, from, to, step, mat]   a ring of staves (a crown, a cone, a top hat)
     ['o', up, ring, r, from, to, step, mat]            a smooth hoop round the head (a band, a brim's edge)
     ['a', fwd, R, r, from, to, step, mat]              an arc of balls over the top, ear to ear;  ['A', …] the same, smooth
     ['C', up0, up1, r0, r1, mat]                       one smooth round crown standing on the head, flat at both ends (a cone when r1 is small)
     ['b', fwd, up, side, r, mat]   a ball      ['q', …]  the same on both sides
     ['c', f0, u0, s0, f1, u1, s1, r0, r1, mat]   a capsule      ['s', …]  the same on both sides
   mat: h the hat colour, a its darker trim, m the hair colour, g gold, w white, k black, r red, s steel, d wood.
   A hat's `cover` says what hair it hides: 'top' (a cap) or 'all' (a helmet). A hair style has a `base` (the skull cap
   of locks: full, crop or none), `pieces` on top (hidden by a hat that covers), `low` (never hidden) and `post` (what
   hangs behind). */
const _hd = m => [['r', 10.4, 3.6, 4.9, 0, 359, 60, m], ['r', 8.0, 7.3, 4.6, 15, 359, 30, m], ['r', 5.6, 9.1, 3.7, 48, 312, 24, m], ['r', 6.9, 8.9, 2.9, -36, 36, 18, m]];   // a dome that sits on the skull
const _br = (up, ring, r, m) => { const out = []; for (let g = ring; g > 9.2; g -= r * 1.5) out.push(['o', up + (ring - g) * 0.06, g, r, 0, 359, 20, m]); return out; };                                                      // a brim
const _pk = (dir, m) => [-4.8, 0, 4.8].map(z => ['c', dir * 7.4, 4.9, z, dir * 15.6, 3.6, z * 0.82, 2.4, 1.8, m]);                   // a peak, front (1) or back (-1)
const _mo = [['s', 8.8, -3.6, 0.3, 8.2, -4.4, 3.6, 1.3, 0.8, 'm']];                                                                 // a moustache
const RS_HAT_X = {
  backcap: { cover: 'top', pieces: _hd('h').concat(_pk(-1, 'h'), [['b', -0.4, 14.2, 0, 1.5, 'h']]) },
  visor: { pieces: [['r', 5.4, 9.5, 1.9, -110, 110, 20, 'h']].concat(_pk(1, 'h')) },
  flatcap: { cover: 'top', pieces: [['r', 8.8, 5.6, 5.0, 0, 359, 60, 'h'], ['r', 6.6, 9.0, 3.6, 30, 330, 25, 'h'], ['b', 9.0, 6.8, 0, 4.2, 'h'], ['c', 9, 5.2, -3.5, 13, 4.6, -3, 1.9, 1.5, 'a'], ['c', 9, 5.2, 3.5, 13, 4.6, 3, 1.9, 1.5, 'a']] },
  peaked: { cover: 'top', pieces: _hd('h').concat([['r', 10.2, 8.8, 3.0, 0, 359, 24, 'h'], ['o', 6.2, 9.4, 1.5, 0, 359, 20, 'k'], ['b', 9.6, 8.4, 0, 1.6, 'g']], _pk(1, 'k')) },
  sailor: { cover: 'top', pieces: [['C', 5.6, 9.2, 9.4, 10.8, 'w'], ['C', 9.2, 12.4, 9.0, 8.0, 'w'], ['o', 9.2, 10.8, 1.1, 0, 359, 20, 'h']] },
  bucket: { cover: 'top', pieces: [['C', 6.0, 11.6, 10.0, 8.6, 'h'], ['o', 4.6, 11.8, 2.4, 0, 359, 20, 'h'], ['o', 5.0, 9.8, 2.2, 0, 359, 20, 'h']] },
  bowler: { cover: 'top', pieces: _hd('h').concat(_br(5.0, 11.8, 2.2, 'h'), [['o', 6.4, 9.5, 1.5, 0, 359, 20, 'a']]) },
  fedora: { cover: 'top', pieces: [['C', 5.6, 12.8, 9.6, 8.0, 'h'], ['c', -5, 13.0, 0, 5, 13.0, 0, 2.6, 2.2, 'a'], ['o', 6.6, 9.7, 1.5, 0, 359, 20, 'a']].concat(_br(5.2, 13.0, 2.2, 'h')) },
  cowboy: { cover: 'top', pieces: [['C', 5.6, 13.6, 9.6, 7.6, 'h'], ['c', -4.5, 13.8, 0, 4.5, 13.8, 0, 2.6, 2.2, 'a'], ['o', 6.6, 9.7, 1.5, 0, 359, 20, 'd'], ['o', 5.4, 14.8, 2.2, 0, 359, 18, 'h'], ['o', 5.3, 12.0, 2.2, 0, 359, 20, 'h'], ['o', 5.2, 9.8, 2.2, 0, 359, 20, 'h'], ['q', 0, 7.6, 15.4, 2.4, 'h'], ['q', 0, 9.4, 15.0, 1.8, 'h']] },
  tophat: { cover: 'top', pieces: [['C', 5.6, 17.6, 9.0, 9.6, 'h'], ['o', 7.0, 9.3, 1.7, 0, 359, 20, 'a']].concat(_br(5.2, 12.4, 2.2, 'h')) },
  boater: { cover: 'top', pieces: [['C', 5.6, 11.8, 9.8, 9.8, 'h'], ['o', 7.4, 10.0, 1.6, 0, 359, 20, 'r']].concat(_br(5.2, 13.6, 2.0, 'h')) },
  sombrero: { cover: 'top', pieces: [['C', 5.6, 15.0, 9.2, 3.4, 'h'], ['b', 0, 15.4, 0, 3.4, 'h'], ['o', 5.0, 17.6, 2.4, 0, 359, 15, 'h'], ['o', 4.8, 14.6, 2.4, 0, 359, 18, 'h'], ['o', 4.8, 11.6, 2.4, 0, 359, 20, 'h'], ['o', 6.4, 19.4, 1.5, 0, 359, 15, 'a'], ['o', 7.0, 8.8, 1.4, 0, 359, 24, 'a']] },
  pith: { cover: 'top', pieces: _hd('h').concat([['o', 4.8, 12.2, 2.4, 0, 359, 20, 'h'], ['o', 5.0, 10.0, 2.2, 0, 359, 20, 'h'], ['b', 0, 15.0, 0, 1.6, 'h'], ['o', 6.6, 9.5, 1.4, 0, 359, 20, 'a']]) },
  beret: { cover: 'top', pieces: [['C', 6.4, 9.4, 9.6, 11.4, 'h'], ['r', 10.2, 5.4, 5.0, 0, 359, 45, 'h'], ['b', 2, 10.6, 3, 6.4, 'h'], ['o', 6.0, 9.4, 1.8, 0, 359, 20, 'a'], ['c', 0, 13.6, 0, 0, 15.4, 0, 0.6, 0.5, 'h']] },
  fez: { cover: 'top', pieces: [['C', 6.0, 13.8, 8.8, 7.2, 'h'], ['c', 0, 14.2, 0, -6, 13.4, 3, 0.6, 0.6, 'k'], ['c', -6, 13.4, 3, -7.4, 8, 3.6, 0.6, 1.3, 'k']] },
  turban: { cover: 'top', pieces: [['r', 6.4, 9.6, 4.2, 0, 359, 24, 'h'], ['r', 9.6, 7.4, 4.8, 10, 359, 36, 'h'], ['r', 12.2, 3.4, 4.6, 0, 359, 72, 'h'], ['b', 9.8, 8.2, 0, 1.6, 'g']] },
  ushanka: { cover: 'all', pieces: _hd('h').concat([['q', 0, -1, 9.9, 4.2, 'h'], ['q', 0.4, -5.2, 9.3, 3.5, 'h'], ['o', 6.4, 9.7, 2.8, -100, 100, 20, 'a']]) },
  santa: { cover: 'top', pieces: [['o', 5.8, 9.6, 2.9, 0, 359, 18, 'w'], ['C', 6.6, 13.0, 9.6, 5.4, 'h'], ['c', 0, 13, 0, -7, 15.2, 4, 4.6, 2.6, 'h'], ['c', -7, 15.2, 4, -12, 9.4, 6, 2.6, 1.4, 'h'], ['b', -12.4, 7.6, 6.2, 2.6, 'w']] },
  chef: { cover: 'top', pieces: [['C', 5.6, 10.0, 9.6, 9.6, 'w'], ['r', 12.8, 6.6, 5.4, 0, 359, 45, 'w'], ['b', 0, 16.0, 0, 6.4, 'w']] },
  party: { pieces: [['C', 7.2, 22.0, 6.6, 0.6, 'h'], ['b', 0, 22.8, 0, 1.9, 'w'], ['o', 8.0, 6.4, 1.3, 0, 359, 30, 'a'], ['o', 13.0, 4.2, 1.0, 0, 359, 40, 'w']] },
  wizard: { cover: 'top', pieces: [['C', 5.8, 20.0, 9.2, 2.6, 'h'], ['c', 0, 20, 0, -4.5, 26, 0, 2.6, 0.5, 'h'], ['o', 7.0, 8.9, 1.5, 0, 359, 20, 'g'], ['b', 8.4, 12, 3, 1.1, 'g'], ['b', 5.6, 15.4, -3.4, 0.9, 'g']].concat(_br(5.2, 14.0, 2.3, 'h')) },
  cone: { cover: 'top', pieces: [['C', 6.0, 22.0, 7.8, 1.6, 'h'], ['o', 12.6, 5.4, 1.5, 0, 359, 30, 'w'], ['o', 17.0, 3.7, 1.3, 0, 359, 40, 'w']].concat(_br(5.4, 11.4, 2.2, 'h')) },
  mortarboard: { cover: 'top', pieces: [['C', 6.4, 11.4, 9.3, 8.6, 'h']].concat([-9, -4.5, 0, 4.5, 9].map(z => ['c', -10, 12.2, z, 10, 12.2, z, 2.4, 2.4, 'h']), [['b', 0, 14.2, 0, 1.2, 'g'], ['c', 0, 14.2, 0, 8, 13.2, 9.6, 0.5, 0.5, 'g'], ['c', 8, 13.2, 9.6, 8.6, 6, 10, 0.5, 1.3, 'g']]) },
  crown: { pieces: [['o', 6.2, 9.6, 2.2, 0, 359, 18, 'g'], ['o', 8.4, 9.7, 1.6, 0, 359, 18, 'g'], ['v', 8.4, 14.0, 9.7, 10.2, 2.6, 0.7, 0, 359, 45, 'g'], ['r', 14.4, 10.2, 1.3, 0, 359, 45, 'r'], ['r', 7.2, 10.4, 1.1, 22.5, 359, 45, 'h']] },
  tiara: { pieces: [['r', 6.6, 9.4, 1.5, -70, 70, 14, 's'], ['c', 9.2, 7.5, 0, 9.8, 11, 0, 1.4, 0.4, 's'], ['b', 9.9, 11.6, 0, 1.2, 'r']] },
  laurel: { pieces: [['v', 5.0, 7.4, 9.7, 9.9, 1.6, 0.5, 35, 325, 14.5, 'h'], ['v', 5.4, 3.4, 9.8, 10.0, 1.4, 0.5, 42, 318, 23, 'a'], ['o', 5.2, 9.5, 0.8, 35, 325, 14.5, 'd']] },
  flowers: { pieces: [['r', 6.2, 9.6, 2.2, 0, 359, 30, 'h'], ['r', 6.2, 9.6, 2.0, 15, 359, 30, 'w'], ['r', 6.2, 9.6, 0.9, 0, 359, 30, 'g']] },
  halo: { pieces: [['o', 15.6, 7.2, 1.3, 0, 359, 15, 'g']] },
  hardhat: { cover: 'top', pieces: _hd('h').concat([['c', -7, 11.6, 0, 7, 11.6, 0, 2.0, 2.0, 'h'], ['o', 5.4, 11.4, 2.0, -80, 80, 16, 'h']]) },
  miner: { cover: 'top', pieces: _hd('h').concat([['c', -7, 11.6, 0, 7, 11.6, 0, 2.0, 2.0, 'h'], ['o', 5.4, 11.4, 2.0, -80, 80, 16, 'h'], ['b', 9.8, 9.0, 0, 2.5, 'g'], ['o', 6.4, 9.5, 1.3, 0, 359, 20, 'k']]) },
  helmet: { cover: 'all', pieces: _hd('h').concat([['r', 2.4, 9.8, 3.6, 60, 300, 24, 'h'], ['r', -1.2, 9.4, 3.2, 80, 280, 25, 'h'], ['c', -8, 11.8, 0, 8, 11.2, 0, 1.6, 1.6, 'w']]) },
  knight: { cover: 'all', pieces: _hd('s').concat([['r', 2.4, 9.8, 3.6, 30, 330, 24, 's'], ['r', -1.2, 9.4, 3.2, 40, 320, 25, 's'], ['o', 2.4, 9.9, 1.3, -44, 44, 11, 'k'], ['c', -2, 11.4, 0, -8, 18.5, 0, 3.0, 1.8, 'h'], ['c', -8, 18.5, 0, -14, 14.5, 0, 1.8, 0.8, 'h']]) },
  spartan: { cover: 'top', pieces: _hd('g').concat([7.5, 5, 2.5, 0, -2.5, -5, -7.5, -10].map(x => ['c', x, 11 - Math.abs(x) * 0.25, 0, x * 1.2, 18.5 - Math.abs(x) * 0.3, 0, 3.0, 2.2, 'h']), [['q', 3, 0, 9.6, 3.2, 'g']]) },
  viking: { cover: 'top', pieces: _hd('s').concat([['o', 5.2, 9.4, 1.8, 0, 359, 20, 'd'], ['s', 0, 7, 9, 0, 11.4, 14.4, 2.6, 1.8, 'w'], ['s', 0, 11.4, 14.4, 0, 17, 13.6, 1.8, 0.4, 'w']]) },
  pirate: { cover: 'top', pieces: _hd('h').concat([['o', 7.6, 11.6, 2.8, -55, 55, 22, 'h'], ['o', 7.6, 11.6, 2.8, 65, 175, 22, 'h'], ['o', 7.6, 11.6, 2.8, 185, 295, 22, 'h'], ['o', 5.6, 9.8, 2.2, 0, 359, 20, 'h'], ['b', 11.6, 9.4, 0, 1.7, 'w'], ['o', 10.0, 11.4, 0.8, -55, 55, 22, 'g']]) },
  jester: { cover: 'top', pieces: _hd('a').concat([['s', 0, 9, 4, 0, 15.5, 11, 4.2, 2.0, 'h'], ['s', 0, 15.5, 11, 0, 11, 16.5, 2.0, 1.0, 'h'], ['q', 0, 9.6, 17.0, 1.7, 'g'], ['o', 5.8, 9.5, 1.5, 0, 359, 20, 'g']]) },
  propeller: { cover: 'top', pieces: _hd('h').concat([['c', 0, 13.4, 0, 0, 16.6, 0, 0.7, 0.7, 'k'], ['c', 0, 16.8, -6.4, 0, 16.8, 6.4, 1.5, 1.5, 'g'], ['c', -6.4, 16.8, 0, 6.4, 16.8, 0, 1.5, 1.5, 'r']]) },
  headphones: { pieces: [['A', 0, 12.0, 1.5, -80, 80, 16, 'k'], ['q', 0, -0.4, 10.8, 4.2, 'h'], ['q', 0, -0.4, 12.4, 2.6, 'k']] },
  goggles: { pieces: [['o', 5.8, 9.5, 1.3, 30, 330, 20, 'k'], ['q', 8.6, 5.8, 3.4, 2.7, 's'], ['q', 9.0, 5.8, 3.4, 1.8, 'h']] },
  bunny: { pieces: [['A', 0, 11.4, 1.2, -60, 60, 15, 'w'], ['s', 0, 10.6, 4, 0, 20.5, 6.2, 2.7, 2.0, 'w'], ['s', 1.2, 12, 4.3, 1.2, 19, 6.0, 1.3, 0.9, 'h']] },
  cat: { pieces: [['s', 0, 9.6, 5.6, 0, 14.4, 7.8, 3.0, 0.6, 'h'], ['s', 1.0, 10, 5.8, 1.0, 13, 7.2, 1.5, 0.4, 'w']] },
  horns: { pieces: [['s', 3, 9.6, 5, 4, 12.4, 7.2, 2.0, 1.3, 'h'], ['s', 4, 12.4, 7.2, 3.4, 15.6, 6.6, 1.3, 0.3, 'h']] },
  antlers: { pieces: [['s', 0, 10, 4, 0, 16, 8, 1.3, 1.0, 'd'], ['s', 0, 13, 6, 3.4, 17, 6.4, 0.9, 0.4, 'd'], ['s', 0, 16, 8, -2, 20.5, 10, 0.9, 0.4, 'd'], ['s', 0, 16, 8, 1.4, 19.5, 12.4, 0.9, 0.4, 'd']] },
  unicorn: { pieces: [['c', 8, 8.2, 0, 11, 13, 0, 2.1, 1.3, 'w'], ['c', 11, 13, 0, 13.6, 17.6, 0, 1.3, 0.3, 'w'], ['o', 6.0, 9.5, 1.2, 0, 359, 24, 'h']] },
  antenna: { pieces: [['A', 0, 11.4, 1.1, -50, 50, 10, 'k'], ['s', 0, 10.6, 4, 0, 17, 7, 0.5, 0.5, 'k'], ['q', 0, 17.8, 7.3, 1.9, 'h']] },
  mushroom: { cover: 'top', pieces: [['r', 12.6, 4.4, 6.0, 0, 359, 60, 'h'], ['r', 9.6, 10.0, 5.4, 0, 359, 30, 'h'], ['o', 7.0, 12.6, 2.6, 0, 359, 18, 'h'], ['b', 0, 15.6, 0, 5.4, 'h'], ['r', 11.4, 9.4, 2.0, 20, 359, 72, 'w'], ['r', 15.4, 4.4, 1.8, 50, 359, 120, 'w'], ['o', 5.8, 8.8, 2.4, 0, 359, 20, 'w']] },
  ufo: { pieces: [['o', 13.0, 14.0, 1.6, 0, 359, 15, 's'], ['o', 13.2, 11.0, 2.2, 0, 359, 18, 's'], ['o', 13.4, 7.6, 2.4, 0, 359, 24, 's'], ['b', 0, 14.4, 0, 5.6, 'h'], ['r', 12.2, 13.0, 0.9, 0, 359, 45, 'g'], ['c', 0, 10.8, 0, 0, 12.6, 0, 1.2, 1.2, 'k']] },
  aviator: { cover: 'all', pieces: _hd('d').concat([['r', 2.4, 9.8, 3.6, 60, 300, 24, 'd'], ['q', 0.6, -3.4, 9.3, 3.4, 'd'], ['o', 7.6, 9.6, 1.2, 0, 359, 20, 'k'], ['q', 8.2, 7.8, 3.4, 2.7, 's'], ['q', 8.6, 7.8, 3.4, 1.8, 'h']]) },
  tinfoil: { cover: 'top', pieces: [['v', 5.8, 15.5, 8.6, 1.6, 3.0, 1.6, 0, 359, 40, 's'], ['v', 6.4, 10.0, 9.4, 10.6, 1.6, 0.4, 20, 359, 40, 's'], ['c', 0, 15.5, 0, 2.5, 19, 1, 1.6, 0.3, 's']] },
  pail: { cover: 'top', pieces: [['C', 5.4, 15.6, 9.6, 11.0, 's'], ['o', 15.8, 10.9, 1.2, 0, 359, 20, 's'], ['o', 9.0, 10.2, 0.7, 0, 359, 20, 'k'], ['A', 0, 20.5, 0.6, -32, 32, 8, 'k'], ['s', 0, 15.8, 10.9, 0, 17.4, 10.9, 0.6, 0.6, 'k']] },
  feather: { pieces: [['o', 5.6, 9.5, 1.6, 0, 359, 18, 'd'], ['c', -6, 6, 6.6, -9, 15, 8.4, 0.5, 0.4, 'w'], ['c', -6.6, 8, 7.0, -9.4, 18.5, 8.8, 2.4, 0.5, 'h'], ['b', -5.8, 6, 6.8, 1.3, 'g']] },
  sprout: { pieces: [['c', 0, 11, 0, 0, 15, 0, 0.7, 0.6, 'h'], ['s', 0, 15, 0, 0, 18.4, 5.2, 0.8, 2.6, 'h'], ['s', 0, 18.4, 5.2, 0, 17.6, 8.4, 2.6, 0.3, 'h']] },
  earmuffs: { pieces: [['A', 0, 11.8, 1.2, -80, 80, 16, 'k'], ['q', 0, -0.6, 10.8, 4.6, 'h'], ['r', -0.6, 0, 0, 0, 0, 1, 'h']].slice(0, 2).concat([[-2.6, 1.6], [2.6, 1.6], [-2.6, -2.8], [2.6, -2.8]].map(o => ['q', o[0], o[1], 11.6, 2.6, 'h'])) },
  witch: { cover: 'top', pieces: [['C', 5.8, 17.0, 9.2, 3.6, 'h'], ['c', 0, 17, 0, -3, 22, 2, 3.4, 1.6, 'h'], ['c', -3, 22, 2, -8, 23.5, 4, 1.6, 0.4, 'h'], ['o', 7.0, 8.9, 1.6, 0, 359, 20, 'k'], ['b', 8.9, 7.0, 0, 1.7, 'g']].concat(_br(5.0, 16.5, 2.3, 'h')) },
  nightcap: { cover: 'top', pieces: [['o', 5.8, 9.6, 2.4, 0, 359, 18, 'h'], ['C', 6.6, 12.4, 9.6, 5.8, 'h'], ['c', 0, 12.4, 0, -6, 15.5, -3, 4.8, 2.8, 'h'], ['c', -6, 15.5, -3, -13, 11, -5, 2.8, 1.6, 'h'], ['c', -13, 11, -5, -15.5, 3, -6, 1.6, 0.8, 'h'], ['b', -15.8, 1.6, -6, 2.2, 'w']] },
  bow: { pieces: [['s', -3, 11.2, 0.5, -3, 13.8, 6.2, 1.2, 3.3, 'h'], ['b', -3, 11.4, 0, 1.9, 'a']] },
};
const RS_HAIR_X = {
  buzz: { base: 'crop', kr: 0.6 },
  curly: { base: 'full', kr: 1.28 },
  afro: { base: 'none', pieces: [['r', 11.6, 4.6, 6.4, 0, 359, 60, 'm'], ['r', 8.0, 9.4, 6.4, 0, 359, 36, 'm'], ['b', 6.2, 12.2, 0, 5.4, 'm']], low: [['r', 3.4, 11.4, 5.8, 50, 310, 32, 'm'], ['r', -1.2, 10.0, 4.8, 110, 250, 35, 'm']] },
  puffs: { base: 'crop', pieces: [['q', -1, 10.4, 8.6, 6.2, 'm']] },
  twinbuns: { base: 'full', pieces: [['q', -2, 11.4, 6.6, 4.6, 'm']] },
  topknot: { base: 'crop', pieces: [['b', -1, 13.6, 0, 4.2, 'm'], ['b', -1, 11.4, 0, 2.6, 'm']] },
  quiff: { base: 'crop', kr: 0.9, pieces: [['b', 7.2, 11.0, 0, 4.6, 'm'], ['b', 4.2, 12.8, 0, 4.4, 'm'], ['b', 0.4, 12.2, 0, 4.0, 'm']] },
  flattop: { base: 'crop', pieces: [['v', 9, 13.2, 6.4, 7.0, 2.7, 2.7, 0, 359, 40, 'm'], ['b', 0, 12.6, 0, 5.0, 'm']] },
  bowl: { base: 'none', pieces: [['r', 9.6, 3.6, 4.8, 0, 359, 60, 'm'], ['r', 6.2, 8.6, 4.8, 0, 359, 26, 'm']], low: [['r', 3.4, 9.5, 3.6, 0, 359, 22, 'm']] },
  fringe: { base: 'full', low: [['r', 5.6, 9.3, 3.0, -60, 60, 20, 'm']] },
  bob: { base: 'full', low: [['r', -2.5, 9.6, 4.2, 60, 300, 24, 'm'], ['r', -6.5, 9.2, 3.6, 70, 290, 27, 'm']] },
  undercut: { base: 'none', pieces: [['r', 9.6, 3.6, 4.6, 0, 359, 60, 'm'], ['r', 7.4, 7.0, 4.2, 0, 359, 36, 'm'], ['b', 6.4, 9.6, 0, 3.4, 'm']] },
  horseshoe: { base: 'none', low: [['r', 1.5, 9.2, 3.6, 70, 290, 24, 'm'], ['r', -2.6, 8.2, 3.4, 110, 250, 28, 'm']] },
  beehive: { base: 'full', pieces: [['r', 12.6, 5.6, 5.6, 0, 359, 45, 'm'], ['r', 16.4, 4.6, 5.2, 20, 359, 60, 'm'], ['r', 20.0, 3.0, 4.6, 0, 359, 90, 'm'], ['b', 0, 22.6, 0, 3.6, 'm']] },
  sidesweep: { base: 'full', low: [['c', 8.6, 6.6, -7.5, 9.4, 4.6, 1, 3.2, 3.0, 'm'], ['c', 9.4, 4.6, 1, 7.4, 1.6, 8.2, 3.0, 2.0, 'm']] },
  ringlets: { base: 'full', post: [50, 80, 110, 250, 280, 310].reduce((a, th) => a.concat([2, -2, -6, -10, -14].map((u, k) => ['b', (9.6 + (k % 2) * 1.6) * Math.cos(th * Math.PI / 180), u, (9.6 + (k % 2) * 1.6) * Math.sin(th * Math.PI / 180), 2.5 - k * 0.2, 'm'])), []) },
  mohawk: { base: 'none', pieces: [8, 5, 2, -1, -4, -7, -9.5].map(x => ['c', x, 10.4 - Math.abs(x) * 0.2, 0, x * 1.12, 17.5 - Math.abs(x) * 0.3, 0, 2.3, 1.2, 'm']) },
  liberty: { base: 'none', pieces: [8, 4, 0, -4, -8].map(x => ['c', x * 0.9, 10, 0, x * 1.7, 22 - Math.abs(x) * 0.6, 0, 1.7, 0.2, 'm']) },
  spikes: { base: 'crop', pieces: [['v', 8.6, 14.6, 5.0, 8.6, 1.8, 0.3, 0, 359, 45, 'm'], ['c', 0, 11, 0, 0, 17, 0, 1.8, 0.3, 'm']] },
  mullet: { base: 'crop', post: 'mane' },
  long: { base: 'full', post: [-7, -3.5, 0, 3.5, 7].reduce((a, z) => a.concat([['c', -8.4, -2, z, -10.5, -14, z * 1.1, 3.6, 3.2, 'm'], ['c', -10.5, -14, z * 1.1, -10, -26, z * 1.15, 3.2, 1.6, 'm']]), []) },
  dreads: { base: 'full', post: [['v', 2, -16, 9.0, 11.0, 1.5, 1.2, 70, 290, 20, 'm']] },
  braid: { base: 'full', post: [[-9.5, 3, 3.4], [-11, -2, 3.2], [-11.5, -7, 3.0], [-11.5, -12, 2.8], [-11.5, -17, 2.5], [-11.5, -21.5, 2.0]].map(q => ['b', q[0], q[1], 0, q[2], 'm']).concat([['b', -11.5, -24.4, 0, 1.3, 'r']]) },
  pigtails: { base: 'full', post: [['s', -2, 2, 9.5, -3, -9, 12.5, 3.4, 2.8, 'm'], ['s', -3, -9, 12.5, -3, -17, 12, 2.8, 1.2, 'm'], ['q', -2, 1.8, 10.2, 1.7, 'r']] },
  lowpony: { base: 'full', post: [['c', -9.5, -1, 0, -13, -10, 0, 3.4, 3.0, 'm'], ['c', -13, -10, 0, -12.5, -20, 0, 3.0, 1.2, 'm'], ['b', -9.8, -1.4, 0, 1.8, 'r']] },
  sidepony: { base: 'full', post: [['c', -3, 3, 9.6, -5, -6, 13, 3.4, 3.0, 'm'], ['c', -5, -6, 13, -5, -15, 13, 3.0, 1.2, 'm'], ['b', -3, 2.6, 10.2, 1.8, 'r']] },
};
const RS_BEARD_X = {
  none: [],
  moustache: _mo,
  handlebar: _mo.concat([['s', 8.2, -4.4, 3.6, 8.4, -2.4, 5.6, 0.8, 0.3, 'm']]),
  walrus: [['s', 8.8, -3.4, 0.2, 8.2, -5.2, 3.0, 2.0, 1.7, 'm'], ['s', 8.2, -5.2, 3.0, 7.6, -7.8, 3.8, 1.7, 0.7, 'm']],
  soulpatch: [['b', 8.6, -7, 0, 1.1, 'm']],
  goatee: _mo.concat([['b', 7.6, -9.4, 0, 2.8, 'm']]),
  chinstrap: [['q', 3, -8.4, 6.2, 1.6, 'm'], ['q', 0.8, -5, 8.2, 1.5, 'm'], ['q', 5.6, -10, 3.4, 1.6, 'm'], ['b', 7, -11, 0, 1.7, 'm']],
  chops: [['q', 2.2, -5.5, 7.8, 3.0, 'm'], ['q', 0.4, -2, 8.8, 2.6, 'm'], ['q', 4.6, -7.4, 6, 2.6, 'm']],
  full: _mo.concat([['q', 5.2, -7.5, 5.2, 3.2, 'm'], ['q', 2.2, -5.5, 7.6, 3.0, 'm'], ['q', 0.2, -2.5, 8.6, 2.4, 'm'], ['b', 7.4, -10, 0, 3.4, 'm'], ['q', 6.6, -8.6, 3, 3.0, 'm']]),
  longbeard: _mo.concat([['q', 5.2, -7.5, 5.2, 3.2, 'm'], ['q', 2.2, -5.5, 7.6, 3.0, 'm'], ['q', 0.2, -2.5, 8.6, 2.4, 'm'], ['b', 7.4, -10, 0, 3.4, 'm'], ['q', 6.6, -8.6, 3, 3.0, 'm'], ['c', 7, -11, 0, 7.6, -20, 0, 3.6, 1.2, 'm']]),
};
/* feat 663 — eyewear is head-frame parts like a hat (lenses sit in front of the eyes at forward 9.3, the eyes are at
   up 1.5, side 3.6); a rim is a ring of short capsules in that plane. */
const _rim = (f, u, z, r, m, kind, n) => { const out = [], N = n || 10; for (let k = 0; k < N; k++) { const a0 = k / N * 2 * Math.PI, a1 = (k + 1) / N * 2 * Math.PI; out.push([kind || 's', f, u + r * Math.sin(a0), z + r * Math.cos(a0), f, u + r * Math.sin(a1), z + r * Math.cos(a1), 0.42, 0.42, m]); } return out; };
const _box = (f, u0, u1, z0, z1, m, w) => { const r = w || 0.45; return [['s', f, u0, z0, f, u0, z1, r, r, m], ['s', f, u1, z0, f, u1, z1, r, r, m], ['s', f, u0, z0, f, u1, z0, r, r, m], ['s', f, u0, z1, f, u1, z1, r, r, m]]; };
const _arms = m => [['c', 9.2, 2.1, -1.5, 9.2, 2.1, 1.5, 0.42, 0.42, m], ['s', 8.9, 2.5, 5.9, -0.4, 1.2, 9.4, 0.4, 0.4, m]];   // the bridge and the arms to the ears
const RS_EYE_X = {
  none: [],
  glasses: _box(9.3, 0.1, 3.0, 1.4, 5.9, 'k').concat(_arms('k')),
  round: _rim(9.3, 1.5, 3.6, 2.2, 'k').concat(_arms('k')),
  sunglasses: [['q', 9.4, 1.5, 3.6, 2.4, 'n'], ['s', 9.5, 3.3, 1.2, 9.5, 3.3, 6.0, 0.6, 0.6, 'k']].concat(_arms('k')),
  aviators: [['q', 9.4, 1.8, 3.7, 2.2, 'n'], ['q', 9.2, 0.4, 4.1, 1.8, 'n'], ['s', 9.5, 3.4, 1.4, 9.5, 3.4, 6.0, 0.35, 0.35, 'g'], ['c', 9.4, 3.0, -1.4, 9.4, 3.0, 1.4, 0.3, 0.3, 'g']].concat(_arms('g')),
  sport: [['o', 1.8, 9.7, 1.7, -62, 62, 12, 'u'], ['o', 3.5, 9.5, 0.5, -62, 62, 12, 'k'], ['s', 4.6, 1.8, 8.6, -0.4, 1.4, 9.4, 0.45, 0.45, 'k']],
  ski: [['o', 2.2, 9.9, 2.8, -58, 58, 12, 'u'], ['o', 2.2, 9.6, 1.2, 0, 359, 18, 'h'], ['o', 4.9, 10.0, 0.55, -58, 58, 12, 'k'], ['o', -0.5, 10.0, 0.55, -58, 58, 12, 'k']],
  patch: [['b', 9.3, 1.5, 3.6, 2.6, 'k'], ['o', 2.4, 9.6, 0.45, 38, 330, 18, 'k'], ['c', 8.3, 2.4, -4.8, 9.2, 3.9, 1.8, 0.45, 0.45, 'k']],   // the strap runs round the back of the head and across the brow
  monocle: _rim(9.4, 1.5, 3.6, 2.3, 'g', 'c').map(q => (q[7] = q[8] = 0.55, q)).concat([['c', 9.2, -0.7, 4.6, 6.0, -8.5, 7.6, 0.28, 0.28, 'g']]),
  threed: _box(9.3, 0.1, 3.0, 1.4, 5.9, 'w', 0.55).concat([['b', 9.2, 1.6, 3.6, 2.0, 'r'], ['b', 9.2, 1.6, -3.6, 2.0, 'u']], _arms('w')),
};
const RS_FACE = { eyeShape: ['normal', 'big', 'narrow', 'sleepy', 'closed', 'sparkle'], brows: ['normal', 'thick', 'thin', 'angry', 'worried', 'raised', 'none'], nose: ['normal', 'small', 'large', 'button', 'roman'],
  mouth: ['neutral', 'smile', 'grin', 'frown', 'open', 'determined', 'smirk'], faceShape: ['normal', 'square', 'roundface', 'narrow', 'long'], ears: ['normal', 'small', 'large', 'elf'], marks: ['none', 'freckles', 'blush', 'scar', 'warpaint'] };
const RS_EYE_TONES = { dark: null, brown: '#5a3a22', hazel: '#8a6a2c', amber: '#d8a020', green: '#3f8a4a', blue: '#3a6fc8', grey: '#8c939c', violet: '#7a52c4', red: '#c0392b' };
const RS_EYES = Object.keys(RS_EYE_X), RS_TOPS = ['none', 'croptop', 'tank', 'tee'], RS_NECKS = ['none', 'chain', 'medal', 'whistle', 'towel'], RS_BANDS = ['none', 'wrist', 'knee', 'elbow', 'wristknee'];
const RS_CLOTH_TONES = { navy: null, black: '#24262b', grey: '#7d8189', white: '#e6e6e2', red: '#b8312c', blue: '#2d63b8', green: '#2f8a4c', purple: '#6c47ad', pink: '#d0588f', orange: '#d9772a', gold: '#c99a2e' };
const RS_SHOE_TONES = { grey: null, black: '#24262b', white: '#e6e6e2', red: '#b8312c', blue: '#2d63b8', green: '#2f8a4c', pink: '#d0588f', orange: '#d9772a', gold: '#c99a2e' };
const RS_HAIR_STYLES = ['mane', 'ponytail', 'crop', 'bun', 'bald'].concat(Object.keys(RS_HAIR_X)), RS_HATS = ['none', 'cap', 'beanie', 'headband', 'bandana'].concat(Object.keys(RS_HAT_X)), RS_BEARDS = Object.keys(RS_BEARD_X);
// i18n-keys: Gold | Bronze | Silver | Marble | Porcelain | Fair | Tan | Brown | Deep | Ebony | Black | Blonde | Red | Grey | White | Blue | Pink | Green | Purple | Mane | Ponytail | Short crop | Bun | Bald | None | Cap | Beanie | Headband | Bandana
// i18n-keys: Backwards cap | Sun visor | Flat cap | Peaked cap | Sailor cap | Bucket hat | Bowler | Fedora | Cowboy hat | Top hat | Boater | Sombrero | Pith helmet | Beret | Fez | Turban | Fur hat | Santa hat | Chef's hat | Party hat | Wizard hat | Traffic cone | Mortarboard | Crown | Tiara | Laurel wreath | Flower crown | Halo | Hard hat | Miner's helmet | Sports helmet | Knight's helm | Crested helmet | Horned helmet | Pirate hat | Jester's cap | Propeller cap | Headphones | Goggles | Bunny ears | Cat ears | Horns | Antlers | Unicorn horn | Antennae | Bow
// i18n-keys: Buzz cut | Curly | Afro | Afro puffs | Twin buns | Top knot | Quiff | Flat top | Bowl cut | Fringe | Bob | Undercut | Bald on top | Mohawk | Liberty spikes | Spikes | Mullet | Long | Dreadlocks | Braid | Pigtails | Low ponytail | Side ponytail
// i18n-keys: Mushroom cap | Flying saucer | Aviator cap | Tinfoil hat | Bucket | Feather band | Sprout | Earmuffs | Witch hat | Nightcap | Beehive | Side sweep | Ringlets | Walrus moustache
// i18n-keys: Eyewear | Top | Neck | Bands | Kit colour | Shorts | Shoes | Glasses | Round glasses | Sunglasses | Aviators | Sports shades | Ski goggles | Eye patch | Monocle | 3D glasses | Crop top | Tank top | T-shirt | Gold chain | Medal | Whistle | Towel | Wristbands | Knee sleeves | Elbow sleeves | Wristbands and knee sleeves | Navy | Orange
// i18n-keys: Face | Head | Clothes | Saved | Eyes | Eye colour | Brows | Nose | Mouth | Face shape | Ears | Marks | Normal | Big | Narrow | Sleepy | Closed | Sparkly | Dark | Hazel | Amber | Violet | Thick | Thin | Angry | Worried | Raised | Small | Large | Button | Roman | Neutral | Smile | Grin | Frown | Open | Determined | Smirk | Square | Round | Long | Elf | Freckles | Blush | Scar | War paint
// i18n-keys: Moustache | Handlebar moustache | Soul patch | Goatee | Chinstrap | Mutton chops | Full beard | Long beard
const RS_AV_LABEL = { gold: 'Gold', bronze: 'Bronze', silver: 'Silver', marble: 'Marble', porcelain: 'Porcelain', fair: 'Fair', tan: 'Tan', brown: 'Brown', deep: 'Deep', ebony: 'Ebony', black: 'Black', blonde: 'Blonde', red: 'Red', grey: 'Grey', white: 'White', blue: 'Blue', pink: 'Pink', green: 'Green', purple: 'Purple',
  mane: 'Mane', ponytail: 'Ponytail', crop: 'Short crop', bun: 'Bun', bald: 'Bald', none: 'None', cap: 'Cap', beanie: 'Beanie', headband: 'Headband', bandana: 'Bandana',
  backcap: 'Backwards cap', visor: 'Sun visor', flatcap: 'Flat cap', peaked: 'Peaked cap', sailor: 'Sailor cap', bucket: 'Bucket hat', bowler: 'Bowler', fedora: 'Fedora', cowboy: 'Cowboy hat', tophat: 'Top hat', boater: 'Boater', sombrero: 'Sombrero', pith: 'Pith helmet', beret: 'Beret', fez: 'Fez', turban: 'Turban', ushanka: 'Fur hat', santa: 'Santa hat', chef: "Chef's hat", party: 'Party hat', wizard: 'Wizard hat', cone: 'Traffic cone', mortarboard: 'Mortarboard',
  crown: 'Crown', tiara: 'Tiara', laurel: 'Laurel wreath', flowers: 'Flower crown', halo: 'Halo', hardhat: 'Hard hat', miner: "Miner's helmet", helmet: 'Sports helmet', knight: "Knight's helm", spartan: 'Crested helmet', viking: 'Horned helmet', pirate: 'Pirate hat', jester: "Jester's cap", propeller: 'Propeller cap', headphones: 'Headphones', goggles: 'Goggles', bunny: 'Bunny ears', cat: 'Cat ears', horns: 'Horns', antlers: 'Antlers', unicorn: 'Unicorn horn', antenna: 'Antennae', bow: 'Bow',
  buzz: 'Buzz cut', curly: 'Curly', afro: 'Afro', puffs: 'Afro puffs', twinbuns: 'Twin buns', topknot: 'Top knot', quiff: 'Quiff', flattop: 'Flat top', bowl: 'Bowl cut', fringe: 'Fringe', bob: 'Bob', undercut: 'Undercut', horseshoe: 'Bald on top', mohawk: 'Mohawk', liberty: 'Liberty spikes', spikes: 'Spikes', mullet: 'Mullet', long: 'Long', dreads: 'Dreadlocks', braid: 'Braid', pigtails: 'Pigtails', lowpony: 'Low ponytail', sidepony: 'Side ponytail',
  mushroom: 'Mushroom cap', ufo: 'Flying saucer', aviator: 'Aviator cap', tinfoil: 'Tinfoil hat', pail: 'Bucket', feather: 'Feather band', sprout: 'Sprout', earmuffs: 'Earmuffs', witch: 'Witch hat', nightcap: 'Nightcap', beehive: 'Beehive', sidesweep: 'Side sweep', ringlets: 'Ringlets', walrus: 'Walrus moustache',
  glasses: 'Glasses', round: 'Round glasses', sunglasses: 'Sunglasses', aviators: 'Aviators', sport: 'Sports shades', ski: 'Ski goggles', patch: 'Eye patch', monocle: 'Monocle', threed: '3D glasses',
  croptop: 'Crop top', tank: 'Tank top', tee: 'T-shirt', chain: 'Gold chain', medal: 'Medal', whistle: 'Whistle', towel: 'Towel', wrist: 'Wristbands', knee: 'Knee sleeves', elbow: 'Elbow sleeves', wristknee: 'Wristbands and knee sleeves', navy: 'Navy', orange: 'Orange',
  normal: 'Normal', big: 'Big', narrow: 'Narrow', sleepy: 'Sleepy', closed: 'Closed', sparkle: 'Sparkly', dark: 'Dark', hazel: 'Hazel', amber: 'Amber', violet: 'Violet', thick: 'Thick', thin: 'Thin', angry: 'Angry', worried: 'Worried', raised: 'Raised',
  small: 'Small', large: 'Large', button: 'Button', roman: 'Roman', neutral: 'Neutral', smile: 'Smile', grin: 'Grin', frown: 'Frown', open: 'Open', determined: 'Determined', smirk: 'Smirk', square: 'Square', roundface: 'Round', long: 'Long', elf: 'Elf',
  freckles: 'Freckles', blush: 'Blush', scar: 'Scar', warpaint: 'War paint',
  moustache: 'Moustache', handlebar: 'Handlebar moustache', soulpatch: 'Soul patch', goatee: 'Goatee', chinstrap: 'Chinstrap', chops: 'Mutton chops', full: 'Full beard', longbeard: 'Long beard' };
const _rsHex = v => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? v.toLowerCase() : null;
function rsLook(fig, over) {
  const a = over || (((typeof state !== 'undefined' && state && state.rsAvatar) || {})[fig === 'f' ? 'f' : 'm']) || {};
  const pick = (v, table, d) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(table, v)) ? v : (_rsHex(v) || d);
  return { skin: pick(a.skin, RS_SKIN_TONES, 'gold'), hair: pick(a.hair, RS_HAIR_TONES, 'gold'), style: RS_HAIR_STYLES.includes(a.style) ? a.style : (fig === 'f' ? 'ponytail' : 'mane'),
    hat: RS_HATS.includes(a.hat) ? a.hat : 'none', hatColor: pick(a.hatColor, RS_HAT_TONES, 'red'), beard: RS_BEARDS.includes(a.beard) ? a.beard : 'none',
    eyes: RS_EYES.includes(a.eyes) ? a.eyes : 'none', top: (RS_TOPS.includes(a.top) && !(fig === 'f' && a.top === 'none')) ? a.top : (fig === 'f' ? 'croptop' : 'none'),   // feat 663 — she always has a top on
    topColor: pick(a.topColor, RS_CLOTH_TONES, 'navy'), shorts: pick(a.shorts, RS_CLOTH_TONES, 'navy'), shoes: pick(a.shoes, RS_SHOE_TONES, 'grey'), neck: RS_NECKS.includes(a.neck) ? a.neck : 'none', bands: RS_BANDS.includes(a.bands) ? a.bands : 'none',
    eyeColor: pick(a.eyeColor, RS_EYE_TONES, 'dark'), ...Object.fromEntries(Object.keys(RS_FACE).map(k => [k, RS_FACE[k].includes(a[k]) ? a[k] : RS_FACE[k][0]])) };   // feat 665 — the face
}
const _rsLookC = new Map();
function rsLookMats(L) {
  const key = [L.skin, L.hair, L.hatColor, L.topColor, L.shorts, L.shoes, L.eyeColor].join('|'); let M = _rsLookC.get(key); if (M) return M;
  const W = '#ffffff', K = '#000000', hex = (table, v) => Object.prototype.hasOwnProperty.call(table, v) ? table[v] : v, sc = hex(RS_SKIN_TONES, L.skin), hc = hex(RS_HAIR_TONES, L.hair), tc = hex(RS_HAT_TONES, L.hatColor);
  M = { skin: RS_MAT.skin, skinFar: RS_MAT.skinFar, skinS: RS_MAT.skinS, skinFarS: RS_MAT.skinFarS, mane: RS_MAT.mane, eye: RS_MAT.hair, mouth: '#6b4208' };
  if (sc) { const ch = [1, 3, 5].map(i => parseInt(sc.slice(i, i + 2), 16)), dark = (0.3 * ch[0] + 0.59 * ch[1] + 0.11 * ch[2]) < 110;   /* a dark skin on the dark stage gets a brighter rim and a softer shadow, so its edge still reads */
    const lit = rsMix(sc, W, dark ? 0.5 : 0.42), sh = rsMix(sc, K, dark ? 0.4 : 0.5), mid2 = rsMix(sc, lit, 0.22), sh2 = rsMix(sc, sh, 0.4);
    const metal = L.skin === 'bronze' || L.skin === 'silver', mk = a => Object.assign(a, { sk: true, metal, warm: rsMix(sc, K, 0.5), rim: rsMix(sc, W, dark ? 0.8 : 0.55) });
    M.skin = mk([lit, sc, sh]); M.skinFar = mk([rsMix(lit, K, 0.12), rsMix(sc, K, 0.18), rsMix(sh, K, 0.24)]);
    M.skinS = mk([lit, mid2, sh2]); M.skinFarS = mk([rsMix(lit, K, 0.12), rsMix(mid2, K, 0.16), rsMix(sh2, K, 0.2)]);
    M.eye = dark ? ['#f4efe6', '#d8d0c2', '#8a8274'] : ['#6a5a4c', '#2a1d14', '#0d0806']; M.mouth = rsMix(sh, '#5a1a14', 0.45); }
  if (hc) M.mane = [rsMix(hc, W, 0.34), rsMix(hc, W, 0.08), rsMix(hc, K, 0.38)];
  M.hat = [rsMix(tc, W, 0.3), tc, rsMix(tc, K, 0.45)]; M.hat2 = [rsMix(tc, K, 0.2), rsMix(tc, K, 0.45), rsMix(tc, K, 0.68)];
  const cloth = (table, v, dflt) => { const c = hex(table, v); return c ? Object.assign([rsMix(c, W, 0.22), c, rsMix(c, K, 0.45)], { cloth: true }) : dflt; };   // feat 663 — the default is the hand-picked navy (and grey shoes), so the plain figure is unchanged
  const ec = hex(RS_EYE_TONES, L.eyeColor); M.iris = ec ? [rsMix(ec, W, 0.35), ec, rsMix(ec, K, 0.5)] : null;   // feat 665
  M.mouthM = [rsMix(M.mouth, W, 0.15), M.mouth, rsMix(M.mouth, K, 0.5)]; M.freck = [rsMix(M.mouth, W, 0.25), rsMix(M.mouth, W, 0.05), rsMix(M.mouth, K, 0.3)];
  M.shorts = cloth(RS_CLOTH_TONES, L.shorts, RS_MAT.shorts); M.top = cloth(RS_CLOTH_TONES, L.topColor, RS_MAT.shorts); M.shoe = cloth(RS_SHOE_TONES, L.shoes, RS_MAT.shoe);
  if (_rsLookC.size > 80) _rsLookC.clear(); _rsLookC.set(key, M); return M;
}
function rsProject(view, cam) {
  const free = !!view && view.yaw != null, v = free ? view : RS_VIEWS[view] || RS_VIEWS.three, cy = Math.cos(v.yaw * Math.PI / 180), sy = Math.sin(v.yaw * Math.PI / 180), cp = Math.cos(v.pitch * Math.PI / 180), sp = Math.sin(v.pitch * Math.PI / 180);
  const wideV = view === 'front' || view === 'back', K = 1.42 * ((cam && cam.k) || 1), OY = 268 + ((cam && cam.dy) || 0);
  /* a movement is slid sideways to sit in the frame, by one amount seen from the side and another seen end on; a free camera is somewhere between the two */
  const OX = free ? 150 + (cam ? (cam.dx || 0) * cy * cy + (cam.fx || 0) * sy * sy : 0) : (wideV ? 180 : 150) + (cam ? (wideV ? (cam.fx || 0) : (cam.dx || 0)) : 0);
  return p => { const x = p[0], y = p[1], z = p[2] || 0, x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    return [OX + K * x1, OY - K * (y * cp - z1 * sp), z1 * cp + y * sp, K]; };
}
const _rsMixC = new Map();
function rsMix(a, b, t) { const k = a + b + t; let v = _rsMixC.get(k); if (!v) { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); v = '#' + A.map((c, i) => Math.round(c + (B[i] - c) * t).toString(16).padStart(2, '0')).join(''); _rsMixC.set(k, v); } return v; }
let _rsUid = 0;
/* feat 628 — the second figure. The skeleton, the poses and the timing are shared (every movement was solved for one
   set of bones), so she is the same rig with a different surface: slimmer arms, neck and waist, a smaller ribcage
   and shoulders, fuller hips and glutes, a cropped top, and a ponytail in place of the mane. SC scales every radius
   and every offset of the part being drawn, so the muscles stay on the limb they belong to. */
function rsFigure() { return (typeof state !== 'undefined' && state && state.rsFigure === 'f') ? 'f' : 'm'; }
function rsScene(spec, J, view, phase, fig, look) {
  const LK = rsLook(fig, look), MT = rsLookMats(LK);
  const FEM = fig === 'f'; let SC = 1;
  const P0 = rsProject(view, spec.cam); let XF = null; const P = (q) => XF ? P0(XF(q)) : P0(q), items = [], defs = [], uid = 'rs' + ((_rsUid = (_rsUid + 1) % 1e6)) + 'g'; let gid = 0;   // ids are unique per render: several stages share a page
  const f = n => (Math.round(n * 100) / 100).toString();   /* hundredths: at tenths a long straight edge (a machine rail) moved in steps of a sixth of a pixel, which shimmered under a slow camera */
  /* feat 621 — THE LIGHTING. One key light, up and to the left of the screen, for every surface: each limb and ball is
     lit from that side whatever way it points, with a sheen where the light lands, a warm turn into shadow on skin and
     a cool rim on the dark edge. No outlines: forms are separated by their shading. Muscles are soft bellies (a
     highlight and a dark edge that fade out), and a working muscle glows from its middle instead of wearing a sticker. */
  const LX = -0.5, LY = -0.866, isSkin = m => !!m.sk;
  /* feat 664 — POLISHED METAL. A statue in gold, bronze or silver is shaded like metal, which is what makes it read sharp:
     a narrow hot glint where the light lands, the body colour, then a dark band where the floor and the room are
     reflected, a second fainter reflection, the core shadow, and a bright fresnel rim on the far edge. Skin tones,
     marble and cloth keep the soft profile. */
  const mtl = m => !!(m && m.metal), KK = '#000000', WW = '#ffffff';
  const stops = m => mtl(m) ? (m._st || (m._st = [[0, rsMix(m[1], m[0], 0.5)], [0.1, m[0]], [0.17, rsMix(m[0], WW, 0.86)], [0.22, rsMix(m[0], WW, 0.35)], [0.3, m[0]], [0.46, m[1]], [0.56, rsMix(m[2], KK, 0.3)], [0.64, m[1]], [0.78, rsMix(m[1], m[2], 0.6)], [0.9, m[2]], [1, rsMix(m[2], (m.rim || '#ffcf6a'), 0.6)]]
    .map(x => `<stop offset="${x[0]}" stop-color="${x[1]}"/>`).join(''))) : m._st || (m._st = [[0, rsMix(m[1], m[0], 0.5)], [0.14, m[0]], [0.22, rsMix(m[0], '#ffffff', (m === RS_MAT.shorts || m.cloth) ? 0.1 : isSkin(m) ? 0.62 : 0.55)], [0.31, m[0]], [0.56, m[1]], [0.72, isSkin(m) ? rsMix(m[1], (m.warm || '#8a4a00'), 0.34) : rsMix(m[1], m[2], 0.5)], [0.9, m[2]], [1, isSkin(m) ? rsMix(m[2], (m.rim || '#ffcf6a'), 0.36) : rsMix(m[2], '#7d9cc4', 0.3)]]
    .map(x => `<stop offset="${x[0]}" stop-color="${x[1]}"/>`).join(''));
  const rstops = m => mtl(m) ? (m._rs || (m._rs = [[0, rsMix(m[0], WW, 0.9)], [0.07, rsMix(m[0], WW, 0.45)], [0.16, m[0]], [0.4, m[1]], [0.52, rsMix(m[2], KK, 0.28)], [0.62, m[1]], [0.8, m[2]], [0.92, rsMix(m[2], KK, 0.15)], [1, rsMix(m[2], (m.rim || '#ffcf6a'), 0.62)]]
    .map(x => `<stop offset="${x[0]}" stop-color="${x[1]}"/>`).join(''))) : m._rs || (m._rs = [[0, rsMix(m[0], '#ffffff', (m === RS_MAT.shorts || m.cloth) ? 0.1 : isSkin(m) ? 0.66 : 0.6)], [0.12, m[0]], [0.5, m[1]], [0.72, isSkin(m) ? rsMix(m[1], (m.warm || '#8a4a00'), 0.32) : rsMix(m[1], m[2], 0.5)], [0.92, m[2]], [1, isSkin(m) ? rsMix(m[2], (m.rim || '#ffcf6a'), 0.34) : rsMix(m[2], '#7d9cc4', 0.28)]]
    .map(x => `<stop offset="${x[0]}" stop-color="${x[1]}"/>`).join(''));
  /* feat 626 — a limb used to be lit on one edge or the other, so its shading swapped sides in a single frame as it swung
     past the light's direction. Now the sheen slides across: c is how squarely the limb's +n edge faces the light
     (−1…1, taken a sixty-fourth at a time: at sixteenths a big thigh visibly stepped), and the same profile is laid out either side of wherever the sheen falls. */
  const cstops = (m, c) => { const q = Math.max(-64, Math.min(64, Math.round(c * 64))); m._cs = m._cs || {}; if (m._cs[q]) return m._cs[q];
    const kn = m._kn || (m._kn = mtl(m) ? [[0, rsMix(m[0], WW, 0.88)], [0.035, rsMix(m[0], WW, 0.5)], [0.08, m[0]], [0.2, m[1]], [0.29, rsMix(m[2], KK, 0.3)], [0.37, m[1]], [0.5, rsMix(m[1], m[2], 0.55)], [0.66, m[2]], [0.78, rsMix(m[2], (m.rim || '#ffcf6a'), 0.62)]] : [[0, rsMix(m[0], '#ffffff', (m === RS_MAT.shorts || m.cloth) ? 0.1 : isSkin(m) ? 0.62 : 0.55)], [0.09, m[0]], [0.34, m[1]], [0.5, isSkin(m) ? rsMix(m[1], (m.warm || '#8a4a00'), 0.34) : rsMix(m[1], m[2], 0.5)], [0.68, m[2]], [0.78, isSkin(m) ? rsMix(m[2], (m.rim || '#ffcf6a'), 0.36) : rsMix(m[2], '#7d9cc4', 0.3)]]);
    const oh = 0.5 - 0.28 * q / 64, colAt = d => { for (let i = 1; i < kn.length; i++) if (d <= kn[i][0]) return rsMix(kn[i - 1][1], kn[i][1], Math.round((d - kn[i - 1][0]) / (kn[i][0] - kn[i - 1][0]) * 20) / 20); return kn[kn.length - 1][1]; };
    const st = [[0, colAt(oh)]]; for (let i = kn.length - 1; i >= 0; i--) if (oh - kn[i][0] > 0.001) st.push([oh - kn[i][0], kn[i][1]]);
    for (let i = 1; i < kn.length; i++) if (oh + kn[i][0] < 0.999) st.push([oh + kn[i][0], kn[i][1]]); st.push([1, colAt(1 - oh)]);
    return (m._cs[q] = st.map(x => `<stop offset="${+x[0].toFixed(3)}" stop-color="${x[1]}"/>`).join('')); };
  const gradC = (m, x1, y1, x2, y2, c) => { const id = uid + (gid++); defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${cstops(m, c)}</linearGradient>`); return id; };
  const grad = (m, x1, y1, x2, y2) => { const id = uid + (gid++); defs.push(`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}">${stops(m)}</linearGradient>`); return id; };
  const rgrad = (m, cx, cy, r) => { const id = uid + (gid++); defs.push(`<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.08)}" fx="${f(cx + LX * r * 0.46)}" fy="${f(cy + LY * r * 0.46)}">${rstops(m)}</radialGradient>`); return id; };
  /* feat 626 — nothing pops. A detail (a muscle, a lock of hair, a kneecap) belongs to the limb it sits on: it is ordered
     against that limb by which side of the limb's axis it is on (not by two unrelated centre depths), and it fades in
     over the last centimetre as it comes round to the camera's side instead of jumping in front all at once. While it
     fades, a full copy stays behind the limb so the outline never changes. Shorts are a cover: always over their limb. */
  let G = null, GK = 'detail', HB = -1; const nid = {};   /* HB: the bone the surface pieces being drawn belong to. With a joint folded (the elbow at the top of a row, the knee in a deep squat) a piece of the upper limb is as near the lower bone as its own; measured against the wrong one it jumped from behind the limb to in front of it in one frame */
  const add = (depth, svg, c, bias, ext, seg) => { const km = /class="([^"]*)"/.exec(svg), k = km ? km[1] : '', id = k + '#' + (nid[k] = (nid[k] || 0) + 1); if (!G || !c || GK === 'free') items.push({ depth, svg, id }); else G.buf.push({ id, z: depth - (bias || 0), bias: bias || 0, svg, c, ext: ext || 0, kind: GK, hint: seg == null ? HB : seg }); };   // ext: half the shape's length, for a long one
  const onAxis = (ax, c) => { let best = ax[0], bd = Infinity, bi = 0; for (let i = 0; i < Math.max(1, ax.length - 1); i++) { const a = ax[i], b = ax[i + 1] || a, d = [b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)], l2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      const t = l2 ? Math.max(0, Math.min(1, ((c[0] - a[0]) * d[0] + (c[1] - a[1]) * d[1] + ((c[2] || 0) - (a[2] || 0)) * d[2]) / l2)) : 0, q = [a[0] + d[0] * t, a[1] + d[1] * t, (a[2] || 0) + d[2] * t], dd = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + ((c[2] || 0) - q[2]) ** 2; if (dd < bd) { bd = dd; best = q; bi = i; } } return [best, Math.sqrt(bd), bi]; };
  const open = axis => { G = { axis, buf: [] }; GK = 'detail'; };
  const flush = () => { const g = G; G = null; GK = 'detail'; HB = -1; g.buf.forEach(x => { x.seg = x.hint >= 0 ? x.hint : onAxis(g.axis, x.c)[2]; });   /* a muscle names its bone (hint): with the knee folded, the back of the thigh is as near the shin as the thigh, and measured against the wrong one it jumped */ const bases = g.buf.filter(x => x.kind === 'base'); let coverTop = -Infinity;   // the nearest cover: a 'top' detail clears every one of them
    const near = x => { let D = 0, bd = Infinity, DM = -Infinity; const own = bases.filter(q => q.seg === x.seg); (own.length ? own : bases).forEach(q => {   /* feat 633 — its own bone's sections only */ const d = (q.c[0] - x.c[0]) ** 2 + (q.c[1] - x.c[1]) ** 2 + ((q.c[2] || 0) - (x.c[2] || 0)) ** 2; if (d < bd) { bd = d; D = q.z + q.bias; } if (d < 400) DM = Math.max(DM, q.z + q.bias); }); return [D, Math.max(DM, D)]; };
    if (bases.length) g.buf.forEach(x => { if (x.kind === 'cover') coverTop = Math.max(coverTop, near(x)[1] + 0.3 + x.bias * 0.2); });
    const covers = g.buf.filter(x => x.kind === 'cover'), sq = d => 0.25 * (1 - Math.exp(-Math.max(0, d) / 3)), under = x => covers.some(q => (q.c[0] - x.c[0]) ** 2 + (q.c[1] - x.c[1]) ** 2 + ((q.c[2] || 0) - (x.c[2] || 0)) ** 2 < (16 + x.ext) ** 2);   /* shorts sit just over their limb, so a hand hanging beside the thigh is still in front of them; the details within reach of the shorts are packed in under them (same order, a quarter-centimetre deep), the rest keep their true depth */
    g.buf.forEach(x => { if (x.kind === 'base' || !bases.length) { items.push({ depth: x.z + x.bias, svg: x.svg, id: x.id }); return; }
      const nb = near(x), D = nb[0], DM = nb[1];
      if (x.kind === 'cover') { items.push({ depth: DM + 0.3 + x.bias * 0.2, svg: x.svg, id: x.id }); return; }
      const qa = onAxis(x.hint >= 0 ? [g.axis[x.hint], g.axis[x.hint + 1] || g.axis[x.hint]] : g.axis, x.c), dz = x.z - P(qa[0])[2], w = Math.max(1.6, 0.35 * qa[1]), v = dz / w + 0.5, lift = x.kind === 'top' ? Math.max(DM + 0.3, coverTop) - D + 4 : 0;   /* clear of the waistband and the other leg's shorts as well */
      if (v < 1) items.push({ depth: D + Math.min(-0.02, dz + x.bias), svg: x.svg, id: x.id });
      if (v > 0) items.push({ depth: D + lift + (lift || under(x) ? 0.02 + sq(dz + x.bias) : Math.max(0.02, dz + x.bias)), svg: v < 1 ? `<g opacity="${(v * v * (3 - 2 * v)).toFixed(3)}">${x.svg}</g>` : x.svg, id: x.id + '#f' }); }); };
  // a tapered, shaded limb between two 3D points
  const capsule = (a, b, ra, rb, mat, cls, bias, flat) => {   // flat: 'b' squares off the far end (a hem), so it cannot overlap the next section of the limb; 'ab' squares off both (a hat's crown)
    ra *= SC; rb *= SC; const A = P(a), B = P(b), K = A[3], dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy) || 1e-3, nx = -dy / d, ny = dx / d;
    const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, R = Math.max(ra, rb) * K;
    const g = d < 1 ? rgrad(mat, mx, my, R) : gradC(mat, mx + nx * R, my + ny * R, mx - nx * R, my - ny * R, nx * LX + ny * LY);
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)), n = Math.max(1, Math.min(5, Math.round(len / 14)));   // feat 622 — short sections sort truer than one long piece
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, X0 = A[0] + dx * t0, Y0 = A[1] + dy * t0, X1 = A[0] + dx * t1, Y1 = A[1] + dy * t1, Ra = (ra + (rb - ra) * t0) * K, Rb = (ra + (rb - ra) * t1) * K;
      add(A[2] + (B[2] - A[2]) * (t0 + t1) / 2 + (bias || 0), `<path class="rs-${cls}" fill="url(#${g})" d="M${f(X0 + nx * Ra)} ${f(Y0 + ny * Ra)} L${f(X1 + nx * Rb)} ${f(Y1 + ny * Rb)} ${flat && flat.includes('b') && k === n - 1 ? 'L' : `A${f(Rb)} ${f(Rb)} 0 0 0 `}${f(X1 - nx * Rb)} ${f(Y1 - ny * Rb)} L${f(X0 - nx * Ra)} ${f(Y0 - ny * Ra)} ${flat && flat.includes('a') && k === 0 ? 'L' : `A${f(Ra)} ${f(Ra)} 0 0 0 `}${f(X0 + nx * Ra)} ${f(Y0 + ny * Ra)} Z"/>`, G ? [a[0] + (b[0] - a[0]) * (t0 + t1) / 2, a[1] + (b[1] - a[1]) * (t0 + t1) / 2, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * (t0 + t1) / 2] : null, bias || 0, len / n / 2); }
  };
  const ball = (c, r, mat, cls, bias, ry) => { r *= SC; if (ry) ry *= SC; const C = P(c), R = r * C[3]; add(C[2] + (bias || 0), `<ellipse class="rs-${cls}" cx="${f(C[0])}" cy="${f(C[1])}" rx="${f(R)}" ry="${f((ry || r) * C[3])}" fill="url(#${rgrad(mat, C[0], C[1], Math.max(R, (ry || r) * C[3]))})"/>`, c, bias || 0); };
  // a bump: a muscle that rises out of the form under it. Its edge fades away, so it reads as a swell of the same
  // surface and never as a ball stuck on; two shared gradients (near side, far side) serve every bump.
  const bumpId = new Map();   // one shared gradient for each tone of skin a bump is drawn in
  const bump = (c, r, mat, cls, bias, ry) => { r *= SC; if (ry) ry *= SC; const C = P(c), m = isSkin(mat) ? mat : MT.skin; let bid = bumpId.get(m);
    if (!bid) { bid = uid + 'b' + bumpId.size; bumpId.set(m, bid); defs.push(mtl(m)   // feat 664 — a belly has a solid core and a short edge; metal adds a tight glint and a dark reflection low on the form
        ? `<radialGradient id="${bid}" cx=".5" cy=".5" r=".5" fx=".32" fy=".22"><stop offset="0" stop-color="${rsMix(m[0], '#ffffff', 0.85)}"/><stop offset=".1" stop-color="${rsMix(m[0], '#ffffff', 0.3)}"/><stop offset=".24" stop-color="${m[0]}"/><stop offset=".58" stop-color="${m[1]}"/><stop offset=".78" stop-color="${m[2]}" stop-opacity=".88"/><stop offset=".9" stop-color="${m[2]}" stop-opacity=".4"/><stop offset="1" stop-color="${m[2]}" stop-opacity="0"/></radialGradient>`
        : `<radialGradient id="${bid}" cx=".5" cy=".5" r=".5" fx=".34" fy=".24"><stop offset="0" stop-color="${rsMix(m[0], '#ffffff', 0.6)}"/><stop offset=".2" stop-color="${m[0]}"/><stop offset=".66" stop-color="${m[1]}"/><stop offset=".84" stop-color="${rsMix(m[1], m[2], 0.55)}" stop-opacity=".8"/><stop offset="1" stop-color="${m[2]}" stop-opacity="0"/></radialGradient>`); }
    add(C[2] + (bias || 0), `<ellipse class="rs-${cls}" cx="${f(C[0])}" cy="${f(C[1])}" rx="${f(r * C[3])}" ry="${f((ry || r) * C[3])}" fill="url(#${bid})"/>`, c, bias || 0); };
  // a crease: the line where two forms meet (between the abs, under the chest, down the spine)
  const crease = (a, b, w, op, bias, col) => { const A = P(a), B = P(b); add((A[2] + B[2]) / 2 + (bias == null ? 0.9 : bias), `<path class="rs-crease" d="M${f(A[0])} ${f(A[1])} L${f(B[0])} ${f(B[1])}" stroke="${col || '#5a3604'}" stroke-opacity="${op}" stroke-width="${f(w * A[3])}" stroke-linecap="round" fill="none"/>`, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ((a[2] || 0) + (b[2] || 0)) / 2], bias == null ? 0.9 : bias); };
  // a muscle belly: an ellipse lying along a bone, sized as a FRACTION of the limb's radius r there (wF across,
  // fF toward the front (+) or back (−) of the limb) so it always sits inside the silhouette; zc = sideways, cm
  const lv = (name) => (phase && phase.m && phase.m[name]) || 0;
  const mgUsed = new Set();
  const mgrad = (hot, q) => { const id = uid + (hot ? 'h' : 'i') + q; if (!mgUsed.has(id)) { mgUsed.add(id); const th = q * Math.PI / 12, fx = (0.5 + 0.27 * Math.cos(th)).toFixed(3), fy = (0.5 + 0.27 * Math.sin(th)).toFixed(3);
      defs.push(`<radialGradient id="${id}" cx=".5" cy=".5" r=".5" fx="${fx}" fy="${fy}">` + (hot
        ? '<stop offset="0" stop-color="#ffe0b0" stop-opacity=".95"/><stop offset=".28" stop-color="#ff6a45" stop-opacity=".9"/><stop offset=".68" stop-color="#e3261a" stop-opacity=".6"/><stop offset="1" stop-color="#a80f08" stop-opacity="0"/>'
        : '<stop offset="0" stop-color="#fff0dc" stop-opacity=".36"/><stop offset=".4" stop-color="#fff0dc" stop-opacity=".06"/><stop offset=".6" stop-color="#4a2414" stop-opacity="0"/><stop offset=".86" stop-color="#4a2414" stop-opacity=".2"/><stop offset="1" stop-color="#4a2414" stop-opacity="0"/>') + '</radialGradient>'); } return id; };
  const muscle = (name, a, b, u, len, wF, fF, zc, limb, r) => { r *= SC; zc = (zc || 0) * SC;
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1e-3;
    const n = limb ? [-dy / d, dx / d] : [dy / d, -dx / d];                       // the body's front for a limb / for the trunk
    const c = [_rsLerp(a[0], b[0], u) + n[0] * fF * r, _rsLerp(a[1], b[1], u) + n[1] * fF * r, _rsLerp(a[2] || 0, b[2] || 0, u) + (zc || 0)];
    const C = P(c), A = P(a), B = P(b), rad = Math.atan2(B[1] - A[1], B[0] - A[0]), ang = rad * 180 / Math.PI, pl = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const act = lv(name), hot = act > 0.01, q = ((Math.round((Math.atan2(LY, LX) - rad) / (Math.PI / 12)) % 24) + 24) % 24, bz = 0.6 + (wF + Math.abs(fF)) * 0.05;
    const el = (h, op) => `<ellipse class="rs-muscle${h ? ' on' : ''}" data-m="${name}" cx="${f(C[0])}" cy="${f(C[1])}" rx="${f(Math.max(2, pl * len / 2))}" ry="${f(wF * r * C[3])}" transform="rotate(${f(ang)} ${f(C[0])} ${f(C[1])})" fill="url(#${mgrad(h, q)})"${op < 1 ? ` opacity="${op.toFixed(2)}"` : ''}/>`;
    add(C[2] + bz, (act < 0.25 ? el(false, 1) : '') + (hot ? el(true, act < 0.25 ? act * 2.2 : 0.4 + 0.6 * act) : ''), c, bz, len * Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)) / 2, G ? G.axis.findIndex((q, i) => q === a && G.axis[i + 1] === b) : -1);   // the glow comes up from nothing: no switch-on
  };
  const poly = (pts, mat, cls, depthBias, fillOverride) => { const Q = pts.map(P), depth = Q.reduce((a, q) => a + q[2], 0) / Q.length;
    const xs = Q.map(q => q[0]), ys = Q.map(q => q[1]), g = fillOverride || `url(#${grad(mat, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys))})`;
    add(depth + (depthBias || 0), `<path class="rs-${cls}"${cls === 'wall' ? ' fill-opacity=".3"' : ''} fill="${g}" d="M${Q.map(q => f(q[0]) + ' ' + f(q[1])).join(' L')} Z"/>`); };
  const disc = (c, r, axis, mat, cls, thick) => {                                   // a plate: a circle facing along z (or y when it lies flat, or along any [x, y, z])
    const AV = Array.isArray(axis) ? (() => { const l = Math.hypot(axis[0], axis[1], axis[2]) || 1, nn = [axis[0] / l, axis[1] / l, axis[2] / l], h = Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = _rv.norm([nn[1] * h[2] - nn[2] * h[1], nn[2] * h[0] - nn[0] * h[2], nn[0] * h[1] - nn[1] * h[0]]);
      return [nn, u0, [nn[1] * u0[2] - nn[2] * u0[1], nn[2] * u0[0] - nn[0] * u0[2], nn[0] * u0[1] - nn[1] * u0[0]]]; })() : null;
    const dp = (rr, a, off) => AV ? [0, 1, 2].map(i => c[i] + AV[1][i] * rr * Math.cos(a) + AV[2][i] * rr * Math.sin(a) + AV[0][i] * off)
      : axis === 'y' ? [c[0] + rr * Math.cos(a), c[1] + off, c[2] + rr * Math.sin(a)] : axis === 'x' ? [c[0] + off, c[1] + rr * Math.sin(a), c[2] + rr * Math.cos(a)] : [c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a), c[2] + off];
    const ring = (off) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2; return dp(r, a, off); });
    const t = thick || 2.2, n = ring(-t / 2), fa = ring(t / 2), Pn = n.map(P), Pf = fa.map(P), near = (Pn[0][2] > Pf[0][2]) ? [Pn, Pf] : [Pf, Pn];
    const C = P(c), path = Q => 'M' + Q.map(q => f(q[0]) + ' ' + f(q[1])).join(' L') + ' Z';
    add(C[2] - 0.4, `<path class="rs-${cls} rim" fill="${mat[2]}" d="${path(near[1])}"/>`);
    add(C[2] + 0.4, `<path class="rs-${cls}" fill="url(#${rgrad(mat, C[0], C[1], r * C[3])})" stroke="${mat[2]}" stroke-width=".5" d="${path(near[0])}"/>`);
    if (r > 8) { const o2 = (Pn[0][2] > Pf[0][2] ? -t / 2 : t / 2), ringAt = rr => Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return P(dp(rr, a, o2)); });
      add(C[2] + 0.45, `<path class="rs-${cls} lip" fill="none" stroke="${mat[0]}" stroke-opacity=".5" stroke-width="1.1" d="${path(ringAt(r * 0.9))}"/>`);
      add(C[2] + 0.46, `<path class="rs-${cls} lip" fill="none" stroke="${mat[2]}" stroke-opacity=".6" stroke-width=".6" d="${path(ringAt(r * 0.62))}"/>`);
      add(C[2] + 0.55, `<path class="rs-${cls} hub" fill="url(#${rgrad(RS_MAT.steel, C[0], C[1], r * 0.2 * C[3])})" d="${path(ringAt(r * 0.17))}"/>`); }
    if (r > 8) { const inner = Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2, rr = r * 0.34, o = (Pn[0][2] > Pf[0][2] ? -t / 2 : t / 2); return P(dp(rr, a, o)); });
      add(C[2] + 0.5, `<path class="rs-${cls} hub" fill="none" stroke="${mat[0]}" stroke-opacity=".55" stroke-width=".7" d="${path(inner)}"/>`); }
  };

  // ---- the floor, platform and machines ----
  const plat = spec.plat || 0;
  const fc = J.rig ? Math.round(((J.hip[0] + J.shd[0]) / 2 - 12) / 20) * 20 : 0;
  poly([[-76 + fc, 0, -125], [100 + fc, 0, -125], [100 + fc, 0, 125], [-76 + fc, 0, 125]], RS_MAT.wood, 'floor', -900, 'var(--rs-floor, rgba(140,120,95,.20))');
  for (let x = -55 + fc; x <= 85 + fc; x += 20) { const A = P([x, 0.05, -125]), B = P([x, 0.05, 125]); add(-880, `<path class="rs-board" d="M${f(A[0])} ${f(A[1])} L${f(B[0])} ${f(B[1])}" stroke="#000" stroke-opacity=".16" stroke-width=".7"/>`); }
  defs.push(`<radialGradient id="${uid}sh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".55" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient><radialGradient id="${uid}lp"><stop offset="0" stop-color="#fff3d6" stop-opacity=".16"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>`);
  const sh0 = P([J.rig ? (J.hip[0] + J.shd[0]) / 2 : 4, 0.1, 0]), shW = (view === 'front' || view === 'back') ? 0.9 : 1;
  add(-860, `<ellipse class="rs-pool" cx="${f(sh0[0])}" cy="${f(sh0[1])}" rx="${f(118 * sh0[3] * shW)}" ry="${f(30 * sh0[3])}" fill="url(#${uid}lp)"/>`);
  add(-800, `<ellipse class="rs-shadow" cx="${f(sh0[0] + 5)}" cy="${f(sh0[1] + 1)}" rx="${f(64 * sh0[3] * shW)}" ry="${f(14 * sh0[3])}" fill="url(#${uid}sh)"/>`);
  const box = (x0, x1, y0, y1, z0, z1, mat, cls, db) => { db = db || 0; poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], mat, cls, 0.2 + db); poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mat, cls, db); poly([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], mat, cls, 0.1 + db); };
  if (plat) box(-22, 32, 0, plat, -(spec.zs + 16), spec.zs + 16, RS_MAT.wood, 'platform');
  const loaded = Array.isArray(spec.load), plateZ = 62;
  if (spec.blocks) [1, -1].forEach(sd => box(spec.xb - 26, spec.xb + 26, 0, spec.y0 - RS.plateR, sd * plateZ - 14, sd * plateZ + 22, RS_MAT.wood, 'platform'));
  if (spec.rack) [1, -1].forEach(sd => { const z = sd * 52;
    capsule([spec.xb + 20, 0, z], [spec.xb + 20, 215, z], 3, 3, RS_MAT.machine, 'machine'); capsule([spec.xb - 26, 0, z], [spec.xb - 26, 215, z], 3, 3, RS_MAT.machine, 'machine');
    const py = spec.pinned ? spec.y0 + 4.5 : spec.y0 - 4.5; capsule([spec.xb - 30, py, z], [spec.xb + 24, py, z], 1.6, 1.6, RS_MAT.steel, 'machine', 0.3); });
  if (spec.equip === 'cable' && !spec.rig) { capsule([104, 0, 0], [104, 190, 0], 4, 4, RS_MAT.machine, 'machine'); box(96, 112, 0, 8, -16, 16, RS_MAT.machine, 'machine'); ball([100, 12, 0], 4.5, RS_MAT.steel, 'machine'); }

  // ---- props (feat 623): the scenery a movement declares ----
  { const pr = typeof spec.props === 'function' ? spec.props(J) : spec.props, M = k => RS_MAT[k] || RS_MAT.machine;
    (pr || []).forEach(q => { if (q[0] === 'box') box(q[1], q[2], q[3], q[4], q[5], q[6], M(q[7]), q[7] === 'pad' ? 'pad' : q[7] === 'wall' ? 'wall' : 'machine', q[7] === 'mat' ? -700 : 0);   // a wall is a pane you can see through: from behind it would hide the lifter
      else if (q[0] === 'cap') capsule(q[1], q[2], q[3], q[4], M(q[5]), q[5] === 'pad' ? 'pad' : q[5] === 'steel' ? 'bar' : 'machine', q[6] || 0);
      else if (q[0] === 'ball') ball(q[1], q[2], M(q[3]), 'machine', q[4] || 0);
      else if (q[0] === 'disc') disc(q[1], q[2], q[3], M(q[4]), 'plate', q[5]); }); }
  XF = J.xf || null;   // feat 623 — from here on the body's own frame
  // ---- the lifter ----
  /* feat 622 — THE STATUE. Same skeleton and the same solved joints; the figure on it is cast in gold, with a
     burnished mane, and built from about three times the shapes: three heads to each shoulder, two to each biceps,
     triceps and calf, the quads as separate sweeps, abs as six blocks, serratus, spinal columns, collarbones, a neck
     with its cords, fingers round the bar. Small shapes sit ON the big ones (never floating free), so the painter's
     order can no longer flip a large piece in front of another as the pose changes; long limbs are drawn in short
     sections for the same reason. */
  /* feat 640 — the far side of the body is a shade darker. Which side is the far one used to be a yes or no, so a
     whole arm and leg changed tone in one frame as the camera passed the angle where the sides swap (it happens in
     every orbit of the reel). The shade now comes on in sixteen steps over the first third of the turn; square to
     the camera both sides are still the near tone, as before. */
  const farQ = sd => { const k = _rsClamp((P([0, 0, 0])[2] - P([0, 0, sd])[2] - 0.02) / 0.3, 0, 1); return Math.round(k * k * (3 - 2 * k) * 16); };
  const tone = (A, B, q) => q <= 0 ? A : q >= 16 ? B : ((A._tn || (A._tn = {}))[q] || (A._tn[q] = Object.assign(A.map((c, i) => rsMix(c, B[i], q / 16)), { sk: isSkin(A) })));
  const far = sd => farQ(sd) >= 8;
  const skin = sd => tone(MT.skin, MT.skinFar, farQ(sd)), soft = sd => tone(MT.skinS, MT.skinFarS, farQ(sd));
  const at3 = (a, b, t) => [_rsLerp(a[0], b[0], t), _rsLerp(a[1], b[1], t), _rsLerp(a[2] || 0, b[2] || 0, t)];
  const off = (pt, v, d, dz) => [pt[0] + v[0] * d * SC, pt[1] + v[1] * d * SC, (pt[2] || 0) + (dz || 0) * SC];
  /* the side a limb's muscles sit on is square to the limb as seen from the side. A limb pointing at the viewer has no such side, so a fixed one stands in; the two are blended as the limb shortens (they used to switch at one length, and the muscles jumped) */
  const sideOf = (px, py, len, lo, fx) => { const k = _rsClamp((len - lo * 0.5) / lo, 0, 1), e = k * k * (3 - 2 * k), x = fx + (px - fx) * e, y = py * e, h = Math.hypot(x, y); return h > 0.15 ? [x / h, y / h] : [fx, 0]; };
  SC = FEM ? 0.97 : 1;
  J.legs.forEach((l, i) => { const sd = i ? -1 : 1, sk = skin(sd), sks = soft(sd), to = (l.toeOut || 0) * Math.PI / 180 * sd;
    const tb = [(l.knee[0] - l.hip[0]), (l.knee[1] - l.hip[1])], tl = Math.hypot(tb[0], tb[1]) || 1, back = sideOf(tb[1] / tl, -tb[0] / tl, tl, 8, -1), front = [-back[0], -back[1]];
    const sb = [(l.ankle[0] - l.knee[0]), (l.ankle[1] - l.knee[1])], sl = Math.hypot(sb[0], sb[1]) || 1, cback = sideOf(sb[1] / sl, -sb[0] / sl, sl, 8, -1), cfront = [-cback[0], -cback[1]];
    const KS = LK.bands === 'knee' || LK.bands === 'wristknee', kn = KS ? MT.top : sk;   /* feat 663 — a knee sleeve is part of the leg's own surface (base shapes), not a cover laid on it: as a cover it re-packed every detail around the knee and they popped */
    open([l.hip, l.knee, l.ankle]); GK = 'base';
    if (!KS) { capsule(l.hip, l.knee, 10.6, 6.6, sk, 'man', 0); capsule(l.knee, l.ankle, 6.0, 3.7, sk, 'man', 0); ball(l.knee, 6.4, sk, 'man', 0.15); }
    else { const t8 = at3(l.hip, l.knee, 0.8), s2 = at3(l.knee, l.ankle, 0.2);   // the sleeve IS the limb from the lower thigh to the upper shin: nothing lies under it to show through
      capsule(l.hip, t8, 10.6, 7.4, sk, 'man', 0); capsule(t8, l.knee, 7.8, 7.0, MT.top, 'shorts', 0); capsule(l.knee, s2, 7.0, 6.0, MT.top, 'shorts', 0); capsule(s2, l.ankle, 5.6, 3.7, sk, 'man', 0); ball(l.knee, 7.1, MT.top, 'shorts', 0.15); }
    GK = 'detail'; HB = 0;
    capsule(off(at3(l.hip, l.knee, 0.18), front, 3.6, sd * 0.4), off(at3(l.hip, l.knee, 0.8), front, 2.4, sd * 0.2), 7.6, 5.0, sks, 'man', 0.18);     // rectus femoris
    capsule(off(at3(l.hip, l.knee, 0.26), front, 2.2, sd * 4.6), off(at3(l.hip, l.knee, 0.84), front, 1.6, sd * 3.0), 6.6, 4.6, sks, 'man', 0.2);      // the outer sweep
    bump(off(at3(l.hip, l.knee, 0.84), front, 2.6, -sd * 3.2), 4.4, kn, 'man', 0.26, 5.6);                                                           // the teardrop
    capsule(off(at3(l.hip, l.knee, 0.22), back, 3.2, sd * 2.0), off(at3(l.hip, l.knee, 0.82), back, 1.9, sd * 1.6), 6.4, 4.4, sks, 'man', 0.1);       // hamstrings, outer
    capsule(off(at3(l.hip, l.knee, 0.26), back, 3.0, -sd * 2.4), off(at3(l.hip, l.knee, 0.8), back, 1.8, -sd * 1.8), 5.8, 4.0, sks, 'man', 0.1);      // hamstrings, inner
    capsule(off(at3(l.hip, l.knee, 0.14), front, 0.5, -sd * 5.0), off(at3(l.hip, l.knee, 0.62), front, 0.2, -sd * 3.4), 5.4, 3.6, sks, 'man', 0.08);  // adductors
    HB = 1; bump(off(at3(l.knee, l.ankle, 0.24), cback, 2.8, sd * 2.0), 4.6, sk, 'man', 0.14, 7.2); bump(off(at3(l.knee, l.ankle, 0.27), cback, 2.8, -sd * 2.0), 4.4, sk, 'man', 0.14, 7.6);   // the calf, two heads
    capsule(off(at3(l.knee, l.ankle, 0.42), cback, 1.6), off(at3(l.knee, l.ankle, 0.72), cback, 0.8), 4.0, 2.8, sks, 'man', 0.1);                     // soleus
    capsule(off(at3(l.knee, l.ankle, 0.12), cfront, 1.8, sd * 1.4), off(at3(l.knee, l.ankle, 0.6), cfront, 1.0, sd * 0.8), 3.2, 2.2, sks, 'man', 0.12); // the shin muscle
    HB = 0; bump(off(l.knee, front, 3.2, sd * 0.6), 3.6, kn, 'man', 0.3, 4.2); HB = 1;                                                                               // the kneecap
    bump(off(l.ankle, cfront, 0, sd * 2.6), 2.4, sk, 'man', 0.2); bump(off(l.ankle, cfront, 0, -sd * 2.6), 2.4, sk, 'man', 0.2);                     // ankle bones
    // shorts: seat, and a leg down to the upper thigh
    HB = -1; GK = 'cover'; ball([l.hip[0] + back[0] * 2.4, l.hip[1] + back[1] * 2.4 + 1, l.hip[2] + sd * 1], FEM ? 12.2 : 10.6, MT.shorts, 'shorts', 0.25);
    capsule(l.hip, at3(l.hip, l.knee, 0.3), 10.9, 9.9, MT.shorts, 'shorts', 0.3, 'b');
    GK = 'free';
    const heel = [l.ankle[0] + RS.heel * Math.cos(to), l.ankle[1] - RS.ankleY + 3.6, l.ankle[2] + RS.heel * Math.sin(to)], toe = [l.ankle[0] + RS.toe * Math.cos(to), l.ankle[1] - RS.ankleY + 2.7, l.ankle[2] + RS.toe * Math.sin(to)];
    if (l.fd && !(l.fd[0] === 1 && l.fd[1] === 0)) { const fx = l.fd[0], fy = l.fd[1], nxf = fy, nyf = -fx, cz = Math.cos(to), sz = Math.sin(to);   // feat 623 — a foot in the air, on its toes, or under a kneeling shin
      heel[0] = l.ankle[0] + fx * RS.heel * cz + nxf * 3.4; heel[1] = l.ankle[1] + fy * RS.heel + nyf * 3.4; heel[2] = l.ankle[2] + fx * RS.heel * sz;
      toe[0] = l.ankle[0] + fx * RS.toe * cz + nxf * 4.3; toe[1] = l.ankle[1] + fy * RS.toe + nyf * 4.3; toe[2] = l.ankle[2] + fx * RS.toe * sz; }
    if (l.kickstand) { toe[1] = (spec.plat || 0) + 2.7; heel[1] = l.ankle[1] + 4; heel[0] = l.ankle[0] - 3; toe[0] = l.ankle[0] + 15; }
    if (l.free) { const k = Math.min(1, (l.lift || 1) * 1.6); heel[0] = l.ankle[0] - 3; heel[1] = l.ankle[1] + 1; toe[0] = l.ankle[0] + 18 * (1 - k) + 5 * k; toe[1] = Math.max((spec.plat || 0) + 2.7, l.ankle[1] - 18 * k); }
    capsule([heel[0], heel[1] - 3.5, heel[2]], [toe[0], toe[1] - 2.5, toe[2]], 1.2, 1.1, RS_MAT.p5, 'sole', 0.09);
    capsule(heel, toe, 4.6, 3.3, MT.shoe, 'shoe', 0.1); ball(at3(heel, toe, 0.25), 4.9, MT.shoe, 'shoe', 0.12); ball(at3(heel, toe, 0.92), 3.5, MT.shoe, 'shoe', 0.13, 3.0);
    GK = 'detail'; muscle('quads', l.hip, l.knee, 0.5, 0.62, 0.3, 0.7, sd * 0.4, true, 10.4); muscle('quads', l.hip, l.knee, 0.56, 0.56, 0.26, 0.42, sd * 5.2, true, 10.4); muscle('quads', l.hip, l.knee, 0.82, 0.24, 0.24, 0.5, -sd * 3.2, true, 10.4);
    muscle('hams', l.hip, l.knee, 0.52, 0.6, 0.26, -0.6, sd * 2.0, true, 10.2); muscle('hams', l.hip, l.knee, 0.52, 0.56, 0.24, -0.58, -sd * 2.2, true, 10.2);
    muscle('adductors', l.hip, l.knee, 0.36, 0.5, 0.3, -0.02, -sd * 5.4, true, 10.4);
    muscle('calves', l.knee, l.ankle, 0.25, 0.36, 0.44, -0.66, sd * 2.0, true, 6.6); muscle('calves', l.knee, l.ankle, 0.28, 0.38, 0.42, -0.66, -sd * 2.0, true, 6.6); muscle('calves', l.knee, l.ankle, 0.56, 0.3, 0.34, -0.5, 0, true, 6.0);
    muscle('shins', l.knee, l.ankle, 0.36, 0.5, 0.22, 0.62, sd * 1.4, true, 5.2);
    GK = 'top'; muscle('glutes', [l.hip[0] + back[0] * 2.4 - tb[0] / tl * 8, l.hip[1] + back[1] * 2.4 - tb[1] / tl * 8, l.hip[2]], [l.hip[0] + back[0] * 2.4 + tb[0] / tl * 9, l.hip[1] + back[1] * 2.4 + tb[1] / tl * 9, l.hip[2]], 0.5, 0.9, 0.5, -0.36, sd * 2, true, 10.8); flush();
  });
  // the trunk on the spine (straight, or rolled for the Jefferson curl): a small waist under a big ribcage
  const sp = J.spine ? J.spine.map(p => [p[0], p[1], p[2] || 0]) : [0, 1 / 3, 2 / 3, 1].map(t => [_rsLerp(J.hip[0], J.shd[0], t), _rsLerp(J.hip[1], J.shd[1], t), 0]);
  const tz = FEM ? [8.6, 4.9, 7.4, 8.2] : [6.6, 5.4, 8.6, 9.6], tr = FEM ? [12.8, 9.4, 12.8, 10.6] : [10.6, 9.4, 13.6, 11.6], SHN = FEM ? 3.6 : 1; SC = FEM ? 0.84 : 1;
  const su = [sp[3][0] - sp[2][0], sp[3][1] - sp[2][1]], sul = Math.hypot(su[0], su[1]) || 1, up = [su[0] / sul, su[1] / sul], chestF = [up[1], -up[0]], backF = [-up[1], up[0]];
  const T = (t, dir, d, z) => { const i = Math.min(2, Math.max(0, Math.floor(t))), q = at3(sp[i], sp[i + 1], t - i); return [q[0] + dir[0] * d * SC, q[1] + dir[1] * d * SC, (q[2] || 0) + (z || 0) * SC]; };
  [1, -1].forEach(sd => { const sk = skin(sd), sks = soft(sd);
    open(sp.map((q, i) => [q[0], q[1], q[2] + sd * tz[i]])); GK = 'base'; for (let i = 0; i < 3; i++) capsule([sp[i][0], sp[i][1], sp[i][2] + sd * tz[i]], [sp[i + 1][0], sp[i + 1][1], sp[i + 1][2] + sd * tz[i + 1]], tr[i], tr[i + 1], sk, 'man'); GK = 'detail';
    capsule(off(sp[3], backF, 2.5, sd * 17.5), off(sp[1], backF, 1.5, sd * 9.5), 7.2, 3.6, sks, 'man', 0.05);                                        // the lat: armpit to waist, the V
    bump(T(2.62, chestF, 9.4, sd * 8.2), 7.0, sk, 'man', 0.22, 5.6); bump(T(2.32, chestF, 9.8, sd * 9.0), 7.4, sk, 'man', 0.23, 5.8);                 // the pec, upper and lower
    capsule(off(sp[3], up, 3.5, sd * 4.5), off(sp[3], up, -0.5, sd * 15), 5.6, 4.6, sk, 'man', 0.08);                                               // the trap, neck to shoulder
    capsule(T(0.3, backF, 7.2, sd * 2.8), T(1.95, backF, 8.4, sd * 3.2), 3.0, 3.6, sks, 'man', 0.12);                                                 // the spinal column
    bump(T(2.45, backF, 8.6, sd * 9.5), 6.4, sk, 'man', 0.14, 7.4); bump(T(2.8, backF, 8.2, sd * 5.0), 4.8, sk, 'man', 0.15, 5.4);                    // the shoulder blade and the middle trap
    [0.52, 0.98, 1.44].forEach((t, k) => bump(T(t, chestF, 7.4 + k * 0.5, sd * 2.9), 2.9, sk, 'man', 0.3, 2.5));                                      // abs, three a side
    [1.92, 1.64, 1.36].forEach((t, k) => capsule(T(t, chestF, 4.6 + k, sd * (11.6 - k * 1.3)), T(t - 0.14, chestF, 7.6 + k * 0.5, sd * (9.4 - k * 1.2)), 1.7, 1.4, sks, 'man', 0.26)); // serratus
    bump(T(0.7, chestF, 3.6, sd * 9.0), 4.2, sk, 'man', 0.2, 6.4);                                                                                  // the oblique
    GK = 'cover'; capsule([sp[0][0], sp[0][1] - 2, sp[0][2] + sd * 6.8], at3([sp[0][0], sp[0][1], sp[0][2] + sd * 6.6], [sp[1][0], sp[1][1], sp[1][2] + sd * 5.4], 0.42), 11.2, 10.4, MT.shorts, 'shorts', 0.32, 'b');   // shorts: the waistband
    if (LK.top !== 'none') { const c = sp.map((q, i) => [q[0], q[1], q[2] + sd * tz[i]]), g = FEM ? 0.9 : 1.3; GK = 'cover';   // the top: cropped (hers by default), a tank, or a T-shirt
      if (LK.top === 'croptop') capsule(at3(c[2], c[3], 0.02), at3(c[2], c[3], 0.8), tr[2] + 0.7, (tr[2] + tr[3]) / 2 + 0.7, MT.top, 'shorts', 0.33, 'b');
      else { capsule(at3(c[0], c[1], 0.6), c[1], (tr[0] + tr[1]) / 2 + g, tr[1] + g, MT.top, 'shorts', 0.33); capsule(c[1], c[2], tr[1] + g, tr[2] + g, MT.top, 'shorts', 0.33); capsule(c[2], at3(c[2], c[3], 0.85), tr[2] + g, (tr[2] + tr[3]) / 2 + 0.8, MT.top, 'shorts', 0.33, 'b'); }
      if (FEM) ball(T(2.34, chestF, 10.4, sd * 6.6), 6.8, MT.top, 'shorts', 0.34, 6.0); else ball(T(2.45, chestF, 9.8, sd * 8.6), 7.6, MT.top, 'shorts', 0.34, 6.2); }
    if (LK.neck !== 'none') { GK = 'top';   /* feat 663 — round the neck: each side draws its half, so the front half shows from the front and the back half from behind */
      const ring = (R0, R1, drop) => { const pts = []; for (let k = 0; k <= 9; k++) { const th = k / 9 * Math.PI, f = Math.max(0, Math.cos(th)) ** 1.5, q = at3(sp[2], sp[3], 0.92 - drop * f), R = (R0 + R1 * f) * SC; pts.push([q[0] + chestF[0] * R * Math.cos(th), q[1] + chestF[1] * R * Math.cos(th), (q[2] || 0) + sd * R * Math.sin(th)]); } return pts; };
      if (LK.neck === 'towel') { if (sd === 1) { const top = [sp[3][0] + up[0] * 3, sp[3][1] + up[1] * 3, (sp[3][2] || 0) + 10 * SC]; capsule(T(2.25, chestF, 11.6, 10), top, 3.2, 3.4, RS_MAT.p5, 'hair', 0.4); capsule(top, T(2.25, backF, 11.4, 10), 3.4, 3.2, RS_MAT.p5, 'hair', 0.4); } }
      else { const pts = ring(7.4, 4.4, LK.neck === 'chain' ? 0.32 : 0.42), m = LK.neck === 'chain' ? RS_MAT.band : LK.neck === 'medal' ? RS_MAT.p25 : RS_MAT.iron, r = LK.neck === 'chain' ? 0.8 : 0.55;
        for (let k = 0; k < pts.length - 1; k++) capsule(pts[k], pts[k + 1], r, r, m, 'hair', 0.4);
        if (sd === 1 && LK.neck === 'medal') ball(T(2.4, chestF, 12.4, 0), 3.6, RS_MAT.band, 'hair', 0.45);
        if (sd === 1 && LK.neck === 'whistle') capsule(T(2.48, chestF, 12, 0), T(2.42, chestF, 12.2, 3), 1.3, 1.1, RS_MAT.steel, 'hair', 0.45); } }
    GK = 'detail'; muscle('erectors', sp[0], sp[3], 0.38, 0.72, 0.18, -0.76, sd * 3.0, false, 11.4); muscle('lats', sp[1], sp[3], 0.5, 0.82, 0.36, -0.3, sd * 15, false, 13); muscle('lats', sp[1], sp[2], 0.6, 0.6, 0.24, -0.52, sd * 9, false, 11);
    muscle('traps', sp[2], sp[3], 0.86, 0.7, 0.24, -0.68, sd * 6.5, false, 12.4); muscle('traps', sp[2], sp[3], 0.3, 0.7, 0.2, -0.74, sd * 4.0, false, 12.4);
    [0.52, 0.98, 1.44].forEach(t => muscle('abs', T(t - 0.2, chestF, 0), T(t + 0.2, chestF, 0), 0.5, 0.9, 0.22, 0.8, sd * 2.9, false, 10.2));
    muscle('obliques', sp[0], sp[2], 0.5, 0.56, 0.26, 0.4, sd * 11.6, false, 10.4);
    muscle('pecs', sp[2], sp[3], 0.66, 0.4, 0.3, 0.98, sd * 8.2, false, 13.4); muscle('pecs', sp[2], sp[3], 0.3, 0.42, 0.32, 1.0, sd * 9.0, false, 13.4); flush();
  });
  capsule([J.shd[0], J.shd[1], (J.zc || 0) + RS.shHalf - SHN], [J.shd[0], J.shd[1], (J.zc || 0) - RS.shHalf + SHN], FEM ? 6.6 : 8.2, FEM ? 6.6 : 8.2, LK.top === 'tee' ? MT.top : MT.skin, LK.top === 'tee' ? 'shorts' : 'man', -0.2);
  { // the lines a lean torso shows
    crease(T(0.25, chestF, 9.6), T(1.95, chestF, 10.6), 0.7, 0.5);
    crease(T(2.32, chestF, 13.4), T(2.95, chestF, 12.2), 0.8, 0.5);
    [1, -1].forEach(sd => { crease(T(2.12, chestF, 12.4, sd * 2), T(2.2, chestF, 10.2, sd * 14.5), 0.9, 0.5); crease(T(1.7, chestF, 6.5, sd * 9.4), T(0.5, chestF, 8.6, sd * 6.6), 0.6, 0.3);
      crease(T(2.75, backF, 10.6, sd * 5), T(2.05, backF, 10.4, sd * 12.5), 0.7, 0.32); });
    ball(T(0.42, chestF, 10.4), 0.9, MT.eye, 'navel', 0.95);
    crease(T(0.3, backF, 9.6), T(2.9, backF, 10.4), 1.0, 0.5);
  }
  // the neck and its cords, then the head: every part of the head is placed in the head's own frame
  SC = FEM ? 0.8 : 1; capsule(J.neck, at3(J.neck, J.head, 0.6), 6.6, 6.0, MT.skin, 'man');
  { const hx = J.head[0] - J.neck[0], hy = J.head[1] - J.neck[1], hl = Math.hypot(hx, hy) || 1, hu = [hx / hl, hy / hl], fw = [hu[1], -hu[0]];
    const hs = J.hs || 0, hcs = Math.cos(hs), hsn = Math.sin(hs), tl = (fo, uo, z) => [J.head[0] + fw[0] * fo + hu[0] * (uo * hcs - (z || 0) * hsn), J.head[1] + fw[1] * fo + hu[1] * (uo * hcs - (z || 0) * hsn), J.head[2] + uo * hsn + (z || 0) * hcs];
    const hyw = J.hy || 0, ycs = Math.cos(hyw), ysn = Math.sin(hyw), hp = hyw ? (fo, uo, z) => tl(fo * ycs - (z || 0) * ysn, uo, fo * ysn + (z || 0) * ycs) : hs ? tl   // feat 668 — and a turned one
      : (fo, uo, z) => [J.head[0] + fw[0] * fo + hu[0] * uo, J.head[1] + fw[1] * fo + hu[1] * uo, (J.head[2] || 0) + (z || 0)];   // feat 667 — a tilted head carries its face with it; feat 732 — and so does one shifted in z
    [1, -1].forEach(sd => { capsule(hp(-1.5, -6.5, sd * 5.6), off(off(sp[3], chestF, 8.4, sd * 1.8), up, 4), 1.8, 1.6, soft(sd), 'man', 0.2);       // the cord from ear to collarbone
      capsule(off(off(sp[3], chestF, 9.2, sd * 1.6), up, 2.6), [J.shd[0] + chestF[0] * 4, J.shd[1] + chestF[1] * 4 + 3, (J.zc || 0) + sd * (RS.shHalf - 3)], 1.3, 1.2, soft(sd), 'man', 0.34); });   // the collarbone (feat 732 — from the shoulders' own z)
    SC = FEM ? 0.95 : 1; open([J.head]); GK = 'base'; ball(J.head, 9.4, MT.skin, 'man head', 0, 11.2);
    /* feat 665 — THE FACE. Every part is in the head's own frame and each option is a different set of the same few
       shapes; 'normal' (and 'neutral') is exactly the face as it was. */
    const FJ = { normal: [3.6, -7.2, 6.6, 5.2, 6.4, -9.0, 2.6], square: [3.4, -7.4, 7.4, 5.0, 6.8, -9.2, 3.2], roundface: [3.6, -6.9, 7.0, 6.0, 6.6, -9.0, 2.2], narrow: [4.2, -7.6, 5.6, 5.4, 7.0, -9.6, 2.2], long: [3.8, -8.6, 6.4, 6.0, 6.6, -10.6, 2.6] }[LK.faceShape];
    ball(hp(FJ[0], FJ[1]), FJ[2], MT.skin, 'man jaw', 0.02, FJ[3]); GK = 'detail'; bump(hp(FJ[4], FJ[5]), FJ[6], MT.skin, 'man chin', 0.04);
    const IR = MT.iris || MT.eye, BC = MT.eye[2], ER = { normal: [2.2, 3], small: [1.6, 2.2], large: [2.9, 3.8], elf: [2.2, 3] }[LK.ears];
    [1, -1].forEach(sd => { bump(hp(5.6, -1.6, sd * 5.4), 2.8, skin(sd), 'man cheek', 0.03); ball(hp(-0.6, -0.4, sd * 9.0), ER[0], skin(sd), 'man ear', 0.02, ER[1]);
      if (LK.ears === 'elf') capsule(hp(-1.0, 1.6, sd * 9.3), hp(-2.8, 6.6, sd * 10.2), 1.5, 0.4, skin(sd), 'man ear', 0.02);
      if (LK.faceShape === 'square') bump(hp(1.6, -7.6, sd * 5.6), 2.6, skin(sd), 'man jaw', 0.03);
      const ES = LK.eyeShape, ep = hp(7.4, 1.5, sd * 3.5);
      if (ES === 'normal') ball(ep, 1.05, IR, 'eye', 0.05); else if (ES === 'big') ball(ep, 1.45, IR, 'eye', 0.05, 1.6); else if (ES === 'narrow') ball(ep, 1.15, IR, 'eye', 0.05, 0.6);
      else if (ES === 'sleepy') { ball(hp(7.4, 1.2, sd * 3.5), 1.1, IR, 'eye', 0.05, 0.55); crease(hp(7.9, 1.8, sd * 2.4), hp(7.6, 1.8, sd * 4.6), 0.8, 0.8, 0.06, BC); }
      else if (ES === 'closed') crease(hp(7.9, 1.4, sd * 2.4), hp(7.6, 1.2, sd * 4.6), 0.7, 0.9, 0.06, BC);
      else { ball(ep, 1.6, IR, 'eye', 0.05, 1.8); ball(hp(7.9, 2.1, sd * 3.1), 0.5, RS_MAT.p5, 'eye', 0.07); }
      const BR = { normal: [8.0, 3.3, 1.6, 7.3, 3.6, 5.4, 1.1], thick: [8.0, 3.3, 1.6, 7.3, 3.6, 5.4, 1.9], thin: [8.0, 3.3, 1.6, 7.3, 3.6, 5.4, 0.6], angry: [8.1, 2.6, 1.4, 7.3, 3.9, 5.4, 1.3], worried: [8.0, 4.0, 1.6, 7.3, 3.0, 5.4, 1.1], raised: [7.9, 4.3, 1.6, 7.2, 4.6, 5.4, 1.1] }[LK.brows];
      if (BR) crease(hp(BR[0], BR[1], sd * BR[2]), hp(BR[3], BR[4], sd * BR[5]), BR[6], 0.9, 0.06, BC);
      if (LK.marks === 'freckles') [[5.9, -0.9, 4.4], [6.3, -1.8, 5.2], [5.7, -2.4, 4.0], [6.6, -0.4, 5.8], [5.2, -1.4, 6.0], [7.6, -0.2, 2.2]].forEach(q => ball(hp(q[0], q[1], sd * q[2]), 0.42, MT.freck, 'eye', 0.06));
      else if (LK.marks === 'blush') crease(hp(6.4, -1.8, sd * 4.0), hp(6.0, -1.9, sd * 6.0), 2.6, 0.32, 0.05, '#ff6f7f');
      else if (LK.marks === 'warpaint') [-0.4, -1.9].forEach(u => crease(hp(7.9, u, sd * 2.2), hp(6.4, u - 0.6, sd * 6.4), 1.0, 0.9, 0.08, MT.hat[1])); });
    if (LK.marks === 'scar') crease(hp(8.1, 3.9, 2.2), hp(6.6, -2.6, 5.2), 0.55, 0.85, 0.08, rsMix(MT.skin[0], '#ffffff', 0.5));
    const NO = { normal: [[8.4, 0.4, 1.5, 2.6], [9.4, -1.7, 2.0]], small: [[8.3, 0.3, 1.2, 2.0], [9.1, -1.5, 1.6]], large: [[8.6, 0.4, 1.8, 3.2], [9.9, -2.0, 2.6]], button: [[8.3, 0.4, 1.1, 1.6], [9.4, -1.4, 2.3]], roman: [[8.8, 0.8, 1.6, 3.2], [9.6, 1.3, 1.3], [10.1, -2.1, 2.0]] }[LK.nose];
    NO.forEach((q, k) => ball(hp(q[0], q[1]), q[2], MT.skin, 'man nose', k ? 0.06 : 0.05, q[3]));
    const MO = LK.mouth, mc = MT.mouth;
    if (MO === 'neutral') crease(hp(8.3, -5.0, -2.4), hp(8.3, -5.0, 2.4), 0.7, 0.6, 0.07, mc);
    else if (MO === 'smile') [1, -1].forEach(sd => crease(hp(8.6, -5.7, 0), hp(8.0, -4.1, sd * 2.9), 0.85, 0.85, 0.07, mc));
    else if (MO === 'grin') { crease(hp(8.6, -5.0, -2.1), hp(8.6, -5.0, 2.1), 1.4, 0.95, 0.07, '#f4f1ea'); [1, -1].forEach(sd => crease(hp(8.5, -5.8, 0), hp(8.0, -4.5, sd * 3.0), 0.7, 0.8, 0.08, mc)); }
    else if (MO === 'frown') [1, -1].forEach(sd => crease(hp(8.6, -4.5, 0), hp(8.0, -6.0, sd * 2.7), 0.85, 0.85, 0.07, mc));
    else if (MO === 'open') ball(hp(8.5, -5.2), 1.3, MT.mouthM, 'eye', 0.07, 1.8);
    else if (MO === 'determined') crease(hp(8.4, -5.0, -1.6), hp(8.4, -5.0, 1.6), 0.9, 0.75, 0.07, mc);
    else { crease(hp(8.4, -5.1, -2.2), hp(8.4, -5.1, 0.6), 0.7, 0.6, 0.07, mc); crease(hp(8.4, -5.1, 0.6), hp(8.0, -4.3, 2.6), 0.7, 0.6, 0.07, mc); }
    // the mane: a cap of small locks on the skull (each one only shows when it is on the camera's side), a wave in
    // front, and long locks falling behind the neck to the top of the back
    /* feat 649 — the hair is one of five styles, whichever figure wears it, and a hat is built the way the hair is: from
       small round pieces placed around the skull, each drawn only when it is on the camera's side. A cap or a beanie
       takes the place of the hair on top; a headband or a bandana sits over it. */
    const ST = LK.style, HT = LK.hat, HX = RS_HAT_X[HT], SX = RS_HAIR_X[ST], cov = HX ? (HX.cover || '') : (HT === 'cap' || HT === 'beanie') ? 'top' : '', cover = !!cov;
    const base = SX ? SX.base : ST === 'bald' ? 'none' : ST === 'crop' ? 'crop' : 'full', kr = (SX && SX.kr) || (base === 'crop' ? 0.74 : 1);
    const ringAt = (th, uo, ring, r, mat, bias) => ball(hp(ring * Math.cos(th * Math.PI / 180), uo, ring * Math.sin(th * Math.PI / 180)), r, mat, 'hair', bias == null ? 0.01 : bias, r * 1.15);
    const lock = (th, uo, ring, r) => ringAt(th, uo, ring, r * kr, MT.mane);
    const HM = { h: MT.hat, a: MT.hat2, m: MT.mane, g: RS_MAT.band, w: RS_MAT.p5, k: RS_MAT.iron, r: RS_MAT.p25, s: RS_MAT.steel, d: RS_MAT.wood, u: RS_MAT.p20, n: RS_MAT.lens }, D2R = Math.PI / 180;
    const drawP = list => (list || []).forEach((q, i, all) => { const m = HM[q[q.length - 1]] || MT.hat, k = q[0];   // feat 650 — one part of a hat, a hair style or a beard
      if (k === 'r') { for (let th = q[4]; th <= q[5]; th += q[6]) ringAt(th, q[1], q[2], q[3], m, 0.02); }
      else if (k === 'v') { for (let th = q[7]; th <= q[8]; th += q[9]) { const c = Math.cos(th * D2R), sn = Math.sin(th * D2R); capsule(hp(q[3] * c, q[1], q[3] * sn), hp(q[4] * c, q[2], q[4] * sn), q[5], q[6], m, 'hair', 0.03); } }
      else if (k === 'C') { GK = 'cover'; capsule(hp(0, q[1], 0), hp(0, q[2], 0), q[3], q[4], m, 'hair', 0.02, 'ab'); GK = 'top'; }   /* a crown's middle is on the head's own axis, where a detail is half in front and half behind: it is a COVER, like the shorts on a thigh, and what is drawn after it (its band, its brim) goes on top of it */
      else if (k === 'o') { const at = th => hp(q[2] * Math.cos(th * D2R), q[1], q[2] * Math.sin(th * D2R)); for (let th = q[4]; th < q[5]; th += q[6]) capsule(at(th), at(Math.min(th + q[6], q[5] + (q[5] - q[4] >= 359 ? 1 : 0))), q[3], q[3], m, 'hair', 0.03); }
      else if (k === 'A') { const at = ph => hp(q[1], q[2] * Math.cos(ph * D2R), q[2] * Math.sin(ph * D2R)); for (let ph = q[4]; ph < q[5]; ph += q[6]) capsule(at(ph), at(Math.min(ph + q[6], q[5])), q[3], q[3], m, 'hair', 0.03); }
      else if (k === 'a') { for (let ph = q[4]; ph <= q[5]; ph += q[6]) ball(hp(q[1], q[2] * Math.cos(ph * D2R), q[2] * Math.sin(ph * D2R)), q[3], m, 'hair', 0.03); }
      else if (k === 'b') ball(hp(q[1], q[2], q[3]), q[4], m, 'hair', 0.03);
      else if (k === 'q') [1, -1].forEach(sd => ball(hp(q[1], q[2], sd * q[3]), q[4], m, 'hair', 0.03));
      else if (k === 'c') capsule(hp(q[1], q[2], q[3]), hp(q[4], q[5], q[6]), q[7], q[8], m, 'hair', 0.03);
      else if (k === 's') [1, -1].forEach(sd => capsule(hp(q[1], q[2], sd * q[3]), hp(q[4], q[5], sd * q[6]), q[7], q[8], m, 'hair', 0.03)); if (i === all.length - 1) GK = 'detail'; });
    if (base !== 'none') {
      if (!cover) { for (let th = 0; th < 360; th += 60) lock(th, 9.6, 3.6, 4.6);
        for (let th = 52; th <= 308; th += 32) lock(th, 6.6, 7.6, 4.5);
        lock(24, 8.8, 6.4, 3.6); lock(-24, 8.8, 6.4, 3.6); if (base === 'full') ball(hp(6.4, 9.6), 3.4, MT.mane, 'hair', 0.02, 2.6); }
      if (HT !== 'beanie' && cov !== 'all') for (let th = 104; th <= 256; th += 30.4) lock(th, 2.2, 9.0, 4.3);
      if (cov !== 'all') for (let th = 128; th <= 232; th += 26) lock(th, -2.6, 8.2, 3.9);
    }
    if (SX) { if (!cover) drawP(SX.pieces); if (cov !== 'all') drawP(SX.low); }
    drawP(RS_BEARD_X[LK.beard]); drawP(RS_EYE_X[LK.eyes]);
    if (HX) drawP(HX.pieces);
    else if (cover) { for (let th = 0; th < 360; th += 60) ringAt(th, 10.4, 3.6, 4.9, MT.hat, 0.02);
      for (let th = 15; th < 360; th += 30) ringAt(th, 8.0, 7.3, 4.6, MT.hat, 0.02);
      for (let th = 48; th <= 312; th += 24) ringAt(th, 5.6, 9.1, 3.7, MT.hat, 0.02); for (let th = -36; th <= 36; th += 18) ringAt(th, 6.9, 8.9, 2.9, MT.hat, 0.02);
      if (HT === 'cap') { [-4.8, 0, 4.8].forEach(z => capsule(hp(7.4, 4.9, z), hp(15.6, 3.6, z * 0.82), 2.4, 1.8, MT.hat, 'hair', 0.04)); ball(hp(-0.4, 14.2), 1.5, MT.hat, 'hair', 0.03); }
      else { for (let th = 0; th < 360; th += 20) ringAt(th, 2.6, 9.9, 3.1, MT.hat, 0.03); ball(hp(-0.6, 15.8), 3.3, MT.hat, 'hair', 0.03); } }
    else if (HT === 'headband') drawP([['o', 5.6, 9.5, 2.0, 0, 359, 18, 'h']]);
    else if (HT === 'bandana') { drawP([['o', 6.2, 9.5, 2.7, 0, 359, 18, 'h']]);
      [1, -1].forEach(sd => capsule(hp(-9.6, 5.6, sd * 1.2), hp(-15.5, 1.4, sd * 3.6), 2.0, 1.1, MT.hat, 'hair', 0.03)); }
    flush();
    if (ST === 'ponytail') { const q0 = hp(-9.4, 4.8), q1 = hp(-17.5, -2), q2 = [J.neck[0] + backF[0] * 14 - up[0] * 4, J.neck[1] + backF[1] * 14 - up[1] * 4, 0], q3 = T(2.2, backF, 17, 0);   // a ponytail, tied high
      ball(q0, 4.8, MT.mane, 'hair', 0.02); capsule(q0, q1, 3.8, 3.5, MT.mane, 'hair', -0.02); capsule(q1, q2, 3.5, 3.0, MT.mane, 'hair', -0.02); capsule(q2, q3, 3.0, 1.5, MT.mane, 'hair', -0.02); }
    else if (ST === 'mane' || (SX && SX.post === 'mane')) { [-7.4, -3.7, 0, 3.7, 7.4].forEach(z => { const a = hp(-8.4, -2.4, z), m = off(off(J.neck, backF, 8.6, z * 1.1), up, 1.5), e = T(2.5, backF, 12.2, z * 1.25);
      capsule(a, m, 3.7, 3.2, MT.mane, 'hair', -0.02); capsule(m, e, 3.2, 1.9, MT.mane, 'hair', -0.02); }); }
    else if (ST === 'bun') { ball(hp(-10.4, 7.4), 5.3, MT.mane, 'hair', 0.02); ball(hp(-8.4, 5.2), 3.4, MT.mane, 'hair', 0.02); }
    if (SX && Array.isArray(SX.post)) drawP(SX.post); }
  SC = FEM ? 0.78 : 1;
  J.arms.forEach((a, i) => { const sd = i ? -1 : 1, sk = skin(sd), sks = soft(sd), el = a.el || at3(a.sh, a.grip, RS.upArm / RS.arm);
    const ab = [el[0] - a.sh[0], el[1] - a.sh[1]], al = Math.hypot(ab[0], ab[1]) || 1, afront = sideOf(-ab[1] / al, ab[0] / al, al, 8, 1);
    const fb = [a.grip[0] - el[0], a.grip[1] - el[1]], fl = Math.hypot(fb[0], fb[1]) || 1, ffront = sideOf(-fb[1] / fl, fb[0] / fl, fl, 6, 1);
    open([a.sh, el, a.grip]); GK = 'base'; ball([a.sh[0], a.sh[1] + 0.5, a.sh[2] + sd * 1.5], 8.6, sk, 'man', 0.25); GK = 'detail'; HB = 0;                                                                        // the shoulder, and its three heads
    bump(off([a.sh[0], a.sh[1] - 1.5, a.sh[2] + sd * 1.5], afront, 3.6), 5.8, sk, 'man', 0.27, 7.0); bump(off([a.sh[0], a.sh[1] - 1.5, a.sh[2] + sd * 1.5], afront, -3.6), 5.6, sk, 'man', 0.27, 7.0);
    bump([a.sh[0], a.sh[1] - 1.0, a.sh[2] + sd * 4.6], 5.8, sk, 'man', 0.28, 7.4);
    GK = 'base'; capsule(a.sh, el, 6.4, 5.0, sk, 'man', 0.3); capsule(el, a.grip, 5.4, 3.3, sk, 'man', 0.3); ball(el, 4.7, sk, 'man', 0.31); GK = 'detail'; HB = 0;
    bump(off(at3(a.sh, el, 0.52), afront, 2.8, sd * 1.5), 5.2, sk, 'man', 0.34, 7.4); bump(off(at3(a.sh, el, 0.55), afront, 2.6, -sd * 1.7), 4.9, sk, 'man', 0.34, 7.0);   // biceps, two heads
    bump(off(at3(a.sh, el, 0.42), afront, -3.0, -sd * 1.2), 5.4, sk, 'man', 0.33, 8.4); bump(off(at3(a.sh, el, 0.5), afront, -2.6, sd * 2.4), 4.8, sk, 'man', 0.33, 7.2);  // triceps, long and lateral
    HB = 1; bump(off(at3(el, a.grip, 0.2), ffront, 1.8, sd * 1.2), 4.1, sk, 'man', 0.34, 6.0); bump(off(at3(el, a.grip, 0.26), ffront, -1.6, -sd * 0.8), 3.8, sk, 'man', 0.34, 6.2);  // the forearm's two masses
    bump(at3(el, a.grip, 0.93), 3.3, sk, 'man', 0.36);                                                                                                // the wrist
    HB = -1; GK = 'free'; ball(a.grip, 3.8, sk, 'man hand', 0.5);
    if (spec.tips) [-3.2, -1.1, 1.1, 3.2].forEach(dz => capsule([a.grip[0] + 1.4, a.grip[1] - 1.4, a.grip[2] + dz], [a.grip[0] + 3.6, 0.9, a.grip[2] + dz * 1.6], 1.15, 0.95, sk, 'man hand', 0.66));   /* feat 747 — on the fingertips: the fingers spread down to the floor */
    else [-2.8, -0.95, 0.95, 2.8].forEach(dz => capsule([a.grip[0] + 2.4, a.grip[1] + 1.3, a.grip[2] + dz], [a.grip[0] + 2.7, a.grip[1] - 2.3, a.grip[2] + dz], 1.2, 1.05, sk, 'man hand', 0.66));   // fingers round the bar
    capsule([a.grip[0] - 0.6, a.grip[1] + 1.6, a.grip[2] - sd * 3.4], [a.grip[0] + 2.4, a.grip[1] + 0.2, a.grip[2] - sd * 4.0], 1.35, 1.15, sk, 'man hand', 0.6);                          // the thumb
    GK = 'detail'; muscle('delts', [a.sh[0], a.sh[1] + 6, a.sh[2]], [a.sh[0], a.sh[1] - 9, a.sh[2]], 0.5, 0.8, 0.34, 0.42, sd * 2.0, true, 8.6); muscle('delts', [a.sh[0], a.sh[1] + 6, a.sh[2]], [a.sh[0], a.sh[1] - 9, a.sh[2]], 0.5, 0.8, 0.34, -0.42, sd * 2.0, true, 8.6);
    muscle('delts', [a.sh[0], a.sh[1] + 6, a.sh[2]], [a.sh[0], a.sh[1] - 9, a.sh[2]], 0.52, 0.84, 0.36, 0, sd * 5.0, true, 8.6);
    muscle('biceps', a.sh, el, 0.54, 0.5, 0.3, 0.66, sd * 1.5, true, 7.2); muscle('biceps', a.sh, el, 0.56, 0.48, 0.28, 0.64, -sd * 1.7, true, 7.2);
    muscle('triceps', a.sh, el, 0.44, 0.58, 0.32, -0.66, -sd * 1.2, true, 7.2); muscle('triceps', a.sh, el, 0.52, 0.5, 0.28, -0.6, sd * 2.4, true, 7.2);
    muscle('forearms', el, a.grip, 0.24, 0.42, 0.42, 0.34, sd * 1.2, true, 5); muscle('forearms', el, a.grip, 0.3, 0.46, 0.4, -0.3, -sd * 0.8, true, 5);
    GK = 'cover'; HB = 0; if (LK.top === 'tee') capsule(a.sh, at3(a.sh, el, 0.42), 9.4, 7.8, MT.top, 'shorts', 0.5, 'b');   // feat 663 — the T-shirt's sleeve
    if (LK.bands === 'elbow') { capsule(at3(a.sh, el, 0.78), el, 6.0, 5.7, MT.top, 'shorts', 0.5); ball(el, 5.6, MT.top, 'shorts', 0.5); HB = 1; capsule(el, at3(el, a.grip, 0.24), 5.6, 5.3, MT.top, 'shorts', 0.5); }
    HB = 1; if (LK.bands === 'wrist' || LK.bands === 'wristknee') capsule(at3(el, a.grip, 0.74), at3(el, a.grip, 0.9), 4.4, 4.0, MT.top, 'shorts', 0.55);
    if (spec.hooks && !a.free) capsule(at3(el, a.grip, 0.8), at3(el, a.grip, 0.93), 4.1, 3.8, RS_MAT.iron, 'strap', 0.6); flush();
  });

  // ---- the load ----
  SC = 1;
  const b = J.bar3 || J.bar, plate = k => RS_MAT['p' + k] || RS_MAT.p5, pr = k => spec.smallPlates ? Math.min(14, k >= 10 ? 14 : 10) : k >= 10 ? RS.plateR : 11.5;
  if (spec.sliders) (spec.sliders === 'hands' ? J.arms.map(a => a.grip) : J.legs.map(l => l.ankle)).forEach(q => disc([q[0] + (spec.sliders === 'hands' ? 0 : 4), 1.2, q[2]], 9, 'y', RS_MAT.p20, 'plate', 1.6));   // feat 657 — a disc under each foot (or hand)
  if (spec.footStraps) J.legs.forEach((l, i) => { if (spec.footStraps.only != null && i !== spec.footStraps.only) return; const f = spec.footStraps.from, sd = i ? -1 : 1;   // feat 654 — a foot in each cradle
    capsule([f[0], f[1], sd * 2], [l.ankle[0], l.ankle[1] + 5, l.ankle[2]], 1.1, 1.1, RS_MAT.band, 'band', 0.4); capsule([l.ankle[0] - 5, l.ankle[1] + 1, l.ankle[2]], [l.ankle[0] + 5, l.ankle[1] + 1, l.ankle[2]], 1.6, 1.6, RS_MAT.iron, 'bar', 0.5); });
  if (spec.rig && spec.gear) {   /* feat 655 — the implement the exercise is named for, where the dumbbell (or the bar) would have been */
    const act = J.arms.filter((a, i) => !a.free && !((spec.uni || spec.oneDb || spec.kbOne) && i === 1)), bar = spec.equip === 'barbell' && spec.gear !== 'landmine', one = spec.oneDb || spec.kbOne || spec.equip === 'ball' || bar || !act.length, bb = [b[0], b[1], bar ? 0 : (b[2] || 0)];   /* in place of a barbell it lies where the bar lay, across the body */
    const g0 = one ? bb : act[0].grip, g1 = (one || act.length < 2) ? g0 : act[1].grip, mid = spec.gearAt ? spec.gearAt(J) : spec.gearHug ? [J.hip[0] + 16, J.hip[1] + 27, 0] : [(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, (g0[2] + g1[2]) / 2], wide = bar ? 46 : spec.gearHug ? 18 : Math.abs(g0[2] - g1[2]), G = spec.gear, half = Math.max(16, wide / 2 + 7);
    if (G === 'sandbag' && spec.gearAxis) { const x = spec.gearAxis === 'x', q0 = x ? [mid[0] - 18, mid[1], mid[2]] : [mid[0], mid[1] - 10, mid[2]], q1 = x ? [mid[0] + 18, mid[1], mid[2]] : [mid[0], mid[1] - 42, mid[2]]; capsule(q0, q1, 9.5, 9.5, RS_MAT.canvas, 'plate', 0.5); }   // feat 739 — over one shoulder (along x), or hanging from one handle (along y)
    else if (G === 'sandbag') { capsule([mid[0], mid[1] - 3, mid[2] - half], [mid[0], mid[1] - 3, mid[2] + half], 9.5, 9.5, RS_MAT.canvas, 'plate', 0.5); [-0.5, 0.5].forEach(k => capsule([mid[0], mid[1] + 7, mid[2] + k * half - 3], [mid[0], mid[1] + 7, mid[2] + k * half + 3], 1.2, 1.2, RS_MAT.iron, 'bar', 0.55)); }
    else if (G === 'keg') { capsule([mid[0], mid[1] - 5, mid[2] - 13], [mid[0], mid[1] - 5, mid[2] + 13], 12, 12, RS_MAT.steel, 'plate', 0.5); [-9, 9].forEach(z => disc([mid[0], mid[1] - 5, mid[2] + z], 12.6, 'z', RS_MAT.iron, 'plate', 1.4)); }
    else if (G === 'stone') ball([mid[0] + 3, mid[1] - 6, mid[2]], 16, RS_MAT.cable, 'plate', 0.5);
    else if (G === 'medball') ball(mid, 11, RS_MAT.p20, 'plate', 0.5);
    else if (G === 'log') { capsule([mid[0], mid[1], -68], [mid[0], mid[1], 68], 9, 9, RS_MAT.wood, 'plate', 0.4); [-68, 68].forEach(z => disc([mid[0], mid[1], z], 9.4, 'z', RS_MAT.iron, 'plate', 1.2)); }
    else if (G === 'plate' && !spec.plateHold) { if (wide < 34 || (one && !bar)) disc(mid, 17, 'x', RS_MAT.p20, 'plate', 3.2); else act.forEach(a => disc([a.grip[0], a.grip[1] - 11, a.grip[2]], 12, 'z', RS_MAT.p10, 'plate', 2.6)); }
    else if (G === 'plate') { const H = spec.plateHold;   /* feat 734 — one plate, drawn the way its hold holds it */
      if (H === 'each' || H === 'pinch') act.forEach(a => { const two = H === 'pinch', r = two ? 12.5 : 14.5, v = _rv.sub(a.grip, a.sh), up = v[1] / (Math.hypot(v[0], v[1], v[2]) || 1) > 0.7, c = [a.grip[0], a.grip[1] + (up ? r * 0.85 : -r * 0.85), a.grip[2]];   // hung from the rim, or held up above an overhead hand
        (two ? [-1.7, 1.7] : [0]).forEach(dz => disc([c[0], c[1], c[2] + dz], r, 'z', two ? RS_MAT.p5 : RS_MAT.p10, 'plate', two ? 1.5 : 2.6)); });
      else { const ga = act[0] ? act[0].grip : mid, gb = act[1] ? act[1].grip : ga, w = Math.hypot(ga[0] - gb[0], ga[1] - gb[1], ga[2] - gb[2]), tu = _rv.norm([J.shd[0] - J.hip[0], J.shd[1] - J.hip[1], 0]), cf = [tu[1], -tu[0], 0];
        const c0 = [(ga[0] + gb[0]) / 2, (ga[1] + gb[1]) / 2, (ga[2] + gb[2]) / 2], d = _rv.sub(gb, ga), cr = [-d[2], 0, d[0]], cl = Math.hypot(cr[0], cr[2]);
        let c = c0, ax = w > 8 && cl > 1 ? [cr[0] / cl, 0, cr[2] / cl] : 'x', r = Math.max(15, Math.min(22.5, w / 2));
        if (H === 'hug') { c = [c0[0] - tu[0] * 9 + cf[0] * 2, c0[1] - tu[1] * 9 + cf[1] * 2, c0[2]]; ax = cf; r = 22.5; }   // flat against the chest, the hands at its top
        else if (H === 'back' || H === 'hips') ax = cf;   // flat across the upper back, or across the hips
        else if (H === 'flat') ax = 'y';
        else if (H === 'svend') { ax = 'z'; r = 17; }
        disc(c, r, ax, r > 20 ? RS_MAT.p20 : RS_MAT.p10, 'plate', 3.2); } }
    else if (G === 'mace') { const z0 = mid[2] - Math.max(22, wide / 2 + 8), z1 = mid[2] + Math.max(48, wide / 2 + 32); capsule([mid[0], mid[1], z0], [mid[0], mid[1], z1], 1.5, 1.5, RS_MAT.steel, 'bar', 0.5); ball([mid[0], mid[1], z1 + 5], 6.6, RS_MAT.iron, 'plate', 0.5); }
    else if (G === 'club') (act.length ? act : J.arms).forEach(a => { const sd = a.grip[2] < 0 ? -1 : 1, k = Math.min(1, Math.max(0, (J.s - 0.7) / 0.3)), d = spec.clubFlag ? _rv.norm([0, 0.05, sd]) : spec.clubSnap ? _rv.norm([-(1 - k), 0.25 + 0.75 * k, 0]) : _rv.norm(_rv.sub(a.grip, a.el || a.sh));   /* feat 760 — clubFlag: held level, pointing out; clubSnap: trailing back, flicked up at lockout */ capsule(a.grip, _rv.add(a.grip, _rv.mul(d, 14)), 1.7, 2.2, RS_MAT.wood, 'bar', 0.5); capsule(_rv.add(a.grip, _rv.mul(d, 14)), _rv.add(a.grip, _rv.mul(d, 44)), 2.2, 4.8, RS_MAT.wood, 'plate', 0.5); });
    else if (G === 'yoke') { const sx = J.shd[0], sy = J.shd[1] + 3; capsule([sx, sy, -46], [sx, sy, 46], 2.6, 2.6, RS_MAT.machine, 'bar', 0.4);
      [1, -1].forEach(sd => { capsule([sx, sy, sd * 46], [sx, 20, sd * 46], 2.6, 2.6, RS_MAT.machine, 'bar', 0.4); capsule([sx - 18, 20, sd * 46], [sx + 18, 20, sd * 46], 2.2, 2.2, RS_MAT.machine, 'bar', 0.4); disc([sx, 32, sd * 53], 13, 'z', RS_MAT.p25, 'plate', 3.6); }); }
    else if (G === 'landmine') { const front = !spec.gearBehind, pv = [mid[0] + (front ? 150 : -118), 3, 0], d = _rv.norm(_rv.sub(mid, pv)), end = _rv.add(mid, _rv.mul(d, front ? 6 : 26));   // the bar pivots on the floor: in front for a press, behind for a row
      capsule(pv, end, 1.6, 1.6, RS_MAT.steel, 'bar', 0.4); ball(pv, 4.2, RS_MAT.machine, 'machine', 0.3); disc(_rv.add(mid, _rv.mul(d, front ? -16 : 18)), front ? 12 : 17, 'x', RS_MAT.p20, 'plate', 3.4); }
  } else if (spec.rig && spec.equip === 'dumbbell') {                                                    // feat 623 — a dumbbell in each working hand, along the axis the grip gives it
    J.arms.forEach((a, i) => { if (a.free || ((spec.uni || spec.oneDb) && i === 1)) return; const g = spec.oneDb ? [b[0], b[1], b[2] || 0] : a.grip, ax = spec.dbAxis === 'z' ? [0, 0, 1] : spec.dbAxis === 'y' ? [0, 1, 0] : [1, 0, 0], q = (k) => [g[0] + ax[0] * k, g[1] + ax[1] * k, g[2] + ax[2] * k];
      capsule(q(-7), q(7), 1.3, 1.3, RS_MAT.steel, 'bar', 0.55); [-1, 1].forEach(e => capsule(q(e * 6.5), q(e * 12.5), 6.2, 6.2, RS_MAT.iron, 'plate', 0.5)); });
  } else if (spec.rig && spec.equip === 'kettlebell') {
    J.arms.forEach((a, i) => { if (a.free || (spec.uni && i === 1) || (spec.kbOne && i === 1)) return; const g = spec.kbOne ? [b[0], b[1], b[2] || 0] : a.grip, hd = spec.kbHold ? spec.kbHold[i] : spec.kbUp ? 'up' : 'down', d = spec.kbDir ? spec.kbDir(J, i, a) : hd === 'up' ? (spec.kbOne ? [0, 1, 0] : _rv.norm(_rv.sub(a.grip, a.el))) : hd === 'rack' ? _rv.norm([-0.35, -0.3, (i ? -1 : 1) * 0.88]) : [0, -1, 0];   // feat 739 — kbHold per arm: a racked bell rests outside the forearm
      ball([g[0] + d[0] * 11.5, g[1] + d[1] * 11.5, g[2] + d[2] * 11.5], 9.2, RS_MAT.iron, 'plate', 0.45);   /* feat 758 — cast iron: a yellow bell was lost against the gold figure */ capsule([g[0] + d[0] * 4, g[1] + d[1] * 4, g[2] - 4], g, 1.4, 1.4, RS_MAT.iron, 'bar', 0.6); capsule([g[0] + d[0] * 4, g[1] + d[1] * 4, g[2] + 4], g, 1.4, 1.4, RS_MAT.iron, 'bar', 0.6); });
  } else if (spec.rig && (spec.equip === 'cable' || spec.equip === 'band')) {
    const from = typeof spec.lineFrom === 'function' ? spec.lineFrom(J) : (spec.lineFrom || [100, 12, 0]), mat = spec.equip === 'band' ? RS_MAT.band : RS_MAT.cable, r = spec.equip === 'band' ? 1.1 : 0.7;
    if (spec.lineSplit) J.arms.forEach((a, i) => { if (a.free || (spec.uni && i === 1)) return; const sd = i ? -1 : 1; capsule([from[0], from[1], sd * (from[2] || 0)], a.grip, r, r, mat, spec.equip, 0.4); capsule([a.grip[0], a.grip[1] - 4, a.grip[2]], [a.grip[0], a.grip[1] + 4, a.grip[2]], 1.2, 1.2, RS_MAT.iron, 'bar', 0.5); });
    else { const g0 = J.arms[0].grip, g1 = spec.uni ? g0 : J.arms[1].grip; if (!spec.uni) capsule(g0, g1, 1.3, 1.3, RS_MAT.steel, 'bar', 0.5); capsule([(g0[0] + g1[0]) / 2, (g0[1] + g1[1]) / 2, (g0[2] + g1[2]) / 2], from, r, r, mat, spec.equip, 0.4); }
  } else if (spec.rig && spec.equip === 'ball') {
    ball([b[0], b[1], b[2] || 0], spec.ballR || 11, RS_MAT.p20, 'plate', 0.5);
  } else if (spec.rig && spec.equip === 'plate') {
    disc([b[0], b[1], b[2] || 0], spec.plateR || 17, spec.plateAxis || 'x', RS_MAT.p20, 'plate', 3.2);
  } else if (spec.rig && spec.equip !== 'barbell') {
    /* bodyweight or a machine: the props carry it */
  } else if (spec.equip === 'barbell' && !spec.gear) {
    const cb = spec.camber || 0, lo = [b[0], b[1] - cb];   /* feat 749 — camber: a cambered bar, its ends dropping cb below the hands */
    const br = spec.axle ? 2.9 : RS.barR;   /* feat 752 — axle: a thick bar */
    capsule([b[0], b[1], -(cb ? 47 : RS.barHalf)], [b[0], b[1], cb ? 47 : RS.barHalf], br, br, RS_MAT.steel, 'bar', 0.2);
    [1, -1].forEach(sd => { if (cb) { capsule([b[0], b[1], sd * 47], [lo[0], lo[1], sd * 55], RS.barR, RS.barR, RS_MAT.steel, 'bar', 0.2); capsule([lo[0], lo[1], sd * 55], [lo[0], lo[1], sd * 58], RS.barR, RS.barR, RS_MAT.steel, 'bar', 0.2); }
      capsule([lo[0], lo[1], sd * 58], [lo[0], lo[1], sd * RS.barHalf], 2.5, 2.5, RS_MAT.steel, 'bar', 0.25);
      (spec.load || []).forEach((k, i) => disc([lo[0], lo[1], sd * (plateZ + i * 4.6)], pr(k), 'z', plate(k), 'plate', 3.6)); });
  } else if (spec.equip === 'trapbar') {
    const hx = [[-34, 0], [-17, 30], [17, 30], [34, 0], [17, -30], [-17, -30]], yy = b[1] - 8;
    hx.forEach((h, i) => { const n = hx[(i + 1) % 6]; capsule([b[0] + h[0], yy, h[1]], [b[0] + n[0], yy, n[1]], 1.7, 1.7, RS_MAT.steel, 'bar', 0.2); });
    [1, -1].forEach(sd => { capsule([b[0] - 8, b[1], sd * 30], [b[0] + 8, b[1], sd * 30], 1.5, 1.5, RS_MAT.steel, 'bar', 0.3);
      capsule([b[0] - 8, b[1], sd * 30], [b[0] - 10, yy, sd * 30], 1.3, 1.3, RS_MAT.steel, 'bar', 0.25); capsule([b[0] + 8, b[1], sd * 30], [b[0] + 10, yy, sd * 30], 1.3, 1.3, RS_MAT.steel, 'bar', 0.25);
      capsule([b[0], yy, sd * 30], [b[0], yy, sd * 86], 2.4, 2.4, RS_MAT.steel, 'bar', 0.2);
      (spec.load || []).forEach((k, i) => disc([b[0], yy, sd * (plateZ + i * 4.6)], pr(k), 'z', plate(k), 'plate', 3.6)); });
  } else if (spec.equip === 'dumbbell') {
    J.arms.forEach(a => { if (a.free) return; const g = a.grip; capsule([g[0] - 7, g[1], g[2]], [g[0] + 7, g[1], g[2]], 1.3, 1.3, RS_MAT.steel, 'bar', 0.55);
      [-1, 1].forEach(e => capsule([g[0] + e * 6.5, g[1], g[2]], [g[0] + e * 13, g[1], g[2]], 6.4, 6.4, RS_MAT.iron, 'plate', 0.5)); });
  } else if (spec.equip === 'kettlebell') {
    const hands = J.arms.filter(a => !a.free), g = hands.length > 1 ? [(hands[0].grip[0] + hands[1].grip[0]) / 2, hands[0].grip[1], 0] : hands[0].grip;
    const up = spec.swing ? [(hands[0].sh[0] - g[0]) / RS.arm, (hands[0].sh[1] - g[1]) / RS.arm] : [0, 1];
    ball([g[0] - up[0] * 11, g[1] - up[1] * 11, g[2]], 9.4, RS_MAT.iron, 'plate', 0.45);
    capsule([g[0] - up[0] * 4 - 4 * up[1], g[1] - up[1] * 4 + 4 * up[0], g[2]], [g[0], g[1], g[2]], 1.5, 1.5, RS_MAT.iron, 'bar', 0.6); capsule([g[0] - up[0] * 4 + 4 * up[1], g[1] - up[1] * 4 - 4 * up[0], g[2]], [g[0], g[1], g[2]], 1.5, 1.5, RS_MAT.iron, 'bar', 0.6);
  } else if (spec.equip === 'band') {
    J.arms.forEach((a, i) => capsule([6, plat + 1, (i ? -1 : 1) * spec.zs], a.grip, 1.1, 1.1, RS_MAT.band, 'band', 0.5));
    capsule([6, plat + 1, -spec.zs], [6, plat + 1, spec.zs], 1.1, 1.1, RS_MAT.band, 'band', 0.5);
  } else if (spec.equip === 'cable') {
    capsule([b[0], b[1], -22], [b[0], b[1], 22], 1.3, 1.3, RS_MAT.steel, 'bar', 0.5); capsule([b[0], b[1], 0], [100, 12, 0], 0.7, 0.7, RS_MAT.cable, 'cable', 0.4);
  } else if (spec.equip === 'plate') {
    disc([b[0] + 1.5, b[1], 0], RS.plateR, 'x', RS_MAT.p20, 'plate', 3.2);
  } else if (spec.equip === 'plateflat') {
    disc([b[0], b[1] - 1, 0], RS.plateR, 'y', RS_MAT.p20, 'plate', 3.2);
  } else if (spec.equip === 'plateback') {
    const tu = [(J.shd[0] - J.hip[0]) / RS.trunk, (J.shd[1] - J.hip[1]) / RS.trunk];
    const ring = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2; return [b[0] + tu[0] * RS.plateR * Math.cos(a), b[1] + tu[1] * RS.plateR * Math.cos(a), RS.plateR * Math.sin(a)]; });
    poly(ring, RS_MAT.p20, 'plate', 0.4);
  }
  XF = null;
  return { items, defs, P: (q) => J.xf ? P0(J.xf(q)) : P0(q) };
}
/* feat 626 — the pose that is drawn at time t is the mean of the poses from two sixtieths of a second before to two
   after. Keyframes meet at corners, a limb reaching full stretch closes its last centimetres all at once, and an
   elbow can change sides between two targets: each of those was a jump in a single frame. Over 83 ms they become a
   quick, smooth move, and anything already smooth or still is unchanged. A neighbour more than 20 cm away at the
   hips is a deliberate cut (a box jump starting again) and is left out. */
function rsFrameAt(spec, t) {
  const c = rsFrame(spec, rsAt(spec, t).s); if (!(rsTotal(spec) > 0.3) || spec.fixedS != null) return c;
  const nb = [-2, -1, 1, 2].map(k => rsFrame(spec, rsAt(spec, t + k / 60).s)).filter(q => Math.hypot(q.hip[0] - c.hip[0], q.hip[1] - c.hip[1]) < 20 && !!q.xf === !!c.xf); if (!nb.length) return c;
  const avg = (a, os) => typeof a === 'number' ? os.reduce((x, y) => x + (typeof y === 'number' ? y : a), a) / (os.length + 1)
    : Array.isArray(a) ? a.map((v, i) => avg(v, os.map(o => (o && o[i] !== undefined) ? o[i] : v)))
    : (a && typeof a === 'object') ? Object.keys(a).reduce((o, k) => { o[k] = k === 's' ? a[k] : avg(a[k], os.map(q => (q && q[k] !== undefined) ? q[k] : a[k])); return o; }, {}) : a;
  return avg(c, nb);
}
/* feat 634 — NO SHAPE CHANGES PLACES IN ONE FRAME. The scene is painted back to front, so when two overlapping shapes
   pass each other in depth (the thigh and the shin at a folded knee, a rail and a plate, the seat and the shorts) the
   one in front used to change in a single frame. Now the order still changes at once, but the shape that went behind
   leaves a copy in front that fades out over a fifth of a second: the first frame looks exactly like the old order and
   the last exactly like the new one. It remembers the last frame's order per animation and view; a jump in time (a
   scrub, a still) starts clean, and a frame whose shapes do not line up with the last one's is left alone. */
const _rsOrdState = new WeakMap(), RS_SWAP_SEC = 0.2; let _rsClipN = 0;
function _rsBox(svg) {   // the screen box of one shape's markup; null when it cannot be read (then it counts as overlapping)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; const put = (x, y, r) => { if (!isFinite(x) || !isFinite(y)) return; r = r || 0; x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); n++; };
  svg.replace(/<ellipse[^>]*?cx="([-\d.]+)" cy="([-\d.]+)" rx="([-\d.]+)" ry="([-\d.]+)"/g, (m, a, b, c, d) => { put(+a, +b, Math.max(+c, +d)); return m; });
  svg.replace(/ d="([^"]+)"/g, (m, d) => { d.replace(/([MLA])([^MLAZ]*)/g, (mm, k, q) => { const v = q.trim().split(/[\s,]+/).map(Number); if (k === 'A') { for (let i = 0; i + 6 < v.length; i += 7) put(v[i + 5], v[i + 6], Math.max(v[i], v[i + 1])); }   /* an arc bulges past its end point by up to its radius: without that a rounded end reached outside its own box, and a swap there went unfaded */ else for (let i = 0; i + 1 < v.length; i += 2) put(v[i], v[i + 1]); return mm; }); return m; });
  return n ? [x0, y0, x1, y1] : null; }
function rsSmoothOrder(spec, t, view, fig, items, run) {   // run: which stretch of unbroken footage this frame belongs to (the reel cuts)
  items.sort((a, b) => a.depth - b.depth);
  const T = rsTotal(spec) || 1, key = view + '|' + fig, since = (a) => ((t - a) % T + T) % T; let all = _rsOrdState.get(spec); if (!all) _rsOrdState.set(spec, all = {});
  const st = all[key], rank = new Map(), ok = !!st && since(st.t) <= 0.12 && st.run === run, box = (x) => x.box === undefined ? (x.box = _rsBox(x.svg)) : x.box;
  /* A shape is named after the shape it was a moment ago. Its number is its turn among its kind, and a kind's count
     changes all the time (a limb drawn in three sections, then four; a muscle that turns out of sight), which shifts
     every later number. So when a count changes, the old row and the new row are lined up, in order, by where each
     shape is on screen, and a shape with no partner gets a new name. */
  const kinds = {}, names = {}; items.forEach(x => { const q = String(x.id).split('#'), m = kinds[q[0]] || (kinds[q[0]] = new Map()); if (!m.has(q[1])) m.set(q[1], x); x._q = q; });
  Object.keys(kinds).forEach(c => { const cur = [...kinds[c].entries()].sort((a, b) => a[0] - b[0]).map(e => ({ n: e[0], box: box(e[1]), tag: (/<(path|ellipse|circle|rect|line|polygon)/.exec(e[1].svg) || [])[1], e: c + '#' + e[0] })), old = ok && st.names[c]; names[c] = cur;
    if (!old) return; const N = old.length, M = cur.length;
    if (N === M) { cur.forEach((x, i) => { x.e = old[i].e; }); return; }
    const G = 8, W = M + 1, D = new Float64Array((N + 1) * W), mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], cost = (a, b) => { if (a.tag !== b.tag) return 2 * G; if (!a.box || !b.box) return G; const p = mid(a.box), q = mid(b.box); return Math.min(2 * G, Math.hypot(p[0] - q[0], p[1] - q[1]) + Math.abs((a.box[2] - a.box[0]) - (b.box[2] - b.box[0])) + Math.abs((a.box[3] - a.box[1]) - (b.box[3] - b.box[1]))); };   /* place alone is not enough: the pieces of a shoulder sit on top of one another, and are told apart by what they are and how big */
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) D[i * W + j] = !i ? j * G : !j ? i * G : Math.min(D[(i - 1) * W + j] + G, D[i * W + j - 1] + G, D[(i - 1) * W + j - 1] + cost(old[i - 1], cur[j - 1]));
    let i = N, j = M; while (j > 0) { const pair = i > 0 ? D[(i - 1) * W + j - 1] + cost(old[i - 1], cur[j - 1]) : Infinity, gone = i > 0 ? D[(i - 1) * W + j] + G : Infinity, came = D[i * W + j - 1] + G;   /* the cheapest way here, worked out again: comparing stored sums for equality lost the pairing to rounding */
      if (pair <= gone && pair <= came) { cur[j - 1].e = old[i - 1].e; i--; j--; } else if (gone <= came) i--; else { cur[j - 1].e = c + '#n' + (_rsClipN = (_rsClipN + 1) % 1e6); j--; } } });
  const eff = {}; Object.keys(names).forEach(c => { names[c].forEach(x => { eff[c + '#' + x.n] = x.e; }); });
  items.forEach((x, i) => { x.id = eff[x._q[0] + '#' + x._q[1]] + (x._q[2] ? '#f' : ''); rank.set(x.id, { i, x }); });
  let fades = [];
  if (ok) {
    const opOf = (f) => f.a0 * (1 - since(f.t0) / RS_SWAP_SEC);
    st.fades.forEach(f => { const lo = rank.get(f.lo), hi = rank.get(f.hi); if (lo && hi && opOf(f) > 0.02) fades.push(f); });
    const hit = (a, b) => { const p = box(a), q = box(b); return !p || !q || (Math.min(p[2], q[2]) - Math.max(p[0], q[0]) > 1 && Math.min(p[3], q[3]) - Math.max(p[1], q[1]) > 1); };
    const cur = items.filter(x => st.rank.has(x.id)), was = cur.map(x => st.rank.get(x.id).i);
    for (let a = 0; a < cur.length; a++) for (let b = a + 1; b < cur.length; b++) if (was[a] > was[b] && hit(cur[a], cur[b])) {   // a is under b now and was over it
      const back = fades.findIndex(f => f.lo === cur[b].id && f.hi === cur[a].id), a0 = back >= 0 ? 1 - Math.max(0, opOf(fades[back])) : 1; if (back >= 0) fades.splice(back, 1);
      fades.push({ lo: cur[a].id, hi: cur[b].id, t0: t, a0 }); }
    fades = fades.filter(f => rank.get(f.lo).i < rank.get(f.hi).i);
    all[key] = { t, rank, fades, names, run };
    if (fades.length) { const after = new Map(), clip = new Map(), bare = v => v.replace(/^<g opacity="[^"]*">([^]*)<\/g>$/, '$1');   /* the copy shows only inside the outline of the shape it passed: that is the one place the order can be seen, and a see-through shape (the mat, the wall) is never laid down twice */
      fades.slice().sort((p, q) => rank.get(p.lo).i - rank.get(q.lo).i).forEach(f => { const o = opOf(f), at = rank.get(f.hi).i; if (o <= 0.02) return; if (!after.has(at)) { const cid = 'rsc' + (_rsClipN = (_rsClipN + 1) % 1e6); clip.set(at, cid); after.set(at, [`<clipPath id="${cid}">${bare(items[at].svg)}</clipPath>`]); }
        after.get(at).push(`<g clip-path="url(#${clip.get(at)})" opacity="${Math.min(1, o).toFixed(3)}">${rank.get(f.lo).x.svg}</g>`); });
      return items.map((x, i) => after.has(i) ? x.svg + after.get(i).join('') : x.svg).join(''); }
    return items.map(x => x.svg).join(''); }
  all[key] = { t, rank, fades: [], names, run };
  return items.map(x => x.svg).join('');
}
/* feat 636 — the reel: a camera that moves the way a coach's video is cut. Nothing is written by hand for a movement:
   the shots come from what the movement already says about itself (how long a rep is, which muscles work, which
   side shows it best). Four shots, each close to three and a half seconds and a whole number of them to a loop:
   a wide establishing shot that drifts; a push in on the working muscles; a cut to the square-on angle that shows
   the movement best; a cut to a slow orbit that pulls back out to where the first shot begins. */
const _rsReelC = new WeakMap();
function rsReelFocus(J, w) {   // where the work is, in the body's own space: the working muscles' places, the hardest-working counting most
  const m3 = q => [q[0], q[1], q[2] || 0], mid = (a, b, k) => [0, 1, 2].map(i => (a[i] || 0) + ((b[i] || 0) - (a[i] || 0)) * k), both = (list, f) => { const q = (list || []).map(f).filter(Boolean); return q.length ? [0, 1, 2].map(i => q.reduce((a, v) => a + (v[i] || 0), 0) / q.length) : null; };
  const hip = m3(J.hip), shd = m3(J.shd), tr = k => mid(hip, shd, k), thigh = k => both(J.legs, l => l.hip && l.knee && mid(l.hip, l.knee, k)), shank = both(J.legs, l => l.knee && l.ankle && mid(l.knee, l.ankle, 0.5)), upper = both(J.arms, a => a.sh && a.el && mid(a.sh, a.el, 0.5)), fore = both(J.arms, a => a.el && a.grip && mid(a.el, a.grip, 0.5));
  const at = { quads: thigh(0.55), hams: thigh(0.5), adductors: thigh(0.3), glutes: hip, calves: shank, shins: shank, abs: tr(0.4), obliques: tr(0.4), erectors: tr(0.5), lats: tr(0.7), pecs: tr(0.88), traps: tr(1), delts: both(J.arms, a => a.sh), biceps: upper, triceps: upper, forearms: fore };
  let sum = 0; const f = [0, 0, 0]; Object.keys(w).forEach(m => { const q = at[m], k = w[m] * w[m]; if (!q || !(k > 0)) return; sum += k; for (let i = 0; i < 3; i++) f[i] += q[i] * k; });
  return sum ? f.map(v => v / sum) : tr(0.5); }
function rsReelPlan(spec) { let pl = _rsReelC.get(spec); if (pl) return pl;
  const T = rsTotal(spec) || 1; let best = null;
  [1, 2, 3, 4, 6, 8, 12, 16, 24].forEach(n => [4, 8, 12].forEach(S => { const L = n * T / S, e = Math.abs(Math.log(L / 3.4)) + n * S * 1e-4 - (n % S ? 0 : 0.3);   /* a shot that lasts whole reps is worth some length: its cuts then fall where a rep begins */ if (!best || e < best.e) best = { e, S, L, C: n * T }; }));
  const w = {}; spec.phases.forEach(ph => Object.keys(ph.m || {}).forEach(m => { w[m] = (w[m] || 0) + ph.m[m] * ph.sec; }));
  const top = Object.keys(w).sort((a, b) => w[b] - w[a])[0] || '';   // the muscle that works hardest says which side to stand on
  const snap = spec.view0 === 'front' ? 'front' : ['lats', 'traps', 'erectors', 'glutes', 'hams'].includes(top) ? 'back' : ['pecs', 'abs', 'quads', 'obliques', 'adductors'].includes(top) ? 'front' : 'side';
  let mean = [0, 0, 0]; const N = 12; for (let i = 0; i < N; i++) { const f = rsReelFocus(rsFrameAt(spec, (i + 0.5) / N * T), w); mean = mean.map((v, k) => v + f[k] / N); }
  pl = { S: best.S, L: best.L, C: best.C, w, snap, mean, g: snap === 'back' ? 1 : -1 };   /* g: the moving shots keep to the side the work is on */ _rsReelC.set(spec, pl); return pl; }
function rsReelLen(spec) { return rsReelPlan(spec).C; }
// the camera at a moment of the reel: where it looks from, how close, and which run of unbroken footage it is in
function rsReelCam(spec, t) {
  const pl = rsReelPlan(spec), tc = ((t % pl.C) + pl.C) % pl.C, n = Math.min(pl.S - 1, Math.floor(tc / pl.L)), u = _rsClamp(tc / pl.L - n, 0, 1), run = n % 4 === 2 ? 'b' + n : 'a' + (((n + 1) >> 2) % (pl.S / 4)), e = x => { x = _rsClamp(x, 0, 1); return x * x * (3 - 2 * x); }, sv = RS_VIEWS[pl.snap];
  switch (n % 4) {
    case 0: return { yaw: pl.g * (18 + 16 * u), pitch: 9, z: 1, cut: 'a', run, shot: n };
    case 1: return { yaw: pl.g * (34 + 8 * u), pitch: 9 + 3 * e(u / 0.5), z: 1 + 0.75 * e(u / 0.5), cut: 'a', run, shot: n };
    case 2: return { yaw: sv.yaw, pitch: sv.pitch, z: 1.2 + 0.2 * u, cut: 'b', run, shot: n };
    default: return { yaw: pl.g * (-50 + 68 * e(u)), pitch: 12 - 3 * e(u), z: 1.5 - 0.5 * e((u - 0.45) / 0.55), cut: 'a', run, shot: n }; }
}
// the whole stage as SVG: the scene, the bar's path through the rep, and where the bar is now
/* feat 666 — FILTERS. The animation can be watched through a look: film noir, sepia, a thermal camera, an X-ray, neon,
   a comic book, night vision, a blueprint, pop art or just the outlines. Each is an SVG filter written INTO the stage
   (not a CSS effect on the page), so it is in every frame the GIF wizard exports too. Only the drawn shapes are
   filtered; the stage behind them stays. One choice for every player, synced with the settings. */
const _LUM = '<feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0 0 0 1 0"/>';
const _tbl = (r, g, b) => `<feComponentTransfer><feFuncR type="table" tableValues="${r}"/><feFuncG type="table" tableValues="${g}"/><feFuncB type="table" tableValues="${b}"/></feComponentTransfer>`;
const RS_FILTERS = {
  none: '',
  noir: _LUM + '<feComponentTransfer><feFuncR type="linear" slope="1.45" intercept="-0.2"/><feFuncG type="linear" slope="1.45" intercept="-0.2"/><feFuncB type="linear" slope="1.45" intercept="-0.2"/></feComponentTransfer>',
  sepia: '<feColorMatrix type="matrix" values="0.393 0.769 0.189 0 0 0.349 0.686 0.168 0 0 0.272 0.534 0.131 0 0 0 0 0 1 0"/><feComponentTransfer><feFuncR type="linear" slope="1.08"/><feFuncB type="linear" slope="0.86"/></feComponentTransfer>',
  thermal: _LUM + _tbl('0 0.08 0.55 0.95 1 1', '0 0 0.04 0.32 0.82 1', '0.25 0.62 0.72 0.18 0.05 0.85'),
  xray: '',
  neon: '<feColorMatrix type="saturate" values="2.4" result="s"/><feGaussianBlur in="s" stdDeviation="2.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="s"/></feMerge>',
  comic: '<feColorMatrix type="saturate" values="1.5" result="s"/><feComponentTransfer in="s" result="p"><feFuncR type="discrete" tableValues="0.05 0.4 0.75 1"/><feFuncG type="discrete" tableValues="0.05 0.4 0.75 1"/><feFuncB type="discrete" tableValues="0.05 0.4 0.75 1"/></feComponentTransfer><feMorphology in="SourceAlpha" operator="dilate" radius="0.9" result="d"/><feFlood flood-color="#0b0b0f"/><feComposite in2="d" operator="in" result="ink"/><feMerge><feMergeNode in="ink"/><feMergeNode in="p"/></feMerge>',
  night: _LUM + '<feComponentTransfer><feFuncR type="linear" slope="0.22" intercept="0.02"/><feFuncG type="linear" slope="1.35" intercept="0.06"/><feFuncB type="linear" slope="0.28" intercept="0.03"/></feComponentTransfer><feGaussianBlur stdDeviation="0.5"/>',
  blueprint: _LUM + _tbl('0.08 0.55 0.92', '0.22 0.72 0.97', '0.5 0.9 1'),
  pop: '<feColorMatrix type="saturate" values="2.8"/><feComponentTransfer><feFuncR type="discrete" tableValues="0 0.5 1"/><feFuncG type="discrete" tableValues="0 0.5 1"/><feFuncB type="discrete" tableValues="0.1 0.6 1"/></feComponentTransfer>',
  outline: _LUM + '<feConvolveMatrix order="3" kernelMatrix="-1 -1 -1 -1 8 -1 -1 -1 -1" preserveAlpha="true"/><feComponentTransfer><feFuncR type="linear" slope="3.2"/><feFuncG type="linear" slope="3.2"/><feFuncB type="linear" slope="3.6" intercept="0.05"/></feComponentTransfer>',
};
RS_FILTERS.xray = '<feColorMatrix type="matrix" values="0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0.3 0.59 0.11 0 0 0 0 0 1 0" result="l"/><feComponentTransfer in="l" result="x"><feFuncR type="table" tableValues="0.02 0.2 0.75"/><feFuncG type="table" tableValues="0.08 0.75 1"/><feFuncB type="table" tableValues="0.18 0.95 1"/></feComponentTransfer><feGaussianBlur in="x" stdDeviation="1.6" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="x"/></feMerge>';
const RS_FILTER_NAMES = Object.keys(RS_FILTERS);
// i18n-keys: Filter | No filter | Film noir | Sepia | Thermal | X-ray | Neon | Comic | Night vision | Blueprint | Pop art | Outline
const RS_FILTER_LABEL = { none: 'No filter', noir: 'Film noir', sepia: 'Sepia', thermal: 'Thermal', xray: 'X-ray', neon: 'Neon', comic: 'Comic', night: 'Night vision', blueprint: 'Blueprint', pop: 'Pop art', outline: 'Outline' };
function rsFilter() { const v = typeof state !== 'undefined' && state && state.rsFilter; return RS_FILTER_NAMES.includes(v) ? v : 'none'; }
let _rsFltN = 0;
function rsStageSvg(spec, t, view, opts) {
  opts = opts || {}; if (view === 'reel' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) view = 'three';   // a moving camera is motion the reader asked not to have
  const cam = view === 'reel' ? rsReelCam(spec, t) : null, V = cam || view; { const T = rsTotal(spec) || 1; t = ((t % T) + T) % T; }
  const at = rsAt(spec, t), J = rsFrameAt(spec, t), wide = view === 'front' || view === 'back';
  /* the glow of the working muscles is the mean of the last third of a second, so it rises and fades across a phase
     boundary however short the phases are (a two-phase blend jumped when a phase lasted less than the fade) */
  let ph = at.phase; if (spec.phases.length > 1) { const m = {}, N = 20; for (let k = 0; k < N; k++) { const q = rsAt(spec, t - k * 0.015).phase.m || {}; Object.keys(q).forEach(n => { m[n] = (m[n] || 0) + q[n] / N; }); } ph = { m }; }
  const sc = rsScene(spec, J, V, ph, opts.fig || rsFigure(), opts.look);
  const path = []; if (!opts.noPath) { for (let i = 0; i <= 24; i++) { const j = rsFrame(spec, i / 24), q = rsProject(V, spec.cam)((j.xf || (x => x))([j.bar[0], j.bar[1], (wide || (spec.rig && spec.equip !== 'barbell')) ? ((j.bar3 && spec.rig && spec.equip !== 'barbell') ? j.bar3[2] || 0 : 0) : 70])); path.push(q[0].toFixed(1) + ' ' + q[1].toFixed(1)); } }
  const now = sc.P([J.bar[0], J.bar[1], (wide || (spec.rig && spec.equip !== 'barbell')) ? ((J.bar3 && spec.rig && spec.equip !== 'barbell') ? J.bar3[2] || 0 : 0) : 70]);
  const body = rsSmoothOrder(spec, t, cam ? 'reel' : view, opts.fig || rsFigure(), sc.items, cam ? cam.run : undefined);   // a cut starts a new run: nothing fades across it
  let vb = wide ? '0 0 360 300' : '-6 0 330 300';
  if (cam && cam.z > 1) { const pl = rsReelPlan(spec), cur = rsReelFocus(J, pl.w), f = sc.P(cur.map((v, i) => (v + pl.mean[i]) / 2)), w = 330 / cam.z, h = 300 / cam.z;   /* the frame closes on the work, following the body half way so the picture neither swims nor loses it; it never leaves the full frame */
    let x = _rsClamp(f[0] - w / 2, -6, 324 - w), y = _rsClamp(f[1] - h / 2, 0, 300 - h);
    if (J.head) { const hd = sc.P([J.head[0], J.head[1], J.head[2] || 0]), m = 15;   /* feat 644 — the head stays in the picture: the frame slides toward it (a frame this size always has room for the head and most of the work) */
      x = _rsClamp(_rsClamp(x, hd[0] + m - w, hd[0] - m), -6, 324 - w); y = _rsClamp(_rsClamp(y, hd[1] + m - h, hd[1] - m), 0, 300 - h); }
    vb = [x, y, w, h].map(v => v.toFixed(1)).join(' '); }
  const FN = RS_FILTER_NAMES.includes(opts.filter) ? opts.filter : (opts.filter === undefined ? rsFilter() : 'none'), FX = RS_FILTERS[FN], fid = FX ? 'rsf' + (++_rsFltN) : '';   // feat 666
  const fdef = FX ? `<filter id="${fid}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="480" height="420" color-interpolation-filters="sRGB">${FX}</filter>` : '';
  return `<svg class="rs-svg${FX ? ' rs-f-' + FN : ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeAttr(opts.label || '')}"><defs>${sc.defs.join('')}${fdef}</defs>${FX ? `<g filter="url(#${fid})">` : ''}${body}
    ${path.length && !spec.pinned && !spec.noPath ? `<path class="rs-path" d="M${path.join(' L')}" fill="none"/><circle class="rs-path-now" cx="${now[0].toFixed(1)}" cy="${now[1].toFixed(1)}" r="2.6"/>` : ''}${FX ? '</g>' : ''}</svg>`;
}

function rsGifEncode(w, h, frames, palette) {
  const out = [], b = (...a) => { for (let i = 0; i < a.length; i++) out.push(a[i] & 255); }, u16 = v => { out.push(v & 255, (v >> 8) & 255); }, str = s => { for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i)); };
  str('GIF89a'); u16(w); u16(h); b(0xF7, 0, 0); for (let i = 0; i < 768; i++) out.push(palette[i] || 0);
  b(0x21, 0xFF, 11); str('NETSCAPE2.0'); b(3, 1); u16(0); b(0);
  frames.forEach(f => {
    b(0x21, 0xF9, 4, 0x04); u16(Math.max(2, Math.min(65535, Math.round(f.delay)))); b(0, 0); b(0x2C); u16(0); u16(0); u16(w); u16(h); b(0); b(8);
    const data = f.idx, buf = []; let codeSize = 9, next = 258, cur = 0, bits = 0, dict = new Map();
    const emit = c => { cur += c * Math.pow(2, bits); bits += codeSize; while (bits >= 8) { buf.push(cur & 255); cur = Math.floor(cur / 256); bits -= 8; } };
    emit(256); let pre = data[0];
    for (let i = 1; i < data.length; i++) { const k = data[i], key = pre * 256 + k, hit = dict.get(key);
      if (hit !== undefined) { pre = hit; continue; }
      emit(pre);
      if (next < 4096) { dict.set(key, next++); if (next > (1 << codeSize) && codeSize < 12) codeSize++; } else { emit(256); dict = new Map(); next = 258; codeSize = 9; }
      pre = k; }
    emit(pre); emit(257); if (bits > 0) buf.push(cur & 255);
    for (let i = 0; i < buf.length; i += 255) { const n = Math.min(255, buf.length - i); out.push(n); for (let j = 0; j < n; j++) out.push(buf[i + j]); }
    b(0);
  });
  b(0x3B); return new Uint8Array(out);
}
// the frames of one rep: [time in seconds, delay in 1/100 s]. A hold is a single long frame.
function rsGifTimes(spec, fps, speed, reel) {
  const list = []; let acc = 0;
  if (reel) { const C = rsReelLen(spec), n = Math.max(2, Math.min(360, Math.round(C / speed * fps))); for (let i = 0; i < n; i++) list.push([(i + 0.5) / n * C, C / speed / n * 100]); return list; }   // the camera moves through a hold too, so the reel is sampled evenly over its whole loop
  spec.phases.forEach(p => { const still = p.from === p.to;
    if (still) list.push([acc + p.sec / 2, p.sec / speed * 100]);
    else { const n = Math.max(2, Math.round(p.sec / speed * fps)); for (let i = 0; i < n; i++) list.push([acc + (i + 0.5) / n * p.sec, p.sec / speed / n * 100]); }
    acc += p.sec; });
  return list;
}
const RS_GIF_STYLE = '<style>.rs-path{stroke:#ffd84a;stroke-width:1.1;stroke-dasharray:3 3;stroke-opacity:.9;fill:none}.rs-path-now{fill:#ffd84a;stroke:#1b1d21;stroke-width:.6}</style>';
async function rsGifFrame(ctx, spec, t, views, cell, opt) {
  const W = cell[0], H = cell[1];
  for (let i = 0; i < views.length; i++) {
    ctx.fillStyle = '#1c1f24'; ctx.fillRect(i * W, 0, W, H);   // flat: 256 colours cannot hold a soft backdrop gradient without banding
    let svg = rsStageSvg(spec, t, views[i], { noPath: !opt.path });
    svg = svg.replace('<svg class="rs-svg"', `<svg width="${W}" height="${H}"`).replace('<defs>', RS_GIF_STYLE + '<defs>');
    /* onload, not decode(): decode() now and then never settles when hundreds of frames are made in a row. And a busy
       machine can leave one image's load unanswered for good, so each frame gets five seconds and three tries: the
       export then finishes or says it failed, it never hangs. */
    const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); let img = null;
    for (let k = 0; !img; k++) { try { img = await new Promise((ok, no) => { const im = new Image(), tm = setTimeout(() => no(new Error('frame timed out')), 5000); im.onload = () => { clearTimeout(tm); ok(im); }; im.onerror = () => { clearTimeout(tm); no(new Error('frame did not load')); }; im.src = url; }); } catch (e) { if (k >= 2) throw e; } }
    ctx.drawImage(img, i * W, 0, W, H);
  }
  if (opt.caption) { const at = rsAt(spec, t), fs = Math.max(10, Math.round(H / 24)); ctx.font = `600 ${fs}px ${opt.font || 'sans-serif'}`; ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, views.length * W, fs * 1.9); ctx.fillStyle = '#f2f2f2'; ctx.textAlign = 'start'; ctx.fillText(opt.title || '', fs * 0.6, fs * 0.45, views.length * W * 0.62);
    ctx.textAlign = 'end'; ctx.fillStyle = '#ffd84a'; ctx.fillText(at.phase.label, views.length * W - fs * 0.6, fs * 0.45, views.length * W * 0.34); }
}
/* One GIF from one or more views side by side. onProgress(0–1). Returns a Blob. */
async function rsGifBuild(spec, views, opt, onProgress) {
  const wide = v => v === 'front' || v === 'back', W = opt.size, H = Math.round(W * 300 / (views.every(wide) ? 360 : 330));
  const cv = document.createElement('canvas'); cv.width = W * views.length; cv.height = H; const ctx = cv.getContext('2d', { willReadFrequently: true });
  const times = rsGifTimes(spec, opt.fps, opt.speed, views.includes('reel')), n = times.length;
  // pass 1: the palette, from a sample of the frames
  const hist = new Uint32Array(32768), step = Math.max(1, Math.floor(n / 10));
  for (let i = 0; i < n; i += step) { await rsGifFrame(ctx, spec, times[i][0], views, [W, H], opt); const d = ctx.getImageData(0, 0, cv.width, H).data;
    for (let q = 0; q < d.length; q += 8) hist[((d[q] >> 3) << 10) | ((d[q + 1] >> 3) << 5) | (d[q + 2] >> 3)]++;
    if (onProgress) onProgress(0.25 * i / n); }
  const bins = []; for (let i = 0; i < 32768; i++) if (hist[i]) bins.push(i); bins.sort((a, c) => hist[c] - hist[a]);
  const pal = new Uint8Array(768), rgb = i => [((i >> 10) << 3) + 4, (((i >> 5) & 31) << 3) + 4, ((i & 31) << 3) + 4]; let np = 0;
  for (let thr = 22; np < 256 && thr >= 0; thr -= 6) for (let k = 0; k < bins.length && np < 256; k++) { const c = rgb(bins[k]); let far = true;
    for (let j = 0; j < np; j++) { const dr = pal[j * 3] - c[0], dg = pal[j * 3 + 1] - c[1], db = pal[j * 3 + 2] - c[2]; if (dr * dr + dg * dg + db * db <= thr * thr) { far = false; break; } }
    if (far) { pal[np * 3] = c[0]; pal[np * 3 + 1] = c[1]; pal[np * 3 + 2] = c[2]; np++; } }
  const near = new Int16Array(32768).fill(-1), pick = (bin) => { let v = near[bin]; if (v >= 0) return v; const c = rgb(bin); let best = 0, bd = 1e9;
    for (let j = 0; j < np; j++) { const dr = pal[j * 3] - c[0], dg = pal[j * 3 + 1] - c[1], db = pal[j * 3 + 2] - c[2], dd = dr * dr + dg * dg + db * db; if (dd < bd) { bd = dd; best = j; } } near[bin] = best; return best; };
  // pass 2: every frame, reduced to the palette
  const frames = [];
  for (let i = 0; i < n; i++) { await rsGifFrame(ctx, spec, times[i][0], views, [W, H], opt); const d = ctx.getImageData(0, 0, cv.width, H).data, idx = new Uint8Array(cv.width * H);
    for (let q = 0, k = 0; q < d.length; q += 4, k++) idx[k] = pick(((d[q] >> 3) << 10) | ((d[q + 1] >> 3) << 5) | (d[q + 2] >> 3));
    frames.push({ idx, delay: times[i][1] }); if (onProgress) onProgress(0.25 + 0.7 * (i + 1) / n);
    if (i % 4 === 3) await new Promise(r => setTimeout(r, 0)); }
  let ideal = 0, used = 0; frames.forEach(f => { ideal += f.delay; const d = Math.max(2, Math.round(ideal - used)); f.delay = d; used += d; });   // rounding to 1/100 s must not stretch the loop
  const bytes = rsGifEncode(cv.width, H, frames, pal); if (onProgress) onProgress(1);
  return new Blob([bytes], { type: 'image/gif' });
}

const mk = (motion, equip, opts) => { const f = RS_MOTIONS[motion]; if (!f) throw new Error('figure: no movement "' + motion + '"'); const o = Object.assign({}, opts), s = f(equip || 'none', o); s.rig = true; s.motion = motion; if (!s.equip) s.equip = 'none'; rsApplyMods(s, o); return s; };
const fig = f => (f === 'f' ? 'f' : 'm');
const api = {
  motions: Object.keys(RS_MOTIONS), views: Object.keys(RS_VIEWS).concat('reel'),
  looks: { skin: Object.keys(RS_SKIN_TONES), hair: Object.keys(RS_HAIR_TONES), style: RS_HAIR_STYLES.slice(), hat: RS_HATS.slice(), hatColor: Object.keys(RS_HAT_TONES), beard: RS_BEARDS.slice(), eyes: RS_EYES.slice(), top: RS_TOPS.slice(), topColor: Object.keys(RS_CLOTH_TONES), shorts: Object.keys(RS_CLOTH_TONES), shoes: Object.keys(RS_SHOE_TONES), neck: RS_NECKS.slice(), bands: RS_BANDS.slice(), eyeColor: Object.keys(RS_EYE_TONES), ...Object.fromEntries(Object.keys(RS_FACE).map(k => [k, RS_FACE[k].slice()])) },
  spec: mk, total: s => rsTotal(s),
  svg: (s, time, view, o) => RS_GIF_STYLE + rsStageSvg(s, time, view || 'three', Object.assign({}, o, { fig: fig(o && o.figure) })),
  mount(el, o) {
    o = o || {}; const s = o.spec || mk(o.motion, o.equip, o.opts), reel = () => view === 'reel';
    let view = o.view || 'three', time = 0, raf = 0, last = 0, label = null, dead = false;
    const len = () => (reel() ? rsReelLen(s) : rsTotal(s));
    const paint = () => { el.innerHTML = api.svg(s, time, view, { figure: o.figure, look: o.look, label: o.label });
      const l = rsAt(s, time).phase.label; if (l !== label) { label = l; if (o.onPhase) o.onPhase(l, time); } };
    const tick = ts => { raf = 0; if (dead) return; time += Math.min(0.1, (ts - (last || ts)) / 1000) * (o.speed || 1); last = ts;
      if (o.loop === false && time >= len()) { time = len() - 1e-3; paint(); return; }
      paint(); raf = requestAnimationFrame(tick); };
    const ctl = { play() { if (!raf && !dead) { last = 0; if (o.loop === false && time >= len() - 0.01) time = 0; raf = requestAnimationFrame(tick); } },
      pause() { cancelAnimationFrame(raf); raf = 0; }, setView(v) { view = v; paint(); },
      destroy() { ctl.pause(); dead = true; el.innerHTML = ''; } };
    paint(); if (o.autoplay !== false) ctl.play(); return ctl;
  },
  async gif(what, o) { o = o || {}; const s = what.spec || mk(what.motion, what.equip, what.opts), keep = state.rsFigure, keepA = state.rsAvatar; state.rsFigure = fig(what.figure); state.rsAvatar = what.look ? { m: what.look, f: what.look } : null;
    try { return await rsGifBuild(s, what.views || ['three'], { size: o.size || 320, fps: o.fps || 15, speed: o.speed || 1, path: !!o.path }, o.onProgress); } finally { state.rsFigure = keep; state.rsAvatar = keepA; } },
};
(typeof window !== 'undefined' ? window : globalThis).figure = api;
})();
