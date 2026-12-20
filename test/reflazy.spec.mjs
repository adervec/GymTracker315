// feat 920 — the Reference is in the page only while it is open: built on arrival, emptied on leaving.
import { test, expect } from '@playwright/test';

test('the page is small until the Reference opens, and small again after', async ({ page }) => {
  await page.goto('/gym-tracker.html', { waitUntil: 'load' });
  await page.waitForFunction(() => typeof renderRef === 'function' && typeof navTo === 'function' && VAR_INDEX.size > 0);
  const r = await page.evaluate(() => { const n = () => document.querySelectorAll('*').length, ref = () => document.getElementById('ref-exercises').childElementCount, out = {};
    navTo('workout'); out.start = [n(), ref()];
    renderRef(); out.away = ref();                                   // a setting that re-renders the Reference while you are elsewhere builds nothing
    navTo('reference'); out.open = [n(), ref(), document.getElementById('ref-results-count').textContent];
    const fam = document.querySelector('#ref-exercises .exercise'), id = fam.getAttribute('data-id').slice(4); out.empty = document.querySelectorAll('#ref-exercises .variation').length; toggleEx(id); out.opens = fam.classList.contains('open'); out.filled = fam.querySelectorAll('.variation').length;
    navTo('body'); out.left = [n(), ref()];
    const u = [...VAR_INDEX.keys()][0], i = VAR_INDEX.get(u); navTo('reference'); out.reveal = _refRevealVariation(i.family.id, u); navTo('workout'); out.end = ref();
    return out; });
  expect(r.start[0], 'not hundreds of thousands of hidden elements').toBeLessThan(40000); expect(r.start[1]).toBe(0); expect(r.away).toBe(0);
  expect(r.open[0], 'feat 923 - open, the Reference is headers only').toBeLessThan(40000); expect(r.open[1]).toBeGreaterThan(90); expect(r.filled, 'opening a movement writes its variations').toBeGreaterThan(0); expect(r.empty, 'the others stay unbuilt').toBe(0); expect(r.open[2]).toMatch(/\d+ movements · \d+ variations/); expect(r.opens).toBe(true);
  expect(r.left[0]).toBeLessThan(40000); expect(r.left[1]).toBe(0); expect(r.reveal, 'a jump to one exercise still lands').toBe(true); expect(r.end).toBe(0);
});
