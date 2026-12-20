// feat 925 — every theme readable, every control big enough for a thumb, and the layout bugs a phone showed.
import { test, expect } from '@playwright/test';

const seed = theme => { document.querySelectorAll('.onboard,.toast').forEach(e => e.remove()); state.theme = theme; applyTheme(theme);
  const by = t => [...VAR_INDEX].find(([, i]) => i.variation.title === t)[0], day = d => new Date(Date.now() - d * 864e5).toISOString();
  state.sessions = [20, 16, 12, 8, 4, 2].map((d, k) => ({ id: 'r' + k, date: day(d), startedAt: day(d), exercises: [['Barbell Flat Bench Press', 80 + k, 8], ['Standard Lat Pulldown', 60 + k, 10], ['Lying Leg Curl', 40, 12]].map(([t, w, r]) => ({ varUuid: by(t), sets: [0, 1, 2].map(i => ({ w, r: r - i })) })) }));
  state.bodyComp = [20, 2].map((d, i) => ({ date: day(d), weightKg: 84 - i, bodyFatPct: 18, waistCm: 88 })); saveState(); render(); };
const open = async (page, theme) => { await page.goto('/gym-tracker.html', { waitUntil: 'load' }); await page.waitForFunction(() => typeof navTo === 'function' && typeof inkFor === 'function' && VAR_INDEX.size > 0); await page.evaluate(seed, theme); };
// text whose colour sits too close to what is behind it
const faint = () => { const lum = c => { const L = c.slice(0, 3).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2]; }, rgb = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const v = m[1].split(/[ ,/]+/).map(Number); return [v[0], v[1], v[2], v[3] == null ? 1 : v[3]]; }, over = (f, g) => [0, 1, 2].map(i => f[i] * f[3] + g[i] * (1 - f[3])).concat(1);
  const bgOf = e => { const st = []; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); let c = null; if (/gradient/.test(s.backgroundImage)) { const cs = s.backgroundImage.match(/rgba?\([^)]+\)/g); if (cs) c = rgb(cs[0]); } if (!c || !c[3]) c = rgb(s.backgroundColor); if (c && c[3] > 0) { st.push(c); if (c[3] > 0.98) break; } } let g = [255, 255, 255, 1]; for (let i = st.length - 1; i >= 0; i--) g = over(st[i], g); return g; };
  const vis = e => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; let o = 1; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; o *= +s.opacity; } return o > 0.35; };
  const out = []; for (const e of document.body.querySelectorAll('*')) { if (e.closest('svg') || e.closest('[disabled]') || ![...e.childNodes].some(n => n.nodeType === 3 && /[\p{L}\p{N}]/u.test(n.textContent)) || !vis(e)) continue; const s = getComputedStyle(e), f = rgb(s.color), g = bgOf(e); if (!f) continue; const x = lum(over(f, g)), y = lum(g), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (r < 3) out.push((e.className || e.tagName).toString().slice(0, 40) + ' ' + r.toFixed(1) + ' "' + e.textContent.trim().slice(0, 24) + '"'); }
  return [...new Set(out)]; };

for (const theme of ['light', 'dark', 'vapor', 'parchment']) test(`feat 925 — ${theme}: nothing on the main pages is too faint to read`, async ({ page }) => {
  test.slow(); await open(page, theme); const bad = {};
  for (const id of ['workout', 'log', 'history', 'trends', 'body', 'volume', 'achievements', 'plan-creator', 'set-workout']) { await page.evaluate(i => navTo(i), id); await page.waitForTimeout(250); const r = await page.evaluate(faint); if (r.length) bad[id] = r.slice(0, 6); }
  await page.evaluate(() => startExerciseFromSuggestion([...VAR_INDEX].find(([, i]) => i.variation.title === 'Barbell Flat Bench Press')[0])); await page.waitForTimeout(400); const r = await page.evaluate(faint); if (r.length) bad.sheet = r.slice(0, 6);
  expect(bad).toEqual({});
});

test('feat 925 — every theme: text on the accent, the small print and the status colours reach their contrast', async ({ page }) => {
  await open(page, 'dark');
  const r = await page.evaluate(() => { const bad = [], lum = h => { const L = [0, 2, 4].map(i => parseInt(h.slice(1 + i, 3 + i), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2]; }, cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const ids = [...BUILTIN_THEMES, ...Object.keys(THEME_DEFS)]; ids.forEach(id => { applyTheme(id); const g = v => getComputedStyle(document.documentElement).getPropertyValue('--' + v).trim();
      [['accent', 'on-accent', 4.4], ['accent2', 'on-accent2', 4.4], ...['text3', 'text2', 'accent-ink', 'good-ink', 'warn-ink', 'danger-ink', 'info-ink', 'gold-ink'].flatMap(v => ['bg2', 'bg3'].map(b => [b, v, 4.4]))].forEach(([b, f, min]) => { if (cr(g(b), g(f)) < min) bad.push(id + ' ' + f + ' on ' + b + ' ' + cr(g(b), g(f)).toFixed(1)); }); });
    applyTheme('dark'); return { n: ids.length, bad, ink: inkFor('#b48aff') }; });
  expect(r.bad).toEqual([]); expect(r.n).toBeGreaterThan(30); expect(r.ink).toMatch(/^#[0-9a-f]{6}$/);
});

test('feat 924 — the one-limb choice is on the screen, not folded away; delete buttons look like delete buttons', async ({ page }) => {
  await open(page, 'dark');
  const r = await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)); navTo('history'); await wait(200); const d = getComputedStyle(document.getElementById('trk-delete-all-history-btn')).backgroundColor, a = getComputedStyle(document.getElementById('trk-fab')).backgroundColor;
    startExerciseFromSuggestion([...VAR_INDEX].find(([, i]) => i.variation.id === 'hack-squat')[0]); await wait(400); return { d, a, h: [...document.querySelectorAll('#trk-limb-select [data-limb-pick]')].map(b => b.getBoundingClientRect().height) }; });
  expect(r.h.length).toBe(2); expect(Math.min(...r.h), 'both versions can be seen and tapped').toBeGreaterThanOrEqual(38); expect(r.d).not.toBe(r.a);
});

test('feat 925 — the Glossary sits under the top bar with its search in reach; the Reference shows its pills', async ({ page }) => {
  await open(page, 'light');
  const r = await page.evaluate(async () => { const wait = ms => new Promise(q => setTimeout(q, ms)), at = e => { const b = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)); };
    navTo('glossary'); await wait(400); const out = { bar: at(document.querySelector('#app-topbar .tt-crumb.current')), search: at(document.getElementById('ref-gloss-search') || document.querySelector('#ref-gloss-panel input')), title: at(document.querySelector('#ref-gloss-panel .gloss-title')) };
    navTo('reference'); await wait(600); out.pills = at(document.querySelector('#panel-reference .reflect-pill.active')); return out; });
  expect(r).toEqual({ bar: true, search: true, title: true, pills: true });
});

test('feat 925 — on a touch screen every control is finger-sized and nothing runs off the side', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'a mouse keeps its tighter rows'); test.slow(); await open(page, 'light'); const bad = {};
  const scan = () => { const vis = e => { const r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; for (let x = e; x; x = x.parentElement) { const s = getComputedStyle(x); if (s.visibility === 'hidden' || s.display === 'none') return false; } return true; }, act = document.querySelector('.modal.open') || document.querySelector('.panel.active');
    const small = [...act.querySelectorAll('button,select,input:not([type=range]):not([type=checkbox]):not([type=radio])')].filter(e => vis(e) && !e.closest('.yh-grid') && e.getBoundingClientRect().height < 40).map(e => (e.className || e.id).toString().slice(0, 30) + ' ' + Math.round(e.getBoundingClientRect().height)), tiny = [...act.querySelectorAll('*')].filter(e => !e.closest('svg') && vis(e) && [...e.childNodes].some(n => n.nodeType === 3 && /\p{L}{3}/u.test(n.textContent)) && parseFloat(getComputedStyle(e).fontSize) < 11).map(e => (e.className || e.tagName).toString().slice(0, 30));
    return { small: [...new Set(small)].slice(0, 8), tiny: [...new Set(tiny)].slice(0, 8), side: document.scrollingElement.scrollWidth - innerWidth }; };
  for (const id of ['workout', 'log', 'history', 'body', 'plan-creator', 'split-planner', 'set-workout', 'set-coach', 'gyms']) { await page.evaluate(i => navTo(i), id); await page.waitForTimeout(250); const r = await page.evaluate(scan); if (r.small.length || r.tiny.length || r.side > 1) bad[id] = r; }
  await page.evaluate(() => startExerciseFromSuggestion([...VAR_INDEX].find(([, i]) => i.variation.title === 'Barbell Flat Bench Press')[0])); await page.waitForTimeout(400); const r = await page.evaluate(scan); if (r.small.length || r.tiny.length || r.side > 1) bad.sheet = r;
  expect(bad).toEqual({});
});

test('feat 925 — the exercise screen shows every action with its name, as tiles', async ({ page }) => {
  await open(page, 'light'); await page.evaluate(() => startExerciseFromSuggestion([...VAR_INDEX].find(([, i]) => i.variation.title === 'Barbell Flat Bench Press')[0])); await page.waitForTimeout(400);
  const r = await page.evaluate(() => { const a = [...document.querySelectorAll('#trk-ex-actions .ex-act')].filter(e => e.getBoundingClientRect().height > 0); return { names: a.map(e => e.textContent.replace(/[^\p{L} ]/gu, '').trim()), rows: new Set(a.map(e => Math.round(e.getBoundingClientRect().top))).size, hs: a.map(e => Math.round(e.getBoundingClientRect().height)) }; });
  expect(r.names.every(n => n.length >= 3), r.names.join(' | ')).toBe(true); expect(r.rows).toBeLessThanOrEqual(2); expect(Math.min(...r.hs)).toBeGreaterThanOrEqual(44);
});
