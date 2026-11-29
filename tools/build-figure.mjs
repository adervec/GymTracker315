// Builds figure.js, the posing rig and its surfaces as one standalone script for other apps (house standard 27:
// shared, not copied). The code is CUT from gym-tracker.html, never written twice: node tools/build-figure.mjs
// ponytail: cut by marker text; if a marker moves the build throws, and test/figure.spec.mjs fails when figure.js is stale.
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../gym-tracker.html', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('marker not found: ' + (i < 0 ? a : b)); return src.slice(i, j); };
const rig = cut('const RS = { shank:', '/* ---------------- the player ---------------- */');
const gif = cut('function rsGifEncode(w, h, frames, palette) {', 'const RS_GIF_VIEWS =');

export const text = `/* figure.js — the GymTracker posing rig: a gold figure that performs every GymTracker movement, drawn as SVG.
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
const t = (s, v) => String(s).replace(/\\{(\\w+)\\}/g, (m, k) => (v && k in v ? v[k] : m));
const escapeAttr = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let state = { rsFigure: 'm' };
${rig}
${gif}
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
`;

if (process.argv[1] && process.argv[1].endsWith('build-figure.mjs')) { writeFileSync(new URL('../figure.js', import.meta.url), text); console.log('figure.js', text.length, 'bytes'); }
