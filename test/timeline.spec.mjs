// feat 639 — the workout timeline: one row per exercise on a shared clock, drawn in the theme's colours.
import { test, expect } from '@playwright/test';

test('feat 639 — a row per exercise, a bar per set, a tap says what the set was, and it fits a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderWorkoutTimeline === 'function' && VAR_INDEX.size > 0, null, { timeout: 15000 });
  const r = await page.evaluate(() => {
    const ids = Array.from(VAR_INDEX.keys()).filter(u => exMode(u).mode !== 'time' && exMode(u).mode !== 'bodyweight').slice(0, 3);
    const t0 = Date.now() - 50 * 60000, at = m => new Date(t0 + m * 60000).toISOString();
    const set = (m, w, r) => ({ w, r, wTs: at(m), ts: at(m + 1) });
    const ses = { date: at(0), endedAt: at(45), exercises: [
      { varUuid: ids[0], sets: [set(2, 60, 10), set(5, 70, 8), set(8, 80, 6)] },
      { varUuid: ids[1], sets: [set(14, 40, 12), set(17, 40, 11)] },
      { varUuid: ids[2], sets: [set(30, 20, 15), { w: 20, r: '<i>9</i>', ts: at(34) }] } ] };
    const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:99999;background:var(--bg);padding:12px';
    host.innerHTML = renderWorkoutTimeline(ses) + renderWorkoutTimeline({ date: at(0), exercises: [] }) + renderWorkoutTimeline({ date: at(0), endedAt: at(9), exercises: [{ varUuid: ids[0], sets: [{ w: 50, r: 5 }] }] });
    document.body.appendChild(host);
    const card = host.querySelector('.timeline-card'), sets = [...card.querySelectorAll('.tl-set')], box = e => e.getBoundingClientRect(), cb = box(card);
    sets[1].click();
    const h = sets.slice(0, 3).map(e => box(e).height);
    return { lanes: card.querySelectorAll('.tl-lane').length, sets: sets.length, inside: sets.every(e => box(e).left >= cb.left && box(e).right <= cb.right),
      order: [...card.querySelectorAll('.tl-lane')].map(l => box(l.querySelector('.tl-set')).left), read: card.querySelector('.tl-readout').textContent, on: card.querySelectorAll('.tl-set.on').length,
      taller: h[0] < h[1] && h[1] < h[2], injected: card.querySelectorAll('.tl-rep i').length, names: [...card.querySelectorAll('.tl-name')].map(n => n.textContent), title: VAR_INDEX.get(ids[0]).variation.title,
      empty: host.querySelectorAll('.timeline-card')[1].querySelector('.timeline-empty') != null, untimed: host.querySelectorAll('.timeline-card')[2].querySelectorAll('.tl-set').length,
      over: document.documentElement.scrollWidth > innerWidth, svg: host.querySelectorAll('svg').length };
  });
  expect(r.lanes).toBe(3); expect(r.sets).toBe(7);
  expect(r.inside).toBe(true); expect(r.over).toBe(false);
  expect(r.order[0]).toBeLessThan(r.order[1]); expect(r.order[1]).toBeLessThan(r.order[2]);   // rows in the order the exercises were started
  expect(r.names[0]).toBe(r.title);
  expect(r.read).toContain(r.title); expect(r.read).toContain('70×8'); expect(r.on).toBe(1);
  expect(r.taller).toBe(true);                                                                // a heavier set is a taller bar
  expect(r.injected).toBe(0);                                                                 // a set's reps are text, never markup
  expect(r.empty).toBe(true); expect(r.untimed).toBe(1);
  expect(r.svg).toBe(0);                                                                      // real pixels: nothing is stretched
});
