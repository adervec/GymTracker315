import { test, expect } from '@playwright/test';
import fs from 'node:fs';
// feat 959 - the part of STYLE.md a script can check: every exercise, plan, glossary entry and phrase of the interface
const CAPS = new Set('TRX EZ BOSU RPE RIR AMRAP EMOM ACL MTS PVC GHD PRO III BMX SUP GTN LED HIIT HRV CPR ATG SLDL RDL PNF CARS PAILS RAILS RKC FRC TFL VMO MCL PCL UCL LCL CNS COPD REM NEAT GERD DOMS PPL PHUL PHAT MEV MAV MRV TDEE BMR BMI EMG DOTS IPF USAPL USPA WRPF IFBB FTP VDOT CTL ATL TSB CSS SPM WOD BPM RHR HRR LISS SMR MVC ATP NBA NFL MMA BJJ USA IWF GPP TUT DEXA BIA DNA ECG GPS PDF CSV JSON URL API AAS SNS MSR NNN UNESCO SAID MMS CCS TNS TMD LMNT POLICE FIBA ABC ROM GPX TCX FIT MRI SARM PED IGF EPOC WOD ACE BFR MET RFT EAA BCAA'.split(' '));
const RULES = [
  ['em dash', /—|\s–\s/], ['arrow or ~', /[→←↑↓≈~]/], ['shorthand', /\s\+\s|(?<!Prison|Cell)\s&\s(?!Cell)|\bw\/|\b(DB|BB|KB|BW)s?\b/], ['exclamation mark', /!/], ['write "seconds"', /(?<!\b1[89]\d)\b(?!1[89]\d\ds)\d+\s?s\b/], ['write "degrees"', /\d°/],
  ['contraction', /\b\w+(n['’]t|['’](re|ve|ll|m))\b|\b(it|that|there|here|what|let)['’]s\b/i],
  ['empty word', /\b(truly|literally|honestly|ultimate|crucial|killer|brutal\w*|savage|game[- ]chang\w*|cheat(s|ing|ed)?|the point is|whole (point|job|brief)|bang for|no excuses|underrated|humbling|humbles?|torch(es|ing|ed)?|bulletproof\w*|nasty|wicked|insane|dial(ed)? in)\b/i],
];
const flags = s => [...RULES.filter(([, r]) => r.test(s)).map(([n]) => n), ...(s.match(/\b[A-Z]{3,}\b/g) || []).filter(w => !CAPS.has(w)).map(w => 'capitals ' + w)];
const bad = rows => rows.flatMap(([id, s]) => flags(s).map(f => `${id}: ${f}: ${s.slice(0, 110)}`));

test('the check itself finds the old way of writing', () => {
  for (const [s, f] of [['Bar to mid-chest — drive.', 'em dash'], ['Hold 30s, elbows at 45°', 'write "seconds"'], ["Don't bounce", 'contraction'], ['A BRUTAL finisher', 'empty word'], ['Keep it SLOW', 'capitals SLOW'], ['Dumbbell & cable', 'shorthand']]) expect(flags(s), s).toContain(f);
  expect(flags('A push-up where you sink back until your forearms rest on the floor. Hold it for 30 seconds.')).toEqual([]);
});

test('exercises, plans and the glossary follow STYLE.md', async ({ page }) => {
  await page.goto('/gym-tracker.html');
  await page.waitForFunction(() => typeof VAR_INDEX !== 'undefined' && VAR_INDEX.size > 0 && typeof exVarDocs === 'function' && typeof glossary !== 'undefined', null, { timeout: 30000 });
  const T = await page.evaluate(() => {
    const ex = [], plan = [], glos = [];
    for (const [u, i] of VAR_INDEX) { const d = exVarDocs(u) || {}; for (const k of ['best', 'cue', 'tip', 'warning', 'setup', 'movement', 'mistakes']) for (const s of [].concat(d[k] || [])) ex.push([i.family.id + '/' + i.variation.id + ' ' + k, String(s)]); }
    for (const p of SEED_PLANS) { plan.push([p.id, p.name], [p.id, p.desc || '']); p.steps.forEach((s, n) => plan.push([p.id + ' step ' + n, s.desc || ''])); }
    for (const g of glossary) glos.push([g.term, g.def || g.definition || g.text || '']);
    return { ex, plan, glos };
  });
  expect(T.ex.length).toBeGreaterThan(20000); expect(T.plan.length).toBeGreaterThan(1200); expect(T.glos.filter(g => g[1]).length).toBeGreaterThan(200);
  expect(bad([...T.ex, ...T.plan, ...T.glos])).toEqual([]);
});

test('no phrase of the interface has an em dash or an exclamation mark', () => {
  const keys = Object.keys(JSON.parse(fs.readFileSync(new URL('../locales/en.json', import.meta.url), 'utf8')));
  expect(keys.filter(k => /—/.test(k) || /!/.test(k.replace(/<code>[^<]*<\/code>/g, '')))).toEqual([]);
});
