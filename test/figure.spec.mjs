// figure.js is the posing rig as one standalone script for other apps (house standard 27). It is generated from
// gym-tracker.html, so the first test fails whenever the renderer changed and the build was not rerun:
//   node tools/build-figure.mjs
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { text } from '../tools/build-figure.mjs';

test('figure.js is the current build of the renderer', () => {
  expect(readFileSync(new URL('../figure.js', import.meta.url), 'utf8') === text, 'figure.js is stale: run node tools/build-figure.mjs').toBe(true);
});

test('figure.js stands alone: it draws, plays, reports phases, makes a GIF, and draws what the app draws', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof rsStageSvg === 'function');
  const app = await page.evaluate(() => { const s = RS_MOTIONS.squat('barbell', {}); s.rig = true; s.motion = 'squat'; rsApplyMods(s, {});
    return rsStageSvg(s, 1.2, 'three', { fig: 'f' }).split('<').length; });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto('about:blank');
  await page.setContent('<!doctype html><div id="a" style="width:330px;height:300px"></div>');
  await page.addScriptTag({ path: 'figure.js' });
  const r = await page.evaluate(async () => {
    const out = { n: figure.motions.length, globals: ['RS_MOTIONS', 'rsStageSvg', 'state'].filter(k => k in window) };
    out.same = figure.svg(figure.spec('squat', 'barbell'), 1.2, 'three', { figure: 'f' }).replace(/<style>.*?<\/style>/, '').split('<').length;
    const el = document.getElementById('a'), phases = [], c = figure.mount(el, { motion: 'squat', equip: 'barbell', view: 'side', speed: 4, onPhase: l => phases.push(l) });
    const first = el.innerHTML; for (let k = 0; k < 60 && phases.length < 2; k++) await new Promise(ok => setTimeout(ok, 100));   /* until the second phase, however slowly the frames come */ out.moved = el.innerHTML !== first; out.phases = phases.length;
    c.pause(); const held = el.innerHTML; await new Promise(ok => setTimeout(ok, 150)); out.paused = el.innerHTML === held;
    c.setView('front'); out.front = /viewBox="0 0 360 300"/.test(el.innerHTML); c.destroy(); out.gone = el.innerHTML === '';
    const b = await figure.gif({ motion: 'plank', views: ['side'] }, { size: 96, fps: 5 }); out.gif = new TextDecoder().decode(new Uint8Array(await b.arrayBuffer()).slice(0, 6)); out.bytes = b.size;
    try { figure.spec('no-such-move'); out.threw = false; } catch (e) { out.threw = true; }
    return out; });
  expect(errors).toEqual([]);
  expect(r.n).toBeGreaterThanOrEqual(100); expect(r.globals).toEqual([]);
  expect(r.same).toBe(app);
  expect(r.moved).toBe(true); expect(r.phases).toBeGreaterThan(1); expect(r.paused).toBe(true); expect(r.front).toBe(true); expect(r.gone).toBe(true);
  expect(r.gif).toBe('GIF89a'); expect(r.bytes).toBeGreaterThan(500); expect(r.threw).toBe(true);
});
