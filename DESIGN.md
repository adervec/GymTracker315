# Gym Tracker — Design & As‑Built Spec

A single‑file, offline‑first progressive‑overload gym tracker plus an exhaustive
exercise reference. Everything (UI, data, exercise library, glossary, anatomy chart)
lives in **`gym-tracker.html`** — no build step, no dependencies, no network. All
user data is stored in the browser via `localStorage`, with optional file/folder
sync on Chromium desktop.

Guiding principle surfaced throughout the UI: **beat last session** — more reps,
more weight, or more sets. Strength sets are compared with estimated 1RM,
`e1RM = weight × (1 + reps/30)`.

The feature backlog lives in **`Fitness App Features.xls`** (legacy BIFF `.xls`).
Status legend used there: **DONE** shipped · **ONHOLD** deferred.
Open items raised since that file went stale are tracked in **`TODO.md`**.

---

## 1. File architecture

`gym-tracker.html` is one HTML document with three top‑level `<script>` blocks that
share the global scope:

| Block | Role | Key contents |
|------|------|--------------|
| **1 — App logic** | The tracker | `FAMILIES` (compact, machine‑readable exercise data with UUIDs), state & storage, auto‑save/load, themes, settings drawer, volume/muscle model, muscle/cardio analytics, gyms, body comp, log modal, **`render()`** (tracker) |
| **2 — Reference & glossary** | The reference panel | `icons`, `exercises` (rich human‑readable docs sharing the same UUIDs), importance/difficulty ratings, body‑position tables, `glossary`, anatomy chart, **`renderRef()`** (reference) |
| **3 — Nav switcher** | Top‑bar panel switching | `switchPanel()`, build stamp |

Two parallel exercise datasets are intentional: **`FAMILIES`** drives logging,
the picker, volume and tracking; **`exercises`** drives the reference documentation.
They share variation **UUIDs**.

> **Adding/removing a variation touches BOTH datasets.** Put the variation in the readable
> `exercises` block (full cue/setup/movement/mistakes/programming/position docs) **and** in the
> compact `FAMILIES` JSON (`{id, uuid, title, cue, tip, warning, best, subvariation}`) under the
> matching family — using the **same UUID** in both. Editing only `exercises` documents the move
> but leaves it unloggable (it won't appear in the tracker picker); editing only `FAMILIES` makes it
> loggable but undocumented. (E.g. the Freemotion functional-trainer variations — feat 59.)

> **Latent bug fixed earlier:** both blocks declared a global `function render()`;
> block 2's reference one clobbered block 1's tracker one after load. The reference
> function was renamed **`renderRef()`**. An init simulation (`node` + DOM stub) is
> used to confirm all three blocks evaluate with no runtime errors and that every
> render path executes. It has since caught real bugs (a `GYM_EQUIP` TDZ; a string
> escaping error) before they shipped.

### Panels, tabs & overlays
- **Top bar:** title · `📈 Tracker` / `📚 Reference` tabs · `📖 Glossary` · `⚙ Settings` · `? Help`
  (Reference vs Glossary now use distinct emoji — feat 48).
- **Tracker panel** tabs: `Log` · `History` · `Volume` · `Trends` · `Body` · `Gyms`.
- **Reference panel:** searchable/filterable movement library.
- **Overlays:** Settings drawer, Help panel, Glossary panel (with anatomy chart), Log modal, Notes modal.
- The Glossary overlay relocates to `<body>` on open so it works from any panel and is themed globally.
- **Glossary view (feat 59):** opens as a full page by default, or a right-side slide-in drawer
  (Settings → Reference → *Glossary view*, persisted as `glossaryAsPage`, default `true`). Same panel and
  content either way — page mode just drops the slide animation/backdrop and goes edge-to-edge. The panel's
  z-index sits above the top bar so its header/✕ are never occluded in either mode.
- **Settings drawer cleanup (feat 60):** the drawer template stays flat (`.drawer-section-title` + sibling
  rows); after every render, **`decorateSettingsSections()`** wraps each title + its following siblings into a
  collapsible `.drawer-section`, so the giant template is untouched. A header search box (kept *outside*
  `#settings-drawer-body` so it survives re-renders) drives **`applySettingsFilter()`** for row/section-level
  filtering. Collapse state is persisted in `state.settingsCollapse` (in `SETTINGS_KEYS`, so it survives reloads
  and is kept on merge-imports); the **Theme** section is collapsed by default (43 swatches were the bulk) and
  shows the active theme as a header hint. Theme swatches were also compacted (6 cols, 24px dots).
- **Internationalization groundwork (feat 61):** `t(key, params)` resolves a string for the active language
  (`state.lang`, persisted in `SETTINGS_KEYS`; default *and only* option `'en'`) with **current → English → raw
  key** fallback and `{name}` interpolation. **`applyI18n(root)`** translates static markup tagged with
  `data-i18n` (text) / `data-i18n-title` / `data-i18n-aria` / `data-i18n-placeholder` (attributes) and runs on
  load and on every **`setLang()`**. Adding a language is **data-only**: push to `LANGUAGES` (code + native name)
  and add a matching `I18N[code]` dictionary — the Settings → *Language* picker (built from `LANGUAGES`) and the
  switch machinery handle the rest. Only the top bar + settings chrome are wired so far; JS-rendered strings use
  `t()`, and section titles can be translated safely via a `data-sec-id` override (keeps collapse IDs stable).
- **Read-only mode (feat 62):** `state.readonly` (Settings → Preferences, default off). `isReadonly()` +
  `roBlocked(action)` gate the main write paths (`saveSets`, `startWorkout`/`endWorkout`, `deleteExercise`,
  history set-delete, `importData`, `saveBodyEntry`, `saveNotes`, gym add/delete/edit, reset-all); `render()`
  toggles a `body.readonly` class that hides the FAB and shows the `#ro-banner` indicator. Settings/preferences
  stay editable (so the mode can be turned back off).
- **Choice dialog + unsaved-set guard (feat 62):** `choiceDialog({title, message, choices})` is a reusable
  promise-based 3-button modal. `endWorkout()` now checks `hasUnsavedSets()` (unsaved sets sitting in `pending`)
  and forces **Save & end / Discard & end / Continue** before finishing via `finalizeEndWorkout()`. `saveSets()`
  now returns `true`/`false` so the dialog knows whether the save succeeded.
- **Biometric freshness (feat 63):** bodyweight exercises (`exMode().mode==='bodyweight'`) can't be saved with no
  recorded bodyweight (`getCurrentBodyweightKg()`). `startWorkout()` surfaces `biometricWarnings()` — bodyweight
  missing/stale by default (`warnStaleBodyweight`), other biometrics opt-in (`warnOtherBiometrics`, default off),
  threshold `biometricStaleDays` (default 14 ≈ 2 weeks). Configured in Settings → *Biometrics*.
- **OSK Next/Done swap + About (feat 62):** the on-screen numpad's *Next* and *Done* swapped places (Next → header,
  Done → primary action). Settings → *About* now carries an **Early Access** disclaimer, a *Built by Adam Eryavec,
  P.Eng. with Claude Code* credit, and the `APP_BUILD` stamp.
- **OSK calculator + log-set fixes (feat 65):** a persistent 🧮 toggle adds `( ) ÷ × − +` keys and a safe
  BEDMAS evaluator (`evalExpr`, input restricted to arithmetic) so `45+45×2` commits `135`. `addSetRow` now
  enforces ≤1 incomplete row (no more stacked blanks); the exercise picker re-renders results-only on keystroke
  (`renderPickerResults`/`bindPickerResults`) so the search ✕ no longer jiggles.
- **TTS + UI polish (feat 66/67):** `speakRandomTip()` reads a random cue/tip aloud on exercise select
  (`state.ttsTips`, default on). App-wide `user-select: none` (form fields exempt) — supersedes the old
  highlight→glossary gesture. Tips & Details has an *Open full reference entry* link (`openReferenceFor`).
- **Workout metronome (feat 69):** customizable audio+haptic beat (`state.metronome`: bpm/audio/freq/vol/haptic/
  accentEvery, in `SETTINGS_KEYS`). Engine is a `setInterval` ticker driving a WebAudio click + `navigator.vibrate`;
  on/off is **runtime-only and resets OFF on `startWorkout`/end**. Toggle + BPM ±5 live on the Log tab during a
  workout; full config in Settings → *Metronome*.
- **Muscle-volume roll-up fix (feat 69):** `MUSCLE_CONTRIB` uses head-level ids (e.g. `biceps-long/short`); the
  `'muscle'`-level Volume view never rolled them to the parent (`biceps`), so multi-head muscles read blank and
  only single-part muscles like **brachialis** showed. `getWeeklyMuscleVolume` now applies **`toMuscleContrib`**
  (head→parent) for muscle level, mirroring `toHeadContrib` for head level.
- **Workout plans (feat 70):** `state.plans` (in `SETTINGS_KEYS`, seeded once from `SEED_PLANS` — 8 plans:
  PPL / Upper / Lower / 2× Full Body / Core). A plan = `{id, name, steps:[{id, sets, options:[{type:'movement',
  familyId} | {type:'variation', uuid}]}]}` — ordered, **suggested-not-enforced** steps; each option is a whole
  movement or a specific variation. Optionally attached to a session via **`session.planId`** (changeable/
  abandonable mid-workout). On the Log tab `renderPlanGuide` shows the plan card (per-step `logged/target` sets,
  current/done state, tap-an-option to log it, **live ETA** from `computePlanETA` = remaining sets ×
  `computeRestStats` set+rest times, and a **⚠ gym** warning via `stepImpossibleInGym` when an active gym can do
  none of a step's options). The feat-55 auto PUSH/PULL/LOWER/CORE suggester (`computeRemainingWork`) is gated to
  run **only when no plan is attached**. The plan creator (the **`plan-creator` router page** since feat 184; was the
  `#plans-panel` overlay) is a full builder: list → editor (name, add/reorder/delete steps, per-step set count, add
  movement/variation options via a search picker) → use.
- **Plan descriptions, history & more plans (feat 71):** plans and steps carry an optional `desc` (shown on the
  card, list, and editor). Seeding is now **additive by id** with a `state.seededPlanIds` ledger (new seed plans
  append for existing users; deleted ones don't reappear) and **backfills descriptions** onto pristine seed
  plans. Library grew to **15** with rich theme/benefit blurbs, including **station / one-zone** plans (Squat
  Rack Strength, Dumbbell Corner, One Cable Station, Bench + Dumbbells) for staying posted up when the gym is
  packed, plus Arms Blaster / Glute Focus / Beginner Full Body. History (`renderSession`) shows a **plan badge**
  with full/partial completion (`stepStatus` over the session). The reference page's circular glossary **FAB was
  removed** — the top-bar 📖 is the single entry point.
- **Heart-rate monitor (feat 72):** **Web Bluetooth** (`navigator.bluetooth`, Android Chrome/Edge only) against the
  standard Heart Rate Service (`0x180D` / `0x2A37`) — connects to a BLE strap or a watch in *broadcast HR* mode
  (it cannot tap a watch bonded to its own app, or the phone's health store). `hrConnect()` (user gesture) picks +
  remembers the device in **`state.hrDevice`**; **`hrTryReconnect()`** auto-reconnects via `getDevices()` on load
  and at `startWorkout`, and a `gattserverdisconnected` retry loop keeps trying to get it back. Samples stream into
  **`session.hrSamples` = [[msFromStart, bpm], …]** at ~1 Hz (throttled saves); `hrFinalize` rolls them into
  `session.hr` avg/max on end. A Log-tab `renderHrBar` shows live BPM + connect/disconnect; **`renderHrChart`** draws
  the per-session trend with **set periods shaded** (`set.wTs→ts`) so the rise-during-set / recover-during-rest
  pattern is visible in history. Manual HR entry (feat 25) stays as the iOS fallback.
- **Garmin biometrics import (feat 73):** a browser cannot read Garmin directly (no public per-user API, internal
  Connect endpoints are non-CORS + behind SSO, no web access to the phone health store), so data arrives as a **file**.
  Body tab → **"Import biometrics"** (`#bc-import-btn`) reads a JSON or CSV via `importBiometrics()` →
  `parseBiometrics()`. **JSON** shape `{bodyComp:[{date, weightKg, bodyFatPct?, muscleMassKg?, boneMassKg?,
  bodyWaterPct?}], sleep:[{date, score?, note?}]}` (also accepts `weightLb`/`*MassLb`); **CSV** is tolerant — columns
  detected by header keyword (date/weight/fat/muscle/bone/water), unit inferred from the weight header (`lb`/`kg`,
  else `state.bodyCompUnit`). `normBiometricEntry()` normalizes to the canonical `bodyComp` entry (kg, noon-UTC date,
  rounded), merged **dedupe-by-calendar-day** exactly like `saveBodyEntry`. Sleep rows are matched to a workout's
  calendar day (`dayKey` anchors date-only strings to noon UTC so they don't slip a day in western TZs) and written to
  **`session.sleep`** (a short string, e.g. `"Score 78 · 7h12m"`), surfaced + editable in the workout-stats card
  (feat 25) and shown as `😴 …` in history. **`tools/garmin-sync.py`** (community `garminconnect` lib) logs in locally
  with the user's own credentials and writes that JSON from Index S2 body-comp + last-night sleep score. Kept lean:
  one optional sleep field, no per-metric ingestion beyond the S2 set.
- **Biometrics auto-load (feat 73):** Settings → Data → **"Biometrics Auto-Load (Garmin)"** picks a file or folder
  (`bioLoadPickFile`/`bioLoadPickFolder`) and **always merges** (never overwrites) — independent of the main
  Auto-Save/Load; `state.bioAutoLoad{enabled,mode}`. Unlike the main Auto-Load (memory-only handles), the handle is
  **persisted in IndexedDB** (`gymtracker-fs` store; tiny `bioIdbGet/Set/Del` wrappers) so it survives reloads.
  `bioLoadNow(silent, interactive)` restores it, checks `queryPermission` on boot (silent, no prompt) /
  `requestPermission` on the **Sync Now** gesture, then imports via `importBiometrics(text, {silent})`. Folder mode reads
  the newest file matching `bio|garmin|weight|gymtracker` (`.json|.csv|.txt`) by last-modified. Boot hook fires
  `bioLoadNow(true,false)` after the main auto-load. `importBiometrics` now takes `{silent}` and returns
  `{added, sleepN}` for status reporting.
- **Sound & haptics quick control (feat 74):** a top-bar button (`#app-sound-btn`, left of the glossary icon) opens a
  themed popover (`#sound-menu` + transparent backdrop, anchored under the button via `getBoundingClientRect`) to
  mute/adjust master **Audio** (toggle + volume slider) and **Haptics** (toggle), with a **Test** button and a
  "Sound settings →" link to the drawer. New master gate **`state.sound{audio,haptics,volume}`** (in `SETTINGS_KEYS`,
  normalized + volume-clamped) is enforced inside the four audio/haptic primitives — `safeVibrate` (haptics gate),
  `restBeep`/`metroBeep` (audio gate + `sndVol()` scaling), and `speakRandomTip` (audio gate + `u.volume`) — so one
  switch silences everything app-wide. Helpers `sndAudioOn/sndHapticOn/sndVol`. The icon reflects live state via
  `refreshSoundIcon()`: speaker glyph by volume (🔇/🔈/🔉/🔊) plus a 📳 badge shown only when haptics are on, and a
  dimmed `muted-all` state when both are off. Called on boot and after every change. Below the master controls a
  **"Per sound"** section (`soundSources()`) exposes the individual channels as 🔊/📳 chips wired straight to their
  settings — Metronome (`metronome.audio/haptic`), Rest cues (`workoutControls.feedbackBeep/feedbackVibrate`) and
  Spoken tips (`ttsTips`); the master switch still gates them all. Menu scrolls (`max-height`) on short screens.
- **Exercise reference media (feat 75):** attach form-reference clips (YouTube / Shorts, TikTok, Instagram Reels)
  to a variation and review them in a swipeable carousel popup. **`state.exerciseMedia{[uuid]:[{platform,vid,
  embedUrl,watchUrl,url,addedAt}]}`** (in `SETTINGS_KEYS`, normalized to `{}`), keyed by variation uuid — the same id
  Reference and Log Sets share. **`parseMediaUrl`** normalizes a pasted link → platform + embed URL: YouTube/Shorts/
  youtu.be/m. → `youtube-nocookie.com/embed/ID`, TikTok `/video/ID` → `tiktok.com/player/v1/ID`, Instagram
  `/reel|p|tv/CODE` → `/embed`; short links (`vm.tiktok`) and unknown hosts become **link-only** cards, non-domains are
  rejected. `add/get/removeExerciseMedia` (add is read-only-gated + de-duped). The **`#media-modal`** popover has a
  **carousel** mode (horizontal scroll-snap slides, lazy iframes loaded via `IntersectionObserver` so only the visible
  clip streams, dots, 9:16 frames / 16:9 for YouTube, an Open ↗ fallback when a clip can't embed — nothing is cached)
  and a **manage** mode (paste-to-add input + list + remove); empty opens to manage. Entry points: a 🎬 button in every
  Reference variation badge-row and a "🎬 Reference videos (N)" button in the Log-Sets exercise header.
  **Two levels:** media attaches to a **variation** (`v.uuid`) *or* a whole **movement** (`ex.id` = `fam.id` =
  `info.family.id`, shared across datasets). A variation's carousel — in Reference and Log Sets — merges its own clips
  **plus its movement's** (`openExerciseMedia(uuid, title, movementId)` → `combinedMediaItems()` de-dupes by embed/url
  and tags each slide "This variation"/"Whole movement"); manage mode shows one add/remove section per level. The
  Reference movement header has its own "🎬 Movement" button. `refreshMediaCounts()` recomputes every `[data-media-label]`
  badge (variation-only, movement-only, or combined via `data-media-mov`) without a re-render.
- **Reference compact views (feat 76):** a Detailed / 🌳 Tree / ▦ Table toggle (`#ref-view-toggle`, persisted in
  **`state.refView`** ∈ SETTINGS_KEYS) at the top of the Reference panel; `renderRef()` branches to `renderRefTree` /
  `renderRefTable` before its detailed render. **Tree** = collapsible movements → compact variation rows; **Table** =
  one row per variation (Movement · Variation · Group `megaBadge` · Meta). Both flag attached metadata *without* showing
  details via `refMetaBadges(uuid, movId)` — **📝** note (feat 54, per-variation) and **🎬**(+count) video links (feat
  75, own row only); the 🎬 badge opens the carousel (`stopPropagation`), tapping the row elsewhere calls `refDrillTo` to
  jump to the full detailed entry (expanded + scrolled, toggle re-synced). `syncRefViewToggle` keeps the segmented
  control in sync.
- **Strava reconciliation (feat 77):** link logged workouts to Strava strength activities (usually watch-synced). A
  browser can't reach Strava directly (OAuth needs a client secret + no CORS), so activities arrive as a **file**:
  `tools/strava-sync.py` (stdlib-only OAuth + `/athlete/activities`, writes `strava-activities.json`; `--push` PUTs
  descriptions back) or a Strava bulk-export `activities.csv`. **Settings → Data → Strava**: Import → `parseStravaActivities`
  (JSON raw-API or normalized, or quoted-CSV) → `normStravaActivity` → merged into **`state.stravaActivities`** (∈
  SETTINGS_KEYS, dedupe by id). `reconcileStravaBuckets()` does a **greedy 1:1 start-time match** (±`STRAVA_MATCH_WINDOW_MIN`
  = 120) into **linked / proposed / gymOnly / stravaOnly** (`isStrengthType` filters WeightTraining/Workout/etc). The
  reconcile overlay (`#strava-modal`, reuses the media-modal box) lists the buckets with per-row **Link / Unlink**, **Link
  all**, and **📋 copy description**; `linkStrava` sets `session.stravaId` and **enriches** the session (backfills
  `hr{avg,max,calories}` if empty; derives `endedAt` from `elapsed_time` for past sessions). `stravaDescriptionFor`
  builds an exercise/top-set/volume summary; `exportStravaPush` writes a `strava-push.json` for the script. `strava-token.json`
  + generated sync files are git-ignored.
- **Equipment "X Setup" pickers in the OSK (feat 78/79):** seven loading tools (`SETUP_KINDS`) — **Barbell** (renamed
  from Plate Loader; bar + per-side plates, smith via bar option), **Dumbbell** (per-hand / total-×2), **Kettlebell**
  (single / double), **Medicine Ball**, **Plate Picker** (plate sum), **Landmine** (loaded-end plates + optional bar),
  **Pin Setup** (stack stepper with adjustable increment + add-on **toppers**) — surfaced two ways from one source of
  truth via a namespace `ns` (`'inl'` | `'np'`): the **inline** sets-form panel (`renderSetupInline`, only when the OSK
  is off) and the **OSK** strip (`renderNpSetup`, top of the numpad on a weight field) — a chunky **"{icon} {label}:
  {total}"** button + a ⚙ configurator (`renderSetupBody`/`bindSetup`); tapping commits the weight and advances to reps
  (`commitSetField` → `numpadNext`). **Default assignment is per-variation**, not family-wide: `autoSetupKind` reads the
  variation's own title/id tokens (e.g. "Smith"→barbell, "Roc-It"→pin, "MTS/Iso-Lateral"→plate, "Landmine/Meadows",
  "Goblet"→dumbbell), excludes bodyweight (`exMode` + title) and time/distance, and for silent strength variations falls
  back to the **family's primary (first-listed) `equip`**. A per-variation **override** (`state.exerciseSetup`, ∈
  SETTINGS_KEYS) via the in-configurator Tool selector sets a specific tool or **None**. State is `modalState.setup[kind]`
  / `modalState.setupOpen` (reset per exercise); `setupTotal`/`plateSum` compute the loaded weight.
- **Pin profiles + picker graphics (feat 80):** Pin Setup gains **named machine profiles** — `state.pinProfiles`
  (`[{id,name,inc}]`, ∈ SETTINGS_KEYS): a "Machine profile" row of saved-stack chips (tap to apply that machine's
  increment, ✕ to delete) plus **＋ Save** (names the current increment via `prompt`); the active one is tracked on the
  pin state's `profileId`. And every picker now shows a **stylized theme-matching SVG glyph** via `setupIconSvg(kind)`
  (barbell/dumbbell/kettlebell/med-ball/plate/landmine/pin, `stroke="currentColor"` so it inherits the button's accent)
  in place of the emoji on the chunky OSK button and inline toggle/header.
- **Live loaded-barbell illustration (feat 81):** `renderBarbellSvg(st)` draws the plates actually on the bar inside
  the Barbell Setup configurator — symmetric, largest plate inside-out, **height ∝ weight**, theme-coloured by size band
  (`--accent` / `--accent2` / `--text3`), with a `+N more per side` label past 11 plates. Built from the same
  `st.plates` map, so it updates live on every add/remove.
- **Baseline-adaptive plans + intensity/ETA (feat 82):** plan steps carry a relative **`load`** (`light`/`moderate`/
  `heavy` → 0.7/0.85/0.95) and plans a **1-5 `intensity`**. `baselineWeightVar` (heaviest set in the most recent
  session that trained a variation) × `loadFactor(load)`, rounded to the unit increment, yields a **suggested working
  weight** shown per step in the plan guide ("heavy · ≈190lb", with a "% of baseline" tooltip). Starting a step seeds
  that weight into the first set **and pre-loads the matching equipment picker** (`_planLoadCtx` threaded through both
  `startExerciseFromSuggestion` and the picker-tap path → `seedSetupForWeight` → `solveSetupState`: `greedyPlates` solves
  a barbell/plate/landmine loadout, `nearestInList` snaps dumbbell/kettlebell/med-ball, pin rounds to its increment).
  `estimatePlanMinutes` (≈2.5 min/set + 1/exercise, **rounded to 15 min**) and `intensityDots` show on plan cards + the
  guide. Six new seed plans (Heavy Lower, Upper Hypertrophy, Express 30, Posterior Chain, Powerbuilding A, Athletic Full
  Body); `intensity`/`load` backfilled for existing users in the seed-merge.
- **Plan video (feat 83):** a plan can carry **one** attached web video — `plan.media` (a normalized `parseMediaUrl`
  item, persisted on `state.plans`). Attached/removed in the plan editor (paste a YouTube/Shorts/TikTok/Reel link →
  Attach; shows platform + Preview/🗑). Watched read-only via `openPlanMedia(planId)`, which reuses the feat-75
  `#media-modal` through a new explicit-list path: `_mediaCtx.items` makes `combinedMediaItems` return the given clip(s)
  and `renderMediaModal` hides the Manage button (editing lives in the plan editor). A 🎬 button surfaces on the plans
  list row and a "🎬 Watch" on the live plan guide.
- **Bulk exercise-media population (feat 84):** a browser can't enumerate a creator's YouTube Shorts or hold a Data-API
  key, so matching runs in **`tools/youtube-media.py`** (stdlib; resolves a channel handle → uploads, keeps Shorts
  ≤~60 s, fuzzy-matches video titles to exercises by token coverage, emits real `/shorts/<id>` URLs only where matched —
  no fabricated IDs). **Settings → Data → Exercise media**: `exportExerciseList()` dumps
  `{movements:[{id,title}], variations:[{uuid,title,movement}]}` for the script; `importExerciseMediaMap()` ingests the
  result `{media:[{uuid|id|match, url, source?}]}` → `resolveExerciseKey` (uuid → id → normalized exact/contains title)
  → `parseMediaUrl` → merged into `state.exerciseMedia` (de-duped; reports added/unmatched/dup/bad). Default channels:
  `@fitonomycoaching`, `@pathradecha`.
- **Deferred-trio cleanup (feat 85):** (1) **Equipment setup now persists within a workout** — the picker no longer
  wipes `modalState.setup` on every exercise switch (only collapses `setupOpen`); it's cleared instead at `startWorkout`
  and `finalizeEndWorkout`, so a loaded bar/dumbbell/pin config carries by type across exercises. (2) **Plan builder edits
  load + intensity** — `renderPlanEditor` gains a 1–5 intensity pill row (per plan) and a light/moderate/heavy load pill
  row per step (`data-plan-intensity` / `data-step-load`), so custom plans drive the feat-82 suggested weights too. (3)
  **Resizable SETS panel** — the sets list lives in `.sets-section` with a sticky header and a `.sets-scroll`
  (`resize: vertical`, `max-height`, internal scroll), and `.tips-content` is capped at `38vh` with its own scroll, so a
  long Tips section can never bury the sets.
- **Themed dialogs everywhere (feat 86):** every remaining native `confirm()`/`prompt()` is replaced by themed,
  Promise-based dialogs built on the `choiceDialog` sheet — `confirmDialog(msg, {title,okLabel,danger})` → `Promise<bool>`
  and `promptDialog({title,message,placeholder,…})` → `Promise<string|null>` (with a `.choice-input`). Converted sites:
  end-workout, reset-all, delete-all-history (now a 3-way export/delete/cancel `choiceDialog`), delete-set, delete-exercise,
  clear-notes, custom-variation name, pin-profile name, and `guardedConfirm`'s fallback. **`saveSets` is now async**
  (`Promise<boolean>`): the commit logic is extracted into an inner `commit()` gated behind `confirmDialog`, and its one
  return-value caller (the end-workout "Save & end" path) was updated to `.then`. No `confirm`/`prompt`/`alert` calls
  remain.
- **Smith/custom bar + assign-picker-from-Reference (feat 87):** Barbell Setup gains a **custom bar weight** input
  (`data-{ns}-barcustom` → `st.bar`) alongside the preset pills, and detects **Smith** variations (`isSmithVar`, title/id
  match) — `barbellBars()` swaps in counterbalanced-carriage presets (`[15,20,25,45,0]` lb), `defaultSetupState` seeds a
  lighter 25 lb / 15 kg default, and the body shows a "Smith carriage — effective weight" label + note. And the
  per-variation **loading-tool override** (`state.exerciseSetup`) is now assignable **from the Reference panel** too: each
  variation body with a relevant tool shows a `🛠 Loading tool` `<select>` (Auto · {detected} / 7 kinds / None) wired to
  `setSetupOverride` — which also lets you re-enable a tool after setting it to None.
- **Mix sub-variations in one log (feat 88):** a default-OFF setting (`workoutControls.mixSubvariations`, Settings →
  Workout Session) lets you pick a **sub-option per set** for exercises that have a subvariation (grip/bar/angle). When
  on (and not editing), each set row in the Log modal gets a `.set-sub-select` (`data-set-sub` → `set.subUuid`); on save
  `saveSets` tags each valid set with its sub and **groups them into one exercise entry per sub** (so each grip tracks
  separately under its own `varUuid|subUuid`), stripping the temp field. Off (default) = the original single-sub
  behaviour; editing mode always uses the one selected sub.
- **Strava activities auto-load (feat 89):** mirrors the feat-73 biometrics auto-load for Strava — `state.stravaAutoLoad
  {enabled,mode}` (∈ SETTINGS_KEYS), `_stravaLoad{File,Dir}Handle`, and `stravaLoad{NewestInDir,Apply,Now,PickFolder,
  PickFile,Disable}` reusing the same `bioIdb*` IndexedDB handle store (keys `stravaDir`/`stravaFile`). Pick a folder/file
  (e.g. where `strava-sync.py` writes); the handle persists across reloads, and on boot (`stravaLoadNow(true,false)`) +
  "Sync Now" it imports the newest `strava|activities|gymtracker` file via `importStravaActivities(text,{silent})` (which
  gained a silent option) — always merging. Settings → Data → Strava shows the auto-load controls (gated by
  `autoLoadSupported`).
- **Coaching & Progression tab + new disciplines (feat 90):** a third top-level panel (`panel-coaching`, 🧭) built
  from the bundled `/Guides` (endurance reference, bouldering, Captains-of-Crush grip). `renderCoaching()` builds three
  cards (Endurance / Bouldering / Grip & Digit Strength) from a `COACHING` data array — distilled cues, zone models,
  progression protocols and the CoC gripper ladder. **Crosslinking:** each card's chips call `openInReference(search,
  mega)` (sets `#ref-search` / clicks a mega pill, then `switchPanel`); a guide chip opens the full bundled guide; and
  the Reference panel carries a `coach-banner` back to the tab (`goPanel`). **New trackable families** arrive via a new
  `EXTRA_FAMILIES` + `applyExtraFamilies()` injector (mirrors `EXTRA_VARIATIONS`, pushes whole families into `FAMILIES`
  + `VAR_INDEX` + the Reference `exercises`): `neck-training` (mega `neck`), `jaw-training` (mega `jaw`), and `climbing`
  (mega `cardio`, so `isCardioVar()` logs **bouldering as a cardio session**). Grip/digit work (pinch hold, support
  hang, thick-bar, finger-extension band) is added to the existing `grip-training` family via `EXTRA_VARIATIONS`; the
  keyword-driven `exMode()` already routes holds/hangs → time and the rest → weight×reps. **Trainable muscles updated:**
  `forearms`, `neck`, `jaw` added to `BP_LABELS` + `BODY_PARTS`; a `FOREARM_FAMILIES` override in `getBP()` reclassifies
  grip/wrist work (sourced as `pull::arms` → biceps) to `forearms`, and `BP_MAP` gains `neck::strength`/`jaw::strength`/
  `cardio::climbing`. Covered by `test/coaching.spec.mjs`.
- **Guides baked into the single file + in-app themed reader (feat 91):** the three `/Guides` HTML docs are
  embedded into `gym-tracker.html` as inert, marker-delimited `<template id="guide-*">` blocks by
  `tools/embed-guides.mjs` (idempotent — re-run when a guide changes; strips their external font `<link>`s to stay
  offline). The Coaching tab's guide chips are now buttons → `openGuide(gid)` opens a full-screen reader
  (`#guide-reader`, z-index above the app chrome) whose `<iframe srcdoc>` = the template's HTML +
  `buildGuideTheme()`. That override reads the app's **live** theme (`getComputedStyle` of `--bg/--bg2/--bg3/--text/
  --text3/--accent/--border2` + the body font) and injects it over each guide — remapping bouldering's CSS variables
  (`--paper/--ink/--tape`…) and the hard-coded dark palettes of the coc/endurance guides — so all three adopt the app
  theme + font (bouldering flips from its light "field-guide" look to dark). The iframe still runs each guide's own
  script, so the collapsible coc cards and the data-driven endurance reference (69 topics built at runtime) keep
  working. The app is now fully self-contained — distribute `gym-tracker.html` alone. `test/check.mjs` strips the
  `GUIDES:START…END` block so the embedded guides aren't linted as app code. The reader (which covers the app's top
  nav) is escapable three ways: a prominent **✕ Close** button (safe-area-padded so it clears a phone notch), the
  **Escape** key, and the **device Back button** (open pushes a history entry; `popstate` closes the reader without
  leaving the app).
- **UI tap feedback on every button (feat 92):** `state.uiFeedback {audio,haptic}` (default **ON**, ∈ SETTINGS_KEYS)
  drives a single capture-phase `click` listener (`uiTapFeedback`) on `document`. For any interactive target —
  `_uiFeedbackTarget()` matches semantic controls (`button`/`a`/`[role=button]`/`[onclick]`/`select`) or, for the app's
  clickable divs, walks up to 4 ancestors looking for `cursor:pointer` — it plays a crisp `uiClickSound()` (a short
  1100→620 Hz triangle blip on the shared `_restAudioCtx`) and a `safeVibrate(8)` buzz. Both still route through the
  feat-74 master gates (`sndAudioOn`/`sndHapticOn` + volume), and a new **"Button taps"** row in the sound quick-menu
  toggles the audio/haptic independently. Capture phase means it fires even when a handler stops propagation; text
  inputs (cursor `text`) are skipped. Covered by `test/feedback.spec.mjs`.
- **Installable HTTPS PWA + deploy (feat 93):** the app ships as an offline-first PWA on GitHub Pages.
  Added `manifest.webmanifest` (standalone, dark theme, 192/512/maskable icons generated by
  `tools/make-icons.mjs`, which rasterises a branded dumbbell SVG via the Playwright we already depend on),
  a `sw.js` service worker (network-first for the document so it's fresh online + cached offline,
  cache-first for assets; cache `gt-cache-<build>` stamped from `APP_BUILD` at deploy, old caches purged on
  activate), and `<head>` meta + manifest/apple-touch links + an inline SW registration (skipped on
  `file://`; toasts "reopen to apply" when a new SW is waiting). `.github/workflows/deploy.yml` runs the
  static check, embeds the guides, assembles `_site/` (`gym-tracker.html`→`index.html` + manifest + sw +
  icons, `__BUILD__` stamped) and publishes to Pages on push to `dev`. `gym-tracker.html` stays the
  single-file source; the PWA files are deploy artifacts. `test/check.mjs` validates the PWA assets and
  `test/pwa.spec.mjs` checks the manifest, head wiring, and that the SW registers + caches the shell.
  *(Phase 1 of the PWA + Google-Drive-sync plan; data-model hardening + Drive sync follow.)*
- **Open-source / going-public legal (feat 94):** added a top-level `LICENSE` (MIT, © 2026 Adam Eryavec)
  and a single in-app disclaimer source, `legalDisclaimerHtml()`, surfaced in both **Help** (a "Disclaimer
  & licence" section) and **Settings → About** (a collapsible `<details>`): not-professional-advice +
  exercise-at-your-own-risk, no-warranty (MIT), trademarks-belong-to-owners / not-affiliated (Captains of
  Crush, Hoist/Roc-It, Life Fitness, Strava, Garmin, …), data-stays-local, and a references note. A license
  + disclaimer banner comment heads `gym-tracker.html`. README gained Disclaimer / Privacy / Trademarks /
  License sections + a MIT badge; `tools/garmin-sync.py` and the README flag that the Garmin helper uses the
  *unofficial* `garminconnect` library (Strava/YouTube helpers use official APIs). Audit confirmed: no
  bundled third-party libraries (vanilla single file; Playwright is a dev-only Apache-2.0 dep), no committed
  secrets, no remote fonts/CDN/trackers. Covered by `test/legal.spec.mjs`.
- **Sync data model (feat 95):** the foundation for cross-device Google Drive sync (Phase 2 of the plan).
  Every session now carries a stable `id` (`newSession()` → `crypto.randomUUID()`) + `updatedAt`; existing
  sessions are backfilled on load (`normalizeState` sets `updatedAt = endedAt || date` but **NOT** an id — so
  two devices migrating the same legacy session don't fork into duplicates; legacy sessions key by date).
  Deletions push a tombstone to `state.deletedSessions [{id, deletedAt}]` (`deleteExercise` session-removal,
  the full `finalConfirmDeleteAll` wipe; pruned > 1 yr). `touchSession()` bumps `updatedAt` on the non-set
  edits (cardio, notes, sleep, HR, Strava link); set logging needs none since `sessionTs()` already takes the
  newest set `ts`. `applyImport()`'s merge mode was rewritten from a naive date-merge into a **last-write-wins
  union**: sessions keyed by `id || 'd:'+date`, newest `sessionTs` wins, tombstones drop a session only when
  the deletion is at least as new as its last edit, and settings do a coarse whole-object LWW via a
  `saveState`-stamped top-level `savedAt`. Covered by `test/sync.spec.mjs`.
- **Tracker button press timing (feat 96):** `state.trackerPress { shortMs, longMs }` (default `{0, 2000}`, ∈
  SETTINGS_KEYS, in Settings → Preferences) defines a **short tap** (released ≥ `shortMs`; 0 = instant) vs a
  **press-and-hold long-press** (held ≥ `longMs`) that fires a *separate* shortcut, for Tracker-tab buttons.
  `longMs` is always kept ≥ `shortMs` + 1 s. `attachTrackerPress(btn, onShort, onLong, label)` classifies the
  press (reusing the `attachLongPress` `lp-holding` fill + a haptic on long-press; a release under `shortMs` is
  ignored as an accidental tap). The long-press time also now drives the existing destructive **hold-to-confirm**
  (`attachLongPress` defaults its hold to `trackerPress.longMs`). Specific per-button long-press shortcuts are
  wired on request. Covered by `test/press.spec.mjs`.
- **Tracker log UX pass (feat 97):** removed the wasted "Gym management moved" disclaimer from Settings; capped
  the in-modal Tips panel at 22vh (was 38vh) so an open Tips section no longer pushes the Sets pane off-screen;
  made the **on-screen numpad the default** (`workoutControls.onScreenNumpad`), which moves the plate/pin/bar
  **equipment setup into the keypad as a ⚙ toggle** (`renderNpSetup`) instead of the inline configurator — keeping
  the Sets pane visible on mobile; added rep-range **ghost text** under the numpad when entering reps (Strength
  1–5 · Hypertrophy 6–12 · Pump 15–20+). Also extended `attachTrackerPress` (feat 96) with a **two-phase progress
  indicator**: a charging fill toward `shortMs` (the accidental-tap "arming") then toward `longMs`, with an
  `lp-armed` accent-tint once the tap is valid (an instant tap with no long action shows nothing). Covered by
  `test/press.spec.mjs`.
- **History outlier review (feat 98):** `findOutlierSets()` scans weighted (standard-mode) history and flags a
  set as a likely **data-entry slip** when its weight exceeds the configured limit (`maxWeightLb`), its reps are
  absurd (> 100), or its e1RM is more than 3× this exercise's own median (needs ≥ 4 samples as a baseline — robust
  to the outlier itself). The History list prepends a **⚠️ review card** with per-set **Keep** (sets `set._ok`, a
  vetted flag that travels in export/sync so a confirmed-real PR is never re-flagged) and **Delete** (removes the
  set, prunes an emptied exercise, tombstones an emptied session). Read-only mode blocks edits. Covered by
  `test/history.spec.mjs`.
- **Top-bar long-press shortcuts (feat 99):** each top-bar icon gains a press-and-hold shortcut layered over its
  normal tap. `attachTopbarLongPress(btn, onLong, label, holdMs=550)` reuses the `.lp-holding` progress fill, fires
  a confirm haptic, and **swallows the trailing click** via a *document* capture-phase listener (so it beats the
  button's earlier-registered inline `onclick`). Shortcuts: **🔊** mute audio + haptics (`topbarMuteAll`); **📖**
  glossary search of the current muscle target (`BP_GLOSS_TERM[bp]` → `openGlossaryTo`); **📚** open the current/last
  variation in Reference (`openReferenceFor`); **⚙️** jump to the most recently changed setting (a drawer-body
  change/click listener records `state.lastSettingAnchor {id,sec}`; `openSettingsToLastChanged` expands the section,
  scrolls, and flashes it); **🧭** scroll Coaching to the most relevant card (`coachingCardForExercise` →
  endurance/bouldering/grip); **❓** unchanged (tap == hold). `currentOrLastExercise()` (active log → newest history)
  is the shared context. Covered by `test/topbar.spec.mjs`.
- **Numpad digit long-press ×10 (feat 100):** an on-screen-keypad digit **tapped** appends as before, but **held**
  (≥ 400 ms) from an *empty* field enters that digit ×10 (hold `7` → `70`) — a fast path for round numbers. With
  digits already present, or in calculator mode, a hold is just a normal short press. `bindNumpadKeys` now routes
  digit keys through `attachNumpadDigit` (self-contained pointer tap/hold, no document listener — safe under the
  numpad's frequent re-render) and the shared key logic was extracted to `numpadHandleKey(k)`. The ×10 fires
  `numpadHandleKey(k)` then `numpadHandleKey('0')`, shows a `×10` hold hint + the `lp-holding` fill. Covered by
  `test/numpad.spec.mjs`.
- **Rename "subscription" → "subvariation" (feat 101):** the variation sub-option concept was historically named
  `subscription` (a confusing word implying payment). Renamed the data property (`variation.subvariation`), every
  accessor, the `subvariations` lookup table, the `.var-subvariation` CSS class, the Trends `subvariation` dimension +
  its tab label, and comments — 819 lowercase + 2 capitalized occurrences, a same-length swap (both words are 12
  chars) so byte size is unchanged. **Safe** because persisted user data keys by `subUuid`, never the word
  `subscription`; the rename is confined to the static `FAMILIES`/`exercises` datasets and code. (Aligns with the
  already-"subvariation" `workoutControls.mixSubvariations` control.)
- **History filtering + time bounds + all-time link (feat 102):** the History list gains a filter bar —
  a **time window** (`HISTORY_RANGES`: all / year / 6mo / 3mo / month / week) plus cascading **body part → movement
  → variation** dropdowns and a debounced **text search**. State lives in `state.historyFilter
  {range,bp,family,varKey,q}` (device-local, not in `SETTINGS_KEYS`). `historyAggregate()` rebuilds the per-key
  stats over only the sessions/sets passing the window + filters (`exPassesHistoryFilter`); `historyFilterOptions()`
  builds the dropdown options present in-window, honoring parent selections so they cascade. The list is split into
  its own `#hist-list` so the text search re-renders **list-only** (keeps input focus); dropdown changes do a full
  re-render. A variation's **detail** now respects the window and, when one is active, shows a **🕘 View all-time**
  link (`#trk-all-time`) that drops the window. The outlier-review card (feat 98) was extracted to
  `buildOutlierReviewHtml()` and stays **filter-independent** (data hygiene is always surfaced). Covered by
  `test/historyfilter.spec.mjs`.
- **Metronome mantra mode (feat 103):** a `metronome.mantra` toggle (Settings → Metronome) makes the metronome
  **chant the current exercise's setup cues** on each beat instead of beeping — a looping, hypnotic form reminder.
  `metroNextMantraTip(ex)` cycles `collectExerciseTips(ex)` (cue / tip / family setup·movement·mistakes) by a module
  index; `metroSpeakNextTip` speaks it via `speechSynthesis`, guarded by `_metroSpeaking` (waits for the previous
  utterance's `onend` so a fast tempo doesn't clip words — the cues self-pace to speech length) and the master audio
  gate. The target exercise is the pending log exercise, else `currentOrLastExercise()`. `stopMetronome` cancels any
  in-progress chant. Covered by `test/metronome.spec.mjs`.
- **Metronome set-active gating + rest-cue timer (feat 104):** two parts. (1) `metronome.setActiveOnly`
  (**default on**) makes `metroTick` stay silent unless `metroSetActive()` (an open set — weight entered, reps
  pending) so the beat only sounds while you're actually repping; an Off pill restores free-run. (2) A **separate,
  configurable audible rest timer** `state.restCues {enabled,mode,target,interval,countdown,endCue,audio,haptic,freq}`
  (in `SETTINGS_KEYS`, default **off**), independent of the recommended-rest zone beeps. `restCueTick()` (hooked into
  the 1 Hz `restTick`, fires ≤ once per integer second via `_lastRestCueSec`) emits, during same-exercise rest:
  **count-up** interval beeps + an end cue at `target`; or **countdown** interval beeps, a per-second tick over the
  final `countdown` seconds, and a distinct triple end cue at zero. Countdown mode also shows `⏳ remaining` on the
  rest bar. Both configured in Settings → Metronome / Rest timer cues. Covered by `test/restcues.spec.mjs`.
- **Headphone-only audio (feat 105):** `state.audioHeadphonesOnly` (**default on**) suppresses *audio* output (every
  beep/cue/TTS — never haptics) unless it's routed to headphones, so the app never blares through a phone speaker in
  a public gym. Browser output detection is **best-effort**: `probeAudioOutput()` reads `audiooutput` device labels
  (`enumerateDevices`, refreshed on `devicechange`) and matches a headphone/bluetooth regex. `headphoneGatePasses()`
  blocks **only** when the setting is on AND we *positively* detected speaker-only (`_headphonesConnected === false`);
  when labels are hidden (no permission) or the API is absent it **fails open** (`null` → allowed) so audio is never
  silently broken. The gate is added to the four audio emitters (`metroBeep` / `restBeep` / `uiClickSound` /
  `metroSpeakNextTip`) + `speakRandomTip`. Settings shows live status + an optional **enable-detection** link
  (`unlockHeadphoneDetection` — a one-off `getUserMedia` to reveal device labels, then stops the track). Covered by
  `test/headphones.spec.mjs`. *(Caveat: on Android Chrome without the optional permission, labels are hidden →
  detection is unknown → fail-open, so the gate is effectively inert until the user enables detection.)*
- **Auto-connect HR on workout start (feat 106):** `workoutControls.hrAutoConnect` (**default on**, toggle in
  Settings → Workout, only shown when `hrSupported()`) gates the existing `startWorkout()` → `hrTryReconnect()` call,
  so each workout silently re-attaches your last heart-rate monitor (no chooser) — or not, if you turn it off. The
  reconnect uses `navigator.bluetooth.getDevices()` (no user gesture needed for a remembered device). Covered by
  `test/hrconnect.spec.mjs`.
- **Change-exercise / add-note buttons + picker escape hatch (feat 107):** the log modal's **Change exercise** and
  **Add note / edit** controls became real `<button>`s (proper tap targets + button styling) instead of tiny
  underlined text spans. And because tapping Change exercise opens the picker without clearing `pending.varUuid`, the
  picker now renders a **← Back to {current}** button (`#trk-picker-back-current`, shown when there's a current
  exercise and you're not editing/superset-picking) that sets `showPicker = false` to return to the in-progress
  exercise unchanged — recovering a mis-tap. Covered by `test/changeexercise.spec.mjs`.
- **Long-press End Workout skips the confirm (feat 108):** the **End Workout** button now uses `attachTrackerPress`
  (feat 96/97) instead of `setupConfirmButton`: a **tap** runs `endWorkout(false)` (the themed confirm dialog), a
  **long-press** runs `endWorkout(true)` (ends immediately, skipping the popup) — with the two-phase charging
  progress indicator, and independent of the global hold-to-confirm setting. A hold shorter than the threshold still
  falls back to the confirm dialog (accidental-press safety). Covered by `test/endworkout.spec.mjs`.
- **Data management as its own page (feat 109):** all data rows (Export/Import JSON, Export Workout/CSV, Activity
  Log, Auto-Save, Auto-Load, Biometrics, Strava, bulk Exercise media, Reset) moved out of the Settings drawer into a
  full-screen **Data Management page** (`#data-page`). Implementation avoids relocating ~340 lines of HTML + bindings:
  the sections still render inside the drawer wrapped in `#drawer-data-wrap`, and `renderSettingsDrawer` then **moves
  that wrapper node** (with its already-attached event listeners riding along) into `#data-page-body` — leaving only
  an "📦 Open Data Management →" entry button in Settings. `openDataPage()`/`closeDataPage()` toggle it; re-renders
  (from data actions) rebuild + re-relocate, so the page stays live. Covered by `test/datapage.spec.mjs`.
- **Desktop bulk media wizard (feat 110):** a desktop-only full-screen tool (`#media-wizard`, gated by
  `isDesktopWizard()` = File-System-Access support or a wide fine-pointer viewport; entry button in the Data page's
  Exercise-media section) to manage reference links across **every** exercise at once. `renderMediaWizard()` lists
  variations (search, "with media only" toggle, capped at 150) each with their links; per link: an embeddable/link-only
  badge, **↗ open** (new tab — the "test"), **→ move** (`reassignMedia` to another variation via an inline 2-char
  search picker), **✕ delete**; per row an **add-link** input. **↻ Re-test all** (`mediaWizardRetestAll`) re-parses
  every link to refresh `embedUrl`/platform. Reuses the existing `parseMediaUrl`/`add`/`removeExerciseMedia` API.
  Covered by `test/mediawizard.spec.mjs`.
- **Plan-progress dashboard (feat 111):** `renderPlanGuide` now shows, per step, **sets hit** (`logged/target ✓`) and
  an **effort badge** (`stepEffort` — did the heaviest logged set reach the step's `load`-derived target weight,
  within 3%; n/a when there's no baseline) plus a live roll-up line (`planExecutionSummary`: sets, steps, effort
  hits) and **ETC ~Nmin · ETA clock**. A **comparison line** (`findPlanExecutions`) shows the **most-recent** and
  **all-time-best** prior runs of the same plan (best by stored `finalScore.points`, else set count; either may be
  absent or the same run). Because step→exercise matching is by exercise (`stepLoggedSets`/`optionMatchesVar`),
  progress is **retroactive across a mid-workout plan change** — sets logged under the old plan count toward the new
  plan's matching steps automatically. Covered by `test/plandash.spec.mjs`.
- **Plan-aware picker (feat 112 + 115):** when a plan is active, the exercise picker shows its **incomplete steps as
  chips** (`renderPicker`); tapping one sets `modalState.planStepFilter` so `filterVariations()` returns **exactly
  that step's exercises** — the union of its options (`stepQualifyingVarSet`) — **overriding** the mega/sub/equip
  pills (a set no normal filter could produce). A "✕ all exercises" chip clears it. `openStepPicker(idx)` opens the same filtered
  picker and seeds the suggested weight via `_planLoadCtx`; **since feat 419 the dashboard `.plan-step` row calls
  `showStepVariationsPopup` instead** (informational — nothing starts), leaving `openStepPicker` with no in-app
  caller, kept alive by `test/planpicker.spec.mjs` + `test/beatrecords.spec.mjs`. Starting happens explicitly via a
  step's option pill. The filter clears on pick / modal close. Covered by `test/planpicker.spec.mjs`.
- **Log-Sets current-step indicator (feat 116):** the strength Log-Sets form now leads with a banner
  (`planStepIndicatorHtml`) naming the plan step the current exercise belongs to (`planStepForVar` — earliest
  incomplete matching step), its **sets logged/target with a progress bar**, and whether the **effort is on target**
  (`stepEffort`). Off-plan exercises get a muted "not part of any plan step" note. Covered by `test/logstep.spec.mjs`.
- **Plan-complete popup + post-save picker routing (feat 113 + 114):** when the plan finishes, the card shows a
  **🎉 complete banner** (End / Summary) and `showPlanCompleteDialog()` pops a summary (steps, sets, effort, time, vs
  best) offering **End workout / Keep training**. And `saveSets` no longer drops you on the dashboard after a save —
  it routes to the **exercise picker** instead: blank/unfiltered with no plan, or **pre-filtered to the earliest
  incomplete step** (`currentPlanStepIndex` → `planStepFilter`, seeding `_planLoadCtx`) with a plan. **Exception:** a
  save that *just completed* the plan (`planExecutionSummary().complete` flips false→true) closes to the dashboard and
  fires the complete dialog. A new `endingWorkout` arg keeps the end-workout "save & end" path on its old close-to-
  dashboard behavior (the Save button calls `saveSets()` with no event arg). Covered by `test/postsave.spec.mjs`.
- **"All relevant trends" deep-link (feat 117):** a 📈 button on the **Reference** variation row and the **Log-Sets**
  form calls `openTrendsFor(varUuid, subUuid)` → sets `trendFocus`, switches to the Trends tab, and renders a focused
  view (`renderFocusedTrends`) with three cards from `buildFocusedTrends`: the exercise's **own subvariation** trend
  (`getSeriesForKey`), its **muscle** trend (body-part `bp`-grouped), and its **muscle-group** trend (mega-category
  grouped) — each via the existing `computeTrend`/`renderTrendCard`. A "← All trends" button clears the focus.
  Covered by `test/trendfocus.spec.mjs`.
- **Custom hi-res anatomy chart + OCR mapping (feat 118):** the glossary anatomy chart gains a **Simple** (built-in
  wireframe) vs **Detailed** view toggle. Uploading a hi-res labelled chart stores it in IndexedDB
  (`bioIdb*` 'anatomyChartImage'), unlocks + defaults to **Detailed**, and renders the image with clickable **tap
  hotspots** (each → `openGlossaryTo`). The hotspot map (`state.anatomyChart.map`, normalized 0..1 coords keyed to
  glossary terms) is produced offline by a new **desktop helper `tools/anatomy-ocr.py`** (Tesseract + OpenCV) that
  OCRs English labels, follows each leader line to its muscle, and emits a JSON map you import in-app — keeping the
  app single-file/offline (no bundled OCR engine). `renderAnatomyChart` was extended with the view toggle +
  upload/import/remove; `anatomyImportMap` validates + clamps the map. Covered by `test/anatomy.spec.mjs` (app) and
  `check.mjs` py_compile (tool). *(Approach chosen by the user: desktop helper over a multi-MB in-app WASM OCR.)*
- **Collapsible plan card (feat 127):** the active-workout plan card (`renderPlanGuide`) folds down to just its
  name + progress line. Tapping `.plan-card-head` (keyboard-operable, `role=button`) toggles
  `state.dashboard.planCollapsed` (persisted; a chevron flips ▾/▸) and re-renders; the bulky `.plan-card-body`
  (meta, comparison, steps, complete-banner, actions) gets the `hidden` attribute while the glanceable progress
  line stays visible. Covered by `test/plandash.spec.mjs`.
- **More mobility content (feat 128):** 24 new bodyweight movements drawn from yoga, pilates, tai chi and martial
  arts — 7 **dynamic** (Sun Salutation flow, Tai Chi Cloud Hands, Cossack flow, Pilates roll-up, shoulder
  pass-throughs, Frankenstein walks, Spiderman lunge) added to `mobility-warmup`; 8 **static** stretches (down dog,
  cobra/up-dog, seated fold, lizard, frog, seated twist, cow-face arms, standing side-bend) added to
  `static-stretch`; and a brand-new **Isometric Holds** family (`iso-poses`) with 9 held poses (chair, warrior II,
  boat, tree, horse stance/Mabu, Zhan Zhuang standing post, goddess, bridge, locust). Like every exercise these are
  hand-maintained in **both** representations — the detailed `exercises` array (drives the Reference panel's
  setup/movement/mistakes/programming) and the lean minified `FAMILIES` array (drives the picker / logging /
  `VAR_INDEX`) — plus a tier-map entry for the new family. Covered by `test/coaching.spec.mjs` (present + indexed in
  both, well-formed).
- **Per-category export + data summary (feat 129 / 130):** the Data Management page gains a **"By category"** block
  driven by one registry, `dataCats()` — Workouts, Body composition, Sleep, Strava, Plans, Exercise media, Custom
  variations, Settings. Each row shows the **count + date range** (`dataCatRange`) and offers export as **app-readable
  JSON** (a state slice — `{sessions,…}` for workouts, or a settings-type slice stamped with a fresh `savedAt` so
  `applyImport` merge re-adopts it) or a **human-readable CSV** (`csvWorkouts` one-row-per-set incl. cardio +
  e1RM, `csvBodyComp`, `csvSleep`, `csvStrava`, `csvPlans`; map-shaped categories are JSON-only). `exportCategoryJson`
  / `exportCategoryCsv` download a `gymtracker-<key>_<ts>.(json|csv)`; the table is built by `dataCategoryTableHtml`
  and rides along into the relocated Data page. Covered by `test/dataexport.spec.mjs` (counts/ranges, slice shapes,
  CSV rows, JSON re-import round-trip, rendered buttons).
- **Centered modal close button (feat 131):** `.media-head .media-close` (the ✕ on the media carousel and the Strava
  reconciliation modal) was a fixed 30×30 box with no flex centering, so the glyph sat low/off-center. Added
  `display:inline-flex; align-items:center; justify-content:center; line-height:1; padding:0`. An audit of the other
  ✕/× controls found this was the only fixed-square one missing centering (the picker clear button was already
  flex-centered; the rest are padding-sized). Covered by `test/mediawizard.spec.mjs` (computed-style centering).
- **Defensive OAuth origin allowlist (feat 132):** the committed public OAuth client ids (`SYNC_CLIENTS`) are
  gated app-side to an `OAUTH_ORIGINS` allowlist (`https://adervec.github.io` + localhost via a hostname check).
  `cloudOriginAllowed(origin)` (pure, parses `new URL(origin).hostname`, arg-overridable for tests) backs three
  gates: `cloudConnect` refuses `kind:'oauth'` providers on an unlisted origin (custom endpoint exempt);
  `cloudSyncCardHtml` disables the OAuth buttons + shows a note when the origin isn't allowed; and
  `cloudOAuthHandleRedirect` won't complete a token exchange off-origin. Defense-in-depth only — the providers
  already enforce their *Authorized JavaScript origins* server-side — but it makes a **fork of this public repo**
  fail fast (clear message, no leaked consent screen / quota use) instead of relying solely on Google's rejection.
  Data isolation was never at risk: each user authenticates as themselves and their data lives in their own Drive
  `appDataFolder`; the owner can't see others' data. Covered by `test/sync.spec.mjs` (allowlist logic + enabled/
  disabled button render); existing connect tests stay green since the test origin (`127.0.0.1`) is allowlisted.
- **PDF export of a data-review view (feat 133):** a **📄 PDF** button in the tracker header (shown only on the
  History / Volume / Trends tabs via `render()`) exports the current view. `exportCurrentViewPdf()` clones
  `#trk-main`'s HTML into a body-level `#print-root` with a titled header (`currentViewLabel()` → view + sub-context:
  e.g. *Volume · Group · Last week*, the History range, or the focused-Trends exercise) and calls the native
  `window.print()` — no library, so the app stays single-file/offline. The charts are inline **SVG** so they clone
  faithfully; an `@media print` block hides all chrome (`body.printing > *:not(#print-root)`), drops interactive
  controls (`.sub-tabs`/buttons/inputs), and sets `print-color-adjust: exact` so the dark theme + chart colours
  render. "Save or share" is the browser's print sheet (Save as PDF on desktop; Save/Share on Android). `afterprint`
  (+ a timeout fallback for mobile) clears `#print-root` and the `printing` class. Covered by `test/pdfexport.spec.mjs`
  (button visibility per tab, label/sub-context, clone-into-#print-root with header).
- **Promote Cloud Sync, archive File-System auto-save (feat 134):** the legacy desktop-only Auto-Save + Auto-Load
  sections on the Data Management page are wrapped in a collapsed `<details class="drawer-archived">` ("Legacy file
  auto-save / load — use ☁ Cloud Sync instead"; auto-opens if either is currently enabled) so Cloud Sync is the
  default cross-device path. The functions are untouched. Separately, the **Settings (⚙) long-press** is repointed
  from `openSettingsToLastChanged` to **`openDataPage`** — hold the gear to jump straight to Data Management.
  Covered by `test/dataexport.spec.mjs`.
- **Per-gym equipment stables + pin slider (feat 135):** each gym can now stock its own dumbbell / kettlebell /
  med-ball sizes and pin stack, edited in a collapsible **Equipment stable** block in the gym editor
  (`renderGymStableEditor` / `ensureGymStable`, stored on `gym.stable = { unit, db[], kb[], ball[], pin{first,inc,max} }`
  — tagged with the unit so cross-unit numbers are never misread). The setup tool's size lists resolve from the
  **active** gym (`activeStable()`), falling back to typical commercial defaults (`defaultDbSizes` 5,7.5,…,120 lb,
  `defaultKbSizes`, `defaultBallSizes`, `defaultPinStable`). The **pin stack** is reshaped to a first-step + main
  increment + max model: the default is *+5 then +10 up to 295 lb* (`pinStep()` — pure, testable — walks
  0→first→+inc≤max and back), and the **main increment is now a range slider** (`data-…-pininc`) instead of pills,
  with the add-on *Toppers* unchanged. Pin profiles persist `{inc, first, max}` (old `{inc}`-only profiles still
  load via fallbacks). Covered by `test/gymstable.spec.mjs` (defaults, `pinStep`, active-gym resolution incl.
  wrong-unit ignore, pin default state, slider render, gym-editor render + `parseSizeList`/`ensureGymStable`).
- **"Needs a spotter" flag (feat 136):** a discrete amber **🦺 spot** badge on the exercises where a free-weight
  barbell can pin/trap you at failure. `spotterMatch(v, fam)` is a precision-biased heuristic (reads only `.title`/
  `.id`, so it works on either the `exercises` or `FAMILIES` representation): it flags the bench/chest-press and
  squat families plus `back squat`/`skullcrusher` by name, then subtracts everything guarded or self-rescuable
  (smith, machine, fixed, cable, dumbbell, kettlebell, band, floor press, hack, goblet, belt/landmine, front/split/
  overhead/bodyweight squats, …). It lands on ~26 of 816 variations — all genuine barbell bench presses + loaded
  back/front squats + skullcrusher. The badge (`spotterBadge`) renders in the **exercise picker** rows and the
  **Reference** variation rows; `needsSpotter(uuid)` is the VAR_INDEX wrapper. Covered by `test/spotter.spec.mjs`
  (flag/no-flag sets, precision-count sanity, badge render, picker render).
- **Live plan progress for unsaved sets (feat 137):** the plan-progress dashboard was counting only *saved* sets,
  so the sets you were mid-entering didn't show — misleading. `stepLoggedSets` / `stepTopWeight` now fold in the
  **unsaved `pending` sets** (`pendingStepSets`) — but only for the **live** session (`session === getActiveSession()`),
  never while **editing** a saved exercise (those rows already exist → double-count), and only rows with a weight.
  Discarding the log (Clear / pick another exercise / end-and-discard) empties `pending` → the progress reverts.
  Closing the modal (✕/footer/backdrop/Esc) now re-`render()`s the dashboard so it reflects (or drops) the pending
  sets. A `_planIgnorePending` guard keeps `saveSets`' "was the plan already complete *before* this save?" snapshot
  on saved-only counts (else the plan-complete popup wouldn't fire). Covered by `test/plandash.spec.mjs`.
- **Tap plan progress → full plan (feat 138):** the progress line on the workout dashboard is now a button
  (`#plan-progress-open`, keyboard-operable, with a `›` affordance) that opens the active plan in the full plans
  overlay via a new `openPlanFull(id)` (sets `_plansEditId` → `renderPlanEditor`, showing every step). Distinct from
  the card header, which still toggles collapse (feat 127). Covered by `test/plandash.spec.mjs`.
- **Notched current-step HUD bar (feat 139):** the current-step progress bar moved out of the log form into a global
  `#plan-step-bar` strip docked **directly below the rest-timer bar** (a fixed HUD; its `top` and the `.panel`
  padding stack under the rest bar via `rest-bar-on`/`-idle` × `plan-step-bar-on` body classes; z-index 9997 so it,
  like the rest bar, floats over the log modal). The bar is **notched** — one segment per target set: saved sets
  solid (`.filled`), unsaved pending sets dimmed (`.pending`, feat 137), green when the step is done.
  `refreshPlanStepBar()` runs on every `refreshRestBar()` path; it picks the step you're logging (`pending.varUuid`)
  else the earliest incomplete (`currentPlanStepIndex`), and hides outside a planned workout / when complete. Tapping
  it opens the full plan (feat 138). The old in-form `planStepIndicatorHtml` is removed from the form (function kept).
  Covered by `test/stepbar.spec.mjs`; visually verified via a `page.pdf`/screenshot pass.
- **Headphone-only mute no longer mutes Bluetooth headsets (feat 140):** the speaker/headphone detector
  (`probeAudioOutput`) classified an output as headphones only when its label matched a keyword regex, so a Bluetooth
  headset shown by **brand name** ("Sony WH-1000XM4", "Bose QC35", "Galaxy Buds") matched nothing and — combined with
  the old `.some()` reducer — collapsed to `false` (speaker only) → audio wrongly muted. The classifier is now a pure,
  three-way `classifyAudioOutputs(labels)`: **headphones (`true`)** if any output positively reads as a headphone
  (`_HEADPHONE_RE`, now also `\bbt\b`/`hands-free`/`hfp`, and never a `_SPEAKER_RE` match); **speaker-only (`false`)**
  only when **every** labeled output positively reads as the built-in speaker/earpiece; **unknown (`null`, fail open)**
  for anything else — so an unrecognized non-speaker output (a brand-name BT headset) keeps audio playing instead of
  silently muting. Faithful to the feature's stated fail-open design. Covered by `test/headphones.spec.mjs`.
- **OSK ×10 digit hold is weight-only (feat 141):** the on-screen-keyboard digit long-press (hold `7` from an empty
  field → `70`, feat 100) now arms **only on the weight field**. `numpadDigitX10Eligible()` gained a `np.field === 'w'`
  guard, so the reps numpad treats a hold as a plain tap and never shows the `×10` affordance. Reps are typically small
  literal counts (1–20) where the shortcut mostly produced fat-finger 5→50 mistakes; weights are the multiples-of-10
  case it was built for. Covered by `test/numpad.spec.mjs` (weight x10 retained, reps hold inert + no label).
- **Long-press Copy → copy previous reps (feat 142):** the footer **Copy** button gains a second gesture. A **tap**
  still copies the weight to the next set (`copyWeightToNextSet`, feat 58); a **hold** runs a new
  `copyRepsToOpenSet()` that fills the **open set**'s still-empty reps (`isSetOpen` = weight in, reps not) with the
  **previous rep count** — the nearest earlier pending set that has reps, else the last logged set in history for the
  exercise — so an identical-reps scheme (e.g. 3×8) logs in one gesture. It reuses `commitSetField(i,'r',…)` (parse,
  `ts` stamp, persist, live-update) and is a no-op with a toast when there's no open set or no prior reps
  ("applicable"). Wired via `attachTopbarLongPress` **once at init** (the footer button is static) so the long-press
  and its click-swallower don't stack across modal re-renders; the button `title` now documents tap-vs-hold. Covered
  by `test/copyreps.spec.mjs` (prior-pending source, history fallback, no-op guards, end-to-end tap-vs-hold).
- **Setup-picker ×N remove is its own button (feat 143):** in the equipment setup tools (Barbell / Plate / Landmine
  plate grids + the Pin **toppers**), the per-plate count was a tiny `<span class="setup-ct">×N</span>` **nested inside**
  the add pill — a finicky, fat-finger-prone remove target that often added instead. Each weight is now a
  `.setup-pill-grp` **segmented control**: the add pill (`data-…-padd` / `-topper`) plus, only when a plate is on, a
  **separate** `.setup-ct-btn` remove button (`data-…-psub` / `-toppersub`, accent, turns danger-red on press) joined
  to its right. Two distinct, full-height tap targets — tap the pill to add, tap **×N** to remove one — with no
  handler changes (same data-attributes). Covered by `test/setuppills.spec.mjs` (×N is a sibling BUTTON not nested,
  add/remove counts, ×N hidden at zero); visually verified via a barbell-setup screenshot.
- **Per-step minimum completion % (feat 144):** a step now counts as "done" once it reaches a **minimum % of its
  target sets**, not necessarily all of them. The threshold resolves **per-step (`step.minPct`) → per-plan
  (`plan.minPct`) → global default (`state.planDefaults.minPct`, default 1%)** via `resolveStepMinPct`; `stepMinSets`
  = `ceil(target × %)` with a floor of 1 (so the 1% default = "even 1 set counts the step as done"). `stepStatus`
  now returns **`done`** (full target met — *pending-inclusive*, drives the current-step pointer + the step HUD bar,
  unchanged) **and `satisfied`** (the min-% threshold met by **SAVED sets only**). The split is deliberate: the min-%
  is *checked after a save, never on the live pending set*, and the pointer keeps using the full target — so
  **following the plan exactly never ends a step prematurely** (you keep working a step until its full sets even
  though 1 saved set already "satisfied" it). `planExecutionSummary` exposes `stepsDone` (satisfied count) +
  `stepsFull` (full-target count); **`complete` (the 🎉 banner / plan-complete popup) fires on min-% satisfied**. The
  dashboard shows "N/Y steps (M full)", a per-step "· min ✓" marker, and keeps the satisfied-but-incomplete current
  step highlighted; the history badge reads "✓ full" / "✓ done" / "partial". Editable via a **Workout Session →
  Plan step min completion** default and per-plan / per-step inputs in the plan editor (blank inherits). Covered by
  `test/minpct.spec.mjs` (resolution, saved-only-after-save vs pending, no premature pointer advance, complete at
  min%, 100% override, editor persistence, persisted default); visually verified (editor + dashboard).
- **Plan Execution View (feat 145):** a detailed drill-down (richer than the dashboard plan card) that shows, per
  step, **which variation(s) were actually logged to "satisfy" it** — the key ask. `renderPlanExecutionView(body,
  plan, session)` renders into the plans overlay (new `_plansExecId` / `_plansExecSessionDate` mode in
  `renderPlansOverlay`): a header + roll-up (`stepsDone/total (M full)`, sets, effort, complete 🎉), then each step
  with a status chip (**✓ full / ✓ min (≥k/n) / ▶ in progress / … partial / ○ not done**, following feat 144's
  satisfied-vs-done split) and a **"Satisfied by"** block listing every matching logged exercise — variation name (+
  spotter badge), the sets (`135×5 · 135×5 · 140×4`), top weight and est 1RM, plus the planned options, load and
  effort. Opened from a new **📊 Execution** button on the dashboard plan card (active session) and from **any
  session's plan badge** (now clickable, wired once via a delegated `[data-plan-exec-sess]` handler so it works in
  history too). Status classes are namespaced (`pe-full`/`pe-min`/…) to avoid the global `.full{}` collision. Covered
  by `test/planexec.spec.mjs` (variations + sets + statuses, roll-up + back, history-badge entry); visually verified.
- **Dashboard (today) vs Log (paginated history) split (feat 146):** the default tab — internally still `log` (keeps
  the FAB + workout controls) — is **renamed "Dashboard"** and is now **today-only** (its old "Recent Sessions" +
  "All-Time" blocks were removed; an unobtrusive `#dash-see-log` link points to the Log). A **new "Log" tab**
  (`data-tab="sessions"` → `renderSessionsLog`) lists **every** session newest-first with an all-time summary
  (sessions, total sets, date range) and **pagination** (`SESSIONS_PER_PAGE = 10`, `_sessionsLogPage`, ← Newer /
  Older →) so a long history isn't dumped at once. The per-session card interactions (edit / superset / HR / share /
  notes) were extracted into a shared `bindSessionCards(main)` used by both tabs, and tab switching is centralised in
  a `switchToTab(name)` helper (resets the page + history/volume sub-state). "History" stays a separate filtered/
  searchable view. Covered by `test/sessionslog.spec.mjs` (tab labels, today-only Dashboard, pagination math + nav,
  single-page no-pager, see-Log link); visually verified.
- **Categorized, searchable, filterable plan picker (feat 147):** the plans overlay list (`renderPlansList`) gains a
  **search box** (name/theme), **category** filter chips and **length** filter chips, with plans **grouped under
  category headers**. Categories are *derived* (`planCategory` → Push / Pull / Legs / Upper / Full Body / Core /
  Mixed / Mobility / …) from each plan's step **muscle-mega mix** (`planMegaDist`, mirroring `sessionSplitLabel`), so
  no hand-maintained field is needed and user plans categorize automatically; length buckets (quick ≤40 / standard /
  long ≥90 min) come from `estimatePlanMinutes`. Filters live in `_plansSearch` / `_plansCatFilter` /
  `_plansLenFilter` (reset on overlay open), the search keeps focus + caret across re-render, an empty result shows a
  **Clear filters** action, and each row carries a category tag. `PLAN_CAT_ORDER` ranks the chips + headers. Covered
  by `test/planlist.spec.mjs` (category derivation, chips + grouped headers, search, category filter, length filter +
  clear); visually verified on the real seed plans.
- **Rest/plan-step bar no longer overlaps the log sheet (feat 148):** the Log-Sets sheet (`#trk-modal`) is a
  full-screen fixed overlay at `top:0`, so the fixed top bar (z9999) + the rest-timer bar (z9998) + the plan-step HUD
  bar (z9997) floated **over** its top content — clipping the exercise title and the first sets. The sheet now gets
  body-class-driven `top` offsets mirroring the `.panel` rules (`top:48px` base for the top bar → `78`/`102`/`90`/…
  as the rest/idle + plan-step bars show), so it always starts just below whichever bars are visible. Bonus: the
  modal's own "Log Sets" header (previously hidden behind the top bar) is now visible. Covered by
  `test/restbaroverlap.spec.mjs`; visually verified.
- **Set/reps field flashes on value change (feat 149):** when a set input's value changes for any reason, the field
  briefly flashes. `commitSetField` (the single chokepoint for typing, OSK writes, and copy-reps) now calls a new
  `flashSetField(i,f)` when the value actually changed (skipped when unchanged); `copyRepsToOpenSet` re-flashes after
  its `renderModal`. The flash is an animated **box-shadow ring** (`@keyframes field-flash`), not a border-color —
  `.set-input` has `border-color … !important` which would beat an animated border, whereas the ring is free. The
  animation restarts each call (reflow trick) so rapid edits hold a steady glow then fade. Covered by
  `test/fieldflash.spec.mjs` (changed flashes, unchanged doesn't, input-event path, copy-reps path).
- **OSK on by default + strongly recommended (feat 150):** the on-screen numpad was effectively **off** by default —
  the initial `DEFAULTS.workoutControls.onScreenNumpad` was `false` and won the `normalizeState` merge over the (true)
  default. Set it `true` in `DEFAULTS` + the `ensureWC` fallback so fresh installs default-on; explicit user "off" is
  still respected (no force-migration). The settings toggle now carries a **★ Recommended** badge, a **"Strongly
  recommended — keep this on"** hint (noting the OSK powers ×10-hold, the calculator, plate setup + equipment tools),
  and an "On ★" pill. Covered by `test/oskdefault.spec.mjs` (fresh-install default, recommendation UI, explicit-off
  respected).
- **Confirm change-exercise with 2+ unsaved sets (feat 151):** the Log-Sets "🔄 Change exercise" button now counts
  the entered (weight-filled) sets; with **≥2** it pops a themed `confirmDialog` ("…N sets … aren't saved yet.
  Picking a different exercise will discard them.") before switching to the picker — picking a different exercise
  discards the in-progress sets, so this guards real work. <2 sets (or a blank trailing row) proceeds straight
  through, and editing a saved exercise is exempt. Covered by `test/changeexconfirm.spec.mjs` (confirm→proceed,
  cancel→stay, single-set bypass, blank-row not counted).
- **Step bar opens the execution view (feat 156):** the notched current-step HUD bar (`#plan-step-bar`) now opens the
  detailed **Plan Execution View** (feat 145, `openPlanExecution`) instead of the plan editor (`openPlanFull`); title
  updated. Covered by `test/planexec.spec.mjs`.
- **Discard active workout (feat 154):** a new **🗑 Discard** button in the active-workout controls (next to End
  Workout) runs `discardActiveWorkout()` — a themed `confirmDialog` (showing the set count, "as if the session never
  happened, can't be undone") then `clearPending()` + `stopMetronome()` + **`tombstoneSession()`** (feat 95, so sync
  won't resurrect it) + removes the session from `state.sessions`. Distinct from End Workout, which keeps and grades
  the session. Covered by `test/discardworkout.spec.mjs` (confirm removes+tombstones, cancel keeps, button renders).
- **Data-op progress popup + missing-UUID resilience (feat 152/153):** every commanded data operation now runs inside
  `runDataOp(title, fn)` — a popup that shows progress (spinner), then a **✓ success** (auto-dismisses after 1.3s when
  clean) or a **✕ failure with a human-readable explanation** (`humanizeDataError` maps JSON-parse / quota / network /
  permission / not-a-backup errors). `fn(ctx)` runs **synchronously** so a `downloadBlob` stays inside the click
  gesture, but may return a Promise for async work; `ctx.warn(msg)` collects non-fatal warnings. Wired through
  `exportData`, `exportCategoryJson/Csv`, and the import parse + apply. **feat 153:** `missingVarReport` /
  `missingVarWarning` detect sessions/plans referencing a variation UUID this build doesn't know (e.g. a custom
  exercise changed by an update); the op **warns but never fails** and the rows are **kept with their original IDs**
  (export) / **merged anyway** (import) so nothing is silently dropped. Covered by `test/dataop.spec.mjs` (error
  mapping, failure popup, missing-UUID report + warning, export warns-not-fails, clean success, resilient import);
  visually verified.
- **Step suggestion = loose weight×reps, tuned to the variation (feat 161):** the plan-step load badge suggested only
  a weight, and for a *movement* option it used the family-wide **max** baseline — over-suggesting from your single
  heaviest variation. `baselineWeightForOption` now tunes a movement to the **most-recently-trained** variation in the
  family, and a new `suggestedSetForOption(o, load)` returns a **weight×reps** suggestion (`repTargetForLoad`: heavy 5
  / moderate 8 / light 12; weight scaled from your recent baseline, or `null` → suggest reps only when there's no
  history). The badge reads "load · suggest ≈ {w}×{r}" with a "just a guide, not a target" tooltip. Covered by
  `test/stepsuggest.spec.mjs` (rep targets, tuned weight, movement→most-recent-not-max, no-history reps-only, render).
- **Grades: S top, D floor, ≥ filter (feat 158):** the grade scale now tops out at **S** (replacing A+) and floors at
  **D** (no F, for positivity) via a single `GRADE_SCALE` source of truth — `gradeFor`, `computeWorkoutScore`, and the
  live-score estimate all use it. New `GRADE_ORDER`/`gradeRank` (legacy `A+`→A, `F`→D-floor) power a **Grade ≥** chip
  filter on the **Log** tab (`_logMinGrade`) that narrows the session list to a chosen grade or better, with an
  empty-state + "show all". A gold **`.g-S`** chip style marks the top tier. Covered by `test/grades.spec.mjs` (scale,
  ranking + legacy, Log ≥-filter, S chip).
- **Wake lock during a workout (feat 160):** the honest answer to "PWA can't play audio/haptics unless open+unlocked"
  — a web app genuinely can't fire them when the screen is **locked** or the app is closed (OS restriction). So we
  hold a **Screen Wake Lock** while a workout is active (`acquireWakeLock`/`releaseWakeLock`/`refreshWakeLock`,
  gated by `wakeLockSupported()` + the default-on `workoutControls.keepAwake` + an active session), keeping the
  display on so the metronome / rest cues keep playing. Acquired on `startWorkout`, released on end/discard,
  re-acquired on `visibilitychange` (locks drop when hidden) + at boot. A **Keep screen awake during workout**
  settings toggle states the limitation plainly. Covered by `test/wakelock.spec.mjs` (acquire/release, setting + no-
  session gates, settings UI).
- **Live score: real value + autoscaled sparkline (feat 157):** the live estimate was rounded to the nearest 5
  (`Math.round(pts/5)*5`), so it "stuck" to round numbers. It now shows the **real integer** score (no faked
  volatility — just stop hiding the real moves), tracks it across the session (`trackLiveScore`, de-duped + reset per
  session, ephemeral) and draws an **autoscaled sparkline** (`sparklineSvg`, y mapped to the series min/max so small
  real changes are visible) plus a "▲/▼ N this session" delta. `sparklineSvg` is a reusable helper for other live
  trends. Covered by `test/livescore.spec.mjs` (sample tracking, autoscale + flat/short series, no-rounding code path).
- **HR connection robustness across app open/close (feat 159):** the Web-Bluetooth HR link dropped when the app was
  backgrounded/closed and nothing re-attached on return. The foreground-return path (`visibilitychange`→visible +
  `window 'focus'`) now silently re-attaches the remembered device via `hrTryReconnect()` (the existing
  `getDevices()` reconnect), and a boot-time reconnect attempt covers a full reopen mid-workout. The
  `gattserverdisconnected` retry (`hrScheduleReconnect`) now fires **immediately** instead of waiting the first 6s and
  persists longer (30 tries). Covered by `test/hrreconnect.spec.mjs` (silent re-attach, no-op guards, wiring present).
- **Exclude muscle groups from the overall trend (feat 165):** the Overall Progress Index can now omit chosen muscle
  groups (e.g. an injured area unfairly dragging the average). `computeOverallProgress` filters tracking keys whose
  `bp` is in the persisted `state.trendExclude`; the Overall trend view shows tap-to-exclude muscle-group chips and —
  when any are excluded — a **loud reminder banner** ("⚠️ excluding Chest — restore once recovered") with a one-tap
  **Restore all**, plus a "filtered" tag + warn-bordered card so it's never forgotten. Covered by
  `test/trendexclude.spec.mjs` (exclusion drops exercises, toggle on/off, banner+chips render, persisted setting).
- **New plan from a past freestyle workout (feat 155):** the plans list gains a **＋ From a past workout** button
  (shown when `_freestyleSessions()` — plan-less sessions with strength sets — exist). It pops a `choiceDialog` of the
  10 most recent freestyle sessions; picking one runs `newPlanFromSession()` which builds a plan with **one step per
  logged strength exercise** (sets = sets logged, the variation as the step option, named "&lt;split&gt; · &lt;date&gt;",
  `createdFromSession` recorded) and opens it in the editor to tweak. Covered by `test/planfromworkout.spec.mjs`
  (step-per-exercise + cardio skip, freestyle filtering, button shown/hidden).
- **GymTracker315 branding (feat 170):** the tracker header is now a generic **GymTracker315** wordmark (stylized
  text placeholder — "Gym" + accent "Tracker" + a "315" badge; not trademarked/copyrighted) instead of "📈 Overload
  Tracker". A **Preferences → Show GymTracker315 branding** toggle (`state.hideBranding`) hides it via a `brand-hidden`
  body class (`applyBranding()` on every render). **Exports always carry the brand regardless:** `brandLogoHtml(true)`
  heads the PDF print-root, and the share-image card draws "GymTracker315" at the top of the header band (and keeps
  its footer credit). Covered by `test/branding.spec.mjs` (header wordmark, hide toggle, PDF brand-while-hidden,
  persisted setting); visually verified.
- **Time-bounded "Copy for Claude" digest (feat 171):** the most efficient way to hand a progress summary to Claude —
  a **compact markdown digest** (`buildClaudeDigest`) built over the export dialog's existing time window
  (week/month/last30/all/custom). It **aggregates per exercise** (not every raw set, so it fits one message): an
  explicit analysis ask, an overview (sessions, span, /week, sets, avg grade), per-exercise **e1RM progression**
  (first→latest top set + % change + best, capped at 30 with an overflow note), and body/cardio notes. Surfaced as a
  **🤖 Copy summary for Claude** button in the export dialog. Covered by `test/claudeexport.spec.mjs` (digest shape +
  progression + body, exercise cap, button present).
- **Illicit-drug / illegal-activity sweep (feat 172):** swept the app's text for anything that could read as
  encouraging illicit drug use or illegal activity. The glossary's PED/steroid "slang" entries are **kept for
  awareness but neutralized** — removed the glamorizing drug-stacking meme ("Tren hard, eat clen, anavar give up"),
  added explicit **health + "illegal without a prescription"** caveats and a **not-recommended / natural, drug-free
  training** framing to Sauce/Juice, PEDs, TRT, Roid Rage, Tren, Roid, Natty; reframed caffeine's "Legal PED" label to
  "Everyday boost". Alcohol mentions were all already cautionary (sleep/recovery) or benign sport tradition — left as
  is. Covered by `test/contentsweep.spec.mjs`.
- **More seed plans (feat 168):** added a 4th tranche of 10 plans across varied flavours — **5×5 Strength A/B**
  (classic linear progression), **Calisthenics Foundations** (bodyweight), **Posterior Strength** (hinge-led), **Arm
  Day**, **Core & Midsection**, **Lunch Break 20** (quick), **Chest Specialization**, **Shoulder Sculpt**, **Back &
  Biceps** — all using already-valid movement family ids, so they categorize/search/filter via the feat 147 picker.
  Copy kept clean per the feat 173 sweep. Covered by `test/moreplans.spec.mjs` (new plans present, **every** seed
  plan's options resolve to real movements/variations, categories spread).
- **Achievement paths (feat 169):** a new **🏅 Milestones** sub-view in the Trends tab with ladders of classic,
  challenging-but-realistic goals: plate-count **Bench / Squat / Deadlift** (135→405/495/585), the **Captains of
  Crush** grip ladder (self-tracked), and **Running / Rowing distance** (5K→marathon, 2K→half). `ACHIEVEMENT_PATHS`
  + `computeAchievement` read progress from your **own logged best** — *not strict on variation or powerlifting aids*
  (any bench counts toward "X plates"; strength compared in lb, cardio in km). Each card shows reached tier, next
  target ("85 lb to 3 plates"), a tier ladder, and a **per-path safety note**; the view opens with a prominent
  **disclaimer discouraging dangerous behaviour** (heavy unspotted bench, overly long runs). Covered by
  `test/achievements.spec.mjs` (tier from best lift, cardio distance, disclaimer + notes + all paths, tab view);
  visually verified.
- **Reconcile duplicate movements (feat 166):** "Neck Training" and "Resistance Band Work" each existed as **two**
  families across the base + extra datasets (and in both the picker and the Reference). A load-time `dedupeFamilies()`
  now collapses same-title families into one canonical (`_dedupeMovementList` over **both** `FAMILIES` — re-pointing
  `VAR_INDEX` so logged sets still resolve — and the Reference `exercises`). Canonical preference: a feat-90 EXTRA id
  wins, then more variations, then first-seen — so `neck-training` (the expected canonical) beats the legacy `neck`,
  and the richer `resistance-bands` (15 vars) beats `band-work` (7); distinct variations are unioned. Dropped family
  ids are kept resolvable via `_FAMILY_ALIAS` + `resolveFamilyId` (used in `optionMatchesVar`) so a plan's movement
  option still matches. Covered by `test/dedupfamilies.spec.mjs` (no dup titles, variations resolve, alias matching).
- **Variation cross-listing — primary + secondary parents (feat 167):** beyond duplicate *families* (feat 166), the
  datasets carried ~25 cases of the **same exercise filed under two different movements** (the canonical example:
  **Plate Pinch** under both *Grip Training* and *Forearm Work*; also Landmine Press, Meadows Row, Muscle-Up, Wall
  Ball, Anderson Squat, Dragon Flag, …). A variation now has exactly **one primary parent** (the family it lives in)
  and may be **cross-listed** under additional **secondary parent** movements, where it renders at the **bottom** of
  that family's picker list with a *"↳ primarily a &lt;movement&gt;"* link that jumps to its home movement. A plan
  **movement-step is satisfied by a variation whether the movement is its primary OR a secondary parent** —
  `optionMatchesVar` and `stepQualifyingVarSet` both honour `secondaryParentsOf()` / `secondaryVarsForFamily()`.
  Authored as `VAR_DUP_RECONCILE` `{keep, drop}` uuid pairs: `keep` is the canonical/primary; `drop` is the duplicate
  copy, which `reconcileVariationParents()` (run at load after `dedupeFamilies()`) **suppresses** from its own
  family's list (`_VAR_SUPPRESS` → `varVisibleInPicker`) and whose family becomes a **secondary parent of the
  canonical**. Net: the exercise shows **once per family** (never a stale twin), yet both movement steps still match
  it. No logged data is destroyed — suppressed copies stay in `VAR_INDEX` (old sessions resolve + render) and still
  natively satisfy their own family's steps. Primary picks are editorial (the more natural "home"); the relationship
  is plain data, trivially re-pointed, with a `SECONDARY_PARENTS_EXTRA` hook for purely-additive cross-listings.
  Covered by `test/secondaryparents.spec.mjs` (primary+secondary matching, qualifying-set union, suppression + the
  cross-link row, no remaining visible cross-family dups, data preserved); `test/planpicker.spec.mjs` updated for the
  union semantics.
- **Claude-fillable media reference sheet (feat 174):** the bulk-media tools previously only spoke JSON — `Export
  exercise list` emitted machine JSON for the python matcher, and `Import media map` consumed a *different* JSON
  shape. New **round-trip** path so a human (or **Claude chat / cowork**) can populate reference clips: **`📝 Media
  sheet`** (`buildMediaSheet(scope)`) exports a plain-markdown list of every exercise — grouped by movement, each line
  carrying a stable `{id: <uuid>}` tag and a `media:` slot pre-filled with any existing links — with fill-in
  instructions at the top; scope is **all** or **only those missing links**. You hand it to Claude ("find good form
  clips for each"), Claude fills the `media:` lines, and you re-import the **same text** — `parseMediaSheet()` reads
  each exercise block by its `{id}` tag (falling back to the **title** if the tag was dropped) and grabs every
  `http(s)` URL on the `media:` line *or* bare continuation lines, tolerant of light reformatting. Import is unified
  via **`importMediaData()`**, which sniffs the first char (`{`/`[` → JSON map, else → sheet), so the one **Import
  file** button (now also `.md`) and a new **`📋 Paste sheet to import`** (reads the clipboard) both accept either
  format. The JSON importer was refactored to share `applyMediaEntries()` (attach + dedup + match-by-uuid/id/title)
  with the sheet path, so matching/merging/reporting stay identical. The export also lands on the clipboard for an
  immediate paste into Claude. Covered by `test/mediasheet.spec.mjs` (sheet shape, export→wipe→import round-trip,
  parser tolerance + title fallback, JSON-or-sheet dispatch, missing-only scope, graceful unmatched handling).
- **Target-weight Load reuses the open set (feat 247):** the feat-234 "Load `<weight>`" prefill found the first
  *weight-less* set, so a second tap (the open set now has a weight) appended a fresh set — repeated taps stacked
  open sets. It now targets the first **incomplete** set (`!isSetValid` — an open or blank set), so taps re-load
  the same open set. `test/progsheet.spec.mjs`.
- **Rest timer snaps live on foreground return (feat 248):** browsers freeze/throttle `setInterval` while a tab is
  hidden, so the 1 s rest tick stalled (phone screen off / app switch) and the bar showed a stale time on return.
  The `visibilitychange` handler now also `ensureRestTick()` + `restTick()` on becoming visible, repainting at once.
  `test/resttickvis.spec.mjs`.
- **Bigger OSK weight/reps text (feat 249):** the numpad's "Set N · Weight/Reps" label was a tiny 12px in a
  full-width header → 16px/800; the rep-range hint 11→13px; the set-row figures 15→16.5px.
- **Brand personalization (feat 250):** a **custom brand emoji** (`state.brandMark`, Cosmetic-settings picker +
  free-text, exports too) replaces the 🏋️; and the **315 easter egg** — the wordmark's "315" is split into digits
  that quietly sparkle once you've put 315 lb (≈142.9 kg, ≥1 rep) on the bar for the matching lift (3=bench,
  1=deadlift, 5=squat via `lift315`). `test/branding.spec.mjs`.
- **Exercise screen — time + media (feat 251):** the log sheet shows a **total-time + %-active** readout
  (`exerciseTiming`: first set start → last done, active = summed under-tension ÷ span), and a context-aware media
  button — "Configure Media" when empty, else "Watch `<type>` from `<creator>`" (`exMediaBtnLabel` /
  `mediaTypeLabel`). `test/exscreen.spec.mjs`.
- **Plan-progress steps underline (feat 252):** wherever the plan progress shows "X/Y steps" (the dashboard strip +
  the card progress line) the text is underlined with a thin accent bar sized to the fraction (`stepsFracHtml`
  → `--sf`).
- **Powerlifting milestones are barbell-only (feat 253):** the bench/squat/deadlift "plates on the bar" achievement
  paths matched any variation, so hack squat / leg press / Smith / RDL inflated the number. Each path now carries an
  `exclude` regex; `_achKwBestLb` skips matching variations, so only the genuine barbell lift counts (names became
  "Barbell …"). `test/achievements.spec.mjs`.
- **What-weight-to-record clarity (feat 254):** a `weightRecordHint` on the exercise screen states the convention
  so logging stays consistent — two-dumbbell upper lifts log **one** dumbbell's number (45, not 90); independent-arm
  machines (Freemotion) **write the number you read**; a weight **held for a leg movement** (goblet/KB squat,
  DB lunge) logs the **total** held; barbell/plate/pin/bodyweight get no hint. Per-muscle volume is set-count based,
  so the convention doesn't change group-hit math — it keeps per-exercise weight comparisons honest.
  `test/exscreen.spec.mjs`.
- **Themed split picker (feat 255):** `THEMED_SPLITS` — curated complementary-plan weeks with coy, euphemistic names
  alluding to famous on-screen physiques ("Man of Lifting Steel", "The Golden-Era Oak", "Three Hundred Reasons", "God
  of Thunder", "The People's Pump", "The Caped Crusader's Cut"). No source is named and no copyrighted routine is
  reproduced — the programming is our own PPL/upper-lower/full-body archetype and the recommender fills each slot
  from your library. `buildRecommendedSplit` takes an explicit `opts.slots`; the planner page gains the picker (sets
  slots + session count, tap again to clear) and a themed save names the program after the theme.
  `test/splitplanner.spec.mjs`.
- **Notes modal clears the top bar (feat 256):** the full-screen Session-Notes modal layered at `z-index: 210`, but
  the fixed top bar (the feat-227 breadcrumb) is `z-index: 9999` and ~83 px tall — so the bar painted over the modal's
  sticky header, hiding the "Session Notes" title + Close (and the first form field): "top of notes gets clipped". The
  `.modal` overlay now sits **above** the bar (10041, backdrop 10040 — matching the glossary/wizard/data-page
  full-screen overlays; still below the OSK numpad at 10060 and the confirm/choice dialog at 10070), and `.modal-header`
  gains an `env(safe-area-inset-top)` pad so it also clears a phone's notch. `test/notes.spec.mjs`.
- **Live hold timer for timed sets (feat 257):** isometric holds (planks, dead hangs, wall sits, L-sits — anything
  `exMode` tracks as `time`, logging **Seconds**) no longer need a separate stopwatch. Once the set has **started**
  (weight/0 entered → `wTs` stamped) but isn't done, its row shows a **count-up button** (`.hold-timer-btn`) that ticks
  every second from the start stamp; a tap drops the **current elapsed seconds** straight into the Seconds field
  (`commitSetField(i,'r',sec)` → stamps `ts`, fires the set-end cue). Logging-only (hidden while editing a past
  session, where `wTs` may be days old). `tickHoldTimers`/`ensureHoldTimers`/`stopHoldTimers` run one shared 1 s
  interval, self-terminating when no button remains and re-armed by `bindSetsForm`; `renderModal` + `closeLogModal`
  clear it. `test/holdtimer.spec.mjs`.
- **Prison / cell bodyweight plans (feat 258):** four zero-equipment, tiny-footprint templates seeded into
  `SEED_PLANS` (tranche 8) — **Cellblock Circuit** (full-body circuit), **The Yard** (bodyweight strength — harder
  push-up/dip/inverted-row variations), **Quiet Cell** (zero-impact isometrics: wall sit, plank, slow grinds — no
  jumping/noise), and **Burpee Ladder** (conditioning blast). Built from the bodyweight families (`push-ups`,
  `squat`, `lunge`, `dips`, `pull-up`, core/obliques/calves/glutes, `conditioning`, `plyometrics`) plus pinned
  variations (burpee, jump squat, plank, wall sit, inverted row, diamond push-up, bench dip). Several lean on the
  **timed holds** (wall sit, plank) so they naturally surface the feat-257 hold timer. They seed additively via the
  `seededPlanIds` ledger; every step verified satisfiable (resolves to ≥1 qualifying variation).
  `test/prisonplans.spec.mjs`.
- **Gym is the session location, separated from notes (feat 259):** "where you trained" lived in two disconnected
  places — the structured **active gym** (feat 245, shown on the active-workout dashboard) and a freeform **Location**
  text field bundled into the session-notes modal with supps/injuries/general. Unified: the **gym is the location**.
  (1) The gym chip now shows on the **workout page in every state** (before/during/after a workout — `workoutGymHtml`
  moved out of the active-only branch; self-hides when no gyms). (2) `stampActiveSessionGym()` records the active gym
  as `session.notes.location` on **workout start** and on **any gym change** (`setActiveGym`), so history captures
  where you trained automatically. (3) The **Location field is gone from the notes modal** (now Supps / Injuries /
  General only); it shows the gym **read-only** with a "set it on the Workout page" hint, and `saveNotes`/`clearNotes`
  **preserve** the gym-sourced location. (4) In history the gym renders as its **own "📍 Trained at" line**
  (`.session-gym-line`), distinct from the Session Notes card. `test/notes.spec.mjs`, `test/workoutgym.spec.mjs`.
- **Plan/split coverage pass (feat 260):** an audit of the catalogue (category × length matrix + a recommender
  simulation) found the **PPL/upper-lower slots were not covered at both ends of the clock**: Pull had no quick and
  no long option, Push had no long, Upper had no quick — so the split recommender filled those slots at 50–78 % time
  fit at the budget extremes. Added a "tranche 9" of six plans that close every hole: **Express Push / Pull / Legs /
  Upper** (~30 min) and **Push Marathon / Pull Marathon** (2 h, to sit alongside the existing 90 min–3 h legs/upper/
  full-body marathons). Now every Push/Pull/Legs/Upper category spans quick→standard→long, and the recommender fills
  the express (30 min) and marathon (120 min) slots at ~100 % fit. Two categorisation fixes fell out of the audit: the
  Pull Marathon's lower-back step tripped the "balanced compound mix → Full Body" rule (swapped for a third row so it
  reads as **Pull**), and Express Legs needed a glute step to clear the slot-coverage bar and win the 30 min Legs slot.
  A catalogue-wide guard asserts **every** seed step is satisfiable. `test/plancoverage.spec.mjs`.
- **RPE / RIR per-set logging — fully hideable (feat 261):** an optional effort field per set. Mode lives in
  `state.workoutControls.rpeMode` = `'off'` (default) | `'rpe'` (Rate of Perceived Exertion 6–10, .5 steps) |
  `'rir'` (Reps In Reserve 0–5); **off hides it completely** — no column, no header, no badges, no migration, so a
  workout looks exactly as before. Canonical store is a single **`set.rpe`** number (RIR is just a display/entry lens,
  `RIR = 10 − RPE`, via `rpeToRir`/`rirToRpe`); it's persisted only when present (the `saveSets` `clean()` adds `rpe`
  conditionally, keeping existing JSON byte-identical). Entry is a compact **`<select>`** (`rpeSelectHtml` → never
  fires the mobile keyboard, works in numpad mode), added as a 5th set-row column only when `rpeEnabled()`; the grid
  switches via a `.sets-section.rpe-on` class. `estimated1RMSet(set)` sharpens e1RM by mapping a tagged set to its
  reps-to-failure (`reps + RIR`) before Epley — **additive**, so the core overload/PR engine (`getOverloadScore`,
  raw-rep Epley) is untouched and untagged sets are unchanged. History pills show a gated `@8` / `2 RIR` badge. The
  3-way toggle sits in Settings → Preferences (`data-rpemode`). `test/app.spec.mjs` (off-by-default, scale mapping,
  adjusted e1RM, select gating).
- **Muscle-group recovery / readiness model (feat 262):** a Fitbod-style "what's fresh to train today" card atop the
  **Volume** tab. Pure compute over the log (stores nothing new): each group accrues fatigue from recent sessions that
  **decays exponentially** (per-group half-lives in `RECOVERY_HALFLIFE_H` — big compounds recover slower), and
  `readiness = 1 − fatigue / the user's own median per-session load` for that group (`bpReferenceLoad`, last ~8 wk,
  clamped). Muscle contributions roll up to body-parts via `MUSCLE_INDEX[id].group`; logged **RPE** nudges a session's
  contribution (`_bpSessionIntensity`). `recoveryReadiness()` returns per-group readiness + last-trained; the card
  (`renderRecoveryCard`) lists still-recovering groups (most-fatigued first, coloured bar + "trained Xh/Xd ago") and
  names the fresh ones as "Good to train", with an ⓘ explainer. Directional, not lab-accurate (same spirit as the
  per-muscle distribution). `test/app.spec.mjs` (fatigued-vs-fresh, card render).
- **Plateau / stall detection + deload nudge (feat 263):** flags a lift whose per-session best **e1RM** (RPE-adjusted
  when tagged, via `sessionBestE1RM` → `estimated1RMSet`) hasn't set a new high for several sessions and is essentially
  flat. `detectPlateau(varUuid, subUuid)` needs ≥4 sessions in the last ~12 wk and fires when the high is **3+
  sessions old**, the window is **flat (±2 %)**, and it spans **≥ ~2 weeks** (so a single off day or two close sessions
  never trip it). Surfaced two ways: an advisory in the **log-sets sheet** when you start a stalled exercise
  (`plateauAdvice` → deload −10 % / variation-swap nudge), and a **🧱 Possible plateaus** roll-up atop the Trends →
  Overall view (`findPlateaus`/`renderPlateauCard` over `allTrackedKeys`). `test/app.spec.mjs` (flat flagged, climbing
  not, roll-up + card).
- **RPE autoregulation + plateau-aware progression (feat 264):** makes feat 261/263 *actionable* inside the existing
  next-load engine (`suggestProgression` — the "🎯 Aim for w×r" target in the log sheet and the Progression page), so
  the logged effort and detected stalls change the recommendation instead of just being displayed. `recentTopSet` now
  carries the top set's **RPE**; when present it steers the next target — **RPE ≥ 9.5** (≈0 in reserve) → `hold`
  (repeat and consolidate), **RPE ≤ 6.5** (plenty left) → push harder (jump +2 reps, or add load if already at the top
  of the rep range), **RPE ≥ 9** mid-range → a single cautious rep; **RPE 7–8.5** and **no RPE** fall through to the
  unchanged double progression (zero behaviour change for users who don't log it). A **stall** (`detectPlateauVar`, a
  new variation-level sibling of `detectPlateau` aligned to the var-keyed engine) overrides progression with a
  **−10% deload** target. The plateau core was refactored to a shared `_plateauFromSeries(rows)` used by both the
  key-level and var-level detectors. `test/app.spec.mjs` (RPE-easy pushes reps, RPE-10 holds, no-RPE unchanged, stall
  → deload).
- **Recovery hint at the point of logging (feat 265):** brings the feat-262 model into the daily flow — opening an
  exercise in the log sheet shows a one-line readiness chip for the **group it mostly trains** (`exerciseDominantGroup`
  = the largest rolled-up muscle contribution), e.g. "🔴 Chest **18%** recovered · Fatigued". `exerciseRecoveryHint`
  self-suppresses when there's nothing useful to say (too little history, the group is fresh ≥85%, or it wasn't
  trained in the last week), so it only appears when it's actionable. Read-only, no settings. `test/app.spec.mjs`
  (present for a just-trained group, absent for a rested/untrained one).
- **Recovery-aware plan recommender (feat 266):** the quick-pick recommender (`recommendPlans`) now factors **muscle-group
  recovery** alongside time-fit and the coarse push/pull/lower freshness. `planRecoveryScore` is the volume-weighted
  readiness (feat 262) of the groups a plan trains; the score became `time·0.65 + fresh·0.2 + recov·0.15` (+fav) — time-fit
  stays dominant, so the existing budget-sensitivity ordering is preserved, while recovery breaks ties the mega-level
  freshness can't see (e.g. a chest-heavy vs a delts-heavy push day when chest is fried but delts are fresh). The
  recommendation reason gains a **"⚠ <group> still recovering"** heads-up (`planFatiguedGroup`, groups <40% recovered).
  `recoveryReadiness()` is computed once per call and reused. `test/quickpick.spec.mjs` (fresh-group plan outranks the
  fatigued-group one + warning note; all prior ordering assertions still hold).
- **RPE/RIR in workout exports (feat 267):** when the feature is on (feat 261), the per-set strings in the **text** and
  **image** exports carry the effort tag — `100×5 @8` (RPE) or `100×5 (2 RIR)` (RIR). One change in `summarizeSession`
  via `rpeExportTag(set)` flows to both, since the Canvas image reuses the same `e.detail` line. Gated and per-set:
  untagged sets stay bare, and with the feature off the exports are byte-identical to before. `test/app.spec.mjs`
  (tagged when on across both lenses, absent when off).
- **Recovery strip on the active workout (feat 268):** a compact, glanceable strip on the live dashboard
  (`renderRecoveryStrip`, above the session card) showing each recently-trained group as a colour-coded chip
  (freshest→most-fatigued, e.g. "🟢 Hams 99% … 🔴 Shoulders 0%"), so mid-workout you can see what's recovered enough to
  add. Shares the feat-262 model; tapping opens **Volume → Recovery**. Gated by a new **Dashboard → Recovery strip**
  toggle (`state.dashboard.recovery`, default on) and self-hides without history. `test/app.spec.mjs` (chips render,
  gated by history + the toggle).
- **Images & animated GIFs in reference media (feat 269):** the media system (feat 75) now accepts **images and GIFs**
  alongside embeddable videos. `parseMediaUrl` detects direct files (`.gif/.png/.jpe?g/.webp/.avif/.bmp`, a `?format=`
  hint) and **giphy** share/embed links (→ the direct `media.giphy.com/.../giphy.gif`), returning `platform:'image'|'gif'`
  with an `img` field (the displayable URL; `watchUrl`/`url` keep the original link for "Open original" + sheet
  round-trip). New helpers `isImageMedia` / `mediaImg` / `mediaPlayable`. Every surface renders them inline via `<img>`
  instead of an iframe: the **carousel** (contained, natural aspect), the **gallery** (the image is its own thumbnail; a
  GIF animates; IMG/GIF badge), the **manage list** + **bulk wizard** (a preview that mounts an `<img>`, "image"/"gif"
  badge, counted as displayable not link-only). The **media sheet** round-trips with no change (URL → `parseMediaUrl`
  re-classifies); the exercise-screen button reads "🖼 View image/GIF". `test/app.spec.mjs` (image/gif/giphy/format
  detection + helpers).
- **Inline trend peek in the log sheet (feat 270):** `renderTrendPeek(varUuid, subUuid)` shows a glanceable **e1RM
  sparkline** for the exercise you're logging, right under the media/Trends row — so you can read the trajectory
  without leaving for the Trends page. RPE-aware (`sessionBestE1RM` over `getHistoryByKey`, last ~12 sessions
  chronological), with `<latest> e1RM · best <best> · ±%` and an up/down/flat colour; tapping opens the full focused
  Trends (`openTrendsFor`). Self-hides with fewer than 2 prior sessions for the lift. `test/app.spec.mjs` (sparkline +
  stats present, up-trend on climbing e1RM, hidden with one session).
- **Anatomy chart as a media owner (feat 271):** bridges the feat-118 detailed anatomy chart to the feat-269 image
  media system, so a labelled chart imports the same way as exercise clips. A reserved key `ANATOMY_MEDIA_KEY =
  'anatomy-chart'` is a first-class media owner: `mediaOwnerInfo`/`mediaTitleFor` name it "Anatomy Chart" (so it shows
  in the **gallery**), `resolveExerciseKey` accepts it by id or by the title "anatomy"/"anatomy chart" (so **JSON/sheet
  import** can target it), and `buildMediaSheet` lists it at the top (`{mid: anatomy-chart}`) so the Claude-fillable
  sheet round-trips it. The chart's Detailed View now sources its image from `anatomyImageSrc()` = the uploaded
  IndexedDB file **or** a media-attached image URL (upload wins), and the toolbar gains a **📥 Import URL** button
  (`promptDialog` → `addExerciseMedia(ANATOMY_MEDIA_KEY, …)`, image-only). Fulfils part of the ONHOLD #49
  externally-attached-chart idea via the existing media plumbing. `test/app.spec.mjs` (import-by-id/title, attach,
  display source, gallery owner, sheet round-trip).
- **Sync-on-workout-end + per-device AI-ready auto-export (feat 272):** two wrap-up automations fired from
  `finalizeEndWorkout`. **(1) Cloud sync on end** — `state.cloudSync.syncOnEnd` (default on, device-local) does an
  immediate `cloudPushNow()` when a workout ends, guaranteeing the session is pushed even if you close the app before
  the 1.2 s debounced auto-sync fires; a toggle sits in the connected Cloud Sync card. **(2) AI brief export** —
  writes the **Claude-ready digest** (`buildClaudeDigest`, feat 171) into a chosen folder so a desktop can drop the
  latest brief into e.g. a Claude cowork folder for a morning strength-progress analysis. **Device-local by design**:
  the readwrite folder handle lives in IndexedDB (`aiExportDir`) and the config (`state.aiExport`
  `{enabled,onWorkoutEnd,daily,scope,filename,lastWriteDay}`) is preserved-on-merge (in `SETTINGS_KEYS`), so only the
  device you set up exports. Triggers: **on workout end** and **once per calendar day** (on load + on tab refocus,
  guarded by `lastWriteDay`). Mirrors the bio-auto-load handle plumbing (`bioIdbGet/Set`, permission query/request)
  but with a `createWritable()` write. Scope picker (30 days / month / all) feeds `selectSessionsForExport`. Settings
  UI is in the Data Management page under the File-System-Access gate. `test/app.spec.mjs` (defaults, scope labels,
  no-op without a folder, and a mock-handle folder write of the digest).
- **New movement disciplines + more plans & themed splits (feat 273):** four whole **disciplines** added via the
  runtime `EXTRA_FAMILIES` injection (so they land in both the tracker and the reference, like neck/jaw/climbing):
  **Pilates Mat** (`pilates-mat`, `mega:'core'` → counts as core volume; `MUSCLE_CONTRIB` added; the Hundred,
  roll-up, series-of-five, teaser, swan, saw, side-plank hold), **Tai Chi** (`tai-chi`, `mega:'mobility'`; standing-post
  and horse-stance **holds** become time-mode via the "hold" keyword, plus cloud hands, brush knee, grasp-sparrow's-tail,
  golden-rooster balance), **Systema** (`systema`, `mega:'mobility'`; breathing push-ups/squats, breath-hold walk,
  rolling, tension–relaxation), and **Boxing & Bag Work** (`boxing-bag`, `mega:'cardio'` → logs through the cardio form;
  heavy bag, shadow boxing, speed/double-end bag, boxer's jump rope, mitt work, combinations). All `mega::sub` combos
  map through `BP_MAP`. **11 new seed plans** (Pilates Core Flow, Tai Chi Morning Flow, Systema Breath & Movement,
  Mind-Body Flow, Heavy Bag Conditioning, Fighter's Circuit, plus strength variety — Powerbuilding Upper, Posterior
  Chain, Athletic Full Body, Chest & Arms, Back & Biceps) append via the additive `seededPlanIds` ledger, and **5 new
  themed splits** (Way of the Dragon, The Crane & The Tiger, The Shaolin Path, The Contender, The Shield-Bearer) whose
  "Core" slots can surface the new core/conditioning plans. `test/coaching.spec.mjs` (families inject + classify, holds
  are timed, boxing routes to cardio, every new plan step resolves, 11 plans + 5 splits present).
- **Study read/unread + listen-as-podcast (feat 274):** the **Glossary** (the Study area's entry list) gains per-entry
  **read/unread** tracking and a **"🎧 Listen"** mode that reads the whole unread pile as a continuous, conversational
  podcast. State is `state.glossaryRead = { term: { at, src } }` (in `SETTINGS_KEYS`, so progress syncs across devices);
  the read flag records the **date** and whether it was set **manually** (a tap) or **earned by listening** to the whole
  entry (`src:'manual'|'listen'`). The glossary panel gets a sticky study toolbar — unread count, an All/Unread/Read
  filter, a Listen button, a logical↔shuffle order toggle, and Mark-all — and every entry shows a ✓/○ toggle plus a
  "🎧 listened / ✓ read · <date>" badge. The player (`startGlossPodcast` → a segment state machine: intro · entries ·
  outro) speaks via the existing coach voice (`coachify`); `_speechClean` expands acronyms and symbols (×→"by", %→
  "percent", "1RM"→"one-rep max", ranges→"6 to 12") and `glossNarration` adds varied openers + category transitions so
  it's a coach talking, not a table read. A **generation counter** makes a *skip* never mis-mark the skipped entry, and
  natural utterance-end is what marks an entry read (`src:'listen'`); a periodic `resume()` defeats Chrome's long-speech
  cutoff, and the other speakers (tips/annunciations) yield while the podcast plays. A fixed bottom **player bar**
  (⏸/⏭/⏹, now-playing, n/m) drives it. Logical order = category then term; shuffle = Fisher–Yates. `test/app.spec.mjs`
  (read state + symbol-free narration; a mock-speech drive proving full-listen marks read and skip does not).
- **Study generalized to Advice + Guides, resume & daily nudge (feat 275):** lifts feat 274 from glossary-only to the
  whole Study area. Read-state is now **unified + namespaced**: `state.studyRead = { 'type:id': {at,src} }`
  (`glossary:<term>` · `advice:<coach-id>` · `guide:<gid>`), with the feat-274 `glossaryRead` migrated in once and the
  glossary helpers kept as thin wrappers. The podcast engine became **content-agnostic** (segments carry a `readKey` +
  `label`; a natural utterance-end marks that key read). **Advice** (the `COACHING` topics) gains per-card read toggles,
  a "🎧 Listen to unread" study bar, and `adviceNarration` (blurb + sections, tags stripped). **Guides** get
  read-on-open + a manual toggle + a "🎧 Listen" button in the reader that speaks the guide text (`guideText` strips the
  template HTML; `_chunkText` splits it into sentence groups so only the final chunk marks it read). **Resume**:
  stopping persists the in-progress entry (`state.studyPod.resumeKey`); the next listen rotates the queue to lead with
  it. **Daily nudge**: a once-a-day "you have N unread study items" toast (`studyDailyNudge`, gated by `state.studyNudge`,
  skipped if you already listened today) plus an unread-count **badge** on the Study/Glossary/Advice nav-menu items
  (`renderMenu` + `refreshStudyBadge`). `studyUnreadTotal` sums all three surfaces. `test/app.spec.mjs` (advice/guide
  read-state + counts, tag-stripped narration, once-a-day nudge, resume rotation).
- **Read-only plan view (feat 276):** the Plan Creator list gains a **👁 View** action (beside Use/Edit/Del) that opens
  the editor in a **read-only mode** — the exact same layout and data, but every input is `disabled` and every mutating
  control (Commit, Revert, author, step add/move/delete, +exercise, option ✕, add-step, media add/remove) is hidden, so
  the **Commit button can't be accidentally pressed**. A `_plansViewMode` flag drives it: `renderPlanEditor` wraps the
  body in `.plan-ro-wrap` (CSS hides the mutators) under a "👁 Read-only view" banner with an **✎ Edit** switch;
  `bindPlanEditor` binds only Back / History / media-preview / the Edit toggle then early-returns with inputs frozen.
  History stays browsable (read-only). `openPlanView(id)` deep-links to it. `test/app.spec.mjs` (same data, inputs
  disabled, commit/add-step hidden, ✎ Edit unlocks).
- **Plan "siblings" (feat 277):** the plan editor/view shows a **🔀 Sibling plans** section — other plans whose steps
  hold the **same exercises in the same order** (ignoring set counts / intensity / load / notes), i.e. volume/intensity
  variants of the same template. `planSignature` is the per-step sorted exercise-id list in step order; `planSiblings`
  finds matches. Each sibling is **colour-coded by relative effort** (`planEffort = total sets × intensity`, mapped to
  green/amber/red across the group's min–max via `siblingEffortClass`) with a ▲ harder / ▼ easier / ≈ same label vs the
  current plan, sorted lightest-first. Tapping a sibling opens it in the current mode (view stays read-only). Shown in
  both the editor and the feat-276 read-only view. `test/app.spec.mjs` (signature match, sibling sets, effort scaling +
  colour classes).
- **Exercise log renders on the tab, not a slide-in (feat 278):** the Log-Sets surface (`#trk-modal`) used to animate
  **up from the bottom** like a sheet even though it fills the Exercise tab — a leftover sheet transition. It now sits
  in place directly under the topbar (`top: var(--topbar-h); transition: none`), so opening the Exercise tab shows the
  set-entry content **immediately, on the tab**, with no slide. No behavioural change to the form itself.
- **On-screen numpad commits on Next/Done, not mid-keystroke (feat 279):** typing on the OSK used to write each
  keystroke straight into the set field (live), so a half-typed value (e.g. "9" before "90") momentarily *was* the
  field. The numpad now buffers: `numpadHandleKey` only updates `np.buf` + the `.np-display`, and the value is
  **flushed into the field once** via `_numpadFlush(np)` — invoked by **Next** (`numpadNext`), **Done** (`closeNumpad`),
  and `saveSets` (so an open buffer isn't lost on save). Calculator mode flushes through `finalizeCalc`. The field no
  longer changes until you commit. `test/numpad.spec.mjs` (buffer not committed before Done; committed after).
- **A set counts toward exactly ONE plan step (feat 281):** plan progress matched sets to steps **independently per
  step**, so a set whose variation satisfied several steps (e.g. the three `row` steps in *Pull Marathon*) was counted
  toward **every** matching step — doing the first row step wrongly completed the later ones. New `planStepAllocation`
  distributes a session's sets **uniquely**: steps are filled to target **in plan order** (so the earlier duplicate
  completes first via `_allocSetsToSteps`, least-shared set first to avoid starving a step), and any **surplus** beyond
  every target ("extra work") attaches to the **last** step it matches. `stepStatus` reads `logged`/`saved` from this
  allocation (legacy per-step counters kept only as a plan-less fallback); the step HUD bar, picker chips, log-sets
  banner, `setPositionInfo` and ETA all route through it. Single-entry memo keyed on session+plan+set fingerprint.
  `test/dupsteps.spec.mjs` (3 row sets complete only step 1; 9 sets give each step exactly 3; surplus lands on the last;
  every set allocated exactly once).
- **Limelight for under-used movements (feat 280):** a coverage audit (`_mvOpt` usage across SEED_PLANS) found
  movements with **zero** plan appearances — **decline bench press, front raise, gymnastics core holds** — and several
  with only one (pullover, rotator cuff, Olympic lifts, strongman, medicine ball, grip). Three master-crafted plans now
  feature them: **Complete Chest** (flat→incline→**decline** pressing, flyes/dips and a **pullover**), **Delt Sculpt**
  (overhead press, **front raises**, lateral + rear raises, traps, **rotator-cuff** balance) and **Power Athlete**
  (**Olympic lifts**, **medicine-ball** ballistics, **strongman** loading, **gymnastics-core** holds, **grip** finisher).
  They append to SEED_PLANS (tranche 12) and self-seed via the additive `seededPlanIds` ledger. Also fixed three
  **pre-existing duplicate display names** from the feat-273 tranche so the library no longer shows two of each:
  *Posterior Chain → Posterior Chain Power*, *Athletic Full Body → Athletic Strength*, *Back & Biceps → Back & Biceps
  Builder* (ids unchanged, so existing users' seeded plans are untouched; only fresh seeds get the clean names).
  `test/limelight.spec.mjs` (new plans seed; every step satisfiable; the once-starved movements now have ≥1 step; the
  whole catalogue is free of duplicate ids **and** names).
- **Splits longer than a week — hybrid scheduling (feat 282):** the planner's day selector was mislabelled "Days /
  week" and capped at 7. It's now **"Days in the split"** (a week always has 7 days; a split's rotation needn't) and
  goes up to **28**. Scheduling is **hybrid**: a split of **≤7 days** still saves as the familiar weekday program
  (`week[7]`, JS day-of-week — unchanged); a split of **>7 days** saves as a **rotating N-day cycle** anchored to a
  start date — `{mode:'rotation', splitLen, start, rotation[N]}` — where *today's* session is computed by rotation
  (`rotationDayIndex`), so a 9-day split repeats from Day 1 every 9 days regardless of weekday. Both modes resolve a
  date → planId through one helper (`scheduledPlanIdForDate`), so `programToday`, `programNextUp`, `programWeekAdherence`
  and the streak all work for either without branching. `buildProgramFromSplit` gained a `splitLen` arg and spreads the
  sessions evenly across the cycle (`_spreadIndices`); the program card renders a **Day 1…N agenda** (tap to reassign,
  `cycleProgramRotDay`) for rotations and the Mon–Sun agenda for weeks. Coverage math scales a long split's volume by
  `7/days` so "sets/week" stays honest. Old weekday programs are untouched (normalize accepts both shapes).
  `test/splitlength.spec.mjs` (rotation build, date rotation + wrap both directions, slot cycling, normalize
  validation, planner saves a rotation + Day 1…N agenda, the selector exposes lengths up to 28).
- **Split Planner — collapsible sections + searchable themed splits + many more (feat 283):** with the day range now
  reaching 28 the themed-split list grew, so every Split Planner card is now **collapsible** (`.sp-sec` + a
  `data-sp-coll` header chevron; state in `state.spUI.collapse`, persisted via SETTINGS_KEYS). **Themed splits default
  collapsed** (the other sections expand); the section also gains a **🔎 text search** (client-side, hides non-matching
  chips without a re-render so typing keeps focus) and a **length filter** (All / ≤1 wk / 8–14d / 15–28d, in
  `state.spUI.themeFilter`). THEMED_SPLITS expanded from 11 to **27** — each now carries its own `days` (rotation
  length) via `themeDays`, and the new entries span **8–28 days** (Eight-Day Engine → The Lunar Cycle / Monthlong
  Odyssey), so picking a long theme sets the split length and saves a **rotating cycle** (feat 282). Coy, non-infringing
  names continue the feat-255 style; the recommender still fills every slot from your own library. `test/
  splitplannerui.spec.mjs` (≥25 themes with valid `days`≤28, long theme → rotation, collapse defaults + persistence,
  search hides-not-removes, length-filter bucket). `test/splitplanner.spec.mjs` updated: a theme may now span up to 28
  slots/days.
- **Live HUD lingered after a workout ended (feat 287):** the ⏱ workout-elapsed stat (by the brand) and the rest-timer
  bar could keep showing after a workout was ended or discarded. Two causes: the **rest bar** computed its idle "since
  last set" strip from *any* past set's timestamp (`lastExerciseEndedMs` scans all sessions), so it kept showing with
  no active workout; and the **elapsed stat** only refreshed on the next 1 s rest tick, so it flashed for up to a
  second after End. Fix: `refreshRestBar` now returns early (hiding the bar + clearing its body classes) whenever
  `getActiveSession()` is null — the bar belongs to an in-progress workout only — and `finalizeEndWorkout` /
  `discardActiveWorkout` call `refreshTopbarLive()` (and `refreshRestBar()`) immediately so both clear the instant the
  workout ends. `test/endtimer.spec.mjs` (rest bar + elapsed visible mid-workout, both gone the instant it ends and on
  later ticks; the bar stays hidden with no active session despite past logged sets).
- **Time-mode sets read "Time" and accept hh:mm:ss (feat 288):** timed holds (planks / dead hangs / wall sits / L-sits)
  record a DURATION, but the set table's column header was hard-coded **"REPS"**. The header now derives from
  `exMode().wLabel`/`rLabel`, so timed sets read **"TIME"** (and carries read "DISTANCE"). The value can be **entered
  as raw seconds ("90") OR as a clock string ("1:30", "1:05:05")** and is stored as total seconds: `parseTimeToSeconds`
  normalizes any form (raw / mm:ss / h:mm:ss / leading-or-trailing colon), `formatSecondsClock` renders it back as
  m:ss / h:mm:ss for the field. The native input becomes a text field in time mode (so a colon can be typed), and the
  on-screen numpad swaps its "." key for a **":"** key (no leading/double colon, max two — h:m:s; colons don't count
  toward the 7-digit cap). `commitSetField` parses time for the time-mode reps field; `openNumpad` seeds the buffer in
  clock form so editing reads naturally. The feat-257 hold timer still logs straight into it. `test/timeentry.spec.mjs`
  (parse/format round-trip, "TIME" header, commit accepts both forms, numpad ":" buffer); `test/holdtimer.spec.mjs`
  updated for the new label + clock display.
- **Settings sections default collapsed + remembered everywhere (feat 289):** the per-section collapse state already
  persisted in `state.settingsCollapse`, but (a) sections defaulted to *expanded* and (b) the Settings sub-pages
  (Profile / Cosmetic / Preferences) force-**expanded** every section on projection (`_relocateSettingsPage` did
  `classList.remove('collapsed')`), so the memory never showed on the actual screen. Now every section **defaults
  collapsed** and an explicit expand is remembered: the store reads "collapsed unless the value is exactly `false`"
  (a user-expanded section), applied in `decorateSettingsSections`, `applySettingsFilter`, **and**
  `_relocateSettingsPage` (which now honours the state instead of clearing it). The moved section header keeps its
  bound toggle, so expanding/collapsing on a Settings page persists and survives leaving + returning. `test/
  settingscollapse.spec.mjs` (all collapsed by default, expand persists across navigation, re-collapse persists too).
- **Weekly Summary digest (feat 284):** the Reflect review pages (Log / History / Trends / Volume …) hold a lot of
  detail, so a new **Reflect › Summary** page (📋) distils each **complete** calendar week (Mon–Sun) into a few
  **highlights** (🌟) and **lowlights** (⚠️). The current, in-progress week is intentionally skipped. `weekSummary(off)`
  aggregates a week's sessions (sets, total volume, top lift by e1RM, best session score, most-trained split) and
  compares to the prior week (volume ±%, session count, a split trained last week but dropped) plus program adherence
  (hit-all / missed) when a program exists; `summaryWeeks(max)` returns the complete weeks within the user's training
  history, most-recent-first (capped at 12). The page renders one compact card per week with green/amber bullet lists;
  an empty week within the span shows a single "no training" lowlight. Pure over `state.sessions` + existing helpers
  (`startOfWeek`, `estimated1RMSet`, `programWeekAdherence`). `test/summary.spec.mjs` (skips current week, most-recent
  first, highlight content + week-over-week deltas, page renders cards, rest-week lowlight).
- **Mandatory branding + synced-account identity (feat 290):** the top branding is now **always shown** (the feat-170
  hide toggle is retired and `state.hideBranding` is force-normalized off) so the layout is consistent. A new top-bar
  **identity** chip (`#app-identity`, pinned left, mirrors the live HR/elapsed on the right) shows the **current profile
  name** and, when cloud-synced, the **account avatar**. Cloud connect now requests Google's non-sensitive
  `openid`+`userinfo.profile` scopes and, best-effort, fetches `userinfo` into `state.cloudSync.account =
  {name,email,picture}` (`cloudRefreshAccount`, wrapped so a denied/absent profile scope just means no avatar). An
  active cloud account **force-locks the profile name** to the account name: `effectiveProfileName()` returns it, the
  Profile name input is **disabled** with a 🔒 note, and the Data sync card shows the avatar + name + email. Helpers:
  `cloudAccount/Name/Pic`, `profileNameLocked`, `effectiveProfileName`, `refreshIdentity` (called from `applyBranding`).
  The same `account` shape will light up Dropbox/OneDrive once those flows surface a profile endpoint. `test/
  identity.spec.mjs` (no-cloud uses manual name; synced account locks name + supplies avatar; top-bar render; Profile
  input disabled + lock note; Data card shows account). `branding.spec` / `settingspages.spec` / `navtopbar.spec`
  updated: branding is mandatory and the hide toggle is gone.
- **Timed-hold "Ready · Set · Go" count cue (feat 291):** an opt-in voice cue for holds & hangs. On a timed set's
  start the coach voice says **"Ready… Set… Go"** (fixed lead-in: 0 s / 0.9 s / 1.8 s) and the **set timer (`wTs`)
  only starts on "Go"** — `commitSetField`'s weight path defers the timestamp and runs `startHoldCue(i)` instead of
  stamping immediately. From "Go" it **counts the seconds aloud** (1, 2, 3…) on a `setInterval`, at a **configurable**
  step (`state.holdCue = {enabled, every}`; every=1 → every second, every=5 → 5,10,15…). While active it **overrides**
  the metronome / Mantranome (`metroTick` early-returns) and the rest cues (`restCueTick`), via `holdCueActive()`. The
  cue cancels when the set completes (reps/seconds land), the weight is cleared before "Go", or the log is cleared.
  Config lives in **Settings › Metronome** (toggle + interval). Reuses the feat-257 live hold timer (which keys off
  `wTs`, so it appears on "Go") and the feat-206 `annunce` speaker. `test/holdcue.spec.mjs` (cfg defaults/clamp,
  deferred-then-stamped `wTs` on "Go", abort on weight-clear, completion cancels, metronome suppression, settings UI).
- **Fitness Focus & Archetype (feat 292):** a new **Reflect › Fitness Focus** page (🎯) gives a descriptive,
  personality-type read of *how* you train — **not** a score or judgment (grades/progress already live on
  Achievements & Trends). Each logged exercise is classified into one of six **athletic dimensions** (Max Strength,
  Hypertrophy, Strength-Endurance, Power & Agility, Endurance, Flexibility & Mobility) by its family taxonomy
  (`mega`/keywords), its tracking mode (holds/carries → strength-endurance; cardio → endurance) and — for plain
  resistance — its **rep range** (≤5 strength · 6–12 hypertrophy · ≥13 strength-endurance). `fitnessFocus` tallies the
  last ~16 weeks (broadening to all-time if thin) into a normalized profile; `fitnessArchetype` cosine-matches it to
  the nearest of **16 archetypes** (Powerlifter, Bodybuilder, Powerbuilder, Olympic Weightlifter, Strongman, CrossFit
  Athlete, Hybrid Athlete, Endurance Athlete, Tactical, Calisthenics, Mobility Specialist, Yoga-Runner, Martial Artist,
  Explosive Athlete, All-Rounder, Movement Athlete), with a secondary when close. The page shows the archetype headline
  + blurb, a 6-axis **radar** of the profile shape, and per-dimension bars (% + the top exercise feeding each). Gated
  behind `FOCUS_MIN_SETS`(30)/`FOCUS_MIN_SESSIONS`(5) with a progress bar until there's enough data; a single-focus
  athlete (e.g. a pure powerlifter, all low-rep strength) still qualifies. `test/archetype.spec.mjs` (classification by
  mode/rep-range, the data gate, cosine archetype matching for strength/endurance/flex/balanced profiles, page render).
- **Full-body "monster" plans (feat 293):** six big, demanding, train-it-all-in-one-sitting seed plans (SEED_PLANS
  tranche 13) — **The Full-Body Behemoth, Total-Body Annihilation, The Iron Decathlon, Strongman's Full-Body Gauntlet,
  Hybrid Beast (Full Body)** and **The Two-Hour Full-Body Crucible** — each ≥8 steps and ≥30 sets, opening with heavy
  compounds then sweeping every pattern (squat · hinge · push · pull · carry · core, plus strongman/Olympic/plyo
  flavours on the hybrid ones). They self-seed via the additive `seededPlanIds` ledger. Four classify as **Full Body**;
  the strongman & hybrid ones legitimately read as **Mixed** (they blend strength + conditioning + odd implements).
  `test/fullbodyplans.spec.mjs` (seed, every step satisfiable, monster size, category, unique ids/names catalogue-wide).
- **Purge all non-embeddable media (feat 294):** the Media Wizard toolbar gains a **🗑 Purge link-only (N)** button
  (shown only when `N > 0`) that, after a confirm, removes every **non-embeddable** clip across all exercises — pure
  external links with no inline preview (no `embedUrl` and not an image). `purgeNonEmbeddableMedia` filters each
  `state.exerciseMedia[key]` to `mediaPlayable(m)` (so embeddable videos **and** images are always kept) and drops any
  emptied key; `countNonEmbeddableMedia` powers the button label. Read-only-guarded, save-on-change.
  `test/mediapurge.spec.mjs` (purge keeps embeds/images, removes link-only, drops emptied keys; toolbar button appears
  only with link-only media, carrying the count).
- **HIIT Blocks — coach-driven interval timer (feat 295):** a new **Execute › HIIT Blocks** page (⏱️) of preset,
  coach-driven interval workouts — a fixed series of **timed work + rest** the engine auto-runs while the voice urges
  you through it. `hiitFlatten` expands a block (`{prep, work, rest, rounds, exercises[]}`) into a flat step list —
  `prep`, then `(work, rest)` per round (rotating the exercises, no rest after the last round). The runtime (`_hiit`)
  drives a 200 ms tick that counts down each step, **announces** work/rest transitions (`annunce`) with last-3-second
  countdown beeps, and auto-advances; `_hiitAdvance` logs each completed work interval's seconds. A **full-screen
  runner overlay** (`#hiit-runner`, work=green / rest=blue / prep=amber) shows the big timer, current exercise, round
  X/N, and Skip / **Pause** / Stop. **Pausing is recorded** — `pauseCount` + accumulated `pausedMs` — and surfaced live
  and in the saved summary. On finish/stop, `hiitFinalize` logs to the active-or-new session: per-exercise **time sets**
  (seconds, `hiit:true`) plus a **`session.hiitBlocks`** entry `{name, work, rest, rounds, pausedSec, pauses,
  completed, at}`. Six presets cover **Tabata** (classic + mixed), **battle-rope intervals**, **bodyweight 30/30**,
  **sprint intervals** and an **AMRAP** burner — all time-based conditioning movements. `test/hiit.spec.mjs` (flatten
  shape + rotation, preset validity, full walk → session log, pause accounting recorded, launcher + runner open/close).
- **Coach personalities (feat 296):** the spoken coach is now a selectable **persona** — a voice profile **and** a
  phrasing flavour — beyond the old neutral/gruff pair. `COACH_PERSONAS` ships seven: **Neutral** (the device voice,
  untouched), **Gruff Coach** (the deep default), **Hype Coach**, **Zen Coach**, **Drill Sergeant**, **The Analyst**
  and **Hype Buddy**. Each carries `pitch`/`rate` (applied in `coachify`) and a `flavor` map that reshapes the key cues
  via `coachPhrase(kind, base, ctx)` — e.g. the Sergeant shouts (`'Last set'` → `'LAST SET, MOVE!'`), Hype hypes, Zen
  breathes — wired through set start/end (`annunceSetStart/End`), HIIT work/rest/prep (`hiitCueStep`) and the hold-cue
  "go". `ttsVoice` stays the master voice toggle (`'system'` = untouched, honouring the legacy contract + explicit
  voiceURI overrides); the **Settings persona picker** sets `state.coachPersona` and keeps `ttsVoice` in sync
  (neutral → `system`, else → `auto`), then previews the persona's sample line. `state.coachPersona` is persisted and
  migrates from the old toggle. The registry is declared before `loadState()` so `normalizeState` reads it without a
  temporal-dead-zone error. `test/coachpersona.spec.mjs` (registry shape, per-persona pitch/rate, per-persona phrasing,
  picker persist + voice-sync, legacy migration); `coachvoice.spec` updated for the picker.
- **Per-coach TTS voice (feat 297):** each persona now has its **own** TTS voice with a **sensible auto-default**.
  `state.coachVoices` maps `personaId → 'auto' | 'system' | voiceURI`; `coachVoiceFor(persona)` resolves it ('system' →
  device default, a voiceURI → that voice if present-on-device else fall back to auto). The **auto** pick is
  persona-aware: `pickCoachVoiceFor` scores `getVoices()` against the persona's **`vbias`** (e.g. Gruff/Sergeant favour
  a deep male voice, Zen leans softer/female, the Analyst a clear UK voice), so every coach starts on a fitting voice.
  The Settings persona block gains a **per-coach voice `<select>`** (Auto-for-this-coach / System default / every device
  voice, EN-first, UK/US tagged) for the *active* persona; choosing one persists to `state.coachVoices[id]` and previews
  it in that voice. Neutral shows no picker (it uses the device default). The `onvoiceschanged` handler re-renders the
  open drawer so the list fills once the OS reports its voices, and a legacy explicit `ttsVoice` URI migrates into the
  active coach. `coachVoice()`/`pickCoachVoice()` stay as active-persona wrappers (back-compat). `test/
  coachpersona.spec.mjs` (per-persona auto-pick differs by bias, explicit + system per-coach choices win, the settings
  voice picker renders + persists, neutral has none); `coachvoice.spec` updated to the per-coach override.
- **Plans for neglected movement areas (feat 298):** a fresh per-family coverage audit (count of SEED_PLAN steps
  referencing each family) found loggable movements **no plan touched** — Roman chair, CrossFit moves, TRX,
  specialty bars, pin lifts, mace/club & specialty implements, cable attachments — plus the lower-leg / joint prehab
  set used only once (tibialis, ATG knees-over-toes, adductor, neck). Seven new SEED_PLANS (tranche 14) feature them:
  **Lower-Back & Core Fortress** (Roman chair), **Functional Throwdown** (CrossFit moves), **Suspension Total Body
  (TRX)**, **Specialty Bar Power** (specialty bars + pin lifts), **Mace & Club Flow** (mace/club + implements),
  **Bulletproof Joints & Lower Leg** (tibialis/ATG/adductor/neck) and **Cable Sculpt Circuit** (cable attachments).
  Every step was verified to resolve to a qualifying variation; they self-seed via the additive `seededPlanIds`
  ledger. `test/neglected.spec.mjs` (seed, every step satisfiable, the once-zero families now have ≥1 step, catalogue
  still free of duplicate ids/names).
- **Composite "Today's Readiness" score (feat 299):** the capstone over the feat-261..264 trio — one **0..100**
  headline that answers "push, hold, or back off today?" by folding the three signals into a single card atop the
  **Volume** tab (above the per-group breakdown). `compositeRecovery` is the **load-weighted** mean of feat-262
  group readiness over groups trained in the last ~10 days (weighting by each group's own most-recent load anchors
  it to the lifts you actually train, and returns `null` when there's no recent signal); `rpeTrend` compares the
  mean session-RPE of the 3 most-recent RPE-tagged sessions vs the prior up-to-5 (positive = sessions feeling
  harder; `null` unless RPE logging is on, feat 261, with ≥4 tagged sessions); `findPlateaus().length` (feat
  263/264) counts currently-stalled lifts. `trainingReadiness` starts from `recovery×100`, docks **−6 per stalled
  lift** (capped at 4) and up to **−15** for a rising RPE trend, then bands the result: **≥80 Primed · ≥60 Ready ·
  ≥40 Ease off · else Back off**. The action line is **reactive** (unlike the scheduled mesocycle deload, feat
  232): when low recovery is corroborated by **≥2 stalled lifts** it escalates to "take a **deload week** (~−10%
  load & volume)" — the classic unplanned-overreaching signal. Pure compute over the log (stores nothing new, same
  spirit as feat 262); hidden until ≥3 sessions + a recent recovery signal. `renderReadinessCard` shows the score,
  status pill and the factor chips (Recovery % · N stalled · Effort ↑/→/↓). `test/readiness.spec.mjs` (null on thin
  history, rested→Primed/Ready, thrashed→deload band, composite null when nothing recent, RPE-trend rising/off/sparse).
- **Add-set keeps the new row in view (feat 300):** appending a set on the log-sets sheet left the new row
  hidden, because two scroll layers stack — the sets list is an inner box (`#trk-sets-container`,
  `max-height:40vh`, own `overflow-y`) and the modal below it has a `position:sticky` footer. `revealLastSetRow()`
  (called from `addSetRow`, `copyWeightToNextSet`, `duplicateLastSet`) first scrolls the inner list to its
  bottom to surface the newest row, then — only if that row still sits behind/below the sticky footer at the
  modal level — nudges the modal just enough to clear it (minimal, `behavior:'smooth'`). `test/setaddscroll.spec.mjs`
  (after appending the 41st row to an overflowing list, the last `.set-row` ends fully above the footer and on-screen).
- **Hack squat counts for a squat plan step (feat 301):** clarifying feat 253 — a hack squat should *satisfy a
  squat step in a normal plan*, even though it must NOT inflate the BARBELL squat *achievement*. The two are
  separate mechanisms: the achievement exclusion is a name regex (`exclude:/hack|…/`, unchanged), while plan-step
  matching is family-based. Hack squats live in the **leg-press** family, so a `_mvOpt('squat')` step didn't accept
  them. Fixed by the additive secondary-parent cross-listing (feat 167): `SECONDARY_PARENTS_EXTRA` now maps the six
  hack-squat variants (Hack Squat / Machine / Reverse + the three extra foot-placement/sissy seeds) → `['squat']`,
  so `optionMatchesVar`/`stepQualifyingVarSet` accept them and the squat-step picker offers them as cross-links —
  while leg-press stays their primary. The `SECONDARY_PARENTS_EXTRA` application moved out of
  `reconcileVariationParents()` into `applyExtraSecondaryParents()`, called **after** `applyExtraVariations()` so the
  extra-injected (`b1a1…`) hack squats are in `VAR_INDEX` in time to be cross-listed. `test/hacksquat.spec.mjs`
  (satisfies squat + still matches leg-press; extra foot-placement variant cross-listed; achievement still excludes).
- **Life Fitness arm machines (feat 302):** added the **Preacher Curl Machine (Life Fitness)** and **Triceps
  Extension Machine (Life Fitness)** the user couldn't find. Both go in via `EXTRA_VARIATIONS` (feat 17/18), so a
  single entry each lands in **both** the loggable `FAMILIES` (picker/tracking, via `applyExtraVariations`) and the
  reference `exercises` docs (via `injectExtraIntoReference`) — attached to the existing **Bicep Curl** /
  **Tricep Extension** families with full cue/setup/movement/mistakes/programming/tip. `test/lifefitness.spec.mjs`
  (loggable in the right family + standard mode, present in reference docs, findable by "life fitness"/"preacher" search).
- **Auto-pick coach per workout (feat 303):** a new **Settings → Coach personality → Auto-pick** mode
  (`state.coachAuto` ∈ `off`|`vibe`|`random`) that overrides the chosen persona (feat 296) at each workout start.
  **Vibe** classifies the active plan and matches a coach (`workoutVibePersona`: HIIT/conditioning→Hype,
  mobility/recovery→Zen, heavy/power→Drill Sergeant, hypertrophy→Analyst, easy→Hype Buddy, else Gruff); **Random**
  re-rolls a flavored (non-system) coach every workout. The pick is computed in `startWorkout` (`pickWorkoutCoachPersona`)
  and stored on the session (`session.coach`, survives reload). A new `effectiveCoachPersonaId()` returns the active
  workout's coach when auto is on (else the chosen persona), and `activeCoachPersona()` now routes through it — so all
  spoken cues (annunce / Mantranome / tips / HIIT) and the per-coach voice (feat 297) follow the auto pick. `coachify`
  was decoupled from the legacy `state.ttsVoice` and now gates on the **effective** persona's `sys` flag (neutral =
  device voice untouched), which is behaviour-identical for the normal in-sync states but correct under auto override.
  `setCoachAuto` re-picks immediately if a workout is already running. `test/coachauto.spec.mjs` (mode coercion;
  session coach overrides the chosen persona; random is always flavored; vibe mapping; coachify gates on the effective
  persona). `coachvoice.spec` updated to drive the "untouched" case via the neutral persona (the source of truth).
- **Per-variation "podcast bite" (feat 304):** a 🎧 **Brief** button on the log-sets sheet plays a **30-60s** spoken
  rundown of *the specific variation* — its lore/family, setup, technique, and what makes it unique — **in the voice of
  the coach that best fits the movement**. `variationCoachPersona(uuid)` maps a movement to a persona
  (conditioning→Hype, mobility/recovery/core→Zen, heavy barbell compound→Drill Sergeant, machine/cable isolation→Analyst,
  bodyweight skill→Hype Buddy, else Gruff). `variationPodcast(uuid)` builds `{persona, title, segs}` from the compact
  FAMILIES data (cue/tip/best/family) plus the rich reference docs (`exVarDocs` — a lazy uuid→`exercises` index for the
  per-variation setup/movement/mistakes the FAMILIES blob omits), framed by a per-persona intro/outro (`_PERSONA_POD`).
  It plays through the **feat-274/275 podcast player** (the pause/skip/stop bar) with two additions: a per-podcast
  `persona` (`_podPlay` uses new `coachifyAs(u, personaId)` to apply *that* coach's voice instead of the active one) and
  a `kind:'variation'` guard so a brief never marks study terms read or disturbs the study resume point. `test/coachpodcast.spec.mjs`
  (persona mapping; tight on-topic brief ~30-60s; player driven with the right coach; coachifyAs is persona-specific; the Brief button renders).
- **Diamond Gym style plans (feat 305):** a SEED_PLANS **tranche 15** of six old-school hardcore powerbuilding
  sessions (requested): **Diamond Gym Chest & Back**, **Leg Blast**, **Delts & Arms**, **Powerbuilding — Upper**,
  **Powerbuilding — Lower**, and a **Heavy-Duty Full Body**. Each leads with a heavy barbell compound (`load:'heavy'`,
  intensity 4-5) then piles on back-off volume and accessories — the chalk-and-iron template. Additively seeded by the
  existing `seededPlanIds` ledger (new ids → appended for existing users; descriptive "Diamond Gym" naming covered by
  the trademark disclaimer). `test/diamond.spec.mjs` (all six seed, every step resolves to a qualifying variation, each
  opens heavy on a compound, no duplicate ids/names); the global `plancoverage` step-resolution check also covers them.
- **Constellation / tech-tree view (feat 306):** a new **Reflect → ✨ Constellation** page (`renderConstellationPage`)
  that maps **every** variation as a star. `constellationNodes()` lays them radially — **fundamentals at the core**
  (sorted by family `getImportance`), spiralling **outward to the obscure/advanced** (then by `getDifficulty`), one
  spiral arm per **mega** category (deterministic, index-based geometry into a 1000×1000 viewBox). Nodes are
  **colour-coded by mega** (`_MEGA_HUE`) and **brightness-coded by prowess** — `buildProwessMap()` does one pass over
  the log for per-variation {sessions, recency, best e1RM} and `prowessScore()` maps it to 0..1 fill-opacity (untrained
  = dim, strong/recent = bright; trained stars also get a halo). Rendered as a single responsive `<svg>` (faint
  per-mega arm polylines + a CORE hub + mega labels + legend) with mega **filter pills**. Tapping a star opens an info
  popup (`_constellationPopup`) — title, family, mega, **importance/difficulty badges** (reused from the reference),
  prowess line — with **📚 Full reference** (`openReferenceFor`, the feat-204 deep-link) and **🎧 Brief** (feat 304).
  `test/constellation.spec.mjs` (registered under Reflect; one node per visible variation, in-bounds, fundamentals
  nearer the core; prowess tracks logged history; SVG renders clickable nodes; the popup deep-links to reference).
- **Constellation pan / zoom + zoom-to-filter (feat 307):** the constellation is now navigable. A live SVG `viewBox`
  (`_constView`, kept square) is driven by `_attachConstPanZoom` — drag / one-finger to **pan**, wheel / pinch to
  **zoom** (anchored at the cursor/midpoint), clamped in-bounds by `_clampConstView` (`.cst-svg` is `touch-action:none`
  so a drag pans instead of scrolling the page). Picking a **mega filter pill zooms onto that area**: `_constBBoxView`
  computes a centered square that fully frames the filtered mega's nodes (capped at the canvas), and the page renders
  with that as the initial viewBox (the **All** pill resets to the full view). `test/constellation.spec.mjs` extended
  (full viewBox unfiltered; filtering zooms to a smaller square that frames every node of that mega; bbox/clamp helpers).
- **Constellation core = exploration stats (feat 308):** the centre no longer reads a static "CORE" — it now shows
  the user's **exploration**: a big count of **distinct variations logged at least once** out of the total visible, plus
  the **rate** of exploration. `constellationStats()` walks the log once for each variation's *first*-logged date (counting
  only uuids that resolve in `VAR_INDEX`), giving `{explored, total, pct, new30, new7, perWeek}`. The core renders three
  lines — `explored` · "of N explored" · a rate line (`+K new · 30d` when there's recent activity, else `~P/wk pace`,
  else a "tap a star to begin" nudge) — drawn on top of the nodes. `test/constellation.spec.mjs` (distinct count out of
  total, new-in-30d excludes older first-logs, non-zero pace, empty state; the core renders the count+rate and no "CORE").
- **Reflect quick-nav pills (feat 309):** an **optional** pill bar to hop between the Reflect pages, shown **only**
  in the Reflect area. `renderCurrentPage` injects `_injectReflectPills` at the top of `#trk-main` whenever the current
  page is a **Reflect leaf** (`def.parent === 'reflect'`) and the toggle is on — one pill per `PAGES.reflect.children`
  (Log · Summary · Focus · History · Trends · Volume · Achievements · Constellation · Replay · Progression), current
  highlighted, each → `navTo`. Gated by **Settings → Preferences → Reflect quick-nav pills** (`state.reflectPills`,
  default on, in SETTINGS_KEYS). `test/reflectpills.spec.mjs` (one pill per child + active on the current page; absent
  outside Reflect; a pill navigates; the setting hides them).
- **Weekly summary grade (feat 310):** every weekly summary now carries an overall **letter grade** on the same
  **S…D** scale as session scores (`gradeFor`). `weekSummary` computes `gradePoints` (0–100) from four weighted
  ingredients already aggregated for the week — **work done** (sessions, 45), **consistency / program adherence**
  (25), **progression vs last week** (±10% volume spans the band, 20), and **best-session quality** (10) — and returns
  `{grade, gradePoints}`. The Summary card shows a colour-coded badge (`_gradeHue`, S…D) in its header; rest weeks stay
  ungraded. `test/weekgrade.spec.mjs` (valid letter + points, busier/progressing weeks grade higher, rest weeks
  ungraded, the badge renders on a complete week). `summary.spec` seed made week-aligned so it's deterministic on any weekday.
- **Optional warm-up / cool-down blocks on plan start (feat 311):** a plan can now be **bookended** with a warm-up
  (prepended) and a cool-down / finisher (appended) when you start it. `WARMUP_BLOCK` (light mobility + activation) and
  `COOLDOWN_BLOCK` (a core finisher + static-stretch cool-down) are real movement steps (so the picker/HUD/tracking work),
  built from the `mobility-warmup` / `static-stretch` / `abs-dynamic` / `core-stability` families. `planUseForWorkout`
  stamps the active session with `session.bookends = {warmup, cooldown}` from the **plan defaults**, and `getActivePlan()`
  augments the plan's steps via `_withBookends` (warm-up steps first, then the plan, then cool-down) — tagged `bookend`
  and returned as a **copy** so the saved plan is never mutated. Bookend steps are excluded from the completion gate
  (`planExecutionSummary.complete` now keys off non-bookend "main" steps, identical to before when there are none).
  Toggled in **Settings → plan defaults → Auto warm-up block / Auto cool-down · finisher block**
  (`state.planDefaults.warmup` / `.cooldown`, default off). `test/planbookends.spec.mjs` (defaults reflect settings;
  blocks resolve to real movements; getActivePlan prepends/appends without mutating the stored plan; bookends don't gate
  completion; planUseForWorkout applies the defaults). Full suite stays green (getActivePlan augments only when opted in).
- **More arm variations (feat 312):** six requested variations, all via `EXTRA_VARIATIONS` (each lands in both the
  loggable FAMILIES and the reference docs): **Freemotion Cable** Preacher / Hammer / Reverse curls (→ bicep-curl /
  hammer-curl / reverse-curl), **Hammer** and **Reverse** curls on the **Life Fitness Preacher** (→ hammer-curl /
  reverse-curl), and a **Single-Arm Triceps Extension Machine (Life Fitness)** (→ tricep-extension). `test/armvars.spec.mjs`
  (each loggable in the right family + standard mode + present in reference; findable by search — note the picker
  search is a *contiguous-substring* match, so test queries must be contiguous, e.g. "freemotion cable preacher").
- **Grade weighting & rationale (feat 313):** each weekly grade (feat 310) can now show **why**. The grade math was
  extracted into `weekGradeBreakdown(sessions, agg, pAgg, adh)` → `{points, grade, parts:[{label, earned, max, note}]}`
  (identical points to feat 310 — unrounded sum then round). `weekSummary` carries `gradeParts`, and the Summary card's
  grade badge is now a tap target (ⓘ) that reveals a per-week breakdown: each of the four ingredients (Work done 45 ·
  Consistency/Program adherence 25 · Progression 20 · Best session 10) with a mini bar (earned/max) and a plain-language
  note (e.g. "volume +18% vs last week", "3/4 planned sessions hit"), then the **Total → grade** line. Hidden by default
  (it's an option), toggled per week. `test/weekgrade.spec.mjs` extended (breakdown itemises the four ingredients summing
  to ≤100 and matching the grade; weekSummary carries gradeParts; tapping the badge reveals the 4-row breakdown + total).
- **Quick-pick uses the whole time window (feat 314):** the recommender's time-fit score (`planTimeScore`, the
  dominant 0.65-weighted term) previously gave an under-budget plan a gentle penalty (`0.55 + 0.45·ratio`), so a 45-min
  plan still scored ~0.66 in a 3-hour window and could win. It now scales **proportionally** to the budget used
  (`ratio` for ratio≤1 → a half-length plan ≈0.5, a quarter ≈0.25), so the recommender prefers the plan that best
  **fills** the available time; over-budget still falls off (1.0 just over → 0 at 2×). `test/quickpicktime.spec.mjs`
  (fuller-use plan outscores a quarter-budget one; recommendPlans picks a longer plan for a 180-min window than a 45-min
  one). All existing `quickpick` / `plancoverage` ordering tests still pass (fits-over-overrun, the 30/120/180 cases).
- **Claude Cowork hub — Phase 0 foundations (feat 315):** groundwork for a two-way desktop folder where a Claude
  "cowork" agent reconciles Garmin/Strava and generates a Plan of the Day (later phases). State: `state.cowork`
  (synced settings: pollMinutes/minExportGapSec/podKeepDays/cardioFatigue), `state.coworkLocal` (device-local: the
  processed-file ledger + export de-dup, NOT in SETTINGS_KEYS), `state.podOptions` (synced), `state.deviceId` (a
  stable per-device id, NOT synced), and `cloudSync.periodicMinutes` (default 30). Every workout now carries
  `session.origin = deviceId`. Pure helpers: a versioned exchange envelope (`buildCoworkEnvelope`/`parseCoworkEnvelope`,
  `protocol gymtracker-cowork v1` — tolerantly rejects bad/foreign/newer files), a sync content hash (`coworkHashText`,
  djb2), an idempotency ledger (`coworkLedgerHas`/`coworkLedgerAdd`, per-channel, pruned to 200), and the loop guard
  `coworkNewWorkoutSince(prevKeys, sessions, deviceId)` — true only for a newly-arrived, **ended**, **foreign-origin**
  workout (so the export→import→cloud→pull→re-export cycle can't run away). `test/cowork.spec.mjs` (envelope
  round-trip/reject, hash stability, ledger record+prune, origin stamping, the loop-guard truth table, and that
  merge+normalize never strip `origin`/`stravaId`/`source:'daily'`). Phases 1–5 build the folder I/O, importers,
  orphan-cardio, Plan of the Day, and periodic-sync on top.
- **Claude Cowork hub — Phase 1 export (feat 316):** the desktop app now writes a structured hub into the existing
  aiExport "Claude folder": `app-export.json` (a machine export — recent sessions, plans, recovery/training-readiness,
  fitness focus, gym equipment, POD options, and a **`vocab`** of real cardio uuids + movement `familyId`s + muscle
  groups + the injury taxonomy so the agent references real ids), `README-COWORK.md`, and three channel subfolders
  (`garmin-reconciliation/`, `strava-reconciliation/`, `plan-of-the-day/`) each with an app-written `INSTRUCTIONS.md`
  + `context.json` + `inbox/` + `processed/`, plus `plan-of-the-day/options.json`. Pure builders (`buildAppExportPayload`,
  `buildInstructionsMd`, `buildChannelContext`, `buildPodOptionsFile`/`applyPodOptionsFile`, `buildCoworkReadme`,
  `injuryOptionList`/`INJURY_REGIONS`) are unit-tested; thin I/O (`coworkResolveRoot` reuses `aiExportResolveHandle`,
  `coworkExportNow` with content-hash skip + min-gap) is desktop-only. Wired to a **Settings → AI export → Claude Cowork
  hub** toggle + "Write hub now", and to workout-end (`coworkOnWorkoutEnd`). `test/coworkexport.spec.mjs` (payload keys
  + vocab of real ids; INSTRUCTIONS document the envelope/inbox/schema per channel; context shapes; options round-trip;
  faceted injury list). Phase 2 adds inbox polling + Garmin/Strava import.
- **Claude Cowork hub — Phase 2 poll + import (feat 317):** the desktop app now polls each channel's `inbox/`,
  imports unconsumed files (idempotency ledger by content hash), and moves them to `processed/`. `coworkPollAll`
  (desktop-only, `_coworkPolling` re-entry guard) routes by envelope kind via `coworkApplyImport`: **garmin-output**
  → `coworkImportGarmin` (reuses `importBiometrics` → bodyComp merged by day + sleep matched to that day's workout);
  **strava-output** → `coworkImportStrava` (reuses `importStravaActivities`, then `coworkAutoLinkStrava` links the
  confidently-overlapping proposals ≤90 min and backfills HR/calories/duration — **logged sets/reps stay master**).
  Imports run under `_coworkImporting` then `saveState()` (which already triggers the cloud push, so the phone
  updates). Boot starts a `pollMinutes` interval (`coworkStartPolling`) + an immediate sweep, and tab-focus polls
  (debounced 30 s). `test/coworkimport.spec.mjs` (kind routing + graceful degrade; Garmin merges weight & matches
  sleep; Strava auto-links + backfills HR; the ≤90-min confidence window excludes a far-apart activity). Phase 3
  adds orphan-Strava→cardio insertion.
- **Claude Cowork hub — Phase 3 orphan cardio + opt-in fatigue (feat 318):** Strava activities with no matching
  workout (outdoor runs/rides/…) are now inserted into History as **cardio** bouts. `stravaSportToCardioVar` maps a
  sport to a real cardio variation (run→Steady-State Run, walk→Brisk Walk, ride→Bike, row→Row, stair/climb→Stairmaster,
  ski→Ski Erg, else a neutral machine cardio); `stravaActivityToCardioSession` builds a `saveCardio`-shaped session
  (elapsedSec→min, metres→km/mi, HR/calories, `stravaId` + `origin`); `coworkStravaOrphans` returns non-strength,
  unlinked activities and `coworkInsertStravaOrphans` inserts them **deduped by `stravaId`** (re-runs never duplicate).
  Wired into `coworkImportStrava` after auto-linking. Cardio still stays **out of per-muscle recovery** (runs: feat 973)
  (`bpSessionLoad` unchanged); an **opt-in** "Count cardio in recovery" toggle (`state.cowork.cardioFatigue`, default
  off) makes `cardioSystemicFatigue()` (effort×duration, ~36 h half-life) shave up to 12 **systemic** points off the
  composite Training Readiness (feat 299) only — never any muscle group. `test/coworkcardio.spec.mjs` (sport→real
  cardio var; field mapping; orphan insert + idempotency + linked-excluded; toggle leaves `recoveryReadiness`
  byte-identical while lowering `trainingReadiness`). Phase 4 adds Plan of the Day.
- **Claude Cowork hub — Phase 4 Plan of the Day (feat 319):** the agent drops generated plans in
  `plan-of-the-day/inbox/`; `coworkImportPlanOfDay` validates each via `validateImportedPlan` (every step option
  checked against real movements with `resolveFamilyId`/`VAR_INDEX`/`stepQualifyingVarSet` — unknown `familyId`/`uuid`
  dropped, empty steps removed, zero-step plans rejected), stamps **`source:'daily'`** + `dailyDate`/`dailyRationale`,
  runs `ensurePlanRevisioned`, **replaces same-date** dailies and **prunes** ones older than `cowork.podKeepDays` (7).
  Daily plans render in a **pinned "Plans of the Day" section** — `planCategory` short-circuits to it and it's index 0
  in `PLAN_CAT_ORDER` (so `renderPlansList`'s existing grouping puts it first) — but otherwise run like any plan
  (`planUseForWorkout`). A **POD options editor** in Settings → Cowork (`renderPodOptionsForm`/`podSaveFromForm` →
  `coworkWritePodOptions` writes `options.json`): available time (20-180), target mode (most-recovered / specific
  groups / recovery&rehab) + group multi-select, fitness focus (default balance), faceted injuries-to-avoid, available
  equipment, and free notes — stored in `state.podOptions` (synced). `test/coworkpod.spec.mjs` (validation keep/drop/
  reject; import adds source:daily + rejects bad + same-date replace + age prune; pinned category rank 0 + section
  renders + starts like a normal plan). Phase 5 adds periodic cloud sync + post-pull re-export + loop hardening.
- **Claude Cowork hub — Phase 5 periodic sync + post-pull re-export (feat 320):** closes the loop so the phone
  stays current and the agent sees new workouts. `coworkCloudTimerStart` arms a **periodic desktop cloud sync**
  (`cloudSync.periodicMinutes`, default **30** — addressing "not frequent enough"), gated by `cloudActive()` and the
  existing `_cloudSyncing` guard. After **any** cloud pull (boot, periodic, and manual `cloudSyncNow`), `coworkAfterPull`
  re-exports the hub **only** when `coworkNewWorkoutSince` reports a genuinely-new, **ended**, **foreign-origin** workout
  (a finished phone session) — via a 3 s-debounced `coworkExportLater`, itself protected by `coworkExportNow`'s
  content-hash skip + min-gap and the `_coworkImporting` flag. This is the capstone of the layered loop guards
  (origin stamp · import suppression · content de-dup · debounce/min-gap · `_cloudSyncing` · import ledger), so the
  export→agent→import→cloud→pull→re-export cycle converges after at most one export per new phone workout. `cloudPullNow`
  itself is untouched (its contract/tests preserved); the trigger is bolted on at the call sites. `test/coworkloop.spec.mjs`
  (periodicMinutes default + timer arms cleanly; `coworkAfterPull` fires once for a new foreign ended workout and never
  for own-device / open / already-present / disabled / mid-import — proving convergence). Full suite **1504 passing**.
- **Plan-of-the-Day options bugfix (feat 321):** the POD option controls didn't stick — the generic `.drawer-pill`
  click handler ends with an **unconditional `renderSettingsDrawer()`**, which reset the Target pills and discarded any
  unsaved form edits; and the checkbox handlers re-queried via the bind-time `body`, but the Data section is
  **relocated out of `settings-drawer-body`**, so those queries found nothing. Fixed by persisting **every** control to
  `state.podOptions` immediately on change (Target pills, time slider, group/injury/equipment checkboxes, fitness-focus,
  notes) and querying the checkbox groups from their own form root (`closest('.pod-options')`) instead of the stale
  `body`; the Save button now just pushes `options.json` (`coworkWritePodOptions`) rather than re-reading the form.
  `test/coworkpodui.spec.mjs` (clicking the Target pill changes the mode; slider/checkbox/focus all persist through the
  drawer re-render).
- **Cowork UI polish (feat 322):** the POD option **checkboxes** now top-align (`.pod-chk` flex-start + a `1px`
  box offset + `align-items:start` grid) so wrapped labels keep the box on the first line; and each **Plan of the Day**
  row shows its **day** — a `🗓️ Sun Jun 22` badge (`coworkFmtDay`, `.plan-day-tag`) before the plan name in the pinned
  section. `test/coworkpod.spec.mjs` asserts the row renders the day badge.
- **Strava reconciliation polish (feat 323):** fixes two reports. (1) Unknown sports were mislabelled — a kayak
  became "Steady Elliptical" because the fallback pointed at a real machine. Added a generic **"Other / Outdoor
  Cardio"** variation (`EXTRA_VARIATIONS`, attached to the cardio `conditioning` family so it stays recovery-neutral)
  and made it the `_STRAVA_CARDIO_FALLBACK`; anything not run/walk/ride/row/stair/ski/elliptical now lands there with
  the original activity name in the notes. (2) **Links to the Strava activity:** `stravaActivityUrl(id)` →
  `strava.com/activities/<id>`, shown as a 🔗 Strava chip in the History session header for any session carrying a
  `stravaId` (linked workouts and inserted orphan cardio alike). `test/coworkcardio.spec.mjs` (kayak/swim/pickleball →
  the generic var, still `mega:'cardio'`; URL format).
- **Profile syncs independently (feat 324):** profile edits weren't reliably crossing devices — `profile` rode the
  **coarse settings last-write-wins** (`applyImport` adopts the file's settings only when its `savedAt` is newer), but
  the gym phone bumps `savedAt` on every logged set, so a desktop profile edit (older overall `savedAt`) never won, and
  a read-merge-write push could clobber it. Fixed with a dedicated `state.profileSavedAt` timestamp (in SETTINGS_KEYS),
  bumped by `touchProfile()` on every profile edit (name/dob/height/gender + the cloud-account name lock). `applyImport`
  now resolves `profile` by **its own** timestamp, independent of the coarse gate — capturing the local profile before
  the coarse copy and keeping whichever side edited the profile more recently. `test/profilesync.spec.mjs` (a local
  edit survives a newer unrelated phone save; a newer remote profile edit is adopted even when the file is otherwise
  older; `touchProfile` stamps). Existing `sync` merge tests unaffected (no-op when `profileSavedAt` is absent).
- **FAB doesn't leak an exercise with no workout (feat 325):** the "+ Log Set" FAB showed `Continue: <exercise>`
  whenever leftover `pending` (an unsaved set buffer) existed — including when no workout was active. `updateFAB` now
  gates the pending "Continue / Resume" states on `getActiveSession()`; with no active session it stays the plain
  "+ Log Set" (the pending data is untouched — reopening the sheet still restores it). `test/fab.spec.mjs` (no session
  + pending → "+ Log Set", no exercise name; active session + pending → the Continue prompt).
- **Body-composition trends (feat 326):** a **📈 Body trends** section on the Body page charts each metric over time.
  `bodyCompSeries(field)` builds an ascending, non-null `[{t,val}]` series from the log; `_bodyTrendSvg` draws a compact
  area+line sparkline (non-scaling stroke); `renderBodyTrends` renders a card per metric with the **start→latest delta**
  (and span / point count) — Weight · Body fat · Muscle mass · Body water as primary cards, plus the tape measurements
  in a collapsible. Delta colouring is honest: body fat / waist / hips are "lower is better" (green on a drop), muscle
  is "more is better", and weight / water / other girths are neutral (no value judgment). Shown only with ≥2 data
  points. `test/bodytrends.spec.mjs` (series ascending + skips null days; chart+delta per metric, empty below 2 points;
  the Body page renders the section).
- **Model-agnostic cowork wording (feat 327):** the hub is renamed **"AI Cowork hub"** in the user-facing copy
  (Settings label + sub, the generated `README-COWORK.md`, and the AI-brief export text) and explicitly described as
  model-agnostic — any agent that can read/write the folder (e.g. Claude or GPT), not Claude-specific. No behaviour
  change; the internal feat name in this doc remains "Cowork hub" for continuity.
- **Cloud sync carries all user data, never device settings (feat 328):** cross-device sync was dropping plans /
  body measurements / Strava activities on the phone while *device* settings (theming, audio, folder locations) were
  syncing — the opposite of what's wanted. Root cause: the **coarse settings last-write-wins** adopted ALL of
  `SETTINGS_KEYS` (or none) gated by a single `savedAt`; the gym phone bumps `savedAt` on every logged set, so it almost
  always "won" and the desktop's plans/body never propagated (only `sessions` synced, because they merge per-record
  always — which is why Strava *cardio sessions* did show up). Generalising feat 324's per-domain approach: `SETTINGS_KEYS`
  stays the persistence/full-backup allowlist, and sync gains its own policy. **`DEVICE_LOCAL_KEYS`** (theming · audio ·
  folder/sync config · paired hardware · per-screen UI) are **never adopted on merge** and are **stripped from the pushed
  payload** via `syncPayload(state)` (which also drops connection/identity: `cloudSync`, `coworkLocal`, `deviceId`).
  **User-data collections** (`plans`, `bodyComp`, `stravaActivities`, `customVariations`, `gyms`, `seededPlanIds`, plus the
  progress/flag maps `exerciseMedia`/`favoritePlans`/`hiddenVars`/`glossaryRead`/…) merge **per-record, independent of
  `savedAt`** (`mergeKeyedArray`/`mergeIdSet`/`mergeMap`) — so neither device's constant saving can block the other's
  data. `plans` keys by `id` (newest `rev`, tiebroken by latest revision `at`); `bodyComp` keys by **calendar day** with a
  new per-entry `updatedAt` recency stamp. Deletions propagate via new tombstones `deletedPlans` / `deletedBody` (mirroring
  `deletedSessions`: a delete wins only if at least as new as the record's last edit), wired into the plan-delete and
  body-measurement-delete handlers + defaulted/pruned in `normalizeState`. Remaining small user-data scalars (`unit`,
  `muscleWeights`, `program`, `podOptions`, …) keep coarse LWW, now restricted to non-device, non-collection keys; `profile`
  still rides its own `profileSavedAt` (feat 324). `test/syncscope.spec.mjs` (plans/body/strava sync despite a newer local
  `savedAt`; device-local kept while user scalars adopt; `syncPayload` strips the right keys; plan + body delete
  tombstones; same-day body recency). All existing `sync`/`profilesync`/`dataexport` merge tests stay green.
- **Workout export shows the plan it ran from (feat 329):** the per-workout PNG summary card and the
  Strava-description text export now surface the plan a workout was run from, when applicable. `sessionPlanLabel(session)`
  resolves the name from the per-session **snapshot** (`planExec.planName`, captured at completion so it survives a later
  plan rename/delete) and falls back to the live `getPlan(session.planId)`; a free-form workout returns `null` and shows
  nothing. `summarizeSession` carries it as `.plan`; the text export adds a `Plan: <name>` line under the date, and the
  PNG card renders a `Plan · <name>` row (accent2) above the EXERCISES list for a single session (range exports are
  unchanged — "this workout" is singular). `test/planexport.spec.mjs` (live/snapshot/free-form label resolution; the
  summary + text export include the plan only when present).
- **Variation briefing reachable from the full Reference (feat 330):** the 🎧 coach brief (`startVariationPodcast`,
  feat 304) — previously only on the constellation popup and the active-workout exercise page — is now a button on every
  variation in the **detailed Reference** view, sitting in the variation header's badge row beside 🎬 Movement media and
  📈 Trends. It carries `data-brief-uuid` and calls `startVariationPodcast(uuid)` (which self-guards speech support /
  audio-on and always builds at least an intro segment, so it's available for any variation). Detailed view only — the
  compact tree/table views are click-to-drill summaries and stay uncluttered. `test/refbrief.spec.mjs` (the button renders
  with the right uuid; clicking it starts that variation's briefing; it sits alongside the media + trends actions).
- **First set always opens blank — prepopulation archived (feat 331):** the first set of a newly-started exercise no
  longer auto-fills. Two behaviors were archived: **prefill-from-last-session** (feat 58 — the Settings toggle that
  copied your last set's weight/reps into the first set) and the **plan suggested-weight seed** (feat 82 — starting an
  exercise from a plan step pre-filled the first set with baseline × load). All three history-prefill sites
  (`startExerciseFromSuggestion`, `bindPickerResults`, the sub-variation `change` handler) and both plan-seed sites now
  open `[{ w:'', r:'' }]`; the dead "Prefill from last session" drawer toggle is removed and `workoutControls.prefillFromHistory`
  is retained but inert (dormant key, no UI, no behavior). The suggested target is **not** lost — it still shows as the
  one-tap feat-234 `prog-target` hint in the log sheet, so the user opts in with a tap instead of getting it forced. The
  explicit hold-to-copy gesture (`copyRepsToOpenSet`, feats 201/…) is unchanged. `test/firstsetblank.spec.mjs` (blank even
  with prefill forced on + history present; blank from a plan step that has a suggestion; the toggle is gone).
- **Exercise picker shows how each variation is trending (feat 332):** every picker row gets a discrete e1RM **trend
  dot** in its right-hand badge cluster (beside the fav star / spotter / "touched" recency badge): **▲** improving
  (green) · **▼** declining (warn) · **–** holding (muted), with the exact % in the tooltip to stay glanceable. The
  trend math is shared with the in-sheet trend peek (feat 270): `e1rmTrend(series)` → `{dir,pct,latest,best,recent}`
  (`renderTrendPeek` refactored onto it, output unchanged). The picker computes it efficiently via `buildVarTrendMap()`
  — one pass over history building a per-variation chronological series (best set per training day, aggregated across
  ANY subvariation, mirroring `buildTouchMap`) — so a row's dot is a Map lookup, not a re-scan per row (matters because
  the list re-renders on every keystroke). The dot is **omitted until there are 2+ training days**, so it never implies
  a trend it can't support. `test/pickertrend.spec.mjs` (`e1rmTrend` up/down/flat/null; same-day collapse + chronological
  order; the dot renders for a climbing variation; nothing logged or a single day → no dot).
- **Coach calls out the trend on the first set (feat 333):** when set-start annunciation (feat 206) is on, the spoken
  cue for the **first set** of an exercise now appends a quick, informative note on how that variation's strength is
  trending — e.g. "First set of 4. Trending up — strength's climbed 12 percent lately. Keep it rolling." Down →
  "…dipped N percent recently. Let's turn it around today."; flat → "Strength has held flat lately. Time to break the
  plateau." `setStartTrendComment(varUuid)` reuses the feat-332 `variationTrend` (e1RM, var-level) and returns '' until
  there are 2+ training days, so the coach never invents a trend. Phrased for speech (no "e1RM" abbreviation), one short
  sentence, appended after the persona-flavoured position phrase in a single utterance. Only the first set (`pos.x === 1`)
  gets it — later sets keep the plain position cue. The just-started set (weight in, no reps) scores 0 e1RM, so it never
  skews the trend it's reporting. `test/anntrend.spec.mjs` (up/down/flat/empty phrasing; appended on set 1, absent on set
  2; silent when the start cue is off).
- **Body Position & Setup table in the exercise-page full tip (feat 334):** the collapsed "📐 Body Position & Setup"
  table from the full Reference (`renderPosition`/`getPosition` — body + equipment rows) now appears near the top of the
  **FULL** tip on the exercise/log page, above the verbose general-movement text. It renders in its default collapsed
  state (tap to expand) under a `trk-pos-<id>` uid namespace so it never clashes with the Reference page's own copy if
  both are in the DOM. Only in `tipsMode === 'full'` — concise mode keeps the lighter cue set. Reuses the existing
  reference variation lookup already done for the full tip; the global `.position-*` styles apply unchanged.
  `test/tipposition.spec.mjs` (full tip has the collapsed table above general setup, with its own uid + real Body rows;
  concise mode omits it).
- **Save-sets popup previews the trend impact (feat 335):** the confirm popup that appears before saving sets (when
  `alwaysConfirm` is on, or a weight is over the limit) now ends with a coach line on how confirming will move this
  variation's e1RM trend. `saveSetsTrendComment(varUuid, validSets)` takes the best set being saved (max
  `estimated1RMSet`) and compares it to the trend it's coming into (feat-332 `variationTrend`, which excludes the
  still-pending sets): a new high → "📈 …a new high, N% over your previous best. Confirming pushes your trend up.";
  at/above the latest → "…keeps the trend climbing/steady."; below the last → "📉 …N% below your last; this may nudge the
  trend down."; no prior history → "…sets your baseline." Non-e1RM sets (time/bodyweight/cardio score 0) get no line.
  Appended to the existing message for both the normal and over-limit variants; the hold-to-skip-confirm path is
  unaffected. `test/savetrend.spec.mjs` (PR/dip/baseline/none phrasing; the popup message carries the note).
- **End-Workout popup gets a coach final comment (feat 336):** the End-Workout confirm popup (`finalizeEndWorkout`'s
  `choiceDialog`) now closes with a coach sign-off below the Duration/Exercises/Sets/Score summary.
  `endWorkoutCoachComment(session, stats, score)` leads with a verdict keyed to the workout grade (≥85 Outstanding ·
  ≥70 Strong · ≥50 Solid · else "every session counts"), then calls out the session's new e1RM **bests** via
  `sessionPRCount` — exercises whose top e1RM beat an *established* history on other days (first-ever lifts and
  declines don't count; cardio/time score 0) — tying into the trends theme, or "N sets banked toward your trends" when
  there were none, and an encouraging close ("Refuel, recover, and come back stronger."). An empty session gets a
  gentle "No sets logged this time" line instead. Text only, in the popup; the long-press skip-confirm path is
  unaffected. `test/endcoach.spec.mjs` (`sessionPRCount` PR/first-ever/decline; grade-keyed phrasing + PR mention +
  empty case; the popup message carries the comment).
- **Fitness Archetypes guide (feat 337):** the Fitness Focus page (feat 292) now links to a new **Archetypes guide**
  (`archetypes` route, leaf under `focus`) that explains which focus-area combo embodies each of the 16 archetypes.
  `archetypeFocusMix(a)` turns an archetype's 6-dim `vec` into per-dimension weights + the "defining" dims (within
  0.7× of its peak); `renderArchetypesGuide` renders a card per archetype — emoji, name, blurb, a one-line "Defining
  mix: 🏋️ Max Strength + …", and the six dimension bars sorted by weight — and flags the archetype the user's own
  training currently matches with a "★ You" badge (via `fitnessFocus`→`fitnessArchetype`, shown only once the profile
  is ready). The link sits in the Focus page intro (both the ready and not-ready states), so the guide is browsable
  even before you have a profile. Reuses the existing `.focus-*` styles. `test/archetypesguide.spec.mjs`
  (`archetypeFocusMix` shape + defining dim; a card per archetype with a defining mix; the user's archetype flagged
  when ready; the Focus page links out and the route renders).
- **Archetype shift history + end-workout popup (feat 338):** the fitness archetype is now historized. `state.archetypeHistory`
  (synced — merged by timestamp in `applyImport`, defaulted in `normalizeState`) logs each change. `recordArchetypeShift()`
  compares the current archetype (`fitnessFocus`→`fitnessArchetype`, once the profile is ready) to the last recorded one:
  the first becomes a silent baseline, an unchanged read is a no-op, and a change appends `{at,id,name,emoji,from}` and
  returns the shift. It's called from `finalizeEndWorkout`'s `finish()` — on a real shift it pops a celebratory
  `showArchetypeShiftDialog` (from → to + the new archetype's blurb, with a "🎯 View profile" jump) — and silently from
  `maybeAutoEndActive` (auto-end keeps the history complete without a popup). The **Fitness Focus** page gains a "🧬 Your
  archetype journey" timeline (newest first, latest tagged "now") once there are 2+ entries. `test/archshift.spec.mjs`
  (baseline/shift/no-change bookkeeping; ending a workout pops the dialog + appends; cross-device merge by timestamp; the
  journey renders).
- **Daily Sleep & Recovery log from Garmin (feat 339):** sleep used to attach only to a workout on the same day (rest-day
  sleep was dropped). Now `state.recoveryLog` keeps a **standalone per-day** entry — `{date, sleepScore, sleepNote,
  bodyBattery, hrv, restingHr, stress}` — for EVERY day, synced (merged by calendar day, newest `updatedAt` wins) and
  defaulted in `normalizeState`. `parseBiometrics` folds the existing `sleep` array plus a new optional `recovery` array
  into one per-day entry; `importBiometrics` upserts `recoveryLog` (merging fields, no dup rows) and reports `recoveryN`,
  while still attaching `session.sleep` to a workout that day (back-compat). The cowork **Garmin** channel asks for it:
  the `garmin-output` schema gains a `recovery[]` block, and `context.json` reports `lastRecoveryDate` + `recentRecovery`
  so the agent backfills every day since (rest days included). It's surfaced where you can see it: a "😴 Sleep & Recovery"
  card on the **Body** page (recent days · sleep · 🔋 body battery · HRV · resting HR), and a latest-snapshot line on the
  **Recovery** card so the per-muscle readiness view carries the Garmin context. `test/recoverylog.spec.mjs` (all-days
  capture incl. rest days; workout-day sleep still attaches; re-import merge; cross-device merge; the Body section renders;
  the cowork channel asks for + reports recovery).
- **Constellation filtering (feat 340):** the Constellation (feat 306) had only a mega filter. It now combines several
  filters — the mega pills, a free-text **search** (movement / variation name), **Status** (✨ Explored / 🌑 Unexplored),
  **Level** (Beginner → Expert), **Equipment** (derived from the families present), and an **⭐ Favourites** toggle, plus
  a **✕ Clear** that appears when anything is active. `constNodeMatches(n)` ANDs all of them; matching stars stay bright
  while the rest dim right down, and the SVG viewBox zooms to fit the matching subset (reusing `_constBBoxView`). A
  "N of M match" line reports the count (and flags an empty result). Search is debounced (~220ms) and refocuses after the
  re-render so typing flows. Each node carries its family `equip` for the equipment filter. `test/constfilter.spec.mjs`
  (the predicate per dimension; the controls render + Clear appears/resets; filtering dims non-matches and zooms);
  existing `constellation.spec.mjs` stays green.
- **Constellation filtered-out stars stay barely visible (feat 341):** the dim opacity for non-matching nodes was 0.05
  (effectively invisible). Raised to **0.12** so filtered-out stars remain a faint ghost — the overall constellation
  shape is still readable while the matched subset clearly stands out. `test/constfilter.spec.mjs` asserts the dim band
  (barely visible, < the matched brightness).
- **Missing "machine for a different exercise" calf raises (feat 342):** an audit of machine-repurposing variations
  (the spirit of the existing Calf-Machine Shrug, Leg-Press Calf Raise, Reverse Hack, Lat-Pulldown→Triceps/Crunch,
  Smith→Shrug/Hip-Thrust/Inverted-Row, etc.) found the calf-raise family had **Leg Press** calf raises but not the
  equally-common **Hack Squat Calf Raise** and **Smith Machine Calf Raise** — squat machines repurposed for calves.
  Both added to the calf family (real unique uuids, cues/tips mirroring the Leg Press one). They flow through everywhere
  automatically (VAR_INDEX, picker, reference, constellation). `test/calfmachines.spec.mjs` (both exist in the family,
  resolve via VAR_INDEX, are pickable, the Leg-Press sibling is untouched, and no duplicate uuids).
- **Comprehensive resistance-band coverage (feat 343):** band exercises were concentrated in two dedicated
  "Resistance Band Work" catch-all families, so most movement families had no band option of their own. Added a band
  variation **directly into each major movement family** that lacked one (20 in total): Band Biceps Curl, Hammer Curl,
  Reverse Curl, Lateral Raise, Front Raise, Overhead Press, Lat Pulldown, Shrug, Squat, Romanian Deadlift, Banded Leg
  Extension, Calf Raise, Chest Fly, Overhead Tricep Extension, Band-Resisted Push-Up, Band-Assisted Dip, Woodchopper,
  Kneeling Crunch, Banded Lunge, Standing Kickback — each in its proper family (bicep-curl, squat, lat-pulldown, …) with
  a real unique uuid, cue, tip and "best" tag, so a band option now surfaces when you pick/filter that movement (and on
  the constellation's Equipment filter). Inserted via a guarded bracket-matching script (find family → match its
  `variations` array → splice in). `test/bandcoverage.spec.mjs` (each lands in the right family with the right title;
  all resolve via VAR_INDEX + are pickable; no duplicate uuids; a representative one is fully formed).
- **Sport-specific seed plans (feat 344):** added 14 strength-&-conditioning templates tuned to a sport's demands to
  `SEED_PLANS` — Basketball, Soccer/Football, Distance Running, Sprint/Track, Swimming, Cycling, Climbing/Bouldering,
  Combat/MMA, Tennis/Racket, Golf, Volleyball, Skiing/Snowboarding, Baseball/Softball, Rowing. Each `seed-sport-*` plan
  uses the existing `_pstep`/`_mvOpt` shape with an intensity and 5–7 steps drawn from real movement families
  (power/plyo for jump sports, posterior-chain + single-leg for runners, rotational core for racket/throwing sports,
  pull/grip for climbing, etc.), so they recommend, clone and run like any seed plan. Inserted before the array close
  via a guarded anchor script. `test/sportplans.spec.mjs` (all 14 present + well-formed; every movement option
  references a real family; unique ids; a representative plan is fully runnable).
- **Workout timelapse GIF export (feat 345):** the per-workout export (📤, single-session scope) gains a **🎞 GIF**
  option beside PNG/Text — a **32×-speed animated recap** of that workout. `buildWorkoutTimelapse(session)` (pure) flattens
  the strength sets in completion-time order and builds a frame plan: a **title card**, **one frame per logged set**
  (exercise name in its timeline hue, big weight×reps, a live elapsed clock, running volume + a progress bar) and a
  **closing summary** (sets · volume · time · grade). Each set frame is held for `gapToNextSet ÷ speed` centiseconds
  (clamped 0.08–1.4 s), so the workout's real pacing — long rests vs. quick supersets — survives in fast-forward.
  Timing prefers real `set.ts`; a legacy session with no timestamps is spread evenly and flagged *approx. timing*; a
  marathon session is evenly sampled to a frame budget with an honest *“showing N of M sets”* note (cumulative totals
  always reflect the full set list). Rendering is a self-contained, dependency-free **GIF89a + LZW encoder**
  (`encodeGif89a`/`gifLzwCompress`) fed by a canvas drawn with a small theme-derived palette
  (`buildTimelapsePalette`) + per-RGB-cached nearest-colour quantization (`quantizeToPalette`); `renderWorkoutTimelapseGif`
  returns an `image/gif` Blob (null where no 2D canvas exists, harness-safe like `renderWorkoutCard`). The LZW width
  bump is checked at emit time against the not-yet-incremented free entry (the decoder's table lags the encoder's by
  one — bumping a code early desyncs it). `test/timelapsegif.spec.mjs` covers the frame plan (order, 32× delays,
  cumulative totals, synthetic + sampled fallbacks, empty plan), the encoder structure, a **pixel-exact round-trip
  through the browser's own GIF decoder** (proves the LZW), the full render, and the export-dialog gating
  (GIF only for a single workout).
- **Timelapse wizard — selectable replay segments + speed (feat 346):** the 🎞 GIF button now opens a wizard instead
  of building a fixed clip. You pick any combination of six **replay segments**, all driven by the same workout
  timeline: **Set spotlight** (the feat-345 per-set card), **Cumulative log** (the set list building up, newest
  highlighted), **Wireframe replay** (a stick figure repping each set — `tlPose` infers the movement pattern from the
  exercise name, `tlPoseJoints`/`drawFigure` animate a 2-phase rep), **Timeline** (an animated playhead sweeping the
  set ticks, mirroring `renderWorkoutTimeline`), **Plan steps** (each plan step checking off ✓ as its sets are logged,
  with an off-plan tally — gated on a live plan), and **Heart rate** (the real `session.hrSamples` trace drawing in
  with a live BPM head — gated on ≥3 recorded samples), plus a **32× / 64×** speed. `buildWorkoutTimelapse(session,
  {speed, chapters})` builds a title card, a divider before each chapter (when >1), the chapter frames, and a final
  summary; unavailable plan/HR chapters are dropped automatically (never a zero-segment GIF), and per-set chapters
  share one sampled event list so cumulative totals stay exact. The wizard greys out Plan/HR when absent and remembers
  the last selection in device-local `state.timelapse` (added to `SETTINGS_KEYS` + `DEVICE_LOCAL_KEYS` + `normalizeState`).
  `test/timelapsewizard.spec.mjs` covers chapter assembly + dividers, plan/HR gating + progression, the 64× halving,
  `tlPose` mapping, a full six-segment render decoding as a 480×270 GIF, and the wizard's availability gating + toggles.
- **Timelapse goes parallel + up to 1024× (feat 347):** watching the segments in series was too long, so the timelapse
  is now a **single composite** where every selected segment renders **side-by-side on one image** advancing through one
  shared clock — title card → one composite frame per set → final summary (no more per-segment dividers/series).
  `tlLayout(n)` picks a grid + canvas size from the panel count (1→480×300, 2→640×300, 3-4→640×430, 5-6→760×430) and
  `buildWorkoutTimelapse` emits `kind:'composite'` frames carrying a `panels` object (`spotlight`/`cumulative`/
  `wireframe`/`timeline`/`plan`/`hr`), each holding just that panel's state at the frame's moment; `drawTimelapseFrame`
  draws a shared header (brand · SET n/N · elapsed clock · global progress bar) then clips each panel into its grid cell.
  The wireframe rep phase alternates frame-to-frame so the figure still moves. **Speed choices extended to 32× / 64× /
  128× / 256× / 512× / 1024×** (`state.timelapse.speed` validation + the wizard's pill row updated); at 1024× a long
  session compresses to a few seconds. Total runtime is now ~workout ÷ speed for the WHOLE recap regardless of how many
  segments are on. `test/timelapsegif.spec.mjs` + `test/timelapsewizard.spec.mjs` updated to the composite model:
  one-composite-per-set, all panels present on the same frame, `tlLayout` sizing, plan/HR gating + progression, the 64×
  halving + 1024× honoured, a full six-panel render decoding as a 760×430 GIF, and the wizard's 32×…1024× pills.
- **Shake to open current exercise (feat 348):** an opt-in gesture — a **vigorous phone shake** jumps straight to the
  current exercise's log sheet (`openLogModal` → the exercise you're logging now, else the picker). `makeShakeDetector`
  is a pure stateful closure: it counts hard acceleration **spikes** (Δmagnitude > ~14 m/s² between `devicemotion`
  samples) and fires once ≥3 land inside a ~900 ms rolling window, then enforces a ~1.5 s cooldown — so a single bump
  or gentle handling never triggers, and one shake = one navigation. `_onShakeMotion` feeds it
  `accelerationIncludingGravity`; `triggerShakeNav` (gated on the setting, skipped if the sheet is already open) gives a
  short haptic + toast and opens the sheet. Toggle lives in Settings → workout controls (`state.workoutControls.shakeNav`,
  device-local, **off by default**, shown only when `DeviceMotionEvent` exists); enabling it requests iOS 13+ motion
  permission from the tap gesture (`DeviceMotionEvent.requestPermission`), Android needs none. `initShakeNav()` re-attaches
  the listener on boot when enabled. `test/shakenav.spec.mjs` covers the detector (vigorous fires / gentle doesn't /
  cooldown / window expiry), the support+enabled predicates, that a detected shake opens the sheet only when enabled and
  not already open, and the settings toggle + iOS note.
- **Smoother replay + video export + photo splicing + title branding (feats 349–351):** three timelapse upgrades.
  **(349) Smoothness** — instead of one composite per set, `buildWorkoutTimelapse` now keeps a keyframe at each set
  but inserts **interpolated tween frames** across each gap so the clock, timeline playhead, HR trace and progress
  bar sweep continuously (per-frame hold ≈ 100/fps cs; the whole run is capped to `maxFrames`, so tweens coarsen for
  long/slow clips). Discrete panels (spotlight/cumulative/plan/wireframe) hold at the current set via a cache; the
  global progress bar became time-based (continuous). **(350) GIF or video** — the wizard gains a **format chooser**;
  `renderWorkoutTimelapseVideo` records a **WebM** via a manual-frame `canvas.captureStream(0)` + `MediaRecorder`
  (each frame held its own delay → file timing matches the GIF), bitrate scaled to the canvas (~0.15 bpp) so the file
  is no larger than required — a video is dramatically smaller than the GIF for long/photo-rich recaps. Speeds already
  span 32×–1024×. Title card now shows **prominent GymTracker branding** (wordmark + accent underline). **(351) Photos**
  — the wizard can **add photos** (file picker); each defaults to its file-time position in the workout
  (`photoDefaultElapsedMs`, clamped + editable) and is **spliced full-frame for N seconds at the moment it occurred**
  (sorted by time). GIF quality for photos comes from a `medianCut` of sampled photo pixels folded into the palette;
  video draws them directly. Wizard prefs (`format`, `photoSecs`) persist in device-local `state.timelapse`; photos
  are transient to the export. Tests: `test/timelapsemedia.spec.mjs` (tween smoothness, `photoDefaultElapsedMs`,
  photo-frame splicing at the right moment, `medianCut`, a spliced photo surviving into a decodable GIF, best-effort
  WebM export) plus the updated `timelapsegif`/`timelapsewizard` specs (keyframe-per-set + tweens, format + photo UI).
- **Timelapse video → MP4 + photos use EXIF capture time (feat 352):** two fixes from real use.
  **(MP4)** Strava rejects WebM, so `renderWorkoutTimelapseVideo` now records **MP4/H.264 first** (`TIMELAPSE_VIDEO_MIMES`
  tries `video/mp4;codecs=avc1…` ahead of WebM via `MediaRecorder.isTypeSupported`), falling back to WebM only where
  MP4 isn't available; the download extension follows `blob.type` (`timelapseVideoExt`). **(EXIF)** Photos were
  defaulting to the workout's end because a photo synced to Google Photos has a file mtime = *sync* time, not capture
  time. The wizard now reads the real **EXIF DateTimeOriginal** (`parseExifDateTimeMs` walks JPEG APP1→TIFF→Exif IFD,
  little/big-endian; `exifDateStringToMs` converts the wall-clock string) and uses it for the default position,
  falling back to file mtime only when there's no EXIF; each photo row shows whether its time came from **✓ capture
  time** or **⚠ file time** (still editable). Covered in `test/timelapsemedia.spec.mjs`: `exifDateStringToMs` parsing,
  `parseExifDateTimeMs` against a hand-built JPEG+EXIF buffer, and the MP4-preference + extension mapping.
- **Timelapse video music + event SFX (feat 353):** the **video** export gains optional sound (GIF has none). A Web
  Audio graph is mixed into the recorded stream via `actx.createMediaStreamDestination()` + `stream.addTrack(...)`
  **before** the MediaRecorder is created, so the MP4/WebM carries an audio track. **Music**: a built-in procedural
  backing track (`tlMusic` — chords + kick + arpeggio on a lookahead scheduler) in three styles (Upbeat / Chill /
  Epic) at low volume under the cues, or Off. **Event SFX** (`tlPlaySfx`, synthesized): a *tick* per set, a *chime*
  when a new exercise starts, a *ding* when a plan step completes, a *shutter* when a spliced photo appears, a riser
  at the *title*, and a *fanfare* on the final card. Which cue fires on which frame is a pure function
  (`tlVideoEvents`) so it's unit-tested without audio; they're triggered live during the real-time record loop. The
  AudioContext is resumed from the Build tap (gesture) and closed when done. Wizard exposes **🎵 Music** pills + a
  **🔊 SFX** toggle, shown only for the video format; both persist in device-local `state.timelapse` (`music`/`sfx`).
  `test/timelapseaudio.spec.mjs`: the event mapping, the synth helpers running against a real AudioContext (with an
  audio track present), the normalize defaults, and the video-only wizard controls.
- **Replay promoted to a top-level export option (feat 354):** the animated recap was buried in the export *result*
  screen as a "🎞 GIF" button; it's now a first-class **🎞 Replay** action on the **first** export screen (phase A),
  next to "Build export", and renamed (it makes GIF *or* video, so "Replay" fits). It's enabled only when the scope is
  a single workout (`selectSessionsForExport(...).length === 1`) and opens the wizard directly via
  `renderTimelapseWizard`; the wizard header is now "🎞 Replay" and its Back returns to phase A. A renamed Replay
  shortcut stays on phase B for a single workout too. `test/timelapsegif.spec.mjs` updated: Replay present + labelled
  on phase A, enabled only for one workout, plus the phase-B shortcut gating.
- **Profession seed plans (feat 355):** 14 strength-&-conditioning templates tuned to physically demanding jobs,
  added to `SEED_PLANS` as `seed-job-*` — Firefighter, Military/Tactical, Police, Construction/Labor, Farming,
  Nursing/Caregiving, Warehouse/Mover, Lineman/Utility climber, Logging/Forestry, Mining, Commercial Fishing/Deckhand,
  Roofing/Scaffolding, Masonry, and Dance/Performance. Each uses the existing `_pstep`/`_mvOpt` shape with an intensity
  and 6–7 steps drawn from real movement families, leaning on occupational staples the sport plans didn't —
  `loaded-carries` (farmer's walks / drags), `strongman` (odd-object/sandbag), `conditioning`/`stairmaster` (work
  capacity), `kettlebell-specific`/`olympic-lifts` (power), `mace-club-work` (rotational saw/axe), plus back-endurance
  (`back-extension`/`roman-chair`) and `grip-training` for the lifting trades; the Nursing plan is deliberately lighter
  and hinge/anti-rotation focused for safe patient handling. Inserted via a guarded anchor script after the sport
  plans. `test/jobplans.spec.mjs`: all 14 present + well-formed, intensity 1–5, every movement option references a real
  family, unique ids, and every plan is runnable (each step resolves to a family with variations).
- **Historical-warrior seed plans (feat 356):** 12 `seed-warrior-*` templates themed on the *physical training* of
  classic warrior archetypes — Spartan Hoplite, Roman Legionary, Medieval Knight, Samurai, Norse Raider, Mongol Horse
  Archer, Gladiator, Shinobi, Longbow Archer, Celtic Warrior, Persian Immortal, and (legendary) Amazon Warrior. Kept
  deliberately apolitical: each is framed around the athletic attributes of the archetype, not conquest or any
  modern-political/religious affiliation (e.g. a generic medieval Knight, not a Crusader). Built on the same
  `_pstep`/`_mvOpt` shape with intensity + 6–7 steps from real families, themed via the broad movement library —
  `landmine-work` (spear/gladius thrusts), `mace-club-work` (sword/axe arcs), `loaded-carries` (shield/march),
  `kettlebell-specific` + `strongman` (raider/Celt power), `adductor` (horse archer's seat), `gymnastics-core` +
  bodyweight pull/press (shinobi), heavy `row`/`lat-pulldown` (the archer's draw). `test/warriorplans.spec.mjs`: all 12
  present + well-formed, intensity 1–5, every movement option references a real family, unique ids, every plan runnable.
- **Squat Gauntlet seed plan (feat 357):** a single intensity-5, minimal-equipment, squat-only lower-body punisher
  (`seed-squat-gauntlet`) — bodyweight plus at most one dumbbell/kettlebell, working through odd squat variations
  (goblet → Bulgarian split → sissy/ATG → Cossack → jump → pistol → bodyweight burnout) across `squat` / `lunge` /
  `atg-knees-over-toes` / `adductor` / `plyometrics`. `test/squatgauntlet.spec.mjs`: present, intensity 5, every step a
  lower-body family, squat-dominant, all families real + runnable.
- **Replay Studio — clock, IG text/effects, media filters, custom music, video clips (feats 358–360):** a batch of
  replay upgrades. **(358)** Composite frames now show the **live wall-clock time-of-day** (`clockLabel`) alongside
  elapsed, and the title card shows the start time; a **custom headline + caption/handle** (`style.headline`/`caption`,
  drawn on the title/final cards + as a composite watermark) and an optional **vignette** make it Instagram-ready;
  spliced media take a per-item **filter** (`tlFilterCss`: vivid/warm/cool/B&W/noir/sepia/fade) and a **caption**.
  **(359)** Music gains a **Custom…** option — the recorder `decodeAudioData`s the user's chosen audio file and loops
  it under the SFX (video only). **(360)** The wizard now adds **video clips as well as photos**
  (`accept="image/*,video/*"`): a clip is spliced as a `kind:'clip'` frame at its moment — in **video** export it
  plays in real time with its **own audio** routed into the recording (`createMediaElementSource → dest`); in **GIF**
  it's frame-sampled across its length (seek + draw). `drawTimelapseFrame` gained a `style` param + a `clip`/`photo`
  branch (with filter + caption), both renderers thread `plan.style` and sample photo/clip colours (filtered) into the
  GIF palette. Wizard: ✨ Polish (headline/caption/vignette), per-media filter + caption rows, Custom-music picker,
  and photo+video adding. `test/replaystudio.spec.mjs` (clock, style threading, filter mapping, clip splicing, a
  filtered photo + a clip-placeholder rendering into a decodable GIF, custom-music WAV into a video) + updated
  `timelapseaudio.spec.mjs` (5 music options).
- **Perfect Pushup handles + non-rotational mace work (feat 361):** two requested catalogue additions, both via
  `EXTRA_VARIATIONS` (so each lands in the loggable `FAMILIES` *and* the reference docs). **Rotating push-up handles
  ("Perfect Pushup") — the full set of uses** → `flat-bench-press` (where push-ups live): standard / wide (chest) /
  close (triceps) / deep (extended-ROM) rotating push-ups; the "push-up" title auto-resolves `exMode` to **bodyweight**.
  **The mace's non-rotational strength work** → `mace-club-work` (alongside the existing 360s/casts): **Mace Curl,
  Reverse Curl, Hammer Curl, Ballistic Curl, Triceps Extension** (loaded reps → **standard** mode) and a **Mace-Grip
  Push-Up** (bodyweight) — all using the offset ball as a long-lever load. `test/maceperfectpushup.spec.mjs` (each
  loggable in the right family + correct mode + present in reference; all four Perfect-Pushup uses + the mace moves
  findable by contiguous-substring search).
- **Missing canonical isometrics (feat 362):** an audit of iso holds / hangs / planks surfaced five gaps, all added via
  `EXTRA_VARIATIONS` and all auto-resolving to **time** mode (logged as seconds, via a hold/hang/plank keyword in the
  title): **Reverse Plank Hold** + **Bear Plank Hold** (→ `core-stability`), **Wall Handstand Hold** + **Support Hold
  (Parallettes / Dip Bars)** (→ `gymnastics-core`), and **Flexed-Arm Hang (Chin-Up Hold)** (→ `pull-up`). Pistol Squat,
  Spanish Squat, Cossack Squat, Wall Sit, L-Sit, Hollow Body / Arch holds, Dead Hang and the plank family were already
  present. Covered by `test/maceperfectpushup.spec.mjs` (extended: each in the right family + **time** mode + in
  reference; handstand / reverse-plank / flexed-arm findable by search).
- **Top-bar overlap fix — identity vs brand (feat 363):** the profile name/avatar (left) and live HR/elapsed (right)
  were `position:absolute`, so the centred brand ignored them and they **overlapped** it on narrow screens. The brand
  row is now a 3-column **grid** (`1fr auto 1fr`): identity in track 1, brand (`#app-brand-btn`) centred in track 2,
  live stats in track 3. The side items **stretch to fill** their `1fr` track with `min-width:0` + `overflow:hidden`
  and align their content inward (identity flex-start, live flex-end), so a long name or wide stat string **clips inside
  its track** instead of spilling over the brand. Equal `1fr` side tracks keep the brand centred even when a side is
  empty, so the old `has-topbar-live` de-centering hack is gone (narrow screens still drop the 315 badge to save room).
  `test/identity.spec.mjs` gains a bounding-box regression: with a deliberately long name **and** live stats showing,
  identity.right ≤ brand.left ≤ … ≤ live.left (no horizontal overlap) and the brand keeps non-zero width.
- **Soft vs hard weight limit (feat 364):** the weight limit gains an enforcement mode (`state.maxWeightHard`, default
  **false** = soft). **Soft** keeps the warn-and-save behaviour: an over-limit set turns the field red and, on save,
  prompts *"Over the weight limit — save anyway?"* and saves it when confirmed. **Hard** refuses outright — an over-limit
  save is blocked with a *"Hard weight limit"* dialog (single OK) and nothing is written; the only way through is to lower
  the weight or switch back to soft. Implementation: the save filter now keeps over-limit sets (`isSetValid(set, uuid,
  ignoreCap=true)` — reps/format still validated) so they reach the soft confirm / hard block instead of being **silently
  dropped** as before (the old soft "save anyway" branch was unreachable). Toggle in **Settings → Weight limit → Limit
  enforcement (Soft · Hard)**; persisted + device-local. The over-limit messages now show the unit-correct cap (kg/lb).
  `test/weightlimit.spec.mjs` (default soft + persisted; hard refuses an over-limit save and writes nothing but still
  saves under-limit; soft warns then saves the over-limit set on confirm; the drawer toggle persists).
- **UOM conversion in the weight calculator (feat 365):** the on-screen numpad's calculator mode (feat 65) gains one-tap
  unit conversion — **kg→lb** and **lb→kg** keys (rendered only on the **weight** field, only when the 🧮 calculator is
  on). Tapping evaluates the current buffer (a plain number *or* a full BEDMAS expression like `45+45`) via `evalExpr`,
  converts it with the existing `kgToLb`/`lbToKg` helpers (factor `LB_PER_KG = 2.2046226218`), rounds to one decimal,
  and replaces the buffer in place (with a confirming toast, e.g. *"100 kg → 220.5 lb"*); an empty buffer is a no-op.
  Reuses the `.np-ops` operator-row styling (no new CSS). `test/calcconv.spec.mjs` (keys show on weight/calc only, not
  reps and not when calc is off; kg→lb and lb→kg round-trips; conversion respects a full expression; empty = no-op).
- **Fuller reference export — full docs + brief transcripts (feat 366):** the Info-pack export (feat 216) only carried a
  *Quick reference* (family titles + cues). It now offers two richer, selectable sections so "how much info" is the user's
  call (default **all** — every checkbox starts checked): **📚 Full exercise reference** (`_infoReferenceHtml` — every
  variation's cue / setup / movement / common-mistakes / programming / tip / warning, straight from the `exercises`
  docs) and **🎧 Coach brief transcripts** (`_infoBriefsHtml` — each variation's spoken coach brief, feat 304, written
  out via `variationPodcast(uuid)`). Both are entries in `INFO_EXPORT_SECTIONS` (now 7) with matching `SEC` builders, so
  they ride the existing all-or-subset checkbox UI, the HTML/print paths and the always-on disclaimer unchanged; a small
  `.ref-var` style indents each variation block. `test/infoexport.spec.mjs` updated (7 checkboxes, all checked by
  default; the new picks order) + a feat-366 case (both sections present and selectable; the reference carries real
  per-variation detail; the briefs section carries the actual transcript text; a single-section export excludes the other).
- **Contextual workout row only on its own pages (feat 367):** the 🔥 Workout · ✍️ Exercise · 🗺️ Plan shortcut row (feat
  188) used to show on **every** page while a workout was active. It now requires both `body.workout-active` **and** a new
  `body.on-workout-page` class (toggled in `updateWorkoutBar` for `currentPage ∈ {workout, exercise, plan-detail}`); the
  `--topbar-h` +40px is gated on the same two-class selector, so off its pages the row hides and the bar shrinks back (no
  reserved gap). `workoutshortcuts.spec` gains a feat-367 case (row shows on workout/plan/exercise, hidden on history
  mid-workout with --topbar-h back to 82px).
- **Section quick-nav pills across all groups (feat 368):** the Reflect-only quick-nav pills (feat 309) are generalised to
  **Reflect, Prepare, Study and Settings**. `_injectReflectPills` → `_injectGroupPills(pageId)`: for any leaf whose parent
  is in `PILL_GROUPS`, it injects one pill per sibling (current highlighted) into that page's **actual surface** —
  `#trk-main` for most, `#data-page-body` for the Data overlay, `#panel-reference` for Reference, `#ref-gloss-panel` for
  Glossary/Anatomy (`_groupPillTarget`); it de-dupes (`:scope > .reflect-pills` removed first) so re-renders/alt-surfaces
  don't stack bars. Still gated on the one toggle (relabelled **Section quick-nav pills**, default on). `reflectpills.spec`
  extended (each group's leaves get sibling pills in their own surface; no duplicate bars).
- **End-workout no longer stranded by an unsaveable open set (feat 369):** ending with unsaved sets offers *Save & end*;
  it ran `saveSets(true).then(ok => { if (ok) finalizeEndWorkout() })`, so when the open set **couldn't** be saved (an
  incomplete set with no reps — the common case — or an over-limit one), `ok` was false and the workout **stayed active**:
  the dialog closed but the rest timer, workout-elapsed timer and ⏹ End Workout button all kept running. The save is
  best-effort; the user chose to *end*, so it now ends regardless: `saveSets(true).then(() => finalizeEndWorkout(active,
  true))`. `endtimer.spec` gains a feat-369 case (Save & end with an incomplete open set → workout ends, all timers + the
  End button clear).
- **Self-contained gym map (feat 370):** the Gyms page gains an interactive **OpenStreetMap** slippy map (raster tiles,
  **no library, no API key** — hand-rolled Web-Mercator projection in `_gmProj`/`_gmRender`/`bindGymMap`, ~one screen of
  code; degrades gracefully — pins still place on a blank canvas offline). View all gyms as pins (active highlighted),
  **➕ tap-to-add**, **drag a pin to move**, tap a pin to open its editor, ＋/− zoom, 📍 locate-me, drag/wheel to pan. The
  Google-Maps *search link* is gone; a "lat, lng" paste box remains as a precise fallback. `test/gymmap.spec.mjs`.
- **Record each workout's start location (feat 371):** `startWorkout` now always calls `captureWorkoutStartLocation`,
  which stores the raw GPS `session.startLoc = {lat,lng,acc,at}` (independent of any gym) and still auto-selects the
  nearest saved gym within 2 km. The gym map dots un-reconciled start locations (faint orange) so you can drop a gym on
  them later — reconciliation. Covered by `gymmap.spec` (startLoc recorded + dotted; a workout at a gym's spot isn't).
- **Mildly alternating workout backgrounds on the Log (feat 372):** `renderSession(session, isToday, idx)` adds an `.alt`
  class to every other session; `.session-item.alt` tints the card via `color-mix(in srgb, var(--card-bg) 92%, var(--text)
  8%)` (works light + dark). Only the Log list passes an index (the single "today" card stays plain). `test/logalt.spec.mjs`.
- **AI Cowork is its own settings section (feat —):** the Cowork hub was a sub-row buried under *AI Brief Export*; it's
  now its own **🤝 AI Cowork** titled section (still built on the AI-export folder, with an inline "set that up first"
  hint when the folder isn't configured).
- **Plan filters — multi-select type + range-slider length (feats 373/374):** the category chips are now **multi-select**
  (`_plansCatFilter` is a `Set`, empty = all; clicking toggles membership, "All" clears). The 4 length pills become a
  **2-thumb min/max minute slider** (`_plansLenRange`, two overlaid native range inputs — no library; a thumb at an
  extreme = open-ended that side; live label/fill on drag, re-filter on release). `test/planlist.spec.mjs` updated +
  multi-select / range cases; `coworkpod`/`favorites`/`quickpick` reset sites updated.
- **Plans of the Day list newest-first (feat 375):** the "Plans of the Day" group now sorts by `dailyDate` **descending**
  (other groups keep favourites-first). Covered by a `planlist.spec` case.
- **Brand prestige 315 → 405 → 495 → 585 (feat 376):** once **all three** core lifts (bench · deadlift · squat) clear the
  next plate milestone, the "315" badge **prestiges** to that value with escalating gold / platinum / diamond styling + a
  ★. `liftHit(familyId, lb)` generalises the old `lift315`; `prestigeTier()` returns the highest tier every core lift has
  hit (315 = base, falls back to the sparkly 3-digit badge). `applyBranding` rebuilds the badge only on a tier change (no
  animation restart). `test/prestige.spec.mjs`.
- **Username → Profile (feat 377):** the synced-account row in the Data → Cloud Sync card is now a tap target that opens
  the Profile page (the top-bar identity already did). `identity.spec` extended.
- **Explored / unexplored filter in the exercise picker (feat 378):** two picker pills — **✓ Explored** (only movements
  you've actually logged) and **✨ New** (only ones you've never trained) — toggle `modalState.pickerExplored`
  ('all' | 'explored' | 'unexplored'); clicking the active pill clears it. Reuses `buildTouchMap()` (feat 121) — a
  variation is "explored" iff it's in the map — and stacks with the existing mega/sub/equip/fav/search filters and the
  plan-step set. The map is built only when the filter is active. `test/pickerexplored.spec.mjs` (history-based filtering
  both ways + the pills toggle/clear).
- **Always-visible compact section pills (feat 379):** the section quick-nav pills (feat 368) are now a **sticky**,
  single-row horizontal scroller that stays in view while the page scrolls, and each pill shows just its **emoji + a very
  short abbreviation** (`PILL_ABBR`, e.g. Summary→"Sum", Preferences→"Prefs", Reference→"Ref"; the full name rides as the
  `title` tooltip) so the bar stays small. `.reflect-pills` is `position:sticky; top:var(--topbar-h)` (and `top:0` inside
  the full-screen Data overlay), `flex-nowrap` + `overflow-x:auto` (hidden scrollbar); the active pill is auto-scrolled
  into view. `reflectpills.spec` gains a feat-379 case (compact label "📋 Sum" + tooltip "Summary" + sticky/nowrap/scroll).
- **Coach Voice is its own settings page (feat 380):** every spoken-coach setting moved off the crowded *Preferences*
  list onto a dedicated **🗣️ Coach Voice** page (`set-coach`, a Settings leaf): coach **personality** picker + per-coach
  **voice**, **auto-pick coach per workout**, **set-start / set-end annunciations** + cue limits, **audio ducking**, tip
  narration, and the **timed-hold "ready · set · go" cue**. Done by carving three drawer sections via title inserts —
  `🗣 Coach voice` (`coach-voice`), `⏱ Timed-hold cue` (`coach-hold-cue`), and a `More preferences` continuation
  (`more-preferences`, kept on `set-prefs`) — then `SETTINGS_PAGE_SECS['set-coach'] = ['coach-voice','coach-hold-cue']`
  projects them into `#trk-main` (bindings ride along, like the other settings pages). Added to the Settings menu /
  nav pills (`PILL_ABBR` "Coach"). `test/coachpage.spec.mjs` (page exists with a unique emoji; all coach controls
  project to the page and selecting a persona works; Preferences no longer carries them but keeps its general controls).
- **"Last / Prev" variation markers in the picker (feat 381):** each movement (family) in the exercise picker now marks
  which **variation** you used **last time** (`↺ Last`) and the **time before that** (`↺ Prev`), so you can see your
  rotation at a glance. `buildFamilyLastVarMap()` does one pass over history → `famId → {last, prev}` variation uuids
  (newest training day first; within a day, the last-logged variation); `lastDoneBadge(uuid, lv)` renders the pill in the
  picker row's badge strip (primary rows keyed by their family, secondary rows by their primary family). If the same
  variation was used both sessions only `↺ Last` shows; never-trained rows get nothing. `test/lastvar.spec.mjs`
  (map returns last/prev across 3 sessions; the picker renders the two badges; same-variation collapses to Last + an
  untrained row has no badge).
- **Requested missing machines (feat 382):** five via `EXTRA_VARIATIONS` (loggable + reference): **Lat Pulldown (Life
  Fitness Dual Pulley)** (→ lat-pulldown), **Padded Pec Deck** (→ chest-fly), **Behind-the-Back Cable Shrug** (→ shrugs),
  and the **Roc-It Biceps Curl** + **Roc-It Reverse Curl** (the one rocking machine does both → bicep-curl / reverse-curl).
  `test/machinegaps.spec.mjs`.
- **Picker: lagging / neutral / leading muscle-volume filter (feat 383):** a row of pills filters the exercise picker by
  the recent-volume status of the muscle a variation **primarily** trains. `muscleVolStatusMap('muscle')` averages the last
  3 weeks of `getWeeklyMuscleVolume` per muscle and classifies it vs its (weighted) target — **lagging** (< MEV),
  **neutral** (MEV–MAV), **leading** (> MAV); `varVolStatus(uuid, map)` rolls a variation's contribution to muscle level
  and returns its dominant muscle's status. Stacks with the other picker filters; the map is built only when a status
  pill is active. `test/pickerextras.spec.mjs` (status thresholds; the picker filters by status + the pill toggles).
- **Picker: 🎲 random pick (feat 384):** a dice pill picks a random exercise from the **currently-filtered** list and
  starts it (reuses the normal `.picker-var` click path) — for the indecisive; a no-op toast when nothing matches.
  Covered by `pickerextras.spec`.
- **Picker: trended-up / trended-down filter (feat 385):** a simpler variation-level dimension than tracking "neglect" —
  a **Last session:** pill row filters to variations whose **e1RM moved up** (`▲ Trended up`) or **down** (`▼ Trended
  down`) at the most recent session you logged them. `varLastTrendDir(series)` compares the last two training-day bests
  from `buildVarTrendMap`; the filter stacks with muscle-volume + the rest and only builds the map when active.
  `pickerextras.spec` extended (a bench that went up and a squat that went down sort into the right buckets).
- **Cowork POD time becomes a min/max range (feat 386):** the Plan-of-the-Day "Available time" control (cowork hub) is now
  a **2-thumb min/max slider** (`state.podOptions.availableMinutes = {min,max}`, migrated from the old scalar in
  `normalizeState`). Either thumb live-updates the displayed `min–max min` value (paint on `input`, persist on release);
  reuses the feat-374 `.len-slider` styles. The POD channel `INSTRUCTIONS.md` now tells the agent the time is a range and
  to **always include at least one plan that uses most of the maximum** (don't return only short plans — e.g. 75 + 45 for
  a 180-min max — even when recovery is low; bias the long option toward volume/accessory work). `coworkpodui.spec`
  updated (dual-thumb live display + the {min,max} persists) and `coworkexport.spec` (range round-trips through the file).
- **Richer plan-step targets — muscle / head / name-regex (feat 387):** a plan step's `options` could only be a `movement`
  (familyId) or a specific `variation` (uuid). Two new option types broaden what satisfies a step: **`muscle`**
  (`{type:'muscle', muscleId, level:'group'|'muscle'|'head', sec}`) — any variation that trains the chosen muscle group /
  muscle / head, where `sec` decides whether variations that hit it only as a **secondary** target also count (default:
  primary only); and **`regex`** (`{type:'regex', pattern, flags}`) — any variation whose movement/variation **name**
  matches the expression. Helpers `_muscleOpt` / `_regexOpt` / `_safeRegex`; resolution via `muscleLeafIds(id, level)`
  (handles the group-vs-muscle id collision like `biceps`) + `varHitsMuscle(uuid, id, level, sec)` over the head-level
  contribution map. Wired through `stepQualifyingVarSet` (the picker filter + satisfiability), `optionMatchesVar` (step
  allocation / completion), and `optionLabel` (`💪 Chest (group) +2°`, `🔤 /curl/i`). The plan-creator option picker gains
  a 3-way sub-mode toggle (**Movement / variation · Muscle · Name match**): the muscle mode is a grouped group/muscle/head
  `<select>` + a "include secondary" checkbox + a live match count; the name-match mode is a regex input with a live count
  and invalid-pattern guard. `test/steptargets.spec.mjs`.
- **"Exhaustive — every muscle head" seed plans (feat 388):** nine `seed-exh-*` plans (Full Body · Upper · Lower · Push ·
  Pull · Shoulders&Arms · Chest&Back · Anterior · Posterior) that hit **every relevant leaf muscle head** for their split,
  efficiently — big compounds carry the load, isolation only fills the heads the compounds under-stimulate (long by
  design). Also fixed the one head no movement reached: **lower traps** now get contribution from the `rear-delt` family
  (face pulls / Y-raises) in `MUSCLE_CONTRIB`. `test/exhaustive.spec.mjs` proves coverage head-by-head from
  `MUSCLE_CONTRIB`/`toHeadContrib`, using the **intersection** of each step's options so coverage holds no matter which
  variation the lifter picks (+ seed, satisfiability, no dup ids/names).
- **Comprehensive Jump Rope family (feat 389):** a dedicated loggable **`jump-rope-skills`** family (via `EXTRA_FAMILIES`,
  `mega:'cardio'` so it logs through the cardio form) with 15 variations — basic bounce, boxer/alternate-foot skip, high
  knees, skier & bell footwork, criss-cross, single-leg, **double & triple unders**, side swing, **heavy/weighted rope**,
  the new **cordless / ropeless rope**, speed-rope intervals, Tabata/EMOM, and freestyle. Straddles cardio and plyo
  (footwork + power). A distinct id avoids colliding with the existing reference-only `jump-rope` (outdoor) family.
  `test/jumprope.spec.mjs` (loggable + cardio + in reference + searchable incl. cordless).
- **Jump-rope plans + broad-to-specific mix plans (feat 390):** six new seed plans. Two **jump-rope** plans
  (`seed-rope-conditioning` — a pure skip circuit; `seed-rope-iron-hybrid` — lift/skip alternating) built on the feat-389
  `jump-rope-skills` family. Four **mix** plans (`seed-mix-push-funnel`, `seed-mix-pull-hunt`, `seed-mix-arms-zoom`,
  `seed-mix-legs-sweep`) that playfully bounce **movement** steps ("any heavy press") and **muscle / head / regex** steps
  (feat 387: "now the side delt", "the lower traps", "anything with *curl* in the name") from broad to specific toward a
  goal. `planMegaDist` now categorises a muscle-targeted step by its group's training mega (so the mixes land sensibly).
  `test/mixplans.spec.mjs` (seed + every step incl. muscle/regex satisfiable; rope plans use the family; the mixes
  genuinely mix option types incl. a regex; categorisation/estimation don't choke; no dup ids/names).
- **"Inventive cruelty" lower-body plans (feat 391):** four intensity-5 leg punishers in the Squat-Gauntlet spirit —
  **Widowmaker** (the 20-rep breathing-squat protocol, one savage set), **Tempo Torture** (5s eccentrics + dead-bottom
  pauses, constant tension), **Unilateral Inferno** (all single-leg — split squats, pistols, single-leg hinges/calves),
  and **Drop-Set Dungeon** (leg-extension pre-exhaust → squats on dead legs → triple drop sets → a VMO head-target
  sniper). `test/cruellegs.spec.mjs` (seed, intensity 5, satisfiable incl. muscle-target steps, read as Legs, the
  widowmaker is one set, no dup ids/names).
- **"Inventive cruelty" upper-body plans (feat 392):** the same treatment for the push/pull/arms/shoulders — four
  intensity-5 punishers: **Press to Pieces** (chest-fly pre-exhaust → bench drops → burnout dips), **Back
  Annihilation** (pulldown rest-pause → 100-rep row → lats/rear-delt/lower-trap targets), **Gun Show: Hard Arm Session** (21s
  curls → mechanical drop → brachialis/triceps targets → a *curl*-wildcard finisher), and **Delt Roast** (slow heavy
  press → lateral triple-drop → all three delt heads → shrugs). Reuses the muscle/head/regex step model (feat 387).
- **Equipment-constrained plan steps (feat 393):** a movement- or muscle-targeted step can now also pin an **equipment
  category** (BB/DB/KB/cable/machine/BW) — `_mvOpt(fam, equip)` / `_muscleOpt(id, level, sec, equip)` carry an optional
  `o.equip`, and `stepQualifyingVarSet`/`optionMatchesVar` filter the qualifying set through `varMatchesEquip`. Equipment
  is family-level, so the matcher is a title-keyword heuristic ("…DB…", "goblet", "cable") with a family-`equip`
  fallback for un-hinted names. The option-picker gains an "equipment" `<select>` (movement & muscle modes; a specific
  variation already implies its gear). The **Dumbbell Corner / Bench + Dumbbells** plans are now DB-locked and the
  **Kettlebell** plans KB-lock their carry/core steps (the bell moves were already family-locked).
- **Gym sub-area confinement plans (feat 394):** seed plans that never leave one zone, built from regex steps (finer
  than the six equipment buckets) and equip-constrained movements — **Turf Zone Only** (sleds/ropes/carries),
  **Preacher Stand Lockdown** (every angle the pad allows + the off-label triceps/rear-delt tricks), **Squat Rack &
  Barbell** (barbell-locked squat/press/pull/curl), **Roc-It Circuit** (the whole plate-loaded line), and **Smith
  Machine Solo**. `test/equipsubarea.spec.mjs` covers both 393 & 394 (equip step is strictly narrower and all-matching;
  DB/KB plans still satisfiable + constraint present; sub-area plans seed + satisfiable + no cross-zone leaks; no dups).
- **Quick Pick reshuffle + usage (feat 395):** the ⚡ Quick Pick block (feat 226) gains a **🔀 Shuffle** button and a
  per-suggestion **usage line** ("3× done · last 4 days ago" / "Not run yet"). `recommendPlans(minutes, limit, offset)`
  now rotates a `limit`-wide window through the score-ranked list (wrapping) so each shuffle reveals the next-best-fitting
  plans instead of re-showing the same three; the offset (`_qpShuffle`) resets when the time budget changes or the
  overlay reopens. The usage line reuses `findPlanExecutions` (count + most-recent completed session) and `fmtDate`.
  `test/quickpickshuffle.spec.mjs` (rotation yields distinct triples; the block has the shuffle button + usage line;
  a seeded pair of completed sessions surfaces as "2× done" with the newer run as last).
- **Mega filter as one cycling toggle (feat 396):** the picker's six All/Push/Pull/Lower/Core/Full pills collapse to a
  **single toggle button** — a tap cycles to the next category (wraps All→Push→…→Full→All) and a **long-press reverts to
  All**. Reuses `attachTrackerPress` (short tap = cycle, hold = reset, with the existing fill-ring feedback) and
  `MEGA_ORDER`; the button label shows the current category (with a ▸ when filtered). Only the Tracker picker's
  `.pill[data-mega]` changes — the Reference/cardio `.mega-pill` rows are a separate control, untouched.
  `test/megatoggle.spec.mjs` (one pill not six; tap advances the category + label; a 2s hold resets to All).
- **Every picker filter is a cycling toggle (feat 397):** the same philosophy applied across the whole exercise picker —
  **sub-group, equipment, explored/new, muscle-volume status, and last-session trend** each collapse from a pill group
  to a single toggle (tap = next state, hold = reset to "off"). One `PICKER_CYCLES` config drives both render
  (`pickerCyclePillHtml`) and wiring (`bindPickerCycles` → `attachTrackerPress`); dynamic dimensions (sub/equip) read
  their states from `SUB_FILTERS`/`EQUIPMENT`, and a dimension with only the "all" option (e.g. Sub when Mega = All)
  renders nothing. Five pill rows collapse to two. `test/pickercycles.spec.mjs` (no old multi-pill rows remain; equip
  cycles through `EQUIPMENT`; the sub toggle appears only once a category is chosen) + the feat 378/383 specs rewritten
  to the toggle. NB: the Reference tab's many-option `.mega-pill` filters are intentionally left as pill rows (a 10-way
  cycle is slower to reach a specific category than a direct tap) — convert later if desired.
- **"Use plan" confirmation sheet (feat 398):** tapping **Use** on any plan now opens a confirm sheet (built on the
  `choice-backdrop`/`choice-sheet` dialog) with **warm-up** and **cool-down** toggles (seeded from the feat 311
  plan-defaults) and a **½× / 1× / 2× volume** segment. `planUseForWorkout` became async — it awaits `planUseDialog`
  and applies the choice: `s.bookends` for the warm-up/cool-down and `s.planScale` (0.5/2, omitted at 1×) for the
  volume. `_scalePlan(plan, scale)` multiplies every step's set count (min 1, rounded) and is applied at every
  session→plan resolution — the live HUD (`getActivePlan`), the execution view, and the scoring/finalize paths — so the
  HUD, completion gating and score all reflect the scaled volume; the saved plan is never mutated, and bookends are
  added *after* scaling so they stay fixed. `test/planbookends.spec.mjs` extended (the dialog seeds from planDefaults and
  applies the choice; ½/2× produce the right per-step counts; Cancel starts nothing) + the cowork POD spec updated to
  accept the sheet.
- **12h location cache + missing-location backfill (feat 399):** `captureWorkoutStartLocation` now passes
  `maximumAge: 12h` to `getCurrentPosition` (a device-cached fix may be reused, but never one older than 12 hours) and
  stamps the fix's *own* timestamp (`pos.timestamp`) so staleness is honest. When the live read **fails / is denied /
  is unavailable**, it looks for a missing location: `recentCachedLocation()` returns the most recent still-fresh (≤12h)
  `startLoc` from another session and backfills it (marked `cached:true`), so a session still records roughly where it
  happened — but a real fix is never overwritten, and a >12h-old fix is ignored. `LOCATION_MAX_AGE_MS` / `_locationFresh`
  centralise the 12h rule. `test/locationcache.spec.mjs` (freshness boundary; maximumAge = 12h; backfill from a 3h-old
  session but not a 13h-old one; a live fix is never clobbered).
- **Idle workout-page review slideshow (feat 400):** when **no workout has been started today**, the workout page shows
  a compact auto-rotating card (`#wo-review`) cycling through review info — **Today's Readiness** (feat 299),
  **Recovery** (fresh vs recovering groups, feat 262/266), **weekly Volume** (muscles behind/ahead of target, feat 383),
  **ready-to-progress** lifts (feat 215), **last workout** (date · grade · sets), and **program streak** (feat 282).
  `workoutReviewSlides()` builds only the slides that have data; `bindWorkoutReview` rotates every 6s (self-clearing once
  off-screen so timers never stack), dots jump between cards, and tapping opens that card's detail view
  (`navTo` volume/log/progression). Gated on `todaySessions.length === 0`, so it disappears the moment a workout starts.
  `test/workoutreview.spec.mjs` (slides build from history incl. Recovery; shows idle with one active slide + a dot each;
  hidden once a session exists today; dots switch slides; tapping navigates).
- **Life Fitness glute kickback machine (feat 401):** requested missing machine — a plate-loaded/selectorized standing
  glute kickback added via `EXTRA_VARIATIONS` on the **Glute Accessories** family (loggable + mirrored into the
  reference docs), distinct from the existing Cable Glute Kickback. `test/glutekickback.spec.mjs`.
- **Settings default-expanded + Device / Analytics pages (feat 402):** two changes to the multi-page settings split.
  (1) Settings sections now default **EXPANDED** (reversing feat 289) — with settings spread across more pages, an
  undefined collapse state opens the section; only an explicit `true` (user collapsed it) closes it. The rule lives in
  three spots — `decorateSettingsSections`, `applySettingsFilter`, and `_relocateSettingsPage` — all flipped to
  `=== true`. (2) Two new settings pages carved out of Preferences: **📱 Device** (`set-device` → shake-to-open + HR
  auto-connect, phone sensors/hardware) and **📊 Analytics** (`set-analytics` → live-score-after, pace-analysis-after,
  and the Live Dashboard cards). The shake/HR/live-score/pace rows moved into new `device`/`analytics` drawer sections;
  `SETTINGS_PAGE_SECS`, the Settings menu children, the `PAGES` leaf defs and the breadcrumb abbreviations gained both.
  Moved rows keep their live bindings (per-element, not delegated, so relocation preserves them). `settingscollapse.spec`
  reversed to the expanded default; `settingspages.spec` extended (pages registered; default expanded; live-score/pace
  on Analytics not Preferences and still wired; Device page has the shake/HR section).
- **Auto-end fully clears the live timers (feat 403):** the auto-inactivity end (`maybeAutoEndActive`) previously only
  stamped `endedAt` — it skipped the wrap-up a manual end does, so the rest-timer bar and ⏱ elapsed stat could linger.
  It now runs `finalizePlanExecution` + `stopMetronome` + `releaseWakeLock` + `refreshRestBar`/`refreshTopbarLive`, and
  the 1 s `restTick` calls it too (not just the workout page render), so an inactive workout auto-ends and its timers
  clear even from another page. `render()` also refreshes the topbar-live stat each pass. `endtimer.spec` extended.
- **All-jump-rope HIIT + Small/Medium/Large size sheet (feat 404):** a new **Jump Rope Tabata** HIIT block (20s/10s × 8,
  cycling boxer skip · high knees · skier · basic bounce — all `jump-rope-skills`). Starting any block now opens a
  confirmation sheet offering **Small / Medium / Large**: `_hiitSized(block, factor)` scales the round count (or, for a
  single-round AMRAP, the work seconds); `hiitStartDialog` presents it via `choiceDialog`. `test/hiit.spec.mjs` updated
  (7 blocks; start confirms a size then opens the runner; all-rope block; S/M/L scaling incl. AMRAP work).
- **Data page becomes a normal settings page; Cowork/Strava split off; archived settings hidden (feat 405):** the Data
  Management full-screen overlay (`#data-page` + its "Done" header + the `#drawer-data-wrap` relocation) is gone —
  `set-data` is now an ordinary `renderSettingsPage` sub-page that projects its data sections into `#trk-main` like
  Preferences (via `SETTINGS_PAGE_SECS` + stable `data-sec-id`s on each section). **AI Cowork + Strava reconciliation**
  (plus the AI Brief Export it builds on) moved to a new **🤝 Cowork & Sync** page (`set-cowork`). The archived
  **legacy file auto-save/load** disclosure now renders **only when it's actually enabled** — new users never see the
  retired setting, but anyone still using it can turn it off (gated by an inner conditional so the surrounding
  Biometrics/AI sections in the same `autoSaveSupported()` branch are unaffected). `openDataPage`/`closeDataPage`/
  `_syncDataOverlay` are shims. Specs updated across datapage / dataexport / sync / infoexport / reflectpills /
  settingspages; `set-analytics` emoji changed 📊→📉 to stay unique (router test).
- **Preferences kitchen-sink split: Session / Metronome & Cues / Library pages (feat 406):** the last oversized
  settings page — `set-prefs` still bucketed 8 drawer sections — is split down to just *Language / Preferences /
  More preferences* (general app behaviour: units, read-only, confirmations, press timings, tips, weight limit).
  Three new `renderSettingsPage` sub-pages take the rest: **💪 Session** (`set-workout` → the whole *Workout Session*
  section: auto-end, plan bookends, rest timer, wake-lock, numpad, RPE/RIR, rest cues, abandon), **🎵 Metronome & Cues**
  (`set-metronome` → *Metronome* + *Rest timer cues*) and **🗂️ Library** (`set-library` → *Categories* visibility +
  *Reference*: glossary view, hidden movements, custom variations). Same mechanics as feats 187/402/405 — only
  `SETTINGS_PAGE_SECS`, the Settings menu children (ordered Profile · Cosmetic · Prefs · Session · Metronome · Coach ·
  Device · Analytics · Library · Data · Cowork · Help · About), the `PAGES` leaves and `PILL_ABBR` changed; the drawer
  template and bindings are untouched. `settingspages.spec` updated (prefs bucket shrunk; new pages carry exactly
  their buckets; a moved control — auto-end minutes — still wires).
- **Shared volumetric figure engine (feat 407):** one body model now drives every wireframe consumer. The engine
  (`figBodyShapes` + friends, script #1) turns joints + `avatarProportions` into primitive shapes — a torso polygon
  (spine strip with shoulder/chest/waist/hip half-widths, pelvis crotch vertex, connecting neck capsule on posed
  torsos) and **tapered limb capsules with real width** (`figCapsulePath` outlines; upper/forearm scale with `armW`,
  thigh/shin with `thigh`/`calf`) plus 2-bone IK (`figIk`) for elbows/knees. Shapes carry SVG path strings, so
  `figSvg` (SVG) and `figCanvas` (canvas, via `Path2D`) draw byte-identical geometry — the heat maps and the replay
  animation are literally the same body. `anatomyOutline` is rebuilt on it: **classic = the default-proportioned
  volumetric build** (stick arms/legs are gone), profile feeds gender/BMI/tape in; all landmarks (head 12r7,
  shoulders 30-33, hips 95, knees 138, ankles 178) are unchanged so `ANATOMY_REGIONS` ellipses and headgear stay
  aligned. `avatar.spec` updated (classic torso prefix survives; 4 arm + 4 leg capsules; old stick path gone);
  `test/motionfigure.spec.mjs` covers the engine.
- **Exercise motion library + reference animations (feat 408):** `MOTIONS` holds full parametric per-view motions
  (t ∈ 0..1 across the rep, IK joints, equipment to scale): **bench-press** (side: lying on the bench + rack,
  J-curve bar path, plate disc edge-on; front-from-above: fixed barbell grip, elbows flare at the chest and the
  arms foreshorten at lockout — dumbbells converge instead), **biceps-curl** (side: pinned elbow, forearm arc,
  lean-back cheat; front: bar/dumbbells track the rising wrists) and **lat-pulldown** (back: wide bar from the
  overhead pulley to the upper chest, elbows driving down-out, seat below; side: lean-back through the pull, thigh
  pad, cable + tower). `motionForVariation` maps the dev set — `bb-flat-bench`/`db-flat-bench`, `bb-curl`/`db-curl`,
  `standard-pulldown` — equipment-accurate. The **full reference** embeds a `motionPanelHtml` card in each mapped
  variation body (`🏃 Motion` + one pill per profile; `motionSetView` switches); a self-stopping rAF loop
  (`_motionLoop`, cosine rep cycle via `motionPhase`) repaints every **visible** `.motion-stage` and re-arms on
  `renderRef`. More variations onboard by adding a `MOTION_VARS` row (+ a motion if the pattern is new).
- **Timelapse replay rides the same engine (feat 409):** the wireframe panel state carries `mv = motionForVariation`
  per set event; matched exercises replay their full **side-view motion with equipment** on the GIF/video composite
  (`motionPoseShapes` → `figCanvas`), still alternating rep extremes frame-to-frame (`phase` 0/1). Generic exercises
  keep `tlPose`/`tlPoseJoints` buckets but `drawFigure` now fleshes the skeleton out volumetrically through the same
  `figBodyShapes`, so the replay figure matches the heat-map body everywhere. `motionfigure.spec` (engine, registry,
  equipment, mapping, reference embed, timelapse threading + painted-pixel canvas check).
- **Figure polish: faces, caps, shoes, muscle silhouettes, activation colour (feat 410):** four upgrades to the
  shared figure engine. (1) **Muscle shape** — `figMusclePath` replaces straight capsules: segments taper toward the
  wrist/ankle with the belly bowing out at 42% length (biceps/thigh/calf silhouettes); `figTorsoStrip` smooths its
  sides through the chest/waist points and `figStandingTorsoPath` gains pec-bulge / waist-pinch / hip-flare curves
  (the `M 38 30 Q 50 24 62 30` neck-dip prefix is untouched, so heatmap alignment + avatar.spec hold). (2) **Head
  orientation** — `figHeadDeco` puts a baseball cap (crown arc + brim pointing where the face points), an eye, a nose
  wedge (front views: two eyes + mouth; back views: cap only) on any pose that declares `J.face`
  (front|back|left|right|up). (3) **Shoes** — leg `foot` points render as thicker shoe capsules on decorated poses.
  (4) **Muscle activation colour** — each motion declares `act` ({torso+torsoZone, upArm, foreArm…}); active limb
  segments fill with `hsla(6,78%,55%,α)` and the trunk gets **bilateral zone blobs** along the spine (pecs at 0.26
  for bench, lats at 0.45 for pulldown), with α scaling toward contraction (`o.pulse` = u). Both renderers honour
  `fillCol` (SVG fill attr; canvas `Path2D` fill), so the reference animations AND the timelapse replay glow the
  same. The anatomy/heatmap outline stays undecorated and unfilled — no face/cap/shoes (`J.face` unset) and no
  activation (heat maps already encode training volume). `motionfigure.spec` +3 tests (decorations incl. clean
  anatomy, curved bellies/trunk, activation pulse + zone placement + unlit legs).
- **Major commercial languages + Croatian (feat 411):** nine new `I18N` dictionaries — **Spanish, German,
  Italian, Portuguese, Russian, Chinese (simplified), Japanese, Korean and Croatian** — on the feat-61/222
  machinery, each covering the exact French key set (UI chrome, navigation `page.*` titles, the Body page;
  the reference/coaching corpus deliberately stays English, flagged in `settings.languageSub`). French was
  topped up with the pages added since feat 222 (`set-workout`/`set-metronome`/`set-library`/`set-device`/
  `set-analytics`/`set-coach`/`set-cowork`, hiit, summary, focus, split-planner, media-gallery) — the same
  keys ship in all ten dictionaries. The Language picker builds from `LANGUAGES`, so nothing else changed.
  **RTL languages (Arabic, Hebrew) are deliberately excluded** — the layout has no `dir="rtl"` support; adding
  them means mirroring work first. `i18n.spec` gained a feat-411 case (registration, per-dictionary key parity
  vs French, live switching incl. Croatian + Chinese, picker options).
- **Motion wireframes for ALL variations (feat 412):** the feat-408 dev set (3 bespoke motions) generalizes to
  **every exercise variation** (~880, incl. runtime-added families). ~30 new **pattern templates** join MOTIONS —
  squat (side+front, IK knees, back-bar/goblet/rails), hinge/deadlift (torso arc, plate rides the shins to the
  floor), row, vertical-press (side+front), lateral/front raise, rear-delt, chest fly (top-down arc), pullover,
  triceps pushdown (pinned elbow + cable), dips, push-up (prone, `face:'down'`), pull-up (back+side, body rises
  to a fixed bar), shrug, leg-press (reclined + sled + rail), leg-extension/leg-curl (pad rollers), calf-raise,
  lunge (split stance, both knees IK), hip-thrust (bench + bar over hips), crunch (torso arc), plank, back-ext
  (45° hyper), run (alternating gait via the 0→1→0 rep wave), bike (crank + wheels + pedaling IK), row-erg
  (sliding seat + flywheel), jump (crouch→airborne), carry, oly (2-phase pull→lockout), mobility, hold, generic.
  Assignment: `MOTION_VARS` per-variation overrides → **`FAMILY_MOTION`** (family → [template, default equip,
  opts]) with **`_motionEquip`** inferring dumbbell/kettlebell/band/cable/machine/barbell/bodyweight from the
  variation title. `opts` carries `tilt` (incline +18° / decline −12° rotate the bench-press scene via
  `_figRotPt`) and per-family `act` overrides (e.g. wrist-curl lights forearms); opts thread through the
  reference stages (`data-mopts`) and the timelapse replay. Only the four plan-template families
  (splits/sessions/WODs/warmups) are excluded — they're lists, not movements. `motionfigure.spec`: 100%-coverage
  + every-template-renders-and-animates case; the reference now carries one animated stage per rendered variation
  (750+). New patterns onboard by adding a FAMILY_MOTION row; new families fall back the same way.
- **Roc-It + seated machine stations (feat 413):** first-pass wireframe correction — the Roc-It line was
  rendering as free-weight motions (a lying barbell bench for the Roc-It chest press). Three new SEATED-station
  templates: **machine-press** (weight stack, seat + back pad, pivoting press lever + handle; `opts.angle` aims
  the press — flat 0° / incline 35° / decline −18° / shoulder 70°), **machine-row** (faces the stack, chest
  support pad, handles pulled to the ribs) and **machine-back-ext** (seated, back roller on a pivot arm, shin
  roller, torso reclines against it). `opts.rock` adds the **Roc-It signature rocking seat** — the upper body +
  back pad tilt through the rep (press: rocked back at extension; row: rocks back through the pull). All six
  `roc-it-*` variations map explicitly with `rock:1`; a new `FAMILY_MACHINE` override routes ANY variation in
  the press/row/back-extension families whose equipment resolves to 'machine' (fixed / MTS / plate-loaded /
  selectorized) onto the seated templates — **except Smith machines**, which stay on the bench (they are the
  free-weight motion on rails). `motionfigure.spec` feat-413 case (all six Roc-Its, fixed/MTS coverage, Smith
  exception, station parts drawn, the seat actually rocks).
- **Careful redo of every 'machine' variation (feat 414):** completing the feat-413 correction across all
  ~44 machine-titled variations (incl. the EXTRA Roc-It/Life-Fitness additions). Seven more station templates:
  **machine-curl** (preacher pad + lever), **machine-triceps** (elbows on pad, forearm presses the lever down),
  **machine-pullover** (Nautilus cam arc overhead → lap), **pec-deck** (front view, forearm pads sweep together),
  **machine-abduction** (`opts.dir` ±1: knees push apart / squeeze together against pads), **machine-crunch**
  (chest roller + overhead handles), **reverse-hyper** (legs pendulum under the high pad), **machine-kickback**
  (standing, leg drives the roller back), **inverted-row** (body under the fixed bar). In-template machine
  branches: lateral-raise (elbow pads + levers + side stacks), shrug (shoulder pads, no bar), calf-raise
  (barbell/Smith load rides the SHOULDERS; machine adds the rail), hip-thrust (padded glute-drive belt),
  dips/pull-up (`opts.assist` knee platform), squat (`opts.anchor` sissy-bench foot anchor), curls
  (`_figSideLoad(equip)` — cable curls hold a handle, not a plate). `FAMILY_MACHINE` extended (curl families,
  fly→pec-deck, abs/obliques→machine-crunch, triceps→machine-triceps, glute-accessories→machine-kickback);
  gym brand names (Life Fitness / Nautilus / Cybex / Hoist / Technogym / Precor / Hammer Strength) now imply
  'machine' in `_motionEquip`. All 14 Roc-Its covered (dip = press-down station, ab/oblique = crunch station).
  `motionfigure.spec` feat-414: blanket every-machine-draws-its-station assertion + spot checks.
- **Brief-matching wireframes for free-weight variations (feat 415):** the animation now honours what the
  variation's NAME promises. **`_motionMods(title)`** infers brief modifiers alongside equipment: rep **tempo**
  — 'pause' (paused/Spoto/Anderson/pin/dead-stop) makes the rep clock DWELL at the bottom for ~20% of the cycle
  via **`motionStageU`** (per-stage `data-tempo`, works in every template), 'hold' (isometric/wall-sit/static)
  stays contracted with a breathing flutter, 'slow' (tempo/negatives/eccentric) spends 70% of the cycle lowering;
  **grip/stance width** (close/diamond ×0.68, wide/snatch/sumo ×1.3) scales the hands in bench-front, pulldown-
  back and pull-up-back views and the stance in squat-front; **bench specials** — floor press (no bench/rack,
  legs out, ROM ends at the floor), Larsen (legs extended, feet off the floor), Spoto (bar stops just above the
  chest), deficit push-up (hand blocks, chest sinks below them). The reference panel titles surface the brief
  (⏸ pause at bottom / ⏱ iso hold / 🐢 slow eccentric). Deliberate non-modifiers: **Iso-Lateral** (Hammer
  Strength's independent arms) and **21s** (partials). Cross-listed push-ups (bench/triceps/plyo/TRX families)
  now animate as push-ups via id-keyed `MOTION_VARS`; Sumo Squat (adductor family) is a wide-stance squat, not
  a leg-extension. `motionfigure.spec` feat-415 (modifier inference, tempo-clock dwell/hold/slow, grip geometry,
  floor-press scene, badges).
- **Bodyweight designation from the equipment solver (feat 416):** motion equipment now defers to
  **`autoSetupKind`** (the feat-223 per-variation loading-tool oracle): a variation with NO loading tool renders
  **empty-handed** even when its family defaults to barbell/dumbbell (wall sits, inverted rows, muscle-ups,
  L-sits, iso holds…). Two guarded exceptions keep their load: **bands/TRX** (no setup tool, but the band IS the
  load) and **loaded carries/holds** (farmer/yoke/zercher/suitcase/sandbag/waiter/thick-bar/Hercules/curl-hold —
  logged by time/distance so the solver has no tool, but a farmer's walk without weights is just a walk). All
  templates with hardcoded loads (bench/press/curl fronts, fly, shrug, oly) gained `none` guards so bodyweight
  variations never hold a phantom plate/dumbbell in ANY view. `motionfigure.spec` feat-416 (blanket
  no-phantom-loads sweep across every none-equip variation × view + the designation spot checks).
- **Exercise-sheet tips carousel (feat 417):** the log sheet's collapsible tips area (retitled *💡 Tips &
  Insights*) is now a four-slide CAROUSEL — **💡 Tips** (the existing concise/full tip blocks + reference link),
  **🏃 Motion** (the feat-408 wireframe animation panel with its view pills, animated by the shared rAF loop),
  **📈 Trends** (the feat-270 trend peek — sparkline + e1RM/best/Δ — moved in from below the media row; tapping
  it still opens full trends, and the old `#trk-ex-trends-btn` 📈 button is REMOVED — the slide replaces it) and
  **🕓 History** (`exHistoryPreviewHtml`: the last 3 sessions of this exercise — date · sets · volume). Tab pills
  switch slides; the choice persists across the sheet's per-set re-renders via `modalState.exCarousel`. The 📖
  Full/Concise mode toggle stays in the header (it shapes the Tips slide). `test/excarousel.spec.mjs` (tabs,
  default visibility, motion stage paints for the picked variation, peek → full trends, history rows, slide
  survives re-render); `trendfocus.spec` entry-point case updated to the Trends tab.
- **Carousel absorbs concise/full, alternatives + the brief (feat 418):** the feat-417 carousel grows to SEVEN
  slides — **💡 Tips** (concise blocks) · **📖 Full** (the reference deep-dive that used to hide behind the
  concise/full header toggle: position table, general + variation setup/movement/mistakes, programming, UUID) ·
  🏃 Motion · 📈 Trends · 🕓 History · **⇄ Alts** (`computeAlternatives` + `altCue` from the reference — same
  stimulus, swap when crowded, with gym-availability pills) · **🎧 Brief** (`variationPodcast` segs rendered as
  READABLE text with a "play aloud" link; the media-row 🎧 button still plays it). The header mode toggle is
  gone (`_modalTipsModeChange` kept as a shim that selects the matching slide); the Settings → *Tips detail*
  preference now picks the DEFAULT slide on modal open (full → 📖). `excarousel.spec` extended (7 tabs, Full/
  Alts/Brief content, default-slide setting); `tipposition.spec` re-anchored to the Full slide.
- **Requested machines, token search, page-behaved Exercise screen, step popup (feat 419):** a batch of
  device-feedback fixes. (1) **Token search** — the picker and Reference searches required one contiguous
  substring, so "life fitness glute" found nothing; `searchMatchTokens` makes every word match anywhere, any
  order (this was the "can't see the LF glute kickback" mystery — it was present but unfindable). (2) Three
  requested machines added via `EXTRA_VARIATIONS`: **Lying Ab Crunch Machine** (abs-dynamic; the crunch motion
  gained a machine branch — bench pad, chest roller on a lever, stack — so the LYING machine isn't rendered
  seated), **Fixed Back Extension Machine** (→ machine-back-ext) and **Incline Plate-Loaded Leg Press** (→ the
  45° sled). (3) **Exercise is a NORMAL SCREEN**: no slide transform, shown/hidden via display, NO dimming
  backdrop, and the page behind is frozen with an iOS-proof body pin (`_lockBodyForSheet` — `overflow:hidden`
  alone doesn't stop iOS touch scroll, which is why recovery info kept scrolling behind the sheet). (4) A
  plan-step tap now opens an INFORMATIONAL popup listing the step's compatible variations
  (`showStepVariationsPopup`) instead of jumping into the picker — starting stays on the option pills.
- **Reference-set target buttons + best-e1RM baseline (feat 420):** the verbose feat-234 "🎯 Aim for W×R"
  blurb is retired from the log sheet. In its place, `exBestSets` scans the exercise's history once and offers
  one-tap weight-prefill buttons — **↩ previous top set · 🏆 all-time best by e1RM · 🏋️ all-time max weight ·
  🔁 all-time max reps** — deduped by weight (identical references collapse into one button); the tap behaviour
  is the feat-247 prefill (weight only, reuses the open set). The baseline cards keep ▼ lighter / ▲ heavier and
  gain a **⭐ Best e1RM** card showing the record e1RM, the set that owns it, and the reps needed at the
  CURRENTLY-ENTERED weight to at least match it (r = 30·(e1RM/w − 1), the e1RM formula inverted); it shows even
  when the entered weight already has a baseline. `progsheet.spec` rewritten for the buttons + e1RM card;
  `planpicker`/`exercisepage` gained feat-419 cases.
- **Variation-specific media dot (feat 421):** the Exercise-screen media button's list mixes the variation's
  own clips with the parent movement's (feat 251), so "▶ Watch…" never said WHICH level the media lives at.
  Now a small `var-media` dot (5px `::after`, currentColor) appears on the button — with a tooltip — exactly
  when `getExerciseMedia(varUuid)` is non-empty; movement-inherited media alone lights the button but earns
  no dot. One render-template conditional + one CSS rule; `exscreen.spec` covers none / movement-only /
  variation-owned.
- **All-weights table popup (feat 422):** a **⤢** button at the end of the target-row (feat 420) opens a
  sortable table of EVERY weight ever logged for the variation. Per weight: all-time best e1RM, the most
  recent use, and the last-90-days best — each with its date — plus two PR-odds indices: **PR wt** (beating
  that weight's own e1RM record) and **PR all** (beating the variation's all-time e1RM at that weight). Odds
  = logistic((predicted reps at w) − (reps needed)), prediction from the 90-day-best e1RM (fallback:
  all-time), k=1.5 — a heuristic, not a fitted model. Any column header sorts (tap again to flip); tapping a
  row closes the popup and prefills that weight via the shared `prefillTargetWeight` (feat 247 semantics —
  reps stay yours to log). `exWeightRows` is the pure aggregator; covered in `progsheet.spec`.
- **Hold auto-stop (feat 423):** timed holds (plank / dead hang…) can stop their own count-up. Two
  independent opt-in triggers live in Settings › Device, armed only while a hold-timer button is live:
  **📴 pickup** — `makePickupDetector` (pure closure, unit-tested like `makeShakeDetector`) fires on many
  off-baseline accelerometer samples in a rolling window, with a settle grace so putting the phone down
  doesn't trip it; **🎙 stop word** — a configurable spoken word via the Web Speech API, with a settings
  **Test** button that listens ~6 s and confirms recognition (and pre-grants the mic). Each trigger
  subtracts its OWN configurable buffer from the reading (default 1 s: picked up at 31 s → 30 s logged;
  floor 1 s). None / either / both may be on; whichever fires first logs the hold via the same
  `commitSetField` path as tapping the button. iOS motion permission is requested from the toggle's tap
  (mirrors shakeNav). `holdauto.spec` covers the detector, both buffers, arm/disarm lifecycle, transcript
  matching, and the settings rows.
- **Vulnerable records in the picker (feat 424):** a 🎯 badge on picker rows whose all-time e1RM record was
  set MORE than 90 days ago yet the last-90-day best comes within 5% of it — one good day takes it, so
  record-hunting starts at the pick. `buildVulnerableRecordSet` is one pass over history (same batched
  pattern as `buildVarTrendMap`); fresh records (set inside the window) and out-of-form variations get no
  badge. Cutoffs (5% / 90 d) are deliberate simple constants. Covered in `vulrecord.spec`.
- **Horizontal calf raise (feat 425):** requested missing machine — the seated horizontal-sled calf press.
  Two `EXTRA_VARIATIONS` on the calf-raise family (the feat 382/419 pattern): **Horizontal Calf Raise
  (Machine)** and **Single-Leg Horizontal Calf Raise (Machine)** — separate variations rather than a
  sub-option so each keeps its own history/PRs (single-leg runs far lighter), mirroring how Standing vs
  Single-Leg Calf Raise already coexist. Loggable, documented in Reference, token-searchable
  ("horizontal calf"); covered in `machinegaps.spec`.
- **Quarter-step plan volume (feat 426):** the feat-398 Use-plan dialog's volume row grows from ½×/1×/2×
  to **½ · ¾ · 1 · 1¼ · 1¾ · 2** (requested). `_scalePlan` already handled arbitrary factors
  (round, min 1) so only the `scales` array and the start-toast changed — the toast now reports any
  non-1 factor ("1.75× volume") instead of hard-coding halved/doubled. Covered in `planbookends.spec`.
- **Navigation closes the Exercise sheet (feat 427):** with the Exercise sheet open (a body-pinned
  normal screen since feat 419), tapping the 🔥 Workout or 🗺️ Plan shortcut tab changed the page
  INVISIBLY underneath it. One guard in `navTo()` now closes the sheet (same path as its ✕) before any
  page navigation; the ✍️ Exercise tab is unaffected (its legacy-opener branch returns earlier). Flows
  that already closed the sheet explicitly (`openReferenceFor`, `openTrendsFor`) are now just redundant,
  not broken. Covered in `exscreen.spec`.
- **Objective set tier (feat 428):** next to the history-relative overload tag, each completed set can
  carry a 🌍 chip grading it against POPULATION strength standards for the user's own biometrics:
  **Light / Average / Heavy / Elite / Inhuman**. `objectiveSetTier` requires gender + a bodyweight entry
  (else NO read); e1RM÷bodyweight is compared to `STRENGTH_STANDARDS` — strengthlevel-flavored cutoffs
  for ~23 big families (ponytail: indicative, not fitted; machines vary by brand). Female ×0.65,
  'other' ×0.82, masters drift −0.8%/yr past 35 (floor 0.6), dumbbell variations ×0.4 (one DB ≈ 40% of
  the barbell total; per-hand families like lateral raise are tabled per-DB). Height is deliberately
  unused — the bodyweight ratio absorbs body size and no credible height-adjusted standards exist.
  Rendered in both set-row paths (full render + live input update). Covered in `objtier.spec`.
- **Fix logged weights (feat 429):** history repair for the "logged the machine's TOTAL instead of one
  stack/dumbbell" mistake (e.g. a month of MTS presses at double weight). 🛠 in the feat-422 all-weights
  popup opens a sheet: factor pills ×½ / ×2 / custom, range 30 d / 90 d / all-time, a live dry-run
  preview ("N sets across M sessions"), then a danger-confirm. `rescaleVariationWeights(varUuid, factor,
  sinceMs, apply)` is one pass over sessions — variation-scoped (a logging convention spans subs),
  skips cardio/empty sets, re-stamps only touched sessions' `updatedAt` so the sync merge (feats 95/324)
  carries the fix across devices. Covered in `fixweights.spec`.
- **Single-implement flow plans (feat 430):** a SEED_PLANS tranche of seven sessions doable with ONE
  implement and open space — three mace (Foundations · Full Body · Rotational Engine) and four
  kettlebell (Swing & Get-Up · Clean, Press & Squat · Ballistic Engine · Mobility & Control). Every step
  pins a REAL variation uuid (feat-175 lesson) from `mace-club-work` / `kettlebell-specific`, so the
  plans stay implement-pure by construction — `flowplans.spec` asserts each pinned uuid resolves to the
  expected family and every step is satisfiable.
- **100-minute morning trio (feat 431):** three seed plans — **Morning Pull / Push / Lower (100 Minutes)** —
  sized so `estimatePlanMinutes` reads ~105 (its 15-min rounding's closest step to 100: 36-37 sets,
  9-10 steps each) that TOGETHER cover every major muscle family: both pull angles, rear delts, traps,
  full arm + forearm block, all pressing angles + serratus, quads/hams/glutes from two angles, calves,
  lower back and a core slot on each day. `flowplans.spec` asserts the ~105 sizing and the union
  coverage list.
- **Prominent all-weights opener (feat 432):** the feat-422 table hid behind a tiny ⤢ that only rendered
  when reference-target buttons did — reported unfindable. Now a full-width accent button ("📊 All
  weights — records & PR odds") renders below the target row whenever `exWeightRows` has any rows,
  independent of the target buttons. Same `trk-wt-expand` id, same binding, same popup. Covered in
  `progsheet.spec` (prominent class, outside the target-row, opens the table).
- **Punishment plan (feat 433):** requested — a seed plan that hits legs, glutes, abs and the hips VERY
  harshly. `seed-punishment-lower` (intensity 5, 40 sets / 10 steps ≈ 105 min): heavy squat + sled +
  walking lunges, hamstring/quad burnouts, heavy hip thrusts, then BOTH hip lines (abductions AND
  adductions) and a two-stage ab finish. Covered in `flowplans.spec`.
- **Per-exercise max weight (feat 434):** a ⚖️ chip beside the exercise note sets a cap for ONE
  variation ("where this machine's stack tops out") — `state.exerciseMaxW[varUuid]`, stored raw in the
  display unit like set weights, 0 clears. `effectiveMaxW(varUuid)` = global limit tightened by the cap,
  and every entry-validation path now uses it (`isSetFeasible`, `isSetValid`, the red input style, the
  feat-364 save flow — so the cap inherits soft-warn/hard-block behaviour and the dialogs name the cap
  when it's the binding limit). Suggestions clamp at the source (`suggestedWeightForVar`) and reference
  buttons/table rows prefill AT the cap when history exceeds it. History outlier detection stays on the
  global limit only — a cap set today shouldn't retro-flag older legitimate sets. Covered in
  `exmaxw.spec`.
- **Set-quality sound (feat 435):** opt-in (Settings › Metronome & Cues › 🎼): completing a set plays a
  short melody whose SHAPE tracks the set's quality — the feat-63 overload level vs your own history:
  PR = 4-note rising fanfare, progress = rising pair, match = one neutral note, down = falling pair.
  `playSetQualityTone` schedules oscillator notes on the shared `_restAudioCtx` behind the master audio
  gate + speech ducking; fired on the SAME rising edge as the feat-207 set-end annunciation (never while
  editing history). Enabling it from settings plays the PR fanfare as a demo. Covered in `exvoice.spec`.
- **Exercise-page voice control (feat 436):** a 🎤 toggle in the sheet's media row (persisted in
  `workoutControls.exVoice`, device-local) arms ONE continuous SpeechRecognition session while the
  Exercise sheet is open — and nowhere else in the app. Commands: "weight 120" / "load 120", "reps 8",
  "time 90" (time mode), "add set" (obeys the feat-65 one-incomplete-row rule), "save"/"done", "close";
  each confirms with a toast + short vibration. Since a browser allows one live recognition session, the
  feat-423 hold stop word is folded into this mic while it runs (`_holdAutoArm` skips its own session
  when `_exVoiceRec` is live); armed on sheet open, released on close alongside the hold sensors.
  Lesson re-learned: `ensureWC` is closure-local to the settings binder — top-level code must guard
  `state.workoutControls` inline (the spec caught the ReferenceError). Covered in `exvoice.spec`.
- **Cap reconciliation in Fix weights (feat 437):** when the variation has a feat-434 max AND history
  exceeds it, the 🛠 sheet grows a section — "N sets exceed this exercise's 120lb max" with **⤵ Lower
  to max** and **🗑 Remove them** (danger-confirmed). `capViolationFix(varUuid, mode, apply)` mirrors
  the feat-429 shape: dry-run counting, only-touched sessions re-stamp `updatedAt`, and remove-mode
  drops an exercise entry whose sets all vanish. Records, trends and PR odds simply recompute from the
  repaired history. Covered in `fixweights.spec`.
- **Objective tiers retuned (feat 438):** field feedback — "mediocre sets read elite, and the scale is
  the movement's, not the variation's". Three fixes: (1) every `STRENGTH_STANDARDS` cutoff moved a full
  tier stricter (bounds now sit on strengthlevel-style novice/int/adv/elite 1RM ratios); (2) the ratio
  caps Epley at 12 reps (`estimated1RM(w, min(r,12))`) so 15-20-rep pump sets can't inflate a tier;
  (3) variation-aware scaling — kettlebell ×0.35 joins dumbbell ×0.4, and a `single/one-leg/arm|
  unilateral|pistol` title match applies ×0.55 (one limb vs the pair) for non-DB/KB variations.
  `objtier.spec` re-anchored + new reps-cap and single-leg cases.
- **All-weights popup: colour + context (feat 439/440):** the PR wt / PR all cells colour-scale red→green
  (`hsl(pct·1.2)`, inline — 0% red, 100% green); every e1RM cell shows the REPS of the set behind it
  (`180 ×8`); and with biometrics on file a 🌍 column grades each weight-row's best set on the feat-438
  tiers (chip shares the `.obj-*` palette, sortable by tier, column absent without biometrics). Covered
  in `progsheet.spec`.
- **One exercise, one step identity (feat 441):** regression report — hack squats (leg-press primary,
  squat secondary parent since feat 301) filled BOTH a squat step and a leg-press step: feat 281's
  allocator made each SET unique but let an entry's sets spill across DIFFERENT movements, and feat 144's
  min-% (floor 1) then called the second step satisfied. `_allocSetsToSteps` now BINDS each exercise
  entry to the identity of the option it first feeds (`v:uuid` / `f:family` / `m:muscle` / `r:regex`) and
  only lets it keep feeding steps that match the SAME way — duplicate steps of one movement still share
  an entry (the feat-281 three-row-steps case is unchanged), cross-movement leaks don't. Surplus attaches
  to the last same-identity step. Covered in `dupsteps.spec` (hack-only, exact-fill, real-pair split,
  set conservation).
- **Reference export as sectioned HTML (feat 442):** Settings › Data › Info pack gains **📖 Export
  Reference HTML** — `buildReferenceHtml()` renders the COMPLETE catalogue (the reference `exercises`
  dataset, extras mirrored in) as one self-contained document with a strict heading hierarchy — h1 doc →
  h2 group (Push/Pull/…) → h3 movement (tag, quick cue, general blocks) → h4 variation (cue, setup /
  movement / mistakes lists, programming, tips, warnings) — so reader / read-later apps can build their
  TOC natively from the headings. No scripts inside, everything escaped, serif reader CSS inline;
  `downloadText` as `exercise-reference-<date>.html`. Covered in `refexport.spec` (hierarchy counts ==
  catalogue counts, extras present, no inner scripts, real download event + filename).
- **The mobilization system (feat 449):** covering *Becoming a Supple Leopard* (Starrett). The audit split
  cleanly in two: the book's **Category 1/2/3 movements** were already almost entirely covered — only the
  **snatch balance** was missing (added to `olympic-lifts`, uuid `b1a1002e`) — but its **mobilization
  system had no coverage at all**: no smashing, flossing, banded distraction or voodoo compression anywhere
  in the catalogue, just a couch stretch and two lacrosse-ball rolls. New family **`mobility-system` /
  "Mobility System (Supple Leopard)"**, **110 named drills** grouped by the book's target areas, `best`
  carrying the area (`Area 7 · Glutes & Hip Capsule`) so the reference reads in the book's order.
  The non-drill material lives in the family's **general block**, which is what that block is for: the
  **bracing sequence** (4 steps), the **one-joint rule**, the **laws of torque**, the **seven archetypes**
  (overhead / press / hang / front rack / squat / pistol / lunge), **the tunnel**, the **seven mobilization
  methods** (pressure wave, contract-and-relax, smash-and-floss, banded flossing, paper-clipping,
  voodoo flossing, flexion gapping) plus upstream-downstream, and the **rules of mobility** as the mistakes
  list. `quickCue` carries the three systems (joint mechanics / sliding surfaces / muscle dynamics) and the
  test-retest-2-minutes dosing.
  **Deliberate gap:** Area 1 (Jaw, Head & Neck) is new in the 2nd edition and no source itemises its drill
  names, so it is **absent rather than invented** — areas 2-14 are all represented, and the existing
  `neck-training` / `jaw-training` families cover that region. `mobsystem.spec` pins all 26 category
  movements, spot-checks a named drill in each of the 13 areas, and asserts every principle and method
  string survives in the general block.
- **The Swiss ball as its own family (feat 448):** the catalogue had two Swiss-ball entries
  (`swiss-ball-curl` in Hamstring Curl, `stir-the-pot` in Core Anti-Movement) and no home for the rest.
  New family **`swiss-ball-work` / "Swiss Ball Work"**, 77 variations, built the same way as `ybell-work`
  (`EXTRA_FAMILIES` + `compactRowsToVars(SWISSBALL_ROWS, 0x12E)`). The framing throughout is that the ball
  trains by **subtraction** — it removes the floor's stability so the body has to manufacture its own, which
  is why nearly every entry is a stability rep wearing another name. Grouped by position: *supine* (5
  crunches, 5 passes/raises, 3 rotations), *prone* (5 planks, 5 pikes/tucks, 2 rollouts, 4 push-ups),
  *bridge* (5 bridges, 2 curls, 6 back-extension/posterior), *press* (8 dumbbell movements using the ball as
  an unstable bench or seat), *legs* (4 wall + 5 squat/lunge), *balance* (6 seated, 5 kneeling/standing) and
  *mobility* (7). The two pre-existing entries are **mapped, not duplicated** — `swissball.spec` pins all 79
  ledger movements including those two. `FAMILY_MOTION` gets `['crunch','none']` (the feat-446 lesson,
  applied up front this time — and the spec asserts every new row resolves to a motion).
- **The YBell as its own family (feat 446):** the catalogue had exactly **one** YBell entry, so this
  becomes a whole new trackable family — **`ybell-work` / "YBell Work"**, 56 variations, via
  `EXTRA_FAMILIES` (feat 90 machinery) with its variations built by `compactRowsToVars(YBELL_ROWS, 0xC0)`.
  Organised by the tool's defining trick — **a grip change is an equipment change**: an *outer handle*
  hangs it like a **kettlebell** (swings, cleans, snatch, high pull, deadlift, clean & press, goblet /
  front squat, presses, halo, racked lunge, get-up, windmill, bottoms-up press); the *centre handle*
  balances it like a **dumbbell** (presses, fly, triceps, rows, four curls, three raises, pullover); both
  outer handles *knuckles-up* invert it into a dual-grip **med ball** (press, punch press, the signature
  **cross-catch**, chop, rotational punch, twist, squat-to-punch, two-hand halo, around-the-body,
  sit-up-to-press); *on the floor* the top handle makes it a **push-up stand** (push-ups, plank, pike,
  spider, mountain climber, burpee, sit-up, plank drag); plus six **grip-change flows**.
  *Lesson (re-learned):* **any new family needs a `FAMILY_MOTION` entry** or `motionfigure.spec`'s
  full-coverage test fails — it asserts every variation in every non-template family resolves to a motion.
  `ybell-work` takes `['generic','dumbbell']`, the same default `mace-club-work` uses for a mixed family.
- **Full TRX / suspension vocabulary (feat 447):** **TRX Work** held 5 entries; **54 new** take it to 59 —
  six more rows (mid / high / single-arm / inverted / face pull / low-to-high), chest press & single-arm
  press, fly, clock press, atomic push-up, four squats, five more lunges, the whole hinge family
  (hamstring curl & runner, hip press & single-leg, hinge, SLDL), planks (plank, side plank, body saw, hip
  drop), dynamic core (knee tuck, mountain climber, oblique & reverse crunch), the **Y/T/W/I + reverse fly**
  series, curls and extensions, power work (the signature **power pull**, jump squat, sprinter start,
  burpee, press-with-rotation, explosive row) and seven mobility drills. Cues lean on the one variable
  suspension has: **angle is the weight** — how far the feet walk under the anchor is the whole progression.
- **Compact-row uuid ranges (feats 444-447):** four tables now expand through `compactRowsToVars` /
  `pushCompactRows`. **Ranges are fixed and APPEND-ONLY** — `MACE_CLUB_ROWS` `0x30-0x88`, `KB_ROWS`
  `0x89-0xBF`, `YBELL_ROWS` `0xC0-0xF7`, `TRX_ROWS` `0xF8-0x12D`; a new table takes the next free range.
  Reordering or inserting mid-list shifts every later uuid and detaches logged sets from their variation.
  `ybelltrx.spec` asserts the ranges never overlap and that no uuid is duplicated anywhere in `FAMILIES`.
- **Full kettlebell vocabulary (feat 445):** **55 new variations** in **Kettlebell-Specific Movements**
  (29 → 84), covering the rest of both schools — hardstyle power and girevoy sport. New: American /
  dead-stop / double / staggered-stance / walking swings and the **sport pendulum swing**; dead, hang and
  hand-to-hand cleans; dead, hang, **half** and double snatches; double, see-saw, Sots and tall-kneeling
  press; double jerk and the **biathlon set**; double front / double overhead / bottoms-up goblet squat;
  KB deadlift, staggered-stance and double deadlift; overhead lunge; half get-up, get-up sit-up,
  bottoms-up and bent-arm get-up; bottoms-up / cross / goblet carry; low windmill, figure-8-to-hold, KB
  wood chop, plank drag; upright row; KB curl, bottoms-up curl, KB push-up; bent arm bar, prying goblet
  squat, bottoms-up hold, Turkish stand, deck squat; swing toss, around-the-back pass, clean flip,
  juggling flow; and the complexes (ABC, swing-clean-snatch, C&P ladder, double clean-squat-press, man
  maker). Movements the catalogue already carries implement-agnostically (goblet / cossack / pistol squat,
  RDL, sumo DL, hip thrust, russian twist, farmer & suitcase carry, floor / Z / arnold press, thruster,
  push jerk, gorilla row, skull crusher, lateral & front raise…) are **mapped to those, not duplicated**.
  Stored as `KB_ROWS` in the same compact form as `MACE_CLUB_ROWS`; both now expand through a shared
  `pushCompactRows(rows, famId, base)`. **Positional-uuid ranges are fixed and append-only** — mace/club
  owns `0x30-0x88`, kettlebell owns `0x89-0xBF`; a new table takes the next free range.
  *Bug found on the way:* `kettlebell-specific` **never existed in the reference `exercises` dataset**, so
  extras aimed at it were silently dropped and the 29 built-in KB variations were trackable but
  undocumented (absent from the Reference panel and the HTML export). `injectExtraIntoReference` now
  `adopt()`s a missing family across from `FAMILIES` on first need, which fixes this class of gap
  generally. `kbledger.spec` pins all 118 ledger movements, the expanded rows, and the reference mirror.
- **Full mace & club vocabulary (feat 444):** the **Mace & Club Work** family carried ~20 entries against a
  discipline with well over a hundred named movements. **89 new variations** fill it out: mace swings
  (front/side pendulum, insides-and-outsides, hand switches, single-arm & coiled 360, barbarian swing),
  squats & lunges, presses (push/offset/Z/single-arm), the full pull chain (deadlift → lawnmower row → high
  pull → clean → clean-and-press → snatch, plus pullover and renegade row), skull crusher, the leverage
  family (front/side leverage raise, reverse lever, pronation-supination, balance), strikes (grave digger,
  wood chop, uppercut, tyre strike, shovels, rainbow, halo, bull skull), ground work (get-up, windmill, side
  bend, kneeling press & 360, seated twist), flows — and the whole steel-club side: casts (single/double
  arm, inside, outside, gama, shield, order-to-shield), mills, order, four pendulums, swipe, side & cross
  swing, two-hands-anyhow, torch/flag/side-flag/military/snap/booster/bent press, squats, club curl,
  rockit, bull rush, cast-to-press, three flows — plus the **sang** and **mugdar/jori** lineage entries
  alongside the existing gada / meel / light-club ones.
  *ponytail:* stored as `MACE_CLUB_ROWS`, one compact `[id, title, best, cue, setup|, movement|, mistakes|,
  'Key:val', tip]` row per movement, expanded into `EXTRA_VARIATIONS` by a 10-line loop rather than 89
  hand-written object literals. **uuids are positional** (`b1a10030` upward = index `0x30 + i`) — the row
  list is APPEND-ONLY; reordering or inserting mid-list shifts every later uuid and detaches logged sets
  from their variation. `maceclub.spec` pins all 106 ledger movements (new and pre-existing) to variation
  ids and checks every expanded row is indexed under `mace-club-work` with a full reference entry.
- **Cable machine charts covered (feat 443):** the exercise charts printed on the gym's cable stations —
  the **Life Fitness Cable Motion Dual Adjustable Pulley** poster and the **Freemotion CHEST / SHOULDER /
  LAT** towers — audited against the catalogue. Already covered: fly, lateral raise, int/ext rotation,
  wood chop (= decline rotation) / reverse chop (= incline rotation), cable crunch, cable kickback (= hip
  extension), standing cable ab/adduction, seated cable row, LF dual-pulley row & pulldown, Freemotion
  pulldown / chest fly, single-arm pulldown. **20 new `EXTRA_VARIATIONS`** (uuids `b1a1001a`…`b1a1002d`)
  fill the rest: standing / seated / unsupported-alternating / alternating-with-rotation cable chest press,
  cable incline & decline press, standing cable high row, seated / 1-arm / unsupported-standing /
  1-arm-1-leg cable shoulder press, standing alternating & standing 1-arm & 1-arm-with-rotation pulldown,
  cable RDL, horizontal cable core rotation, cable golf swing, cable squat, cable lunge, standing cable hip
  flexion. Deliberate merges: the Freemotion "on frame" and "facing out" 1-arm-1-leg presses are one entry
  (same lift, different foot reference), and "Squat With Bar" / "Shoulder Press" on the LF *Alternate* panel
  are the same movements with the bar attachment. `cablecharts.spec` pins the whole chart — every poster
  label maps to a variation id, and each new entry has setup/movement/mistakes/programming in the reference.
- **Maker portal link on the About page (feat 471):** the Settings › About credit block gains one line —
  *More apps by this maker — adervec.github.io* — linking the maker's app portal
  (`https://adervec.github.io`, `target="_blank" rel="noopener"`, matching the app's existing external-link
  convention). One link, one surface: the router About page (`renderAboutPage`, feat 185) is the canonical
  about-this-app screen, so the settings-drawer About section is left untouched.
- **Rest-cue enrichment (feat 481):** feat 104's rest timer had **one number for every lift**, which is wrong
  twice over — 90 s is a stall after a heavy squat and a nap after a curl. The target is now *resolved per
  rest*, in priority order: a **per-exercise pin** → **auto**, taking the length straight from feat 87's
  recommended-rest band (`recommendRest().targetSec`, which already knows compound-vs-isolation, the previous
  set's intensity, within-session fatigue and your own median rest) → the **fixed** global number. `restCueTarget(st)`
  is the single resolver, read by the tick, the rest bar and the HUD alike; a 5 s memo on `recommendRest`
  keeps that history scan off the 1 s tick path. On top of it:
  - **Live nudge** — ±30 s scoped to the rest you are *in*. The rest period's identity is recovered from
    `Date.now() - st.restMs` (the set that anchors it), so a new rest drops the nudge with no extra state
    threaded through `computeRestState`. Nudging deliberately does **not** reset `_lastRestCueSec` — adjusting
    the timer shouldn't make it beep at you.
  - **Pin** — 📌 stores the target you're actually resting to under `state.restCuePins[trackingKey]`. This is
    a new **synced** key (`SETTINGS_KEYS`, *not* `DEVICE_LOCAL_KEYS` — unlike `restCues` itself): which exercise
    needs four minutes is a fact about the lift, so it follows you to whichever phone is in the gym.
  - **Spoken cues** — `voice` says the time via the coach voice (`annunce`/`coachPhrase`): "two minutes",
    "thirty seconds", "3… 2… 1… Go". The interval/tick beeps stand down while voice is on so they don't talk
    over the words; the end triad survives as a landmark.
  - **Between exercises** — previously hard-silenced (`st.interExercise` returned early). Now opt-in via
    `interEx`, with its own `interTarget` (0 = the same target as a normal rest).
  - **Overtime nag** — past the target the timer used to go quiet forever. `overtime` re-cues every N sec.
  - **Skip** — silences the remaining cues for this break only.
  - **In-sheet HUD** (`.rc-hud`, `refreshRestCueHud`) — the resolved remaining time, **where the target came
    from** (📌 pinned / 🤖 auto / ⏱ fixed / ↔ between) and the −30 / +30 / 📌 / ⏭ controls, refreshed DOM-only
    from the same 1 s tick as the rest bar. One delegated handler on the shell, since the innerHTML is swapped
    every second and the shell is not.

  Every addition defaults to the old behaviour (`interEx:false`, `overtime:0`, `voice:false`), so an existing
  config sounds exactly as it did — except `auto`, which defaults **on**: adapting the length is the point of
  the feature, and the fixed number stays as its fallback. The rest bar's `⏳` readout now counts against the
  resolved target and keeps counting **past** it (`+1:20`) instead of sitting at zero.
- **Target-flow polish + the timer learns about the set itself (feat 482):** five field reports from using
  feat 481 in the gym, one commit.
  - **The bug** — starting a set from a 🎯 target tile left the rest cues firing *during the set*.
    `prefillTargetWeight` wrote `pending.sets[i].w` directly, so `wTs` was never stamped, `computeRestState`
    never saw an open set, and the timer thought you were still resting. Fixed by routing the prefill through
    `commitSetField` — the canonical path the voice route already used — which stamps `wTs` (and honours
    feat 291's hold-cue exception for timed holds, and the set-start annunciation) for free.
  - **Sortable target tiles** — `sortTargetDefs(defs, key)` orders the tiles by session **order** (as built),
    **weight**, **reps**, **e1RM** (`estimated1RM`), or **vulnerability** (the PR odds the 🎯/🚀 picks carry;
    tiles without odds sink last). The choice lives in `state.targetSort` (synced via `SETTINGS_KEYS` — how you
    read your targets is a preference, not a device fact) behind a row of tiny chips under the tiles.
  - **Live hit state** — a tile used to go green only on the next full render (usually when the *next* set
    started). `refreshTargetHits()` retints the `.hit` classes and the hits/total counter DOM-only from each
    tile's own `data-w`/`data-r`, called from `updateRowLive` *before* `targetsAutoCollapse` so the
    all-targets-hit auto-collapse now also triggers on the very set that finished the job.
  - **Slow-set nag** — the timer knew about rest but not about the set: `setNag` (0 = off, the default) fires
    a low double-beep / "N seconds on this set" every N seconds while `computeRestState` reports mode `'open'`,
    for the set you started and then got distracted mid-way. Its own once-per-second latch (`_lastSetNagSec`),
    since the open-set clock (`sinceMs`) is not the rest clock.
  - **Directional spoken intervals** — "thirty seconds" doesn't tell you which way the clock runs; "30, 29"
    does. Interval cues speak two consecutive seconds (`_rcSpeakNum` pair, "30, 31" counting up), with exact
    minutes keeping their name and awkward values in clock form ("2 minutes, 1:59"). The single-value phrasing
    survives for the overtime nag, whose "over" already carries the direction.
  - **Numpad "was" reference** — editing a completed set's weight/reps starts with Clear, which erased the
    only copy of the original. `openNumpad` now keeps the value the field opened with (`np.orig`) and the head
    shows *· was 100* for the whole edit — a reference, deliberately not a tap target.
- **Hub-fetched data sources (feat 491):** every channel's INSTRUCTIONS now tell the agent that if
  CoworkSyncHub's prompt lists a DATA SOURCES file (the Garmin / Strava export it already pulled once
  for the whole sweep), it reads that file instead of contacting the service or running the tool
  scripts. One Garmin pull per sweep no matter how many apps or channels ask.
- **The shared cowork panel (feat 490):** the AI cowork sync controls on the Analysis page are now the
  maker's shared `<cowork-panel>` (https://adervec.github.io/cowork.js) — the same chrome every app and
  CoworkSyncHub show: a channel per row with the hub's own state words (idle / PENDING / answered / STALE),
  *Send requests* and *Check for replies* in the header. It's loaded at runtime from the portal so the
  single-file rule holds; until it loads (or offline) the two plain buttons stay. Data comes from what we
  already keep: the last ok push run is the request time, the ledger's newest consumed reply per channel
  is the reply time. Its buttons call the existing export/poll paths, nothing new to maintain.
- **Activity beacon for the maker portal's character sheet (feat 489):** feat 480 tells the portal we're
  installed; this tells it we *did* something. Ending a workout appends `[unixSeconds, 'GymTracker315',
  'lift', ~minutes/10]` and saving a cardio entry appends a `'cardio'` row to the same-origin
  `localStorage['portal-activity']` array (capped at 2000, quota errors swallowed). The portal turns those
  into STR/END/VIT on https://adervec.github.io; nothing leaves the browser and GymTracker reads nothing back.
- **"Done recently" picker filter (feat 498):** a seventh cycling pill (`🗓 Recent?`, feat-397 pattern, default
  off) limits the exercise picker to variations you actually logged within the last **1 / 2 / 3 / 4 / 6 / 12
  months** — tap widens the window, a full cycle returns to off, a hold resets. It reads the feat-378 touch map's
  `lastMs`, so "done" means a logged set or cardio entry (an exercise opened with nothing logged doesn't count),
  and a variation's newest log wins over older ones. Months are 30.44 days (`ponytail:` note in
  `filterVariations`) — calendar-exact month math buys nothing a lifter would notice. It filters both the
  primary rows and the cross-linked (secondary) rows, stacks with every other pill and the plan-step filter, and
  🎲 random pick honours it for free since it reads the rendered list. Like its siblings it lives in
  `modalState` only — it persists across picker opens but not reloads. `test/pickerrecent.spec.mjs`.
- **The setup, read aloud (feat 562):** the reference's 📐 Body Position & Setup table (feet, knees, hips, core,
  back, shoulders, head/neck, elbows, wrists, grip, breathing, then the equipment settings) can be played like the
  brief. `positionPodcast(uuid)` builds one segment per body part, in the table's ground-up order, and
  `startPositionPodcast` plays it through the shared pod player (`_glossPod`, `kind: 'variation'`), so it uses the
  movement's coach voice, ⏭ steps part by part, and it never moves the study podcast's resume point. `_posSpeech`
  speaks the table's shorthand (BW / DB / KB, "/" as "or", ALL-CAPS emphasis, then `_speechClean` for ~ ° &).
  - **Where:** "📐 Read the setup aloud" in the log sheet's 🎧 Brief tab, beside "Play this brief aloud", and a
    "🎧 Read the setup aloud" button inside every Body Position table (log sheet Full tab and Reference).
    `renderPosition` takes the variation uuid as a third argument for it.
  - **Coverage:** `positionDefaults` covered 28 families, about a third of the catalogue. `positionByPattern`
    adds a setup per motion template (hinge, squat, row, press, carry, plank, curl, Olympic lift and about 55
    more), and `getPosition` falls back to it through `positionFromPattern(uuid)`, which reads the feat-556
    `motionForVariation` route. That route also gives the seated, kneeling, half-kneeling and one-arm
    adjustments. A variation's own table still wins, then its family's. A pattern table is labelled "General
    setup for this movement pattern". About 85% of variations now have one; stretches, rolling, rest and most
    cardio have none (`smash`, `lunge-stretch`, `mobility`, `run`, `rest` have no entry on purpose).
  - `test/setupaloud.spec.mjs`; it stubs speech with `Object.defineProperty`, because `window.speechSynthesis`
    is a read-only getter.
- **Cowork: review before applying (feat 561):** house standard 3. A cowork reply used to change the log the
  moment it was polled; now every channel has a **Review first** switch, ON by default.
  - **Settings:** `state.coworkReview` is `{channelKey: bool}` (absent = on), in `SETTINGS_KEYS` and not
    device-local, so it syncs. The review queue (`coworkLocal.reviewQueue`, capped at 20) and the undo records
    (`coworkLocal.undo`, capped at 12) are device-local, because replies arrive on the sync machine and are
    reviewed there.
  - **One gate:** `coworkReceive(channel, kind, payload, meta)` is called by the folder poller and the direct-API
    transport. With review off, it imports as before and keeps an undo record. With review on, the reply waits.
  - **Preview:** a reply is not described by eight bespoke differs. Its own importer is DRY-RUN on the live state
    (`_coworkDryRun` stops `saveState` / `savePending` / `persistLog` writing), `coworkDiffRows` diffs the result
    against a snapshot, and the state is put back. Rows are per item: sessions by `sessionKey`, other arrays by
    id / uuid / key / date, objects per key, anything else as one value. The labels say what changes ("Update
    workout Sat, Nov 1 · avg HR 135 · linked to Strava"); for text channels the detail is the text it would
    store, picked as the longest new prose string.
  - **Apply selected:** runs the real importer, diffs again, and REVERTS every row that is unticked or was not
    on the reviewed list. An importer that adds an item mints a fresh id each run, so a row also carries a slot
    (its position among rows of the same part and kind of change) to match on. Reverting an added session, plan
    or body entry writes its tombstone, so the next sync cannot bring it back. **Discard** removes the reply.
    **Undo** (Settings, last 5) reverses an applied or direct import; the run history records applied, discarded
    and undone.
  - **Panel:** `coworkPanelData` sets `review` on a channel with a waiting reply, which the shared `cowork.js`
    panel shows as REVIEW.
  - `test/coworkgate.spec.mjs` covers all 8 channels with review on (held, shown, applied, undone) and off
    (direct). Also: partial apply, discard, the synced setting, the Settings UI and the panel state.
    `coworktransports.spec` now applies the API answer through review.
- **The whole shared font.js, embedded (feat 560):** feat 557 inlined only the font part of
  adervec.github.io/font.js, so GymTracker missed the rest of what that one shared script carries. Now
  `tools/embed-fontjs.mjs` inlines the whole file, verbatim, between the `FONTJS` markers in `<head>`, as
  `<script data-house="font.js">`. `deploy.yml` runs it before publishing, so the live app always carries the
  current shared copy, and the result is committed so tests and file:// use run what ships. If the fetch fails
  at deploy time the committed copy is kept. The tool refuses a font.js without the `appFontBase` hook or with
  a closing script tag in it (either would break inlining). Before the block, `window.appFontBase = 'fonts/'`
  (the app ships its own woff2 files) and `window.appUpdateNotice = false`, because the app already shows its
  own "Update ready — tap to reload" toast (feat 465).
  - **What it brings:** the About panel (version, licence, where data lives, storage, source, what's new, Copy
    and Download diagnostics), the "Allow pinch-zoom" option (off by default), the build stamp, the crash notice
    (Reload / Details / Copy diagnostics; the app's own handlers still log), the offline pill, the what's-new
    card after an update (from `whatsnew.json`), reduced motion and the focus ring.
  - **Settings → Font** is now the shared `<app-font-picker>`, styled by `.house-font-picker`, which brings the
    zoom option, the build stamp and the About panel.
  - `test/housejs.spec.mjs`; `fontstd.spec` now drives the shared picker.
- **Default theme follows the device; what's new (feat 559):** two house standards.
  - **Theme:** `state.theme` defaults to `null` (follow the device). `effectiveTheme()` returns the saved
    theme when `themeIsChosen()`, otherwise light or dark from `prefers-color-scheme`, and a `matchMedia`
    listener follows the device while nothing is chosen. Tapping a swatch sets `themeChosen: true`; the new
    **Match device** swatch clears both. Older saves stored `'dark'` whether or not anyone chose it, so a
    bare `'dark'` without `themeChosen` counts as not chosen; any other stored theme was clearly picked.
    `themeChosen` is device-local like `theme`. `playwright.config` pins `colorScheme: 'dark'` because the
    suite was written against the dark default.
  - **What's new:** `whatsnew.json` (newest first, written for the lifter, seeded with the last week) is
    declared by `<meta name="app-whatsnew">` and copied to the site by `deploy.yml`. font.js reads it and
    shows the card after an update, so the card itself appears once the full font.js is embedded (item
    pending: font.js cannot yet run inlined). Add user-visible changes to `whatsnew.json`.
  - The data check matched the words "localStorage.clear()" in the feat-558 comment; reworded.
  - `test/whatsnewtheme.spec.mjs`.
- **Erase everything, and no third-party fonts in the guides (feat 558):** two of the house standards.
  - **Erase:** Settings → Data → Danger Zone → "Erase all GymTracker data on this device" now removes ALL of
    the app's storage (`eraseAllAppData`): the six localStorage keys in `GT_LOCAL_KEYS` and the two IndexedDB
    databases in `GT_DATABASES` (auto-save folder handles, custom sound clips), then reloads onto a fresh
    install. It used to clear only `state.sessions`, and its `saveState()` then pushed the emptied log to
    Drive. Every app shares the adervec.github.io origin, so it never calls `localStorage.clear()`; shared keys
    (`maker-font`, `portal-*`) stay. `_gtErasing` makes `saveState` / `savePending` / `persistLog` stand down
    so nothing writes the old state back or pushes it to the cloud before the reload. It always confirms
    (the hold gesture opens the same dialog), and the dialog says the Drive copy and exported files are not
    touched. The app-shell cache stays, so the app still opens offline. **A new storage key or database must
    be added to `GT_LOCAL_KEYS` / `GT_DATABASES`.**
  - **Guides:** `Guides/bouldering-guide.html` loaded Fraunces, Instrument Sans and JetBrains Mono from Google
    Fonts. It now loads the self-hosted copies at adervec.github.io/fonts/; Instrument Sans is not hosted
    there, so its body text uses Inter Tight. The other two guides already used no web fonts.
  - The build line was already visible at the foot of Settings (`.about-build`). `test/erasedata.spec.mjs`.
- **House font standard (feat 557):** Atkinson Hyperlegible is the default text font and Settings → Font offers
  the four shared choices (Atkinson / System / Serif / Monospace). The shared module (`CoworkSyncHub/font.js`,
  published at adervec.github.io/font.js) is INLINED in `<head>` instead of loaded by `<script src>`, because the
  app is one offline-capable file and `check.mjs` forbids external scripts. The contract is unchanged:
  `--app-font` on `<html>`, `window.appFont {options, get, set}`, the `app-font-change` event, and the choice in
  localStorage key `maker-font`, which every app on the adervec.github.io origin shares. The six woff2 files
  live in `fonts/` (OFL licence beside them), `deploy.yml` copies them to the site, and the service worker
  precaches the two regular-weight Latin files so the default works offline. `html body` carries
  `font-family: var(--app-font, <old stack>)`; headings, monospace readouts and inputs are untouched. The copy
  is by hand: if `font.js` gains a choice, mirror it. `test/fontstd.spec.mjs`.
- **Motion figures rebuilt (feat 556):** three separate faults, fixed together.
  - **Legibility:** the figure was stroked in `--border2` with no fill and no CSS at all. `.motion-stage` now
    gives it a bright outline, a solid body (so the torso hides the far limbs), an accent-coloured load
    (`fig-plate` / `fig-bar` / `fig-db` / `fig-kb` / `fig-prop`) and grey equipment. CSS only, scoped to the stage:
    the anatomy heat maps and the timelapse canvas are untouched.
  - **Anatomy:** `hinge`, `squat` (side), `row`, `rear-delt`, `oly` and `jump` leaned the torso AWAY from the
    knees, which no body can do. Hips now travel back and the chest comes forward over the toes. The wall sit's
    wall moved behind the back; `back-ext` faces `left` (its head is on the left).
  - **Keyframe poses:** `_kfJ` turns a pose spec (hip, torso `lean`, hand and foot targets, absolute or relative)
    into joints with the existing 2-bone IK; `_kfAt` blends two or three keys across the rep, so a three-phase
    lift is a third key. `_kfMotion` (side) and `_kfFrontMotion` (front) wrap them as ordinary `MOTIONS`
    entries. About 50 templates are built this way: situp, lsit, seated-row, skull, overhead-ext, kickback,
    chest-press, face-pull, pull-apart, wrist, wrist-roller, grip, neck, lateral-lunge, step-up, leg-swing,
    balance, thruster, slam, throw, burpee, jumping-jack, sled, load, tire-flip, handstand, lever, planche,
    down-dog, lunge-stretch, floor-stretch, smash, rest, battle-rope, ski-erg, climb, swim, paddle, boxing, mace,
    side-bend, kneel-crunch, rollout, side-plank, mountain-climber, quadruped, dead-bug, prone-ext, bridge,
    side-lying. Scene props that are not a load use `fig-prop`, so feat 416's no-phantom-load sweep still holds.
  - **`MOTION_ROUTE`:** id → `[template, opts?, equipment?]`, consulted after `MOTION_VARS` and before every
    guesser. 932 variations are pinned. The table was generated by an authoring script (rules plus one-off
    pins), reviewed against rendered contact sheets, then frozen; nothing in it is inferred at run time. The
    placeholders went from 324 variations (`mobility` 200, `generic` 124) to about 50. Four `MOTION_VARS` pins
    that now have a better template were removed (`step-up`, `pike-push-up`, `bear-crawl-shoulder-tap`,
    `hyperext-decline-situp`). A NEW variation still falls back to the guessers.
  - `test/motionroute.spec.mjs`: every route names a real template, every variation draws in every view, the
    placeholder counts stay capped, spot checks, the lean direction, and the thruster's middle key.
    `motionfigure.spec` and `motionlab.spec` were updated for the re-pinned variations.
- **Wider desktop column (feat 555):** the feat-452 `--desktop-w` changed from a fixed 900px to
  `clamp(900px, 88vw, 1280px)`, because 900px read as a phone column on a big monitor. The column now grows with
  the window but stops at 1280 on an ultrawide. The Reference panel (header, main, pills), the `.fab` + Log Set
  bar and the `.toast` used to span the full window; they now sit in the same centred column. The fab and toast
  are centred with a negative `margin-left` rather than a transform, because the toast animates `transform`.
  Known gap, not new: the Reference sub-tab pills sit under the sticky Reference header at every width.
- **Your gym and feed (feat 554):** `PASS5_ROWS`, 10 movements (slots 0x3E0-0x3E9, next free 0x3EA):
  - **Freemotion Row station (GoodLife #126):** its placard's five movements. Seated Row, Alternating Row with
    Rotation, 1-Arm Seated Row, 1-Arm Lunge Row with Rotation and Standing Alternating Row with Rotation join the
    standing two-handle row the catalogue already had.
  - **Seated Low Row (Machine):** the selectorized low-row machine with its cable fed from a bottom pulley, which
    the generic Seated Cable Row did not describe.
  - **From reels:** the kettlebell Swing to Lunge High Pull, the Half-Kneeling Wall T-Spine Rotation (alias "blind
    spot"), the Spartan Uppercut, and the Partner-Anchored Floor Back Extension.

  The machines load by pin and the kettlebell lifts by kettlebell (`VAR_EQUIP_OVERRIDES`).
  `test/gymfeed.spec.mjs`.
- **The ghost click that ate End Workout (feat 553):** feat 552 fixed drifting taps, but "I have to hit End Workout
  twice" persisted. The real culprit: `attachTrackerPress` acts on pointerup and End Workout opens its confirm sheet
  right then. The phone delivers the same tap's synthesized click a beat later, and `.choice-backdrop` turns
  interactive (`.open`) on the next frame, so it is a race. When the sheet was ready first, the click hit the
  backdrop and dismissed the sheet unseen. On a phone the End button sits outside the centred sheet; on desktop it
  sits under it, which is why it never showed there. One shared guard fixes every sheet: a MutationObserver stamps
  each `.choice-backdrop` as it is added, and a capture-phase listener swallows a trusted click inside one younger
  than 400 ms. Scripted clicks pass untouched. `test/ghostclick.spec.mjs` replays the late click and fails on the
  phone layout without the guard.
- **One tap ends a workout (feat 552):** "I have to hit End Workout twice." Two causes, both in the shared
  press handler `attachTrackerPress`, so every press-and-hold control benefits:
  - It cancelled on `pointerleave`, the first pixel a drifting finger crossed the edge. And on a phone the
    browser could claim a slightly-moving touch as a scroll and fire `pointercancel`. The press now takes
    pointer capture, "slid off" means 24 px past the edge (tracked on `pointermove`), and the workout control
    buttons carry `touch-action: none` (`.wc-btn[data-lp-able]`).
  - The once-a-minute Log re-render could rebuild the page under a finger mid-press, orphaning the button
    before `pointerup`. It now skips while `.lp-holding` is on screen.

  `test/endtap.spec.mjs`.
- **Estimated calories from heart rate (feat 551):** calories only ever arrived typed in or from Strava; the per-
  second HR samples recorded during every workout went into avg / max alone. `estimateSessionCalories` applies
  Keytel et al. (2005): heart rate, weight (nearest weigh-in), age and sex, with a sex-neutral average for
  "other" and an assumed age 35 that it reports. It switches to the VO₂max form when the wearable log has a
  VO₂max within 120 days. The samples are integrated minute by minute (gaps over 2 min not bridged); without
  samples, average HR × duration is the fallback. Keytel overstates easy heart rates, so under 90 bpm the
  rate tapers linearly to light standing (1.3 MET) at your resting HR (the wearable's 30-day median, else
  60). Nothing is counted below that floor. "Active" = total − Mifflin-St Jeor BMR.
  - `hrFinalize` stores it as `hr.calories` + `caloriesEst` + `kcalActive` unless a real figure is there.
  - `linkStrava` replaces an estimate with Strava's measured calories.
  - The HR bar shows a live "🔥 N kcal".
  - The workout line shows "≈N cal [est.]", recomputed on display so the calibration applies to past
    workouts too; older sessions with HR but no figure get one.
  - HR formulas run high for lifting (the pressor response raises HR more than oxygen use), so Settings ›
    Workout controls has a 70-110% calibration (`workoutControls.kcalScale`, default 100%) to match a device
    you trust.

  `test/hrcalories.spec.mjs`.
- **Custom sound clips (feat 550):** Settings › Metronome & Cues › 🔊 Custom sounds lets you replace four key
  sounds: PR set, progress set, rest over, workout ended. Upload any audio file (≤ 30 MB); `openClipEditor`
  decodes it and draws the waveform, with start and length sliders (length capped at 5 s) and a preview. Save
  runs `renderClip`, an OfflineAudioContext render to mono 22.05 kHz, peak-normalised to 0.9 with a 120 ms
  fade-out, then `encodeWav16` (≤ 220 KB) into IndexedDB `gymtracker-sounds`. It is device-local on purpose:
  audio would bloat every cloud sync. Clips are decoded once at boot (`soundClipsWarm`, deferred past the
  clip lets' TDZ) and `playCustomClip` honours mute, the headphone gate, volume and speech ducking. Hooks:
  - a PR or progress set plays its clip in place of the feat-435 melody, and plays it even with the melody
    off (uploading one says you want it);
  - rest-over plays its clip instead of the end triad (never both);
  - workout end plays its clip after the recap toast.

  `test/customsounds.spec.mjs`.
- **Coach's choice on a plan step (feat 549):** when the picker is filtered to a plan step with 2+ visible options,
  `coachChoiceForStep` leads the list with "🧠 Coach's choice" and the reasons behind it. It reuses the touch,
  trend, vulnerable-record and last-variation maps the picker already built, and scores each option:
  - familiarity, up to +1 for 6 training days in the last 90; never trained −0.5;
  - e1RM trend up +0.6 / down −0.4; a record within reach +0.5;
  - a plateau on it −0.9 (`detectPlateauVar`, any attachment);
  - continuity: last time's variation for the movement +0.3, unless it stalled, in which case a sibling gets
    +0.3 as "a fresh angle";
  - the step's load: heavy favours barbell / machine / smith, light favours dumbbell / cable / band, +0.3;
  - a favourite +0.25.

  - the words of the step (feat 981, `stepWordFit`): up to +3.5 for the exercise whose name holds the words of the
    step's description, so "pistol squats" leads to a pistol squat. A word counts by how rare it is among the
    exercises of the step; filler words, body parts and what follows "if", "than", "for" or "because" do not count.
    English only: other words change nothing;
  - a light or easy step: −0.8 for an advanced exercise; a static hold the step does not ask for: −0.8;
  - the same step a second time in a plan: −2 for an exercise already done today.

- **Step preview (feat 982, `openStepPreview`, `stepPicHtml`, `stepPicBind`).** Every step in the plan guide, the read-only
  view and the editor has a still of its move (`rsStill`: the middle of the rep, an SVG in an `<img>`, kept per exercise and
  figure). Stills are drawn one at a time and only when they come near the screen. The player is the 3D player without its
  extras (`repStudioHtml(uuid, true)`) in the motion sheet. Order of the exercises (`stepPreviewList`): logged in this
  workout for this step, the coach's order, the rest. It builds its list the way the picker does, so the two always agree on
  the coach's choice. `coachChoiceForStep` takes any plan through its fourth argument. With reduced motion it opens paused.
- **Plan times (feat 987, `planMinutes`).** What the reader sees and filters by includes the parts a plan starts with. `estimatePlanMinutes`
  stays the lifts only: it decides which plans get parts.
- **The Now card (feat 988, `nowCardHtml`, `bindNowCard`, `pvLoop`).** On the Workout and Plan tabs: the current exercise moving, its set,
  suggestion and last time, Log set, Do later, Swap, All steps, Next. It shows the step at once and fills in the coach's choice after.
- **Short on time (feat 989, `planCutsFor`, `CUT_ORDER`, `session.planCuts`).** Sets left out of this run only, agreed first. The plan is not
  changed, and the finished run is judged by the shorter one (`_withCuts` in `getActivePlan` and `planAsRun`).
- **Plans as tiles on shelves (feat 990, `_planRowHtml`, `planPicsBind`, `quickPickHtml`).** The list opens with the plan for you, then shelves, then one
  tile per type. A library of 40 plans or fewer shows itself without shelves. Pictures are drawn one at a time and only for tiles on the screen; only the top
  tile moves. A plan that fits the time without its warm-up and stretches still counts as fitting (`planTimeScore`).
- **The page of a plan (feat 991, `renderPlanPage`, `planPageOpen`).** It replaces the read-only editor. It shows the plan as it will run (`planShown`) and
  changes nothing by itself. A copy gets new ids, so the original keeps its past runs.
- **The program first (feat 993, `openProgramDay`, `setProgramDays`).** A tap on a day opens a sheet instead of stepping through the plans. Every change can be
  undone. `pool` is rebuilt in the order of the days, because "By what I did" follows it. A program set to rest on every day keeps its last pool.
- **Save a preview (feat 994, `pvSave`, `pvScenes`, `pvVideo`, `pvGif`).** The preview sheet saves what it shows, in the view it shows it in, as a video (MP4 first,
  WebM where the browser cannot make MP4) or a GIF. `pvScenes` lays the preview out in time and `paint(sec)` draws any moment on one canvas; only the scene being drawn
  keeps its pictures. MediaRecorder records as it plays, so the recorder pauses while the next scene is drawn and the file keeps an even pace. A GIF holds 300 frames and
  60 seconds at most; a longer preview is sped up to fit. The grid puts nine steps on a screen at most. Sync is held while it works, Cancel stops it. `rsGifMake` is the
  one GIF maker, shared with the export of a single exercise. The format is chosen inside the sheet: a dialog would open underneath it.
- **Compare plans (feat 995, `renderPlanCompare`, `planCompareAdd`).** Two or three plans in columns: time, sets, effort, heavy sets, last run, sets for each muscle group
  on one scale, equipment, the exercises all of them have, and those only one has. The list to choose from starts with sibling plans and plans done lately.
- **The report of a run (feat 992, `_planExecCompareHtml`).** Beside the run before it, of any revision. "Stronger on" compares the best estimated 1RM of the
  same exercise with the same grip. Rest suggestions show only while the workout runs.
- **All at once (feat 985, `openPreviewGrid`, `state.pvGrid`).** The preview as a grid of moving tiles. A figure costs about 20 ms to draw,
  so each visible tile gets its rep as 24 small canvases, made one at a time in an order that loops roughly first and smoothly later;
  tiles out of sight give theirs back (`PV_KEEP`). Reduced motion: one still each.
- **Plans in parts (feat 986, `planParts`, `partsByDefault`, `PART_MOVES`).** A built-in lifting plan of 40 minutes or more runs with a
  warm-up, self-massage (75 minutes and up) and stretches, picked by the muscles it trains from the Decagon's own steps. They are added
  when the plan runs or is shown (`planShown`), never stored. `planDefaults.partsOff` remembers what was switched off on the start
  sheet. A finished workout is judged with the added stretches that were done, and never for those that were not.
- **The volume is for the lifts (feat 984, `_scalePlan`, `fixedStep`, `scalesLiftsOnly`).** `planScale` leaves every bookend step and every
  step of a `FIXED_FAMS` family (stretching, rolling, breathing, face and eye drills) at its own sets. When such steps are at least half
  of a plan, the whole plan scales. The start sheet says so in one line.
- **Plan and program preview (feat 983, `openPreviewTour`, `openPlanPreview`, `openProgramPreview`).** One player runs a list of
  slides: moves (whole reps in about 4 seconds, 1.8 in a program; a slow rep is sped up) and cards (a day, a rest day, the end)
  with the muscle map from `planMuscleAcc`, so it agrees with the Split Planner. A plan of more than 12 steps starts with
  `planMainSteps`: no warm-up or stretches, the eight heaviest, heaviest first. One figure on screen at a time; closing the
  sheet ends the tour (`_pvTour`). With reduced motion nothing runs and the arrows go from still to still.

  Settings offers 1, 2 or 3 choices (`planDefaults.coachChoices`, 1 by default), the best one first.

  The row is styled like Your usual (`.usual`), so 🎲 never draws it. Hand-weighted, a ponytail note says so.
  `test/coachchoice.spec.mjs`.
- **The holds pass (feat 548):** two halves. (1) `exMode` under-detected holds. It only knew hang / hold / plank /
  L-sit / wall sit / isometric, so 46 exercises that are held logged reps. Those were the whole `static-stretch`
  family, most of `iso-poses` (Boat, Chair, Tree, Horse Stance, Standing Post), V-Sit, the plate pinch, the
  sleeper / TRX / ball stretches, the Olympic wall squats and the wrestler's bridge. The two held-pose
  families now time everything, and the title test adds stretch / pose / V-sit / splits. Flows done for reps
  stay reps: Cat-Cow, Thread the Needle, World's Greatest Stretch, the pilates Single-Leg Stretch. An L-Sit
  Pull-Up, which the old rule called a hold, is reps again. (2) `HOLD_ROWS`, 39 holds that were missing
  outright (slots 0x3B9-0x3DF, next free 0x3E0):
  - planks: RKC, high, long-lever, weighted, star side, short-lever Copenhagen;
  - dead bug and bird dog holds;
  - calisthenics: straddle L-sit, frog stand, tripod headstand, chest-to-wall handstand, tucked hollow;
  - hangs: active, one-arm and towel hangs, the 90° chin-up hold;
  - upper-body isometrics: push-up bottom and bottom-of-dip holds, lateral raise, prone Y, shrug top;
  - lower-body isometrics: Spanish squat, single-leg wall sit, goblet squat, sissy squat, hip-thrust top,
    single-leg bridge, single-leg calf raise, long-lever bridge;
  - yoga and splits: Warrior I / III, Half Moon, Camel, Bow, Garland, pancake, front and middle splits.

  Timed exercises: 94 → 179. `test/holdspass.spec.mjs`.
- **The S-rank set on the next-set card (feat 547):** under the ask, "S set: 95kg × 11 · 50%" is the cheapest set
  that would make the exercise an S. That is a new e1RM best above every previous session's top set, the same
  rule `scoreExerciseVsPrior` grades by. For each candidate weight (your used weights, or the one you typed)
  it takes the fewest reps that clear the record, and picks the weight with the best odds (fewer reps on a
  tie). It shows only while realistic, ≥ 20% now or at full rest (shown as "(52% at full rest)" when resting
  would help), and never once today already holds an S. It is hidden when the main ask already is that set.
  "Go for it" prefills its weight.
- **Use-plan sheet: 1½×, timed at your pace, finish-by picks the volume (feat 546):** 1½× joins the volume
  list (it was ½ ¾ 1 1¼ 1¾ 2). Each volume button shows its duration from `planEtaMinutes`: sets after
  scaling (bookends added unscaled, as `getActivePlan` runs them) × `planPace()`, which is your median minutes
  per set over your last 15 finished workouts with 6+ sets. That figure already includes rest and moving
  between stations; until there are 3 such workouts it uses 2.5 min a set plus 1 min per exercise. A "⏱ Finish
  by" row (30-90 min chips, or a clock time; a time already past means tomorrow) runs `planScaleForTime`, the
  biggest volume whose ETA fits, and says "1.5× fits — ~48 min, done about 7:42 (2 min spare)", or how far
  over even ½× runs. Tapping a volume clears the target; toggling warm-up / cool-down re-times everything.
  `test/planeta.spec.mjs`.
- **Summaries at three resolutions + the agent's write-up of each (feat 545):** Reflect › Summary gains a
  Week / Month / Quarter switch. A week keeps its feat-284 card; a month or quarter (`periodRange`: the last
  complete calendar month / quarter, keyed `2026-10` / `2026-Q3`) gets `periodCardHtml`. That card shows, from
  `periodAgg`, sessions / sets / volume and the change in sessions, the average session grade, the biggest
  e1RM gain and drop, the most-trained body part, cardio, and the average weight vs the period before with
  body fat and weigh-in count. An eighth cowork channel, `summary-review` (after `workout-review`, told to run
  last of all), asks for up to 3 weeks, 2 months and 1 quarter that have no write-up or whose sessions /
  weigh-ins changed since (`periodHash`). Each comes as a `periodDigest` with the same aggregates, lifts vs
  the previous period, body averages vs the previous period (a week also vs four weeks back) and the goal
  weight, recovery averages, and for a week its grade breakdown, bullets and workouts with their review
  titles. A month or quarter also lists the weeks inside it, plus, for a quarter, the month write-up titles.
  The instructions scale the scope with the resolution (week ≈ execution, month ≈ the trend across its weeks,
  quarter ≈ the block: recomposition, plateaus, goal progress) and the length (200-400 / 300-500 / 400-700
  words). `coworkImportSummaryReview` stores them in `state.periodReviews["week:… | month:… | quarter:…"]`,
  merged per key across devices, and each card shows its "🤖 Coach's week / month / quarter" collapsible,
  marked "changed since" when the period's data moves. `test/summaryreview.spec.mjs`.
- **Workout review in the Log (feat 544):** a seventh cowork channel, `workout-review`, declared LAST in
  `COWORK_CHANNELS` so a hub walking the manifest (and the app's own inbox poll) handles it after Garmin,
  Strava and log-review, and its INSTRUCTIONS.md says to wait for those. `reviewContext` sends up to 5
  finished workouts from the last 14 days that have no review, or whose sets changed since one
  (`sessionSetsHash`). Each comes as a `reviewSessionDigest` built with the app's own numbers: grade / points,
  plan completion, duration, split, gym, HR, sleep and that day's recovery, the user's notes, and per exercise
  every set, its grade and verdict, and last time's top set. A compact list of the last 12 workouts gives the
  trend. The agent replies with a 150-300 word `note` plus 0-4 highlights / concerns / next-time items per
  workout. `coworkImportReview` stores it as `session.coworkReview` (clipped, touched so it syncs) and
  `sessionReviewHtml` shows it in the Log as a collapsible "🤖 Workout review" under the card, escaped
  throughout, marked "edited since" once the sets change. `test/coworkreview.spec.mjs`.
- **Wearable recovery metrics + switchable next-set factors (feat 543):** `RECOVERY_METRICS` is the one table
  for HRV, resting HR, sleep score, sleep minutes, readiness (Garmin Training Readiness / Whoop Recovery / Oura
  Readiness / Suunto Resources), Body Battery, stress, strain (Whoop / Garmin load / TSS), respiration, SpO₂,
  skin-temperature deviation and VO₂max. Each lists the vendor field names it accepts (`normRecoveryFields`,
  also `sleepHours` and a "7h12m" note → `sleepMin`), so a Whoop or Oura export imports as-is. `recoveryToday`
  reads the latest entry (if within 36 h) against the 28 days before it, and `recoveryNextSetAdjust` turns
  that into a capacity shade for the next-set coach: HRV more than 8% under your mean, resting HR 3+ over,
  sleep score 8+ under, under 6 h asleep, readiness in the red or low, Body Battery under 40, stress 15+ over,
  yesterday's strain at 1.5× normal, and illness flags (respiration +1/min, skin temp +0.5 °C, SpO₂ < 93).
  Correlated signals don't stack: the worst counts in full, the rest at half, capped at 7%; a green day earns
  at most +1%, and only with nothing flagged. It shades pre-session capacity, so today's sets overrule it as
  they accumulate. The Body page card adds a sparkline per metric with today vs your baseline, coloured by
  whether that direction is good, and folds the daily log away. The cowork `garmin` channel now asks for
  every metric from any wearable (`fieldsWanted` in the context, vendor names in INSTRUCTIONS.md), and
  `tools/garmin-sync.py` writes a best-effort `recovery` log (HRV, resting HR, sleep, Body Battery, stress,
  Training Readiness, respiration, SpO₂). **Factors:** `NS_FACTORS` × `nsOn` gate trend & layoff, sleep &
  recovery, per-set fatigue, today's sets, rest, live HR, muscle recovery & readiness, deload, plan and the
  record bonus. All are on by default (`workoutControls.nsFactors` stores only the ones switched off). The
  chips sit in the card's why panel and in Settings › Workout controls, and the why list names what is off.
  `test/wearables.spec.mjs`.
- **Live exercise grade, plan-aware next set, grade trend at the end (feat 542):** the per-exercise scoring
  inside `computeWorkoutScore` moved to `scoreExerciseVsPrior` so the live grade can never disagree with the
  final one. `exerciseLiveGrade` scores the exercise on screen from its sets so far (saved + typed) and names
  the cheapest next tier at the weight you are on ("B at 100×9"); the chip sits above the next-set card and
  repaints with every finished set (`refreshTargetHits` → `refreshLiveGrade` + the next-set card). The next-set
  coach now reads what is left in the active plan: sets still to come on this step bank 0.25 RIR each past
  the first (max 0.75), a later undone step training the same body part banks 0.5, or a long tail of 4+
  exercises banks 0.25 — each with a "📋" reason line. The End-workout sheet (`choiceDialog` gained a
  trusted `html` slot) charts each exercise's grade in the order done, plus the running workout grade line
  ending at the final letter, grade thresholds as labelled gridlines, and a numbered list naming each point.
  `test/livegrade.spec.mjs`.
- **Make me pair HR (feat 541):** a Workout-controls switch beside "Auto-connect HR on start"
  (`workoutControls.hrForcePair`, default off). The silent reconnect can't help when the strap isn't
  broadcasting yet or the browser has forgotten it, and the Bluetooth chooser needs a user gesture. So at
  `startWorkout`: with no remembered monitor the chooser opens immediately, inside the Start tap's activation;
  otherwise the reconnect gets 4 s, then a 12 s "tap to pair" toast (the tap is the gesture); and if the
  workout is still unpaired 90 s in, it asks once more. Nothing fires once connected or after the workout
  ends. `test/hrforcepair.spec.mjs` (Playwright's clock).
- **Next-set coach: your weights, your pick, full-rest preview (feat 540):** candidates are now only the
  weights you have actually used on that exercise (history + today), never a computed 92.5 your gym may not
  have. A weight already typed into the set you are about to do (weight in, reps empty) is THE weight: the
  coach works out reps for it, the label reads "at your weight", Use disappears, and typing a weight repaints
  the card at once. Rest and HR penalties are now collected separately, and the same pick is re-run without
  them as "⏱ At full rest (in 1:20): 97.5kg × 7 · 72%". Retuned at the same time: reps in reserve 1.5 / 1 /
  0.5 (it was 2 / 1.5 / 1 with reps floored, which put the first ask near 88%); reps now round; and falling
  below the rep window is priced (0.15 for the first rep, then 0.35 each) instead of forbidden, so going in
  early gets an achievable 95 × 6 rather than a 42% 95 × 8.
- **Gym directory + usage (feat 539):** **Memberships** (`state.gymMemberships`: chain, tier, all locations
  or within N km of home) go to the cowork agent on a sixth channel, `gym-directory`; it looks each chain's
  clubs up on Google Maps and replies `{ gyms: [{ chain, name, address, lat, lng, placeId, mapsUrl }] }`.
  `coworkImportGymDirectory` only accepts chains you are a member of, with real coordinates. It matches by
  placeId, else onto a gym you made within 150 m (your name and pin win; the club gets its chain / address /
  Maps link), else adds a `source: 'directory'` gym copying the equipment, overrides and stable of a gym you
  set up at that chain. Re-runs update instead of duplicating; a mapsUrl that is not Google Maps is replaced
  by one built from the placeId. Setting the active gym now stamps `session.gymId` as well as the location
  name, and `sessionGymId` places older sessions by that name or by a start location within 300 m. The Gyms
  tab gains **Gym usage**: a 12-month heat map filterable per gym, visits / share / last / since per gym, the
  count of sessions not placed anywhere, and **Never trained at**, nearest to your most-visited gym first.
  On the map, visited pins grow with visits and carry "· N×"; never-visited directory clubs are small dots,
  and in the gym list they fold behind "＋ N more clubs". Closed clubs are not auto-removed.
  `test/gymdir.spec.mjs`.
- **Next-set coach (feat 538):** a card above the target tiles, "🧠 Next set 95kg × 8 · 78% · ~1 in reserve",
  with Use (prefills the weight, like a tile) and a "why" list naming every factor that moved it. `nextSetCoach`
  builds it in seven steps: (1) capacity from a recency-weighted (21-day half-life) session-best e1RM blended
  60/40 with the 90-day best, a rising-trend nudge, a layoff cut, +2.5% when the last session had no RPE (logged
  sets are rarely true failure); session spread, thin history and a long gap widen σ. (2) Per-hard-set fatigue
  LEARNED from your history (`nsLearnedDrop`: median e1RM drop between consecutive working sets at ~the same
  load; 3.5% / 2.5% defaults until 6 pairs exist), scaled by each set's hardness (RPE, else % of capacity).
  (3) Today's sets back-projected to fresh-equivalent e1RM pull the estimate toward the day you are having.
  (4) Rest: the last set's acute fatigue fades exponentially against `recommendRest` (~80% at its target; up
  to −6% going in early). (5) Live HR vs the median bpm you started this session's sets at: up to −4% and a
  "wait 30-60 s". (6) Before the first set only: muscle recovery, low readiness; a deload week is −10% and
  +2 RIR. (7) The ask: rep window from the plan step's load (heavy 3-6 / moderate 6-12 / light 12-20) or your
  habitual reps; RIR 2 → 1.5 → 1 on the last planned set; every weight the equipment can make (`progRound`)
  scored in "reps of error" — distance from the wanted reserve, odds below 70%, plate changes (−0.25/step
  from today's weight), the window's middle, a bonus for beating a record. Scoring on raw e1RM was tried and
  rejected: Epley always favours the lightest, longest ask (it jumped 100 → 85 × 12 after one set). The card
  repaints every 5 s from the rest tick. Weight × reps lifts only. `test/nextset.spec.mjs`.
- **Exercise picker pass (feats 533-537):** **533 — search reads more than the name:** `pickerSearchHay` builds one
  string per variation from its title, family, keywords, equipment, body part, every attachment / grip option and
  the muscles it mainly trains (≥25% of the set; lower and "back squat" matched every squat through the erectors).
  Cached per full picker render; typing re-renders only the list. **534 — alternate names:** `EX_ALIASES`
  (regex on the name → extra words), e.g. skullcrusher ↔ lying triceps extension, RFESS/BSS ↔ Bulgarian, zombie ↔
  Frankenstein. **535 — typos:** the one-edit check became a bounded edit distance (`_fzDist`), two edits from 10
  letters (at 8, "pulldown" is two edits from "pushdown"). When nothing matches, `pickerDidYouMean` swaps each
  unmatched word for the closest catalogue word and offers it only if that query finds something. **536 — one
  Filters sheet:** ★ / trained / recent / how-logged / volume / last-time moved behind "⚙ Filters · N" (still the
  feat-397 cycling pills, inside a `hidden` row), and every active filter shows as a chip under the pills — tap ✕
  to drop it, "Clear all" for the lot. **537 — Your usual:** with no search and more than 12 rows, the (filtered)
  exercises trained on the most days in the last 120 (2+ days) lead the list, up to six; they also stay in their
  family, and 🎲 ignores the copies. `test/picker2.spec.mjs`.
- **Sub-variations pick from in-app chips (feat 532):** the exercise page's attachment / grip / stance choice was a
  native `<select>`, which opens the phone's OS picker and can show nothing but labels. It is now a row of chips
  (`#trk-sub-select [data-sub-pick]`), each saying whether you have trained that option (`subTrainedMap`: sessions and
  how long ago, counting a mixed-sub set toward the sub it was done with) or "not trained yet". The per-set picker in
  mixed-sub mode stays a compact select.
- **Borrowed from other open-source trackers (feats 527-531):** five features picked from a survey of public
  GitHub workout apps (gym-gym, gymcoach, Fud AI, Skulpt). **527 — year heatmap:** under the Log calendar, the
  last 53 weeks as one square per day (`yearHeatmapHtml`), shaded in four steps by sets logged (1-9 / 10-19 /
  20-29 / 30+). It scrolls horizontally inside its own box and opens scrolled to today; a square jumps the month
  view to that day. **528 — one-tap recap:** the "Workout ended" toast now reads "tap to share recap" and stays
  for 8 s; tapping it sends `buildWorkoutText([session])` to the share sheet, or the clipboard where there is no
  share sheet (`shareWorkoutRecap`). The tap is the user gesture the share sheet needs. **529 — bodyweight goal:**
  `profile.goalWeightKg` (inside the already-synced profile, so no new sync key) draws a dashed line on the Weight
  trend chart, with the y-range widened to include it, plus a line saying the distance left and, from a
  least-squares slope over the last 4 weeks, an estimated date to reach it ("not trending toward it" when the
  slope points away, or the ETA is over two years). Blank clears it. **530 — follow what I did:** a program can
  run "📅 By the calendar" (unchanged) or "✅ By what I did" (`program.follow`). In the second mode,
  `programToday`/`programNextUp` return the pool session after the last one you finished (A → B → C → A), so a
  missed day shifts the cycle instead of skipping a session. A program session finished today stays "today" until
  midnight. Weekly adherence keeps scoring against the calendar. **531 — trisets and giant sets:** the live
  superset form takes 2-6 exercises (`pending.superset.list`; a set's `which` is a member index). "+ Exercise C"
  goes back to the picker (its banner's "back" returns to the form without discarding), the title becomes
  Superset / Triset / Giant set, and every member saves under one `supersetId`. Old `{a, b}` pendings migrate on
  read (`ssList`). Log cards tag groups ⇄ SS / TRI / GIANT by size. `test/borrowed.spec.mjs`.
- **Zombie Squat (feat 526):** the Frankenstein Squat is the lift creators call the Zombie Squat; its title
  carries both names so search finds either, and it is cross-linked into the Squat family.
- **The second external-database pass (feat 525):** the same comparison against **free-exercise-db** (876
  categorised entries). Its strongman, Olympic, powerlifting and speed-drill categories were where the catalogue
  was still thin; of 241 unmatched names, after naming variants and stretches, 29 were real (`PASS4_ROWS`,
  0x39C-0x3B8): clean and snatch from blocks, power and squat jerks, clean deadlift, jerk dip squat, Frankenstein
  squat; board press and speed squat; Conan’s wheel, rickshaw carry, power stairs, car deadlift, keg and sandbag
  loads; flat sprints, carioca, sledgehammer swings, single-leg lateral hops; med-ball overhead forward and supine
  chest throws; landmine linear jammer, KB pirate ships, spell caster, DB around-the-world, gorilla chin/crunch,
  seated leg tuck, finger curls; inline / ice skating. "Jerk dip" is not a ± dip. Also from 524's verification:
  every variation needs a motion figure — Outdoor Cardio runs on the running figure and the rides on the bike —
  and Chin Tucks sit in Corrective, because targeting `neck-training` (which the reference dataset only knows as
  `neck`) adopted a second copy of the neck family into the reference set. `test/outdoorcardio.spec.mjs`.
- **The external-database pass (feat 524):** instead of another judgment sweep, the catalogue was compared name by
  name against **wger** (an open exercise database, 904 English entries). 344 had no close match; most were naming
  variants ("Burpees", "Deadbug", "Facepull") or stretches, but two kinds of real gap stood out. **Outdoor cardio
  had no home** — running, cycling, swimming, walking and paddling existed only as gym machines, and Strava runs and
  rides were being filed under the *treadmill* and the *stationary bike*. A new **Outdoor Cardio** family (17:
  outdoor / easy / zone 2 / tempo / trail runs, track intervals, walking, hiking, road and mountain biking, pool
  swim, swim intervals, open water, kayak/canoe, SUP, cross-country and downhill skiing) takes them, and
  `_STRAVA_CARDIO_MAP` now sends outdoor sports there while only Virtual runs / rides stay on the machines.
  Previously imported activities keep the variation they were saved under — only new imports land outdoors.
  Plus 22 strength / mobility gaps in `PASS3_ROWS` (slots 0x386-0x39B): recumbent bike, jumping jacks, squat
  thrusts, sit-outs, the Bronco test, scaption, W-raise, Trap-3 raise, reverse snow angel, Meadows' shotgun row,
  speed deadlift, DB deadlift, DB hang power clean, incline skull crusher, scapular push-up, back bridge hold, heel
  touches, lying windshield wipers, plank leg lifts, chin tucks, stomach vacuum and pelvic-floor holds.
  `test/outdoorcardio.spec.mjs`; `coworkcardio.spec` now expects kayaking / swimming on their real entries.
- **The coach / creator sweep (feat 523):** "dip shrugs? search online for the signature exercises of the top
  current insta/tiktok coaches". Web research across creator rankings and coach-specific write-ups (Nippard,
  Israetel, Contreras, Knees-Over-Toes Guy, Squat University, Gironda, the calisthenics and glute-TikTok crowds, the
  viral walking formats) produced a candidate list; each name was checked against the full catalogue and 28 were
  missing: **Kelso shrug** and **dip shrug**, Gironda **sternum chin-up**, chest-supported T-bar row, deficit Pendlay
  row, Israetel's **lying dumbbell curl**, **cuffed cable lateral**, cable Y-raise, Nippard's **side-lying rear-delt
  fly**, prone incline Y-T-W, Contreras's **American deadlift** and **barbell kneeling squat**, kickstand RDL, seated
  banded abduction, the ATG **slant board squat** and **elephant walk**, Smith reverse lunge, lateral step-down,
  banded TKE, hip airplane, **planche push-up**, **ice cream maker**, tuck front lever row, pike compression lift,
  ring fly, and the **12-3-30** incline walk, **Japanese interval walking** and **rucking**. Moves only a single
  unverified source described (wall pilates, the teardrop squat) were left out rather than guessed at. Rows in
  `COACH_ROWS` (slots 0x36A-0x385); the reps-only and vest-style lists learned the new names. `test/coachsweep.spec.mjs`.
- **The mainstream-gap sweep (feat 522):** after the single-limb and plyo sweeps, every family was listed by size
  and each candidate name checked against the whole catalogue. The holes were in everyday vocabulary: Olympic
  lifting had 8 power variants and **no full clean, snatch, jerk or pull**; no barbell / cable / dumbbell upright
  row; no rope climb, wall walk, devil press, DB snatch, sumo deadlift high pull, cluster or bar-facing burpee; no
  atlas stone, axle, keg, frame or circus dumbbell; and a run of staple accessories — standing and dumbbell leg
  curls, DB hip thrust, feet-elevated bridge, fire hydrant, donkey kick, forward lunge, FFE / Smith split squats,
  lateral and crossover step-ups, cable triceps kickback, rolling DB and lying cable extensions, crucifix curl,
  Yates row, chest-supported rear-delt raise and rear-delt row, seated barbell and Smith shoulder press, EZ-bar
  pullover, incline cable fly, squeeze press, Lu raise, hanging and captain’s-chair knee raises, plank shoulder
  taps / up-downs / side-plank hip dips, the barbell wrist curls and wrist deviation, side-lying adduction, shuttle
  runs, hill sprints, med-ball scoop and backward tosses. 70 rows in `GAP_ROWS` (slots 0x324-0x369). Two logging
  bugs it exposed, both fixed in `exMode`: **"hang" made every lift from the hang a timed hold** (the existing Hang
  Power Clean and the KB Hang Snatch logged as seconds), and a plank you *move* in would have been a hold; "dips"
  in "hip dips" read as a ± dip; a rope climb names a rope but is bodyweight. `test/gapsweep.spec.mjs`.
- **The plyo + calisthenics sweep (feat 521):** "a lot of plyo (including with kettlebells and plates) and
  calisthenics stuff on instagram that is missing here". Plyometrics held 17 entries across two families — almost
  no loaded jumps, no pogos, hurdle hops or landing drills — and the calisthenics *skills* were absent apart from a
  wall handstand and the dragon flag. Every candidate name was checked against the full catalogue first; 54 added
  in `PLYO_CALI_ROWS` (slots 0x2EE-0x323, rows lead with their family id): **bodyweight lower** (pogo and
  single-leg pogo, hurdle and lateral hurdle hops, box jump-over, seated box jump, kneeling jump, star, frog,
  single-leg broad, Bulgarian split squat jump, 180° jump squat, depth drop, snap down, high knees, A-skip, butt
  kicks); **loaded** (trap bar jump, DB jump squat, KB goblet and sumo jump squats, plate and overhead-plate jump
  squats, plus bell and plate hop-over drills where the implement is only a target); **upper plyo** (explosive and
  clapping pull-ups, KB alternating plyo push-up, plate push-up hops, incline plyo push-up); **pull / dip skills**
  (chest-to-bar, typewriter, around-the-world, muscle-up negative, hanging windshield wiper, skin the cat, straight
  bar and Russian dips); **holds and skills** (tuck and full front lever, front lever raise, back lever, planche
  lean, tuck and straddle planche, human flag, freestanding handstand, handstand shoulder taps and walk, crow,
  elbow lever); **single-leg squats** (shrimp, dragon pistol, box pistol). Holds carry "Hold" so they log as time;
  feat 519's reps-only list learned hops, sprint drills, snap downs and skin the cat, vest-style learned the shrimp
  squat, and "(Plate Target)" no longer reads as a load; `VAR_EQUIP_OVERRIDES` drops the loading tool where a bell
  or plate is a marker or a hand position. `test/plyocali.spec.mjs`.
- **A fresh, granular plan stack (feat 520):** ten seed plans where every step aims at a variation, a head or an
  equipment line instead of a whole family, and its desc carries the reps and the intent. Six are a PPL **A/B
  rotation** in which B changes the angle, the implement and the rep range instead of repeating A — Push A heavy
  flat barbell / Push B overhead, low incline and one-arm flyes; Pull A vertical width / Pull B rows and
  thickness; Legs A quad-led squat / Legs B hinge and glutes. Plus **One Side at a Time** (built on the feat-518
  twins), **Upper Power** (heavy triples, then paired volume), **Delts & Arms — Head by Head**, and **Bodyweight
  Anywhere** with progressions in the step text. Muscle-head options were avoided where their secondary-target
  allowance drags in presses or pull-ups; named regexes are used instead. `test/plans520.spec.mjs` pins that
  every step resolves to real variations and says its reps, no step is a catalogue-wide catch-all, and A/B days
  overlap under 50%.
- **Bodyweight, and which load can really change (feat 519):** "a lot of exercises that should be bodyweight are
  not. Also it is bodyweight ± for all of these but that only makes sense when there is a counterweight or a vest".
  `exMode` knew only pull-ups, dips, muscle-ups, push-ups, inverted rows, pistols and Nordics — all as "± added".
  It now returns a `load` style: **assist** (pull-ups, chin-ups, dips, muscle-ups — a belt adds, a band or
  counterweight is negative; `BW±`), **vest** (push-ups, lunges, split squats, step-ups, inverted rows, Nordics,
  back extensions, bodyweight squats… — blank is normal, `Added (+)` only for a vest, plate or dumbbells; `BW+`)
  and **none** (crunches, sit-ups, leg raises, burpees, jumps, mountain climbers, superman, bird dog… — no weight
  field at all, a `BW` cell; `BW`). 88 → 231 bodyweight variations. Anything naming an implement (DB, plate,
  cable, machine, smith, sandbag…) or living in an implement family (kettlebell, mace, sandbag…) stays loaded;
  push-ups are bodyweight whatever the hands rest on; a band is not a loggable load. Reps no longer wait for a
  weight on any bodyweight lift; a reps-only lift is scored on reps (History: "Most reps"); no "+5 lb × 1" tile
  appears on a crunch, nor a vest tile until a vest has been used; only a ± lift still needs a bodyweight on file
  to save. Vest-style lifts draw empty-handed except lunges, which keep their dumbbell picker. Tests that meant
  "not time mode" now say so (`!== 'time'`) instead of `=== 'standard'`. `test/bwload.spec.mjs`.
- **The single-limb sweep (feat 518):** "there is a 1-arm variation for the LF triceps machine but NOT the LF
  preacher machine". All 1,611 variations were dumped from `VAR_INDEX`; 149 were already one-sided by title, id or
  sub-option, and every two-limb one was matched against them by title tokens. Of the ~470 strength candidates
  left without a twin, a one-sided twin was added where (a) one limb can drive the equipment — an independent-arm
  or single-bar pin/plate machine, a cable, a dumbbell pair — and (b) the one-sided lift is one people actually
  program (a weaker side, anti-rotation, a longer stretch or a past-midline squeeze). 30 rows in `ONE_LIMB_ROWS`
  across 17 families, slots 0x2D0-0x2ED; each row leads with its family id because they span families. Left alone
  on purpose: lifts that are one-sided by nature but don't say so (concentration curl, kickback, Kroc row, most
  kettlebell work, landmine press, cable laterals); ones a generic twin or sub-option already covers (Single-Leg
  Press / Curl, Single-Arm Pulldown, the 1-arm handle options on Cable Curl, Seated Cable Row and Rope Pushdown);
  barbell and bodyweight lifts with no one-sided form; and brand twins of a machine whose generic one-arm version
  now exists (Roc-It, the padded pec deck, the half-dome Freemotion fly). Titles carry "Single-Arm"/"Single-Leg",
  so the tier scaling's one-limb factor applies on its own. Bundled: the Life Fitness preacher's hammer and
  reverse grips (two-arm and new one-arm) were loading as dumbbell / barbell from the family's first equipment —
  `VAR_EQUIP_OVERRIDES` makes them `pin`. `test/onelimb.spec.mjs` pins all 31 pairs.
- **Holds and bodyweight lifts in their own words (feat 517):** feat 516 fixed the hold tiles, but the rest of
  the page still talked barbell. The root was one number: history ranked and compared sets by Epley e1RM on the
  *weight field* — seconds-as-reps for a hold, and added load for a bodyweight lift, so every pure-bodyweight
  pull-up or plank scored 0 and the "top set" was whichever came first. `setScorer(varUuid)` now defines "better"
  per movement — **seconds** for a hold, **e1RM on bodyweight + added (− assist)** for a bodyweight lift, Epley
  otherwise — and `getHistoryByKey`'s top set, the overload tag, the progression suggestion and the History
  exercise page all go through it. `fmtSetFor` prints a set the movement's way (`1:30`, `25×1:30`, `BW×8`,
  `+25×6`, `−20×8`). The record hint was two drifting copies (render + live update); it is one `recordHintText`
  now. On a hold or bodyweight lift: no e1RM neighbour card, no All-weights table (its columns are e1RM and
  Epley odds), sort chips are order/weight/time (or reps), and no "lighter" baseline below a bodyweight set.
  Bodyweight targets: 0 / negative added load counts, Max wt climbs toward less assistance (−20 → −15), an
  assisted set is never the rep record while an unassisted one exists, and a −20 base is not "beaten" by an
  empty session (the weight ladder starts from −∞, not 0). Both page types show the **bodyweight they are measured
  against with its age**, amber + "stale" past the same threshold as the workout-start warning, or a prompt when
  none is logged. ponytail: today's bodyweight scores past sets too — store a per-set snapshot if that ever
  matters. `test/bwholdwords.spec.mjs`.
- **Holds: the timer always shows, and the targets beat the record (feat 516):** two separate holes.
  *Timer* — a hold STARTS when a weight is entered (`wTs`), but typing a weight only updates the row in place
  (a re-render would steal focus mid-typing), so unless the ready/set/go cue was on (its "Go" re-renders) the
  ⏱ button never appeared. `syncHoldTimerBtn(i)` now adds/removes that one set's button in place on every
  weight commit. And a bodyweight hold (plank, dead hang) has no weight to type, so it never started at all:
  the active blank set now shows **⏱ Start hold**, which logs weight 0 through the canonical path (wTs, cue,
  set-start annunciation) and unlocks the Seconds field. *Targets* — weight-0 holds were skipped as "not a set"
  by `exBestSets` / `exSessionSets` / `exTargetProgress`, and one-tile-per-weight kept the **first** ask at a
  weight, so Prev top (+1 s over last time) hid the record tile whenever both sat at one weight — always, for a
  bodyweight hold. Now weight 0 counts for timed exercises, the tile kept at each weight is the **hardest** ask
  (this also fixes regular lifts where Prev top shared a weight with Max reps), the Epley tiles (Best e1RM, Wt
  PR, e1RM PR) are dropped for holds, Max wt becomes **Heaviest** (hold the heaviest weight 1 s longer, not
  1 s at +5 lb), Max reps becomes **Longest**, and asks print as a clock (`1:31`, `25×0:46`).
  `test/holdstart.spec.mjs`, `test/holdtargets.spec.mjs`.
- **All weights as a chart (feat 515):** the All-weights sheet gains a **Table | Chart** toggle (the table stays
  the default; the choice sticks for the session via `_wtView`). The chart is **two stacked plots on one shared
  weight axis** — e1RM (Best / 90-day best / Last session) above, PR odds (at this weight / new overall best, 0–100%)
  below — because kilograms and percentages never share a y-axis. Lines are 2px, gaps in a series are never bridged,
  dots carry a 2px surface ring; colours are the validated dataviz slots 1–5, stepped separately for dark and light
  surfaces (light aqua/yellow/magenta are sub-3:1, so every series is also direct-labelled at its end and the table
  stays one tap away). End labels that would collide are won by the headline series, and when ≥30% of weights have
  coinciding lines a note says so rather than letting a series look missing. Tapping or dragging moves a crosshair
  shared by both plots and fills a **docked readout** listing every series at that weight; only its **Load** button
  prefills the set — exploring never changes it. Arrow keys + Enter do the same from the keyboard. It opens on the
  weight with the best e1RM; fewer than two weights shows a message instead of a lone dot. `test/wtchart.spec.mjs`.
- **Diagnostics through the Analysis channel (feat 514):** the shelved plan was a sixth cowork channel for
  diagnosing incidents, but the **Analysis** channel already has everything such a channel needs — a question
  queue, an agent that answers, and a page that shows answers. What it lacked was *evidence about the app
  itself*. So instead of a new channel, its `context.json` gains a `diagnostics` block from `diagnosticsTrail()`,
  and you ask "why did my timers stop on Tuesday?" like any other question (the placeholder now suggests it).
  The trail is derived from feat 506's heartbeats — which ride the render path, so *silence* is the signal: a
  **heartbeat gap** is the screen going quiet for 20+ minutes mid-workout and coming back (usually backgrounded
  or locked); a session's **`silentBeforeEndMin`** is a workout that ended 20+ minutes after its last heartbeat —
  it went quiet and never came back, which is precisely the shape of "the timers stopped 2.5 h in" — as distinct
  from **`endReason: auto-inactivity`**, the app's own 40-minute auto-end, which stops every timer legitimately
  and looks identical from the outside. Plus the last 14 days of the event log (capped at 300 entries), recent
  cowork failures, the app build and the user agent. The Analysis `INSTRUCTIONS.md` explains how to read each
  signal and to say plainly when the evidence is not there rather than guess. With this, the open 2.5-hour timer
  todo becomes answerable the next time it happens. `test/diagtrail.spec.mjs`.
- **The log review (feat 513):** feat 511 started flagging sets that look like typos (`findLogAnomalies`), but
  there was nowhere to *act* on them. Now: every flagged set gets a **stable per-set id** (a hash of session date,
  variation, set index, weight and reps — two checks on one set share it). A **fifth cowork channel,
  `log-review`**, sends each one to the agent together with that lift's recent history, so it can tell a slipped
  decimal from a genuine PR by context rather than by the number alone; its `INSTRUCTIONS.md` says to propose
  `fix` only for a *clear* typo (a slipped decimal, weight and reps swapped, a lb/kg mix-up, a doubled digit) and
  `keep` otherwise. `coworkImportLogReview` stores replies as **proposals and nothing else** — a proposal for a
  set the app no longer flags is ignored, and an unusable `intended` (non-positive, reps over 100) is dropped,
  never half-applied. A **🔎 Worth checking** card on the Analysis page lists each flagged set with the agent's
  view and three actions: **Apply** the proposed fix (after a confirm that spells out the change), **Edit…**
  by hand through feat 499's guarded `editExisting`, or **It's right**, which records a dismissal so the set
  stops being flagged — in the list, the cowork context *and* the morning brief. `logReviewApply` refuses if the
  set no longer holds the values that were flagged, so a stale proposal can never overwrite a later hand edit.
  A dismissed set still counts toward the lift's best: if you say 300 kg was real, it was a PR. `state.logReview`
  is normalised, and syncs per entry through `mergeMap` + `SYNC_COLLECTION_KEYS`, so a "keep" on the phone reaches
  the desktop. `coworkproto.spec` and `coworktransports.spec` pinned the channel count at four and now expect
  five. `test/logreview.spec.mjs`.
- **Plan of the Day feedback (feat 512):** the agent wrote every Plan of the Day blind — it never learned whether
  the last one was used, which steps were skipped, whether the loads landed, or whether "45 minutes" really took
  80. `podOutcomes()` reports exactly that from data the app already keeps (`planExecutionSummary`, `stepStatus`,
  `stepEffort`, `skippedSteps`): for each daily plan still on record, a **status** — `done`, `not-done`, or
  `pending` (today's, not done *yet*, which is not the same as passed over) — and for a done plan the real
  duration against the agent's own `estimatedMin`, steps satisfied, sets logged against target, and per step
  whether it was skipped and whether its load target was hit. A plan that was not done reports **`didInstead`**
  when another workout replaced it that day ("a free workout", or the other plan's name), which is the strongest
  signal there is that the plan was wrong. It goes into the POD channel's `context.json` as `recentOutcomes`,
  and the POD `INSTRUCTIONS.md` now tells the agent to read it first and adapt — shorten plans that run long,
  stop prescribing what keeps getting skipped, progress what was completed with loads hit, make routinely-undone
  plans easier to start. The morning brief carries the three most recent finished outcomes and a one-line
  "Last Plan of the Day" summary. `dailyDate` is compared as a string, per the feat-511 timezone fix.
  `test/podfeedback.spec.mjs`. This was the first of the shelved cowork integrations.
- **A morning-brief digest in the cowork folder (feat 511):** `app-export.json` ships RAW data — sessions,
  Strava, body comp, plans, a recovery snapshot — so a separate morning-brief task reading the folder had to
  re-derive every conclusion the app already draws (e1RM trends, PRs, tiers, plateaus, muscle balance,
  readiness), and could land on numbers subtly different from what the app shows. The hub now also writes
  **`brief.json`** (a `morning-brief` envelope) and **`BRIEF.md`**, both from one pure `buildMorningBrief()`
  built entirely on the app's own functions: the **last workout** with PRs judged against everything before it;
  **training load** for the last 7 / prior 7 / last 28 days; every **lift** trained in 90 days with its best
  e1RM, 30-day trend, objective tier, plateau flag and whether it set a new all-time best; **muscle balance**
  (3-week average weekly sets vs target); **readiness** and 7-day **recovery** averages; **bodyweight** and its
  30-day change; the **active plan / today's Plan of the Day**; possible **data-entry errors**; the feat-506
  **diagnostic** trail; open **analysis questions**; and a **Method** section saying exactly how each number is
  computed. Two things make it trustworthy rather than merely present: a **Data gaps** list states what is
  missing (no Garmin data means recovery is *empty*, not zero; no gender means no tiers) so a brief never invents
  around it, and `BRIEF.md` closes with **guidance on writing the brief** (lead with today, cite the numbers,
  treat anomalies as "worth checking", no medical advice). `findLogAnomalies` is the seed of the shelved log
  sweep: it flags a set more than 25% above that lift's prior *sessions'* best, a weight above the exercise's
  max, or 50+ reps on a rep-counted lift — and changes nothing.
  **Freshness:** the brief is rewritten on every hub export (after workouts and on the feat-458 schedule) and
  by the periodic inbox poll whenever its *content* changed — the timestamp is excluded from that hash, so an
  idle folder is not rewritten identically every few minutes, yet freshly imported Garmin/Strava data reaches
  it. That hash first failed because `compositeRecovery()` is an unrounded fraction that creeps up continuously;
  it is carried as a whole percent. **A review of a rendered brief caught a real error before shipping:** a
  squat re-matching 142.5×5 for six sessions was labelled "all-time best this month", beside an open question
  asking why the squat had stalled — the flag meant *matched* where it must mean *beaten*, and the app's
  plateau detector does not fire when the best keeps being re-matched. It is now `newAllTimeBest30` (strictly
  above everything before 30 days), and a 0% trend across 3+ sessions reads "flat for 30 days". A second bug was
  caught before shipping too: `dailyDate` is a plain `YYYY-MM-DD`, and parsing it with `new Date()` reads UTC
  midnight — in any timezone west of UTC that is the *previous* local day, so today's Plan of the Day would never
  have matched. It is compared as a string; the regression test pins `timezoneId: 'America/New_York'` because in
  UTC (where CI runs) the bug happens to give the right answer, and it was confirmed to fail with the bug put back.
  The README now sends any agent to `BRIEF.md` first. `test/morningbrief.spec.mjs` (12 tests, including the stall
  and the timezone case).
- **The Arnold press splits into seated and standing (feat 510):** it was one entry whose own reference setup
  read *"Seated or standing"*, so a seated set and a standing set shared one progression line even though
  standing costs far more trunk and leg stability. Split as **two separate variations**, not a sub-option: a
  sub-option starts a fresh tracking key per option (`trackingKey` is `varUuid|subUuid`) while old sets keep the
  bare uuid, so the existing history would have landed under neither. The **existing entry keeps its uuid and
  id** (`arnold-press`, so every logged set, plan option and cross-link still resolves) and is retitled
  **Seated Arnold Press** — per the rule *"assume the one I have already done is the EASIER one"*, and seated is
  the easier version since the backrest takes the trunk and legs out of it; its reference setup now says
  "back against the pad" instead of "seated or standing". **Standing Arnold Press** is new, via
  `pushCompactRows` on `shoulder-press` at slot **0x2CF** (next free is now 0x2D0), with its own reference entry
  and a tip saying to expect less weight than seated. It gets the same `VAR_EQUIP_OVERRIDES` dumbbell entry as
  its twin — without it a title with no equipment word inherits the family's first-listed *barbell* loader,
  which is the exact original Arnold-press bug — and the same `adv` difficulty. The sweep that found it: every
  other press, curl, raise, shrug, row and calf family was checked; the DB press, lateral raise and calf raise
  are already split by position, and the DB overhead extension already carries Seated/Standing as sub-options.
  The Barbell Overhead Press was deliberately left alone — conventionally it *means* standing, so relabelling
  its history as seated would misdescribe what was logged. `test/arnoldsplit.spec.mjs`.
- **A 🌍 Tiers slide in the tips carousel (feat 509):** the per-set 🌍 chip told you which tier a set landed in,
  but never what any tier would actually *take*, so the label read as a verdict you could not argue with. The
  carousel gains a seventh tab — feat 470 sized the row for seven before feat 474 moved Motion out — showing,
  for **this exercise, in your units, for your bodyweight / gender / age**, the load each tier needs as a 1-rep
  and a 5-rep set (Epley, snapped to the nearest plate increment), with your best-ever set marked on its row.
  A capped family (feat 503/508) shows no Inhuman row and says why; a movement with no standard says so; with
  no gender or bodyweight it asks for the specific missing one rather than guessing. **The scaling was factored
  out** of `objectiveSetTier` into `objectiveTierFactors(varUuid, info)` — the lines moved verbatim, the
  comparison's multiplication order included — so the slide and the chip cannot disagree on a borderline set;
  the unchanged `objtier.spec.mjs` passing is the proof the refactor is behaviour-identical, and
  `test/tierslide.spec.mjs` asserts that a 1-rep set just above each printed load reads exactly that tier on the
  chip. Also pins the cutoffs, the capped-family row set, the best-set marker, the missing-biometrics messages,
  and that all seven tabs still sit on one row on the phone profile.
- **The rest of the tier table, from what each lift physically entails (feat 508):** feat 503 re-anchored the
  lifts with real records and capped the six obvious machines, leaving eleven families on their feat-438 top
  bound because there was no record to anchor to. Rather than invent numbers, each was set from **what the
  movement physically entails** — its lever, what truly limits it, whether a machine or cable stack caps it,
  and whether a heavy rep is a feat or merely a cheat — and every line now carries its own one-line rationale
  in `STRENGTH_STANDARDS`. **Capped at Elite (4):** `lat-pulldown` (a machine; past bodyweight the thigh pad is
  what holds you down, so the top end tests the stack), `tricep-extension` (mostly stack-capped pushdowns, plus
  skull crushers where the elbow sets the limit), `chest-fly` (the long lever keeps a true fly light; load it
  heavy and it bends into a press), `pullover` (long-lever shoulder extension at end range — grinding one is an
  injury, not a feat). **Raised (1):** `row` 1.70 → 2.00, since grip and a lower-back isometric limit it and
  body english routinely inflates the load. **Kept (6)**, because their top already marks a genuine physical
  ceiling: strict `shoulder-press` 1.35, `lunge` 1.70 (balance-limited, one working leg), `bicep-curl` 1.10
  (the strict-curl record), `hammer-curl` 0.75 per dumbbell, and `lateral-raise` / `front-raise` at 0.45 / 0.50
  per dumbbell (very long levers on small muscles — heavy laterals are swung, not raised). Ten of the 22
  families now cap at Elite. Before choosing, the equipment mix was measured from the catalogue: lat-pulldown is
  14/14 cable/machine and the other three capped families are majority cable/machine or mixed.
  `test/objtier.spec.mjs` pins that every family is deliberately 3 or 4 cutoffs and that a capped accessory
  tops out at Elite however heavy the load.
- **Carrying your sets to another exercise is a feature (feat 507):** feat 499 found that a strength→strength
  pick in the picker never discarded anything — `_applyPickedVar` leaves `pending.sets` alone, so the typed
  sets travel to the new exercise — which made feat 151's "Picking a different exercise will discard them"
  untrue of every route through the Change-exercise button. Settled as **a feature** (you picked the barbell
  bench, meant the dumbbell one, and your numbers follow you), so the button **no longer warns**: opening the
  picker discards nothing. The carry is no longer *silent* either — a 4 s toast says "↪ 2 sets moved to
  <exercise>", which is the honest replacement for the false warning and stops a set being re-attributed by
  surprise. The one destructive pick, **switching to cardio** (it empties the sheet), is still guarded at its
  own destruction point by feat 499, and every cardio pick now routes through `guardPendingDiscard`, which runs
  synchronously below its threshold. With the early prompt gone no route can chain two guards, so feat 499's
  `_discardGrant` — which existed only to stop Change-exercise and a cardio pick asking twice for one intent —
  is **deleted** along with its reset on the feat-107 abort. `test/changeexconfirm.spec.mjs` is rewritten to the
  new contract (no prompt, sets carried with a toast, cardio still asks, no toast with nothing entered).
- **A workout leaves a trail, and an auto-end says so (feat 506):** *"timer functions appeared to stop
  working about 2.5 h into a workout"* — one occurrence, no repro, no evidence. Two changes so the next one is
  diagnosable rather than a guess. **(1) A heartbeat** (`workoutHeartbeat`, throttled to 10 minutes) logging
  elapsed / idle / set-count / `document.visibilityState` into the existing 500-entry `logEvent` ring, which
  the Data page can already export. It deliberately rides the **render** path (`maybeAutoEndActive`) rather
  than a timer of its own: if the UI stops updating, heartbeats simply stop, and their last entry timestamps
  the freeze — a heartbeat on its own `setInterval` could keep ticking while the screen was dead and prove
  nothing. ~20 entries for a long session. **(2) The inactivity auto-end is no longer silent.** `shouldAutoEnd`
  ends a session after `autoEndMinutes` (**default 40**) of inactivity *since the last set* — not after a
  total duration — so one long rest (a phone call, a queue for the rack) ends the workout and every timer
  legitimately stops, which is indistinguishable from the timers breaking. Over 2.5 h that is easy to hit by
  accident, and it is the **leading suspect** for the report. It now toasts (6 s) and logs a `warn` with the
  idle minutes and the limit that triggered it. Still unproven: the other twelve `setInterval` sites have no
  revive-on-visible path (only the rest tick does, feat 248) — see `TODO.md`, which keeps that lead open.
  `test/workoutheartbeat.spec.mjs` seeds a session 2.5 h in and covers the throttle, the ended-workout
  silence, the auto-end's toast + `warn` detail, and a within-limit session being left alone.
- **The quick 🔊 menu covers the spoken timers (feat 505):** `soundSources()` stopped at four rows —
  metronome, rest cues, spoken tips, button taps — so tuning anything else mid-workout meant leaving the
  screen for the Settings drawer. Six more rows join them, the spoken timers first: **Hold timer voice**
  (`wc.holdVoiceStop`), **Set start call** and **Set end call** (`annunciation.start` / `.end`, both default
  off), **Exercise voice** (`wc.exVoice`), **Set quality tone** (`wc.setQualityTone`) and **Rest timer**
  (`wc.restTimer`). Each is audio-only — no haptic chip, since none of them vibrate. Only settings that are
  genuinely **boolean** came across: the numeric ones (hold-voice buffer seconds, the callout caps) and the
  voice picker stay in the drawer, because a popover anchored to the top bar is the wrong place for steppers
  and its whole point is being quick. The start/end callouts write through `annunciationCfg()` spread rather
  than replacing `state.annunciation`, so toggling from the popover cannot flatten the caps or the feat-209
  ducking preference. The menu already had `max-height` + `overflow-y: auto`, so ten rows scroll rather than
  overflow. The existing "Sound settings →" link now **lands on the audio settings** instead of the top of a
  long drawer, by driving the real search box's `input` event so the filter path stays the one thing that
  knows how to narrow it. `test/audioquick.spec.mjs` round-trips every new row against its real setting,
  pins the caps surviving a toggle, and checks the menu still fits a phone.
- **Target tiles are ladders now (feat 504):** beating a target used to fill the tile green and retire it,
  and the "PRs today" badge counted distinct WEIGHTS that beat their own record — so climbing the Max-wt tile
  minted a fresh PR at every rung, exactly the "milking one easy button" problem. Four changes:
  **(a)** a green **border**, not a fill (`.target-btn.hit` loses its background tint and the ✓, because the
  tile is still live — it just moved up); **(b)** the tile **advances**: `exTargetProgress(varUuid, subUuid, w,
  r, axis, inc)` counts how many rungs this session has cleared and returns the next ask. Most tiles climb the
  **reps** axis (one more rep at the same weight); the **Max-wt** tile climbs the **weight** axis in `wInc`
  increments, which is why the defs array grew a 5th "axis" slot; **(c)** a `.tb-streak` pill in the tile's
  corner once `n > 1`, showing the rungs cleared; **(d)** the PR badge counts **tiles beaten, one apiece**,
  however many rungs you climb — `exSessionPrCount` is retired.
  **The design constraint that shaped all of it:** *"this needs to handle if accidentally enter something big
  then delete it."* So nothing is an incrementing counter — the rung count, the advanced ask, the streak and
  the PR credit are all **derived from the session's current sets on every recompute**, the way hit-detection
  always was. Fat-finger 300 kg and every tile jumps several rungs; delete it and all of it rolls back, which
  falls out for free rather than needing cleanup. `refreshTargetHits` judges a tile by its **base** ask
  (`data-w0`/`data-r0`, with `data-w`/`data-r` holding wherever the ladder reached) and keeps feat 482's
  DOM-only promise while nothing has moved; once a rung changes, the printed ask is stale and only a real
  render can rewrite it, so it defers to `renderModal()`. Tile identity — and the "same weight twice = one
  button" dedupe — stays keyed on the **base** ask, so a tile cannot collide with itself as it climbs.
  feat 478's auto-collapse is kept rather than retired: a tile counts as satisfied once **hit at least once**,
  so `N/N hit` is still reachable and you still get the screen room back. `test/targetladder.spec.mjs` covers
  both ladders rung by rung, the border-not-fill computed style, the streak threshold, the auto-collapse, and
  the fat-finger roll-back asserting the state is byte-identical to before.
- **"Inhuman" means record territory again (feat 503):** the top tier was still handed out too freely, and on
  some movements a bodyweight ratio cannot express the feats it is named for. Two changes. **(a) Machine and
  heavy-isolation families carry only THREE cutoffs** and so cap at **Elite** — `leg-press`, `leg-curl`,
  `leg-extension`, `calf-raise`, `hip-thrust`, `shrugs`. Machine leverage differs by manufacturer, stacks run
  out and partial ROM inflates the load, so "4.5× bodyweight on a leg press" describes a sled's geometry, not a
  human; at 80 kg the old top bounds meant a 360 kg leg press, a 200 kg calf raise, a 248 kg hip thrust and a
  120 kg leg curl, all loads plenty of gym regulars hit. `objectiveSetTier`'s loop is now bounded by
  `table.length` rather than a hard-coded `4` — a 3-entry table used to stop only because `ratio >= undefined`
  is false, which worked by accident. **(b) Where a lift has real raw records, Inhuman sits near them**
  (~90% of the all-time raw world-record ratio for an ~83-93 kg lifter): squat `2.75 → 3.25`, deadlift
  `3.00 → 3.85`, bench `2.15 → 2.50`, with incline/decline scaled off bench (`2.10` / `2.55`). The old 3.00×
  deadlift line was **below** Eddie Hall's 500 kg at ~196 kg bodyweight (~2.55×), so the scale flattered light
  lifters and under-rated the actual strongman feats. Lower bounds are untouched (feat 438 tuned those, and the
  complaint was only about the top), and lifts with no comparable record reference keep their feat-438 number —
  see `TODO.md`, since guessing a number for a cable fly is how the tier lost its meaning in the first place.
  `test/objtier.spec.mjs` pins the Elite cap for all six capped families however heavy the load, that a 2.8×
  squat now reads Elite while 3.4× reads Inhuman, and Hall's ratio as the motivating absurdity.
- **The picker says how an exercise is logged (feat 502):** `exMode` has always classified every variation
  from its title — **time** (hang / hold / plank / L-sit / wall sit / isometric), **distance** (carries, sled,
  yoke), **bodyweight** (pull-up, dip, push-up, pistol, nordic) and **standard** — but nothing surfaced it, so
  you discovered a movement was a hold only when the sets form opened with a **Time** field instead of Reps.
  Two halves: **(a)** a `.mode-badge` in the picker row's right-hand cluster (both the primary rows and the
  feat-167 cross-link rows), ⏱ for a timed hold and 📏 for distance. Only those two get a badge — they are the
  modes that *replace* the reps field; bodyweight still counts reps, so badging it would be noise, and plain
  rep work stays bare. **(b)** a sixth cycling pill (`⏱ How logged?`, feat-397 pattern, default off) walking
  `all → ⏱ Holds → 📏 Distance → 💪 Bodyweight → 🔢 Reps`, so **all four** modes are filterable even though only
  two are badged. One `failsMode` check in `filterVariations`, applied to both loops, stacks with every other
  pill and the plan-step filter. Note `exMode` is a title regex with no per-variation override, so the badge
  inherits any misclassification — feat 495 deliberately named "Sorensen Hold" to land in time mode. If the
  icon ever makes a wrong mode visible, that regex is the thing to fix (or the point at which an explicit
  per-variation mode field starts earning its keep), not the badge. `test/pickermode.spec.mjs`.
- **No target asks for a 423-rep set (feat 501):** the `🚀 e1RM PR` tile solved Epley for reps and printed
  whatever fell out — `need = floor(30 × (allBest/w − 1)) + 1`, which against a light candidate weight is
  hundreds of reps (a 150 e1RM vs 10 kg solves to 421). Epley only describes humans to ~10-12 reps.
  The deeper fault was that the **ranking could not tell a sane ask from an absurd one**: `pv` compares
  `30 × (cap/w − 1)` against that same `need`, so both sides are the identical Epley extrapolation and when
  `cap ≈ allBest` they cancel — `X − need = frac(X) − 1 ∈ [−1, 0)` at **every** weight, pinning `pv` into a
  narrow ~34-50% band whether the tile is asking "4 reps at 186" or "23 at 116". So the fix is at **candidate
  selection**, not in the formula: `E1_PATH_MAX_REPS = 12` gates which weights are eligible, and if none
  qualify the tile is **absent** rather than fantasy. `e1NeedAt(w, allBest)` is now the single source for that
  arithmetic, shared with `pv` so the two cannot drift. `estimated1RM` is deliberately untouched — it feeds
  trends, achievements, `objectiveSetTier` and `exSessionPrCount`, a far larger blast radius than this tile.
  The `🎯 Wt PR` pick needs no ceiling: its reps are *that weight's own record + 1*, grounded in a set you
  really did. Why this showed up in practice: the render claims the four classic tiles' weights first
  (feat 494's `claimed`), so the weight holding the record is usually taken and the e1RM pick fell through to
  the lightest row in your history — exactly where the arithmetic goes mad. `test/prtargets.spec.mjs` pins
  both halves (the plausible weight wins; with it claimed there is **no** tile instead of a 103-rep one) plus
  a render-level sweep that no `.target-btn` ever asks beyond the ceiling.
- **One row per exercise on a plan step (feat 500):** a plan-step filter listed cross-linked exercises
  **twice** — a Back Extension step showed *Single-Leg Back Extension* under **Roman Chair Work** and again as
  a feat-167 cross-link under **Back Extension**. Both passes in `filterVariations` legitimately matched: the
  step's qualifying set deliberately includes cross-linked variations, so the primary pass keeps the exercise
  under its own family while the secondary pass emits it under the step's base movement. feat 497 taking the
  table from 310 to 478 links is what made it obvious. Now, **when a step filter is active**, a cross-link row
  is dropped once that uuid is already listed — which also collapses the second case the first cut missed: a
  movement cross-linked into *two* base families (feat 497 filed the glute-focused back extension under both
  `back-extension` and `glute-accessories`) was showing as two cross-link rows with no primary row at all.
  One `Set` seeded with every primary row, then first-wins across the secondaries, handles both.
  **Deliberately conditional on the step filter:** while browsing, the cross-link under a base movement is the
  affordance that tells you roman chair work *is* back-extension work, and the two copies sit in distant family
  sections rather than side by side. And the drop is keyed on the primary row being **genuinely in this result
  set**, never on a home family merely existing — a reconciled duplicate is suppressed in its home family, and
  a home family can be filtered out by the mega/sub/equip pills or hidden by the active gym, and in both cases
  the cross-link row is the only way to reach that exercise. `test/crosslinks.spec.mjs` covers all three: every
  exercise exactly once on a step, the cross-link surviving when its own family is filtered out (step on
  `back-extension` with the mega pill on *lower*, so the core-mega roman chair rows have no primary row), and
  unfiltered browsing keeping the feat-167 listing intact.
- **One guard for discarding the in-progress sheet (feat 499):** tapping a plan-step **option chip** destroyed
  2+ entered-but-unsaved sets with no warning at all, and because `startExerciseFromSuggestion` ends in
  `savePending()` the localStorage copy went with them. Root cause: feat 151's confirm was written **inline in the
  `#trk-change-exercise` handler**, and it guarded only a *state flip* (`showPicker = true`) — the actual
  destruction happens in `startExerciseFromSuggestion` / `startExerciseFromPlanOption` / `editExisting`, so every
  route that did not go through that one button inherited **zero** protection. Now there is one named
  `guardPendingDiscard(run, opts)` next to `hasUnsavedSets`, applied at the destruction points so future entry
  points are covered by construction: the plan-option chips (both the `variation` and `movement` branches, the
  former delegating so one tap can never prompt twice), `editExisting` (whose comment falsely claimed it stashed
  `pending` — nothing ever did), and the Change-exercise button itself, which keeps its exact wording. Counting
  stays feat 151's — rows with a *parseable weight*, prompt at **2+**, never while `modalState.isEditing` —
  deliberately **not** `hasUnsavedSets()`, which is a looser weight-OR-reps predicate built for `endWorkout` and
  would nag on a single typed weight. The guard stays **synchronous when there is nothing to lose**, which is what
  keeps `test/firstsetblank.spec.mjs:31` (a direct call plus an immediate assertion) green. `test/planoptguard.spec.mjs`
  covers the reported regression, Keep-logging losing nothing, the confirm path, the 1-set passthrough, the
  logged-row overwrite, and the synchronous case.
  Three things a design review of the first cut turned up, all fixed here: **(a)** the message double-escaped the
  exercise name, because `choiceDialog` already escapes `opts.message` — the 14 variation titles holding an
  apostrophe or `&` read "Farmer&#39;s Carry" (a feat-151 bug, inherited by the extraction and now gone);
  **(b)** the picker row has *two* outcomes and only one destroys — a **cardio** pick empties `pending.sets`,
  so that case is guarded (`_applyPickedVar` split out so it can run after a confirm), while a
  strength→strength pick *carries the typed sets over* and deliberately does **not** claim to discard;
  **(c)** `editExisting` re-resolves its exercise inside the callback instead of closing over it, since a feat-124
  cloud pull can replace `state.sessions` while the confirm is open. Because the Change-exercise button asks
  *before* the picker and a cardio row can ask *after* it, a `_discardGrant` keyed to `{varUuid, n}` records an
  approval so one intent prompts once; it is self-invalidating (the discard it authorises changes `varUuid` and
  zeroes `n`) and is withdrawn by the feat-107 "Back to current" abort.
  **Still open, filed in `TODO.md`:** that strength→strength carry-over is re-attribution rather than loss — the
  sets would save under the exercise you switched *to*. Which behaviour is wanted is a product decision.
- **The cross-link table brought up to date (feat 497):** feat 453 swept the implement families that
  existed then; everything added since (sliders, roman chair, pilates mat, gymnastics core, specialty
  implements/bars, pin lifts, equipment hacks, climbing, ATG, Hyrox, advanced plyos) went in with **zero**
  cross-links, so a Hamstring Curl plan step never offered the Slider Hamstring Curl and a Back Extension
  step never offered the roman chair work. A title-pattern sweep over all 1,606 variations proposed 323
  candidates; the reviewed result adds **168 links across 41 base movements**, taking
  `SECONDARY_PARENTS_BY_ID` from 310 to 478. Eleven base movements had no entry at all and now do
  (`obliques`, `leg-extension`, `tibialis`, `calf-raise`, `pull-up`, `dips`, `lat-pulldown`, `rower`,
  `plyometrics`, `treadmill`, `neck-training`). The sweep's false positives were the interesting part and
  are deliberately excluded: a *Hyperextension Bench* Sissy Squat is not a back extension (it's a
  knee-extension movement that borrows the bench, so it links to `leg-extension`), a Close-Grip Bench Press
  is not grip work, a Pike *Push-Up* is a shoulder press not an ab pike, and the Supple Leopard wall squats
  are mobility, not squats. Same doctrine as feat 453 — additive, nothing suppressed, authored by readable
  `family/variationId`. New `test/crosslinks.spec.mjs` (the file the feat-453 comment always claimed
  existed) asserts 20 representative links satisfy the base plan step while staying visible at home, that
  the eleven newly-linked bases are non-empty, and that a roman chair *sit-up* does **not** leak into a
  Back Extension step; the feat-453 no-dangle and no-suppressed-link invariants still cover the whole table.
- **The masked test debt paid down (feat 496):** four tests had been failing silently since feats
  492/493 — the shard commands piped Playwright through `tail`/`grep`, which swallowed the exit code,
  so "all green" was really "the pipe exited 0". The debts: (1) `slider-work` (feat 492's new family)
  was never added to `FAMILY_MOTION`, leaving all ten sliders with no motion figure — they glide on
  the floor, so they get the plank pattern; (2) the Burn Machine is a HANDHELD rotating implement
  whose brand name tripped the feat-414 "machine-titled ⇒ draws a station" scan — it now renders a
  held tool via `MOTION_VARS` (like the mace family) and the scan excludes the brand like it excludes
  "smith"; (3) the biggest one: every keyword line ever written on a BASE family's reference entry
  ("occlusion", "mace around the world", …) was dead weight for the picker, because only EXTRA
  families carry keywords into FAMILIES — a one-loop backfill after both datasets load makes all of
  them (and feat 495's new back-extension keywords) genuinely searchable. Plus the one real feat-494
  regression: prtargets' hit test logged a set that beat the old matching ask but fell one rep short
  of the new beating ask — the seed set gains that rep. Lesson recorded: never pipe the suite through
  anything; the exit code is the verdict.
- **The reverse hyper corner and the roman chair leftovers (feat 495):** the catalogue owned the
  Reverse Hyper Machine but none of its training vocabulary, and sixteen Roman chair positions but not
  the last three. Into the base `back-extension` family (slots `0x2C8-0x2CB`, via `pushCompactRows` —
  base families are adopt()-safe): Single-Leg, Banded and Strict (dead-stop) Reverse Hypers, plus the
  Sorensen Hold — titled with "Hold" so `exMode` routes it to time, dosed as the Biering-Sorensen
  endurance test it is. Into the base `roman-chair` family (slots `0x2CC-0x2CE`): Twisting Back
  Extension (the QL/oblique rotation), Single-Leg Back Extension, and the GHD Sit-Up — written with
  the rhabdo warning up front, since the catalogue carried the GHR but nowhere named the sit-up half
  of the machine. The back-extension reference keywords pick up the new vocabulary. Next free: `0x2CF`.
- **Targets that beat records, and a picker that talks steps (feat 494):** four flow fixes in one.
  The six target tiles now propose sets that BEAT their record instead of matching it — matching ties,
  and a tie is not a PR: +1 rep on the record set for prev-top / best-e1RM / max-reps (one more rep at
  the same weight always out-does the recorded e1RM too), one weight increment up (kg +2.5 / lb +5) at
  a single rep for max-weight — falling back to +1 rep when the ⚖️ cap forbids going heavier. The two
  feat-477 PR tiles already beat by construction. "Change exercise" (and the feat-107 back-to-current
  abort) now clear `planStepFilter`, so the picker opens browsing ALL exercises — the stale step
  selection that forced a manual deselect came from aborted step browses that never cleared it. The
  feat-207 end-of-exercise callout ("One more, then X") now names the FIRST incomplete step in plan
  order instead of the next one after the current (wrapping) — plans are ordered for a reason; a
  skipped early step should be called back first. And the picker now SPEAKS the selected step's
  detailed description (`st.desc`) — on `openStepPicker`, on step-chip change, and on the feat-114
  post-save auto-advance — through the same coachified speech path as the feat-66 tips (and gated by
  the same preference), deduped module-level so the same description is never spoken twice in a row.
- **BFR, the ladder, the wobble and the recovery drawer (feat 493):** the rest of the audit shortlist.
  **BFR / occlusion** homes with Tempo & Tension Methods (slots `0x2B9-0x2BB`) because it is a method,
  not a movement: arm work, leg work and the original Kaatsu walking protocol — written safety-first,
  with the medical rule-outs (clotting history, uncontrolled BP, pregnancy) in the setup lines,
  partial-pressure-only guidance (arms snug ~4-5/10, legs ~6-7/10, never a tourniquet), 20-30% 1RM, the
  30-15-15-15 scheme, cuff-time caps and hard stop signs leading the mistakes. **Agility ladder** fills
  thin Plyometrics (`0x2BC-0x2BF`): two-in two-out, lateral in-in-out-out, the Icky Shuffle, single-leg
  hops. **BOSU + balance board** join Core Anti-Movement per the feat-454 homing rule (`0x2C0-0x2C3`):
  BOSU squat, BOSU push-up (bodyweight mode via title), single-leg balance hold and balance board hold
  (both time mode). **Recovery tools** fill thin Foam Rolling / SMR (`0x2C4-0x2C7`): massage gun sweep,
  peanut ball t-spine, yoga wheel spine extension, stretching strap series. Keywords updated on all four
  families; `griptools.spec` asserts slots, docs, the three-way mode split and searchability. Next free
  slot: `0x2C8`.
- **Sliders, fingers, strands and a pair of reels (feat 492):** the "more" sweep, steered by five
  screenshots. **Sliders / gliding discs** had zero coverage for a genuinely family-sized vocabulary, so
  `slider-work` joins the extra families (slots `0x2A0-0x2A9`): mountain climber, knee tuck, pike, body
  saw, plank jack (time mode via "plank"), chest fly, hamstring curl, reverse/lateral lunge, bear crawl —
  the tool is friction, so nothing ever unloads mid-rep. **Hangboard + pinch block** fill the 3-entry
  climbing family (`0x2AA-0x2AE`, all five time-mode via hang/hold): jug dead hang, half-crimp, open-hand,
  repeater hang, pinch block hold. They are spread straight into the climbing `EXTRA_FAMILIES` entry
  rather than pushed, because `pushCompactRows` into an extra family would route through
  `injectExtraIntoReference`'s `adopt()`, which rebuilds the reference entry from FAMILIES — where an
  extra family's variations are all `_extra` — and would silently drop the three existing climbing
  entries. Every row repeats the guide's own rule: no hangboarding until ~a year of consistent climbing.
  **Chest expander** (`0x2AF-0x2B3`, Specialty Implements) finally backs the keyword feat 484 left
  dangling: front pull-apart, overhead pull-down, behind-the-back press-out, archer pull, strand curl.
  **The reels**: gorilla high pull and the seated kettlebell trident (`0x2B4-0x2B5`, kettlebell-specific;
  the hand-exchange/juggling vocabulary was already in from feat 445), and mace "around the world / 360 /
  10 to 2" added as keywords only — the moves themselves already exist. **Eagle claw gripper**
  (`0x2B6-0x2B8`, Grip Training) for the JY-8819 in hand: five-finger press, single-finger audit,
  closed-claw hold (time mode). Reference keywords updated for grip-training, mace-club-work, climbing
  and specialty-implements; `griptools.spec` asserts slots, docs, modes and searchability. Next free
  slot: `0x2B9`.
- **The rest of the power twister, and the whole ab roller (feat 488):** two tools the catalogue only
  half-covered. The **power twister** shipped with its three front bends (feat 484) and none of the other
  positions the bar actually reaches; six rows finish it (slots `0x292-0x297`, Specialty Implements) —
  behind-the-neck and behind-the-back bends (the two that reverse the line of pull into the rear delts,
  upper back and triceps), the single-arm braced bend (one handle on the hip, so a coasting side gets
  found), the side bend (bar vertical, lats and obliques closing it), an isometric closed-position hold,
  and a narrow-grip wrist bend for the forearms. The **ab roller** had two entries — a tucked kneeling
  crunch and one generic rollout — for a tool whose entire point is a *progression*; eight rows build it
  (slots `0x298-0x29F`, Core Anti-Movement) in the order it is actually learned: wall-limited and elevated
  first (both continuous dials — centimetres from the wall, one stair at a time — which is why they sit
  ahead of the kneeling rollout, not behind it), then negatives as the bridge, then standing, then the
  angled (oblique), single-arm (anti-rotation in a rollout costume), extended-hold and banded variants past
  it. Both tools stay in their existing homes per the feat-454 rule rather than getting families of their
  own. `exMode`'s title regex gives the two static entries (*Power Twister Isometric Hold*, *Ab Wheel
  Extended Hold*) weight × seconds for free; every bend and rollout stays reps. Family keywords gained
  “ab roller / rollout / …” and the new twister positions so feat 487's forgiving search reaches them.
  `griptools.spec` covers the new slots with its existing generic loop, plus the mode split and a picker
  reachability check.
- **Forgiving search, everywhere, default on (feat 487):** feat 419's token matcher required every query
  word as an exact substring, which quietly punished the gym vocabulary itself: "pushup" missed *Push-Up*,
  "curls" missed *Curl*, "dumbell" missed everything. `searchMatchTokens` gains a forgiving layer behind
  `state.fuzzySearch` (default **on**, toggle in Settings › More preferences; off = the pre-487 behaviour
  verbatim), applied token-by-token only after a strict hit fails: **punctuation folding** ("pushup" ↔
  "push-up"), **query-plural trim** ("curls" → curl), a **small unambiguous shorthand map** (db/bb/kb/ohp/
  bp/rdl/sldl/dl/bw/ghr/lf/fm/coc/cgbp), and **one-edit typo tolerance** for tokens of 5+ letters (insert /
  delete / substitute / swap via an O(n) one-edit check — no distance matrix), including against word
  prefixes so a typo mid-typing still matches. Because the layer lives inside the one shared matcher, the
  exercise picker and the in-app reference got it for free; the glossary (list + podcast queue), plans list,
  plan-builder option picker, help-page search, settings-drawer search and both media searches were
  re-routed through it. Two adjacent wins while in there: the picker's haystack now includes **family
  keywords**, and `applyExtraFamilies` finally carries `keywords` across the merge (it silently dropped
  them, so every EXTRA family's keywords were dead weight in the picker). Deliberately skipped: the
  embedded standalone-reference export keeps its own primitive matcher (it has no access to the app's
  helpers), and scoring/ranking of fuzzy hits — matches are still a flat filter. `fuzzysearch.spec` pins
  each forgiveness class, the strict-off fallback, the default, and the picker integration.
- **The Bruce Lee vocabulary, inside the safety margins (feat 486):** an audit against Lee's documented
  training (*The Art of Expressing the Human Body*) found the catalogue already carried most of it — dragon
  flag, fingertip and one-arm push-ups, Zottman curls, wrist roller, grippers, jump rope, heavy/speed bag,
  shadow boxing, wall sits, L-sits, neck work. Six rows fill what was genuinely missing (slots `0x28C-0x291`,
  next free `0x292`):
  - **The pin isometric routine** — press, pull, squat and toe-rise driven maximally into an immovable bar
    for 6-12 s, homed by movement per the feat-454 rule (`shoulder-press`, `deadlift`, `squat`, `calf-raise`).
    The word "Isometric" in each title routes them through `exMode`'s title regex into **time mode**, so they
    log naturally as weight × seconds; the safety framing (breath kept moving, gradual release, 2-3 sessions
    a week instead of Lee's daily) lives in the movement/mistake lines.
  - **Weighted Shadow Boxing** and **Kicking Rounds (Heavy Bag)** into the boxing family — the punch
    speed-endurance staple with the 1-3 kg cap stated as *the* safety line, and the lower-body half of
    striking (teeps, roundhouses, the side kick) the punch rounds missed.
  - Deliberately excluded on the same margins: EMS experiments and demonstration stunts (two-finger
    push-ups, the one-inch punch) — a fingertip push-up with a build-slowly warning already covers that
    territory's trainable core. `griptools.spec` gains the six rows in its TOOLS loop plus a dedicated
    exMode assertion (isometrics → time, striking → standard).
- **The rice bucket (feat 485):** the oldest hand-health tool there is, and the recovery-day counterpart to
  feat 484's max-effort gear: dry rice resists the hand in *every direction at once* — crush, spread, twist
  and dig in one medium — which no gripper, band or plunger can. Five rows in Grip Training (slots
  `0x287–0x28B`, next free `0x28C`): grab-and-crush, finger spread (the extensor half almost every grip
  program skips), buried twists (pronation/supination by friction instead of a mace's lever), depth digs,
  and the classic dugout circuit as a timed finisher. The trackable number is the **rice weight** — more
  rice packs tighter and fights harder — stated in the first row's setup line, same convention as the
  power twister's dial. Deliberately *not* added: the adjacent breathwork/cold-exposure "biohacking"
  territory — the catalogue's recovery families already cover breathing, and cold plunges aren't sets.
  Covered by the same `griptools.spec` loop (one TOOLS line) and the keywords check.
- **The grip-tool haul (feat 484):** three parcels — a FitBeast hand-grip kit, a TOGIEEll 12 lb Burn
  Machine, and a Lifepro hydraulic power twister (22–440 lb, rep counter) — and the catalogue had no
  vocabulary for any of them. Eight compact rows (slots `0x27F–0x286`, next free `0x287`), homes chosen by
  the feat-454 rule (small gear joins the pattern family; only real vocabularies get their own):
  - **Grip Training** gains `grip-ring-squeeze` (the high-rep endurance/recovery counterpart to the CoC
    max-crush that was already there) and `finger-trainer-press` (per-digit spring plungers — the ring and
    pinky can hide inside a whole-hand crush; this finds them). The kit's other pieces were already covered:
    the adjustable gripper by `gripper-crush` (feat 90 + the CoC masterclass) and the stretcher bands by
    `finger-extension-band`.
  - **Specialty Implements** gains the Burn Machine as a three-step progression (chest-height →
    extended-arms → overhead rotation — the lever, then the position, is the load) and the power twister as
    three bends (standard, reverse/underhand, overhead). The hydraulic dial *is* the progression, so the
    setup lines say to log the dial number as the weight; timed Burn Machine sets stay standard-mode like
    every other conditioning entry (Bulgarian Bag Spin, mace flows) rather than abusing the title-driven
    time-mode regex.
  - Reference-side `keywords` updated on both families ("burn machine", "power twister", "grip ring"…) —
    the picker needs nothing, since it searches titles and every title names its tool. `griptools.spec`
    pins slots, family membership, reference completeness, and global uuid uniqueness.
- **Topbar HR no longer clipped (feat 483):** the brand row's right-hand live track (feat 244) is a `1fr`
  grid track with `justify-content: flex-end` + `overflow: hidden`, so overflow spills — and clips — on the
  **left**, which is exactly where the 💓 and a triple-digit bpm's leading digit sit. On phones the track
  couldn't hold 💓178 + the 50px sparkline + a `1:23:00` elapsed clock at once. CSS-only fix under the
  existing ≤560px media query: the sparkline (pure decoration) stands down when the elapsed stat is *also*
  present (`.tbl-hr:not(:only-child) .spark`), and the inter-stat gap tightens 9→6px. HR alone keeps its
  sparkline — it fits. `topbarlive.spec` pins it geometrically: the first stat's rect must start inside the
  track's rect on the mobile project.
- **Installed-app beacon for the maker portal (feat 480):** feat 471 links out to the maker's app portal
  (`adervec.github.io`); this is the return signal. On boot the app writes `Date.now()` under its own
  `GymTracker315` key inside a shared same-origin `localStorage` registry (`portal-installed`), so the
  portal — same origin, so same storage — can show which of its apps are actually installed on this
  device. The write is gated on genuinely running installed (`navigator.standalone`, or a `display-mode`
  media query matching `standalone` / `minimal-ui` / `fullscreen` / `window-controls-overlay`), so a
  normal browser tab never registers. Read-merge-write keeps sibling apps' entries intact; the whole
  thing is one `try`/`catch` in the boot block, no network and no other behaviour change.
- **Log ▸ Plans (feat 480):** the List view answers *what did I lift*; this third view answers **which plans
  have I actually done, and when** — the question you ask when deciding what to run next. Two readings of the
  same history, because both earn their place: **By date** (one row per run — when, plan, steps done/total,
  sets, grade) and **By plan** (one row per plan — run count, last run, average sets, best grade), which is
  the one that exposes the plans you keep meaning to do. Every column sorts and re-tapping flips direction
  (feat 456's house rule); a plan row drills into that plan's own runs; a date row opens the **existing**
  Plan Execution View via the same `data-plan-exec-*` attributes, so there is no new detail screen. Unplanned
  workouts are excluded by default — this view is about plans — behind a `＋ Unplanned` toggle that folds them
  in dimmed, labelled by their inferred split, with no step count and no execution view to open. Step counts
  prefer the historized `planExec` snapshot and otherwise re-evaluate at the revision the session ran
  (`planAtRevision` + `_scalePlan`), matching how the session card already judges a past run.
  Also fixed a same-millisecond race in feat 479 that this suite's timing exposed: queuing a plan again the
  instant you finished it left `at === endedAt`, which read as "already done" and dropped it on the spot.
  `queuePlan` now stamps strictly after the plan's last completed run.
- **The try-later plan queue (feat 479):** favourites already answered "which plans do I like"; nothing
  answered "what am I going to do *next*". `state.planQueue` is an **ordered** list of `{ id, at }` — and
  the `at` is the whole design. It lets an entry **retire itself** once a session that ran that plan
  *ended after it was queued*, which is what separates a to-do list from another pile of stars: a plan you
  ran last month then queued today stays (that old run wasn't this intention), a plan you queued and then
  abandoned mid-workout stays, and finishing it clears it. The comparison is against `endedAt` rather than
  the session's start date — caught by the spec, because comparing against the start meant **re-queuing a
  plan the moment you finished it instantly re-marked it done**. Deleted plans self-heal out on read
  (`planQueue()` filters; `planQueuePrune()` persists), so no migration is needed. UI: a ⏳ toggle beside
  the ★ on every plan row, a **Try later** card at the top of the Plans page (front entry marked ▶ with a
  one-tap Use, plus ▲▼ reorder, ✕ drop, total queued minutes, Clear), and a ⏳ Queued filter chip. The card
  is hidden entirely when the queue is empty — an empty to-do list isn't worth a card. Reordering operates
  on the *live* queue so a stale entry can't swallow a move. In `SETTINGS_KEYS`, not `SYNC_COLLECTION_KEYS`:
  it is an ordered array, and a per-record merge would scramble the order that is the point of it.
- **The targets section collapses too (feat 478):** the reference tiles and the All-weights button merged
  into one `.targets-sec` with a persistent header and a collapsible body, mirroring feat 477's blurb
  exactly (`_tgtCollapsed`/`_tgtPinned`, reset per sheet, auto-collapse driven from `updateRowLive`, a
  manual open pinning against the auto-pass). The trigger is different and better: it folds the moment
  **every target it offered has been hit** — at that point there is nothing left to aim at, so the sets take
  the room. Collapsed, the header still carries the whole story (`3/5 hit`, green at full score, plus the
  🏅 PR count), so nothing that mattered is hidden. The PR badge renders in the header **only while
  collapsed** — open, the All-weights button below already shows it, and two copies of one number in the
  same block is noise (it also made the spec's `querySelector('.wt-pr-badge')` ambiguous, which is how it
  was noticed). A partially-hit section deliberately stays open.
- **The reference row earns its space (feat 477):** five changes to the log sheet's target area.
  **Two new targets** join the four historical ones: `exPrTargets` returns the weight most *vulnerable* to a
  weight PR (highest `pw` — one more rep than its own record is the most reachable) and the weight × reps
  most likely to take the overall e1RM record (highest `pv`, shown with the reps that would *actually* clear
  it, one more than the break-even). The picks take an exclusion list so they never duplicate a weight a
  classic tile already shows — otherwise the existing per-weight dedupe silently swallowed them.
  **Satisfied indicators**: `exTargetHit` turns a tile green with a ✓ once a set logged *this session*
  (pending sheet + anything already saved today) matches its weight and meets or beats its reps — the tile
  stops being a suggestion and becomes a receipt. **Session PR count** on the All-weights button:
  `exSessionPrCount` counts distinct weights whose e1RM today beats that weight's own all-time record (a
  brand-new weight counts as its own record), rendered as a 🏅 badge. **Layout**: six tiles in a
  `repeat(3, minmax(0,1fr))` grid — two rows maximum — with the odds % dropped from the tile (it lives in
  the tooltip and the All-weights table; on a 3-up tile it only ate the label). `minmax(0,1fr)` matters: a
  plain `1fr` refuses to shrink below its content and the third tile slid off the card. Baseline chips went
  from stacked cards to a compact row — the fix was `align-items: flex-start` (default `stretch` made every
  chip as tall as the wordiest one) plus giving the caption `flex-basis: 100%`, since as a flex *sibling* it
  had been squeezing the chips to 55px. **The up/down blurb collapses**: it starts open, auto-collapses to a
  one-line peek the moment set 1 is complete (`suggestionAutoCollapse` from `updateRowLive`), and a manual
  reopen sets `_sugPinned` so the auto-collapse can never fight the user; a fresh sheet resets both.
- **MOTION LAB chunk 4 — the pattern-word router (feat 476):** the long tail. **241** variations still drew
  the ambiguous `generic` figure, almost all in specialty families (mace 99, YBell 50, sandbag 40, bands,
  cable attachments) — yet their titles *name a real movement*: "Sandbag Bent-Over Row", "Mace Front Lunge",
  "Band Good Morning". `MOTION_PATTERN_WORDS` is an ordered title→template table consulted **only when a
  family's own mapping is `generic`**, so the implement rides along and nothing with a better mapping is
  disturbed. Genuinely ambiguous flows (a Mace 360) keep `generic` — the honest answer beats a confident
  wrong template. Generic figures: **241 → 114**. Also: **`prone`** (chest-supported / seal / prone-incline
  rows — the torso lies on a drawn pad and *cannot move*, which is the whole point of the variation; the spec
  pins torso travel at ~0 while the arms row), **bench angle as one number** — `_motionMods` infers
  `tilt` from incline/decline and `fly`/`push-up` learned to consume it (hands-up vs feet-up benches drawn),
  while an incline **curl** gets `recline` instead, because its point is the elbow sitting *behind* the torso,
  not a tilted bench — and **`rack`** extended from squats to carries (front-rack at the collarbones, Zercher
  in the elbow crooks), scoped by position rather than by movement so both templates share it. One new
  invariant fell out of the failures: **an opt only survives where its template understands it** — `tilt` is
  inferred from any title containing "incline", but machine-press calls it `angle` and crunch has no bench,
  so a post-pass strips opts their template cannot consume rather than leaving a figure lying about itself.
- **MOTION LAB chunk 3 (feat 475):** the audit's remaining named classes. **Three new templates**:
  `leg-raise` (hanging — from a drawn bar, legs sweeping a real arc, `knee` bends them, or lying — legs
  rising from the floor, `fold` turning it into a V-up), `getup` (the Turkish get-up's essence in one arc:
  torso rises from lying to propped-up while the loaded arm stays locked out vertically the whole way) and
  `nordic` (kneeling at an ankle pad, the straight body falling forward from FIXED knees, arms reaching to
  catch). **The squat learned its positions**: `rack: 'front' | 'zercher' | 'overhead'` moves the load to
  the delts / elbow crooks / lockout, and `wall: 1` renders the held bottom position against a drawn wall
  (paired with `tempo: 'hold'`). Smaller opts: `behind` (BTN presses run the bar path behind the head),
  `upright` (upright rows travel a narrow bar up the body with elbows flaring, on the shrug template).
  All routed by `MOTION_TITLE_TEMPLATE` additions plus one `_motionMods` rule. Two bugs the invariants
  caught: the get-up drew a **phantom kettlebell** on the bodyweight variation (feat 416's sweep — the
  fallback bell removed; KB get-ups still draw theirs from the title), and the title-template hook
  **bypassed the feat-416 bodyweight designation** entirely, so wall sits inherited their family's barbell —
  the hook now applies the same solver check the family path does. `motionlab.spec` grew the chunk-3 guard
  (routes + pose geometry: the get-up rises with the arm vertical, the nordic falls from fixed knees, the
  overhead-squat bar stays above the shoulder).
- **MOTION LAB chunk 2 + the motion carousel (feat 474):** the audit's largest remaining class — 60+
  rotational movements rendering as crunches or generic pulls — plus the overhead carries, and two UI
  requests. **The `rotation` template**: one standing front-view figure covers the whole plane family via
  opts — `plane: 'diag'` (chop high→low across the body), `'up'` (reverse chop), `'mid'` (level twist),
  `orbit` (halo circling the head), `iso` (Pallof press-out — arms long, barely moving, which *is* the
  exercise), `seatFloor` (Russian twist, sat on the floor, torso leaned back, feet up). Cable loads draw
  their line from a **fixed** anchor per plane — the first contact sheet had the pulley flipping sides
  mid-rep. **`MOTION_TITLE_TEMPLATE`**: a new resolution step between MOTION_VARS and the family fallback
  for variations that are a *different movement* from their family (a cable wood chop filed under Obliques
  is not a crunch) — first match wins, equipment still title-resolved, `_motionMods` still applies. The
  same table routes waiter/overhead carries to `carry` + new `overhead` opt (load locked out above the
  shoulder; `uni` makes the waiter walk one-handed). The LF torso-rotation station pins to seated `rotation`
  via MOTION_VARS — the rotation *pattern* beats the machine-crunch it used to show. **Motion carousel**:
  the wireframe moved out of the Tips tab row into its own 🏃 button beside 🎬, opening a media-style
  carousel (`.media-*` classes reused wholesale) — one slide per viewpoint, dots, swipe; every slide is a
  live `.motion-stage` so the shared rAF loop animates all views at once, and no auto-cycling is needed
  there (the reference-page panels keep it). Tips drops to six text-only tabs and the feat-472 `:has()`
  cap-lift became dead code and was removed. **Log Sets banner removed**: the modal header row (title + ✕)
  is gone — the breadcrumb already names the page and the footer ✕ closes; the body inherited the
  safe-area padding. The Editing chip (feat 470) is now the *only* editing signal, which is exactly why it
  exists.
- **MOTION LAB, chunk 1 (feat 473):** an adversarial audit of all 1,481 motion figures found **370**
  rendering a pose that contradicts their own title — seated shown standing, single-arm shown two-arm,
  preacher curls free-standing, KB swings gripping a static bar. Root cause: 46 templates carry all the pose
  knowledge, and a variation's only levers were equipment + a handful of title mods, so most differences
  silently fell back to the family generic. The fix is a **submodule**: a bounded MOTION LAB section (a git
  submodule would break the single-file architecture the checks enforce — this is the EXTRA_FAMILIES
  pattern) owning every cross-template mechanism as a post-transform pipeline. `motionApplyMods` runs after
  every template build inside `motionPoseShapes`, so one mechanism lands in all 46 templates at once and new
  content gets it from `_motionMods` title detection for free. Chunk-1 mechanisms: **seat** (fold onto a
  drawn bench — side view, plus a viewer-ward leg fold for front-only templates), **kneel/half-kneel** (both
  views), **uni** (the far arm hangs instead of mirroring), **alt** (the far arm rebuilt at `1-u` — the
  opposite phase — by re-running the template's own builder), plus two template-specific opts: **support**
  (preacher/spider/concentration/blaster: pad drawn, elbow pinned — drift ≈0 across the rep) and **swing**
  (hinge: the arms become a free pendulum, horizontal at the top of the float). Infrastructure that made it
  work: path shapes gained a `ty` translate (SVG + canvas), because the first contact sheet showed the fold
  moving the body while **the dumbbell stayed floating at standing height** — loads are built inside the
  template at the original wrist, so `_mlabShiftShapes` now moves `r.front` with the body. `motionlab.spec`
  guards the pipeline and asserts the audit stays clean for the chunk-1 mechanisms (~116 variations fixed).
  Remaining chunks: rotation (62), overhead/carry (49), wall-sit, leg-raise, front-rack, get-up templates.
- **Log sheet tightening, round three (feat 472):** four savings plus the motion stage learning to show
  itself. (1) The *Tips & Insights* banner row **merged into the tab row** — the `.excar-tabs` row is now the
  `#trk-tips-header`, always visible; collapsed, the tabs *are* the closed state, and tapping a tab both
  opens the panel and lands on that slide. The end chip shows `▾`/`▴` and one `_tipsSetOpen()` helper flips
  panel + flag + glyph so they can never disagree. The old `.tips-title`/`.tips-chevron` markup and CSS are
  gone. (2) The standalone **"Sets" title is gone**; the header row's first column reads `Set` instead of
  `#`. (3) Padding trims on the header card and grip row (10px→8px rhythm). (4) The **Motion slide lifts the
  feat-97 22vh cap** via `.tips-content:has(> [data-excar-slide="motion"]:not([hidden]))` — the figure is
  fixed-size, not prose, so it gets its full height with no inner scrollbar while text slides keep the cap
  that protects the sets pane (Chromium-only app, `:has()` is safe). (5) **Viewpoint auto-cycle**: a
  multi-view motion flips to its next viewpoint every 2 rep cycles (`MOTION_VIEW_CYCLES`, 2×2400ms windows
  keyed off the rAF clock so all stages stay in phase), pills tracking the flip; the first visible frame only
  sets the baseline so opening the slide never jumps; tapping a pill sets `data-pinned` and stops the cycle.
- **Two more lines back from the log sheet (feat 470):** after feat 469 the sheet still spent four lines on a
  header carrying two lines of content, and the Tips carousel's seven word-tabs wrapped onto two rows.
  **Header → two lines.** The `LOGGING` label is gone (the sheet title already reads *Log Sets*), replaced by
  an `Editing` chip that appears only in the state that is **not** the default — the modal title is static, so
  without the chip editing a past session would be silent. Family, body part, recovery and elapsed time now
  share one meta line; the recovery read keeps its status colour on the percentage, and the muscle name is
  dropped when the body part already said it (no more "Chest … Chest"). One trap, caught by looking at a
  screenshot rather than by the spec: a bare `.rec-fatigued` is already a **coloured swatch** class elsewhere
  in the app, so the inline span rendered as a solid red block. Namespaced to `ex-rec-*`, with the spec now
  asserting the span has no background at all. **Carousel → one row.** `TABS` became `[key, icon, label]` and
  only the *selected* tab spells its name (`.excar-lbl { display: none }`, un-hidden on `.active`), so seven
  tabs fit a phone. `flex-wrap: nowrap` trades wrapping for overflow, so the spec asserts the row actually
  *fits* (`scrollWidth <= clientWidth`) rather than just occupying one line, and each icon-only tab keeps an
  `aria-label`. A `▴` chip at the end of the row collapses the whole panel — the header toggle is scrolled
  off-screen once you are inside a slide — and it deliberately is **not** an `.excar-tab`, so slide-switching
  and the specs that enumerate tabs are untouched.
- **The exercise header collapses to icons (feat 469):** the log sheet's six header actions — 📝 note,
  ⚖️ max, 🎬 media, 🎧 brief, 🎤 voice, 🔄 change — were labelled chips across three rows that wrapped onto
  **four** lines on a phone, pushing the sets themselves below the fold on the screen where you are standing
  in a gym trying to log a set. They are now one `.ex-actions` bar, **collapsed to icons by default**, with a
  `⋯` toggle that restores the labels; the choice is remembered in `workoutControls.exActionsOpen` so someone
  who wants the words asks once. The collapse is pure CSS: `font-size: 0` on the button plus
  `content: attr(data-emoji)` in `::before`. That matters because three of the six labels are **dynamic** —
  the media button carries the channel name, the cap button reads "Max 100lb", the mic reads "🎤 On" — and
  drawing the icon from an attribute means none of those templates had to be restructured to lose their text,
  and every element id (so every existing binding and spec) is untouched. State a label used to carry does not
  vanish with it: `has-cap` and `voice-on` render a dot when collapsed, alongside feat 421's existing
  `var-media` dot. The note **ticker** was pulled out of the bar and kept on its own full-width row, because a
  note is content rather than an action; it also lost its inline edit button, so `#trk-ex-note-edit` now
  exists exactly once in the DOM instead of twice.
- **Rucking (feat 468):** a loaded walk is not a walk — 20 kg on your back roughly doubles the metabolic cost
  of the same route — and it progresses like a lift rather than like cardio: by load, distance and pace, one
  variable at a time. Two halves. **Logging:** the cardio form gained a *Load carried* row (weight + unit +
  what is carrying it, from `RUCK_LOAD_TYPES` — ruck, vest, plate carrier, sandbag, hand-carried, child
  carrier), stored as `cardio.load` / `loadUnit` / `loadType` alongside the existing distance-and-its-own-unit
  precedent, so the entry is self-describing and no migration is needed. `freshCardio()` seeds them from
  `lastCardioLoad()`, the most recent bout that actually carried weight, so a regular rucker never retypes the
  pack — and only the *load* carries over, never the elapsed time or distance. Deliberately **not** gated to
  an activity whitelist: a bout is a ruck the moment it carries weight, which covers weighted treadmill
  inclines and stroller walks without a list that goes stale. **The module** (`ruck` page, 🎒, under Reflect):
  the single progression number is **work = load × distance (kg·km)** — load alone rewards standing still and
  distance alone rewards taking the pack off — with pace tracked beside it as the third way to progress. All
  loads normalise to kg via `ruckLoadKg` so a unit switch cannot break comparisons, and a bout with no
  distance (treadmill) still counts its load and minutes but contributes no work and no pace rather than
  dividing by zero. `ruckNextStep()` names exactly **one** variable to move and about 10%: whichever did not
  move last time, load first, capped at a third of bodyweight (`getCurrentBodyweightKg`) — past which it
  stops recommending a bigger pack and switches to distance. Raising load *and* distance in the same session
  is the pattern that injures people, so it is called out as a warning regardless of the recommendation.
  Cardio stays out of volume and scoring (feat 7's rule); this is a separate read of the same entries and
  changes nothing about what a session is worth.
- **Two missing curls (feat 467):** reported from use, not found by a sweep. The kettlebell family had a
  Kettlebell Curl and a Bottoms-Up Curl but **no hammer curl**, even though a bell gripped by the horn hangs
  in neutral on its own — it is the grip a kettlebell wants, and the mass sitting *behind* the hand moves the
  hardest point of the rep earlier than a dumbbell does. And the arm-blaster set (feat 449) covered barbell,
  EZ, **alternating** dumbbells, 21s, cable and reverse, but not both dumbbells at once, which is the
  plainest use of the device and harder than the alternating version at the same weight because neither arm
  rests. `kb-hammer-curl` (slot `0x27D`) lives in **Hammer Curl**, not the kettlebell family — a hammer curl
  is a hammer curl whatever is in the hand, and the body part follows the family — with a new
  `SECONDARY_PARENTS_BY_ID['kettlebell-specific']` key so the kettlebell page still offers it. It deliberately
  does **not** satisfy a supinated `bicep-curl` step. `blaster-db-curl` (slot `0x27E`) joins the blaster set
  in Bicep Curl. Next free: `0x27F`.
- **The bare weight plate (feat 466):** the catalogue was full of plate-**loaded** machines and had only
  eight movements where you hold the plate itself — front raise, Svend press, around-the-world, two pinches,
  tibialis, neck, wrist. A plate is the most available implement in any gym and it loads differently from a
  dumbbell: the mass sits away from the hands, so every rep is a lever and the grip is the rim or the hub
  rather than a handle. That makes it the honest tool for anterior-delt raises, rotational core work, and
  anything wanting a long moment arm at a light absolute weight. **51 rows** (`PLATE_SETS`, slots
  `0x24A`-`0x27C`) covering presses, squats, lunges, hinges, rows, curls, extensions, rotation, carries, grip
  and conditioning. **No plate family** — a variation inherits its family's body part, so one "Plate Work"
  family would book a plate front raise and a plate squat as the same muscle, which is exactly why feat 454
  refused a gear family for hooks and fat grips. Each row therefore lands in the movement family that owns its
  body part (23 of them), and the slot base walks itself across the groups so adding a row to one group cannot
  collide with the next. Discovery comes from the naming instead: every title begins with `Plate`, so the
  picker search surfaces the whole set. `autoSetupKind`'s existing `/\bplate\b/` rule already resolves them all
  to the plate picker, and `exMode`'s title rules put holds on the clock and carries on distance — the one
  place that bit was "Plate Floor Push (Sled Substitute)", which missed `sled (push|drag|pull)` and logged
  reps; renamed **Plate Sled Push**, fixing the mode rather than special-casing it. Cross-links are chosen,
  not blanket: the grip-limited work (pinch curl, front hold, pinch/front carries, rim-grip deadlift and row)
  satisfies a **grip** step, the thruster satisfies both **shoulder-press** and **squat**, and the plate hip
  thrust reaches **glute-accessories**. Also folded a duplicate the sweep had missed — `equipment-hacks`
  carried "Plate Press / Svend Press", a **third** copy of the Svend press whose Pullover twin feat 462 had
  already reconciled; it now points at the Chest Fly original and still resolves for old logged sets.
- **Multi-user hardening (feat 465):** the app picked up users who are not the developer — on their own
  phones, with no telemetry, no support channel and no backup habit. Three gaps that only exist once that is
  true, plus one preventative. (1) **Update delivery.** `toast()` gained an optional third argument, an
  `action` run by the existing tap-to-dismiss binding; it is one-shot (cleared before invoking, so a throwing
  action can't re-arm), cleared when the toast fades, and reset by the next toast, and a `.toast-action` class
  makes a tappable toast look tappable. The service-worker `updatefound` toast now reads *"tap to reload"* and
  reloads, instead of telling the user to reopen the app themselves — `sw.js` already `skipWaiting()`s on
  install, so the new worker is in charge and only the open document is stale. Ignoring it stays safe: the old
  page keeps working. An installed PWA can also sit open for days without anything re-checking, so
  `reg.update()` now fires on `visibilitychange`→visible, throttled to once a minute. (2) **Error visibility.**
  `exportLog()` split into `logText()` + the download, and a **📤 Share Log** button next to it calls
  `shareLog()` — native share sheet where there is one, clipboard everywhere else. The log is diagnostics only
  and never contains workout data, so this is a safe thing to paste into a group chat, and it is the whole
  support channel by design: opt-in, user-initiated, no server. (3) **Backup nudge.** All data lives in
  `localStorage`, which a browser may evict; cloud sync makes that a non-event but an unsynced user is one
  purge away from losing everything and has no reason to think about it. `backupIsStale()` fires only when
  cloud sync is off *and* there are ≥5 sessions *and* the last full export is >30 days old *and* the last
  nudge was >7 days ago — an enabled-but-unconnected provider counts as no backup. `backupNudge()` stamps
  itself whether or not the user acts, and the toast carries `exportData` as its action, which stamps
  `backupLocal.lastAt` and silences it. `backupLocal` is device-local (`NEVER_SYNC_EXTRA`) because "when did I
  last back **this** device up" must not ride the cloud file to another one. (4) `navigator.storage.persist()`
  on boot asks the browser not to evict in the first place — one line, silently ignored where unsupported.
  Deliberately skipped: the JSDoc/`tsc --checkJs` ratchet from the same assessment (worth doing, but it is a
  new `tools/` extractor and a CI baseline, not part of this).
- **The Cuban press (feat 464):** three movements welded into one rep — a high pull to elbows-at-90, an
  **external rotation** of the forearms to vertical, then an overhead press, reversed on the way down. The
  middle third is the point: it is the only common lift that loads external rotation through a full arc while
  the shoulder is abducted, which is the position overhead athletes keep failing in. Home is `rotator-cuff`,
  **not** `shoulder-press` — the press is the easy part and the cuff is the limiter, so the load has to be
  chosen for the rotation. The seven pressing variants cross-link *into* Shoulder Press; the rotation-only
  teaching version deliberately does **not**, since it contains no press. **8 rows** (`CUBAN_ROWS`, slots
  `0x242`-`0x249`) covering the axes that matter: the rotation alone (where everyone should start), the
  standard DB press, the prone-incline version (strictest — chest pinned, nothing to swing with), EZ-bar (both
  arms locked together), cable (the only one that loads the bottom of the rotation), single-arm (asymmetry),
  half-kneeling (no hip drive) and band (warm-up). Titles carry their implement so `autoSetupKind` resolves
  correctly rather than inheriting the family's cable-first default; the band variant takes a `null`
  `VAR_EQUIP_OVERRIDES` entry because a band has no loading tool at all. The spec asserts the two coaching
  points that decide whether the exercise does anything — elbows must not drop during the rotation, and the
  load is picked for the rotation rather than the press.
- **Active-set marker (feat 463):** with several rows on screen — and feat 457 flipping their visual order —
  the set you were actually on was easy to lose. `activeSetIndex(sets)` is a pure resolver with a deliberate
  precedence: a set that has **started but not finished** (weight in, no reps) wins outright, because that is
  unambiguous; otherwise the first row still missing anything; otherwise `-1`, so a fully-logged exercise
  highlights nothing. Editing a past session also resolves to `-1` — there is no "current" set in history.
  The marker **reuses the overload rows' exact left-edge geometry** (3px border, the same padding/margin pair)
  so no row shifts when a set completes and the marker hands over to the next one; an active set is by
  definition incomplete, so it can never collide with an overload colour. `paintActiveSet()` repaints across
  ALL rows rather than one, for two reasons: `updateRowLive` resets `className`, and completing a set moves
  the marker to a *different* row than the one being edited. Because feat 457's flip is CSS-only, the marker
  follows the SET, not the screen position — the spec pins that (marker on DOM row 1 = set 2, while set 3 is
  visually topmost).
- **The duplication sweep, two classes deeper (feat 462):** a reported case — "Cable behind body" existing
  both as a subvariation option of Cable Lateral Raise and as the standalone Behind-the-Back Cable Lateral —
  turned out to be one instance of a class nothing had ever checked, and the sweep found a second class and a
  mechanism bug alongside it.
  **(a) Sub-option vs standalone variation.** `VAR_DUP_RECONCILE` deduped two *variations*; nothing deduped an
  *option* against a variation. The two are not equivalent: an option carries no reference content, no motion
  figure, no cross-links and no plan-step matching, so having both is a strictly worse second way to log one
  movement — and it splits that movement's history. New `SUBOPT_DEPRECATED` (option uuid → superseding
  variation uuid) retires an option: filtered out of every picker via `subOptions()`/`liveSubOptions()` and
  never chosen by `defaultSubUuid()`, but **still resolved by `displayName`**, so a set logged against it reads
  exactly as before. Six retired. The Reference panel needed the second entry point because it reads options
  from its own `subvariations` lookup keyed `exId::varId`, not from the variation record.
  **(b) Synonym-level near-duplicates.** Feat 453's sweep compared exact token sets, so it could not see
  Push-Up / Standard Push-Up or Farmer's Walk / Heavy Farmer's Walk. Re-running with synonym folding found
  four live pairs, now reconciled. The folding deliberately does NOT fold words that FLIP meaning — 'side',
  'front', 'behind', 'single', 'body' — which is what kept Plank / Side Plank and lateral-raise / front-raise
  out of the results.
  **(c) The reconciler ignored same-family pairs.** `applyVarDupReconcile` returned early when keep and drop
  shared a family, so Anderson Squat surviving *twice inside `squat`* was invisible to it — it only ever
  deduped across families. The early return is gone; `_addSecondaryParent` already no-ops on a same-family
  target, so cross-family behaviour is unchanged.
  The sweep now lives in `dedupe.spec` as a **test rather than a one-off script**, with an empty allowlist, so
  new catalogue content cannot quietly reintroduce either class. Two suppressed cross-links had to be removed
  (`strongman/farmers-walk-heavy`, `resistance-bands/banded-monster-walk`) to keep the
  no-suppressed-var-is-cross-linked invariant.
- **The sandbag, in full (feat 461):** the catalogue held three one-line sandbag stubs scattered across
  Strongman and Loaded Carries. A sandbag is not a heavy dumbbell — **the load shifts**, so every rep is also
  a grip and bracing problem, and there are no handles to hide behind. Three consequences shape the
  vocabulary, and the entries are organised around them rather than around muscle groups:
  **(a) Ground-to-shoulder is the signature lift and has its own technique tree** — `sbag-lap` (pull it to the
  thighs and stop) is trained as a movement in its own right, because that is where most attempts are actually
  lost, and `sbag-lap-and-shoulder` is the two-stage strongman method for a bag too heavy to shoulder in one
  motion. **(b) The carry POSITION is the exercise**, not a grip on one exercise: bear hug, shouldered,
  Zercher, overhead and suitcase are five different lifts with different limiters, plus a medley that cycles
  them. **(c) It can be thrown and dragged**, which almost nothing else in a gym can — over-the-shoulder toss,
  over-the-bar throw and backward drag are near-pure concentric, so they are the rare hard pieces you can
  recover from quickly.
  **43 rows** (`SANDBAG_ROWS`, slots `0x217`-`0x241`) in a new `sandbag-work` family via `EXTRA_FAMILIES` —
  the established shape for a major implement (ybell/swiss-ball precedent), which brings the reference entry,
  the general block and the export along automatically; `FAMILY_MOTION` gains a matching key or
  motionfigure.spec's coverage test fails. Modes fall out of the titles: the seven carries log **distance**,
  the bear-hug hold logs **time**, the other 35 log reps.
  One entry is deliberately not a movement: `sbag-fill-progression` documents filling the bag (**two thirds
  full** — a packed bag is just an awkward dumbbell; one filler bag is the smallest increment) and is the one
  entry with no cross-links, asserted by the spec.
  The three pre-existing stubs are **reconciled** rather than deleted, so a set logged against them still
  resolves and Strongman / Loaded Carries still offer the movement. That required removing feat 453's
  `'strongman/sandbag-carry'` cross-link — it now points at a suppressed variation, which the
  no-suppressed-var-is-cross-linked invariant forbids.
- **Cowork observability details (feat 460):** the last three Tachyread details. **`target` on every run
  record** — where it went (folder label / cloud provider / model); a log of "pulled — already up to date"
  couldn't say which account it pulled from. **A folder-path annotation** (`coworkLocal.dirLabel`, device-local):
  the File System Access API only ever hands back the LEAF name, so "wrote the hub → Claude" can't distinguish
  three folders called Claude; the leaf name remains the fallback so the field is optional. **Cumulative API
  spend** — calls, tokens and an estimated USD total per device (per-million prices, clearly labelled an
  estimate against the invoice), because a per-call token readout doesn't answer "what has this cost me".
- **Cowork transports + activity view (feat 459):** the rest of Tachyread parity, closing the four gaps feat
  458 left. **(a) Cloud sync becomes a scheduled, recorded task** — it was its own untracked `setInterval`, so
  "the phone hasn't updated in two days" was unanswerable; it now sits in the same task table and run log,
  inheriting the old `cloudSync.periodicMinutes` cadence on first run. **(b) Per-channel enable/disable.** A
  channel you switch off is neither written nor polled — *and is dropped from the manifest*, because a manifest
  entry whose `context.json` never appears would sit PENDING on the hub's status table forever. Absent key
  reads as on, so existing folders are unaffected. **(c) A month activity calendar** (Tachyread's
  `calendarCells`): a scrolling log answers "what just happened", a grid answers "has this been working all
  month", which is the question you actually have when the data looks stale. **(d) The DIRECT API transport** —
  the `analysis` channel is pure text generation over data the app already holds, so the folder round-trip is
  the whole latency. `coworkAnalysisViaApi` calls Anthropic straight from the browser with the user's own key
  and routes the result through the SAME `coworkImportAnalysis` the folder path uses, so there is exactly one
  place that applies an answer. The key lives in `NEVER_SYNC_EXTRA` — never written to Drive, never in
  `syncPayload()`, asserted by the spec. Its schedule defaults to **manual** because every run spends real
  credit, and the last call's token counts show in Settings. Failures (401, non-JSON reply) are recorded, never
  thrown, and never mark a request answered. Conformance re-verified: `coworkhub.py check` still reports
  **PASS (manifest)**.
- **Cowork hub → house protocol + Tachyread parity (feat 458):** the hub spoke a *grandfathered dialect*
  (`gymtracker-cowork` v1), so CoworkSyncHub needed a hand-written `scan_gymtracker` adapter that had to stay
  in step with this file, and several of Tachyread's cowork capabilities were simply absent. Seven changes:
  **(a) `cowork.json` discovery manifest** (`cowork-manifest` v1). The protocol doc says a manifest *wins* over
  any dialect adapter, so publishing one moves us onto the hub's **generic** adapter and the bespoke one
  becomes a fallback for old folders. Verified by materializing a real export folder and running
  `python coworkhub.py check` against it — it now reports **PASS (manifest)**, 4 channels.
  **(b) Declared `requestHash`** on every request envelope (djb2 over the payload), echoed back by the agent.
  `coworkLocal.declared` remembers what we asked per channel, so a reply written against a superseded request
  is *detectable*. It is still imported — an answer to a slightly older question is usually the answer you
  want — but recorded as "answered a superseded request", matching the protocol's "staleness is information,
  not garbage collection".
  **(c) Agent error files (dead letters).** An agent that cannot do the job writes
  `<channel>/inbox/error-<date>.json` with `{reason}`. The poller used to see a JSON file with no `protocol`,
  file it as "wrong protocol" and archive it — so **an agent failing every night looked identical to an agent
  doing nothing**. `parseCoworkErrorFile` now surfaces the reason into the run history; it refuses to treat a
  valid envelope or a bare payload as a failure.
  **(d) A run history** (`coworkLocal.history`, capped 200, device-local) + per-task last-run, with a status
  panel in Settings › Cowork. Previously the only feedback was a toast at the moment of a manual write.
  **(e) Permission-aware writes.** `queryPermission({mode:'readwrite'})` before a silent run — Chrome forgetting
  the grant is the hub's most common failure, and it used to surface as one generic "write failed". A silent
  run now never prompts; it records *why* it skipped.
  **(f) A designated sync machine** (`cowork.machine`, synced; role `open` / `machine` / `viewer`). Two desktops
  polling one inbox race to consume the same reply. `open` preserves the pre-458 behaviour, so nobody has to
  opt in; a malformed designation is dropped rather than stranding every device as a viewer.
  **(g) Per-task schedules** (`off`/`5m`/`15m`/`30m`/`hourly`/`6h`/`daily`) driving one 60 s scheduler tick,
  replacing the bare `pollMinutes` interval. The **write** side is now scheduled at all (it fired only on
  workout-end or after a foreign cloud pull), `push` runs before `check` so a reply is read against the request
  it answered, and the tick stamps `lastRuns` *before* running so a throwing task still waits its interval.
  `pollMinutes` migrates into `schedules.check` rounding **up** (never poll faster than asked) — which needed
  the default to be `schedules: null`, since a filled-in default is indistinguishable from a user choice.
- **Newest set first (feat 457):** default-ON option putting the set you just logged at the TOP of the
  current exercise pane, so a long list never buries it. Implemented as a **purely visual** flip —
  `.sets-scroll.newest-first { flex-direction: column-reverse }` — because the log sheet is full of
  POSITIONAL lookups (`updateRowLive`'s `rows[idx]`, the numpad's `data-i` selectors, `_holdAutoStop`).
  Reversing the array would have silently mis-targeted every one of them; reversing in CSS leaves DOM order
  and `pending.sets` indices identical, and `newestset.spec` pins exactly that (DOM `1,2,3` while the screen
  reads `3,2,1`). Each set is now wrapped in a `.set-block` so its hold timer and sub-variation select travel
  with it rather than being flipped above it. `revealLastSetRow` scrolls to `0` instead of `scrollHeight`, and
  keeps set 1 (now the visually bottom row) clear of the sticky footer. `newestSetFirst()` treats an absent key
  as ON, so existing users get it without a state migration.
- **Plans and splits as sortable tables (feat 456):** four changes driven by one principle — anything
  comparable should be tabular and sortable, with prose collapsed until asked for.
  **(a) "All" no longer includes Plans of the Day.** They are a dated feed that buried a small library under
  months of daily entries. They keep their own category chip, and a *search* still reaches them (the exclusion
  is skipped when a query is present) — so nothing became unreachable.
  **(b) The plan list is a table.** Fixed columns (Plan · Category · Int · Time · Sets) with the description
  and the Use/View/Edit/Del actions revealed only for the ONE expanded row (`_plansExpandId`). The ★ stays on
  every collapsed row — favouriting is a one-tap action and shouldn't need an expand. Sorting by any column
  flattens the list (a category-grouped list can't be sorted end-to-end), and tapping the active column flips
  direction.
  **(c) The recommended split shows every day of its rotation.** The bug: a 28-day themed split rendered 16
  rows labelled "Day 1…Day 16" — those were its *sessions*, not its days, so a monthlong split read as a
  16-day one and the rest days were invisible. `splitDayLayout()` now mirrors `buildProgramFromSplit`'s two
  branches exactly (`_spreadIndices` for a >7-day rotation, `PROGRAM_DOW_PICKS` for a Mon–Sun week), so the
  preview is the same schedule Save produces — the spec asserts that equality rather than trusting it. Slots
  with no matching plan are named in a note instead of being faked onto a day.
  **(d) Themed splits are a sortable table** (Split · Days · Sess) instead of an auto-fill card grid, so all
  27 fit one screen and can be compared by length. Selection stayed a single tap on the row; the blurb moved
  behind a separate chevron button, so "collapsed descriptions" costs nothing to actually pick a split. Three
  existing specs asserted the old DOM shape and were updated with the reason inline.
- **Full-screen anatomy chart (feat 455):** the detailed chart was unreadable on a phone, for two
  independent reasons. First, the mobile rule for the chart pane made it a **horizontal flex row**
  (`toolbar | chart`) — sized for the 200x192 wireframe SVG, but once the toolbar's buttons wrapped into a
  tall narrow column a hi-res medical image got roughly 250px of a 412px screen. That rule is now a plain
  stack: full pane width for the chart, pane scrolls. Second, even full-width is not enough for label text,
  and the app's viewport is `user-scalable=no`, so there is **no pinch-zoom to fall back on** — deliberately,
  since accidental zoom mid-set is worse. So ⛶ opens `#anat-viewer`, a full-screen overlay following the
  `#guide-reader` pattern (fixed inset, `.open` class, body scroll locked, Escape + `popstate` close, history
  entry pushed so the phone Back gesture works). **Zoom is the wrapper's `width` as a percentage inside an
  `overflow:auto` box** — 100/150/200/300/400/600% — so panning is the browser's own scrolling and there is
  no gesture code to maintain. `renderAnatomyChart` was split so the chart body (image + hotspots, or the
  wireframe SVG) comes from one `anatomyBodyHtml()` used by both hosts; `anatomyfull.spec` asserts the two
  render byte-identical markup, so they cannot drift. Hotspots work in the viewer and close it before opening
  the glossary underneath.
- **Grip gear, the fixed row machine's handles, and a stale hold timer (feat 454):**
  **(a) Three pieces of kit, filed by muscle rather than by gear.** RDX lifting **hooks**, Iron Bull **Fat
  Gripz** and the RDX **arm blaster** had no vocabulary at all (four incidental fat-grip rows aside). The
  tempting shape was one "gear" family; rejected, because a variation inherits its family's body part, so a
  hooked deadlift filed under gear would book forearm volume and never satisfy a deadlift plan step. Instead
  **28 compact rows** (slots `0x1FB`-`0x216`) go into the family whose muscles they train — hooks into
  `deadlift`/`shrugs`/`row`/`lat-pulldown`/`loaded-carries`, blaster into `bicep-curl`/`hammer-curl`/
  `reverse-curl`, Fat Gripz across those plus `flat-bench-press`/`shoulder-press`. Hooks get their own
  variations rather than a note on the strapless lift because **the numbers are not comparable**: a hooked
  pull and a bare double-overhand pull are different exercises for logging purposes, and merging them would
  corrupt the trend. Two entries stay in `grip-training` because they are *rules*, not lifts: `hook-free-top-set`
  (first work set of any pull goes bare-handed — keeps the gear from eroding the grip it replaces) and the
  `fat-grip-thickness-ladder` (thickness, not weight, is the loading variable; "Hold" in its title is
  load-bearing, since `exMode` reads titles to pick time mode). Cross-linking is asymmetric on purpose: the
  fat-grip rows cross-list **into** Grip Training (thick-handle work *is* grip work), the hook rows deliberately
  do **not** (they remove the grip). `VAR_EQUIP_OVERRIDES` gains `hook-free-top-set: 'barbell'` — a barbell rule
  living in a family whose default loader is a dumbbell.
  **(b) The Life Fitness fixed chest-supported row.** Its pronated / neutral / supinated handles are three
  different exercises (upper back / strongest-and-most-lat / longest lat range with biceps), so they are three
  variations plus single-arm and a **grip-cycle drop set** — neutral to failure, straight to supinated, straight
  to wide pronated, one weight throughout, since each handle is weaker than the last. The supinated entry
  carries an explicit warning against wrenching a *locked* pronated handle round.
  **(c) The hold-timer bug.** A timed hold's live ⏱ button kept ticking after the seconds were typed in.
  `renderModal()` drops a completed set's timer, but only the ⏱-**tap** path called it — typing, the numpad and
  voice entry all go through `commitSetField`, which only refreshes the row via `updateRowLive` (the timer is
  a sibling of `.set-row`, so the row refresh never saw it). Fix: `commitSetField` now toggles the button's
  `hidden` on the `r` field, and the four timer/auto-stop selectors require `:not([hidden])`. Hidden rather
  than removed so that *clearing* the field re-opens the hold and re-arms the ticker without a re-render
  stealing focus mid-edit; a `.hold-timer-btn[hidden] { display: none }` rule is needed because the author
  `display: flex` would otherwise beat the UA `hidden` rule. `gripgear.spec` covers all of the above.
- **The wrist roller + a cross-linking refresh (feat 453):** two halves of one content pass.
  **(a) The wrist roller.** The catalogue carried a single generic `wrist-roller` row in Grip Training for a
  tool with three real axes: roll **direction** picks the muscle (rolling the top of the bar away loads the
  extensors, toward you the flexors, supinated the deep finger flexors); **arm position** picks the limiting
  factor (arms-out at shoulder height is the classic, but the front delts quit first — elbows-bent / rack- /
  seated- / preacher-supported take the shoulder out so the forearms get the whole set and load can actually
  progress); and **loading style** picks the resistance curve (plate, band — hardest at the top, cable — the
  only one that micro-loads). **18 compact rows** (`WRIST_ROLLER_ROWS`, slots `0x1E9`-`0x1FA`) cover those plus
  the clamp-on **barbell-mounted** collar (the physical tool that prompted this), one-arm, fat-grip, eccentric-
  only, ladder and mid-roll isometric. They go into `grip-training` beside the existing entry — **no new
  family**, so no `FAMILY_MOTION` entry and no duplicate-title problem — and are cross-listed into Forearm Work.
  **(b) Cross-linking brought up to date.** A title-similarity sweep (normalised tokens + Jaccard) over all
  1376 variations surfaced two distinct problems. First, **13 genuine same-exercise-twice pairs** visible in
  both families — the feat-167 test only catches byte-identical titles, so "KB Strict Press"/"Kettlebell Strict
  Press", "Safety Squat Bar"/"Safety Squat Bar Squat", Zhan Zhuang, Horse Stance, Clap Push-Up, Turkish Get-Up,
  Single-Leg Hip Thrust, Svend Press (a *second* copy), Fat-Grip Pull-Up, T-Bar/Landmine Row and Farmer's
  Walk/Carry all slipped through; they join `VAR_DUP_RECONCILE`. Second, feats 443-449 added ~440 implement-family
  movements that ARE base patterns performed with a tool, and **none were cross-linked** — a plan step for
  "squat" never offered the YBell/mace/KB/TRX/ball squats. New `SECONDARY_PARENTS_BY_ID` keys the additive
  links by readable `family/variationId` (ids are stable and `family/id` is unambiguous where a bare id may
  not be), resolved to uuids once in `applyExtraSecondaryParents`. It is **additive** — nothing is suppressed
  or moved; each variation keeps its own home and stays visible there. The table is the **reviewed** output of
  a title-pattern sweep, not the raw proposals: the machine mislabelled TRX/ball *hamstring* curls as biceps
  curls, TRX Y/T/W/I flies as chest flies, and banded monster walks as loaded carries — all corrected by hand,
  which is why the mapping ships as data rather than a runtime heuristic. `wristroller.spec` pins the roller's
  axes, asserts every cross-link spec resolves (a rename fails the suite instead of silently no-op'ing), that
  suppressed variations are never cross-linked, and that every reconciled duplicate still resolves for old
  logged sets. Known and left alone: `grip-training`'s "Thick Bar Hold" vs "Thick-Bar / Fat-Grip Hold" are
  near-twins in the SAME family, which the cross-family reconcile machinery cannot express — arguably a
  dedicated thick bar vs Fat Gripz on a normal bar, so both stay.
- **Desktop mode — detection, centered layout, keyboard-driven numpad (feat 452):** GymTracker is phone-first
  (full-bleed, big touch targets), which sprawls on a monitor and forces mouse-clicking the on-screen numpad.
  **Detection:** `matchMedia('(hover: hover) and (pointer: fine)')` — a mouse-driven desktop reports a fine
  pointer + hover; touch phones/tablets report coarse / no-hover. Exposed as `isDesktopMode()` and mirrored to
  a `body.desktop` class (kept live via the MQ `change` listener, with the legacy `addListener` fallback). No
  setting — it's environmental, so it's auto-detected, not configured. **Layout (CSS, all under `body.desktop`,
  so mobile is byte-for-byte unchanged):** the core surfaces — `#trk-main`, the tracker header, and the log
  modal's header/body/footer — are capped at `--desktop-w` (900px) and centered; the numpad bottom-sheet is
  capped at 460px and centered (`translateX(-50%)` folded into its open/closed `translateY`); and the chunkiest
  touch controls (`.np-key`, `.np-display`, `.np-ops`, `.set-input`) are trimmed a notch for a mouse. The log
  modal is a separate full-screen overlay (`#trk-modal`), NOT inside `#trk-main`, so it needs its own centering
  rule — a first pass that only centered `#trk-main` missed the entire logging surface (caught by screenshot).
  **Keyboard numpad:** a capture-phase `document` keydown listener, active only when `isDesktopMode()` AND the
  numpad is open, routes physical keys through the existing `numpadHandleKey`: digits/`.`/`:` build the buffer,
  ⌫ = back, Enter = Next (commit + advance weight→reps→next set→close), Esc closes just the numpad (capture +
  `stopImmediatePropagation` beat the global Esc-closes-the-sheet handler), and `+ − × ÷ ( )` feed calc mode.
  It bails if a real text field is focused (note editor / search) so typing there is never hijacked, and does
  nothing when the numpad is closed or on touch — and since native-input mode never opens the numpad, the two
  input modes never collide. `desktopmode.spec` uses BOTH Playwright projects: desktop-chromium asserts the
  class + the full type/Enter/⌫/Esc flow; mobile-pixel asserts neither the class nor any key hijack appears.
- **Test robustification + bug sweep (feat 451):** a deliberate hardening pass. **Flaky specs fixed at the
  root:** replay.spec's ▶-Play test read the just-started state in a *second* `page.evaluate` — with the test
  tick at 60 ms the interval could advance (or finish) between the two round-trips; the initial-state read now
  happens synchronously inside the click's own evaluate (the click handler runs before any timer can fire in
  the same JS task). motionfigure.spec's three heaviest tests (full-coverage sweep, reference-embed render,
  machine-station sweep) got `test.slow()` — they iterate every variation × view × pose, and feats 443-449
  grew that set by ~440 rows, which is what made them start timing out on loaded parallel workers.
  **Bug sweep findings (fixed):** (1) two duplicate variation ids — `grip-training/thick-bar-hold` and
  `neck-training/neck-lateral` each existed twice (a built-in in the minified FAMILIES JSON + an EXTRA copy
  from the `c0ac…` era) — the EXTRA copies renamed to `fat-grip-hold` / `neck-lateral-raise` (sets and
  exerciseSetup key by uuid, so renames are safe; `VAR_EQUIP_OVERRIDES` gained `neck-lateral-raise: plate`);
  (2) two dead FAMILY_MOTION keys — `neck` and `band-work` are *reference* family ids (the trackable families
  are `neck-training`/`resistance-bands`, both already mapped) — removed. **Permanent guards:** the sweep's
  audit checks became `integrity.spec` (6 tests): unique variation ids per family in FAMILIES *and* the
  reference, well-formed compact rows (9 fields, single-colon programming pairs, non-empty split parts),
  no dead FAMILY_MOTION keys, no double-injection into the reference, a complete VAR_INDEX, and NaN-resilient
  analytics (volume/trends/history/recovery fed deliberately-malformed sets must render NaN-free). Verified
  non-bugs, for the record: `analysisRequests` sync wiring (pushed by syncPayload, per-record merged, not in
  SETTINGS_KEYS so the coarse-LWW branch can't clobber it — same pattern as recoveryLog), the cowork ledger
  (pruned to ~200/channel), and `gt_page` (written, deliberately never restored — boot-to-workout is by design).
- **Analysis requests — a fifth Cowork channel (feat 450):** a new **Reflect › Analysis** page (🔬) is a CRUD
  queue of free-text questions the user has about their own training ("how has my bench progressed?", "am I
  neglecting a muscle group?"). It rides the existing Cowork hub rather than inventing a new transport: a new
  `analysis/` channel joins garmin/strava/pod in `coworkResolveRoot`, `coworkExportNow`, `coworkPollAll`, and
  the context/instructions builders. On export the channel's `context.json` carries the still-open requests
  (`status !== 'answered'`); the agent reads them + `../app-export.json`, drops an `analysis-output` envelope
  (`{ answers:[{ id, answer }] }`) in `inbox/`; `coworkImportAnalysis` matches each answer to its request by
  `id`, sets `answer`/`status:'answered'`/`answeredAt`, and the poll's cloud-sync carries it back to the phone.
  Data model: `state.analysisRequests` = `[{ id, q, created, updatedAt, status, answer, answeredAt }]`, merged
  cross-device by `mergeKeyedArray` on `id` with **newest-`updatedAt`-wins** — create-on-phone and answer-on-
  desktop are both `updatedAt` bumps, so the round-trip converges without a coordination step. Deliberate gap
  (ponytail): no delete tombstone (same as `gyms`/`customVariations`) — a delete may not reach a device still
  holding the row; add one if it bites. Editing a question clears its answer and re-opens it to `pending` so a
  changed question gets re-answered. The page works read/write on any device; the ⤴ Push / ↻ Check buttons
  (which call the existing `coworkExportNow`/`coworkPollAll`) show only on desktop with the hub enabled.
  `analysis.spec` drives the CRUD helpers, the channel context/instructions/import, and the LWW merge.
- **Workout-tab cleanup (feat 242):** the active-workout dashboard's **metronome bar** (run toggle · bpm · ⚙)
  was a duplicate of the Mantranome controls in the 🔊 sound menu (feat 205) — removed to reclaim space; the
  HR bar and End/Discard controls stay. The engine + its `refreshMetronomeUI` updater already guarded the
  now-absent elements.
- **Set-start cue on a copied weight (feat 243):** the short-press **Copy** (`copyWeightToNextSet`) wrote the
  copied weight and stamped `wTs` *directly*, bypassing `commitSetField`, so the **set-start annunciation**
  (feat 206) never spoke when you started a set with Copy. It now routes through `commitSetField` like the
  long-press copy paths (`copyRepsToOpenSet` / `duplicateLastSet`), so both branches stamp `wTs` **and** speak
  the new set's position. Covered by an `annunce.spec` case.
- **Live HR + elapsed by the brand (feat 244):** a `#topbar-live` status next to the centered brand shows
  **💓 bpm + a sparkline** of recent samples whenever a monitor is connected, and **⏱ elapsed** (mm:ss → h:mm:ss)
  whenever a workout is active. `refreshTopbarLive()` is driven by the 1 s rest tick (elapsed) and each HR sample
  (`hrOnSample` fills a capped `_hrSpark` ring buffer). On narrow screens a `has-topbar-live` body class
  de-centers the brand (drops the 315 badge, shrinks it, brand-left / stats-right) so both fit; desktop keeps the
  centered brand with the stats pinned right. Covered by `test/topbarlive.spec.mjs`.
- **Current gym on the active workout (feat 245):** the active dashboard opens with a gym strip (`workoutGymHtml`)
  — 📍 the active gym, a *located* badge when it has GPS coordinates, a 📡 re-locate button, and Change → the Gyms
  page; "No gym set · Pick a gym" when gyms exist but none is active, hidden entirely when no gyms are defined.
  Workout start already GPS-auto-selects the nearest saved gym within 2 km (feat 38, `startWorkout` →
  `pingLocationSelectGym`); this surfaces the result. Covered by `test/workoutgym.spec.mjs`.
- **End slot → Plan Detail; plan card off the workout tab (feat 246):** the contextual shortcut row's third slot
  changed from **🏁 End** to **🗺️ Plan** (`openPlanLive` → Plan Detail; ending a workout lives on the Workout page's
  ⏹ End Workout, tap-confirm / hold-skip). The workout tab now shows only a **compact plan strip** (`renderPlanStrip`:
  name · sets/steps · ETC · "Details ›") instead of the verbose step card; tapping it opens the Plan Detail page.
  That page now hosts the **interactive plan guide** (`renderPlanGuide` + the extracted `bindPlanGuide`: step-pick,
  ⏭ skip, option buttons) for the **live** session — a plain visit (🗺️ / strip / breadcrumb) shows the guide, while a
  pinned execution (the step-bar deep-link, the guide's 📊 Execution button, or a past session) shows the read-only
  recap (`renderPlanExecutionView`). `openPlanLive()` clears the pin so a stale recap can't shadow the live guide.
  Covered by repointed `dupsteps`/`skipstep` cases + new `plandash` (strip-vs-card) and `workoutshortcuts` (🗺️ Plan)
  cases.
- **Refresh always lands on Workout (feat 241):** a refresh / PWA restart used to sometimes open to a blank or
  wrong screen — you had to tap the brand to get to your workout. Cause: the legacy `restorePanel()` boot step
  re-surfaced the last-visited *panel* from `gt_panel` (e.g. `panel-reference`) on **top** of the router, which had
  already rendered Workout into `#panel-tracker`; with the nav-tabs retired this left a stale non-tracker panel
  showing (blank if it hadn't been populated) until a later re-render — or a brand tap — flipped it back. The
  router (`currentPage`) is the source of truth now, so boot simply `navTo('workout', { replace:true })` and the
  panel restore is gone. Two defensive hardenings ride along: `switchPanel` no longer throws on a null `btn` (the
  router surfaces panels without one), and `_surfacePanelForPage` activates the wanted panel even when *no* panel
  is currently active instead of bailing out (which would leave a black screen). Covered by
  `test/boottoworkout.spec.mjs` (browse to the Reference → refresh → lands on Workout with `#trk-main` populated;
  `switchPanel(panel, null)` surfaces without throwing).
- **Plan picker — 3h Quick Pick budget + paginated list (feat 240):** two refinements to the plan picker.
  `PLAN_PICK_TIMES` gains **150** and **180** chips, so Quick Pick now spans **15 min → 3 h** (the budget cap
  was already 240, and the recommender's time-fit scoring + reason text handle the longer budgets unchanged —
  a ≈90-min plan that sank on a half-hour now "fits your 180"). The plan **list paginates at 12/page**
  (`_plansPage`): it pages over the category-rank-ordered, favourites-first flat list and re-emits a category
  head whenever it changes on a page, with a **‹ Prev / Page X / Y · N plans / Next ›** pager top and bottom
  (disabled at the ends). Any search/category/length/favourite change resets to page 1. Covered by
  `test/quickpick.spec.mjs` (the 180 chip is offered, selectable, and lifts a long plan's rank) and
  `test/planlist.spec.mjs` (12/page, prev/next + end-disabling, filter-resets-page); the favourites test now
  reads the on-star from the favourites-only view since a deep favourite may sit past page 1.
- **Media Gallery page (feat 239):** a dedicated **Study › 🎞️ Media Gallery** page that shows *every* reference
  clip — movement demos and variation links alike — in one searchable, filterable, scrollable grid, reachable
  from the **Reference** header (a 🎞️ button) and the **bulk wizard** toolbar (🎞️ Gallery), plus the breadcrumb
  nav-tree. `allMediaClips()` flattens `state.exerciseMedia` into `{ key, idx, m, owner, watchedAt, creator }`
  records (`mediaOwnerInfo(key)` resolves a variation uuid or a movement/family id to a label + kind);
  `mediaGalleryClips()` applies the search (exercise / creator / link text), a **watch filter** (All / ▶ Unwatched
  / 👁 Watched) and a **kind filter** (All / Movements / Variations), sorting **unwatched-first** then by most-recent
  watch. Each tile shows a YouTube thumbnail (`mediaThumb`) or a platform placeholder, a ▶/↗ affordance, the
  movement/variation label + parent + creator, and a **👁 watched `<when>`** badge (or "unwatched"). Clicking a
  playable tile toggles an **inline embed** in place and starts the feat-238 dwell — lingering past the window marks
  the clip watched (`_watchDwell` → `markMediaWatched`), so the gallery doubles as a "what have I actually
  reviewed?" tracker; merely scrolling the grid never marks anything. The list caps at 120 with a "refine the
  search" note. Covered by new `test/mediagallery.spec.mjs` (flatten + filter, the YouTube-thumbnail helper, the
  rendered grid + segments, the dwell-marks-watched-then-filter path, unique-emoji Study registration, and the
  Reference → gallery navigation).
- **Media wizard — "needs media" filter, inline preview, watch tracking (feat 238):** three additions to the
  bulk wizard. (1) A **⚠ needs media** toggle (`mediaWizardState.uncoveredOnly`) restricts the list to genuine
  gaps — a **variation** is "uncovered" only when it has no clip of its own *and* its parent **movement** has no
  demo either, and a movement is "uncovered" when it lacks its own demo; it overrides "with media only". (2) An
  embeddable link gets a **▶ preview** button that toggles an inline `<iframe>` (the same nocookie embed URL the
  carousel uses) right under the row, so you can eyeball a clip without leaving the wizard. (3) A **watch-tracking**
  engine records the last time you *actually watched* a clip: `mediaWatchKey(m)` keys by the clip itself
  (`platform:vid`, or the URL) so a watch is shared everywhere that clip appears; `_watchDwell(el, m)` starts a
  5 s timer when a preview iframe mounts and only calls `markMediaWatched(m)` if the embed is **still connected**
  after the dwell — opening the preview and lingering counts, scrolling past a row never does. Each row shows a
  **👁 watched <when>** badge (`fmtDate`) or "never watched". State lives in `state.mediaWatched` (a clip-key →
  ISO map, in `SETTINGS_KEYS`, normalized to `{}`). Covered by new `test/mediawizard.spec.mjs` cases (clip-keyed
  marking shared across exercises, the uncovered-by-self-and-parent filter, the rendered preview button + iframe
  mount, and the dwell marking a previewed clip watched while a merely-rendered row stays unwatched).
- **Creator "stable" in the media wizard (feat 237):** the wizard now surfaces *who* your reference clips
  come from. `mediaCreator(entry)` reads the creator/channel from the link wherever the platform exposes it —
  a **TikTok**/​**Instagram** `@handle` in the path, a **YouTube** channel link (`/@handle`, `/c/`, `/user/`,
  `/channel/`), or a YouTube watch URL carrying **`&ab_channel=`** (what a desktop "copy link" includes); a
  plain video URL has no channel, so it reads as **untagged**. The creator is stored on each entry at add
  time (`addExerciseMedia`/`applyMediaEntries`) and derived on the fly for older links. A **🎬 Creator stable**
  panel atop the wizard lists every distinct creator by link count (plus an untagged tally), each with a **🗑
  purge** button — `purgeCreator(name)` removes every link attributed to that creator across all exercises
  (confirm-gated, with the count). Each link row now shows its **creator label** (or "untagged"). Covered by
  new `test/mediawizard.spec.mjs` cases (per-platform creator extraction incl. the plain-video null, the
  stable grouping + counts + cross-exercise purge, and the rendered panel + purge buttons + per-entry label).
- **Bulk media wizard — movements, filter, coverage, parent badge, sheet I/O (feat 236):** the desktop
  wizard (feat 110) managed only variation links; it now mirrors the feat-235 two-level model. `mediaWizardRows()`
  emits **MOVEMENT rows** (family-keyed demos) alongside variations — the movement row is accent-bordered with
  a **MOVEMENT** tag, its own links, and a **child-coverage** read ("X/Y variations have video", green when
  full / amber partial / red none). Every **variation row** that sits under a movement with its own demo gets a
  **▸ movement demo ✓** badge. A **kind filter** (All / Movements / Variations) restricts the list; the stat
  line splits the counts ("V variations · M movements · L links · N not embeddable"). The toolbar gains
  **📝 Export sheet** (the feat-174/235 `exportMediaSheet` choice dialog) and **⬆ Import sheet** (a file input
  → `importMediaData`), so the whole Claude round-trip happens inside the wizard. All media ops are key-generic
  (`addExerciseMedia`/`removeExerciseMedia`/`reassignMedia` on a uuid *or* a family id), and the move-target
  search now lists movements too, so a general demo can be moved up to its movement. Covered by new
  `test/mediawizard.spec.mjs` cases (movement rows + child coverage + parent badge, the kind filter, the
  toolbar controls + tagged movement row + split stat, and the Import-sheet → importMediaData round-trip);
  the existing wizard tests were updated for the row `.id` field (uuid for variations, family id for movements).
- **Media sheet covers movements + variations with explicit parentage (feat 235):** the Claude-fillable
  media reference sheet (feat 174) listed only variations, with the movement merely a `## ` group header.
  It now lists **both levels**: each `## ` section opens with a fillable **MOVEMENT** entry
  (`- MOVEMENT — <title>  {mid: <familyId>}`) — a slot for a general demo of the pattern itself — and every
  **variation** below carries a `{parent: <familyId>}` tag right after its `{id: <uuid>}`, so the
  movement→variation hierarchy is explicit even reading a line out of context. `parseMediaSheet()` learns
  two tags: `{mid:…}` → a `{id: familyId}` entry (which `resolveExerciseKey` already maps to the family key,
  and `openExerciseMedia(uuid, …, movementId)` already surfaces on the variation's "Whole movement" carousel
  — so movement-level media displays with **zero model change**), and it strips the new `{mid}`/`{parent}`
  tags from titles; the `{id: <uuid>}` variation tag stays byte-identical so the existing round-trip is
  untouched. The header stamp now reports both counts ("84 movements (N with links) · 789 variations (M with
  links)"); the missing-links scope keeps a movement on the to-do sheet when it lacks its own demo even if
  all its variations are covered. The sheet help text explains the two levels. Covered by new
  `test/mediasheet.spec.mjs` cases (movement entry + per-variation parent tag + dual-count stamp,
  movement-link round-trip keyed to the family and combined onto the variation carousel, missing-scope
  movement retention) alongside the unchanged feat-174 round-trip tests.
- **Next-load suggestion in the log sheet (feat 234):** brings feat-233's auto-progression to the moment
  you load the bar. When you open an exercise to log it live (standard weight×reps, not editing a past
  entry) and it has history, the sheet shows a concrete **🎯 Aim for W × R** target — the same
  double-progression, deload-aware `suggestProgression()` result — with its rationale ("Hit 12 reps — add
  load, reset to 8") and colour by action (green add-load / accent add-rep / amber deload), sitting just
  under the existing qualitative `getProgressionSuggestion` feedback. A one-tap **↪ Load W** prefills the
  **weight only** of the next empty set (you still log the reps you actually do) and pre-seeds the plate/
  loader picker via `seedSetupForWeight` — done with a direct `pending.sets` assignment (matching the
  feat-58 history and feat-82 plan prefills) so it doesn't prematurely stamp the set-start or annunce.
  Gated off for cardio/time/bodyweight modes, edits, and no-history lifts. Covered by
  `test/progsheet.spec.mjs` (the target + Load button for add-load, weight-only prefill, the add-a-rep case,
  the deload back-off, and the edit/no-history/non-standard gating); the full logging-spec cluster stays
  green.
- **Auto-progression (feat 233):** closes the planning loop by connecting periodization's *intent* to your
  *logged* numbers. A new **Reflect › 🚀 Progression** page reads each recently-trained lift's **most recent
  top set** (`recentTopSet` — the heaviest set by e1RM of the latest session that trained it) and suggests
  the next target via **double progression** (`suggestProgression`): climb a rep window keyed to where you
  already train (`progRepRange`: ≤6 → 3–6 · ≤12 → 8–12 · else 12–20), and when you hit the top, **add the
  smallest sensible load** for the implement (`progLoadStep` — a barbell's +5 lb/+2.5 kg, the next dumbbell/
  kettlebell size, a pin's +10 lb/+5 kg) and reset to the bottom; mid-range just **adds a rep**. On a
  **deload week** (periodization on) it instead suggests backing the load off ~10% — so the suggestion line
  honors `mesoCurrentWeek()`. `progressionList(120d)` gathers every recently-trained lift (deduped, newest
  first) and the page shows each as **current → next** with an ⬆ add-load / ➕ add-a-rep / ⬇ deload tag and a
  one-line rationale. Strictly **suggestions** — nothing is written to your sets. Covered by
  `test/progression.spec.mjs` (most-recent-session top set, add-load vs add-rep double progression, the
  deload back-off, rep-range buckets + unit-aware load step, list dedup/recency, and the page's rows +
  empty state).
- **Periodization mesocycle (feat 232):** an optional multi-week block layered onto the split planner —
  volume **ramps base → peak then deloads**, repeating. `mesoWeekPlan(length)` lays out a 3–6 week cycle:
  the accumulation weeks scale linearly **1.0× → 1.3×** (Base → Build → Peak) with rising RPE cues, the last
  week deloads to **0.55×** (RPE 5–6); `mesoCurrentWeek()` reads the current week from the start date,
  cycling continuously after each deload. The big tie-in: `splitAnalysis(plans, volMult)` now takes a volume
  multiplier, so the **coverage over/under analysis scales to the current week** — accumulation weeks read
  closer to (or past) MRV, the deload pulls everything down — and the card flags "week N · X%". A
  **📈 Periodization** card on the planner toggles the cycle on/off (`state.meso = {enabled, length, start}`,
  in `SETTINGS_KEYS`), shows a current-phase banner ("Week 2 of 4 · Build · 115% volume · RPE 8"), a week
  strip (each week's phase + volume %, current highlighted), cycle-length chips, and a "↻ Restart this week"
  to re-anchor the block. It's planning guidance — not auto-applied to logged sets. Covered by
  `test/periodization.spec.mjs` (the ramp/deload plan, current-week tracking + wrap, the analysis multiplier,
  the card toggle/strip/banner/coverage-tag, and length-change + restart re-anchoring).
- **Program adherence tracking (feat 231):** closes the loop on the scheduled program by matching your
  logged sessions back to it. `programWeekAdherence(weeksBack)` walks a Mon–Sun week and grades each
  scheduled day **done** (a session logged that day on the scheduled plan) · **off-plan** (you trained, but
  a different/no plan) · **missed** (a past scheduled day with nothing) · **today** · **upcoming**, with
  this-week totals; `programAdherenceStreak()` counts consecutive scheduled sessions trained walking back
  from yesterday; `programAdherenceTrend(4)` gives done/scheduled for the last four weeks. The program card
  now leads with an adherence line ("This week **3/7** done · 2 missed · 🔥 2-session streak" + four
  trailing-week dots), the **weekly agenda shows a ✓ / ✗ status per scheduled day** (missed days struck
  through, done days greened), and once **today** is done the **Start** button is replaced by a "done ✓"
  marker so you're not nudged to repeat it. Trailing weeks are retrospective (they assume the same schedule
  applied) — a fair proxy for "are you training on your planned days". Covered by `test/adherence.spec.mjs`
  (done vs missed vs off-plan, the streak with a gap, the trailing trend, the no-program guard, the card
  summary + per-day icons, and Start→done once today is logged).
- **Scheduled weekly program (feat 230):** the future-oriented layer over the split planner — turn a
  recommended split into a saved, day-by-day weekly **program** the app remembers and looks ahead with.
  **📅 Save as program** lays the recommended split onto sensible, recovery-spaced days
  (`PROGRAM_DOW_PICKS`: 3 → Mon/Wed/Fri, 4 → Mon/Tue/Thu/Fri, …) as `state.program` ({sessions, minutes,
  pool, week[7]} keyed by JS day-of-week). The planner then shows a **Monday-first weekly agenda** (each day
  its plan or a rest day, today highlighted), a **Today** banner with a **▶ Start** button, and lets you
  **tap any day to reassign it** (`cycleProgramDay` rotates Rest → each pool plan → Rest); **↻ Reschedule**
  re-lays the split, **Clear** drops it. `programToday()` / `programForDow(dow)` / `programNextUp()` resolve
  the planned session for a day or the next one within the coming week. The **dashboard plan bar** now
  surfaces the day's scheduled session — when a program has today planned and there's no active plan, a
  **📅 Today: <plan>** Start button sits next to "Use a plan" so the program is actionable right where you
  begin a workout. `state.program` travels with settings (`SETTINGS_KEYS`), validated/dropped if malformed.
  Covered by `test/program.spec.mjs` (day placement + distinct pool, dow resolution, day-cycling, next-up,
  the planner save/agenda/clear, day reassignment, and the dashboard Start hook attaching the plan).
- **Split Planner (feat 229):** an optional **Prepare › 🗓️ Split Planner** page that answers "given X
  sessions across Y days with Z hours each, what split should I run — and how well does it cover me?" Two
  halves: a **recommender** and an **over/under analysis**. `buildRecommendedSplit({sessions, minutes})`
  lays out a slot template by session count (2 → Full Body ×2, 3 → PPL, 4 → Upper/Lower ×2, 5 → PPL+UL,
  6 → PPL ×2) and fills each slot with the plan that best **covers that slot's muscle groups** (`slotCoverage`
  = breadth over `SLOT_GROUPS`, ≥2 sets per group — so a proper rowing day wins the Pull slot, not a tiny
  Arm Day, and a tidy 60-min Upper day beats a 3-hour marathon) **and fits the clock** (`planTimeScore`),
  avoiding repeats. `splitAnalysis()` then rolls the chosen plans' per-muscle volume (`planMuscleAcc` →
  `splitGroupVolume`) up to groups and compares each to its weekly **MEV–MAV–MRV** band (`GROUP_TARGETS`,
  summed from the muscle model), classifying **under / light / on-target / over** and an overall **balance
  score** (how far off-base, 0–100) with under/over counts — so 3 sessions/week honestly reads as many
  groups under MEV while 5 climbs toward balanced. The page renders session/day/hour input chips
  (`state.splitPlan`, in `SETTINGS_KEYS`), the recommended day-by-day split (each with a **Use** button via
  `planUseForWorkout`), and a coverage bar per group (your sets vs the green MEV–MRV window). Covered by
  `test/splitplanner.spec.mjs` (target bands, plan→group loading + over/under flags, slot template + per-slot
  coverage, more-sessions→better-balance, the rendered page + chip persistence, Use attaches the plan).
- **Anatomy heatmap resolution actually splits the ovals (feat 228):** the wireframe heatmap painted the
  same fixed ~24 region ovals at every resolution — switching group → muscle → heads only recoloured them,
  never adding detail. Now `heatValuesFromAcc()` computes each region's **sub-components** for the chosen
  level (`regionSubsFor`: group → the one muscle group; muscle → each modeled muscle; head → each muscle's
  heads, or the muscle itself if it has none), each with its own value, and `anatomyHeatmapSvg()` tiles each
  region's bounding ellipse(s) into one sub-oval per sub-component (`_splitEllipse` stacks them along the
  longer axis). So the oval **count grows with resolution** — e.g. group 29 → muscle 42 → head 56, and the
  Delts region becomes 1 oval (shoulders) → 3 (front/side/rear) → its heads — with each split oval carrying
  its own colour, `data-hm-v`, `data-hm-sub` label and tooltip. Group level is unchanged (one oval per
  bilateral placement, the group value), so the live/replay group-level views and their specs are
  untouched. Covered by a new `heatmap.spec` case (group < muscle < head oval counts; Delts 1→3→heads;
  split ovals carry sub-labels).
- **Breadcrumb-only top bar (feat 227):** finishes retiring the legacy nav chrome. feat 224 only *hid* the
  old 7-tab bar (Dashboard/Log/History/Volume/Trends/Body/Gyms) with CSS, so anyone on a cached PWA shell
  still saw it — now it's **removed from the DOM entirely** (the `currentTab` variable mirror still drives
  `switchToTab`/`render()`; nothing visual depends on the elements). The top-bar **⚙️ Settings** and **❓ Help**
  buttons are hidden too (`display:none !important` to beat their later `display:flex`), kept in the DOM only
  so the goPanel/openHelp shims and specs can still click them — navigation to those sections now goes
  through the **breadcrumb → nav tree** (Settings ▸ Preferences/Help). The 🔊 sound/haptics menu stays (it's
  an intentional popup). Specs updated off the dead tab DOM: `router.spec`/`sessionslog.spec` assert on
  `currentTab`/`currentPage` + `pageTitle()` instead of `.tab.active`; `navtree.spec` asserts the bar is gone
  and the buttons are hidden; `feedback.spec`'s haptic probe taps the always-visible brand button.
- **Quick-pick plan recommender (feat 226):** a **⚡ Quick Pick** block at the top of the plan picker that
  recommends the best plans for the time you have and what you've trained lately. Two pure, unit-testable
  scoring axes: **time** — `planTimeScore()` peaks when `estimatePlanMinutes` exactly fills the chosen
  budget, eases off for finishing early and falls steeply for overrunning (0 at 2× the budget); and
  **freshness** — `recentMegaLoad(4d)` tallies logged sets per muscle-group (mega) over the last four days
  (mirroring `sessionSplitLabel`'s bucketing), and `planFreshnessScore()` weights a plan by how *little* its
  mega mix has been hammered (saturating at ~12 sets) — so it steers you toward recovery-aware variety. The
  combined score (0.6 time + 0.4 freshness, with a small favourite bump) drives `recommendPlans()`, whose
  top-3 render as cards with a plain reason ("≈45 min, fits your 45 min · legs is well-rested"). A row of
  time chips (15/30/45/60/90/120) remembers the budget in `state.planPickMinutes` (in `SETTINGS_KEYS`); the
  block shows on the unfiltered landing view and steps aside once you search or filter. Recommendation Use
  buttons reuse the existing `data-plan-use` → `planUseForWorkout` path. Covered by `test/quickpick.spec.mjs`
  (recentMegaLoad tally, freshness ordering, time-fit ordering, end-to-end ranking + reason, the rendered
  block + active chip, chip click persists + re-recommends, Use attaches the plan, hide-on-filter).
- **More workout plans — tranche 7 (feat 225):** 14 new seed plans broadening the library to ~74:
  aesthetics (Beach Body Pump, Glutes & Shoulders), specialization (Back Width, Hamstring Focus, Bench
  Press Specialist, Deadlift Builder), dedicated hypertrophy splits (Push / Pull / Leg Hypertrophy),
  quick hits (Express 10, Hotel Room 20, Total Core & Abs) and conditioning (Sprint & Sled, EMOM Full
  Body 30). Authored against **verified** movement family ids (re-probed via `tools/probe-families.mjs` —
  the feat-175 lesson: a wrong id silently no-ops), each with a 1–5 intensity and a written description, so
  they seed through the existing additive `seededPlanIds` ledger for current users. The short entries
  deliberately deepen the "quick" length bucket so the feat-226 recommender has range to match a tight
  time budget. Covered by `test/plansmore.spec.mjs` (all 14 present + complete + options resolve, ids
  unique, fresh-user seeding + authorship + ledger, sensible categories, widened quick bucket).
- **Retire the residual legacy tab pills (feat 224):** the feat-221 breadcrumb + global nav tree made the
  old 7-pill tracker tab bar (Dashboard · Log · History · Volume · Trends · Body · Gyms) redundant — a
  second, less intuitive navigation surface sitting right under the breadcrumb. It's now hidden
  (`#panel-tracker > header .tabs { display:none }`) but kept in the DOM so the `currentTab` class-mirror
  that legacy specs assert on still updates. With the pills gone the tracker `<header>` only ever carries
  the **contextual 📄 PDF button** (History/Volume/Trends), so `renderCurrentPage()` now toggles a
  `header-collapsed` class that zeroes the header's padding + border on every other page — no empty strip
  under the breadcrumb. Covered by the two new `test/navtree.spec.mjs` cases (pills hidden yet in-DOM with a
  working mirror; header collapses on Workout, expands to host the PDF button on Volume).
- **Equipment-true setup tools (feat 223):** classic movements whose *names* carry no equipment word
  (Arnold Press, Kroc Row, Viking Press, Turkish Get-Up, Svend Press…) were silently inheriting the
  family's first-listed equipment in `autoSetupKind()` — so the **Arnold Press shipped with the barbell
  plate-loader** instead of a dumbbell picker. A new authoritative **`VAR_EQUIP_OVERRIDES`** table (keyed
  by variation id) pins ~25 such movements to their real implement and is consulted first; the keyword
  regexes also now accept **spaced names** (`trap bar`, `t bar`, `roc it`) and a bare **`Plate`** title
  routes to the plate picker (Plate Front Raise, Plate Pinch, plate tibialis raises). User overrides
  (`state.exerciseSetup`) still win over the table. The Arnold Press setup text was corrected ("clear the
  bar/DB path"). Covered by `test/equipkind.spec.mjs` (Arnold→dumbbell incl. user-override precedence, the
  named-movement table, bare-Plate routing, every override id exists + names a valid kind) and a reusable
  **`tools/probe-equip.mjs`** audit that flags any variation whose loader contradicts its own text
  (returns "0 flagged" — run it after editing content).
- **French internationalization (feat 222):** the feat-61 i18n groundwork goes live. **Français** joins
  `LANGUAGES` (the drawer's Language picker was already wired to `setLang`), backed by an `I18N.fr` dictionary
  (~100 keys) covering the **UI chrome**: top-bar buttons + static tagged markup, all **page titles** via a new
  `pageTitle(id)` ('page.<id>' from the active dictionary, falling back to the registry's English title), which
  the feat-221 **breadcrumb** and **nav tree** now render — so the whole navigation system speaks French
  (Séance / Journal / Bilan / Préparation / Étude / Réglages…) — plus the **Body page end-to-end** (titles,
  stat tiles, form fields, girth labels via `girthLabel()`, avatar card) as the dynamic-render pattern.
  `t(key, params)` interpolation is used in anger ('{page} — ouvrir le plan de navigation', girth-unit
  substitution). English remains the byte-identical default; the **reference/coaching/glossary content corpus
  deliberately stays English** for now — flagged honestly in the Language setting's subtitle in both languages.
  Covered by `test/i18n.spec.mjs` (fr registered + t() translate/interpolate/fallback chain, pageTitle en/fr/
  passthrough, live chrome flip on setLang — html lang, top bar, breadcrumb, nav tree — French Body page,
  picker → state + localStorage persistence via SETTINGS_KEYS, and English-by-default untouched).
- **Nav rework v2 — breadcrumbs + global nav tree, no full-screen menus (feat 221):** three guarantees: you can
  get **from any screen to any screen** (two taps), you can always **see where you are**, and **no screen is ever
  just a nav menu**. The top-bar title is now a **breadcrumb** (`_pagePath`): ancestors as emoji crumbs, the current
  page as emoji + name; every crumb opens the new **global nav tree** — a compact anchored popover (`#nav-tree`,
  width ≤ min(370px, 94vw), height ≤ 68vh — never the whole screen) listing every leaf page grouped by section
  (Execute / Reflect / Prepare / Study / Settings), with the current page highlighted and the tapped crumb's section
  focused + scrolled into view. Menu ids (home/train/reflect/execute/prepare/study/settings) are now **grouping
  nodes only**: `navTo()` forwards them to a designated `primary` leaf (home/train/execute→Workout, reflect→Log,
  prepare→Gyms, study→Reference, settings→Preferences), so the old full-screen drill-down lists are unreachable and
  the history stack only ever holds content pages — Back/Forward and the empty-stack parent fallback ride through
  the resolution. Brand tap → Workout dashboard; ⚙️ → Preferences. Covered by `test/navtree.spec.mjs` (breadcrumb
  path shape, crumb→focused tree with active chip, every leaf reachable yet popover < 78% viewport height,
  any→any in two taps, backdrop/✕ close) + updated `router.spec` / `navtopbar.spec` / `glosspage.spec` /
  `refpage.spec` / `datapage.spec` for the forward-to-primary contract.
- **Profile-shaped wireframe avatar + circumference biometrics (feat 220):** the anatomy wireframe is now
  **customizable by profile**. Body-comp entries grow seven optional **tape measurements** (neck / chest / waist /
  hips / biceps / thigh / calf) behind a collapsible 📏 row in the Body form — stored canonically in **cm**, entered
  and shown in cm (kg mode) or inches (lb mode), surfaced on the latest-stats line, prefilled on edit, exported in
  the body-comp CSV and accepted by the biometrics JSON importer. A new **Wireframe Avatar** card on the Body page
  picks **Classic** (the original outline, byte-for-byte) or **My profile**, plus playful **hat** (cap/beanie/
  headband/crown/top hat/cowboy) and **hairstyle** (buzz/spiky/curly/mohawk/ponytail/long) overlays with a live
  preview. Profile mode (`avatarProportions()`) shapes shoulders/chest/waist/hips/thighs/calves/arm thickness from
  **gender** (Settings → Profile), **BMI** (latest weight + height, clamped), and the **newest logged girth per
  dimension** — specific tape data overrides the BMI estimate. `anatomyOutline(cx, p?)` resolves the avatar itself,
  so the glossary chart, the volume/live/replay heatmaps and the preview all pick it up automatically; `state.avatar`
  ({style, hat, hair}) travels with settings (`SETTINGS_KEYS`). Covered by `test/avatar.spec.mjs` (classic default
  byte-identical + no headgear, girth save/round-trip/CSV in inches→cm, proportions vs gender/tape/BMI, profile +
  headgear reshaping the heatmap renderer and restoring on classic, Body-page card UI with live preview).
- **Historical replay (feat 219):** a new **Reflect › ⏪ Replay** router page that scrubs or **▶ plays**
  through training history week by week (capped at 104), animating four things in lockstep: the anatomy
  **heatmap** for that week (full group/muscle/head toggles), the **top-6 volume bars**, a whole-history
  **trend strip** (weekly set totals sparkline) with a glowing cursor at the replay position, and **that
  week's log** (sessions with exercise/set counts + grades). Controls: ⏮ oldest / ▶⏸ / ⏭ now / a range
  scrubber; Play restarts from the oldest week, advances every 1.1 s (test-tunable `_replayTickMs`),
  stops itself at "now" and politely dies when you leave the page. Opens on the current week. Covered by
  `test/replay.spec.mjs` (Reflect registration + opens-on-now with all parts, scrub swaps heat+log between
  a squat week and a bench week, play runs oldest→now and self-stops, leaving the page kills the timer).
- **Live-workout heatmap — hit so far + plan projection (feat 218):** the same wireframe renderer, live
  on the workout dashboard while a session runs: **"Hit so far"** builds its accumulator from the active
  session's saved sets plus COMPLETED pending sets (the feat-211 semantics — an open set paints nothing),
  and **"When plan done"** layers on every remaining step's outstanding sets through its first option's
  representative variation (`planProjectionMuscleAcc`), so you can see what the finished workout will have
  covered before you do it. Mode pair + the group/muscle/head resolution toggles, set totals in the title
  ("so far 6 sets" / "projected 18 sets"), projection disabled with a tooltip when no plan is attached, and
  the card only renders for a live (un-ended) session. Covered by `test/liveheatmap.spec.mjs` (so-far
  semantics incl. the open-set exclusion, projection math = remaining×steps onto the right muscles, the
  dashboard card's mode/level flow with exact titles, and absent-card cases).
- **Volume heatmap on the anatomy wireframe (feat 217):** the Volume page now opens with a 🔥 heatmap
  card — weekly volume painted straight onto the built-in front/back wireframe figures. Resolution
  toggles between **muscle group / muscle / muscle head** (the user-asked trio) or **🔁 auto-cycles**
  through them every 3.5 s (test-tunable `_heatCycleMs`; the cycle politely kills itself when the card
  leaves the DOM). Plumbing: `HEAT_REGION_MODEL` maps each `ANATOMY_REGIONS` wireframe ellipse set to its
  volume-model group + muscle ids (regions outside the model — forearms, adductors, tibialis — render as
  gray dashed "not modeled"); `heatValuesFromAcc(acc, level)` rolls any muscle-level accumulator up/down
  (group rollup via `MUSCLE_INDEX`, head expansion via each muscle's `heads`), with the weekly source
  being the existing `getWeeklyMuscleVolume` honoring `volWeekOffset`; `heatColor` maps value/max onto a
  green→red hsla ramp (transparent at zero); `anatomyHeatmapSvg` re-renders the wireframe with filled
  ellipses + per-region set-count tooltips and a 0→max legend. The renderer is deliberately
  accumulator-agnostic — feat 218 feeds it live-workout and plan-projection accs. Covered by
  `test/heatmap.spec.mjs` (region math incl. n/a + untouched, the color ramp, full-card render with exact
  ellipse/na counts + level toggles, and the auto-cycle advance/self-stop).
- **Info pack export (feat 216):** Settings › Data gained an **"Info pack export"** block: pick all or a
  subset of the app's information sections — ❓ Help (the live `renderHelp` output), ℹ️ About (brand,
  credit, `APP_BUILD`), 📋 Quick reference (every movement with its tag, 💡 quick cue and variation index,
  with an as-of count), 🧭 Coaching guides (all `COACHING` cards with their sections), 📖 Glossary (every
  term grouped by category) — and export them as a **fully branded, self-contained HTML document**: wordmark
  header, generation timestamp, build number, data-last-saved stamp, and the complete
  `legalDisclaimerHtml()` block appended to EVERY export (the legal section is not optional) plus an
  informational-only footer. ⬆ downloads `gymtracker315-info-<date>.html` via `downloadText`; 🖨 stages the
  same body in the feat-133 `#print-root` and calls `print()` (choose "Save as PDF"). Covered by
  `test/infoexport.spec.mjs` (branding/date/build/disclaimers/footer on the full doc, subset keeps only its
  picks but always the legal block, real section content + counts, the Data-page UI round-trip with a spied
  download, and the print-root staging/cleanup).
- **Note templates + stock-ticker display (feat 215):** variation notes keep their freetext, but the
  feat-54 editor now opens with **eight quick-pick calibration chips** (💺 Seat, 🛋 Backrest, 💪 Armrest,
  🦵 Leg pad, 📌 Pin/stack, 🤝 Handles, 📐 Incline, #️⃣ Machine #) that append a structured field to the
  text — separator-aware (`· ` joins non-empty text) with the caret parked after the inserted label, so
  "Seat: 4 · Pin: 7" takes three taps and two digits. The saved note then **plays like a stock ticker**
  on the active exercise header: a single-line marquee (doubled content + `translateX(-50%)` keyframe for
  a seamless loop) whose duration scales with text length (8–60 s), static under
  `prefers-reduced-motion`. Covered by `test/notetemplates.spec.mjs` (chip set + separator-aware
  appends, freetext save path untouched, ticker markup/animation/duration, no chips outside edit mode).
- **Skip a step → back of the queue (feat 214):** every not-done step on the dashboard plan card now has
  a **⏭** control: skipping does NOT remove the step — it goes onto `session.skippedSteps` (per-session,
  skip-ordered, synced with the session) and `currentPlanStepIndex` serves unskipped steps first, then
  skipped ones **in skip order** (oldest first), so a busy or unwanted station stops nagging but its work
  never disappears. Everything downstream inherits the new pointer for free: the picker's step filter
  (feats 114/115), the step HUD bar, rest-bar next-up (feat 177) and the feat-207 "time for X" cue. The
  row dims with a struck number + a "skipped → back of queue" tag, the control flips to **↩** un-skip
  (restores its natural place), and completing a skipped step anyway still counts/clears normally.
  Covered by `test/skipstep.spec.mjs` (pointer walk incl. all-skipped oldest-first service + persistence,
  done-beats-skipped, and the rendered control flow).
- **Duplicate-step indicator (feat 213):** when one single variation could satisfy **2+ steps of the same
  plan** (two curl-reachable steps, a pinned variation overlapping its own family step, …), those steps
  now wear a dashed **⧉ with N** badge on the dashboard plan card, with a tooltip explaining that one
  station can serve them all but each step still needs its own sets. `planDuplicateSteps(plan)` builds
  per-step qualifying pools by testing every `VAR_INDEX` uuid through `optionMatchesVar` — so feat-166
  alias resolution and feat-167 secondary parents count — and intersects them pairwise. Covered by
  `test/dupsteps.spec.mjs` (movement×movement and movement×variation overlaps, disjoint and single-step
  negatives, and the rendered badges naming their partner steps).
- **Extra-set notches glow (feat 212):** sets logged BEYOND a plan step's target used to simply vanish —
  the notch row was capped at the target count. Now the row grows by the overflow and every over-target
  notch carries `.extra`: a **glowing `--warn` border** (box-shadow halo), with a **glowing warn fill**
  when the extra set is complete and the feat-211 **checkered fill** (in warn) when it's still
  in-progress. Pairs with feat 206's "Extra set N" spoken vocabulary. The X/Y label keeps showing the
  honest counted overflow (e.g. `3/2 ✓`). Covered by `test/extrasets.spec.mjs` (the exact class sequence
  `filled,filled,pending extra,inprog extra` + label + done state, the no-overflow negative, and computed
  border/glow CSS resolution).
- **In-progress sets no longer count toward plan X/Y + checkered notch (feat 211):** a set with a
  weight entered but reps still pending used to inflate live plan progress (`pendingStepSets` counted any
  weight-filled pending set), so a step could read "done" off the back of a set you hadn't finished. Now
  only **completed** pending sets (weight AND reps) fold into `stepLoggedSets` — the feat-137 intent
  (unsaved-but-complete sets count, revert on discard) survives intact — and a new display-only
  `pendingStepOpenSets()` feeds the step HUD bar, where the in-prog set renders as a **checkered notch**
  (`repeating-conic-gradient` checkerboard) between the dimmed pending-complete notches and the empty
  ones; the X/Y label excludes it. `minpct.spec`'s live-progress expectation updated to the new contract.
  Covered by `test/inprogsets.spec.mjs` (open set excluded from logged/done, no done-via-open-set, the
  full notch sequence solid→dimmed→checkered→empty with the label, and reps landing converting the
  checkered notch into a counted one).
- **Gruff coach voice (feat 210):** all spoken output now defaults to a **deeper, gruffer,
  tough-but-fair coach**. Within what the Web Speech API offers (voice choice + pitch/rate):
  `pickCoachVoice()` ranks `getVoices()` for a deep male English voice (named-male heuristics score up,
  female-named voices score down, local/default nudge; cache invalidated on `voiceschanged` since Chromium
  loads voices async), and `coachify(u)` applies the profile — the picked voice + **pitch 0.8** — to every
  utterance on all three speech paths: annunciations (`annunce`), the Mantranome chant
  (`metroSpeakNextTip`) and tip narration (`speakRandomTip`). `state.ttsVoice` (a settings key):
  `'auto'` (default, the coach pick) / `'system'` (leave the device voice completely untouched) / an
  explicit voiceURI-or-name override that wins verbatim. Preferences → "🏋️ Coach voice" pills, with an
  audible sample on switch ("Coach voice on. Get under the bar."). Covered by `test/coachvoice.spec.mjs`
  (default+pitch profile vs system, ranked pick over stubbed voices + cache, explicit override, and an
  utterance-capture proving all three paths run through `coachify`).
- **Annunciation audio ducking (feat 209):** while a cue speaks, audio gets out of the way — within what
  a web app can honestly do: **(1)** the app's OWN sounds (metronome ticks, rest beeps, UI clicks) route
  through a new `duckedVol()` that drops to **30%** while an utterance is in flight (`_annDuckActive`,
  armed by `annunce()` with `onend`/`onerror` + a 6 s safety timer so it can never stick); the speech
  itself never ducks. **(2)** iOS 17+ is asked to duck other apps' music via
  `navigator.audioSession.type='transient'` around the speech (feature-detected, restored to `'auto'`).
  **(3)** Android generally ducks for system TTS on its own — noted in the setting's sub-text, which is
  explicit that a web app cannot force other apps' volume. Default **on** (`annunciation.duck`); toggle
  under the cue settings in Preferences. Covered by `test/annunce.spec.mjs` (default-on, 30% gain while
  active + restore, annunce arms/skips the duck by setting, drawer toggle).
- **Annunciation first/last-X limits (feat 208):** both spoken cues can now be bounded to where they
  matter: with a limit **L** set, a cue speaks only for the **first L** or the **last L** sets
  (`annunceWithinLimit(pos, L)` — the "last L" half needs the plan target `y`; plan-less positions honor
  only the "first L" half; 0 = every set, the default). Separate `startLimit` / `endLimit` fields on
  `state.annunciation`, two "↳ … cue limit" number inputs (0–10) under the toggles in Preferences. So
  "limit 1" gives exactly the gym-useful pair: "First set of 4" … silence … "Last set — make it count".
  Covered by `test/annunce.spec.mjs` (gate matrix incl. the muted middle and plan-less halves, a
  3-set integration run speaking only first+last, drawer input persistence).
- **Set-end annunciations (feat 207):** the closing half of the spoken-cue pair — when a set COMPLETES
  (reps land; the `commitSetField` reps→`ts` rising edge, so rep edits on an already-done set stay silent
  and a zero-rep entry never counts): **"One down — 3 to go" / "2 of 4 down" / "Half done" (at ⌈y/2⌉ for
  targets ≥3) / "One more, then Squat" / "All done — time for Squat" / "Extra set down"**, or plan-less
  "One down" / "3 down". `setPositionInfo` gained an `'end'` mode that counts completed sets only;
  `nextStepLabelAfterCurrent()` names the next incomplete step after the current exercise's step (wrapping,
  via `stepStatus`/`optionLabel`) so the all-done and one-more cues hand you to the next station. Toggle:
  Preferences → "🗣 Annunciate set end" (off by default; same `state.annunciation` settings object).
  Covered by `test/annunce.spec.mjs` (full end-phrase matrix, rising-edge/edit/zero-rep/off behavior, and
  the plan flow speaking "One more, then <next>" → "All done — time for <next>").
- **Set-start annunciations (feat 206):** a new opt-in spoken cue the moment a set STARTS (the canonical
  `commitSetField` weight→`wTs` stamp, so the native inputs and the OSK share one hook; edits to an
  already-open set stay silent): **"First set of 4" / "Set 2 of 4" / "Last set — make it count" /
  "Extra set 1"** (beyond-target vocabulary that feat 212's glowing notches will mirror), or plan-less
  "First set" / "Set 3". Plan-aware position via `setPositionInfo()` — the active plan's first step whose
  options match the current exercise supplies the target `y`, with that step's SAVED sets counting toward
  `x` (mid-edit sessions excluded). The new engine (`annunciationCfg` / `annunce` / `setStartPhrase` /
  `annunceSetStart`) respects the master audio gate + headphone-only mode and never stacks utterances;
  state lives in `state.annunciation` (a `SETTINGS_KEYS` member; `startLimit`/`endLimit`/`duck` fields are
  pre-seeded for feats 207-209). Toggle: Preferences → "🗣 Annunciate set start" (off by default). Covered
  by `test/annunce.spec.mjs` (default+persistence, the full phrase matrix, plan-aware x/y math,
  speak-once-per-start with silent edits + silent when off, drawer toggle round-trip).
- **Mantranome (feat 205):** the feat-103 "mantra mode" grew into a proper named feature. **(1) Renamed**
  to 🧘 **Mantranome** in the Preferences drawer (sub-text now explains the cycle cap). **(2) The audio
  dropdown controls the metronome**: the 🔊 sound menu gained a Metronome row — ▶ Start/⏸ Stop, a ±5 bpm
  stepper (clamped 20–300, restarts a running metronome), and the 🧘 Mantranome chip — so tempo and chant
  live where every other sound control lives (the per-source audio/haptic chips were already there; their
  handler selector is now scoped to `.snd-src .snd-chip` so the new row's buttons keep their own handlers).
  **(3) The 4-cycle cap**: `metroTick` tracks the set-active rising edge (`_metroWasActive`) and resets the
  chant index when a NEW set starts; while chanting, once every cue has been spoken **4×** for the current
  set (`_metroMantraIdx >= tips×4`) the tick falls through to the regular beep path — the chant teaches,
  then gets out of the way. With no cues at all it now ticks instead of staying silent. Covered by
  `test/mantranome.spec.mjs` (cap → ticks, rising-edge restart, dropdown run/bpm/chip controls, rename
  sweep) with `metronome.spec` / `restcues.spec` green unchanged.
- **Reference deep-link lands on the exact variation (feat 204):** `openReferenceFor` (the "full
  reference" link from the current exercise's Tips & Details, and the top-bar long-press "Recent") used to
  just fill the search box — the list narrowed but everything stayed collapsed, leaving the user to hunt.
  Now a new `_refRevealVariation(famId, varUuid)` runs after the (synchronous) search re-render: it expands
  the family card (`.exercise.open`), expands the precise `.variation[data-uuid]`, restarts the feat-99
  `coach-flash` highlight on it, and smooth-scrolls it to center. Tree/table views (no expansion concept)
  no-op silently and report `false`. Covered by `test/refdeeplink.spec.mjs` (routing + search + both
  accordions open + flash + log-sheet closed, the variation body's Setup detail actually visible, and the
  detailed-vs-table landing contract).
- **Long-press teaching shimmer (feat 203):** while any hold is charging, every OTHER control that has its
  own long-press action now **shimmers** (a soft accent box-shadow pulse), passively teaching what else can
  be held — discoverability for the growing family of hold shortcuts (feats 99/108/142/199/200). Mechanism:
  all three attachers (`attachLongPress`, `attachTrackerPress` when it has an `onLong`,
  `attachTopbarLongPress`) tag their element `[data-lp-able]` at wire time and toggle `body.lp-teaching`
  on hold begin/end; one CSS rule animates `body.lp-teaching [data-lp-able]:not(.lp-holding):not(:disabled)`
  (the held button itself is excluded), with a static glow under `prefers-reduced-motion`. A capture-phase
  `pointerup`/`pointercancel` listener on `document` is the safety net so the teaching state can never
  stick after a mid-render release. Covered by `test/shimmer.spec.mjs` (wire-time tags on
  Save/Clear/Copy/sound/settings, on→off around a hold with the holder excluded, off-button release safety
  net, the CSS animation actually resolves to `lp-shimmer`).
- **OSK setup key strikes through when not in effect (feat 202):** the numpad's equipment-setup key
  (feat 78) now *passively* communicates state instead of just dimming or vanishing. Two struck cases:
  **(a)** the tool exists but nothing is configured (total 0 — only possible for empty-default kinds like
  dumbbell/kettlebell/plate/pin; a barbell's default is the bar itself) → label struck + key inert;
  **(b)** the variation's tool override is **"none"** → previously the whole strip disappeared, now it stays
  visible struck with an "· off" suffix and the ⚙ configurator still opens (showing the Tool selector, so
  flipping the tool back on is one tap away). Implementation: `renderNpSetup` derives the tool itself
  (override-aware), wraps the label in `.np-setup-text`, adds `.struck` (CSS line-through, icon unstruck);
  `renderNumpad` renders/binds the strip for any weight field (`isW`) rather than gating on a pre-derived
  kind. Covered by `test/oskstrike.spec.mjs` (struck+inert at total 0, configured total un-strikes via
  `solveSetupState`, override-none stays visible/struck/recoverable, reps fields never show the strip).
- **Hold 📋 Copy with no open set = duplicate the last set (feat 201):** the feat-142 hold (fill the open
  set's empty reps) used to no-op with a toast when nothing was open. Now `copyRepsToOpenSet` routes that
  case to a new `duplicateLastSet()`: it appends a set carrying BOTH the weight and reps of the most recent
  set — the latest valid pending set, else the last logged set in history for this exercise — reusing the
  form's single blank row when one exists (the feat-65 invariant) and committing through `commitSetField`
  (proper `wTs`/`ts` stamps, persistence, save-button refresh, both fields flashed per feat 149). So the
  one-gesture flow is now: hold Copy → identical set created → hold Save → logged, no popups anywhere.
  Open-set behavior is unchanged; with nothing anywhere it stays a toast no-op. Covered by
  `test/copydupe.spec.mjs` (dupe from pending, blank-row reuse, history fallback picks the LAST set of the
  most recent session, feat-142 path intact, empty no-op) + the updated `copyreps.spec.mjs` contract.
- **Hold ✕ Clear to skip the confirm (feat 200):** same gap and same fix as feat 199, on the other footer
  button: the only "long-press" Clear ever had was the feat-32 arm-then-hold flow (tap first, *then* hold —
  reads as broken). The confirmed-clear body moved out of `clearPendingModal` into a shared
  `doClearPending()` (guarded to no-op silently when nothing is pending, so a stray feat-32 armed resolve
  after a direct hold can't double-toast), and the static `#trk-modal-clear` is wired once through
  `attachTopbarLongPress`: tap → `clearPendingModal` (popup / arm flow as before), 1.2 s hold → straight to
  `doClearPending`. An empty-state hold toasts "Nothing to clear". Covered by `test/holdclear.spec.mjs`
  (hold clears with zero `.choice-backdrop` + picker returns, tap still asks + cancel keeps data,
  empty-state no-op).
- **Hold 💾 Save to skip the confirm (feat 199):** "long-press Save to avoid the popup" never actually
  existed — the footer button only had per-mode `onclick` handlers, and the feat-32 hold-to-confirm flow
  needed a tap *first* to arm. Now the static `#trk-save-btn` is wired once through `attachTopbarLongPress`
  (the feat-142 Copy pattern: tap keeps the existing onclick, a 1.2 s hold fires the shortcut and swallows
  the trailing click): the hold sets a one-shot `_saveSkipConfirm` flag and re-invokes the button's own
  current-mode handler, so sets / cardio / superset all get "hold = same save, no popup". `saveSets`'s
  confirm gate (`hasInfeasible || alwaysConfirm`) honors the flag for that one synchronous invocation —
  deliberate, user-initiated skipping of the over-limit warning included. A hold on a disabled Save is a
  no-op. Covered by `test/holdsave.spec.mjs` (hold saves with zero `.choice-backdrop`, tap still asks +
  cancel leaves nothing saved + the flag never leaks, disabled-hold no-op).
- **Freemotion chest fly (feat 198):** the Freemotion dual-cable chest fly was missing from the library.
  Two variations join the `chest-fly` family via the `EXTRA_VARIATIONS` injector (uuids `f8ee0001…/f8ee0002…`):
  **Freemotion Cable Chest Fly** (independent swing arms, constant-tension fly arc) and **Freemotion Chest
  Fly — Half-Dome Seat** (the same station with a half dome on the seat — unstable surface, lighter load,
  more core; tracked separately on purpose so the two loads don't muddy one progress trend). Both carry full
  reference detail (cue/setup/movement/mistakes/programming/tip), mirror into the Reference dataset, pass the
  picker gate, and log standard weight×reps. Freemotion joined the About-page trademark disclaimer list.
  Covered by `test/freemotion.spec.mjs`.
- **Abandon time ×3 (feat 197):** the open-set auto-reap (`abandonMinutes`, feat 51 — deletes a set with a
  weight entered but no reps after N minutes) defaulted to **5 minutes, ~3× too quick** in real gym use (a
  long rest + a chat = your loaded set vanished). The default is now **15 min** everywhere it appears (state
  default, `ensureWC`, the drawer input fallback, `reapAbandonedSet`'s fallbacks), and `normalizeState`
  migrates a stored `5` (the old default) forward to 15 so existing devices pick up the new pace — a
  deliberate non-default value (e.g. 8 or 30) is left alone. Covered by `test/abandontime.spec.mjs` (fresh
  default, 5→15 migration, deliberate-value preservation, and reap behavior at 10 vs 16 minutes).
- **A heaping helping of masterly crafted plans (feat 196):** `SEED_PLANS` grew **tranche 6 — 20 new plans**
  that finally exploit the library's untouched breadth (the previous tranches drew on ~29 of the 84 movement
  families): implements (**Kettlebell Complete**, **Landmine One-Bar**, **Strongman Saturday**, **Power & Speed**,
  **Band Anywhere**, **Athletic Power 30**, **Kettlebell Builder (90m)**), the feat-194 disciplines as *runnable*
  plans (**Yoga Foundations Flow**, **Pilates-Style Core Control**, **Morning Mobility 15**, **Deep Stretch Hour**,
  **Active Recovery Day**), cardio engines (**HIIT Engine Room**, **Zone 2 Base**, **Race Sim (HYROX-style)**), joint
  health (**Knees Over Toes**, **Shoulder Prehab**, **Desk Posture Reset**) and specialty days that cross-link the
  Advice guides (**Grip Forge**, **Climber Conditioning**). Discipline plans pin **real variation uuids** probed at
  runtime via the new `tools/probe-families.mjs` (the feat-175 lesson institutionalized), so e.g. the yoga flow runs
  Sun Salutation → Warrior II → Tree → Pigeon by name. The picker now spans **9+ derived categories** (Mobility,
  Recovery, Cardio and Upper/Pull/Legs/Core join the classics), all three length buckets (15 m – 90 m additions;
  3 h stays the ceiling) and the full 1–5 intensity range. Also fixes a latent **duplicate-id bug**: tranche 4's
  *Core & Midsection* reused `id:'seed-core'` (taken by tranche 1's *Core & Conditioning*), so it **never seeded**
  for anyone — renamed to `seed-midsection`, it now appears via the additive `seededPlanIds` ledger, and the new
  spec asserts seed-plan ids stay unique. Covered by `test/planlibrary.spec.mjs` (presence/completeness, every
  pinned familyId+uuid resolves, unique ids + resurrection, category/bucket/intensity spread, 90/180 clusters
  hold with the 180-min max, fresh-user seeding + GymTracker315 authorship).
- **Cleanup — Data folded into the router (feat 195):** Settings › Data became a proper **router page**
  (`renderDataPage`), completing the Settings "everything its own page" split — `set-data` was the last leaf still
  served by a bare overlay opener. The full‑screen `#data-page` is now shown via `navTo('set-data')`
  (`openDataPage` → `navTo`), its Done/✕ + leaving go through `navBack`, and `renderCurrentPage` calls
  `_syncDataOverlay()` to hide it when you navigate away — the same overlay‑as‑page pattern as Glossary. The
  load‑bearing `#drawer-data-wrap` → `#data-page-body` relocation (built by `renderSettingsDrawer`) is **unchanged**,
  so the `datapage` / `sync` / `dataexport` specs stay green (they relocate with `currentPage='workout'`, which
  `_relocateSettingsPage` leaves alone). `router.spec`'s open‑leaf case moved to `exercise` (now the only `open:`
  leaf). The legacy settings *drawer* and the hidden nav‑tabs are intentionally **kept** — they are load‑bearing
  (the drawer renders every settings page's sections; the nav‑tabs are the `switchPanel` surfacing primitive), not
  dead code.
- **Yoga / Pilates / Mobility coaching + progression (feat 194):** the **finale** of the epic — three new `COACHING`
  cards on the Advice page (Study › Advice), cross‑linked to the feat‑128 `mega:'mobility'` Reference families.
  **🧘 Yoga** (Hatha / Vinyasa / Yin, breath‑leads, patient progression, a foundational sun‑salutation flow),
  **🩰 Pilates** (the six principles, mat vs reformer, control‑then‑load, a starter set + safety), and **🤸 Mobility &
  Flexibility** (dynamic‑vs‑static timing, CARs, range → load → control, a weekly template). `coachingCardForExercise`
  now routes `mega:'mobility'` moves to the matching card (sun‑salutation / downward‑dog → Yoga, else → Mobility), so
  the relevant‑coaching jump lands on them. The bundled‑guide `📖` chip became **optional** in `renderCoaching` (the
  new cards are full coaching cards without a separate deep‑dive guide document). `test/coaching.spec.mjs` updated
  (six cards, the new ids, mobility routing). With this the whole navigation‑rework + new‑guides epic is shipped.
- **Equipment page (feat 193):** Prepare › Equipment became a **router page** (`renderEquipmentPage`) instead of a
  toast. Equipment setup is inherently per‑exercise (the inline bar / dumbbell / kettlebell / pin‑stack loader in the
  log sheet, `modalState.setup`) plus per‑gym stables (feat 135) — there is no standalone equipment state — so the
  page explains both levels and links to where each is configured: **✍️ Open an exercise** (→ the log sheet / Exercise
  page) for the per‑exercise loader, and **📍 Manage gym equipment** (→ the Gyms page) for the per‑gym stables (the
  active gym is surfaced). Covered by `test/equipmentpage.spec.mjs`. With this, every Prepare leaf is a real page.
- **Exercise page — the log-sets sheet joins the router (feat 192):** the **highest‑risk** conversion, taken by the
  safe route. Instead of re‑homing the whole log‑sets flow into `#trk-main` (the `_modalHost` rewrite), the existing
  `#trk-modal` sheet — already a full‑screen surface below the top bar — is **router‑integrated as the `exercise`
  page**: `openLogModal()` / `editExisting()` also mark `currentPage='exercise'` (the top bar shows ✍️ Exercise + an
  enabled Back, and the ✍️ workout‑shortcut lights up) via `_markExercisePage()`, and `closeLogModal()` restores the
  page behind the sheet via `_restoreFromExercisePage()` (remembering `_exercisePrevPage`). `topbarBack` closes the
  sheet when it's open. The sheet's **content, picker, OSK numpad, equipment setup, and the entire save flow are
  untouched** — only the surrounding chrome changed, so the whole logging‑spec cluster stayed green (722). Covered by
  `test/exercisepage.spec.mjs`; `router.spec`'s open‑leaf case moved to `set-data`. (A later cleanup could re‑home the
  sheet's *content* into `#trk-main` proper, but the overlay‑as‑page keeps the app's core flow risk‑free.)
- **Reference page — last of the 3‑panel‑switcher teardown (feat 191):** Study › Reference became a **router page**.
  Rather than rewrite the whole `renderRef` catalog (its own search / mega + equip filters / detailed·tree·table
  views), `#panel-reference` is now the **host panel for the reference page**: the panel‑surfacing was reworked so the
  active panel keys off `currentPage` — `_surfacePanelForPage()` (called from `renderCurrentPage`) shows
  `panel-reference` when `currentPage==='reference'` and `panel-tracker` otherwise (it `switchPanel`s directly to
  avoid recursing through the navTo shim). The old pre‑`currentPage` `_surfaceTracker()` calls were dropped from
  `navTo` / `navBack` / `navForward`, and `topbarBack` collapsed to a plain `navBack()` now that Reference is in the
  router history. Every entry point routes to the page: `goPanel('panel-reference')` → `navTo('reference')` (covers
  `openInReference`, `topbarReferenceCurrent`), plus `openReferenceFor(uuid)` and the hidden 📚 nav‑tab.
  `renderReferencePage` clears `#trk-main` (it's covered by the panel) and re‑runs `renderRef`. Covered by
  `test/refpage.spec.mjs`; the coaching / navtopbar crosslink + panel‑switcher tests stay green. With this, all three
  legacy slide‑ins (coaching, glossary, reference) are gone — `switchPanel` survives only as the thin surfacing
  primitive for `panel-tracker` ↔ `panel-reference`.
- **Glossary + Anatomy pages (feat 190):** Study › Glossary and Study › Anatomy became **router pages**, and the
  glossary slide‑in mode is retired — it always shows **full‑page** now (the user's "never a slide‑in / full page").
  The existing `#ref-gloss-panel` overlay machinery (search, category filters, term list, the feat‑30 anatomy chart +
  OCR hotspots) is reused verbatim: `_showGlossOverlay(chartOpen)` displays it (Glossary → list, Anatomy → chart pane
  open) and `renderGlossaryPage` / `renderAnatomyPage` are the leaf renderers. External entry points are now router
  shims — `openGloss()` → `navTo('glossary')`; `openGlossaryTo(term)` re‑renders in place when you're already on the
  page (an anatomy hotspot) else `navTo('glossary')`, so highlight‑to‑glossary, the Reference glossary button, the
  📖 long‑press, and the anatomy crosslinks all land on the page. The panel keeps its own header; its **✕ and Escape
  go Back through the router** (`navBack`), and `renderCurrentPage` calls `_syncGlossOverlay()` to auto‑hide it when
  you navigate away. (The panel still sits above the app top bar — a later cleanup can re‑home it below the bar for
  full chrome consistency.) Covered by `test/glosspage.spec.mjs`; `test/anatomy.spec.mjs` (which drives
  `renderAnatomyChart` directly) is unaffected.
- **Advice page — coaching out of the panel switcher (feat 189):** Study › Advice became a **router page**
  (`renderAdvicePage`) and the **`panel-coaching` slide‑in was retired** — the first dismantling of the legacy
  3‑panel switcher. The Coaching & Progression content (endurance / bouldering / grip cards + the bundled‑guide
  reader) renders into `#trk-main` by reusing `renderCoaching()` / `bindCoaching()` verbatim against
  `#coaching-content`. `goPanel('panel-coaching')` is now a shim → `navTo('advice')`, so every entry point flows to
  the page: the Reference panel's `.coach-banner`, the `topbarCoachingRelevant` long‑press (its scroll‑to‑relevant
  card still works), and the hidden 🧭 nav‑tab (rewired to `navTo('advice')`). The bundled‑guide reader
  (`#guide-reader`, body‑level) and the coaching↔Reference crosslinks are unchanged. `test/coaching.spec.mjs`
  updated: the five panel‑coaching cases now drive `navTo('advice')` and assert `currentPage==='advice'` /
  `#trk-main #coaching-content`. (Reference / Glossary / Anatomy follow in later phases.)
- **Contextual workout shortcuts (feat 188):** while a workout is active, the top bar grows a **third row** —
  🔥 Workout · ✍️ Exercise · 🏁 End — for one‑tap access from anywhere; it's hidden otherwise (the nav stays a pure
  hierarchy, the locked decision). Visibility is driven by `body.workout-active`, toggled by `updateWorkoutBar()`
  (called from `refreshRestBar`, which runs on every workout‑state change), and the row grows `--topbar-h` by 40px so
  every fixed offset (panel padding, rest/step bars, log sheet) keys off the taller bar automatically (122px, or 84px
  with the brand hidden — a two‑class selector wins by specificity). 🔥 → `navTo('workout')` (highlighted when
  there) · ✍️ → `navTo('exercise')` (the log‑sheet shim until the Exercise page lands) · 🏁 → the feat‑108
  `attachTrackerPress` (a tap confirms, a hold skips). The `#rest-bar` deep‑link was rewired from the legacy
  `switchPanel`+`currentTab` dance to a plain `navTo('workout')`. Covered by `test/workoutshortcuts.spec.mjs`
  (hidden↔shown + the 82→122px height, navigation + highlight, end hides it, rest‑bar deep‑link).
- **Settings split — Profile / Cosmetic / Preferences pages (feat 187):** the next slice of "everything its own
  page." The three leaves stopped opening the all‑in‑one drawer and became **router pages** that each relocate a
  *bucket* of the existing settings‑drawer sections (DOM nodes + their live bindings) into `#trk-main` — the same
  proven trick as the Data Management page (`#drawer-data-wrap`). A `SETTINGS_PAGE_SECS` map routes each `data-sec`
  section to a page: **Profile** = profile + biometrics · **Cosmetic** = theme + branding · **Preferences** =
  language, preferences, workout‑session, metronome, rest‑timer‑cues, live‑dashboard, categories, reference. The
  branding toggle was promoted from a row inside *Preferences* into its own **Branding** section so it lands under
  Cosmetic (themes/branding). `renderSettingsDrawer()`'s tail now calls `_relocateSettingsPage()`, so any toggle whose
  binding re‑renders the drawer (pref pills, theme swatches) refreshes the open page **in place**. The legacy drawer
  still exists for the ⚙️ long‑press + sound‑menu "More" entry points; the Gyms drawer section is intentionally not
  bucketed (gym management lives on the dedicated Gyms page). Covered by `test/settingspages.spec.mjs` (disjoint
  buckets, branding under Cosmetic, in‑place toggle refresh, legacy drawer intact). Data + the remaining drawer
  retire in a later phase.
- **Help page (feat 186):** Settings › Help became its own **router page** (`renderHelpPage`) — the same content as
  the ❓ quick-help overlay, now **searchable + collapsible** (the user asked for "up-to-date, searchable,
  collapsible"). `renderHelp()` gained an optional target id so the page reuses its exact copy verbatim (no
  duplication); `_decorateHelpCollapsible()` then groups each `<h3>` section into a `<details>`, and a sticky search
  box live-filters the sections (auto-expanding matches). The content styles were promoted from `#help-body` to a
  shared `.help-content` class so the overlay and the page render identically. The `set-help` leaf flips from
  `open:()=>openHelp()` to a `render` page; the top-bar ❓ overlay is left unchanged for quick access. Covered by a
  `test/legal.spec.mjs` case (sections present + collapsible, search narrows the visible list).
- **About page (feat 185):** Settings › About became its own **router page** (`renderAboutPage`) instead of a
  collapsible section buried in the settings drawer — the build stamp (`APP_BUILD`), the early-access notice, the
  designer / Claude-Code credit, and the **consolidated disclaimer / trademarks / MIT-licence** block (reusing the
  single `legalDisclaimerHtml()` source, now shown expanded in a card rather than behind a `<details>`). The
  `set-about` leaf flipped from `open:()=>openSettingsDrawer()` to a `render` page — the first slice of the Settings
  "everything its own page" split. `test/legal.spec.mjs` adds a case asserting the page carries the build + the
  disclaimer keys (no-advice / MIT / trademarks).
- **Plan Creator → page (feat 184):** the Workout Plans creator/list/editor moved out of the `#plans-panel`
  slide-in into the **router page `plan-creator`** (Train › Prepare › Plan Creator), retiring the overlay DOM +
  chrome CSS entirely. `renderPlansOverlay()` now hosts its list / editor / revision-history sub-views in `#trk-main`
  whenever `currentPage==='plan-creator'`; the entry points became page adapters — `openPlansOverlay()` resets the
  picker filters and `navTo('plan-creator')`, while `openPlanFull(id)` sets a transient `_plansDeepLink` so the page
  render opens straight to that plan's editor (plain menu / `openPlansOverlay` entries default to the list root via
  `renderPlanCreatorPage`). In-page sub-navigation (Edit · 🕘 History · ← All plans) re-renders within the page via
  the existing direct `renderPlansOverlay()` calls; the top-bar ◀ Back leaves the page. Picking **Use** now
  `navTo('workout')` (lands you on the dashboard with the plan active) instead of closing an overlay; the
  `closePlansOverlay()` shim is a thin `navBack()`. Dashboard deep-links (plan progress line, Plans / Change buttons,
  `#wc-plans-btn`) are unchanged — they flow through the same adapters. `planlist` / `minpct` / `planrevisions` /
  `plandash` specs updated to read `#trk-main` + assert `currentPage==='plan-creator'` instead of the retired
  `#plans-body` / `#plans-panel`.
- **Plan Detail → page (feat 183):** the detailed plan-execution view (feat 145/163/164) moved out of the
  `#plans-panel` overlay into the **router page `plan-detail`** (Train › Execute › Plan Detail). `openPlanExecution`
  now stashes the target plan/session ids and `navTo('plan-detail')`; `renderPlanDetailPage(main)` resolves the
  plan+session (explicit ids → else active) and hosts `renderPlanExecutionView` in `#trk-main` (a friendly empty
  state when there's no execution). The view's Back button is now a page `navBack()`. Every existing entry point
  (rest bar, step bar, session badges, dashboard progress) flows through `openPlanExecution`, so they all open the
  page unchanged. `test/planexec.spec.mjs` updated to assert `currentPage==='plan-detail'` + read `#trk-main`
  instead of the overlay. (feat 181 already turned the container-based screens — Log/History/Trends/Volume/Gyms/
  Body/Achievements — into working pages, so this kicks off the overlay→page conversions.)
- **Top-bar redesign — brand centered/topmost + Back/Forward (feat 182):** phase 2 of the nav rework makes the
  router visible. The **GymTracker315 brand** moved out of the tracker-panel header into a dedicated **centered,
  topmost row** of `#app-topbar` (tap → Home); below it a controls row carries **◀ Back / page-title / ▶ Forward**
  (`topbarBack`/`navForward`, disabled when the history stack is empty), then 🔊 ⚙️ ❓. The gear now routes to the
  Settings menu (`navTo('settings')`). The two-row bar made the topbar taller, so all fixed offsets (panel
  `padding-top`, `#trk-modal` / `#rest-bar` / `#plan-step-bar` positions, and their rest/step-bar combos) were
  refactored onto a single **`--topbar-h`** variable (`calc(var(--topbar-h) + …)`); `body.brand-hidden` both hides
  the brand row and collapses `--topbar-h` to the controls row, so the whole layout shrinks with one knob.
  `updateTopbarChrome()` keeps the title + Back/Forward state fresh each render; `_surfaceTracker()` brings the
  tracker panel forward on page navigations, and `topbarBack()` exits a Reference/Coaching slide-in back to the app.
  The legacy 📈/📚/🧭 panel switcher + 📖 glossary button are **hidden but kept in the DOM** (compat) until
  Reference/Advice become pages — then removed in feat 196; `coaching.spec`/`feedback.spec` now drive panels via
  `goPanel()`. Covered by `test/navtopbar.spec.mjs` (brand topmost+centered, hide collapses the offset, Back/Forward
  enable/disable, title, brand→Home + gear→Settings, hidden switcher + panel-exit Back); `restbaroverlap.spec`
  updated for the new offsets.
- **Page router — keystone of the nav rework (feat 181):** first phase of the total IA rework (drill-down pages +
  back/forward, per the approved plan). Adds a thin router over the existing renderers: a `PAGES` registry (`id →
  {title, emoji, kind:'menu'|'leaf', parent, tab?, render(main) | open()}`) covering the full target tree (Home ›
  Train{Reflect/Execute/Prepare}/Study/Settings), `navTo(id)` with a depth-capped back/forward stack
  (`navBack`/`navForward`, `localStorage gt_page`), and `renderMenu(main, children)` for the drill-down menus. The
  tracker `render()` now routes through `renderCurrentPage()` (dispatch on `currentPage`), but **everything stays
  backward-compatible**: `currentTab` is kept as a mirror, `switchToTab` routes through `navTo`, and a `_navTab`
  guard makes the legacy `currentTab = X; render()` pattern still work — so the 648 existing tests pass unchanged.
  Leaves not yet converted to pages (Exercise, Plan Detail, Reference, Glossary, Settings, …) carry an `open()` that
  calls their existing overlay opener, so the hierarchy is wired end-to-end while screens migrate incrementally
  (feat 182+). No content moved yet; the top bar is unchanged this phase. Every nav button has a unique emoji.
  Covered by `test/router.spec.mjs` (unique-emoji registry, leaf render + currentTab mirror + tab highlight, menu
  drill-down + item click, Back/Forward + parent-fallback + depth cap, legacy-opener leaves, switchToTab/`currentTab`
  compatibility, `gt_page` persistence).
- **Calendar view of the Log (feat 180):** the Log tab gains a **List / Calendar** toggle (`_logView`). The calendar
  (`renderLogCalendar`) draws a month grid (Sun-start) from `_sessionsByDay()`; each day with logged session(s) is
  highlighted and shows a **grade chip** (`sessionGrade`, colour-coded S/A→green … D→grey) or a dot, plus a **×N**
  badge for multiple sessions. **‹ / ›** page months (`_shiftMonth`, year-wrapping), **Today** jumps back to the
  current month, and tapping a workout day expands that day's full session card(s) below the grid (reusing
  `renderSession` + `bindSessionCards`). Today's cell and the selected day are outlined. View state is in-memory
  (`_logView` / `_calYM` / `_calSelDay`); the grade filter stays a List-view concern. Covered by
  `test/logcalendar.spec.mjs` (toggle routing, only-workout-days marked + ×N, day-select expands the cards + hint
  otherwise, month-wrap navigation, controls present).
- **Exercise-picker filters stack with the plan step (feat 179):** picking a plan-step chip in the exercise picker
  used to **override** the mega/sub/equip pills (it showed only the step's exercises and ignored the pills). Now a
  step change **resets** those pills + search to "all" (`resetPickerNormalFilters`) so every one of that step's
  compatible variations shows, and the pills/search then **stack** with (intersect) the step set instead of being
  ignored — letting you narrow *within* a step. The result count reads **"X of Y step-compatible variations shown"**
  while a step is active (`filterVariations` / `renderPickerResults`). Wired at all three step entry points: the
  picker step chip, `openStepPicker` (no longer dashboard-reachable since feat 419), and the post-save auto-advance. Covered by
  `test/planpicker.spec.mjs` (stacking intersection, filter-reset on entry, X-of-Y count).
- **Favorite plans & variations (feat 178):** a ★ toggle on every plan row and every exercise-picker row, backed by
  two synced settings maps (`state.favoritePlans` / `state.favoriteVars`, both in `SETTINGS_KEYS`, defaulted in
  `normalizeState`). Helpers `isFavPlan`/`toggleFavPlan` + `isFavVar`/`toggleFavVar` (+ a shared `favStarHtml`
  button) drive it; the star `stopPropagation`s so tapping it favorites without selecting the row. **Surfacing:**
  the exercise picker gains a **★ pill** (`modalState.pickerFavOnly`) that filters to favorites only, and within
  each family favorites **float to the top**; the plan picker gains a **★ Favorites chip** (`_plansFavOnly`, shown
  with a count when any exist) and favorites sort to the top of each category group. Favorites live in serialized
  state, so they persist locally and ride along cloud sync. Covered by `test/favorites.spec.mjs` (toggle idempotence
  + settings-key membership, normalize backfill, the picker star/float/filter, the plan star/chip/filter, and
  serialized-state persistence).
- **Rest-bar prev → next exercise heads-up (feat 177):** during between-sets rest the global rest bar now shows
  the exercise you just finished **and what's next**. `restBarNextExercise(prevUuid)` resolves the next by priority:
  (1) an exercise already **selected in the log but not started** (a queued pick), else (2) the **next incomplete
  step of the active explicit plan** (skipping the step the prev exercise belongs to), else (3) an **implicit
  pseudo-step** — `implicitNextSuggestion` names the least-trained main split this session (push/pull/lower/core),
  preferring a different split than the one just done, e.g. `Pull (suggested)` — else (4) nothing. The bar's sub-line
  becomes `prev → next` (plan steps tagged `(plan)`); when there's no next it keeps the existing rest-target range
  (the colour zone + countdown still encode target adherence). Inter-exercise rest now reads `prev → selected`
  instead of a bare "between exercises". Covered by `test/restbarnext.spec.mjs` (each tier of the chain, the
  null case, and the rendered `prev → next` bar).
- **Advisory suggested rest between steps (feat 176):** the detailed execution view now interleaves a small
  `💤 suggested rest ~m–m` divider between step cards, scaled by the heavier of the two adjacent steps' loads
  (`suggestedStepRestRange`: heavy 2½–4 min, moderate 1½–2½ min, light ¾–1½ min). It is **purely a guide** — the
  plan tracks no order (steps can be done in any sequence, with off-plan work in between), so unlike the feat-163
  between-exercise rest total, **nothing is ever measured against it**. A single-step plan shows no divider.
  Covered by `test/steprest.spec.mjs` (load scaling, N-1 dividers for N steps, none for a single step).
- **Plan length distribution — 90-min + 3-hour marks (feat 175):** the seed-plan library bunched at 30–60 min with
  a few 2-hour marathons and **nothing at the 90-minute or 3-hour marks**. Added a tranche-5: four **~90 min** plans
  (Full Body Builder, Upper Body Power, Leg Day, Push/Pull — 7 steps × ~5 sets) and three **~3 hour** marathons
  (Full Body Marathon, Leg Annihilation, Upper Body Epic — 10 steps × 6–8 sets), tuned so `estimatePlanMinutes`
  lands exactly on 90 / 180. The 3-hour plans carry honest descriptions (advanced, high-volume, run sparingly,
  manage fatigue). New ids append for existing users via the `seededPlanIds` merge. Distribution is now
  30/45/60/**90**/120/**180** min. Covered by `test/plans90180.spec.mjs` (clusters at 90 + 180, every option
  resolves, 3-hour plans fall in the picker's `long` bucket); `test/moreplans.spec.mjs` validates the new options too.
- **Plan authorship + revisions / audit trail (feat 162):** plans were silently auto-saved with no history. Now
  every plan carries an **`author`** (user plans → "You", seeds → "GymTracker315") and a numbered, append-only
  **revision history** (`plan.rev` + `plan.revisions[]`, each `{rev, at, author, note, content}` where `content`
  is a deep snapshot of name/desc/intensity/minPct/steps). The creator gains a **revision bar** — `rev N`, author
  (tap to edit), a dirty/clean badge, and **Commit / Revert / History** buttons. The editor still auto-saves the
  working **draft** (nothing is lost); **Commit** (`commitPlanRevision`) snapshots the draft as the next revision,
  **Revert** (`revertPlanToCommitted`) discards uncommitted edits, and **History** lists every revision (newest
  first) with **Restore-to-draft** (`restorePlanRevision`). Dirtiness is an id-independent content compare
  (`planContentSnapshot` → JSON) so reordering ids never shows a false change; `ensurePlanRevisioned()` backfills a
  baseline in `normalizeState` (idempotent) and the history is capped at 30. **Crucially, an execution is only ever
  compared to runs of the same revision**: `planUseForWorkout` stamps `session.planRev = plan.rev`,
  `findPlanExecutions(planId, excludeId, rev)` filters to that revision (no rev → legacy all-runs behaviour), and the
  detailed execution view judges a past run against `planAtRevision(plan, session.planRev)` — the exact content it
  ran, not a later, arbitrarily-different one (the view shows a `rev N` badge). Covered by
  `test/planrevisions.spec.mjs` (baseline, seed authorship, dirty→commit→clean, revert, restore, planAtRevision,
  same-revision comparison, planRev stamping, the editor bar).
- **Deep plan-execution analytics (feat 163):** the detailed execution view (feat 145) gains a full analytics
  layer from a session's set timestamps (`wTs` = set start, `ts` = set done). `computePlanExecutionDetail(session,
  plan)` (pure — also seeds the feat-164 snapshot) computes: the **actual step sequence** performed (off-plan
  exercises flagged inline), rest spent **within** exercises vs **between** exercises (clamped gap sums), **active**
  (under-tension) time, **% active for completed steps**, per-step **estimated vs actual** time (est uses an
  a-priori `DEFAULT_PER_SET_SEC`; actual is measured active+within), an **ETC drift series** (the projected finish
  recomputed at each completed set, drawn with `sparklineSvg`) plus its **delta from the plan's original estimate**
  (`estimatePlanMinutes`), and an **off-plan summary** (count / sets / active time / names of exercises that matched
  no step). The view renders an analytics panel (ETC + spark, a 4-up time grid, the sequence chips, the off-plan
  line) and a per-step `⏱ est · actual · %active` line; the panel is suppressed when a session has no timing data.
  Covered by `test/planexecdetail.spec.mjs` (exact active/within/between math, %active, est-vs-actual, sequence
  ordering, off-plan totals, ETC delta + series length, render integration, and graceful no-timing degradation).
- **Historized plan execution + end-of-workout recap (feat 164):** the detailed analytics (feat 163) are now
  **snapshotted onto the session** at workout end so a run stays reviewable later even if the plan changes or is
  deleted. `finalizeEndWorkout` calls `finalizePlanExecution(session)`, which judges the run at the revision it ran
  (`planAtRevision(plan, session.planRev)`) and stores `session.planExec = {at, planName, planRev, summary, detail,
  incomplete, skipped}` — where **incomplete** = steps started but left under their min% (`{label, logged, req}`)
  and **skipped** = steps never touched (`planIncompleteSkipped`). The execution view shows a finished-run recap
  banner (⚠ incomplete / ⏭ skipped, or "✓ Every step completed") for any ended session, and the Log session badge
  prefers the stored snapshot (and the run revision) for its `done/total` count and surfaces a `· N skipped` tag.
  The snapshot travels inside the session (so it syncs + exports for free). Covered by
  `test/planexechist.spec.mjs` (snapshot shape + incomplete/skipped classification, end-to-end finalize, the recap
  banner, the all-complete case, the Log badge, and no-recap-while-live).
- **Volume "Split" view (feat 119):** the Volume tab gains a **Split** level (alongside Group / Muscle / Heads) that
  aggregates the week's strength sets by **training split** — the family **mega** category (push / pull / lower /
  core / full). `getWeeklySplitVolume(weekOffset)` mirrors `getWeeklyVolume` but keys by `family.mega`;
  `renderVolumeSplit` draws the per-split bars (sets + %) plus a quick **push:pull** and **upper:lower** balance
  read. Covered by `test/volumesplit.spec.mjs`.
- **Richer Log workout cards (feat 120):** each `renderSession` card now shows a **grade chip** (`sessionGrade` —
  stored `finalScore` or live `computeWorkoutScore`), the **plan** it followed (explicit badge when `planId`, else an
  **inferred split** via `sessionSplitLabel` — push/pull/legs/upper/full-body/mixed from the mega mix, marked
  "implicit"), a **key-deltas** line (`sessionDeltaSummaryHtml`: 🏆 PR count, the biggest non-PR e1RM gainer, and #
  regressions vs each exercise's prior best), and — when the gap to the previous logged workout exceeds **48h** — a
  "🛌 rested N days" banner (`sessionGapTagHtml`). Covered by `test/logcards.spec.mjs`.
- **Picker "touched" familiarity badge (feat 121):** every exercise-picker row shows a discrete familiarity/recency
  chip — **new** if never trained, else **N×** (distinct calendar days you've logged it) colored by recency
  (recent ≤ 14 d / stale ≤ 60 d / old). `buildTouchMap()` does one pass over sessions per picker render
  (varUuid → distinct-day set + last timestamp); `touchBadgeHtml()` renders the chip (full "trained on N days · last
  X ago" in the tooltip). Covered by `test/touched.spec.mjs`.
- **Notes: gym + injury suggestions (feat 122):** the session-notes modal's **Location** field gets a `<datalist>`
  of your saved gyms (`state.gyms`) for quick autocomplete, and the **Injuries / Pain** field autocompletes from a
  curated `COMMON_INJURIES` list as you type. The injuries field is **multi-value** (comma-separated):
  `renderInjurySuggest()` matches the token after the last comma (excluding already-listed entries) and clicking a
  chip appends it + `, ` so you can list several. Covered by `test/notes.spec.mjs`.
- **End-workout confirm → add notes (feat 123):** `finalizeEndWorkout`'s confirm is now a 3-way `choiceDialog` —
  **🏁 End workout / 📝 Add notes, then end / Cancel**. Choosing notes opens the session-notes modal via a new
  `openNotesModal(date, onSaved)` callback; **Save** (relabeled "Save & End Workout") runs the chained `finish()` to
  end the workout, while closing the modal without saving cancels the end (`closeNotesModal` clears `_notesOnSaved`).
  Long-press End / plan-complete "End" still skip straight through (`skipConfirm`). Covered by `test/endnotes.spec.mjs`.
- **Cloud sync — Google Drive (feat 124, plan Phase 3):** automatic cross-device sync that works on the **phone**
  (unlike the desktop-only File-System Auto-Save/Load). A provider-agnostic engine sits behind the feat-95
  last-write-wins merge: a `SyncProvider` only reads/writes **one** canonical state JSON and `applyImport(remote,
  'merge')` reconciles edits/deletes (session `id` + `updatedAt` + tombstones). `saveState()` → `cloudPushTrigger()`
  (1.2 s debounce); boot does a silent `cloudPullNow`. Every push is **read-merge-write** (re-pull + merge before
  upload) so no device clobbers another. The first backend, **Google Drive**, uses the GIS browser token model
  (scope `drive.appdata` — a private per-app folder, light consent), stores one `gymtracker-state.json`, loads the
  Google Identity SDK **dynamically** on connect (keeps the app single-file + the no-external-`<script src>` lint),
  holds the access token **in memory only** (never persisted) and caches the Drive fileId in IndexedDB (`bioIdb*`
  `cloudGoogleFileId`). `state.cloudSync` is **device-local — intentionally NOT in `SETTINGS_KEYS`** so connection
  state never travels cross-device (each device authorizes with its own browser-scoped consent). The public OAuth
  client id lives in `SYNC_CLIENTS.google` (empty until the user does the one-time free Google Cloud setup — see
  README → Cloud Sync; until then the Settings card shows the setup steps instead of a Connect button). The engine
  is provider-pluggable: a custom-endpoint / Dropbox / OneDrive backend can be added by registering another entry in
  `CLOUD_PROVIDERS` with no engine changes. Covered by `test/sync.spec.mjs` (stubbed GIS + routed Drive REST:
  connect → find-or-create → push; pull → LWW merge; device-local-by-default).
- **Cloud sync — more backends (feat 125):** three more entries in `CLOUD_PROVIDERS`, no engine change. **Custom
  endpoint** (`kind:'endpoint'`) — the universal/Apple-friendly option: `GET`/`PUT` one JSON to a user-supplied
  URL with an optional bearer token (`state.cloudSync.perProvider.custom`, local only); ships a ~30-line Cloudflare
  Worker template [`tools/sync-worker.js`](tools/sync-worker.js). **Dropbox** + **OneDrive** (`kind:'oauth'`) share
  a hand-rolled **OAuth 2.0 PKCE redirect** flow (no SDK, no client secret): `cloudOAuthBegin` stashes a PKCE
  verifier + redirects to consent; on return the app boots with `?code=…`, `cloudOAuthHandleRedirect` exchanges it
  (`cloudOAuthExchange`) and finishes via the shared `cloudFinishConnect`. Access tokens stay in memory
  (`_cloudOAuthTokens`); **refresh tokens** persist in IndexedDB (`bioIdb*` `cloud_<provider>_rt`) so a reload
  re-syncs silently (`cloudOAuthToken` → `cloudOAuthForceRefresh` on expiry/401). Dropbox uses the content API
  (App-folder, `/gymtracker-state.json`); OneDrive uses Graph `special/approot` (personal accounts only —
  `Files.ReadWrite.AppFolder`). `cloudConnect` returns early when a provider's `connect()` reports `'redirecting'`.
  The Settings card became a provider picker (`cloudSyncCardHtml`) listing every backend + custom URL/token inputs +
  a Setup-help disclosure. iCloud stays out of scope (needs a paid Apple Developer account + CloudKit). Covered by
  `test/sync.spec.mjs` (PKCE digest; custom connect/push/pull with bearer auth; simulated Dropbox+OneDrive
  redirect-return → token exchange → push; registry + multi-provider picker render).
- **Two-hour seed plans (feat 126):** four high-volume `SEED_PLANS` for longer sessions — **Full Body Blast**,
  **Leg Marathon**, **Chest & Back**, and **Shoulders & Arms** (all "(2h)") — each tuned to ~45 sets across
  10–11 steps so `estimatePlanMinutes` (`round((2.5·sets + steps)/15)·15`) reports **~120 min**. They use only
  existing movement families (`_mvOpt` ids), so they inherit gym-feasibility, picker matching and progress
  tracking for free, and auto-append for existing users via the `seededPlanIds` merge in `normalizeState`.
  Covered by `test/app.spec.mjs` (present + 120-min estimate + every step references a real family).

---

## 2. State & storage

- `STORAGE_KEY = overload_tracker_v2` — the full `state` object (JSON).
- `PENDING_KEY = overload_tracker_pending_v2` — in‑progress log entry (incl. cardio / superset drafts).
- `LOG_KEY = overload_tracker_log_v1` — **separate** activity/error log; kept out of the data JSON.
- `SETTINGS_KEYS` — keys preserved on *merge* import / replaced on *overwrite* import.
- `normalizeState()` backfills nested defaults so older saved state stays valid.

### `state` shape (high level)
```
{
  unit, theme, maxWeightLb, alwaysConfirm, tipsMode, tipsExpanded,
  autoSave{}, autoLoad{}, workoutControls{ autoEndMinutes, showLiveScoreAfterMin, paceAnalysisStartMin },
  profile{ name, dob, heightCm, gender },                  // feat 34
  dashboard{ stats, timeline, liveScore, pace, physique },  // feat 33
  longPressConfirm{ enabled, ms },                          // feat 32
  bodyComp[], bodyCompUnit,                                 // feat 24
  muscleWeights|null, muscleWeightPreset,                   // feat 10/11
  hiddenVars{}, hiddenMovements{},                          // feat 23
  hiddenCategories{},                                       // feat 8  (cardio/mobility/recovery)
  cardioGoals{ weeklyMinutes, weeklyDistance, weeklySessions, distanceUnit }, // feat 7
  customVariations[],                                       // feat 16
  gyms[], activeGymId,                                      // feat 36/37/38/44/46
  glossaryHighlight,                                        // feat 31
  sessions[]
}
// session: { date, exercises[], endedAt?, endReason?, finalScore?, hr?:{avg,max,calories}, notes? }   (hr = feat 25)
// exercise: { varUuid, subUuid, sets:[{w,r,wTs?,ts}], supersetId?, cardio?:{elapsedMin,distance,distanceUnit,steps,power,calories,setting,effort,temp,weather,notes,ts} }
//   set timing (feat 51): wTs = set START (weight entered); ts = set DONE (reps entered). Old sets have ts only.
```

---

## 3. Feature catalog (as built)

### Data, backup & import/export — DONE
Export/import JSON (merge vs overwrite); auto‑save / auto‑load to file or folder with
deletion policies (Chromium); settings inside the JSON; CSV export of the reference.

**Workout export (50):** export a single workout (the `⤴` button on any session card) or a date
range (Settings → Data → *Export Workout / Range…*) as a **themed portrait image** and as **plain
text**. Scope presets: single workout · this week · this month · last 30 days · all‑time · custom
from/to (`selectSessionsForExport`). The image is drawn with the **Canvas 2D API** (zero‑deps — no
html2canvas / SVG `<foreignObject>`, which taints the canvas on iOS Safari): a header band in the
active theme's `--accent` (header text auto‑contrasted via `pickContrast`), a 2×3 stat grid
(duration · volume · sets · score · HR · calories), then the exercise list with top sets; height is
computed before sizing and scaled by `devicePixelRatio` for crisp output. Delivery shares one
`downloadBlob` helper (the JSON/CSV/log exporters were refactored onto it) plus `copyText`
(Clipboard API + `<textarea>`/`execCommand` fallback) and `shareExport` (Web Share with the PNG as a
`File` where `navigator.canShare({files})`). `buildWorkoutText()` produces clean, Strava‑ready text.

### Profile & preferences — DONE
- **Profile (34):** name, DOB→age, height, gender → BMI / relative‑strength context.
- **Hold‑to‑confirm (32):** press‑and‑hold replaces yes/no popups on destructive buttons.
- **Highlight → glossary (31):** select & hold text 5s to open the matching entry.

### Themes (22, 47) — DONE
**43 themes in 10 categories** — Classic, Grimdark, Animanga, Neon, Elemental, Mono, Gemstone, **Coffee, Bloom, Dusk**
— with oblique thematic names. The 5 original themes use CSS `[data-theme]` blocks; the rest are
**palette‑driven** via `mkTheme()` → CSS custom properties applied inline by `applyTheme()`.

### Workout session dashboard — DONE
Start/End (12) with confirmation (13); auto‑start/auto‑end; workout score vs prior sessions;
live chunky estimate (14); pace algorithm (28); a remaining‑exercises suggester (55, superseding balanced‑physique 15); per‑element
visibility toggles (33). **Forerunner stats (25):** manual avg HR / max HR / calories attached to
any session via an inline ❤️ editor on the session card.

### Smart rest timer & set lifecycle (51) — DONE
A set now **starts when its weight is entered** (`wTs`) and is **done when reps are entered** (`ts`); the reps
field stays locked until a weight is present (`isSetOpen`). Only **one open set** is allowed at a time, and an
open set left without reps for `workoutControls.abandonMinutes` (default 5) is reaped (`reapAbandonedSet`).
**Add Set:** single‑click adds an empty (or plate‑loader) set, double‑click pre‑fills the previous set's weight
(`addSetRow`); the old clone button is hidden. A global **rest bar** under the top bar — driven by a single 1 s
`restTick`, visible across tabs while a workout is active — shows the live *set‑active* time or the rest since the
last set, colour‑coded against a **recommended range** (`recommendRest`): research‑based bands by exercise nature,
adjusted by previous‑set intensity (overload level / e1RM / reps) and in‑session fatigue, then blended toward the
user's own median rest for that exercise (`medianInterSetRest`) as data accrues — clamped 1 s…10 min. Optional
vibrate / beep fire once per zone transition (settings toggles). The **timeline** draws `wTs→ts` duration bars +
rest gaps (inter‑exercise rest styled distinctly, legacy ticks for un‑timed sets), and the Log tab shows live
**set‑time / rest** analytics (`computeRestStats`) with inter‑exercise rest bucketed separately.

### Rest bar — opaque progress bar in the top bar (56) — DONE
The feat‑51 bar was reworked into a **solid, opaque** strip flush under the emoji top bar (zone colours no longer
use `rgba` whole‑bar tints, so page content never shows through). It now doubles as a **progress bar**: an
absolutely‑positioned `.rest-bar-fill` grows left→right to show how far through the *current* colour zone you are —
how close the next colour change is (`restZoneFill`: `restSec/minSec` in the orange zone,
`(restSec−minSec)/(maxSec−minSec)` in the green zone ⇒ 50 % at mid‑green; 100 % + flash in the red over‑zone, with
the flash now animating the *fill* rather than the whole bar so opacity is preserved). When **not** working out it
stays visible as a **compact 18 px strip** ("`<d>d <h>h since last set`" via `lastExerciseEndedMs`/`formatSinceGap`),
expanding to the 30 px timer while training; `body.rest-bar-on` (78 px) / `body.rest-bar-idle` (66 px) drive the
panel offset. Hidden only when the timer setting is off or no set has been logged yet.

### On-screen numpad for set entry (57) — DONE
An opt-in `workoutControls.onScreenNumpad` (Settings → On-screen numpad) replaces the native mobile keyboard for the
weight/reps set inputs, whose slide-in used to reflow the form ("jump around"). When on, `renderSetsForm` renders the
inputs as `type="text" inputmode="none" readonly` (no keyboard fires) and a tap opens a **fixed bottom-sheet numpad**
(`#trk-numpad`); being `position:fixed` it never reflows the form. Keys (digits · `.` · `±` · `⌫` · Clear · Next ·
Done) are built by the pure **`numpadApplyKey(buf, key, {decimal, sign, maxLen})`** — decimal only for weight and
time/distance reps, `±` for bodyweight "assist" weight, integer reps otherwise. Entry flows through the shared
**`commitSetField(i, f, val)`** (extracted from the native input handler, used by both paths) so `wTs`/`ts` stamping,
the reps-locked-until-weight rule, overload tags and the rest bar behave identically; `updateRowLive` was hoisted to
module scope so both paths can call it. With the option off, native keyboard entry is unchanged (cardio/superset/HR
inputs still use it).

### Set-form button rework + opt-in prefill (58) — DONE
The set-action buttons now live on one row — the modal footer is **Save · Add · Copy · Clear · Close** (the old hidden
Clone is gone; the body "+ Add Set" row and the "LAST: …" quick-fill row are removed). The footer `Add`/`Copy` are
sets-only (`renderModal` hides `#trk-add-set` for the picker/cardio/superset forms, since the footer is shared).
**Add Set** is now single-click = a fresh empty set (or the plate-loader default); the old double-click-for-previous-
weight behaviour is gone. **Copy** (`copyWeightToNextSet`) builds the *next* set's weight only: if the bottom set has a
weight it appends a new set carrying it (≡ the old double-click), else it fills the empty bottom set from the nearest
weighted set above, else from history (`getLastSetForExercise`) — it never copies reps. Auto-prefilling the first set
from the last session is now an **opt-in** `workoutControls.prefillFromHistory` (**default off**); the three
start-an-exercise prefill sites (picker tap, sub-option change, suggestion chip) are gated on it.

### Tracking modes — DONE
`exMode()` classifies a variation as **standard** (weight×reps), **bodyweight** (added load; − =
assist; shows effective load — feat 26), **distance** (carries — feat 27), or **time** (holds — 27).
**Cardio (feat 6)** is a fully separate path: `isCardioVar()` (mega `cardio`) routes the log modal to
`renderCardioForm()`, which captures elapsed time + optional distance/steps/power/setting/calories/
effort(1–5)/temp/weather/notes. Cardio entries store `cardio:{}` with empty `sets`, so they are
**excluded from volume, scoring, trends and progression history** but render with their metrics in
the session/history views.

### Plate loader (41/42) — DONE
For barbell movements (`isBarbellVar`), an optional collapsible loader in the sets form: pick a bar
(default 45 lb / 20 kg + variants), tap plates per side, see the live total, and **“Set as weight”**
fills empty sets and becomes the default weight for newly added sets. Symmetric only; a note explains
asymmetric is reserved for a few obscure lifts.

### Supersets — DONE (two distinct features)
- **Post‑hoc link (39):** a `⇄` button links a logged exercise with the one above it (shared `supersetId`).
- **Obscure real‑time superset (43):** a discrete “⇄ Superset two exercises” entry in the picker lets you
  pick exercise A then B, then add sets of **either** in any order; saved as two `supersetId`‑linked entries.
  Changing the chosen exercise discards the in‑progress superset, and a normal in‑progress set cannot be
  converted into a superset (you start superset mode fresh from the picker).

### Volume & muscle analysis — DONE
Body‑part, **per‑muscle (9)** and **per‑head (29)** views from a muscle model + per‑family contribution
map; adjustable **weightings (10)** scaling MEV/MAV/MRV targets with **cited sources** and revert‑to‑default;
imbalance **presets (11)**; over/under‑doing sort. **Cardio goals & adherence (7):** a card on the Volume
tab sets weekly minutes/distance/sessions goals and shows this‑period adherence bars (hidden when cardio
category is hidden).

### Session analytics (52) — DONE
A **Sessions** sub‑tab in Trends (`renderSessionTrends`) gives a light, *informational* read on training
habits — explicitly not progression. From `sessionTrendData()` (per‑session size/length/time, duration via
`endedAt` else last‑set time): summary tiles (avg length / sets / volume / typical start), sparklines for
per‑session **volume** and **duration** (`trendSparkSVG`), and bar charts (`trendBarsSVG`) for **time of day**
(6 buckets), **day of week**, and **workouts per week** (last 10). Reuses `computeSessionStats`/`lastSetTs`/
`startOfWeek`; charts are theme‑coloured via CSS vars.

### Categories visibility (8) — DONE
Settings → Categories hides **cardio / mobility / recovery** entirely: `categoryHidden()` removes them from
the picker (via `varVisibleInPicker`) and suppresses their features (e.g. cardio goals).

### Body composition (24) — DONE
`Body` tab: manual Garmin Index S2‑style entry (weight, body‑fat %, muscle/bone mass, water %), kg‑canonical,
displayed in lb/kg; BMI from latest weight + profile height; history with deltas.

### Reference, variations & glossary — DONE
Hide flags + reset (23); custom variations (16, manual‑flagged, removable only if unlogged, basis selectable);
built‑in extras (17/18 — Roc‑It dip/leg press/leg extension/leg curl/abdominal & oblique crunch, Life Fitness
torso rotation, hack‑squat foot positions, sissy hack squat); same‑stimulus alternatives with cues (19);
top‑bar glossary (20) & help (21); bodybuilder/lore entries (40) in a `Lore` category — **with no personal
lifespans (feat 45)**; **anatomy chart (30)** as a clickable left pane, bidirectionally cross‑linked to entries.

### Gyms (36/37/38/44/46) — DONE
Gym management is its **own tab (46)**. Define gyms by available equipment, build **from a template**,
select the **active** gym (overrides hide flags / force‑shows specific exercises), pin **GPS** (manual,
“pin here”, or **paste a Google Maps link / lat,lng — feat 44** via `parseMapsLatLng`), and a Maps **search**
link. Workout start pings location to auto‑select the nearest saved gym (≤2 km).

### Activity & error log (35) — DONE
Ring‑buffer event log in its own storage key; global error capture; in‑drawer viewer; export to `.txt`.

### UI chrome & build stamp (53) — DONE
The top app bar is **emoji‑only** (📈 / 📚 panel tabs · 📖 / ⚙️ / ❓ actions) to save width on mobile — no
wordmark, height stays 48px (so the rest‑bar/panel/picker offsets are untouched). The build identity is a
**single `APP_BUILD` constant** shown discreetly at the foot of the **Help** panel (not the top bar); a tracked
**`.githooks/pre-commit`** hook (`stamp-build.js`) rewrites it to `build <commit#> · <YYYY‑MM‑DD HH:MM>` on
every commit, so it never goes stale. The auto‑save status badge is a self‑contained fixed pill (decoupled
from the old top‑bar `#app-ts` anchor).

### Per‑exercise notes (54) — DONE
The log‑sets header (`.selected-exercise`) carries a **custom note that sticks to the exercise** —
add / edit / view / clear inline, persisted globally and re‑shown every time that exercise is logged (the
Strong/Hevy convention), independent of any session. Stored as `state.exerciseNotes[varUuid] = {text, updatedAt}`
keyed by **variation** (so the note is stable across grip/sub‑option changes); `getExerciseNote`/`setExerciseNote`
read/write it and `normalizeState` defaults the map. The header shows "📝 …note… · edit" when set and
"＋ Add note" when empty; an inline textarea (Save / Cancel / Clear) drives it, toggled by
`modalState.exNoteEditing` + a `renderModal()` re‑render, and reset on every modal open / exercise switch.

### Remaining‑exercises evaluation (55) — DONE
The live "what's left to round out this session" card (upgrades the feat‑15 balance card, same `dashboard.physique`
toggle). `computeRemainingWork(session)` finds the dominant mega and the still‑light **bodyparts** via `getBP()`
(the clean per‑exercise bodypart — `push`→chest/shoulders/triceps, `pull`→back/biceps, `lower`→quads/hams/glutes/calves,
`core`), then suggests one specific, currently‑visible exercise per missing area (excluding what's already done,
preferring the user's most‑used). Suggestions render as **tappable chips** — `startExerciseFromSuggestion(varUuid)`
opens the log modal preset to that exercise. Recomputed on every submit (it lives in `renderLog`). This also fixes a
latent feat‑15 bug: the old card tallied `family.sub` against keys (`triceps`/`biceps`/`core`) that are never a `sub`,
so those areas always read "light". The **projected grade** (Live score estimate) already reevaluated per submit and
is unchanged.

### Deferred — ONHOLD
- **#49** — Make the anatomy chart toggle to externally‑attached, more richly detailed charts and ensure the
  glossary covers everything on them. (Requires source charts that aren't provided; the built‑in stylized
  chart + comprehensive anatomy glossary ship today.)
- **#50‑Strava** — push the workout summary into the Strava activity the Garmin Forerunner
  auto‑generates (match by overlapping time window, then `PUT /activities/{id}` description). Deferred:
  Strava's API only exposes the activity *description/name* (no structured sets), and OAuth needs a
  server‑side secret + token refresh — so it requires a small backend (the same one the multi‑device
  sync question is parked on; a serverless worker would cover both). The text export is already
  Strava‑ready, so this becomes "authenticate + match + PUT" once a backend exists.

---

## 4. Notable design decisions
- **Palette‑driven theming** keeps each new theme to a single data entry, no per‑theme CSS.
- **Runtime injection over editing giant literals** for custom + built‑in‑extra variations.
- **Single picker‑visibility source of truth** (`varVisibleInPicker`) composes category‑hide, gym rules,
  hide flags and custom flags; gym force‑show wins for specific exercises.
- **Cardio is data‑shaped to opt out of strength math**: empty `sets` means every volume/score/trend
  function ignores it automatically; a guard in History skips zero‑set entries.
- **Separate log storage** so JSON export/import stays clean.
- **Two-layer test suite** (see §6): a zero-dependency static check (parses every inline `<script>`, lints,
  verifies the build stamp + Python helpers) plus a Playwright behavioral suite that boots the real file in
  headless Chromium and asserts the pure helpers + a clean boot. GitHub Actions runs both on every push/PR.

## 5. Known limitations
- Per‑muscle distribution is directional (explicit map for major lifts, even split otherwise), not lab‑accurate.
- The anatomy chart is a stylized schematic (see ONHOLD #49 for the richer‑chart follow‑up).
- Auto‑save/load and GPS need Chromium / geolocation permission; file handles reset on reload.
- Editing one of several cardio bouts of the *same* machine in a single session targets the first match.
- `parseMapsLatLng` reads coordinates from common Google Maps URL forms or a plain `lat,lng`; it does not call any Maps API.
- Rest analytics & the recommended‑rest blend only populate from sessions logged **after** feat 51 shipped (older sets lack the `wTs` start timestamp); they fall back to heuristics until then.
- The build stamp auto‑updates via a git pre‑commit hook; enable it once per clone with `git config core.hooksPath .githooks` (Node must be on PATH). Each commit therefore touches `gym-tracker.html` with the refreshed stamp.
- Exercise notes are **global per variation** — the same note shows for every grip/sub‑option and in every session; they are intentionally not repeated on per‑session history rows or in the image/text export (easy follow‑ups).
- The remaining‑exercises suggester uses the coarse `getBP` bodypart map (compound lower lifts count as quads; only the four strength megas are covered) and surfaces one suggestion per missing area — a nudge to round out balance, not a full program.

## 6. Testing & CI
The app is one ~1.4 MB self‑contained file, so the test tooling lives alongside it (`package.json`, `test/`,
`playwright.config.mjs`, `.github/workflows/ci.yml`) and never touches the shipped HTML. Two layers:

**Layer 1 — static checks (`npm run check`, zero dependencies, ~1 s).** `test/check.mjs` extracts every inline
`<script>` block and parses each with `vm.Script` (this is what catches a stray token that would otherwise break
the whole script at load — the exact failure mode that has bitten this repo). It also lints for native
`confirm/alert/prompt` calls (the themed dialogs replaced them), `debugger` statements and external `<script src>`
(the file must stay single‑file); checks `APP_BUILD` is well‑formed; greps that the critical functions are still
defined; and `py_compile`s the three `tools/*.py` helpers. Wired into the pre‑commit hook so a parse break can't be
committed (bypass with `git commit --no-verify`).

**Layer 2 — behavioral suite (`npm test`, Playwright + headless Chromium).** `test/app.spec.mjs` serves the file
over `http://127.0.0.1` (a tiny zero‑dep server, `test/serve.mjs`) and, in an isolated context per test, asserts:
the app boots with **no console/page errors** and renders its shell; the critical globals are exposed; and the pure
helpers compute correctly — `estimated1RM` (Epley), `kgToLb`/`lbToKg` round‑trip, `parseMediaUrl`
(YouTube/TikTok/Instagram id extraction + junk rejection), `estimatePlanMinutes`/`intensityDots`, `autoLoadSupported`,
`normalizeState` → `saveState` sync defaults, and a silent `importStravaActivities` merge. `npm test` runs the static
checks first (`pretest`).

**CI.** `.github/workflows/ci.yml` runs both layers on every push to `main`/`dev` and on PRs (Ubuntu, Node 20 +
Python 3, `npm ci`, then `playwright install chromium`), uploading the Playwright report as an artifact.

> The behavioral suite paid for itself on day one: its clean‑boot assertion caught a real shipped bug — the feat‑72
> HR auto‑reconnect call in the INIT block ran *above* the `let _hrConnected` declaration, so it threw a
> temporal‑dead‑zone rejection on every load and **auto‑reconnect never actually ran**. Fixed by deferring the call
> one tick (`setTimeout(hrTryReconnect, 0)`) so it fires after the script finishes initializing.
- **The heavier card shows the most impressive heavier set (feat 563):** `getNeighborBaselines` picks, among
  weights above the one typed, the best-at-weight set with the highest e1RM (`w·(1+r/30)`), with ties going to the
  closer weight. Trying 195 with 10 @ 200 and 11 @ 205 logged shows 11 @ 205. ▼ Lighter is still the nearest weight.
- **Squash and retype in Fix weights (feat 564):** `setVariationWeightsWhere(uuid, pred, to, apply)` sets every
  logged weight matching `pred` to `to`, across all of the variation's history, and re-stamps `updatedAt` so sync
  carries the change. The 🛠 Fix weights sheet has two uses for it: **⤵ Squash** (every set over X becomes X, with
  X prefilled from the exercise's ⚖️ max when one is set) and **✏️ Retype** (every set at A becomes B, e.g.
  296 → 295). Both preview the count and ask for confirmation.
- **Projected rows for the missing weights (feat 565):** `exWeightGaps(R, uuid)` runs when 4 or more weights are
  logged and every one sits on a clear step (each gap is a multiple of the smallest). It then adds a projected row
  for each missing rung, and for the rungs above up to the ⚖️ max. The row shows the reps the projection e1RM
  (`R.cap`) predicts there (`~e1RM×reps`, dated "projected") and its PR odds, in italic and dimmed. It adds at most
  40 rows. "Hide projected weights" is kept per exercise in `state.wtHideProj`, since some stacks don't go up in
  even steps.
- **Sleep analysis (feat 566):** this gives the wearable log from the Garmin cowork channel the analysis a sleep app
  would. `normRecoveryFields` now also keeps `SLEEP_DETAIL`: stage minutes (deep / REM / light / awake), naps, sleep
  need (any `…Sec` alias is converted), and `bedtime` / `wakeTime` as the local wall clock "HH:MM"
  (`_sleepClock` accepts "23:40", "11:40 PM" or a local ISO time).
  - **`sleepAnalysis()`** covers the last 30 nights, each dated by its wake-up morning:
    - 7- and 30-night averages, and sleep debt over 7 days against your need (the median `sleepNeedMin`, otherwise 8 h);
    - bed and wake spread (measured from noon, so the average works across midnight);
    - weekend "social jet lag" (the shift in sleep midpoint);
    - the stage mix;
    - nights after training against nights after rest days (score, duration, HRV);
    - late workouts (ending after 20:00);
    - workout grades after short nights against full ones.
  - **Findings:** each needs enough nights on both sides, or it says nothing. `sleepFindings` turns them into
    plain sentences, worst first.
  - **The card** (inside 😴 Sleep & Recovery) shows tiles, a 30-night stacked stage chart with a dashed line at
    your need (each bar's `<title>` is its readout), the findings, and the newest agent review.
  - **Cowork:** the Garmin context sends `sleepAnalysis` and `lastSleepReview`. The instructions ask for the stage
    and clock fields, plus an optional weekly `sleepReview` (`{ date, title, summary, patterns[], suggestions[] }`).
    The agent must use the app's own numbers, not recompute them, and send anything that looks medical to a doctor.
    `coworkImportGarmin` validates and clips the review into `state.sleepReviews[date]`, which syncs per entry
    (`SYNC_COLLECTION_KEYS`) and shows in review as "Sleep review".
- **Content-Security-Policy and data inventory (feat 567, house standards 22 and 23):** a CSP meta tag sits
  right after the charset. Scripts and styles may come only from 'self', adervec.github.io and Google sign-in, with
  'unsafe-inline' allowed (the app is one file), and never 'unsafe-eval'. Frames are limited to Google sign-in and
  the YouTube, TikTok and Instagram embeds. `connect-src` and `img-src` stay open to `https:`, because the reader
  types in their own sync server and pastes their own image and GIF links; localhost and 127.0.0.1 over http stay
  allowed for a local sync server. `app-data.json` lists the same keys and databases as `GT_LOCAL_KEYS` and
  `GT_DATABASES` (keep the two in step), and deploy.yml publishes it next to index.html.
- **MTS Iso-Lateral Low Row (feat 568):** added as `PASS6_ROWS` (slot 0x3EA) in the Row family, the third MTS row
  angle next to the Row and High Row. Like those two, its setup type comes from the title rules ("iso-lateral" /
  "mts"), so it opens the same picker.
- **Languages on the house system (feat 569, standard 20), step 1:** the old keyed i18n (feat 61/222/411: `I18N`,
  `LANGUAGES`, `setLang`, `data-i18n*`, `state.lang`, the drawer's own language menu) is gone. `t()` now
  forwards to `appFont.t` (the English is the key), and `t.n()` handles plurals. Static markup uses `data-t` /
  `data-t-attr`, the language is font.js's shared `maker-lang`, and `app-language-ready` triggers a redraw. The old
  translations were moved, keyed by their English, into `locales/<lang>.json`. Russian, Japanese and Korean
  were dropped because they aren't house languages. Dynamic labels (page titles, girths) are listed in
  `// i18n-keys:` comments.
  **English safety:** `tools/en-snapshot.mjs` renders 51 screens in English with seeded data and a pinned clock.
  Each translation step must leave its output identical (`--diff`), apart from changes made on purpose.
  The loop for later steps: wrap one screen's strings, run en-snapshot `--diff`, `i18n.mjs extract / todo`, translate, `merge`, `check`.
  **Step 2 (feat 569):** Settings. `tools/i18n-wrap.mjs <from> <to>` wraps template-literal text, title, aria-label and
  placeholder in `t()`, using a small JS scanner so code, strings and regexes are never touched. A sentence with
  inline markup becomes one phrase with its tags (never split into pieces), and section titles get a fixed
  `data-sec-id`. Left for a hand edit: text with `&entities;`, links, or `${…}` inside. Translations are done by
  sub-agents, four languages each, filling `locales/_todo`.
  **Step 3 (feat 569):** the rest of the template text in every script, plus plain `toast('…')` / `confirmDialog('…')`
  messages and dialog option labels (`i18n-wrap.mjs --calls`). 1,202 phrases × 16 languages.
  **Shadowing guard:** a block with its own variable named `t` would call that instead of the translator and throw
  (it happened once, in the Split Planner; the snapshot caught it). The tool now scans braces and parameters, marks
  every block where `t` is used as a variable, and never wraps inside one. `--check` proves it for existing calls,
  and `test/i18n.spec.mjs` runs that check on every script. Voice commands stay English (the recognizer is `en-US`).
  **Step 4 (feat 569):** static page markup (`data-t` / `data-t-attr`, only on elements the app never rewrites:
  font.js replaces a tagged element's whole content), text with values in it (`--interp`: `>Age ${x} · used<` becomes one
  phrase `'Age {x} · used'` with params), and messages built in code (`--calls`: a `+` chain or template in
  `toast(…)`, dialog options, `.textContent =` becomes one phrase). 1,438 phrases × 16 languages. Left in English on
  purpose, for hand rewrites: phrases glued from pieces (plural suffixes, values carrying their own English),
  sentences with links, text inside nested templates, and anything inside a block that uses `t` as a variable.
  Data fields (`plan.title = …`) are never wrapped, so no translated text is stored in state.
  **Step 5 (feat 569):** plural endings (`session${n === 1 ? '' : 's'}`) become `t.n('… session', '… sessions', n, …)`,
  only for the `=== 1` / `!== 1` shapes, which are exactly the English rule of `t.n`. Whole-sentence mode now keeps
  inline tags with attributes (links, styled spans). `tools/i18n-scope-check.mjs` uses Babel (the copy inside
  Playwright, nothing installed) to prove every translator call resolves to the global function; the test suite runs
  it. `tools/i18n-unshadow.mjs` renames a local variable named `t` (declaration and every reference, from Babel's
  binding), which unblocked the last 49 phrases. The heuristic guard in `i18n-wrap` now marks only declarations
  and parameters. 1,542 phrases × 16 languages.
  **Step 6 (feat 569):** optional clauses (`${done ? ' · done ✓' : ''}`) and word choices (`cond ? 'projected' : 'so far'`)
  become phrases of their own, wrapped inside the value, with the main phrase keeping one placeholder. A nested
  template rides along as a value. Dates and numbers: `uiLocale()` gives every `toLocale…String` the chosen
  language's locale and returns `undefined` in English (the device's own format, as before). `fmtDate` / `fmtAgo`
  words are translated. The standards check's "5 hard-coded locale" warning is the speech voice (`u.lang = 'en-US'`),
  which is right because spoken cues are English text. 1,637 phrases × 16 languages.
  **Step 7 (feat 569):** a stat line joined by " · " ("3 exercises · 9 sets · 2 sessions") is converted part by part
  when it cannot be one phrase; a plural may carry an optional clause; a unit glued to a value ("{x}m", "{w}kg",
  from a fixed list) is allowed, a word suffix ("{label}ly") is not. 1,655 phrases × 16 languages.
  **Known limits:** English is the key, so one English word with two meanings shares one translation ("more" as a
  button label and in "2 more sessions than…"). About 96 composite lines and about 190 short labels beside a value
  are still English; they need their code rewritten by hand, not wrapped.
  **Step 8 (feat 569):** relative times are plural phrases, one helper per unit (`agoDays`, `agoMin`, `agoHr`, `agoD`,
  `agoWk`, `agoMo`, `agoYr`), with the number passed as `{count}` so English prints it raw. `fmtDate` now says
  "1 day ago" (was "1 days ago"), the one deliberate English change of the whole translation work.
- **Plan editor fixes (feat 571):** three bugs, one cause each.
  - *Backwards typing:* the step picker's exercise search redrew itself per keystroke and refocused with the caret
    at 0. It now restores the caret.
  - *Reset while typing:* every `render()` (after a sync, a save, a timer) ran `renderPlanCreatorPage`, which
    treated it as a fresh visit and went back to the list. `renderCurrentPage` now sets `_pageIsEntry` (true only
    when navigated to), and the plan page resets only then. `renderPlansOverlay` keeps the focused field and caret
    across a redraw, and name / description / step note save on `input`, not only on `change`.
  - *Sync overwrote the draft:* `planNewer` compared only the last COMMIT time, and a tie went to the incoming copy.
    Edits now stamp `plan.draftAt`, and `planDraftTs` (newest of commit and draft) decides at the same revision.
  - Layout: `.plan-editor` is one 760px column, step buttons are centred 32px squares, and a step's sets / min done /
    load share one row.
- **Fix weights, one fix at a time (feat 572):** the sheet has a three-way choice (`data-fixw-mode` = mult / squash /
  change), shows only that fix's fields, previews the effect and has ONE apply button whose label names the action;
  it is disabled until a fix is chosen. Holds have no All-weights table (feat 517), so they get their own
  `#trk-fixw-open` button.
- **Heavier card (feat 573):** of all heavier weights, the set with the most reps; a tie goes to the heavier weight.
- **Plan requests (feat 574):** channel `planreq` (dir `plan-request`, reply `plan-request-output`). The request is
  `state.planRequests` (`{ id, q, status, planIds, note }`), written on the Plans page. The reply is
  `{ plans: [{ requestId, name, desc, intensity, steps }], notes: [{ requestId, note }] }`. `coworkImportPlanRequest`
  accepts a plan only for an OPEN request (at most 8 each), validates it with `validateImportedPlan`, and stores it
  with `source: 'cowork-request'` (never `'daily'`, so the daily pruning cannot remove it). Notes are clipped and
  shown as text. It goes through the same review gate as every channel.
  **Plan of the Day:** the instruction "if plans are routinely not done, make them easier to start" made each skipped
  plan weaker; it now says a skipped plan is not a sign of fatigue. `podOptions.effort` (easy / normal / hard,
  default normal) is new, and readiness chooses what to train, not how hard.
- **Hand-written weight list (feat 575):** `state.wtRungs[varUuid]` is the list of weights an exercise can be set to.
  When present, `exWeightGaps` projects exactly the listed weights that have no logged set (no even-step test, no
  40-row cap); empty goes back to the automatic ladder. Edited from the All-weights sheet (`data-wt-rungs`).
- **All-weights chart: switches and a carousel (feat 576):** every legend entry is a button that hides or shows its
  line (`_wtHidden`, kept while the app is open; the last line in a plot stays on, and the y-axis rescales to what is
  shown). The second plot is a carousel (`WT_SLIDES`, `_wtSlide`): PR odds, reps (most ever vs last time), days
  (since the record vs since the last set at that weight). Arrows, dots and a sideways swipe turn it; the readout
  lists the e1RM lines plus the current slide's. Legend and carousel clicks redraw in place and keep the selection.
- **What the coach says, routed (feat 577, phases 1 and 2 of the voice work):** every spoken line is an entry in
  `COACH_EVENTS` (`id`, group, `pri` 0 timing / 1 information / 2 flavour, a sample) and goes through
  `coachSay(id, text)` / `coachAllow(id, text)`. In order it checks: the event's switch (older lines map onto the
  setting they always had via `get` / `set`; new ones live in `state.coachTalk.ev`), its frequency (always / half /
  one in four), the mute (`coachMute`, runtime only: 10 minutes or this workout), the talk budget
  (`minGap`, `perMin`; a line over budget is dropped, never queued; `pri` 0 is exempt) and "not the line just said".
  A finished set is ONE utterance (record, then set-done, then a plan milestone): separate calls cut each other off.
  New events, all off by default: `record.new`, `record.progress`, `target.open`, `plan.half`, `plan.last`.
  Presets set the switches and the budget; no preset is applied by default, so nothing changes until the user acts.
  UI: `coachTalkHtml()` at the top of Settings > Coach Voice, and a mute row in the sound menu.
  Speech stays English (`u.lang = 'en-US'`): the phrases are English text.
- **Clips for any line, several per moment, recording (feat 578, phase 3 of the voice work):** a moment's clips are
  keyed `<slot>`, `<slot>#2` … `<slot>#5` in the same `gymtracker-sounds` store (no schema change: the first clip
  keeps the old key, so saved clips still play). `playCustomClip(slot)` plays the next in turn; a full key plays that
  one. Each record carries `vol` (0.1 to 1, default 1). A coach line's clips live under `ev:<event id>` and its
  `state.coachTalk.ev[id].snd` is `voice` (default), `clip` or `both`; `coachDeliver()` plays the clip and, for
  `both`, speaks after it ends. "Clip" with no clip saved still speaks, so a line never goes silent by accident.
  `recordClip()` uses MediaRecorder (8 s cap, the microphone is released on stop) and hands the take to the same
  trim editor as an upload. Clips stay on the device; they are not synced.
- **Strava cardio: its name and a rough outline of the route (feat 579):** `normStravaActivity` keeps `distance`
  (it was dropped before, so imported cardio had none) and `route`, built by `stravaRoute()` from
  `summary_polyline` / `map.summary_polyline` / `latlng`. A route is a SHAPE only: at most 64 points as a flat list
  of whole numbers 0..100 (longitude scaled by cos(latitude), the longer side filling the box). No coordinates are
  stored or synced. `cleanRoute()` validates it wherever it is read, since it arrives in a cowork reply. Both fields
  are set only when given, so a later sync without the map keeps the outline. The cardio entry carries `name` and
  `route`; `stravaBackfillCardio()` fills them on sessions imported earlier. History shows the name as the title
  (the sport moves to the line below) and `routeSvg()` in place of the runner. The channel instructions ask for the map.
- **Weight list editor (feat 580):** the comma-separated prompt of feat 575 is replaced by `openWeightListEditor(start, logged, onSave)`:
  a chip per weight (tap removes it; logged weights are outlined), an Add box that takes one or several, and
  from / to / step (`weightRun`, 120 at most). Nothing is saved until Save; "Work the list out for me" saves an
  empty list, which is the automatic one. Storage is unchanged (`state.wtRungs`).
- **Your own words for a coach line (feat 581):** an event with fixed wording carries `tpl` (and sample `vars`);
  `coachLine(id, vars)` speaks `state.coachTalk.ev[id].text` when set, else `tpl`, filling `{set}` and dropping unknown
  placeholders. `cleanCoachText` (no control characters or angle brackets, 120 characters) runs on save AND on read,
  since the text syncs. Composed lines (set start / done, counts, tips) have no `tpl` and are not editable: the
  persona engine writes those. Edited in the sheet behind the row's pencil, saved as typed without a redraw.
- **The Iron Hexagon (feat 582):** six seed plans (`seed-hex-*`) written as ONE split: Push, Pull, Legs (quads), Chest & Back,
  Shoulders & Arms, Legs (hips and hamstrings). Each is 15 steps and 54 sets, which the estimate turns into 150 minutes.
  The rule that makes them fit: a day leads with what its twin does not (flat bench / incline, pull-ups / rows, light / heavy
  overhead, squat / deadlift), hip adduction is on both leg days, both core steps offer dynamic abs, obliques or a hold, and
  no lower-back work sits the day before a leg day. A themed split may now carry `plans: [ids]`; `buildRecommendedSplit`
  takes them as `planIds` and uses each one for its day (a deleted plan falls back to the normal pick).
- **Plan view lists by allocation (feat 583):** `_allocSetsToSteps` also returns `by[step][unit]`, and the execution view lists
  an exercise only under the steps its sets were counted toward. The counting itself is unchanged.
- **One-limb versions fold under their exercise (feat 584):** `LIMB_VERSIONS` pairs a single-arm / single-leg variation with
  the two-limb variation it belongs to ('family/variationId', same family). It is a LINK, not a conversion: the one-limb
  version keeps its uuid, so history, records, notes, reference text and plan steps are untouched and no saved workout
  is rewritten (a true sub-option would lose the reference text and plan matching, which is why feat 462 retired the
  options that duplicated a variation). The browse list drops a version only when its parent is in the same list
  (`foldLimbVersions`; a search, the favourites filter and a plan step's list show everything), and the sheet shows a
  Version row (`limbRowHtml`) that switches exercise through `startExerciseFromSuggestion`. `varVisibleInPicker` is NOT
  changed: plan options and suggestions still see every version. To add a pair, add a row; pairs that do not resolve are
  skipped and `limbversions.spec` fails on a dangling one.
- **Home Arsenal (feat 585):** five seed plans (`seed-home-push / -pull / -lower / -upper / -full`) for small home equipment,
  13 steps and 43 sets each (120 minutes by the estimate). Every option is a specific variation (`_vrOpt`), two to four per
  step, so nothing needing a rack, cable stack or pull-up bar can match. Order: heavy compounds, then the small tools, then
  grip / neck and core. The weighted vest has no catalogue entries, so the notes call for it. A plan's category follows the
  FIRST option of each step, which is why the Full Body plan leads its mixed steps with a main-muscle exercise.
- **Voice dials (feat 586):** `state.sound.voiceVol` (0.1 to 1, a share of the master volume) and `state.coachTune[personaId]`
  = `{ rate, pitch }` multipliers on that persona's built-in profile (0.6 to 1.6, 0.5 to 1.5; 1 = as designed, and a
  persona at 1 / 1 is not stored). Applied in `coachTuneApply`, called at the end of `coachify` and `coachifyAs`, so every
  spoken line follows; with the defaults an utterance is byte-for-byte what it was.
- **Sound packs (feat 587):** `buildSoundPack()` gathers every clip (base64 WAV, name, volume) and each line's `snd` / `text`
  into `{ kind: 'gymtracker-sound-pack', version: 1, clips, lines }`. `importSoundPack(text)` is an import of outside data:
  size-capped `appFont.parseJSON`, `clipKeyOk` (a known moment or `ev:<known event>`, optional `#2..#5`), a RIFF header,
  a successful decode no longer than a clip, names stripped of markup, and lines applied through `setCoachEvent` (which
  validates). Same-key clips are replaced; nothing else on the device is touched. Clips still do not sync.
- **Pre-push check:** this repo sets `core.hooksPath` to `.githooks` (for the build stamp), which hides the machine-wide hooks. `.githooks/pre-push` hands over to the machine-wide `pre-push` (house standard 26, the leak check) so GymTracker is checked by the same script as every other repo; with no machine-wide hook it runs `../CoworkSyncHub/leak-check.mjs . --no-history` itself.
- **ISO dates (feat 588, house standard 28):** every date or time the reader sees goes through `appFont.fmt`: `.date(d)`,
  `.date(d, 'full')` (with the weekday), `.time(d)`, and `.custom(d, { month, year })` for a month heading (a name, not a
  date). They print ISO (`2026-11-21`, `14:05`) unless the reader picks "Dates: Regional" under the font picker. The app
  log shows `appFont.fmt.iso(d).slice(11, 19)` (time with seconds). Do not call `toLocaleDateString` /
  `toLocaleTimeString` / `new Intl.DateTimeFormat` in the app; the standards check's `iso` column fails on them (the
  inlined font.js is skipped). Note: `appFont.fmt` needs a current font.js; re-embed with `tools/embed-fontjs.mjs`.
- **Cowork through the cloud (feat 589, house standard 3, cowork protocol v5):** the folder method is gone. The I/O layer
  writes and reads `appFont.cloud`: path `a/b.json` is the file `cowork-gymtracker--a--b.json` (`coworkCloudName`), the
  runner (CoworkSyncHub/runner.py) finds the app by `cowork-gymtracker--cowork.json` and answers into each channel's
  `inbox/`. Everything above the I/O is unchanged: channels, envelopes, requestHash, the review gate, undo, the device
  ledger, the schedule and the designated device.
  - **Only what changed is written** (`_coworkWriteFile`): the comparison leaves out the timestamps this run stamped
    (`_coworkRunAt`) and the requestHash they feed, so an unchanged request is never a new request for the runner (each
    new request is a paid AI call). `declared[dir]` moves only when context.json is really rewritten. A tap clears the
    cache and sends everything. Do NOT log on a successful send: the analysis request carries the app log, so a log
    line per send made every send a new request (found while testing).
  - **Replies:** listed once per check, taken in name order, moved to `processed/` and recorded in `applied.json`
    (`cowork-applied` v1, last 500 djb2 hashes, the same list cowork.js keeps), so a reply taken on one device is never
    taken on another. A reply whose hash is in the device ledger or in applied.json is archived without applying.
  - **Sign-in:** a scheduled run uses an existing `appFont.cloud` sign-in; only a tap may show Google's window
    (`coworkCloudReady(tap)`), as cowork.js does. Works on the phone: no `showDirectoryPicker` gate any more.
  - **The runner sends only request files.** The instructions no longer point at `../app-export.json`; the analysis
    channel lists it as a request file instead (`'../app-export.json'` = root-relative in the manifest). The runner's
    AI has no tools, so the Garmin and Strava channels cannot fetch from those services themselves.
  - Settings: the cowork section is no longer nested under the desktop-only AI export folder. app-data.json declares
    `cowork-gymtracker--*` in the drive list. The AI brief export folder (a plain export) stays.
- **The runner's fitness feed (feat 590):** the Garmin and Strava cowork channels are gone (the runner's AI has no tools to
  fetch them). `coworkReadFeed()` runs at the end of every cowork check: it reads `shared-activities.json` and
  `shared-body.json` (owned by the runner, house standard 27; never written here) and skips them when their `updated`
  stamps are unchanged. `feedToActivity` maps an activity to a Strava-list row (`strava:123` -> id `123`, so earlier
  imports never double; `garmin:456` stays as is and `stravaActivityUrl` gives it no link) and validates every field.
  Only ids not already in `state.stravaActivities` are added, because the feed has no name or map and must not replace a
  Strava name or route outline. Strength rows link to logged sessions (`coworkAutoLinkStrava`); other rows become cardio
  only from `coworkLocal.feedSince` (the first read minus 30 days), so a first read never floods History.
  `coworkMergeFeedBody` adds weigh-in days that are missing and fills only EMPTY fields of an existing day (the old
  importer replaced the whole day, losing tape measurements). Not in the feed: sleep, daily recovery, activity names and
  maps (listed in OVERLAPS.md as ideas for the runner). `buildChannelContext` / `buildInstructionsMd` lost their Garmin
  and Strava branches; `coworkImportGarmin` / `coworkImportStrava` stay for file imports and the review-gate tests.
- **Hold the 🎯 tile for another weight (feat 591):** `exPrTargets(…, shuffle)` ranks the free weights by PR odds (`pw`, ties to
  the heavier) and steps through a band: every weight within `VULN_BAND` (15) points of the best, at least the next-best,
  at most `VULN_MAX` (6), wrapping around. Step 0 is the old pick exactly. The step lives in `modalState.vulnShuffle`
  (runtime, keyed by exercise + option, so it resets on another exercise). The hold is bound per render on the fresh tile
  (550 ms, with the fill ring); `_tgtHoldAt` makes the click after a hold load nothing. Mind the target loop: its
  destructured `t` shadows the translator, so the tile's hint is built before the loop.
- **Plan steps in the picker as an even list (feat 592):** `.pstep` rows in a `.pstep-list` grid (one column on a phone, up to three
  at 300 px each): number badge, the FIRST option's name (one line, ellipsis), "+N more" in its own column so a long name
  never hides it, then a 34 px progress bar and logged/sets. The full "Step n: a / b / c" is the title and aria-label. The
  "✕ all exercises" button moved into the head row. Class `picker-step-chip` and `data-picker-step` stay for the binding.
- **Attachments follow the set (feat 593):** a set without its own `subUuid` used to save under whatever attachment was selected
  at Save, so switching the chip re-labelled every set. `freezeSetAttachments()` runs before a chip switch and stamps each
  ENTERED set (`setEntered`) with the attachment in force; empty rows follow the new one. Saving now always groups by
  `s.subUuid || pending.subUuid` (previously only with mixSubvariations on). Switching exercise drops per-set `subUuid`
  (`_applyPickedVar`). Editing a saved entry is untouched. With more than one attachment in the sheet, each run is labelled
  where it begins in reading order (`.set-sub-mark`, below the row under newest-first), the first set of a later run gets an
  accent edge, and its overload tag is judged against its own attachment's history.
- **Newest-first scroll fix (feat 593):** `justify-content: flex-end` on the column-reverse list put the overflow on the
  unscrollable side, so set 1 of a long list could not be reached (the box did not even report overflow). Replaced by
  `margin-bottom: auto` on the bottom-most block, which keeps a short list at the top.
  Now that it scrolls, a column-reverse box rests at its START, the bottom (set 1), and scrolls in NEGATIVE scrollTop toward
  the newest: `revealLastSetRow` and `renderModal` set `-scrollHeight`. The position is remembered from the list's own
  scroll events (`modalState.setsScroll`, per exercise and set count) and re-applied a frame later, because the first draw
  can happen while the sheet is hidden, where setting it does nothing.
- **Supersets in the normal sheet (feat 594):** the bare superset form is gone. `pending.superset = { list: [{ varUuid, subUuid,
  sets }], active }`: each member keeps its own sets, and the sheet shows the active one through the ordinary
  `pending.varUuid / subUuid / sets`, so every per-exercise feature (targets, history, rest, plan progress, numpad, the
  attachment rules of feat 593) simply follows it and no counting code had to learn about members. `ssSync` copies the
  sheet back into the active member, `ssLoad(i)` loads one, `ssSwitch(i)` does both. `ssMemberRowHtml` (chips like the
  attachment chips, with set counts, ☆ Save, ＋ Exercise, ✕ End) sits above the version row; "Change exercise" is hidden.
  `saveSuperset` files every member's valid sets, grouped by each set's attachment, under one supersetId. The ⇄ button
  opens `openSupersetStart`: saved combinations, "New, starting with" the open exercise (its sets become A, you land on B),
  or a blank pick. `state.savedSupersets` syncs through `mergeKeyedArray` (newest `updatedAt` wins); a removal is a
  `deleted` tombstone so it reaches other devices; normalizeState cleans each entry. Older pendings ({a, b}, or one shared
  `sets` list with `which`) migrate in `ssList`. A reload with a superset pending resumes it.
- **Sub chips use the theme (feat 594):** `.sub-chip` and `.sub-select-wrap` had hard-coded dark colours, so the selected
  chip (pale accent background, near-white text) was unreadable in light themes.
- **Copy another exercise's weights (feat 595):** `weightListSources(varUuid)` lists exercises with a hand-written list
  (`state.wtRungs`) first, then exercises logged at three or more distinct weights (same movement first, then most recent;
  at most 40), never the exercise itself. The editor (`openWeightListEditor(…, varUuid)`) shows them in a "Copy from" select
  with a preview of the weights; "Use that list" replaces the editor's list, "Add to mine" merges. Weights only, and
  nothing is stored until Save. Without a `varUuid` the row is not shown.
- **When a plan last ran (feat 596):** `planLastRunInfo(planId)` → `{ count, days, active, scale, date }` from the latest FINISHED
  run (`findPlanExecutions`): `days` in local calendar days, `active` = distinct local days with a non-empty session after
  that day, `scale` = its `planScale` (1 when none). `planLastRunText(i, short)` words it. Shown in the Start sheet (with the
  last volume tagged, the default still 1×), each plan row, Quick Pick and the read-only plan view.
- **The muscle atlas (feat 597):** the heatmaps and the anatomy chart draw `MUSCLE_ATLAS`, ~45 anatomical shapes per figure (both
  sides), instead of ovals split into smaller ovals. Each entry is written in the frame of the part it sits on, so it follows
  the avatar's proportions and pose: limbs in (u along the segment, v across it, with figMusclePath's taper and belly),
  the torso in (fraction of the half-width at height y, y). `atlasBuild(p)` broadens the avatar's own proportions toward
  a real body for these views only (the avatar is drawn slender). Smooth closed curves (Catmull-Rom → cubic Bézier);
  optional faint fibre lines; `deco` entries (serratus, SCM, infraspinatus, teres) are drawn but never scored or tapped.
  `id` is the finest model unit (a head where the muscle has heads): group colours by the region total, muscle by
  `parent || id`, head by `id` (`atlasValue`, which reads the `acc` + `level` now carried on each region value). The body
  under the muscles is one opaque skin tone with no outline, so limb segments join without seams. To add a muscle: add an
  entry; heatmap.spec fails if a modelled head or muscle has no shape or a shape names an unknown id or term.
- **Collapsed plan card = what is left (feat 598):** `renderPlanGuide` keeps its steps as a list with a `stepDone` flag each. Collapsed
  (`state.dashboard.planCollapsed`) draws only the unfinished steps under the progress line, with a "✓ n finished steps
  hidden · show all" button that expands the card; the meta, history comparison and actions stay in the hidden body.
  Expanded is unchanged.
- **Target holds for 🚀 and 🔁 (feats 599–600):** `shuffleTarget(kind)` with kinds vuln / e1 / reps, each with its own step in
  `modalState` (`tgtStep`). The rocket ranks plausible weights by e1RM-PR odds (same band rules as the bullseye,
  `choicesE1`); Max reps starts at your max-reps set, then other weights by their rep record, asking record + 1.
- **Coach words (feat 601):** `sayable()` lower-cases all-caps words before speech (engines spell them: "GO" → "G. O."),
  keeping `SAY_INITIALS`. Persona `flavor` and `lines` are pools of templates picked by `coachPick` ({b}/{B}, {ex}/{EX},
  {name}, {set}, {sets}; a wording with a blank value is skipped; never the same wording twice in a row). `coachLine`:
  your own words, else the active coach's pool, else the built-in `tpl`. New events start OFF (the feat 577 rule):
  workout.start/end, plan.done, rest.quip (halfway through a rest of 60 s or more), rest.long (a minute past the rest
  time), the last two from `coachRestTick`. `state.coachTalk.name` = what the coach calls you.
- **Grip, neck, jaw (feat 602):** model groups forearms (forearm-flexors, forearm-extensors), neck (neck-flexors,
  neck-extensors), jaw (masseter). Only direct work credits them (grip-training, wrist-curl — which used to credit
  brachialis — neck-training, jaw-training); compound lifts do not, so their back/leg shares are unchanged. Atlas: the
  forearm shapes are scored, the SCM is the scored neck front, a splenius shape on the back, and the masseter in a
  new `head` frame (head centre, radius 7). ANATOMY_REGIONS has Neck and Jaw; the glossary has entries for both.
- **Mobility map (feat 603):** `MOBILITY_AREAS` (14 areas, each a keyword regex over the variation's title + `best`
  hint, plus the atlas ids/terms it colours, or a `joint` for knees and ankles). Only `mega: 'mobility'` families count;
  every set counts once per area reached. `weeklyMobilityAreas(week)` → sets per area + days since each was last
  worked. `renderMobilityMapCard` sits under the volume heatmap (Volume page), teal scale, rings at the joints, and
  lists areas not worked for 14+ days. Breathing and stance drills reach no area on purpose.
- **Strict picker search (feat 604):** `pickerSearchFields(v, f)` keeps name (title + attachment options + the
  exercise's own aliases), family, muscle, equip, part and desc (family keywords + `best`) apart. `parsePickerQuery`:
  `field:value` (m/e/f/d/bp/n), `"phrase"` (punctuation-folded), `/regex/` (on the title; a broken one is text), plain
  words. `pickerQueryMatch`: plain words on name + family title by default (`state.pickerSearchScope` 'name', synced),
  on everything with 'all'. Family keywords were why "pallof" listed all 87 core-stability exercises.
  `renderPickerResults` widens to 'all' when the name finds nothing (`_pickerWidened`, with a line saying so).
- **Club sheet (feat 605):** the `gym-directory` reply may carry `profile` per gym (hours {kind 24/7|24/5|set, text},
  opened, access, amenities, tiers, parking, phone, website, rating {stars,count,source,at}, note, sources; deep look:
  feedback {keep[{text,src}], cut}, photos {floor[], read, src}). `cleanGymProfile` validates and caps every field
  (https links only, via safeUrl) and merges onto the club's previous sheet, so a facts-only pass keeps the deep look.
  The context sends `profileAt` / `deepAt` per club (facts every 90 days, deep look every 60) and `deepLook` (your
  most-visited gym + clubs flagged `g.deepLook`, max 6). Gym list rows show ★ and key badges and a Sheet button; the
  Compare clubs card sorts by distance / rating / amenity count and filters by needs.
- **Live heatmap views (feat 606):** `liveWorkoutMuscleAcc(level, keep)` takes a filter; `planOffPlanMuscleAcc` keeps
  exercises with no plan step (`planStepForVar < 0`); `planRemainingMuscleAcc` is the unfinished sets of each step's
  first option; projection = so far + remaining.
- **Archetypes of one thing (feat 607):** `archetypeOfTally` over `_focusTally`: `sessionArchetype(session)`,
  `planArchetype(plan)` (each step's sets at `PLAN_LOAD_REPS` — heavy 5, light 12, else 10), `exerciseArchetypes(uuid)`
  (your average reps, else 10). `workoutReportHtml` leads the end-workout dialog: archetype + mix bar, new e1RM bests,
  volume vs the median of the last 6 workouts, top muscles.
- **Exercise Map tab (feat 608):** the eighth tips tab, filled on demand (`fillExerciseMapSlide`); the constellation
  layout is cached (`constellationNodesCached`, keyed on catalogue size + session count); the peek draws the 24 nearest
  stars as a golden-angle sunflower by closeness (the real layout packs them along one arm).
- **Constellation (feat 609):** wedge = √(arm size), at least ~half the even share; short arms reach less far.
  LEAN_ROWS (slots 0x3EB-0x409) add 31 exercises to triceps, hamstrings, calves, tibialis, low back, neck, jaw, breathing.
- **Trend chart (feat 610):** `trendChartSvg(points, {unit, index})` draws every e1RM trend card and the overall index:
  round-number value axis with gridlines, 4 dated ticks (`appFont.fmt.custom`), faint dots, a centred moving average
  (`trendSmooth`), the best point ringed, the latest value labelled, no stretched text. `buildGroupedSeries` is an
  INDEX now (each exercise / its first top e1RM × 100, averaged per day) — the per-day max mixed unrelated lifts.
- **App explorer (feat 611):** `APP_MILESTONES` (test from existing data + `go` to the feature); `checkAppMilestones()`
  runs from `render()` at most every 15 s, records earned ids in `state.appMilestones`; the first check is silent.
- **Media stable (feat 612):** `state.mediaSources` (synced with mergeKeyedArray); channels `media-sources`
  (proposals + audit) and `media-gallery` (clips for `wanted` exercises). The gallery import refuses any clip whose
  stated source is not approved, whose own creator is a different source, or whose platform differs.
- **Anatomy chart (feat 613):** `anatomyLayeredSvg` = skeleton + `ANATOMY_LAYERS` deep muscles + the atlas surface, in the
  atlas frames, with leader-line labels from the top visible layer; layers in `state.anatomyChart.layers`. The
  uploaded-image view and OCR hotspots are retired from the UI (the stored image is left in IndexedDB).
- **Origins and web search (feat 614):** `EX_ORIGIN_NAMED` (regex on the title, first match wins; only the yoga rule
  also reads `best`; named lifts come before equipment makers so "Smith Machine JM Press" is a JM press) and
  `EX_ORIGIN_FAMILY` (one fallback per movement family, all 95). `exerciseOrigin(v, fam)` → { sys, where, by, when,
  note, level }. Shown first on the 📖 Full tab and in the reference entry, with a standing "approximate" caveat;
  "credited to" is left empty rather than guessed. `exerciseSearchLinksHtml` = plain links (Google, YouTube results),
  new tab, noopener noreferrer: nothing is requested until the reader taps. Origin text is catalogue content (English).
- **Rep Studio (feat 615):** `REP_STUDIO[variationId]` = a lift spec (bar x `xb`, bottom height `y0`, stance `zs`, grip `zg`,
  shin schedule `alpha` or knee-bend schedule `flex`, shoulders-ahead schedule `sx`, load, phases [{label, sec, from, to,
  m: muscle levels, cue}], main: the working phases). `rsPose` solves a 180 cm lifter (RS proportions, cm) each frame:
  shoulders from the bar + straight arms, knee from the shin angle, hips by two-circle intersection; `rsPoseFree` for
  lifts with no hanging bar (good morning, Jefferson curl). `rsBalance` = centre of mass, used by the test. Drawing:
  `rsScene` projects 3D joints (views side / three / front), depth-sorts shaded capsules, balls, discs and muscle
  ellipses sized as a fraction of the limb radius; ids are unique per render. Player: `repStudioHtml` / `rsBind` /
  `rsPaint`, one rAF loop at ~30 fps. Opened by `openMotionCarousel` when a spec exists; other families keep MOTIONS.
  The spec test checks every lift at 41 points: limb lengths, vertical bar, bar never inside a leg, balance, lockout.
- **Rep counting (feat 616):** 🔢 toggle (`workoutControls.repCount`); `repCountHear` takes interim transcripts, counts
  only n+1 / n+2, speaks `repCountLine` (record and e1RM thresholds from `exWeightRows`) through coach event
  `rep.count`, goes deaf while the coach talks, commits on "done"/"rack" or 8 s quiet. Its recognizer also feeds the 🎤
  commands (one mic session).
- **Lull (feat 617):** `lullDetect` compares the median of the last 3 set gaps with the early-workout median (×1.5 and
  +45 s), or idle ≥ 2.2× base; `lullTick` (15 s, from restTick) records `session.lull` once, toasts, shows 🫥 in the top
  bar; `lullUsualMinute` (median over ≥3 past sessions) gives a heads-up 4 min before. `workoutControls.lullWatch`.
- **Picker, second pass (feat 618):** `.picker-results` grows with the screen; names clamp to 2 lines; a search leads with
  `🎯 Best matches` (exact > starts-with > phrase > all words; logged and favourite rank up; copies carry `.usual` so 🎲 skips
  them) and marks typed words (`.pk-hl`); flat-trend dashes are gone; off-screen movements use `content-visibility`.
- **Rep Studio look (feats 619, 621):** the lifter is a golden-era build on the same skeleton (volumes only). One key light
  (`LX, LY`) for every gradient, no outlines, muscles as soft bellies (`mgrad`), `crease` lines, Front is a true front
  view and Back is new. Positions and timings are unchanged.
- **Sheet order (feat 620):** sets, then next-set and targets, then grade / suggestion / plateau, then tips. 🔢 is hidden
  while editing a past session.
- **The gold figure (feat 622):** `RS_MAT.skin` is gold, `mane` burnished; the lifter block is ~3x the shapes. Add-on
  muscles are `bump`s (edge fades, shared gradients) so they read as swells, not stuck-on balls; `capsule` draws long
  limbs in short sections (one gradient) so the painter's order cannot flip a whole limb; hair is a cap of small locks.
- **The general rig (feat 623):** `rsRigFrame(spec, s)` poses any movement from `spec.keys` ([s, pose] pairs): pelvis,
  trunk (+curl, twist, lean, shrug, roll/tilt of the whole body), and per limb either a reach target (two-bone IK in
  3D, `rsIk3`, toward a pole) or joint angles (`local: true` = measured from the trunk). `RS_MOTIONS[motionId](equip,
  opts)` builds a spec for each of the 100 `MOTIONS` ids; `rsRoutedSpec(variationId)` routes through
  `motionForVariation` (so the existing motion/equip/opts assignment decides) and `rsApplyMods` applies tempo, grip
  and one-arm modifiers. `rsProp.*` are scenery primitives; `spec.props` may be a function of the frame (levers,
  cables, pads that follow the body). `REP_STUDIO` (the 27 solved deadlifts) still wins where it has an entry.
  Reference lists show a `rs-lazy` button and build the player on tap. The old `MOTIONS` stick figure is no longer
  shown anywhere (only its routing is used); deleting its drawing code is a follow-up.
- **Map twinkle (feat 624):** neighbours 6+ in `constellationPeekHtml` carry `cpk-tw` and fade in by turns (5 groups,
  13 s cycle, CSS only; off under reduced motion).
- **GIF export (feat 625):** `rsGifWizard(el)` (3 steps) -> `rsGifBuild` (frames from `rsStageSvg` via data-URL image
  to canvas, palette picked from the animation's own 15-bit histogram, `rsGifEncode` LZW writer). `rsGifTimes` samples
  moving phases at the chosen fps and writes each hold as ONE frame with the hold's delay, so the loop equals the rep.
- **No pops (feat 626):** the scene is still one painter's sort, but a detail no longer competes with its limb by
  centre depth. Inside `open(axis)` … `flush()` a shape is `base` (the limb's own sections), `cover` (shorts: 0.3 over
  the nearest of the limb's sections within 20 cm, drawn with a flat hem so it cannot overlap the next section),
  `detail` (ordered by which side of the limb's axis it is on, and cross-faded over ~1.6 cm as it comes round: a full
  copy behind the limb keeps the outline, a fading copy on top; details within reach of a cover are packed in under
  it), `top` (a detail that clears every cover: the glute glow) or `free` (hands, shoes: plain depth). Limb gradients
  come from `cstops(mat, c)`, c = how squarely the limb's edge faces the light in sixteenths, so the sheen slides
  instead of swapping edges. Muscle glow is blended across a phase boundary in `rsStageSvg` (0.3 s) and comes up from
  zero opacity. Near lockout `rsPose` averages the hip over a short stretch of s (the two-circle hip closes like a
  square root and used to stop dead). How to check: difference consecutive frames at 60 a second and count changed
  pixels that sit inside a changed patch; a step far above its neighbours is a pop (test `feat 626 — continuous
  playback`). Lessons: lifting a cover well clear of its limb makes it cut in front of other limbs; widening what a
  cover stays above drags it over other groups. Keep covers close and square off their ends instead.
- **Variant modifiers (feat 626):** `rsApplyMods` also reads `alt`, `kneel` (`1` / `'half'`), `seat`, `wall`, `ball`,
  `support`; a standing movement is set down with `spec.low = { dy, kind }` (legs replaced in `rsRigFrame`, body
  shifted by `J.xf`). Movements that need their own pose handle the opt themselves and say so (`seated`, `supported`,
  the squat's `kneel` / `wall`, the pulldown's `kneel`, the curl's preacher pad, the push-up's `deficit`).
  `spec.holdAt` names the phase an isometric holds (the squat: `bottom`).
- **Smooth poses (feat 627):** what is drawn at time t is `rsFrameAt(spec, t)`: the mean of the poses from two
  sixtieths of a second before to two after (neighbours over 20 cm away at the hips are a deliberate cut and are left
  out). It turns keyframe corners, a limb snapping straight and an elbow changing sides into a quick smooth move.
  `rsMixPose` blends a top-level number one key has and the other lacks from zero (it used to snap), and the default
  gaze (`_rsLookOf`) and the flat-foot rule ease in instead of switching at a threshold. Muscle glow is the mean of
  the last 0.3 s. Checks: `node_modules/.rs/jump.mjs` logic lives in the test `no joint or foot jumps`; the pixel scan
  over all 100 types (432 runs, 113,344 steps) leaves 22 flagged runs: 13 are a thin bright edge moving, 9 are small
  real pops (thigh detail on nordic / quadruped / sled; forearm against the shorts on hinge and side bend, where the
  model's arm passes through the hip; machine parts on leg press, back extension, rowing erg). Tried and reverted:
  ordering packed details against the nearest of several sections fixed those thighs and broke five other movements.
- **Stability ball and the rest of the variants (feat 627):** the `swiss-ball-work` family gets `ball: 'sb'` in
  `rsRoutedSpec`. `rsApplyMods` places the ball by posture: replaces a seat or bench, under the feet when lying or
  in a plank, behind the back on a wall squat, under the back foot in a split stance, held when standing, under the
  trunk otherwise. A movement that handles the ball itself sets `onBall` (rollout, thruster, chest pass, kneeling
  on it). Generic `deficit` stands the lifter on a block (`spec.rise`); `alt` with nothing to alternate makes it
  one-handed, or puts one planted hand on a block. Still plain: ball Russian twist, side plank and reverse hyper;
  the preacher skull crusher.
- **The female figure (feat 628):** `state.rsFigure` ('m' default, 'f'), read by `rsFigure()`; `rsStageSvg(.., { fig })`
  passes it to `rsScene`. Same skeleton, poses and timing (every movement is solved for one set of bones); only the
  surface differs: `SC` scales every radius and offset of the part being drawn (legs 0.97, trunk 0.84, neck 0.8,
  head 0.95, arms 0.78), the trunk has its own widths (narrow waist, wider hips), plus a cropped top (a `cover`, like
  the shorts) and a ponytail in place of the mane. Not done: a narrower shoulder girdle (the arms attach where the
  solved poses put them, so her shoulders read a little square), different limb lengths or height.
- **Symbols over sentences (feat 629):** on the exercise sheet a line that repeats every set says its facts as symbols
  and numbers, with the number to act on largest, and keeps the full sentence as the `title` tooltip: `recordHintText`
  (🏅 weight ×reps · when → target 🏆; 🆕 for a first time) and the next-set card (🧠 Next, ⚖ = at your weight, 🔋 =
  reps in reserve, ⏱ wait → full-rest ask, 🏅 records it would beat). Apply the same pattern to other verbose rows.
- **The exercise page, first pass (feat 631):** audit on a 390 px phone found 46 controls, the first set input half-way
  down, and five blocks answering "what next / how am I doing". Changed where things sit, not what they are (every id
  and handler is kept): options (`sub-select-wrap`) are one summary line (`modalState.subOpen`); the action bar's
  collapsed state shows Motion, Brief, Count by name plus Change, the rest behind ⋯; `.set-active` inputs are large
  and other rows slim; `.target-row` is one flex line that scrolls sideways; the footer shows Save, Add, ⋯, Close and
  `.modal-footer.more` reveals Copy and Clear. 957 px -> 763 px. Tried and dropped: making "collapsed" targets the
  one-line default (it fights the fold-when-all-hit rule and three tests that encode it). Second pass still to do:
  finished sets as a chip strip, one coach row merging grade / progress / best e1RM, Close as the back arrow.
- **Hold record call (feat 632):** `startHoldCue` arms a one-shot at (longest hold at exactly this load + 1) seconds
  after "Go" that says "New record!" in place of that second's number.
- **Animation finishing pass (feat 633):** the jump's keys take the first four fifths of s and a Reset phase steps
  back to the start, so every loop closes (joint check: 0 jumps in 574 distinct animations, no exceptions). In a limb
  group a muscle names its bone (`hint`) and details look for their base section on their own bone only: with the knee
  folded the back of the thigh is as near the shin as the thigh. Limb shading steps in sixty-fourths. The ball family
  also places a ball under a rolled or tipped trunk and swaps a cable for a held ball. Pixel scan, all 100 types plus
  the barbell set: 432 runs, 113,608 steps, 21 flagged; 6 are real and small (two neighbouring thigh shapes swapping
  on nordic / quadruped / sled; machine parts on leg press, back extension, rowing erg), the rest are a thin bright
  edge moving or sit on the threshold. Tried and reverted: one fixed order for a limb's visible details (cleared the
  thigh swap, caused pops in 14 other runs). The thigh swap needs true per-pixel depth or merged shapes, not a sort key.
- **No shape changes places in one frame (feat 634):** the scene is painted back to front, so two overlapping shapes
  that pass in depth swapped in a single frame (thigh/shin at a folded knee, rail/plate, seat/shorts). `rsSmoothOrder`
  keeps the last frame's order per spec and view; for each overlapping pair that inverted it draws a copy of the shape
  that went behind, clipped to the outline of the shape it passed, fading out over `RS_SWAP_SEC` (0.2 s). Clipping makes
  the first frame identical to the old order and stops a see-through shape (mat, wall) being laid down twice. A shape's
  id is its class plus its turn among that class, so a glow that comes and goes renumbers only the glows; a class whose
  count changed is left out that frame. A time jump over 0.12 s (scrub, still) starts clean; the loop seam is continuous.
  Pixel scan at 60 fps, 100 types x 4 views plus loaded and female sets: 440 runs, 10 flagged, all inspected: fast real
  motion (burpee) or a thin bar moving one pixel; none is a pop. The six real ones from feat 633 scan clean.
- **A shape keeps its name between frames (feat 635):** the cross-fade of feat 634 needs to know which shape is which
  from one frame to the next. A shape's number is its turn among its kind, and a kind's count changes often (a limb
  drawn in three sections, then four; a muscle that turns out of sight), which used to leave that whole kind out of
  the fade for the frame. Now, when a count changes, the old and new rows are lined up in order by screen position
  and each shape takes the name of its partner. Found on the rowing machine, female figure, back view.
- **The reel (feat 636):** a fifth view whose camera moves like a coach's video. Nothing is hand-written per
  movement. `rsReelPlan(spec)` derives it: shots near 3.4 s, preferring shots that last whole reps, with the loop a
  whole number of reps; the hardest-working muscle picks the square-on angle (front, back or side) and which side
  the moving shots keep to. Four shots repeat: a wide drift, a push in, a cut square-on, a cut to an orbit that
  pulls back to where the drift begins. Yaw and pitch go through `rsProject` (which now takes a camera as well as a
  named view); zoom and pan are the SVG viewBox, closed on `rsReelFocus` (the working muscles' places on the
  skeleton, half following the body) and clamped inside the full frame. A cut starts a new cross-fade run (feat 634)
  so nothing fades across it. Reduced motion gets the still 3D view. The GIF samples a reel evenly over its loop.
- **Scene coordinates are written to hundredths (feat 637):** at tenths, a long straight edge moved in steps of a
  sixth of a pixel, which the flicker scan read as a pop on the leg press rails under the Reel's slow camera.
  The peek map cuts each name to the room between its dot and the edge of the map.
- **Four more causes of a one-frame pop, found by scanning the whole reel (feat 637):** (1) the name-matching of
  feat 635 compared stored sums for equality and lost pairings to rounding; it now re-derives the cheapest step, and
  matches by kind and size as well as place. (2) `_rsBox` ignored an arc's bulge, so a rounded end reached outside
  its own box and a swap there went unfaded. (3) A reel cut was read as continuous footage because time is taken
  modulo one rep; each stretch of unbroken footage now has a run id. (4) `sideOf`: the side a limb's muscles sit on
  switched abruptly when the limb's side-on length crossed 8; it is now blended. Surface pieces also name their bone
  (`HB`), as muscles already did.
- **Cowork reconnects by itself (feat 638):** the cloud sign-in pass lives in memory, so every page load began signed
  out and every automatic run was skipped; nothing reached the runner and its fitness feed was never read without a
  tap. `coworkCloudReady(false)` now tries `appFont.cloud.signIn({ silent: true })` when `appFont.getAccount()` says
  the reader has signed in here before, at most once in five minutes, and the first tap of a visit tries once more
  (a browser may refuse outside a tap). `coworkCloudLine()` shows the connection and the feed's age and sources in
  Settings; `coworkLocal.feed` holds them. The folder note field and the folder wording are gone. Also: the paddle's
  second key had the hands crossed, so the shaft flipped end for end mid-stroke.
- **Workout timeline as rows (feat 639):** `renderWorkoutTimeline` is HTML, not a stretched SVG: one `.tl-lane` per
  exercise in start order, a `.tl-set` button per set placed by percent on a shared clock (width = set time, height =
  weight against the lane's heaviest), reps above, the exercise's name on the emptier side of its block (or above
  when neither side has 36% free), gridlines at a round minute step, and a tap readout. One accent colour; the row
  is the identity, so the hashed colours and the legend are gone. Still open: the other folder options outside
  cowork (auto-save and auto-load to a folder, the Strava and biometrics auto-load folders) are untouched.
- **The far side darkens by degrees (feat 640):** `far(sd)` was a yes or no, so `skin(sd)` and `soft(sd)` swapped a
  whole arm and leg between the near and far gold in one frame at the yaw where the body's sides trade depth (every
  reel orbit passes it; the side plank, held still, showed it as a one-pixel change on every edge). `farQ` gives
  sixteen steps over the first 0.3 of depth difference and `tone` caches the blended materials; a bump's shared
  gradient is now made per tone. Square to the camera both sides are still the near tone. Found by checking the
  paints, not the shapes: the frame's geometry and order were innocent.
- **Settings as a column on a wide screen (feat 641):** the sheet stays full width, its header, search row and body
  are capped at 760px and centred from 900px up. `.cowork-sched` sets `width: auto`: the global rule makes every
  select full width, which left the schedule's name one word a line beside it, on every screen size.

- **The figure as a shared script (feat 642):** `figure.js` is the rig, the surfaces, the reel camera and the GIF
  encoder as one standalone script for other apps (`figure.spec / svg / mount / gif`; the header lists the calls).
  It is CUT from gym-tracker.html by `tools/build-figure.mjs`, never hand-edited, and published beside the app.
  `test/figure.spec.mjs` fails when the renderer changed and the build was not rerun. It reads no app state and
  makes no requests. The movement format is not a public format: callers name a movement, they do not write one.
- **Go takes the top match (feat 643):** Enter on the picker search clicks the exactly-named row, else the first row,
  and does nothing but blur when the field is empty (unless one row is left).
- **Reel keeps the head (feat 644):** after the close-up frame is centred on the work, `rsStageSvg` slides it the least
  distance that puts the head 15 units inside the frame. The zoom is unchanged, so the work stays large.
- **Cowork wording (feat 645):** "sync device", never "sync machine" or "hub"; the schedules are "Send requests to
  the AI runner" and "Check for replies".
- **Folder method removed (feat 646, house standard 30):** Auto-Save, Auto-Load, Biometrics Auto-Load and the Strava
  auto-load file/folder are deleted, UI and code. `state.autoSave / autoLoad / bioAutoLoad / stravaAutoLoad` stay in
  the stored shape, unused, so old exports still import. Kept: `autoLoadSupported` and the `bioIdb*` handle store
  (the AI Brief export folder, the cloud token and the anatomy chart use them), `autoSaveSetStatus` (the status
  badge), and every manual import and export.
- **Seated postures (feat 647):** `RS_MOTIONS.seat` with opts `half`, `lotus`, `seiza`, `chair` (none = cross-legged).
  Only the breath moves (trunk 1.2 degrees, a little spine curl, the gaze). Feet that cross the midline are written
  with a negative z for the right leg. No catalogue exercise routes to it yet: it exists for figure.js users.
- **Exercise page, second pass (feat 648):** a set with reps in, that is not the active one and not the one opened by
  a tap (`modalState.setOpen`), gets `.set-block.done`: its row is hidden and its `.set-chip` shows. The rows stay in
  the DOM in set order (every index lookup depends on it); newest-first is now `order: -i` in a wrapping flex row, not
  column-reverse. `setChipState(i)` is the one rule, used by the template and by `paintActiveSet` (live). `#trk-coach`
  wraps the live grade, the suggestion, the plateau note and the neighbour hints (best e1RM) and flattens them with
  CSS; their ids and handlers are unchanged. `#trk-footer-close` kept its id and handler but is now the `.modal-back`
  arrow, a child of the sheet, so it serves the picker and cardio modes too.
- **Avatar (feat 649):** `state.rsAvatar = { m: {...}, f: {...} }`, each `{ skin, hair, style, hat, hatColor }`.
  `rsLook(fig, over)` is the only reader and takes known names or `#rrggbb` (the value is synced, so outside data).
  `rsLookMats` derives lit / mid / shadow / far / soft tones plus the warm shadow and rim from ONE colour; gold maps
  to the hand-picked `RS_MAT` arrays, so the default figure is byte-identical. Dark skins get a brighter rim, a
  shallower shadow and light eyes. Hats are rings of small balls like the mane's locks (they sort and hide the same
  way), which is why they look knitted. A free colour can make the red muscle glow hard to read: accepted, the
  swatches are the checked set. `opts.look` on `rsStageSvg` overrides the stored look (figure.js passes it).
  No schema bump: an absent `rsAvatar` is the default look.
- **The wardrobe (feat 650):** hats, hair styles and beards are DATA: `RS_HAT_X`, `RS_HAIR_X`, `RS_BEARD_X`, each a
  list of parts in the head's frame (the comment above them is the format: rings, staves, arcs, balls, capsules and
  their mirrored forms, with a one-letter material). `drawP` in `rsScene` is the only interpreter. Adding one is a
  line of numbers, a label in `RS_AV_LABEL`, the `// i18n-keys` comment, and 16 translations; `test/rslook.spec.mjs`
  checks every part is well formed, every item has a name and no two draw the same. A hat's `cover` ('top' | 'all')
  hides the hair's `pieces` (and, for 'all', the side and nape locks); `low` and `post` (tails, braids) stay. The
  original five styles and four hats keep their hand-written code. The lists became `<select>`s: fifty buttons do
  not fit a phone. `rsAvatarDice` uses Math.random (play, not an id). `look.beard` is new; an old stored look
  without it reads as 'none'.
- **Wardrobe, second pass (feat 651):** two more part kinds, `o` (a hoop: a chain of capsules round the head) and
  `A` (the same over the top). Use them for anything that should read as one smooth line (a band, a brim, a strap);
  keep `r` beads for things that ARE separate (jewels, flowers, locks). `_br` builds a brim as concentric hoops.
  `_hd` (and the hand-written cap and beanie) lift the lowest ring across the brow so a dome never hides the eyes.
- **Smooth crowns (feat 652):** part kind `C` is one capsule up the head's axis with BOTH ends flat (`capsule(...,
  'ab')`). It must be drawn as a `cover` (like the shorts): a detail whose middle is on its bone's axis is, by the
  grouping rule, half in front and half behind, which showed as a translucent crown with the skull through it.
  Everything a hat lists after its `C` is drawn as `top`, so bands and brims sit over the crown; list the crown first.
  When checking looks on a contact sheet, build a fresh movement for every view: one reused spec cross-fades from
  its previous frame and leaves ghosts that are not in the app.
- **Equipment, one of each (feat 653 onward).** Audit that started it: ~300 variations named equipment the 3D figure
  never drew, and 586 variation/option pairs where a routed option changed nothing (the options were written for
  the flat figure and never ported). Rules for the work:
  - An apparatus lives in `rsProp` ONCE and is placed by the body point it carries (`roman45(hx, hy)`, `ghd(hx,
    hy)`, `anchor(x, y, dir)`). A movement calls it; it never builds its own copy. Frames are 'machine' tube r 3,
    upholstery 'pad', bases a 4 cm 'machine' plate.
  - `RS_ROUTE[variationId] = [motion, equip, opts]` pins a variation for the 3D figure only (the flat figure's
    router is untouched); `RS_GEAR[variationId] = opts` lays equipment over a movement that is already right.
  - To find what is still missing, draw each variation with and without each routed option and compare (the
    option audit); reading a movement's source for `o.x` does not work.
- **GHD sit-up (feat 653):** `situp` with `o.ghd`. **Suspension (feat 654):** `RS_MOTIONS.suspension` (`o.mode`:
  row, highrow, curl, y, t, w, i, press, pressfly, triceps; `o.deep`) is a straight body leaning about fixed feet;
  its straps are the band's two lines from a high `lineFrom`. `o.straps` ('hands' | 'feet' | 'rear') in
  `rsApplyMods` adds straps and the anchor to any movement; 'feet' draws `spec.footStraps` to the ankles but does
  not yet lift the feet off the floor.
- **Held implements (feat 655):** `RS_IMPLEMENTS` maps a word in the exercise's TITLE to an implement; `rsImplementFor`
  applies it only where the routed equipment is something held (dumbbell, kettlebell, ball, bar) and the movement
  does not already draw its own. `spec.gear` is drawn in the load section in place of the dumbbell, at the grips
  (or where the bar lay when it replaces a barbell). `spec.gearHug` (carries) holds it at the chest. Smith is not
  a gear: it adds `rsProp.smith(x)` rails to a barbell movement. Hands are NOT re-posed for the implement: a mace
  press holds the shaft level because the press has level hands. Add a word to `RS_IMPLEMENTS` and a branch in the
  load section to add one.
- **Option names (feat 656):** many of the ignored options were only the flat figure's WORD for something the 3D
  movement already does under another name. `bench-press` reads `tilt` as its `angle`; `rsRoutedSpec` reads `prone`
  as `support` and `sit` as `seat`. `push-up` and the dumbbell `fly` gained a real `tilt`. Before modelling
  something new, check the movement's own option names (`o.x` in its source) against what the route passes.
- **feat 657:** a cable movement with no props gets `rsProp.tower` at its `lineFrom` (in `rsRoutedSpec`, so only
  routed variations, not a bare `RS_MOTIONS` call). Smith exercises routed without a bar are pinned to the barbell
  form of their movement. `rsProp.bag(x, kind)`; `o.sliders` ('feet' | 'hands') draws a disc under each.
- **Movement-only gaps, started (feat 658):** `hinge` with `o.swing` is a three-key swing (hike, snap, float) at
  about 1.6 s; `o.alt` / `o.uni` make it one-armed with the other arm free. The rest of the option audit (about
  550 pairs: rotation planes, windmill, pike, superman, front-rack carries, seated twists, mace modes and more) is
  still to do, one movement at a time. `test/rsrig.spec.mjs` (every named variant differs from the plain movement)
  is the guard that catches a new branch that forgot an option the old one honoured.
- **Button bars in full (feat 659):** the maker did not like the compressed tool bar or "…" buttons. The tool bar
  shows every tool with its name by default; `workoutControls.exActionsFold` (set only by the arrow) folds it to
  icons. The old `exActionsOpen` flag defaulted to closed and is no longer read. The footer's "…" is gone: Copy
  and Clear are ordinary buttons again. Do not hide actions behind a "more" button on this page.
- **feat 660:** `lunge` `o.rearUp` (Bulgarian, via `RS_GEAR`); `RS_MOTIONS['hack-squat']` (`o.feet`), the hips slide
  along rails leaning 30 degrees and the pads and plates are a props FUNCTION that follows the body; decline
  `bench-press` uses `rsProp.incline` with a negative angle plus a leg roller; `biceps-curl` `o.recline`.
- **Plan progress by effort (feat 661):** `planExecutionSummary` also returns `workDone / workTotal / workPct`: each
  step's sets (capped at its target) times its load rank, heavy 3 / moderate 2 / light 1, the ranks the plan editor
  already sorts by. Shown as "N% of the effort" on the plan card, the strip and the execution view. The older
  `effortHits / effortApplicable` (did the top set reach the suggested weight) is now worded "at target weight".
- **No native dropdowns in new work (feat 662):** the maker does not want the phone's own `<select>` popup for new
  features. `choiceDialog({ list: true, choices })` is the app's list picker: two columns, scrolling, the current
  choice passed `style: 'primary'`. The Look panel's three lists use it. Older screens still have about thirty
  native selects; they have not been converted.
- **Avatar, round two (feat 663):** the look gains `eyes`, `top`, `topColor`, `shorts`, `shoes`, `neck`, `bands`.
  Eyewear is head-frame parts (`RS_EYE_X`, helpers `_rim`, `_box`, `_arms`; lenses at forward 9.3, eyes at up 1.5,
  side 3.6). Clothes are covers in the body's own groups: a tank or T-shirt is three capsules up each side of the
  torso plus a chest ball (male radii +1.3 so the abs and pecs stay under it), a T-shirt adds a sleeve per arm and
  turns the shoulder bar to cloth; sleeves and bands are covers on the arm and leg. Neckwear is drawn per torso side
  as `top` details, so the front half shows from the front and the back half from behind. `rsLookMats` derives
  cloth from one colour (`cloth: true`, which the gradients treat like the shorts); navy and grey map to the
  hand-picked `RS_MAT.shorts` / `RS_MAT.shoe`, so the default figure is byte-identical. She cannot choose 'none' for
  a top. Bands use the kit colour. `rsAvList(k)` is the one place that lists the options of a picker.
  A knee sleeve is NOT a cover: drawn as one it re-packed every detail round the knee and popped, and laid as a
  base over the skin limb it fought the skin for the same place. It replaces that stretch of the limb (the thigh
  base ends at 0.8, the sleeve runs to 0.2 down the shin). Anything spanning a joint must name its bone (`HB`).
- **Polished metal (feat 664):** a material with `metal: true` (gold always; bronze and silver when derived) is
  shaded by a metal profile in `stops` / `rstops` / `cstops` (a tight glint, the body colour, a dark reflection band,
  a second reflection, the core shadow, a fresnel rim) and its bumps get a solid core and a short edge. Skin tones,
  marble and cloth keep the soft profile. Flicker-scanned on 56 runs; the profile slides continuously like before.
- **The face (feat 665):** `RS_FACE` lists the options (eyeShape, brows, nose, mouth, faceShape, ears, marks) and
  `RS_EYE_TONES` the eye colours; each option is a different set of the same head-frame shapes, and the first of
  each list is the face as it was. `M.iris` colours the eyes; brows keep the default dark. Round face is the key
  `roundface` ("round" is the round glasses).
- **Saved looks (feat 665):** `state.rsAvatars = [{ id, name, fig, look, updatedAt }]`, at most 24, shown on the
  Saved page with a framed preview. `rsAvatar`, `rsFigure` and `rsAvatars` are now in SETTINGS_KEYS, so they sync.
  Records come back from the cloud: `rsSavedList` drops malformed ones and every look goes through `rsLook` before
  use; names are escaped. Actions go through the app's sheets (choiceDialog, promptDialog, confirmDialog).
- **Filters (feat 666):** `RS_FILTERS[name]` is the inner markup of an SVG `<filter>`; `rsStageSvg` writes it into
  the stage's own `<defs>` (a fresh `rsfN` id per drawing) and wraps the scene in `<g filter>`. Being inside the
  SVG, it is in every GIF frame; a CSS filter on the page would not be. `opts.filter` overrides `state.rsFilter`
  (synced); 'none' adds nothing. Only drawn shapes are filtered, not the stage background. The blur-based ones
  (neon, X-ray, night) cost the most per frame.
- **Neck gear (feat 667):** `RS_MOTIONS.neck` takes `pos` (supine, prone, side, seat, hinge, band, hand) and `imp`
- **Head turn and band-only neck lifts (feat 668):** the rig takes `hy` (head yaw, degrees; `J.hy` in radians) beside `hs`; the renderer's head frame and the neck motion's `headOf` rotate forward/sideways offsets about the head's up axis. `pos:'band'` takes `imp:'band'` (a plain band loop, no harness), `ext` (post ahead) and `rot` (post to the side, the head turns). `pos:'machine'` is the 4-way neck station.
- **Front neck bridge (feat 669):** `pos:'bridge'`; a pose's `fix(b)` hook runs after the keyed values are set, here placing the pelvis so the head rests on the mat at a fixed spot whatever the neck angle, so the body pivots over the head.
- **Burn machine (feat 670):** `RS_MOTIONS.burn` (`lvl`: chest, `ext`, `over`) loops one way with 9 keys and `_mSeq`, like the bike. Pinned in `RS_ROUTE` because `MOTION_VARS` outranks `MOTION_ROUTE` and the flat figure has no burn motion.
- **Mace wrist levers and around-the-body (feat 671):** `RS_MOTIONS['mace-wrist']` (`rot` tips sideways) and `RS_MOTIONS['around-body']`. In an `arms` array the rig mirrors the second arm's z (target and pole), so give both arms in the first arm's frame.
- **Stretches against something (feat 672):** `RS_MOTIONS['wall-stretch']` (`kind`: pec, hinge, angel, cow; `trx` swaps the frame or wall for straps and an anchor) and `RS_MOTIONS['hip-car']`. The hand on the frame/wall/strap is a fixed target, so the body moves and the hand stays. The two TRX stretches are out of the generic strap rule (`RS_GEAR` 'hands') because they draw their own anchor.
- **More stretch kinds (feat 673):** `wall-stretch` also takes `lat`, `twist`, `sink`, `tri`, `bully` (`both`, `ext`, `triple`), `over` (`er`), `opener` and `elbow` (`dist`, `wrist`), routed from one list in the `RS_ROUTE` block.
- **Tai chi and the jaw (feat 674):** `RS_MOTIONS.taichi` (`form`: start, cloud, push); the neck motion's `pos:'jaw'` (`jaw`: open, side, or the clench; `gum` for the mastic hold).
- **The last mobility drills (feat 675):** `wall-stretch` kinds `ballwall` (`first`), `capsule` (`super`), `rack`, `scap`, and `elbow` with `sh` for a shoulder floss. Only arm circles and the shoulder passthrough keep the circling `mobility` motion, and a test holds that.
- **Reach fixes (feat 676):** the rotation twist sign was backwards (the chest turned away from the hands); low ends sit at knee height with the hips at `RS_HIP - 9.5` (above the 84 the seat/kneel mods need). Floor-reaching keys in lunge-stretch, slam, burpee and tire-flip were lowered, and the machine press clamps its lockout to 61.5 from the shoulder. Check misses with an `rsIk3` wrapper: anything under 2 is invisible.
- **Floor contact (feat 677):** an audit (`node_modules/.rs/floor.mjs`) flags any joint whose surface goes below y 0 at 11 frames. Planks, kneeling crunches, rollouts, bridges, the foam-roll quad and the lunge-stretch back leg were lifted onto the mat; under 2 cm is invisible and left.
- **Names on their own movement (feat 678):** a review of all variations against their animation (`node_modules/.rs/list.mjs` exports id, title, motion, equip, opts) pinned about 70 in one `RS_ROUTE` table. `leg-raise` lies on the floor unless `hang`/`bar` (its leg `f` is measured from straight down, so 90 is flat). Gear option `barBands` draws a band from each bar end to the floor. Still to build: jump rope, single-leg squat, snatch/jerk/overhead finishes on `oly`, reverse nordic, reverse plank, crab walk, pigeon, human flag.
- **Jump rope (feat 679):** `RS_MOTIONS.rope` (`alt`, `single`, `double`, `cross`), a one-way loop like the bike; the rope is a 12-segment cable from hand to hand bowed toward a midpoint that circles the body.
- **Olympic finishes (feat 680):** `oly` takes `snatch` (wide grip, overhead catch; `squat` for a deep one), `jerk` (`push`, `split`, `squat`: from the rack), `over` (clean, then overhead) and `pull` (stops at the shrug). Wide grips drop the hips 6 so the hands reach the bar. The jerk runs one way round (rack, dip, drive, catch, recover, back to the rack): a `Lower` phase that runs s from 1 back to 0 replays every key in reverse, so lowering would split the legs again. `rsMixPose` now blends a limb pair with a single (mirrored) limb setting instead of swapping at the half way point.
- **One leg (feat 681):** `RS_MOTIONS.pistol` (`kind`: pistol, box, shrimp, skater, wall; `trx`). A leg's `f` angle is measured from the trunk's own down, so a forward lean lowers a straight free leg: add the lean back in.
- **Body positions (feat 682):** `RS_MOTIONS['floor-pose']` (`kind`: revnordic, revplank, crab, wheel, benchdip, pigeon) and `leg-press` `calf`. A trunk near 180 lies face up with the head toward -x; a knee that must stay on the floor is best left to IK from hip and ankle (an angle-form leg flips when the trunk tilts).
- **Leg swings and shoulder rotation (feat 683):** `leg-swing` now reads `back`, `fwd`, `swing`, `side`, `add` and `tke` (it drew only the curl); a cable runs from a low pulley on the side the leg pulls away from. `RS_MOTIONS['shoulder-rot']` (`internal`), elbow pinned at the side.
- **Releases (feat 684):** `RS_MOTIONS.release` (`at`: pec, gut, foot, forearm). Face-down legs bend the knee upward (pole up) or IK sinks it into the floor.
- **Agility ladder (feat 685):** `RS_MOTIONS.ladder` (`icky`, `single`), stepping in place over a floor ladder so the loop closes.
- **Jumps without a box (feat 686):** `jump` takes `mode` (squat, tuck, broad, pogo) and `single`; without a mode it is still the box jump.
- **One leg (feat 688):** a title with single-leg / one-leg / 1-leg sets `leg1`; `rsApplyMods` gives the listed leg movements a leg pair, the second resting (machines) or lifted clear (bridges, standing). A pinned route skips title detection, so pins carry `leg1` themselves.
- **Where the load is carried (feat 689):** `carry` reads `rack` (front, zercher), `overhead` and `uni` (it drew everything at the sides); `lunge` reads `rack: 'overhead'`; `vertical-press` accepts cable and band. A single weight in one hand uses `uni` (only the first hand draws); `oneDb`/`kbOne` draw at the bar point and need keys with a `bar`.
- **Sots, crucifix, bodyweight triceps, Z-press (feat 690):** `RS_MOTIONS.sots`, `RS_MOTIONS.crucifix`, `RS_MOTIONS['bw-tri']`; `vertical-press` `floor` sits on the floor.
- **One arm on the straps, the massage gun (feat 691):** the `uni` mod also takes target-form arms for `suspension`; `release` `at: 'gun'`.
- **Third review (feat 692):** a pull-up hold with `dead` keeps the first key only (a hang, no pull); about 20 more pins. Pins whose equipment the movement does not accept (it falls back to its default) were left out: check `node_modules/.rs/pins.mjs` before pinning equipment.
- **More movements (feat 693):** `quadruped` `hydrant`, `calf-raise` `hinge`, `bridge` `march`, `lunge` `jump`, `RS_MOTIONS.cuban` (`rot`), `floor-pose` `9090`, `RS_MOTIONS.jefferson`. Don't add `rise` when the keys already stand on the box.
- **Climb, dip, carry (feat 694):** `climb` `legless`, `dips` `behind`, `carry` `cross`. (A trap bar on `shrug` and `carry` was tried and reverted: the trap bar draws at a bar point those movements do not set.)
- **Muscle-up (feat 695):** `pull-up` `mu` (pull, turn over, press out); `cam.dy` lifts the view for movements that finish high.
- **Floor work (feat 696):** `floor-pose` kinds `sptwist`, `fig4`, `squeeze`, `armbar` (it now passes `extra` spec fields such as equipment); `crucifix` `hold`. Lying arms use floor targets, not angles (an angle arm hangs through the floor when the trunk lies down).
- **Yoke, ruck, rope pull (feat 697):** `carry` `rack: 'back'` (barbell grip on the shoulders; the yoke frame comes from the title's implement) and `pack`; `RS_MOTIONS['rope-pull']`.
- **Deck squat, headstand, Roman side bend (feat 698):** `RS_MOTIONS.deck`; `floor-pose` `headstand` (an inverted trunk points leg `f` 180 up) and `romanside` (on the side, a bend is a `lean`, which the roll turns upright).
- **Mace balance, supine throw (feat 699):** `mace-wrist` `bal` (a small sway around upright); the supine throw is the floor bench press with the title's med ball.
- **Options the 3D figure ignored (feat 700):** a fourth review found ~140 rows whose catalogue options only the flat figure read. Now read in 3D: `quadruped` dog/child/rot/crawl/hold and cat-cow by default; `down-dog` held by default, `pike`, `press`; `rotation` seatFloor/iso/orbit; `side-bend` windmill. Audit with `opts.mjs` (scratchpad) before claiming a motion honours an option.
- **Clubs and pendulums (feat 701):** `mace` reads `club` (a wooden club, 62 cm, swelling to the end) and `mode: 'pendulum'` (hanging in front, swinging across). `mode: 'cast'` stays the 360.
- **More ignored options (feat 702):** `bridge` single/curl (ball curls draw the ball under the heels, `onBall`); `machine-abduction` dir -1; `balance` w3; `lsit` boat/seat (on the floor); `mountain-climber` row.
- **Stretches, crow, back lever, skaters, sissy (feat 703):** `floor-stretch` butterfly/straddle; `planche` tuck; `lever` back; `lateral-lunge` jump/walk; `squat` anchor (the sissy squat).
- **Ignored-option guard (feats 703–704):** a burnmachine test fails when a row's option is not read by its 3D motion; its KNOWN list must only shrink. Feat 704 read `side-lying` arm, `kneel-crunch` stand, `mountain-climber` tuck, `sled` pull, `lunge-stretch` couch, `throw` back, `climb` ladder, `paddle` stand.
- **Hammer, burpee load, shoulder, stairs, hand walk, taps (feat 705):** `slam` hammer (handle along the arm, head clamped onto the tyre); `burpee` load; `load` shoulder; `step-up` stairs; `handstand` walk; `mountain-climber` tap.
- **Star, Copenhagen, levers, L-sits (feat 706):** `side-plank` star (top leg to a lifted z) and cope (tilt 0, top leg on a pad box, bottom leg under it); `lever` straight legs by default, `tuck` keeps the old tucked top, `raise` drops the long hold; `lsit` tuck and v on the bars.
- **Speed bag, kicks, pods, rooster (feat 707):** `boxing` speed (stance under `rsProp.bag(58,'speed')` from the bag mod, fists alternating) and kick (a rear-leg round kick replaces the cross); `balance` bosu (`rise: 22` lifts the body, the pad box stays on the floor: props are not shifted by rise) and rooster (knee higher, the same-side hand up).
- **Assist pads, low row, incline row (feat 708):** `pull-up` and `dips` assist kneel (k 92) on `rsAssistPad(J)`, a pad box that follows the knees on a post; `seated-row` low moves the pulley to y 14; `row` recline (trunk 42, legs reaching back; the prone/support mod draws the bench).
- **Swings, clam band, curls, planche (feat 709):** `side-lying` clam draws a band between the thighs (through `J.xf`, the body is rolled); `leg-swing` curl adds a roller pad behind the ankle (machine) or a cable from a low pulley (cable); `planche` without lean is the full straddle planche (body level at shoulder height); `slam` swing ends over one shoulder; `throw` swing is a kettlebell let go at chest height; `rotation` swing is the golf swing (backswing, impact at 0.45, finish).
- **Roc-It rock, loading hug (feat 710):** `rsTrunkDeg(J)` and `rsTurn(q, c, deg)`; machine-press/row rock the trunk (86 / 102) and the back pad lean or chest pad follows it; machine-back-ext rock lifts the feet and footplate; `load` hands sit 22-26 in front so the gear (drawn at the hands) is not inside the body; over pushes the bag up to y 150 by a bar at x 54.
- **Walls, VersaClimber, rope trainer (feat 711):** `climb` boulder (a wall box at x 24-32 with iron holds; with rope, a rope up from the harness), versa (a mast, handle rails and pedal base) and endless (standing, hand over hand on a wooden rope over a small machine). The pins for bouldering, top-rope, VersaClimber and the cable rope climb carry these options; only rope climbs keep the hanging rope.
- **Hip-flexor stretch, rice bucket, low wrist roller (feat 712):** `lunge-stretch` without twist is the low lunge (back shin down, hands on the front knee); `grip` bucket hinges to a bucket on a 26 cm stool; `wrist-roller` low bends the elbows (f-66, e 84), and its props go through `J.xf` so a seated body (spec.low) keeps the roller in its hands.
- **Face-down family (feat 713):** `prone-ext` options: `ball` (draped over a 60 cm swiss ball, feet on the floor; with `ytw` the Y raise, with `superman` one arm and the other leg), `cobra` (hands under the shoulders press the chest up, hips down), `bow` (hands to the ankles, legs kick back), `angel` (hands sweep on a 65 cm arc from the hips to overhead, five keys, `_mSeq`), `superman` (arms and legs lift). With none, the legs stay down (partner-held).
- **Power Twister (feat 714):** its own motion `twister`: two steel halves from handle to a midpoint pushed out by sqrt(32^2 - (gap/2)^2), so a 64 cm bar bows as the hands close. Options `low`, `over`, `behind` ('neck' | 'back'), `wrist` (bar ends 18 cm past the hands), `uni` (bottom end braced at the hip).
- **Front splits, elbow lever (feat 715):** `lunge-stretch` split: feet 168 cm apart, the pelvis sinks from 36 to 13. `planche` elbow: hands at x 40, forearms vertical, the elbows under the belly, body level at elbow height + 6.
- **One limb everywhere (feat 716):** `rsApplyMods` gives every `uni` spec with one arm target a second, resting arm: on a machine the start position (the other lever stays put), a floor body (trunk under 40 or over 140, pelvis under 70, no gear) a hand behind the back, otherwise hanging. Bar-gripped one-arm moves let go with the free arm. `leg1` on a standing move lifts the other foot behind; the box jump takes off and lands on one foot. The ab wheel rolls under the working hand. Scan: `node node_modules/.rs/one.mjs`.
- **More one-limb fixes (feat 717):** `overhead-ext` with `uni` takes an IK hand behind the head on its own side (no oneDb); the leg-press `calf` with `leg1` rests the other foot off the plate; the feet-on-ball mod with `leg1` (face down) lifts the free leg straight, 26 degrees above the working leg's line. `o.archer` (from the name): a floor move's free hand goes to z 82 beside the working hand, and a bar move keeps both hands on at grip 1.6.
- **Rocks and the flag (feat 718):** `leg-raise` `rock` and `prone-ext` `rock` hold the hollow or superman shape and `tilt` it +/-12 or +/-10 degrees about the floor contact. `side-plank` `flag`: the body built face down at height 110 and rolled -90 (rollC 110), both hands IK to a pole at x trunk+58, z 38 (mirrored), so they stack 76 cm apart; key 0 tucks the knees.
- **Clubs in one hand or two (feat 719):** `mace` with `club` takes `one` (or `uni`: one hand 8 cm to its side, the other arm rests, the club at arms[0].grip) or `pair` (hands at z 17, a club drawn at each grip). Without either, both hands share one club at bar3.
- **Push-up width, tibialis raise (feat 720):** `push-up` reads `grip` (hand z 27 x grip, 12-44; close tucks the elbows) and `diamond` (z 5); set per id in RS_GEAR. `calf-raise` `tib`: back to a wall, heels 30 cm out, fdir 0 to 34 with the ankle lifted 0.16 cm per degree so the heel stays on the floor.
- **Deadlifts from the floor (feat 721):** `hinge` `floor` solves the bottom from the bar: hands at y 24 (plates down), trunk 34 (48 with `sumo`), pelvis = shoulders straight above the bar. `sumo`: feet z 38, toeOut 40, arms a 3 (inside the knees). `trap`: no barbell; props draw a hexagon (60 x 68) at hand height, handles at z +/-27, sleeves to z 72 and a plate each side, trunk 44. `stretch`: no weight, trunk -10 with curl, a held fold. Set per id in RS_GEAR; RDLs and stiff-legs keep the plain hinge.
- **Kettlebell passes (feat 722):** new motion `kb-pass` (3D only, pinned in RS_ROUTE): five keys, one hand carries the bell while the other waits, and both meet at each hand-off (s 0 and 0.5 round the waist, 0.25 and 0.75 for `fig8`); the bell is drawn under whichever hand holds it. `fig8`: a half squat, the bell low, the hand-off between the legs.
- **Crunch variants (feat 723):** `crunch` reads `twist` (three keys, curl with twist +32 then -32, `_mSeq` both sides), `vert` (legs IK straight up over the hip) and `frog` (feet together, knee pole out, toeOut 40). Set per id in RS_GEAR.
- **Stances and arms in the squat (feat 724):** `squat` reads `stance` ('horse' | 'goddess': feet z 42, toeOut 4 or 45, pelvis 60-74, trunk upright; goddess arms in a cactus), `chair` (feet together, arms overhead) and `prisoner` (hands behind the head); `lunge` `curtsy` puts the back foot at z -20, crossing behind. Set per id in RS_GEAR.
- **Curl grips (feat 725):** RS_GEAR gives the hammer curls `hammer` (dbAxis x); `biceps-curl` reads `cross` (a -24 at the top: the hand comes across) and `waiter` (one bell, oneDb, dbAxis y, hands together, a -15 to -11).
- **Walks and the elliptical (feat 726):** `run` stands 5 cm up on the belt (B), and the treadmill walks get `walk` in RS_GEAR. `ellip`: five keys round an oval (rx 22, ry 9; `arc` 30 x 5), the feet half a turn apart, each hand 12 cm fore and aft against the same-side foot, pedals and handle arms drawn from the joints; `rev` runs it backwards.
- **Push-up variants (feat 727):** `push-up` reads `stag` (hands 13 cm ahead and behind), `spider` (three keys, one knee out to the elbow at each bottom), `typewriter` (hands wide, pz +15 then -15 low) and `clap` (four keys, the hands leave the floor and meet). Set per id in RS_GEAR.
- **Plank variants (feat 728):** `plank` reads `high` (straight arms), `updown` (five keys, one arm at a time), `lift` (one leg, then the other), `saw` (feet and pelvis 16 cm back over fixed forearms), `jack` (high plank, feet z 8 to 32) and `lever` (forearms 20 cm further forward). Set per id in RS_GEAR; the slider ids add theirs to the existing `sliders` entry.
- **Pull-up variants (feat 729):** `pull-up` reads `lsit` (legs f 92, straight), `scap` (arms straight, the body up 6 cm), `hang` (held at the top) and `ctb` (the top 9 cm higher). Set per id in RS_GEAR.
- **Swing variants (feat 730):** the `hinge` swing reads `hth` (nine keys, two swings, the bell changes hands at each top and is drawn as a prop under the holding hand), `dbl` (two bells, arms a 9), `stag` (back foot half a step behind) and `amer` (top at f 172, wider camera). Set per id in RS_GEAR.
- **Glute and adductor rolling (feat 731):** `smash` reads `at: 'glute'` (sat on the roller, a figure-4 leg, hands behind; a ball with `ball`) and `at: 'add'` (prone on the forearms, one leg out bent, a roller lengthways under the inner thigh, the body shifting sideways with pz).
- **Side-lying and seated smashes (feat 732):** `smash` `at: 'side' | 'ribs'` builds its pose in a frame rolled onto the side and tilted by the trunk's incline about the pelvis (`fr`); hands and feet are written in room coordinates and mapped into it, so the planted forearm and top foot stay put while the body slides over the tool. `addbar`: sat, the leg out, a barbell rolled along the inner thigh. `glute` reads `ball` and `high` and flosses the crossed knee; `calf` reads `cross`. The quad and calf rolls rest on their rollers instead of sinking 3 cm into them.
- **Lunges that step (feat 733):** `lunge` reads `step` ('back' | 'fwd' | 'walk'): five keys a rep, the legs taking turns over the cycle (the second half mirrored), the planted foot never moving in back and fwd; walk runs in place like the carries. `sliders: 'feet'` glides instead of lifting, `curtsy` lands across behind. `warrior` 1 | 2 holds the yoga stances (2 is built across the body: feet at z ±62, pz toward the bent knee, the head turned with hy); `atg` drops the hips forward so the front knee passes the toes. Set per id in RS_GEAR.
- **How a plate is held (feat 734):** RS_GEAR gives each plate exercise `plate` (rim | over | front | up | keep | hug | back | hips | svend | flat | each | pinch). `rsApplyMods` puts the hands where the hold needs them (rim and svend narrow the grip to a plate's edge; the holds on the body turn with each key's trunk angle) and sets `spec.plateHold`; the scene's plate gear then draws one plate from the hands: between them and square to the line joining them (rim), flat against the chest, back or hips, flat (deadlift), between the palms (svend), or one or two hanging from each working hand. `hinge` `pdl` is the plate deadlift, `lunge` `twist` the plate lunge twist.
- **Reach audit (feat 735):** every variation's IK targets were checked against what the limbs can reach (a limb short of its target is drawn stretched toward a point it never touches). The worst were rebuilt: the windmill hinges with the trunk turned (twist -80) instead of leaning sideways; the archer push-up is a wide plank that slides toward the working hand; the V-up's trunk sits up (120); the feet-on-ball modifier pivots a hands-down body about the shoulders and keeps each key's hip-to-foot distance, the ball rolling with the feet; arms that reach forward from a moving trunk (sissy squat, boat pose, the get-up's weight arm) are written relative to the shoulder. Run the audit again after adding motions.
- **Good mornings and back extensions (feat 736):** `hinge` `gm` is the good morning: the bar on the upper back with `barS` computed per key from the trunk angle (5 behind, 3 up along it), `seat` folding over a bench; band, sandbag and mace versions load the same spot. `back-ext` reads `horiz` (a mirrored GHD, legs level), `ball` (a Swiss ball and a wall), `twist`, `glute` and `bar`. A `plate` hold now sets the plate gear itself, whatever the title.
- **Rows (feat 737):** `row` reads `seal` (prone on a 86 cm bench, the bar hanging below its end), `pendlay` (trunk 8, the bar on the floor each rep; `deficit` stands on the generic 8 cm block, the hips 8 lower) and `holdTop` (a 5 s hold, the batwing row); chest-supported rows use `recline`, the Helms and Yates rows `upright`.
- **Squat versions (feat 738):** `squat` reads box, heels ('plates' | 'cyclist' | 'slant'), straddle (Jefferson: the bar drawn front to back between the legs), pins (Anderson, starting at the bottom), ssb and hatfield, belt (plates on a hip belt, `rise` 26 onto two blocks), spanish, garland, hindu, duck (in place), bandsq, cablesq, iso (rack pins above the bar), stagger and quarter (a 1¼ rep through `_mSeq`). Set per id in RS_GEAR (the rack isometric is pinned to a barbell).
- **Carry holds (feat 739):** `carry` reads rack 'rack' | 'shoulder' | 'bar' and 'zercher' (a barbell in the elbows, barS 13,-31), bottomsUp, cross (one overhead, one racked), bagHang, frame / rickshaw / trapbar, pack; a tempo 'hold' stands still. The scene's kettlebell reads `kbHold` per arm ('up' | 'rack' | 'down'; racked sits outside the forearm) and a sandbag takes `gearAt` and `gearAxis` ('x' over a shoulder, 'y' hanging).
- **Running, walking and drills (feat 740):** `run` reads outdoor (no treadmill, B 0; track: a lane), sprint (trunk 76, knee to 50, arms 62/-52, 0.24 s strides), back (walking backward), pack and cuffs, and the in-place drills high, kick, askip and bound (their own keys through `_mSeq`). Set per id in RS_GEAR; systema-breath-hold clears the route's 'hold' tempo so the walk keeps walking.
- **Overhead presses (feat 741):** `vertical-press` reads behind (bar behind the neck at the bottom), arnold (grip 13, elbows forward, opening out), push (four keys: dip 9 cm, drive, press, lower), bradford (front, over, behind, over), seesaw (rel IK, one up one down) and iso (a bar under rack pins); the Z-presses get `floor`, bottoms-up and half-kneeling presses `uni`.
- **Pull-up kit (feat 742):** `pull-up` reads commando (the bar along x, hands staggered, pz ±14 so the head clears alternate sides), towel (grip 22 with dy -26, towels drawn from the bar to the hands, the body 26 lower), weighted (belt, chain and plate), band (looped over the bar under a knee) and fat (thick grips); the eccentric pull-up takes tempo 'slow'.
- **Kettlebell squats and bench setups (feat 743):** the squat's kettlebell arms read the overhead rack (one bell with the free arm out, or `dbl`), `krack` (a bell racked at each shoulder), `bu` (bottoms-up goblet) and `shoulder` (a sandbag via gearAt); `bench-press` reads boards (bar low 23), pins (18, rack pins, starting at the bottom), rband, fat and swiss (grip 24); `chest-press` `wrap` is the band press round the back.
- **The 10-to-2 and the bag spin (feat 744):** `mace` mode '102' keeps the hands at the forehead (z ±8) and draws the mace hanging behind the back, its direction swinging with the hands' z; the Bulgarian bag spin is the rotation motion's `orbit` with its sandbag implement; Persian meels and mugdar jori take `pair`.
- **Ab variations (feat 745):** `crunch` reads bike (twist ±30, the legs swapping in and long), heel (lean ±18), mcgill (one knee up, hands under the low back, curl 0.2) and cocoon (long to a tucked ball); `leg-raise`'s floor branch reads rev (90/90 to knees in, hips up), flag (the body pivoting on the shoulders on a bench, legs f = trunk - 90), flutter, scissor (a ±), wiper (both feet at angle ±55 from vertical) and ballFeet. The weighted crunch hugs a plate.
- **Dips and bridges (feat 746):** `dips` reads rings (rings and straps instead of bars), weighted, band, straight (one bar in front), russian (five keys, onto the forearms and back), shrug (straight arms, `shrug` 5 to -1) and bottomHold (`holdAt: 'bottom'`); `bridge` reads lever, raised (feet on a bench), kneeBand, frog and wrestler (arched onto the head).
- **Push-up variations (feat 747):** `push-up` reads hp (a platform under the hands: pp, rings, trx, kb, yb, bosu, mace, ball, fist, tips; its height sets the top and bottom angles, `one` puts only the first hand on it with a -22 twist, `deep` drops the chest between the hands), lean (1 pseudo-planche, 2 planche lean, 3 maltese), sphinx/tiger, superman, aztec, boxPlyo, hop, backBand, plus/scap, fly and walk. The rig's new `prot` slides the shoulder joints toward the chest's facing (protraction +), and `spec.tips` draws the fingers spread to the floor. A `//` comment in the TRX line had switched off the TRX and ring flies since feat 691.
- **Pull-up versions (feat 748):** `pull-up` now builds HANG and TOP once (with per-hand poles for `mixed`) and reads chin, neutral (handles under a higher frame), typewriter (pz ±26 at the top), around (pz ±22 halfway up), sternum (trunk 125, the lower chest at the bar), gorilla, mid (elbows at 90 degrees), kip (arch and hollow), explode, clap (hands on `to` targets so the release blends), board (a hangboard on a wall) and repeat (7 s on, 3 s off); `mu` with neg lowers only. Towel hangs and the hangboard hangs take their kit.
- **Squat setups and methods (feat 749):** the squat ids that shared the plain back squat now take the squat's own box, pins, heels and ssb; `quarter: 'half'` is 1.5 reps; rsApplyMods reads tempo 'fast' (a 0.45 s drive), cluster (an 8 s rest at the top) and bfr (cuffs at the top of the thighs, or the upper arms); `spec.camber` drops the barbell's ends and plates below the hands.
- **Pulldown attachments (feat 750):** `lat-pulldown` reads latbar (grip 44, ends bent down), rev (20, elbows forward), neutral ('close' V-bar 8, or 24), rope (5 to 18, drawn as rope strands from a knot), dual (cables from pulleys at z ±46), iso ('plate' with a plate horn, 'mts' converging to 22 with a stack; levers from a pivot behind the head, no cable), meadows (one handle, up and across, twist 14), bandOver (kneeling, a band from a high bar), hooks, fat and expander (standing, the cords between the hands).
- **Row handles and machines (feat 751):** `seated-row` reads vbar, wide, dual (pulleys at z ±24), dh (one D-handle, the other hand on the thigh, twist 16 to -10), spider, rot (two handles on a carabiner, drawn) and low; `machine-row` reads hgrip ('wide', 'neutral', 'sup'), cycle (six keys through the three), iso ('plate' horns, 'mts' stacks), high and low.
- **Deadlift setups (feat 752):** `hinge`'s floor branch reads clean (trunk 42, a slow pull), car (handles at 44 on a frame to a car) and axle (a 2.9 cm bar); its standing branch reads rackpull (from a dead stop on pins at the knee). The other deadlifts, the RDLs and the kettlebell swing are REP_STUDIO's 27 hand-solved lifts, which the exercise page shows instead of the routed motion, so they are not changed here.
- **Flies, laterals and pushdowns (feat 753):** the cable `fly` reads seat (seated, cables from behind at 132; dome lifts the hips 6 on a half dome) and incline (the dumbbell incline body between pulleys at the floor); `lateral-raise` reads machine (bent arms on pivoting pads), half (1.5 reps), y, lu (three keys, on overhead) and scap (30 degrees forward); `triceps-ext` reads rope (strands from a knot, the hands spreading), dual, cross (crossed cables: lineFrom z negative) and latbar.
- **Hanging raises and shrugs (feat 754):** `leg-raise`'s hanging branch reads knee, t2b (the trunk reclined to 150 with straight arms, the feet at the bar), wiper (both feet to one side, three keys), twist and chair (a captain's chair, forearms on pads, the shoulders at 174); `shrug` reads trap (the trap bar drawn round the hands), behind, snatch, hooks, fat and kelso (chest on an incline, `prot` 3 to -4: retraction, not elevation).
- **Curl setups (feat 755):** `biceps-curl` reads spider (chest on an incline, the upper arms vertical), drag (rel targets, the elbows back), mid (held at e 90), wide / narrow (abduction 18 / -9), parts (21s through s 0.5), blaster (standing, support 0 over the routed preacher pad; a plate at the elbows on neck straps), fat, dual (floor pulleys at z ±56) and rope; `machine-curl` reads rock (the trunk back to 94 as it curls) and stacks.
- **Hip thrusts and rollouts (feat 756):** `hip-thrust` reads machine (a hip pad on levers to the front), db, kas (trunk 168 to 177), frog, kneeBand and curlpad (on a leg-curl bench, the heels on the roller); `rollout` reads standing (from a pike at trunk -75 to level at 10), diag (three keys, z 40 and -14), raised (the wheel on a bench at 45), wall, bandBack, and holds at the bottom (full length).
- **Calf setups (feat 757):** `calf-raise` reads hack (leaning back 18 degrees on a sled with a back pad, shoulder pads and rails), bandCalf, rackIso (pins at the bar's top height, a 10 s push), wallBent (the pelvis 8 lower, hands on a wall), heelDrop (five keys: up on two, one foot off, down on one), tibBar (seated, the bar over the feet) and heelWalk; the Smith and rack calf raises are pinned to a barbell so the bar sits on the back.
- **Jumps and hops (feat 758):** `jump`'s modes take hold ('db', 'trap' drawn round the hands, 'goblet', 'sumo' with the feet at 26) and two new modes, hurdle (forward over a mini hurdle, tucked, then walk back) and hop (over a plate and back); `lateral-lunge`'s jump reads two ('hurdle' or 'kb', both feet), oneLeg, boxSide (up sideways onto a box), ski (skis and poles, carving) and glide (skating strides, no flight). The 180-degree jump is left alone: the rig has no whole-body turn.
- **Bikes and ropes (feat 759):** `bike` reads stand (pelvis over the cranks, pz swaying with the pedals), fast, recline (a recumbent: its own crank ahead at hip height, a backrest), air (handles on levers moving opposite each other, a fan), road and mtb (a bicycle drawn with two wheels, drops or wide bars); `rope` reads lat and fb (two turns a loop, a hop to each side or front and back), swing (no jump, the rope circling beside the body), heavy (a thick rope, 1.6x slower), cordless (balls on cords) and fast.
- **Wrist work and club presses (feat 760):** `wrist` reads behind, fingers, dev ('radial' / 'ulnar', an end-loaded stick drawn from J.s) and prosup; `RS_GEAR` `imp` names an implement outright when the title does not (the club presses), and the club's direction reads `spec.clubFlag` (level, out to the side) and `spec.clubSnap` (back, then up over the last 30 per cent).
- **Leg machines and sissy squats (feat 761):** `leg-extension` reads toes ('out' 35 / 'in' -15 on toeOut), stacks, bandExt (one leg, a band to an anchor behind) and rock (trunk to 114); `leg-curl` reads toes, mid (k 84), floorBand (face down on a mat) and dbFeet (a dumbbell along the shins between the feet); the squat's sissy branch reads sissyBench (a calf pad and foot roller drawn from the shin), sled, deep, and holds at the bottom.
- **Sit-ups and burpees (feat 762):** `situp` reads janda (no anchor, a strap behind the calves), decline (a bench rising 20 degrees to hooked feet), rollup (legs long, arms overhead to past the toes), toss (a ball overhead, thrown) and ybell (at the chest; 'press' adds an overhead key); `burpee` is a list of named poses (stand, reach, squat, plank, chest, air, load, tair, tland) joined in order, each step one phase, so a variant adds or drops steps instead of splicing keys: pushUp adds chest-down and push-up, noJump stands up instead of jumping, travel ('box', 'broad', 'bar') stands, loads, jumps somewhere and goes back, bagUnder draws a sandbag under the chest, and sitout is its own loop (all fours, a leg threaded through to each side). A sequence's `main` is always a [first, last] pair of row indices: rsKeyTimes reads both, and a single index put every key frame on one instant.
- **Mobility drills (feat 763):** `mobilize` reads kind (boxpigeon, chair4, kneepull, hipdist, quadir with band, kneedrop, proneir, split, ballerina, calfwall, strap, gap, point, toes, ankle with band 'front' / 'back'); a kneeling hip is placed by the thigh's angle about a knee on the floor (kneeHip), and a middle key M keeps it on that arc. rsApplyMods reads `floss` ('knee', 'thigh', 'calf', 'ankle'): a teal band just outside the first leg's own surface (red is the working-muscle glow, and a band inside the surface is hidden). `lunge-stretch` reads kneel (the back foot held in the same-side hand) and band (from the back thigh to a post ahead). The foot is drawn rigid, 20.5 cm to the toe tip, so a tucked foot sits at fdir -76 with its ankle 19 cm up, as in the plank.
- **Upper-back smashes (feat 764):** `smash` at 'back' reads how (ext, dball, one, rock, side, over, ir, plate, bar, wheel, keg, anchor, rotator; peanut keeps the roll on two taped balls). A trunk resting on a tool whose top is at y has its line at y + 9 there; tv() gives the trunk angle from the hip to that contact, so the back stays on the tool as the hips move. An arch is as deep as leaves the head just on the floor (curl -0.26 over a roller, -0.05 over balls). New `at` values: triceps (side-lying, the bottom arm overhead on a ball, the forearm turning about an elbow resting on it), lowback (double) and kneegap.
- **Wrist roller (feat 765):** a stripe on the roller turns six times over the climb (J.s) and the cord leaves its far side (its near side for rev), so the direction shows. `wrist-roller` reads rev, under (palms up, the low arms), over, fat (radius 3.6), rack (a long bar on uprights through the hands), band (to a floor anchor), cable (to a low pulley and tower), ladder and iso (_mSeq rows; iso sets holdAt 'p1' so a held tempo holds the halfway row), ecc (its cue; the slow tempo its name gives it doubles the unwind) and two. The first 'steel' cap stays the roller.
- **Calf, shin and hamstring smashes (feat 766):** `smash` at 'calf' reads how: ankle, ham, monkey, shin, shinchair, balls, partner (drawn without the partner, as the earlier partner drills), saw, whack; plate and bar keep the roll (a plate across the shin; the calves over a loaded barbell 22.5 up, leaning back further so the hands still reach the floor). Prone legs reach straight (ankle 88.2 from the hip) so the knees rest on the floor instead of sagging into it.
- **Quad, hip and shin smashes (feat 767):** `smash` at 'quad' reads how: knee, supra, psoas, pec, bar, partner, shin. Face down, an angle-form knee bend drives the heel into the floor, so a heel lifting about a knee on the floor is a target on an arc (arcKeys): seven keys, the knee a hair short of full reach, each pole aimed at the knee's resting point (straight down while the leg is nearly straight, where the aim is noise), starting from a relaxed leg 14 degrees short of straight. Face-down feet lie pointed (fdir 180).
- **Kettlebell cleans and snatches (feat 768):** `oly` with a kettlebell (not a jerk) is a swing: a sequence of named poses (hike, floor, hang, snap, rack, dip, over, squat) read from dbl, bu, dead, hang, snatch, half, press, over and armor. The renderer takes `spec.kbDir(J, i, arm)` for a bell whose direction changes through the rep: hanging until the hand punches through, then outside the forearm in the rack and behind it overhead (bu: along the forearm, standing on the hand). The rack keeps the upper arm down the ribs with the hand at the chin, or the elbow flares out. A kettlebell jerk racks with kbHold 'rack'.
- **The swing family (feat 769):** a swung bell continues the arm (kbDir 'line': from the shoulders to the hands, or one arm's shoulder to its hand), and two hands on one bell close in (a -12). `hinge` swing reads stop, walk (legs given as pairs with fdir in every key, so the stance can change), ship (hands placed: an angle-form arm does not follow the trunk's twist) and combo. `oly` with a kettlebell reads h2h (both hands meet on the bell at each hike; the bell is drawn as props under the hand that has it), flip (its snap pose points the bell straight up, mode 'sky') and chain. Between two poses whose bell directions are near opposite, the bell swings out on the way in proportion to how opposite they are, so the blend never passes through nothing and never switches path mid-way.
- **Get-ups (feat 770):** `getup` rests the bell behind the wrist with kbDir (kbUp alone stood it on the fist: bu keeps that); half and situp take the first three or two positions; bent starts the weight arm bent (rel targets 32 and 50 above the shoulder) and presses it out; stand draws no bell.
- **Breaths and habits (feat 771):** `rest` reads br: sigh (long), 478 and res keep the seat or mat and change only the rhythm; vac, sleep (nap), roll (the roll transform about the body's own line, rollC 11), drink, shake, cold (an opaque steel tub hides all but the shoulders) and sauna (a narrow wooden wall, shown from the side) have their own bodies. A standing pose whose row also says sit needs seat 0, or rsApplyMods sets it down on a stool.
- **Club patterns (feat 772):** `mace` with a club reads pat (mill with side, altmill, shield, ordshield, order, flag, booster, swipe with plus, halo, anyhow, gama, side, cross): flow() takes poses of [t, arms, direction (or one per club), body], and the club turns between them the way the kettlebell does (a bulge out when two directions oppose). The 360 reads side ('in' / 'out': the club enters the back arc inside or outside the shoulder) and rock (a slow drop and catch); arm circles route to `mobility` with imp 'club'.
- **Mace patterns (feat 773):** `mace` without a club reads pat (tomahawk, insout, switch, bull, flowm, curl with pop, hammer, dig, chop, shovel, rainbow) through the same flow(), and coil (a 72 cm lever and the hands nearer the head). The curls and chops route to `mace` rather than a dumbbell curl or rotation. `mace-wrist` reads lever ('front' or 'side': a hanging arm, the mace levered from below level to eye level). Option names that the shared modifiers already read (ball, alt) are avoided: the ballistic curl is pop.
- **Cable presses, laterals and turns (feat 774):** `chest-press` reads angle ('up' / 'down': the press path and the pulley height for each hand's cable) and serr; the expander routes to its wrap. `lateral-raise` with a cable reads lean, behind, cuff and fm (one arm, a cable from its own pulley). `rotation` reads punch, pdrot, lm ('180' / 'low', the landmine gear) and plane 'mid' (level). A negative twist turns the chest toward +z: reaching to the left wants a positive one. The wide rotation stance (zs 20) stands at most 94.7 high, so its standing keys sit 1.2 below RS_HIP.
- **SkiErg and skiing (feat 775):** `ski-erg` reads erg (two cords from its own tower, a deep hinge) and xc (skis on snow; each pole runs from the hand to the snow 140 cm away, behind the hand).
- **Ball bridges and wall squats (feat 776):** `bridge` reads sbk ('sh', 'heel', 'march', 'ext', 'tilt'): each draws its own 32 cm ball (27 cm for the heels) and says onBall, so the shared stability-ball rule leaves it alone. With the heels on the ball the trunk pivots about the shoulders; the legs only stay straight if the ball rolls out 6 cm as the hips rise. `mobilize` kind 'wallsq' lies with the feet on a wall; rot 'er' / 'ir' turns the knees out or in (the feet go wider for 'ir' so the knees meet without crossing).
- **Cleans and box drills (feat 777):** `oly` reads from ('hang' / 'blocks') and squat for cleans. Any oly key with a shrug (the jump at the top of the pull) stands on the toes with straight legs (pelvis RS.ankleY + 93), and every other non-jerk key gives fdir 0 so the feet blend. `jump` reads depth ('jump' / 'drop'), snapd and boxover. The box jump-over travels sideways with pz and is seen from the front: the camera never follows the figure (track only sets the traced point), so anything that travels must come back in view. Feet cross a box edge only above the box top; the test checks every frame.
- **Turning (feat 778):** a key's `yaw` (degrees) turns the whole body about the vertical through the pelvis, through `J.xf` after any roll or tilt; props stay put. Give it on every key (0, 180, 360): a missing one blends from zero. A pose turned 180 about its own pelvis keeps its world pelvis, so to mirror a facing-forward pose about x = M, translate the pose so its pelvis sits at 2M minus its own x, then turn it. `cam.dx` is in screen pixels (about 0.62 px a cm at k 0.46), not centimetres.
- **Travelling walks (feat 779):** `lateral-lunge` walk reads style ('side', 'monster', 'carioca', 'stairs'). Feet are placed in world coordinates and turned into the body's frame by the key's yaw, so a planted foot stays planted while the hips turn; twist equal to yaw keeps the shoulders square. A foot stepping onto a stair is lifted clear at the higher stair's edge, not halfway between footfalls. In the front view, `cam.fx` (screen px) shifts the picture sideways.
- **Squat setups and floor stretches (feat 780):** `bosu` is rig-wide (rsApplyMods, like deficit): a standing spec with its feet on the floor rises 22 cm onto a drawn dome. `squat` reads pry, breath and stance 'horse'. The club pendulum reads squat. `floor-stretch` reads saw, strap and hamband ('back' / 'side'); hamband avoids the name floss, which rsApplyMods already reads. A second arm's target z is mirrored, so the same target puts both hands out to their own sides.
- **Floor poses, L-sits and dead bugs (feat 781):** `quadruped` child reads 'puppy', 'frog' and 'super' (with band); `lsit` reads pike and straddle, and its top key fits the hips to straight arms on the bars (at exactly the arm's full length the rig reads out of reach). `dead-bug` alternates sides (key 0 one pair, 0.5 the tabletop, 1 the other pair) and reads pil ('single' / 'cross'); the Pilates rows are pinned, because the router gives the single-leg stretch the rig-wide leg1.
- **Step mill and crawls (feat 782):** `step-up` reads mill (1, 'skip', 'kick'): the stairs are props that scroll by J.s, so the planted foot rides its stair at constant speed while the swinging foot lifts back off its sinking stair, passes above the next and lands on it a beat early. Row times follow s, so the stairs sink at one speed. Check a foot against a stair from heel (ankle - 5) to toe (ankle + 15.5), not by the ankle alone. `quadruped` crawl reads 'side', 'tap', 'drag' and 'slide'.
- **Flows on hands and feet (feat 783):** `down-dog` flow ('worm', 'walk', 'sun', 'elephant') builds keys from world positions: fit() puts the hips where straight legs from the rear foot meet the trunk from the shoulders, hips above the line. A fold passes through a hinge with the hands at the knees, or the hand target drops faster than the shoulders and overreaches. A foot turning from on its toes (fdir -78) to flat on its top (upward dog) goes to -180, not 180, so it rolls over the toes the short way.
- **Push-up, TRX and crunch variants (feat 784):** `down-dog` press reads hindu, elev and yb; `suspension` reads power (one strap, uni, the trunk twisting) and burst; `situp` decline reads sicilian. The TRX rows are pinned in a later S(ids, mode, extra) block, which overrides anything set before it, so their options go there.
- **Back extensions, reverse hypers and GHD sit-ups (feat 785):** `back-ext` reads sorensen and superman; `reverse-hyper` reads band and strict; the GHD sit-up reads steep. The weighted GHD sit-up uses the rig-wide plate 'hug'.
- **Leg press placement and ball crunches (feat 786):** `leg-press` reads feet ('high' / 'low': the feet move 12 cm along the platform's face, which is drawn from the ankle minus that offset so it rides where it always did) and rock (the Roc-It's pads follow the back). `crunch` reads sbc (1, 'decline', 'side') and squeeze; both say onBall, so the shared stability-ball rule does not add its own ball.
- **Side-lying and prone shoulder work (feat 787):** `side-lying` rot ('er', 'sleeper', 'reverse') gives targets in the body's own frame before the roll: world (x, y, z) is (x, z + 20, 20 - y) there (rollC 20), the belly faces world -z, the top arm is the second. A forearm turning round a pinned elbow needs keys along its arc, worked from the rig's real lengths (upper arm 34, forearm to the grip 33.8): a straight blend between two ends cuts inside the arc and drags the elbow (the W raise too). `prone-ext` reads locust and incline; `rear-delt` reads trap3 and w.
- **Handstands, dips and the ice-cream maker (feat 788):** a spec that draws its own wall says ownWall, and the rig-wide wall stays out (the handstand push-up had one behind and one in front). `handstand` reads stay (with chest) and climb; `dips` reads lowbar and lock; `lever` reads icecream.
- **Skin the cat and the lying curls (feat 789):** `lever` skin turns the trunk 90 to 420 degrees with a key every 30: the hips blend in straight lines between keys, and at wider steps the shoulders swung 25 cm from the bar. `biceps-curl` lie ('bench' / 'floor'). A non-local arm angle f of 0 is straight down in the world; lying back, a curled forearm swings toward the head (hint -x).
- **Skull crusher and Bayesian variants (feat 790):** `skull` reads jm, pulley and inc; `biceps-curl` reads bayes. The catalogue routes every Bayesian and blaster cable curl with support (the preacher pad); RS_GEAR sets support: 0 for those that stand.
- **Plank rows (feat 791):** `mountain-climber` row reads drag, mace, pushrow and yb. A planted hand holds its implement at the implement's handle height (dumbbell 6.5 cm, kettlebell 21 cm, the bell drawn 11.5 cm below the grip) and the plank angle rises to keep the arm geometry: asin(sin 20 deg + lift / (shank + thigh + trunk)). Plank pelvises sit 1.5 cm short of the legs' full length, since a foot set wider than the plank line was out of reach.
- **Grip tools (feat 792):** `grip` reads tool ('fband', 'ring', 'trainer', 'claw', 'clawOne'). The tools are props drawn at the grip each frame from J.s; a finger pressed one at a time is a bump over its own slice of s. The camera closes in with cam { k, dx, dy, fx }: dy lifts the frame (OY = 268 + dy), fx centres the front and back views.
- **The hand turns (feat 793):** spec.hand is the turn from palms up (0) through thumbs up (90) to palms down (180), a number or (J, i) => number. rsHandFrame builds K (the back of the hand), T (the thumb, along the grip) and C (the fingers) from the forearm; dbAxis 'hand' lays a dumbbell along T. Without spec.hand the hand stays world-fixed, knuckles forward and thumb in: an overhand grip whatever the forearm does. `biceps-curl` reads rev, ez, zott and pivot; `machine-curl` reads rev and hammer. A capsule seen exactly end on had a zero normal and drew nothing; it now draws as a disc.
- **Grips by name (feat 794):** RS_HANDS[motion](o, spec) gives spec.hand after rsApplyMods, for movements whose grip is an option (pull-up, lat-pulldown, machine-row, row, triceps-ext, skull). A movement that sets spec.hand keeps it; null keeps the world-fixed hand.
- **Snatch starts and kettlebell deadlifts (feat 795):** `oly` snatch reads from ('hang' / 'blocks') and muscle; `hinge` floor reads suit, stag and dbl, and a kettlebell's handle sits 21 cm up so the bell rests on the floor (the rig hangs a bell 11.5 cm below the grip, radius 9.2). One bell in two hands needs the arms adducted (a: -12).
- **Front squats, the V-crunch and the camel (feat 796):** `squat` reads frank (angle-form arms; the bar still placed by barS) and jdip (its own four keys: stand, dip, drive on the toes, settle, so the loop closes on the same pose); `leg-raise` fold reads vc; `floor-pose` has kind 'camel' (a negative curl arches the spine).
- **Paces (feat 797):** `run` reads pace ('easy' / 'tempo'), trail and curve; `row-erg` reads spm (catch 0.3 x (24.5 / spm)^1.5, drive 0.85 x (24.5 / spm)^0.3, the recovery the rest of 60 / spm; 24.5 keeps the old timing); `bike` air reads rpm (each half-turn 30 / rpm).
- **Windmills, carries and tibialis raises (feat 798):** `side-bend` windmill reads low2 (kbHold ['up', 'down']) and bent (its own four keys; spec.kbDir blends the bell from the rack onto the back of the forearm); `carry` reads fat and hooks (props at each grip); `calf-raise` tib reads tibPull ('band' / 'cable'); a leg's fd is the foot's direction, so the forefoot is ankle + fd x 14.
- **Ab machines and the reverse hack squat (feat 799):** `machine-crunch` reads mts, rock and oblique; `hack-squat` reverse leans the rails forward (lean -30), flips the pad normal to the front and starts the hips behind the feet.
- **Stability-ball drills (feat 800):** `down-dog` pike reads walk (walkPush) and tuckPike; each sets onBall and draws its own ball, since the shared ball rule only lifts a plank's feet onto one. A walk is keys where one hand moves at a time while the body slides between poses.
- **Around the world and the band crunch (feat 801):** `around-body` reads atw (the plate circle; not 'plate', which rsApplyMods already reads) and sbag; `kneel-crunch` reads band (equip band with lineSplit: two strands, no handle bar).
- **Step-up variants (feat 802):** `step-up` reads dip ('patrick' / 'poliquin') and over. The step-over moves the pelvis sideways with pz (front view) through five poses and back through the same five, the other foot leading; the second leg's target z is mirrored, so its world z is written negated.
- **Standing post, tension wave and the side-plank reach (feat 803):** `taichi` reads form 'post' and 'wave'; `side-plank` reads reach. The side plank is posed in a rolled body frame, so arm angles are best checked in world space through J.xf: the chest faces +z, and the top arm threads under at a -110.
- **Shuttles and suspension rows (feat 804):** `run` reads shuttle (sprint keys with yaw 0, a plant at 90, sprint keys at 180, a plant at 270, ending at 360 so the loop closes); `suspension` reads mid (a negative depth: a more upright lean) and ringsS. A plant's touching arm stays in angle form like the strides' arms: the two forms do not blend.
- **Ab machines on the floor crunch (feat 805):** `crunch` reads coaster and lying; lying uses rise (38) and places its roller through J.xf, since rise lifts the body but not the props. dragon-crunch routes to the GHD sit-up.
- **Single-leg hip thrusts (feat 806):** the shared one-leg rule gives a hip thrust's other leg f 88, k 4 (extended in line); other machine moves keep the thigh level and the knee bent. `bridge` reads anchor (a roller over the feet).
- **Mace curl grips (feat 807):** `mace` curl and hammer set spec.hand (0, 180 with rev, 90).
- **Sumo squats (feat 808):** `squat` reads sumo (feet at 36, toeOut 45; with a dumbbell, oneDb on dbAxis 'y'). The TRX block's G() assigns RS_GEAR[id] = { straps } outright, so a TRX id's own options are set after it.
- **Walks (feat 809):** `run` walk reads ivl (rows over the same two stride keys at two speeds: a row from 1 back to 0 is a second step) and pace 'easy'; walks have their own cues.
- **Two-hand press and the hill (feat 810):** `vertical-press` reads both (grip 6, oneDb on 'y', the lockout 2.5 cm lower since the arms angle in); `run` reads hill (a slope rising 0.18 per cm drawn as caps; the feet and pelvis lifted to it).
- **Curl squat (feat 811):** `squat` reads curlUp (one bell: the working arm hanging at the bottom and curled at the top, the other hanging; spec.hand 90 with dbAxis 'hand'). Write cue apostrophes as words or escape them in the JS itself: a Python triple-quoted ' arrives as a bare quote.
- **Club presses (feat 812):** every club press carries imp 'club'; without it the press drew dumbbells.
- **Named implements (feat 813):** a scan of every id naming a club, mace or kettlebell against what its spec draws found eight that drew something else; six are routed to their implement (`slam` reads maceHead), kb-turkish-stand is bell-free by its own description, and kb-man-maker stays on dumbbells (the burpee has no kettlebell form).
- **Sandbags, the landmine windmill and throw reach (feat 814):** imp 'sandbag' / 'landmine' swaps the implement in; the throw's start and the swing toss's top had the hands at exactly the arms' full length (read as out of reach), now 2 to 4 cm inside it. Still to do: the sandbag drag, and the banded variants that draw no band (nordic, kickback, seated abduction, lunge, pistol).
- **Bands on any movement (feat 815):** rsApplyMods reads bandTo [part, anchor] (part chest, hip, ankle0/ankle1; footHands and knees need no anchor) and draws the band, with a post under a low anchor or a bar at a high one. `machine-abduction` reads mini (no machine pads); `lunge` reads handsUp.
- **Holds (feat 816):** a scan of ids naming a hold, iso or static for a phase of 6 s or more: the Hercules hold and the power-twister iso hold now hold; the plate-loaded and MTS iso machines are iso-lateral (each arm on its own), not isometric.
- **Inclines and declines (feat 817):** a scan of every incline and decline id's trunk angle; the machine presses differ by their press angle and pass. `fly` reads a negative tilt (the decline bench); `front-raise` reads chestDown (not 'prone', which the router turns into a chest-pad support); `run` walk reads hill (a 12 percent treadmill deck).
- **Standing pulldown (feat 818):** a scan of seated and standing ids by hip height; `lat-pulldown` reads stand (a split stance, no seat). The standing ball rollout is still at kneeling height: the rollout's standing option breaks with the ball.
- **Kneeling Jefferson curl (feat 819):** a scan of kneeling ids for a knee down; `jefferson` reads kneel (from kneeling the bell meets the floor early, so at the bottom the arms angle forward to rest it there).
- **Special bars (feat 820):** a scan of EZ, trap, safety, Swiss and axle ids; `cuban` with a bar brings the row and rotation forward so the bar clears the face; axle is now rig-wide for barbells (rsApplyMods). The EZ bar itself is still drawn straight.
- **Named implements, again (feat 821):** a scan of titles naming cable, dumbbell, barbell, kettlebell or Smith against what the spec draws. `lunge` reads cable (lineSplit from two low pulleys); `release` reads at bbpec (supine on the floor, the bar on the chest at the bench's touch height, the elbows toward the feet so they stay above the floor); `inverted-row` reads smith.
- **Overhead squats with no bar (feat 822):** a scan of overhead ids for hands above the head. `squat` with rack overhead and no bar or bell reads maceUp (the hands close, a vertical mace drawn as props; routed with no equipment so the flat mace implement is not drawn), straps (TRX) or neither (a ball); `shrug` behind with a cable puts the pulley behind.
- **Reach sweep (feat 823):** every id checked for limb targets past reach (rsIk3 wrapped to record L - la - lb). The rig-wide grip multiplier widened the hands after a motion had placed its bar for a normal grip: `lat-pulldown` reads o.grip itself and rsApplyMods skips it. `push-up` pose takes pz (the sideways slide) and brings the pelvis toward the planted feet; `row` reads crossStart; the `lunge-stretch` twist key is -40 (it rotated away from the reaching arm) and it reads lizard. Gaps under 1 cm remain on some lockouts and holds.
- **Reach guard (feat 824):** the rest of the sweep's gaps over 1 cm fixed (90/90 hands, the oblique rollout's wheel, the rice bucket's depth, the load family's standing hips), and a test now walks the whole catalogue (9 frames each, about a quarter of a second) failing any id whose hand or foot target is more than 1 cm past the limb. Gaps under 1 cm remain on some lockouts and holds.
- **Floor sweep (feat 825):** every id checked for joints below the floor (head 10.8, knee 4.5, ankle 3.5, elbow 3.5 and hand 2 cm of radius, through J.xf). `situp` ybell (and `deck` in 826) hold the chest offset turned with the trunk: a fixed world offset put the bell under the floor lying flat. The one-arm rest rule gives a supine lift with a weight a hand on the bench by the hip. `bridge` wrestler and the floor-pose headstand raised to rest on the head; the frog's chest up so the elbows sit under the shoulders; the wheel, headstand and Hindu push-up elbows point up; `pull-up` towel bends the knees.
- **Floor sweep, continued (feat 826):** blended straight between two keys, a hip that should swing about a planted knee pulls the knee into the floor: the kneeling `squat` and the `quadruped` child's pose now have a middle key on the arc. The front splits' back foot is placed from the hip height so the shin lies flat; the `side-plank` Copenhagen (tilt 0) needs a 90-degree bottom elbow; the sit-out's planted knee points out to the side.
- **Floor guard (feat 827):** prone hands-under-the-forehead poses get a slightly upward elbow pole (the shoulders sit only 12 to 16 cm up); `side-lying` leans -6 (the shoulders are wider than the hips); `rest` roll raises rollC with the roll; the `getup` looks level while lying; the 90/90's back-leg pole pointed inward (the second limb's pole z is mirrored too). A test walks the catalogue (9 frames, about a quarter of a second) and fails any joint more than 4 cm into the floor.
- **Backward knees (feat 828):** a key's pelvis sits at full leg length on a plank line, but blended straight between two keys it falls a few millimetres short (a chord of the arc), and the leg's pole decides which way the slack bends the knee. The prone toe-supported legs (`push-up`, `plank`, `planche`) had pole [0, 1, 0], up, which bent the knees 5 to 9 cm backward mid-rep; they now point toward the floor. The spiderman's swinging leg keeps a sideways pole so its bent knee does not sweep through the floor. A test checks every push-up and plank.
- **Backward knees, continued (feat 829):** the other prone straight legs (`burpee` dn, `mountain-climber`, the `down-dog` ball walkouts and pikes, the `handstand` wall walk, `planche`, `bw-tri`) point the knee pole toward the floor; `balance` w3's lifting leg starts with a standing pole and only turns down once it is behind. A knee-direction sweep that compares the bend with the chest's facing misreads pikes, forward folds and seated straddles (the hips flexed past 90): those knees bend the natural way.
- **Straight legs lying face down (feat 830):** `release` face down places each key's feet from its hips (88.35 from the hip, just short of a straight leg): a fixed foot target 4 cm short of reach bent the knees 10 cm up. Pointing the pole down instead would have put the knees through the floor.
- **Side-lying variants and the drags (feat 831):** `side-lying` reads jack (legs f 88: the angle-form leg's zero points down before the roll, so a leg along a lying body needs about 90 of hip flexion), raise (the top leg, f 98 for a little extension: in this frame the belly faces -z) and adduct (the bottom leg, a negative, the top foot planted in front). `sled` pull reads sbag; its camera was dx 70, which put the sled past the right edge, now -60.
- **Pinned elbow after the lean (feat 832):** side-lying 'er' centres its elbow arc on the top shoulder; feat 827's 6-degree lean moved that shoulder 5.4 cm, so the hard-coded point is now derived from the lean (the feat 787 test caught the elbow drifting 4 cm).
- **Squats show what they say (feat 833):** the sissy squats' keys now run from the bottom (s 0) to the top, the rig's phase order. They used to play every phase backwards. Free-standing, the heels rise high (55 degrees, 70 in the deep version) through `onToes`, which raises the ankle just enough to keep the toes on the floor, so the ankle stays within what an ankle can bend. A middle key built with `rsMixPose` keeps the toes on the floor all the way down, and the hold is held partway down. The bench keeps its feet flat under the roller with the calf pad behind the calves. Zercher bars and bags sit in the elbow crooks (`zArm`/`zBar`), the mace head rests on one shoulder (`maceRack`), the Hatfield squat gets the safety bar's handles, and the band squat's band wraps the body in violet. The snatch balance gets its own sequence (`sbal`), with the bar passing behind the head both ways. Front-loaded, cable and prisoner squats bottom out with a tall trunk, and the Smith bar stays on its rails. The rack and band isometrics push into what will not move, and holds, tempos (`tempoT`), box, kneeling, wall and ball-wall squats get their own phases. The ball wall squat (`sb-wall-squat`) is now squatted for reps; its title had made it a 10 s hold. The prying goblet's hips shift 6 cm away from the knee being pried while that elbow presses the knee out.
- **Swings, floor lifts and hinge drills (feat 834):** the arm on a one-arm or hand-to-hand swing now comes in to the midline at the hike, and the hand-to-hand bell follows the arm's line, so bells pass between the knees instead of through them. The double swing takes a wider stance, and pirate ships swing on straight arms along an arc (17 keys, elbows at 158 degrees or more). Floor lifts start on the floor: a sandbag or mace lies in front of the toes and the knees move back out of its way on new middle keys, a landmine plate rests on the floor, and a single bell hangs in front of the thighs at lockout. The band good morning, standing hamstring stretch (with a box), TRX hip hinge, pull-throughs (anchored behind) and clubbell swing (a frontal-plane arc that goes overhead, hands kept in front of the face) each get their own keys. Floor cues now name what is lifted.
- **Vertical presses on their own kit (feat 835):** RS_MOTIONS['vertical-press'] now draws the landmine and viking presses itself (equip 'none'): a fixed floor pivot, a constant bar length, both hands cupped on the end or on a T-handle, and a lockout in front of the face. The shared landmine slid its pivot along with the hands. Kettlebells rack on the forearm through kbDir and a hand turn, with a mid-press key so the bell passes beside the head. kb-press and kb-push-press use one bell, and the see-saw got a middle key. The seated trident (o.trident) sits in a floor straddle with one bell: it leans back, presses away and twists left, then right. Maces (o.maceUp) stand upright, ball on top. Smith presses (o.smith) keep the bar x fixed so it rides the rails, and the shoulder press is seated. Plates (plate 'rim') and the log rack in front of the chest, and the log is push-pressed. Cable presses come from a low pulley on each side, the band from under each foot. Also new: fat grips (o.fat) and a one-dumbbell half-kneeling press.
- **Rotations turn the hips (feat 836):** RS_MOTIONS.rotation now places each turn in the world. `yaw` turns the pelvis, and the helpers W/inW convert planted feet, hand targets and the cable anchor into the turned body's frame. The back foot comes up on its ball, and the hands of a chop follow an arc at arm's length instead of the straight line between its ends (that line folded the elbows to the chest). The rotation also gets its own branches for the Russian twist (seatFloor: weight beside each hip, or held at the chest, the Swiss ball, the mace, the Roman chair), the Swiss-ball seat, the torso machine (station), the spinal stretch (crossLeg), the Pallof press with a turn (isoRot), the row (rowTurn), the YBell punch (ybPunch), throws at a wall (throwTo), the uppercuts (maceUp, lowHinge), two dumbbells (pairDb), the bench around-the-world (benchArc), the mace halo (maceHalo) and the bag spin (bagSpin). Before this, all of them were drawn as the standing cable chop or the generic halo, and options set to 'none' or 'machine' fell back to a cable.
- **Curls set up and held as done (feat 837):** biceps-curl gets a seated concentration pose (conc: on a flat bench, the working elbow on the inner thigh, the free hand on the other knee). A rigid bar, a plate rim or the waiter's one bell now gets nine keys whose elbow-bend plane keeps each hand's distance from the middle; the hands used to slide up to 18 cm along the bar. The arm-blaster plate wraps the waist and reaches behind the elbows, hung on neck straps. The lying floor curl drives the arms by angle, so the upper arms stay vertical. A band is stood on, with a strand from under each foot to each hand. Fat grips follow the dumbbell's handle. plateTop draws a plate pinched by its top rim that turns with the forearms; equip is 'none' so the title's plate gear stays off, and its gear line sits after the feat 734 plate holds, which would otherwise give it 'rim' back. Cues name the hold. Gear sends the blaster, hammer, alternating, reverse and one-arm ids to their setups, and the isometric hold to dumbbells.
- **Maces and clubs go round the head (feat 838):** RS_MOTIONS.mace gained seq() and ring()/loop(). seq() builds poses on the handle: the grip's middle, the shaft's direction, both hands stacked or one alone, elbow poles set from where the hands are, and the shaft turning by slerp. ring()/loop() take the hands round the head, from the chest past one ear to behind the crown and on round, with the ball able to trail the hands. The 360s, the two-handed club cast, the 10-to-2 (hands now beside and over the head), insides/outsides, hand switches, the bull skull, the flow, the tomahawk, the hammer curl and a new mace side pendulum all use them. The barbarian swing chains 10-to-2s into a 360 (`chain` option), and the implement is now placed through J.xf, so a kneeling mace stays in the hands. Before this, the 360 went straight back over the crown, through the head and spine, and turn() swung shafts forward through the chest and thighs.
- **Bench press (feat 839):** a barbell keeps one grip in both keys, and the lockout height is worked out for that grip (o.grip included). The elbow pole aims about 45° from the ribs at any bench angle. o.smith runs the bar straight on its rails with no J-hooks. A decline hooks the shins under a roller and lowers to the lower chest. o.ball sets onBall and puts the ball under the shoulders (head resting on it, hips bridged; on the incline, hips dropped). o.squeeze, o.turn and o.swiss set their hand turn and dbAxis, and o.swiss draws the Swiss bar. o.toss throws the med ball clear of the hands through gearAt. o.sang draws two shields on handles: its hands are set in room coordinates and carried into the rolled body's frame, so the forearms stay beside the shields as the body rocks. Floor presses come down until the upper arms touch. Each variant builds its own cues: bar, bag or bells; the chest spot for the bench angle; pins, Spoto, Larsen, Smith, decline and pause.
- **Carries (feat 840):** the walk is now one stride cycle, with mid-stance keys and s 0 = s 1 (before, two stride poses were played forward and back, so both feet passed on tiptoe). Bear hugs place the bag or keg from the hands (gearAt), with the forearms across it and the hands clasped below. The Zercher rests the load in the crooks with the elbows in front. Conan's wheel gets a post, an arm and a loaded-end prop (wheelP). Goblet and hugged bells are one bell between the hands (kbOne). Overhead bells rest behind the wrist (kbDir). Still holds pick the load up from the floor, with a deadlift start and the knees inside the arms (or clean the bottoms-up bell), and have their own cues. A bear-hug hold that is not picked up is labelled Set/Squeeze/Hold/Breathe. The plate flip is its own pinch, toss, flip and catch sequence. The farmer's frame is balanced on its handles.
- **Rows by their setup (feat 841):** the row motion now picks a setup for each exercise from RS_GEAR (flare, bench1, kroc, tbar 'v'/'chest', dual/lungeRot, floorBells, cuban, mower, smith, trunk, hooks, fat) instead of drawing every row as the same generic bent-over row. Steeper rows pull lower, incline rows sit at 45 degrees, the T-bar plate and the rim-held plate stop where the plate meets the body, and the one-arm, Kroc and gorilla bells finish outside the thigh and trunk.
- **Olympic lifts one way round (feat 842):** RS_MOTIONS.oly no longer lowers a clean, snatch or clean-to-overhead by playing the lift backwards through the catch and onto the toes. With oneWay, s 0 is the finish pose and Lower runs from 0 to f through its own keys, down to the start pose at f. The bar comes off the shoulders out in front of the chest (LC), turns over at the chin and rises in front of the face (TV, FR/DR), and the jerks pass in front of the face too. The clean and jerk now pushes under the bar (jcatch), the squat jerk is caught at full depth, and the split jerk recovers front foot first. In the kettlebell branch the lockout hand sits straight over the shoulder (lock), the jerk branch racks the bells on the ribs, and the long cycle gets drive and catch keys. The double snatch uses two bells (dbl), the clean-and-press complex is a strict press, and the dead start rests the bell on the floor. The plate goes from the floor to overhead in one movement, and the cues now say bell, dumbbell or plate where they meant one.
- **Lunges hold and move as named (feat 843):** the lunge motion now holds each load where the lunge's name puts it: one kettlebell overhead (the other arm free) or one racked at the shoulder, a sandbag hugged high, on one shoulder or across the back, or a mace upright through hands stacked at the chest. A TRX back foot hangs laces-down in its cradle at knee height and, on the crossing lunge, sweeps across and behind. TRX handles are held out ahead on straight arms, so the anchor stands clear of the step. The Bulgarian jump gets its bench and no longer switches legs, the iso split squat holds the bottom (holdAt), and the plate twist turns only at the bottom. The ATG split squat sinks until the hamstring is on the calf, with its own cues. The Smith reverse lunge steps back under a bar that stays on one vertical line (within about 1 cm). Before this, the motion hung every load at the sides and played most of these as a plain split squat.
- **Smash: Swiss-ball drapes, the lat ball, rolls that go where they are cued (feat 844):** a new `drape` branch for the three Swiss-ball stretches (they played the foam-roller back roll). The back's line stays 9 cm off a 60 cm ball through the whole move, solved against the rig's own spine, with the head resting on the curve. A new `lat` branch puts the overhead tissue smash side-lying, rolled back over a ball 11 cm below the bottom armpit; its feet need an explicit fdir because a rolled body's ankle sits at standing height in the body frame, and the automatic foot then folds up the shin. The IT-band, hip-ball and quad rolls and the barbell quad smash are re-ranged, with keys or cues in label order. The superfriend smash draws the partner's shoe and leg from the working thigh each frame. The shoulder ball sits under the blade, and the adductor feet get fdirs so they lie on the floor.
- **Push-ups lock out and alternate (feat 845):** `RS_MOTIONS['push-up']` gets `lockAt`/`topOf`, which find the top by bisecting the trunk angle until the farthest hand is 0.993 of the arm from its shoulder, measured on the posed frame. This replaces the fixed 20° and hand-height+62 tops that stopped 15-50° short of straight. Deep, deficit and bottom-hold reps put the hands 17 cm behind the bottom shoulders at z 33 and stop with the shoulders 9.5 cm (the hold: 15.5) above the grips, so the elbow bends to about 41-46° instead of folding to 21°; the deficit blocks follow the hands. On the incline and decline the hands sit beside the chest at the bottom. New pieces: a `tilt` + `hp:'rings'` decline with swinging rings (feet-elevated ring push-up), an `atomic` branch with feet in the straps and a knee tuck, a one-arm branch (`uni` with no handles), an archer that goes to both sides, a second top key for the spider and scorpion, and an Aztec that leaves the floor. The TRX, ring, deep and hold variations get their own cues.
- **A stride is a cycle (feat 846):** the run motion's runs and walks used to swap two poses, which left both feet in the air mid-step and slid walking feet along the belt. Now s 0 to 1 is a whole stride, with landing, mid-stance and push-off keys from `step()`, and the phases run 0 to a half and a half to 1. High knees and butt kicks change feet low, on the balls of the feet. The elliptical pedals forward (rev pedals backward and sits back). The TRX sprinter start has its own leaning pose with the anchor behind (`o.sprinter`, which replaces its `straps` gear). BFR cuffs are drawn outside the shorts, and a hill walk (hiking) uses the walk's 12 percent slope. Toe-down keys set the ankle height so the toe tip rests on the floor.
- **Handstands (feat 847):** every handstand pose comes from one straight line (shoulders, lean from vertical, pointed toes), and each variant has its own branch. The freestanding hold is the stay branch with no wall. Shoulder taps are a chest-to-wall handstand with tap keys. The walk is a four-beat loop with one hand always down. The wall walk is keyed every tenth from where the hands and feet go, with the hips solved for a rigid trunk and straight legs. The HSPU leans so the heels stay on the wall, and its elbow pole gives 45 degrees. All walls are 260 cm, because the shared 215 cm wall ends below raised feet. The first arm is the figure's right (+z), and phase names follow that.
- **Rear delt work (feat 848):** RS_MOTIONS['rear-delt'] gains `ytw` (a Y, T and W sequenced with _mSeq on the incline Y hold's bench, arm angles local to the trunk, ankles set at y 20 and x -106 so the pitched toes stay out of the floor, cam dx 18 to keep the feet in frame), `hinge45` (a 45-degree hinge body with matching hang and squeeze cues for the DB rear fly), a cable branch (a two-tower crossover, pulleys at chest height a step in front, each hand on the opposite cable) and a side-on one-arm machine branch (a lever pivoting over the working shoulder, a low pad by the free hip that the free arm clears, the free hand on an upright); the trap-3 bench moves under the braced hand. Each one now matches its own description.
- **Bodyweight Triceps Extension (feat 849):** the toes moved from x -62 to -45. The plank now rocks from 26 to about 48.5 degrees on nine keys evenly spaced in body angle, which keep the hips on their arc about the toes. The elbows fold to 70 degrees with the head 9 cm under the bar and straighten to 172 at the top (they went 105 to 134 with the head 35 cm behind the bar). The toes stop at -45 because the head passes close to the bar as it comes out from under it: from -40 the hair went 2 cm into the bar, from -45 it clears by 2 cm.
- **The chop honours seat, kneel and alt again (feat 850):** feat 836 gave the chop pivoting feet (one target per leg), and the rig-wide seat and kneel rule only fires on a single standing legs object, so a catalogue seat or kneel was silently ignored (the feat 626 test caught it). Seated or kneeling, the chop now keeps the hips square on single standing feet and turns the trunk alone; alt rests the second arm while one arm works, as before.
- **Push-ups and wall stretches (feat 851):** push-up gets its own options for incline plyo hops (plyo), the bench decline (bench) and the ball atomic tuck (atomic), lets feet rest on the ball's top through its own decline geometry (onBall), locks out the scapular push-up, and swaps the kettlebell plyo hand in the air. The decline box is now at toe height (44) so toes are not buried. wall-stretch keeps wall-slide and angel elbows back on the wall, steps through the doorway with jambs drawn, adds a mid-sink key to the hinge stretches so the arms stay long, and gives the banded wrist its own branch (palm on a box, shoulder rocking over the hand). The capsule, bully, front-rack, triceps-lat, TRX and organizing-scapula poses and labels follow their descriptions.
- **Jumps that travel, box step-downs, crunches that reach (feat 852):** jump gets its own broad (and rebound, single-leg), hurdle (a row of three) and frog modes, where each rep ends where it lands instead of gliding back. Box jumps stand up on the box and step down one foot at a time (seated and one-leg versions reset their own way). The tuck brings the knees past the hips, TRX hands stay on the handles, the plate hop clears a 34 cm plate, and loaded jumps get cues for each way of holding the load. In crunch, the twist turns toward the opposite knee: crossed ankle for the oblique crunch, the knee drawing in for cross-body and bicycle. The frog crunch lifts the heels, the plate toe touch has the legs up, the vertical-leg crunch has the arms up, the cocoon hugs the shins and heel touches reach the heel. The decline ball crunch keeps the hips low with the mid back on the ball, and the side ball crunch is a side bend lying on one side with the feet at a wall.
- **Leg raises and hip thrusts made faithful (feat 853):** hanging and chair knee raises and toes to bar get an explicit knee hint on every key, because the default bend direction flips past about 101 degrees of hip flexion and the knees bent backward. The hanging and lying wipers move to angle form, so straight legs sweep from the hip. The hollow tuck, the Hundred and the hollow hold get their own options (RS_GEAR tuck, RS_ROUTE hundred) instead of one shared hold. Swiss-ball leg raises set onBall and draw their own ball between the ankles, so rsApplyMods no longer puts one under the back. The dragon flag head stays on the bench. The B-stance gets a staggered kickstand foot, the top hold and the Kas bridge are routed to the barbell, and unloaded thrusts rest the hands on the hips.
- **Pull-ups to one side, hangs, and loads that land (feat 854):** pull-up gets a shared SIDE pose (body at one end of the bar, near elbow forward, far arm long) used by the archer (a new branch, one rep each side) and the typewriter; around-the-world keeps the near elbow forward. Hangs held for time (o.dead + tempo 'hold') get their own Grip/Hang/Hold/Step down text with the grip each one names (new o.crimp). uni hangs place the body under the one hand. Negatives start on a box and jump up. load ends on a platform sized to the implement, or (o.lap) on the lap, or (o.shoulder) lengthwise over one shoulder via gearAt/gearAxis 'x', or (o.over) thrown above the bar's far side.
- **Suspension and neck, as described (feat 855):** RS_MOTIONS.suspension was rewritten. The body is a straight plank from the heels (the knees now bend about 8 deg instead of 27-31), and the hands are placed from each arm's own shoulder joint. Flies sweep in an arc with soft elbows. Presses lock out. New modes: face, lowhigh, clock, turn, an explosive-row release, deep for inverted and ring rows, and rings on the ring fly. RS_MOTIONS.neck gained pos stretch and tuck, rot for the Iron Neck, a plate on the head (onHead) for the four plate lifts so the generic gear plate is no longer drawn twice, jaw fist and bite, bridge looks that roll from the hairline to the brow, and reworded band-hold cues.
- **Bridges and rest drills (feat 856):** the bridge curls now pivot the trunk about shoulders that stay on the floor (table G: ball heels at 60 cm on top of the ball, TRX heels at 30 cm in the cradles, sliders on the floor). New bridge branches: o.runner (alternating heels, routed for trx-hamstring-runner), o.c2b (curl to bridge: floor, bridge, curl, extend, lower), o.straps without curl (TRX hip press with the heels in the cradles; trx-single-leg-hip-press gets straps 'rear' so one strap goes to the working foot), sbk 'heel' with o.single (one heel on a full ball, the other leg up), and o.anchor with o.single (Roman single-leg thrust, the first foot under the roller). The marches add a both-feet-down key at s 0.5. The rest motion gains br kegel, smarch, bounce, sitbal, kneel-low and kneel-tall, each with its own rows, and the seated breaths rest the hands on the belly instead of abducting the arms. The stomach vacuum's palms rest on the thighs, the sleeping arms lie long, the pelvic tilt keeps the ribs still over a moving pelvis, and the ball hip extension's toes rest on the mat (fdir -36).
- **All fours, the bear and balance poses (feat 857):** quadruped base trunk 22 so support arms are straight; feet point back (fdir 180) on kicks, hydrants and bird dogs; cat-cow puts the cow at s 0 and the cat at s 1; a shared bear position (knees hovering on tucked toes) drives bear-plank-hold, a one-cycle in-place crawlKeys (crawl, drag) and an absolute-target shoulder tap; Swiss-ball variants (hold, bird dog, child's pose) draw the ball and rest on it; tspine-rotation and thread-needle split; child-pose knees wide with a mid key on the hips' arc; hip-capsule mob gets its band; balance gains own branches for tree, wobble board, standing on the ball and a rolled hinge RL() (half moon, hip airplane) with matching cues; TRX single-leg deadlift holds the straps in front; the seated ball leg straightens; BOSU is drawn as a dome; battle-rope labels swapped to match the arms.
- **Dogs, planks and floor poses (feat 858):** down-dog now uses one straight-armed dog (arms in line with the trunk, knees near straight) as the top of the pike press. The pike, the Hindu push-up and the TRX, slider and ball pikes keep the arms locked while the feet travel. The flows fit the legs at their full 88.2 cm, put the toes ankle 19 cm up (the push-up convention) and set the shoulders 70 cm up with an onLine() low key so heels, hips and shoulders stay in one line. In floor-pose, the bench dip and Roman chair side bend keys were swapped so they play forwards. The kettlebell arm bar really rolls (roll/rollC with the bell arm vertical in world space), and the bent arm bar is its own route. The back bridge is a real wheel, the reverse Nordics kneel on a Roman chair or 45-degree pad, the executive hip workaround has its own bench-and-box kind, and the reverse plank starts seated.
- **Side bends, get-ups and the deck squat (feat 859):** side-bend gains its own variants (crescent for the stretch with no load, an opener, a power twister bar, a drape over the Swiss ball, an upright mace or club, snatch and bent-press keys), and the windmill hold labels now match the poses (Top while standing, Bottom in the hinge). getup puts the support elbow on the floor in the To-the-elbow phase and holds the mace upright and the sandbag on the shoulder. deck rolls back along the floor with no float and squats below parallel.
- **Side lunges, plank tucks and the air bike frame (feat 860):** lateral-lunge gives each leg its own target: Cossacks keep the long leg straight with the toes up and sit low on both sides. New gear opts are step:'side' (lateral lunges step out from feet together), flow:1 (cossack-flow goes side to side through a low middle), slide:1 (one slider under the moving foot) and cw:'mace'|'club' (the implement held out in front). The hop and box-jump arcs now clear the hurdle, bell or box, and skating pushes the foot out on its own side. mountain-climber gets shared plank-support helpers for what the plank rests on (TRX cradles, a Swiss ball under the shins or the hands, YBells, sliders). Shoulder taps put both hands down between taps. Tucks come in oblique, reverse and roll-in variants (tuck:'oblique'|'reverse'|'roll'). The ab-rollout-crunch is pinned to a kneeling partial rollout (wheel:'part'). Plank drags plant the dragging hand before the other one reaches. The air bike props get legs and stabiliser feet down to the base, because the frame hung in the air.
- **Shrug, squat and dead-bug fidelity (feat 861):** the shrug motion gains high-pull variants (hang, sumo, swing, gorilla), a plate-loaded lever machine, a calf-machine yoke, and an upright-row hang depth set by grip width (one kettlebell in both hands, dumbbells apart). The squat motion gains held-implement branches (clubSq back/clock/shield, the mace 360 into a rack, landmine cupped, one YBell racked or cross-caught, ball and sandbag holds, a Swiss ball against a wall, a standing adductor squeeze). The dead bug's s 0.5 is now a true tabletop with both arms vertical; the Swiss-ball variant lies flat with the ball pressed between hand and opposite knee; the single-leg stretch's hands follow the hugged leg. All changes are inside these motions and their route/gear lines.
- **Thrusters, burpees and boxing do what they say (feat 862):** the thruster motion gained branches for wall balls (its own wall and a target ring, with a ball thrown up and caught), barbell and kettlebell clean-squat-press complexes from the floor, and a landmine arc around a fixed pivot (also used by the linear jammer). The burpee motion gained loaded variants (o.devil: hinge, swing and lockout with the feet down; o.maker: renegade rows, then clean, front squat and thruster; o.pushUp; a plate lying flat under the hands; a sandbag lapped and shouldered), a mid-hop key so the knees stay off the floor on the kick back and jump in, a longer broad jump, and sit-outs from the beast with the body turning over the planted hand and foot. The TRX burpee is routed to the atomic push-up with the feet in the straps. Boxing places the bag where the fists land and adds focus mitts (o.mitts), the double-end ball (o.dend), dumbbells for weighted shadow boxing and a roundhouse that lands its shin.
- **Side-lying faces +z; leg-swing and leg-curl variants (feat 863):** on the rolled side-lying rig the chest faces world +z and leg f above 90 is hip flexion. So bent() flexes the hips (f 135), the clam pins the top ankle on the bottom one, and the ER, sleeper and adduction plant work on the belly side while the reverse sleeper tucks behind and rolls back. There is an incline-bench branch (o.incline) for the rear-delt fly. In leg-swing: o.toy, an in-place walk with a straight-leg kick to the opposite hand; a swing sequence front/back then side/side; a knee-drive fwd; a staggered TKE with the hands on the hips; cable columns; a standing curl machine. In leg-curl: a kneeling-machine branch, o.twoUp (2 up, 1 down) and a roller on the working ankle for leg1.
- **Skull, sled and chest-press accuracy (feat 864):** skull now builds its keys on a fixed-elbow forearm arc (the elbow's pole is set from the elbow target, with seven keys), so the bar lands on the forehead or behind the crown. It adds per-variant options: tate (bells across the chest, elbows flared), rolling, preacher seated overhead, the incline bench, a one-arm cross-body version with the free hand bracing the elbow, JM press on the Smith rails, and a mace drawn along the forearms with equip none. Sled walks one step per half cycle (keys 0/.25/.5/.75/1 through _mSeq, as the carry does), puts the sled 24 cm further out so the arms lock, and adds floorPlate and atg options. Chest-press gets a band path round the back for wrap, gives the Svend press a plate, throws the chest pass at a wall through gearAt, sets the pulleys at seated height, and writes cues for each variant.
- **Curls, calf and tibialis raises, flyes, inverted rows (feat 865):** biceps-curl gets bu/kbH/piv/ezB/dBar/onSb branches that draw and hold the bottoms-up bell, horn-held hammer bells, the T handle, a W-shaped EZ bar and the Freemotion straight bar. calf-raise gets tibPlate/tibExt seated tibialis branches, a tib bar placed from the forefoot, the hack pad moved behind the back, low rack pins, a wall for the one-leg raises, and its own wording for seated and hold versions. In fly the hands meet at the midline (low cables scoop up, the band is anchored behind, one-arm versions cross over, the ball sits under the shoulder blades). inverted-row puts the heels closer so the chest reaches the bar.
- **Levers on the straight-arm circle, presses by seat angle, one-arm cable laterals, the star jump (feat 866):** every lever key now keeps the shoulders on the straight-arm circle round the bar, on the head side as far as puts the body's weight under the bar (42 cm for a straight body, 25 tucked). The trunk turns in 15-degree steps and the knee hint points down the trunk, so the tucked shins fold toward the hips. The back lever goes through skin the cat. New lever `row` option. machine-press picks its path from the seat angle: under 60 a chest press, 60 and over straight overhead, -40 and under a seated dip with its own levers. A new `conv` option makes the iso-lateral handles converge, and every lockout ends 66 cm from the shoulder. In lateral-raise, the plain cable lateral joins the one-arm cable branch (starting across the hips; lean away from the column; cuff drawn as a prop). The band runs from under the feet, the cable Y gets two low pulleys, and the Lu raise uses angle keys in the scapular plane. New jumping-jack `star` option: dip, flight, then the X at the peak.
- **Ropes, side planks, wrist rollers and the Roc-It crunch (feat 867):** rope: elbows in by the ribs, airborne through every pass (a triple option), alternating boxer and high-knee legs, the criss-cross holds through the pass, and freestyle chains cross, open and boxer; side-plank: the forearm points forward, a straight-arm star, Copenhagens on an open bench (a short-lever knee option, the adduction leg drives up), TRX straps hang from the anchor with the feet up, hip-drop tempo, feet on a Swiss ball; wrist-roller: one-arm roller in the hand, rack pin, seated on the thighs, a preacher pad, two-way rolls both ways, the ladder runs without pauses, overhead held forward, a held barbell, and the cord leaves the side it winds from; machine-crunch: the Roc-It seat and backrest rock forward about the front pivot.
- **Rollouts, climbs, pulldown handles and leg-extension machines (feat 868):** stir-the-pot gets its own branch: on the toes, forearms on the ball, circling. The oblique ab wheel uses a target per arm, the eccentric one uses an _mSeq (roll out, hold, sit back, walk back), the TRX fallout leans from standing on straps, and the standing ball rollout starts on the feet (gear stir/standing). The VersaClimber and Jacob's ladder now pair opposite hand and foot. The wall climbs open the knees out to the sides (frog) and end on holds. The rope climb clamps the feet on the rope and stands up on the lock, and the legless climb gets its own cues. The cable rope climb has a tower, a pulley and a hanging rope. Close grip uses a neutral V-bar (gear). The lever pulldowns swing on a fixed pivot with a middle key, so the levers keep their length. One-arm pulldowns start under their own pulley (on the dual-pulley beam for LF, gear dual), and Meadows gets its own pulley. The FreeMotion alternating pulldown stands under two pulleys with its own cues. On the leg extensions, the single-leg pad rides on the working shin only, MTS gets a pad and lever per leg, and the Roc-It seat, back pad and body all rock back about a pivot under the seat through tiltP/J.xf.
- **Rows, planks, clubs and hip drills that match their names (feat 869):** seated-row keeps one handle spacing (vbar/spider) and gains uni (rest hand on thigh), flare (shotgun), alt (two cables, trunk turning) and a floor band row; plank gains straps-feet (feet in cradles, line re-solved), ballArms, backPlate (own plate prop, forearms down) and 5-key leg lifts; mace gains pat 'rush', a flat (side-plane) swipe, off-midline casts, a rockit ear key, side 'out' pendulum and o.inout mill flow; mobilize fixes kneepull ER (foot across, knee to the opposite shoulder), hipdist leg length/post, the deep wall squat and the split back foot.
- **Wrist, calf-press, sandbag and YBell shapes (feat 870):** wrist curls hold the forearms still and draw the bar or dumbbells turning about the hand (rev = palms down, dev = plate lever); the leg-press calf variants keep a fixed knee with their own calf phases, and the incline plate press stops at 90 degrees (k90); lunge-stretch gets a tspine branch with a wall, TRX straps in the hands and a ball beside the front leg; oly gets sbx (a sandbag drawn as props, either bear-hugged or chained clean/squat/press/lunge) and ybf (one YBell swung, cleaned, pressed and chopped), the YBell clean ids are routed to a single kettlebell, and the chain's third lift is named Snatch; around-body circles the plate about the shoulders at arm's length and takes the sandbag round the head and then the waist.
- **Overhead extensions, one-leg squats, prone raises, strikes and floor stretches by their setup (feat 871):** overhead-ext draws each implement (one dumbbell, band from the heels, katana cable across the body, a seated EZ bar, rope, straight bar, a mace hanging behind); pistol gains kinds `dragon` and `wallball` and the shrimp holds its foot; prone-ext gets the Y-T-W sequence (a duplicate table key had made it the superman) and ball raises on the toes; slam's hammer runs the handle through both hands (second hand = butt), strikes a tyre ring, alternates shoulders for the sledgehammer and has its own cues, and new `throwIn` ('step' | 'soccer') throws the med ball from behind the head; floor-stretch gains `fsKind` ('trx' standing heel-in-strap hinge via the rig's rear foot strap, 'ball' seated on a Swiss ball, 'splits' hands on blocks with the feet sliding out) and a butterfly-specific cue.
- **Smashes, L-sits, planches, step-ups, face pulls, glute kickback (feat 872):** calf/shin smashes rest on their tool (shin leg rocks over the roller, partner foot drawn, bone saw sweeps across the shin); L-sit family on 20 cm parallettes from heels-down; seated leg tuck on a bench; tuck planche its own straight-arm hold (RS_GEAR tuck 'planche'), lean and straddle on locked arms with fixed hands; new step-up branches dip 'lateral', sideStep 'lateral'/'cross', stairs 'power' (implement hinged up each stair); face pull finishes forearms-up, fp 'low' (lying, floor pulley) and 'high' (two high pulleys), band anchored at chest height; Life Fitness kickback chest-down at trunk 25 with a lever-arm pedal and hands on the handles.
- **Seven motions follow their descriptions (feat 873):** kneel-crunch moves the column in front of the head, splits the rope to the hands by the ears and turns the standing version to face the stack. machine-curl and machine-triceps draw a handle in each hand when `uni` or `stacks` is set, the MTS triceps gets a chest pad, and the Roc-It reverse curl gets `rev`. mobility splits into arm circles (out to the sides, small to large, forward then back), a `dowel` pass-through with a wide-grip stick, and club circles round the shoulder. paddle gets a catch, pull and exit stroke, and its `stand` version stands tall on a single-blade T-grip paddle. pullover adds `across` (crosswise bench, hips low), the `sb` ball under the shoulders, an EZ bar, a `mace` held in line with the arms, and the plate held at the rim. release adds a standing wall pec smash, the forearm laid on the balls, the plantar roll in the right direction, `at:'strum'` (forefoot across a bar) and `at:'gutwide'` (a big ball rolled over the whole belly).
- **Swing-to-grind presses, YBell bells, Jefferson phase order and sandbag hinges (feat 874):** jefferson keys swapped so s 0 is the curled bottom (Roll down plays 1 to 0); vertical-press gains `ten` (a mace 10-to-2 before the strict press), `cast` (one club cast behind the back, recovered, then pressed; drawn by the motion with imp null) and `xpress` (one YBell pressed, released, travelling across and caught on the other side), and the YBell overhead and bottoms-up presses route to the kettlebell rack and bottoms-up drawing; ski-erg arcs in front of the chest; taichi gets its own brush-knee, sparrow's tail and Systema flow forms; throws load with a hip hinge and swing the implement in an arc in front of the body; rice-bucket drills each do their own action; the sandbag RDL, swing and good morning hold the bag the way a sandbag is held.
- **Ten motions made to match their descriptions (feat 875):** pec deck closes past the midline (pads, uni and plate-horn variants); Cuban hands circle a pinned elbow; mace levers use a 95 cm mace and the balance sits on an open palm; Nordic catch on flat hands plus an own GHR bench (ghr); ladder drills advance and travel (sideways option for lateral in-out, scrolling ladder); burn ext at arm's length with a shoulder twist; Korean dip bar against the back and glutes; carry gains block (pinch block on a pin) and rack 'high' (sandbag front rack); back-ext leg1 floats the free leg, and glute tucks the chin; dip-shrug runs as reps; front-raise neutral grip and shoulder-height cue; plate steering wheel (wheel).
- **Swim, Sots, ball sit-up and reverse hyper, L-fly, figure-8 to rack, hip CARs, twister, pull-aparts, hack-squat feet (feat 876):** swim draws per-hand stroke paths with a six-beat kick. The sots press holds a full-depth squat and takes the bar round the face. New route options: sbsit and sbrh (on a Swiss ball), lfly (elbow at shoulder height, band in front), toRack (figure-8 then pull to the rack), cuff, archer and expander (pull-apart). Hip CARs use a 9-point ankle path that goes behind the hip. The twister wrist bend runs the bar through the hands. High and low feet move on the hack plate instead of moving the whole machine. The cable kickback is one arm. The abduction and adduction machines lean forward. The grip cycle turns the hands per phase. Janda, MTS high and low rows, the mini band and the single-leg reverse hyper get their own cues.
- **Tire flip goes over (feat 877):** the tire is now a rigid body turning about its far edge, not a cylinder stretched from the hands to a fixed far end. An angle curve stands it up during Lift (0 to 0.4). During Push over (0.4 to 0.75) it passes vertical and falls flat on the far side. The hands sit on the tire (under the near edge, then flipped onto its underside) until it falls away. Reset (0.75 to 1) is a forward walk-up: s 1 is the set from s 0 moved one tire length on, so the tire never comes back toward the lifter.
- **TRX lunge straps and the Smith split squat bar (feat 878):** in the lunge's step block, when straps are 'hands', every key now puts the hands on straight arms (reach 65.5) one strap length from the anchor. The straps rule sets that anchor 46 cm beyond the first frame's hands and 226 cm up. The arms now rise toward the anchor as the hips sink; before, the arms kept one angle to the trunk and the strap stretched 35 to 50 cm. The step-back lunge starts with the hands 28 degrees below level (the forward lunge keeps 16) so the bottom stays reachable. The Smith split squat gets a `smith: 1` gear line, and under `o.smith` the split-squat path drops the hips straight down (bottom pelvis x -3.8). The bar, held behind the shoulders, now stays on the rails placed where it starts; before, it rode 5 cm forward off them.
- **One-leg work (feat 879):** the pistol and TRX pistol go to full depth (hip 14 cm below the knee) with the free leg level, plus a middle key so the free leg lifts as the body lowers; the box and banded variants keep their own depth. The dragon pistol goes deep with the threaded leg long and hovering behind and past the far side. For bandTo 'hip' the pistol draws the band itself (a loop round the standing thigh and a line back to a bar), then clears o.bandTo after choosing its cues, the same way motions that draw their own straps set o.straps = 0. The Poliquin and lateral step-down tops stand tall. The stair kickback kicks from the hip (thigh 35 degrees behind vertical). Skater bounds and one-leg lateral hops stick both landings. The single-leg wall sit has its own _mSeq that slides down and back up the wall, with all four cues kept.
- **Single-leg RDL stays on one leg (feat 880):** REP_STUDIO['single-leg-rdl'] drops `oneLeg` (the rsFrame branch, used by no spec now, blended the free leg to straight down and planted it from mid-rise, so the top was two-footed) and poses its free leg through rsPose's existing `spec.post` hook: in line with the trunk (knee 5 deg) to s 0.5, then the thigh comes under the hip, the knee bends to about 55 deg and the foot (`fd`) levels, hovering behind the standing foot at the top, the drawn foot at least 7.6 cm clear all rep; `cam: { dx: 30 }` keeps the free foot in frame at the stretch. Cue-only fixes: the bridge curl with `o.single` gets one-heel cues; single-arm-dl's hips-through and lower cues speak of the bell beside the leg, not a bar.
- **One-arm overhead work (feat 881):** Kettlebell snatches in `oly` now get extra keys with no phase of their own between the lockout and the hike, floor or hang. The bell falls in front, comes level at chest height and takes the swing's float, or drops to the hips, and kbDir is read per key. Blended straight, the bell slid down the back and the hand went through the trunk. The one-bell dumbbell snatch keeps the arm long through the Explode. The bottoms-up clean racks the fist in front of its own shoulder over a vertical forearm. In `vertical-press`, the one-arm mace and see-saw tops reach full length. A leg1 stance shifts the pelvis over the standing foot. A level mace or sandbag (RS_GEAR imp) keeps one hand spacing and follows the log's path in front of the face; on the two-dumbbell path it shrank as the hands slid together and went straight up through the head.
- **One-limb core and carry fixes (feat 882):** the get-up gets a hand key (0.42), a high bridge (0.55, pelvis 59.5, the trunk and planted thigh in line) and a knee-down key (0.68) with the support hand planted at one point; two mid keys on the rise and one on the lift-off keep that hand within reach, and the bell arm is locked (rel target 67.7, was 66.5). The half get-up now ends in the bridge. The windmill bottom is rebuilt as Wm(f): the hips yaw -40 toward the free side and push back toward the weight, and the trunk hinges down the far leg (trunk -8) with the shoulders stacked (twist -80) and the head turned up (hy 150). The feet are recomputed for each yaw so they stay planted; the bent press keeps its old poses. Side bends use bend() (roll 13 plus lean 17) so the shoulder line and head tilt and the hand slides down the thigh, because lean alone shears the trunk. The Copenhagen pad is raised to 51..58 so the top foot rests on it, and the short lever puts the top knee on the pad. The cable punch uses turn() and feet(piv) and lands at arm's length; the alternating row and the one-arm pulldown reach 67 cm; the suitcase carries say 'handle'.
- **One arm at a time (feat 883):** alternating curls get their own sequence in biceps-curl (both arms down at s 0.5, the first arm curled at s 1, the second at s 0; eight phases, a 3 s Lower for each arm) in place of the rig-wide alt rule's see-saw, where both arms always moved, the bells met in the middle and every other rep curled during Lower. The blaster version turns the palm from neutral to up, as its steps say. The Cuban press top key now reaches lockout over the shoulder (it stopped bent 63 degrees). The triceps machines' arm pad is three capsules wide, like the preacher machine's, because the upper arms floated 9 cm beside one narrow pad. The one-arm cable front raise's low pulley sits behind on the working side, because from the middle the cable ran through the knee. The one-arm wrist roller gets its own words instead of the two-hand "hand over hand".
- **One-arm pulls (feat 884):** the free hand of the one-arm seated rows (uni, D-handle, stirrup) is a world target on top of its own thigh just above the knee, so it stays planted while the trunk leans and turns; relative to the shoulder it hung on the shin. The Meadows pulldown's rest hand is written for the second arm's mirrored z, so it no longer lands on the other thigh. The trap-3 raise keys its arm by angles so the elbow stays straight (the straight line between two hand targets folded it), and the bell turns with the hand, thumb up. The Meadows row drops the working shoulder at the bottom (twist 12). The plain one-arm seated row protracts at the reach (prot 5). The expander archer draws by hand target to beside the chin, with the elbow high and out (equal arm segments make an elbow straight out to the side unable to reach the face). The one-arm cable shrug's pulley moved forward so the cable passes in front of the legs. The generic one-arm rows, the one-arm seated rows, the one-handle machine row and the Meadows pulldown got singular one-arm cues.
- **One-arm pushes (feat 885):** push-up typewriter goes archer-wide (hands z 58), slides the low chest ±24 cm with a key every 12 cm and locks out at the top (topOf); machine-press o.uni gets one-handle cues; chest-press o.uni finishes across the midline (rel [60,-4,-26]) with the seated free hand on the seat (uni set by the motion), and o.alt becomes a 7-phase loop where one arm presses while the other holds at the chest (alt: true, so rsApplyMods no longer seesaws it); rollout o.uni plants the free hand on the mat; suspension o.uni/o.turn take the mid lean (-14), the uni row puts the free hand on the hip (uni set by the motion) with one-arm cues, D.free takes an optional middle point and D.freePole so the power-pull free hand ends ON the strap without passing through the chest or flipping its elbow, the rotation opens 85 degrees with the free arm on the line from the working hand through the free shoulder, and the clock press runs three reps (3, 2, 12 o'clock) through one lockout pose at s 0.2, 0.6 and 1.
- **One-limb legs and balance (feat 886):** the one-leg sled and hack squat now build their own free leg (flat on the floor in front of the seat; held out in front, clear of the plate) and keep spec.leg1; leg-press gets horiz (with calf), a seated horizontal calf sled with an upright plate on level rails, routed for both horizontal calf raises; in balance, the one-leg holds shift the pelvis over the standing foot (pz). The w3 free leg is now driven as an angle from the hip with blended knee hints instead of a straight world path for the ankle, and the w3 arms reach from the shoulders (rel). The rooster gets explicit knee and elbow hints, because the default knee hint degenerates when the thigh is above level. The seated ball leg reaches out straight; rope alt lands on one foot each turn and swaps in the air; leg-swing back hinges 18 degrees on a cable and stops the tall band kick at 26 degrees; jump leg1 uses a 30 cm box; the press, curl, calf raise and hack squat get one-limb cues.
- **Mixed limb versions in one sheet (feat 887):** the Version chips (feat 584) swapped the whole sheet for the other exercise, and the discard guard only asks from two sets up, so a one-armed set mid-exercise cost the sets already typed. `switchLimbVersion` now works like the attachment switch (feat 593): done sets (reps entered) are stamped `s.varUuid` = the version they were done with, an unfinished row follows the switch and drops the old version's `subUuid`, and `pending.varUuid` moves to the new version so the sheet (history, targets, animation) follows the sets still to come. `setVarOf` / `setSubOf` give each set's own version and attachment for the overload tag, the tier chip, the set chip and the run labels (`runKey` = version + attachment, labelled with `limbLabel`). `saveSets` and `saveSuperset` group by version + attachment, so each set lands in its own version's entry and saved sets keep their old shape (no new field). With nothing done yet, or while editing, it is the old plain switch; in a superset the active member changes version too, so `ssSync` keeps its sets. Sixteen more same-setup pairs joined `LIMB_VERSIONS` (single-leg press, extension, lying curl, ball curl, ball bridge; LF, plate and YBell single-arm rows; one-arm cable press and overhead extension; one-arm KB swing; single-leg RDL; single-arm DL; single-leg hip thrust, wall sit and calf raise). Skill moves (one-arm push-up and pull-up, pistol) stay their own entries so lists still show them.
- **Fact-based tiers and difficulty (feat 889):** the 🌍 tiers were one male 25-35 table per family plus flat guesses (dumbbell x0.40, kettlebell x0.35, one-limb x0.55, women x0.65, linear age, a plain bodyweight ratio), and about 1,750 exercises defaulted to Intermediate. Now: the brackets are StrengthLevel percentiles (Average = Novice, 20th; Heavy = Advanced, 80th; Elite = Elite, 95th; Inhuman = 0.9 x the raw all-time record at the reference bodyweight, or a physically argued ceiling, or none = stops at Elite). `TIER_FAMILY` (35 families) holds the reference variation, men's cutoffs at 80 kg and women's at 60 kg from each lift's own StrengthLevel rows (e1RM / bodyweight), and the family's own bodyweight exponents where StrengthLevel's tables give them (big four, front squat, hip thrust, sled leg press, leg extension, RDL, rows, pulldown, curls, pushdown, lateral raise, Olympic lifts, and the total-load exponents of pull-ups and dips); other families use the big-four per-tier fit (men 1.13 / 0.87 / 0.79, women 0.91 / 0.62 / 0.55; Inhuman 0.60 / 0.65 from record classes), clamped to men 50-140 kg and women 40-120 kg. `TIER_VAR` (521 variations) gives k = the variation's 1RM as a share of the reference's FOR THE SAME PERSON in the app's logging convention (t total, h one implement per hand, s one side of an independent-arm machine, b bodyweight + added), the share of bodyweight a bodyweight lift moves (push-up 0.64, Ebben 2011; pull-up and dip 0.95; pistol 0.94), a cap and a source note shown on the Tiers slide. Rule: StrengthLevel's population ratio is used for k where it is within about 10% of a same-person estimate and replaced where one person could not show it (sumo 1.00, safety bar 0.89 per Hecker 2019, paused 0.90 and deficit 0.93 deadlifts). Age is 1 / the McCulloch (masters) and Foster (teen) coefficients as OpenPowerlifting uses them. Loaded lifts keep the 12-rep Epley cap; bodyweight standards are StrengthLevel rep tables, so a bodyweight set counts every rep (to 100) but cannot reach Inhuman with more than 12 reps (a 1-rep record line). A variation with no defensible standard gets no chip. `difficultyOverrides` now covers every variation (beg / int / adv / exp, judged on the force through the limiting limb or lever, balance, skill and the cost of a mistake, not on load). Research: two fact agents (global model; 260 StrengthLevel exercises matched to 532 app ids), five assigners and a critic who re-fetched 23 sources and made 69 corrections; known limits: the generic leg press is anchored on the 45-degree sled (a seated stack machine reads ~23% lower), and smith-inverted-row is left untiered because it logs the bar weight.
- **One-arm implement fixes (feat 890):** vertical-press has a new o.imp==='club' branch: one club, spec.uni, forearm kept vertical under the hand (keys from upper-arm angles, the hand set straight above the elbow), free arm hanging; the trident presses away to 66 cm with turn keys halfway through each twist; the one-club mace pendulum arm hangs long and swings a quarter as far as the club; the load o.shoulder loop is now two reps, the second top mirrored with the arm objects swapped and gearAt following the side; the squat o.shoulder arms hold the front of the bag with the elbow down and the free arm out; the side-plank o.flag pole sits at RS.trunk+65; the seated-row o.dh and one-arm row poles tuck the elbow in. Every change is gated on the option, so two-arm and symmetric exercises are unchanged.
- **One-sided stretches made faithful (feat 891):** the lunge-stretch couch branch now turns the hips about a knee planted at the wall, with the shin up the pad and both hands on the front knee. The plain, band and ball low lunges give the second hand its own target on the front knee. The world's greatest stretch and spiderman hold the hips at 33 cm and sweep the reaching hand on a 5-key arc at arm's length. A new `wgs` gear option adds an elbow-to-floor key. The T-spine rotation turns the laced-hand offsets and elbow poles with the twist. The lizard's front-knee pole now points forward. The saw's tall key puts the arms in a T. The ball and box hamstring stretches lengthen the heel target and pin the hips. The crescent rolls 3 degrees and shifts the hips away from the bend, so they stay level. The doorway jambs moved in front of the forearm.
- **One-limb and side-switching fixes for the floor, kick, jump and rope motions (feat 892):** side-lying's shared top arm is now a hand target on the mat. Quadruped gains `big3` (McGill Big 3): three exercises joined through _mSeq with jump cuts between them (keys 1e-4 apart, so no frame blends two exercises). Its curl-up is built face down and rolled -180 so the head points +x like the other two. Thread the needle (quadruped `rot`) puts the threading arm flat with its elbow pointing back and moves the support hand forward with the elbow out. The crunch's `wide` arms put the fingertips at the temples, and `trail()` turns the trailing arm with the twist. The criss-cross turns 60 degrees, with the hands placed from the head. The dead bug with tempo hold holds both pairs for 8 s, since the shared rule only stretches holds shorter than 8 s. The Frankenstein kick peaks at 104 degrees. One-leg jumps get pz 8 and the one-leg rope skip shifts 6, with the free foot tucked in.
- **Alternating sides and one-limb balance (feat 893):** the diagonal rollout and the twisting back extension are now keyed start / side A / start / side B / start and played once through. Before, the second rep ran 0 to 1 through side A's key. Plank up-down mid keys turn the shoulders 45 degrees about the trunk with the hips square. Handstand taps shift 11 cm over the support hand, and only 4 cm while both hands are planted because the far straight arm limits it. The spider push-up carries the foot through a lifted middle key. Sit-outs kick out to 85 cm. VersaClimber pedals ride with each ankle. The brush-knee hand passes 24 cm over the front knee. Sideways ladder in-steps land in one square. Single-leg ladder hops shift pz 7 over the stance foot.
- **Per-side shrug (feat 894):** rsRigFrame's shoulder placement took one `shrug` number for both shoulders, so the one-arm dumbbell and cable shrugs lifted both 8 cm. `shrug` may now be a pair [first, second] (a number still lifts both, and rsMixPose blends pairs), and the shrug motion keys [-1.5, 0] to [6.5, 0] for `o.uni` (not behind or trap bar), with a cue to keep the free shoulder level and not lean away.
- **Phone fit, no native pickers, version tags (feat 895):** `.choice-sheet` is capped at the viewport (`100dvh - 24px`), scrolls, and pins its action row (sticky) — the end-of-workout report was 981 px on a 727 px phone with the End button off-screen and no scroll, which is why ending took a second try. A capture-phase touch handler turns any tapped `<select>` into a `choiceDialog({ list: true })` (`selectSheet`), then sets the value and dispatches `input` + `change`, so the ~30 legacy selects keep their handlers; mouse and keyboard keep the native list; `data-native-select` opts out. `setChipState` adds a `.set-chip-tag` (limb version and/or attachment) to every done set when the sheet mixes them, because the run label beside a done chip is hidden.
- **Glossary grows, podcast set apart (feat 896):** 828 new terms from five topic writers (equipment, technique, training science, anatomy and biomechanics, mobility / conditioning / recovery), merged against the existing list and each other; 15 terms the old list held twice were deduplicated (first kept). The study podcast controls moved out of the list's sticky filter bar into their own `.gloss-pod-card`.
- **Kettlebell hike (feat 897):** the shared `hike` pose of the kettlebell cleans and snatches (single, double, half, bottoms-up, chained) is pelvis [-32, 84], trunk 25, hand [-29, 66, 4]: hips back and high, shins near vertical, wrists in the groin and the bell behind them. It was [-24, 74] / 36 / [-4, 52, 6], a squat with the bell at the knees.
- **Two reps, one per side (feat 898):** `_rsTwoSides(f, spec)` doubles a one-arm loop: the phases play from s = f (the floor) round to f, then again at +0.5. `rsRigFrame` maps s back into the movement and, in the second half, swaps the arm specs (mirrored by side), the twist and the shrug, then reverses `J.arms` so arms[0] stays the working arm the gear is drawn in (`J.sw`). Used by the dumbbell snatch (`sw`), whose floor key puts the bell between the feet with the free hand on it, so the hands change over there.
- **In-app search keyboard (feat 899):** `workoutControls.searchKeyboard` (default on, separate from the numpad). A touch `pointerdown` on a search box (`OSK_SEL`: type=search, inputmode=search, `#trk-picker-input`, `[data-osk-text]`) sets `inputMode='none'` before focus and docks `#osk-kb` (digits, QWERTY, ⌄ hide, ⌫, ✕ clear, - ' space, Go). Keys edit at the caret and fire `input`; Go dispatches an Enter keydown (the picker takes the top match). `body.osk-kb-open` pads the picker results so the last ones scroll above it. A mouse, or the setting off, restores the box's own inputmode.
- **Circus dumbbell (feat 901):** route option `circus` sets `spec.circus`; the dumbbell gear then draws a 6 cm handle (r 3.1, ±8) between two 22 cm globes at ±18 along the grip axis.
- **Finisher steps (feat 902):** once the plan is complete (the min-% rule), `updateFinishers()` runs from the plan-complete prompt and after every save. It projects each main step through its first option to head-level sets: `want` for the full plan, `left` for the sets not logged yet. It compares them with what was logged (`liveWorkoutMuscleAcc('head')`). A head with want >= 1 and logged + left < 80% of want is added to `session.finishers` as `{head, sets 2-4, at}`: at most 6, biggest gap first, never removed. So a swap made after the prompt still shows up, and sets the plan itself still lists are not asked for twice. `getActivePlan()` adds them as `bookend: 'finisher'` steps (muscle option `{level:'head', sec:true, min:0.12}`) before any cool-down. `_allocSplit` keeps them out of the main allocation, which runs exactly as before. Each finisher takes, in order, sets whose `ts` is after its `at`, on an exercise that matches; each set counts once among the finishers. Redoing a main exercise therefore counts for both, and earlier sets never fill a finisher. Finishers are kept out of `complete`, `stepsTotal` and duplicate badges. `finishersDone` triggers the second end prompt, and `finLeft` shows on the plan strip. Changing or abandoning the plan clears them; history (`finalizePlanExecution`) never sees them. Also fixed: `MUSCLE_CONTRIB` had front raises under a stale family id (`anterior-delt`), and `muscleTargetLabel` now names a head with its muscle ("Triceps (Long Head)").
- **The neglected muscles (feat 903):** `MUSCLE_GROUPS_MODEL` gains five groups, each with its own body part (`BODY_PARTS`, `BP_LABELS`, `BP_GLOSS_TERM`): `feet` (toe-flexors, toe-extensors, foot-arch), `shins` (tibialis-anterior, peroneals, tibialis-posterior), `hips` (adductors, hip-flexors, hip-rotators), `breath` (diaphragm, pelvic-floor) and `mouth` (tongue = tongue and soft palate, suprahyoids, lips = lips and cheeks). Shoulders gain `rotator-cuff` (no heads: the subscapularis has no surface to draw) and `serratus`, core gains `deep-core`, forearms gain `hand-intrinsics`. Pelvic floor and diaphragm are a group of their own, not core, so Kegels and inspiratory trainers do not tire "Core" in recovery or light the abs (the expiratory trainer and balloon breathing give the deep core and obliques a share on purpose: forced breathing out uses them). Every new muscle, and the neck and jaw ones, is `minor`: `muscleVolStatusMap` reads a minor muscle as neutral unless `minorTrainedOnPurpose()` finds it trained on purpose in the 3-week window (it led a logged exercise, i.e. had its largest share, or it has a weighting), so a face pull's share of the cuff never makes the cuff "behind"; the Volume page lists a minor muscle only once it has sets that week, never marks spill-over as low or the pelvic floor as over (squeeze drills have no recovery ceiling), the morning brief skips minor muscles not trained on purpose, `GROUP_TARGETS` sums only non-minor muscles and drops all-minor groups, and `splitGroupVolume` counts the same muscles (so `splitAnalysis` no longer counts neck, jaw, feet… as under-trained, nor cuff work as delt volume), and a group-level plan step's projected spread (`_planHeadAcc`, finishers) covers only the group's main muscles. `FAMILY_BP` files the `tibialis` family under shins and `adductor` under hips without moving them in the picker (their mega/sub stay Lower > Calves / Glutes). Credit: new `MUSCLE_CONTRIB` entries for tibialis, adductor, serratus-scap, rotator-cuff, the four new families, and pins for roman-chair, neck-training and jaw-training (their even split would otherwise spread onto the new muscles); `pilates-mat` gives the deep core 0.15; the dead key `chest-pullover` is now `pullover` (pullovers had an even chest split) and the dead `lower-back` key is gone. **Per-variation credit**: `VAR_MUSCLE_CONTRIB`, keyed `familyId/variationId` (17 ids live in two families), is read first by `muscleContribForVar` — about 180 entries from a catalogue-wide audit: Copenhagen and ball squeezes to the adductors, leg raises / L-sits / sit-ups partly to the hip flexors, face pulls and Cuban presses to the cuff, push-up plus and planche holds to the serratus, vacuums / dead bugs / Pallof presses partly to the deep core, Kegels (corrective, which credited nothing) to the pelvic floor, pinches and finger spreads to the hand, the wall tib raise (the reconciled copy lives in atg-knees-over-toes and credited the quads) to the tibialis, neck flexion and extension each to their own side, jaw opening to the suprahyoids, and every Roman-chair variation to what it trains (back extensions had counted as ab work). Movement-step projections (`_planHeadAcc`, `_stepRepContrib` for the split planner, the live heatmap's "left") now use `muscleContribForFamily(f)`, the family's own split, never a first variation's override; for finishers `_planHeadAcc(plan, setsOf, session)` projects a movement step through the set-weighted credit of the exercises logged for its first option (`_stepLoggedContrib`), so doing the planned movement in any variation never reads as short. `MINOR_BPS` (the all-minor body parts) keeps toe, hip, breath and mouth drills out of the coach card's day tally, `_varDimWeights` leaves breath and mouth drills out of the fitness focus, and the glossary long-press opens the entry for the exercise's leading muscle (`MUSCLE_GLOSS_TERM`). Relaxation breathing (box, 4-7-8, belly) still credits nothing: only resisted breathing trains the diaphragm. Heatmap: the standing figure has feet (`legs[].foot`, `figFootPath`: flat at the ankle, round at the toes; viewBoxes 200×200 / 300×204, labels moved down), `atlasShapes` has a `foot` frame, and `HEAT_REGION_MODEL` / `ANATOMY_REGIONS` gain Hip Flexors, Peroneals, Toe Extensors, Toe Flexors (the long flexors above the ankle, from behind), Intrinsic Foot Muscles (the inner border of the foot), Rotator Cuff (the old decorative infraspinatus), Serratus Anterior (the three slips, scored now), Lips and Suprahyoids; Adductors and Tibialis Anterior are scored instead of grey. Deep muscles with no surface (tongue, diaphragm, pelvic floor, deep core, tibialis posterior, hip rotators, hand) are listed, not drawn. Glossary: Toe Flexors, Toe Extensors, Tongue, Lips, Suprahyoids; the deep layer's Transversus abdominis and Fibularis now open their own entries. Mobility map: a Feet and toes area, and the adductor, shin, hip-flexor, cuff and serratus shapes join their areas.
- **The neglected muscles' exercises (feat 904):** four families in `EXTRA_FAMILIES` (rows `TOE_ROWS` 0x40F-0x41C, `HIP_ROWS` 0x41D-0x421, `BREATH_ROWS` 0x422-0x427, `MOUTH_ROWS` 0x428-0x42F) and `NEGLECT_ROWS` for existing families (0x430-0x438; next free 0x439): toe-training (Lower > Feet: towel curl, weighted towel pull, banded toe curl and extension, marble pick-up, toe-grip isometric, big-toe press on a scale, toe lifts, toe yoga, short foot, toe spread-out, banded big-toe abduction, single-leg short-foot balance, the Rathleff high-load heel raise), hip-training (Lower > Hips: banded psoas march, seated knee lift, seated banded hip external and internal rotation, 90/90 lift-off), breath-pelvic-training (Core > Breath: 30-breath IMT, high-resistance IMT for blood pressure, EMST, 90/90 balloon breathing, pelvic floor quick flicks, the knack) and mouth-training (tongue press, tongue against a spoon, tongue slide and suck, soft palate lift, lip seal pull, cheek suction, chin tuck against resistance, didgeridoo); plus banded ankle eversion, inversion and foot adduction (tibialis), band 90/90 internal rotation and the two D2 diagonals (rotator-cuff), the dynamic hug and the forearms-on-wall serratus slide (serratus-scap), and thumb abduction (grip-training). Evidence behind them: Mickle 2009 and Menz 2006 (toe strength and falls), Goldmann 2013 and Hashimoto & Sakuraba 2014 (toe-flexor training), Jaffri 2023 (foot-core meta-analysis), Kim 2015 (toe spread-out and hallux valgus), Rathleff 2015 (plantar fasciitis), Docherty 1998 and Kulig 2004 (evertors, tibialis posterior), Deane 2005 (hip flexors and sprinting), Khayambashi 2012/2016 (hip rotators), Decker 1999/2003 and Hardwick 2006 (serratus, subscapularis), Volianitis 2001, Craighead 2021 and Troche 2010 (breathing trainers), NICE NG210 and Miller 1998 (pelvic floor), Guimarães 2009, Ieto 2015, Robbins 2005, Yoon 2014 and Puhan 2006 (tongue, palate, lips, CTAR, didgeridoo). Difficulty for each, `EX_ORIGIN_FAMILY` for each family, and `exMode` logs the bodyweight drills as reps without a load field (`BW_NONE_RE`) and the didgeridoo as time.
- **The neglected muscles' animations (feat 905):** the rig grows a bare foot and a working face. A leg can carry toe and foot-shape fields (`toes`, `big`, `small`, `claw`, `splay`, `dome`, `roll`, `bigAb`); `rsFootGeo` turns them into a heel, the two borders of the sole (the inner one is the arch), the instep and five toes in two pieces, and `spec.barefoot` draws that foot in place of the shoe. New movement `RS_MOTIONS.foot` (#126) runs the toe and ankle drills from its `drill` option (scrunch, bandFlex, bandExt, marble, grip, press, lift, yoga, dome, splay, bigAb, evert, invert, adduct) at a close floor camera; the calf raise gains `towelToes` (+ `leg1`, `pack`: the Rathleff raise), balance gains `bare` and, seated, `kneeUp` and `hipRot` (the shin turning about the thigh's own axis), floor-pose 9090 gains `lift`, leg-raise gains `psoas`. The frame carries mouth and breath fields (`mo`, `lip`, `puff`, `tongue`, `breath`, `ribs`): the neck motion's jaw position gains tongue, spoon, slide, ah, lips and suck kinds on a face close-up (and the existing jaw drills move to it, the jaw now really opening), plus `ctar` (a ball under the chin) and `didge`; the rest motion gains `imt` (+ `hi`), `emst`, `balloon`, `flick` and `knack`, the belly swells in the breathing drills and draws in for the vacuum. shoulder-rot gains the 90/90 internal rotation and the D2 diagonals, fly gains `hug`, wall-stretch gains `serr`, grip gains the thumb tool and an open hand. Glows: a hot-only `glow()` (no resting sheen, so nothing else repaints) draws the muscles the figure had no belly for — feet, toe flexors and extensors, peroneals, tibialis posterior, hip flexors, abductors, cuff (the old `rotators` key), serratus, rhomboids, deep core, diaphragm, pelvic floor, under-chin, palate, lips, hand, subscapularis — so about 30 existing exercises whose phases already named them light up. Routes: every new drill is pinned in `RS_ROUTE`, with a `MOTION_ROUTE` stand-in for the flat figure (which has no foot or mouth) and `FAMILY_MOTION` for the four families.
- **Even more coach lines, four new coaches, situational lines (feats 906, 907):** `COACH_MORE2` (after COACH_MORE, merged the same way) adds about 25 lines per moment and 15 per set or interval cue for each of the nine voiced coaches, and whole sets for four new ones in `COACH_PERSONAS` (butler, gran, narrator, pirate: their own pitch, rate and vbias), 6,574 lines in all, written by one agent per coach and checked on merge (≤ 110 characters, only the placeholders a key is given, `{b}` once in set cues, `{set}` in every target line, no emoji or gendered address, no repeats). The gruff coach still has no set-cue flavour (feat 296). Situational pools ride on existing events through `coachLineAs(id, key, vars)`, which draws from the coach's pool for `key` unless you wrote your own words for the event: `coachStartLine()` uses `workout.comeback` (`{days}`, a week or more since the last session), else `workout.early` / `workout.late` half the time before 07:00 or from 21:00; `coachEndLine()` uses `workout.streak` (`{n}` sessions in 7 days, 3 or more) half the time. Two new events, off by default and on in the Chatty preset: `pick.odd` (`coachSayOdd` when you open a drill whose body part is all specialty muscles, from `pick.odd.feet|hips|breath|mouth|neck` by area via `COACH_ODD_AREA`, after the target line and before a random tip) and `finisher.added` (`coachSayFinishers`, with the muscles said as "Front Delt and Triceps Long Head", from the plan-complete dialog and when a later swap adds one). Spoken English only, like the voices.
- **The search keyboard, narrowing a step, and numbers that say why (feats 908, 909, 910):** *908* keys act on `pointerdown`, the list redraw waits 90 ms after the last letter, and `body.osk-picker` gives the list the screen (top bar, filter rows, Save bar and the other steps make way). The keyboard belongs to one live search box: a `MutationObserver` moves it to the box's replacement after a redraw and closes it when the box is gone, because `focusout` does not reliably fire for a removed element (that left a dead keyboard, z 10066, over the number pad, z 10060). `openNumpad` and `closeLogModal` close it outright.
  *909* `modalState.planStepPart` is an index into the chosen step's `options`; only `activePlanStepFilterSet()` reads it. It lasts for one visit. On a step the other steps fold behind "N other steps".
  *910* `calcSum()` is a hand-written BEDMAS parser. The old one built code from the sum, which the CSP (feat 567) blocks, so from 2026-11-14 the calculator dropped every number in the real app. The tests passed because `page.evaluate` is exempt from the CSP: **test anything the policy could touch with real taps** (numberentry.spec), and check.mjs now refuses code built from text. `_numpadFlush()` returns false when a sum can't be worked out (Done and Next stay put; the backdrop and Escape still leave). `setProblem(set, field)` puts the limits of `isSetValid` into words, for the toast after an entry and for the greyed Save. Toasts moved from z 300 to 10095: they had been drawn behind the exercise sheet (10041), so nothing said while logging was ever seen; `placeToast()` keeps them above whichever keys are open.
- **How an exercise is logged, steps, and the lost caret (feat 911):** `exMode()` still reads the title, but two tables now come first and last: `LOG_AS` (by variation id) and `LOG_FAMILY` (a family's usual way, only when the name gives no rule and names no implement; `LOG_FAMILY_ALWAYS` overrides the name). Kinds are in `LOG_KINDS`. `load: 'none'` now means "no weight to enter" in ANY mode (`wFree(M)` is the one test for "the weight may be empty"). The sweep was done against each exercise's own `programming` text; 395 of 1,986 changed.
  `isCardioVar()` is no longer "mega is cardio": plyometrics, plyo-advanced, most of conditioning and the climbing holds are logged in sets. `cardioSheet()` says what the OPEN sheet shows, so an old bout of a now-set exercise still edits as a bout (`ex.cardio` on the entry decides, never the catalogue).
  *Distance.* A distance set keeps its unit (`u`: st, m, yd, ft; none = `exMode().du`, what the number meant before units existed). `stepLen(varUuid)` = height × `STEP_FACTORS` (first title match, 0.35 otherwise) unless measured (`state.stepLen`, metres, synced per key). Sourced factors: walking 0.41 (pedometer rule), heavy two-hand carry 0.30 (Winwood 2014: farmer's-walk stride 1.04 m vs 1.43 m unloaded), walking lunge 0.50 (Riemann 2013: lab lunge 60% of height, self-chosen about a tenth less), crawl 0.20 (NIOSH four-point crawl, 0.35 m a step). The rest are estimates and the sheet says "about". `getHistoryByKey()` hands every distance set over in the unit the exercise is shown in now (`distUnitFor`: the open sheet's, else the last logged, else `state.distUnit` for carries), so nothing downstream converts. Converted on read, never stored: a new height or step length moves old sets too. Score = load × distance (distance alone with nothing carried).
  *The lost caret.* The page holds about 450,000 elements (the whole Reference is rendered at start and hidden). When the browser's caret is left where no caret can be (a focused text box removed; a tap on a read-only set field), Blink re-derives its "canonical position" on every frame that follows a change, walking the page: 50-130 ms a frame after picking an exercise, 400 ms after a prompt (`VisibleUnits::canonicalPosition` in a trace). `dropLostCaret()` clears the selection once per changed frame unless an on-screen text box has the focus; it asks the selection one thing (`type`), because in that state every getter costs the same walk. `_rsLoop` no longer runs `document.querySelectorAll('.rs')` every frame (6-10 ms of each 16): twice a second, and at once from `rsEnsureLoop()`. **The real cure is to keep the Reference out of the page until it is opened**; every `document.querySelectorAll` in the app pays for those 450,000 elements. Find stalls with a Chrome trace (`Tracing.start`, categories `devtools.timeline,input`), not the JS profiler: this one was native.
  Plain toasts are `pointer-events: none` (only `.toast-action` takes the tap), since toasts now show over the exercise sheet.
- **From the gym floor (feat 912):** `FLOOR_ROWS`, 36 variations in existing families (slots 0x439-0x45C, next free 0x45D), from photos and reels the maker sent: gymnast core drills, the hanging hip thrust, brachioradialis curls, six moves named by one kettlebell coach (credited in `EX_ORIGIN_NAMED`; two are described from Men's Health UK write-ups, four from the coach's own captions), the rest of the tibialis work, the COREFX X-Barrow (a retailer lists it as a plate-loaded push sled and wheelbarrow carry in one, 142 lb, 450 lb capacity) and other sleds, travelling lunges and crawls. Each has a row, a `difficultyOverrides` entry, an `RS_ROUTE` pin and a `MOTION_ROUTE` template for the flat figure; `LOG_AS` where the title would log it wrongly; `VAR_MUSCLE_CONTRIB` where its family has no credit (and for the existing sled pushes and drags, which earn muscles now that feat 911 logs them in sets).
  New drawing options, all on existing motions (the count stays 126): `hip-thrust {hang}` (hands on a racked bar above where the bench edge was, the loaded bar drawn on the hips as a prop); `lsit {pike, scis}` (`'flutter'` for the quick one) and `{pike, straddle}`; `inverted-row {feetUp}` (the heel height is `fy` throughout, and the bottom is searched below level); `calf-raise {tibBar, tibImp: 'kb'|'db'}`; `sled {barrow}` and `carry {frame, barrow}` (the wheelbarrow sled on its skids and on its wheels).
  **Still on the nearest drawing** (marked NEAREST at the route): hammer-row-curl (the row, no curl), kb-titanic (a floor twist, no bench, no lowering beside it), kb-barbarian-clean-thrust (no drop behind the head), kb-mother-ducker and goblet-duck-walk (no bell, no staggered stand), kb-monkey-king (no box, no pull), db-death-frogs (no dumbbells, no sumo squat), overhead-walking-lunge (not a barbell), tank-sled-push and sled-treadmill-push (a plain sled), wheelbarrow-backward-drag (a plain sled on a strap). Left out until they can be drawn: forward and lateral sled drags, the rack chin-up, the one-arm inverted row, the bodyweight curl on a racked bar, the lizard crawl.
- **Things that leave the hands (feat 965):** a film may carry `flyAt(J)`: the place of the ball, bag or bell while it is in the air, or null while it is held. `_mFly(off, down, back, A, B, h, floor)` builds the usual flight. Films that throw run once through s from 0 to 1 (load, throw, flight, fetch) and end in the pose they start in. `rsBarHang` hangs chains (`chains`) or bands (`barBands`) from a bar, also for the filmed deadlifts in `REP_STUDIO`. The rollouts share `roll(angle)`: one straight body line about the knees and one straight arm. `pendulum-squat` is motion number 137.
- **Kettlebells, clubs, plates and YBells (feat 967):** in the swing, `hth` says what happens at the top: `1` changes hands, `'toss'` floats the bell across, `'flow'` alternates a flip with a pass; the bell is drawn free of the hand between letting go and the catch. The kettlebell biathlon is `['oly','kettlebell',{bia:1}]`. In `RS_MOTIONS['oly']` a wide grip hangs on long arms: `long` keeps the bar within reach and `fill` adds steps between the keys, so that the bar follows the shoulders. The burpee takes `yb` (two YBells that stay on the floor) and `bagUnder` (beside the bag, then a step across). Checked by `test/drawings967.spec.mjs`.
- **The last open drawing reports (feat 968):** 116 films redrawn. New motions: `breathwalk` (the breath-hold walk), `two-up` (Hyrox doubles) and `class` (other cardio). A film that needs a second person calls `rsPartner`. A `_mSeq` film names the row that takes the reader's hold time with `holdAt: 'pN'`, counted from 0; without it the last row takes it. On a stair machine the stairs sink and the feet stay near the same height, so the loop closes. Foot drills use a close camera of their own. Checked by `test/drawings968.spec.mjs`.
- **Small drawing repairs by table (feat 969):** every `yb-` film gets `spec.ybell`, and `ybell(c, d, e)` draws the triangle where a dumbbell (middle handle) or a kettlebell (outer handle) stood. `RS_ARMS` sets the arms of a routed film again, key by key: `hip`, `hips`, `wing`, `floor`, `long`, `cross`. Its targets may be `rel` only when every key's are, because the mark carries over between keys. `RS_EZ` draws a short bent bar, `RS_BARE` takes away weights that the text never names. Opening views in `RS_YAW_ID` take `yaw,pitch,dx,dy,k`; a negative `dy` moves the figure up. Checked by `test/drawings969.spec.mjs`.
- **Runs tire the legs (feat 973):** `recentRuns()` lists the runs of the last 8 weeks once each (a hand-typed copy of a watch run is dropped), `runLegFatigue()` turns them into a drop per leg group and `recoveryReadiness()` adds it to the lifting fatigue. Size = hours x effort squared x 100, divided by what these legs normally carry right after a run, so a daily runner is not shown as worn out. The shares per muscle, `RUN_COST` and the slower calves after a long run are estimates, and the app says so. `state.runRecovery` (synced, on by default) turns it off. While it is on, `cardioSystemicFatigue()` leaves runs out, so a run never costs readiness twice. Hills are not known. Checked by `test/runlegs973.spec.mjs`.
- **Running page (feat 974):** `#/running`, under Reflect. Twelve weeks of distance, longest run in 30 days, a note when the last run was over 10% longer than any in the 30 days before, a fitness line (one point a week) with lifting and other cardio counted, and months as totals. The arithmetic is `running.js`, shared with Run315: the original is `CoworkSyncHub/running.js`, CI and the deploy take the newest copy and keep ours if the download fails, and `test/check.mjs` checks its known answers. It is imported when the page opens, never at start; if it fails, only this page says so. Runs come from `recentRuns()`, so a hand-typed copy of a watch run counts once. Nothing is stored. Left out on purpose: race predictions, training paces, and a second tiredness score. Lifting load = hours x 10 x (mean set RPE - 2), RPE 7 when fewer than three sets were rated: an estimate, about a third either way.
- **Progress photos (feat 974):** a tile on Body opens Bodybuilding Progress Coach. No photos in GymTracker (the maker's choice).
- **One activity, one count (feat 975):** `typedCopies()` names every hand-typed cardio entry that copies a watch entry (same kind, same day, typed from 30 minutes before the watch's start to 3 hours after its end, minutes within 25%). Every cardio total skips those entries; the entries themselves stay in the log.
- **Yoga (feat 975):** `YOGA975_ROWS`, 91 poses and flows in `iso-poses` and 8 practices in `breathing`, slots 0x627-0x689. Eleven sections; poses that live in other movements are cross-listed. Holds are logged in seconds, flows in rounds. Drawn by five motions: `standpose`, `armpose`, `yogaflow`, `matpose`, `sitpose`, each a table of poses. Fifteen more motions (`mudra`, `chant`, `gaze`, `listen`, `write`, `read`, `table`, `trace`, `walk`, `breathe`, `prostrate`, `dance`, `drum`, `eat`, `chore`) have no exercise here: InsightMaster plays them through `figure.js`. They take `kind` and a seat (`lotus`, `half`, `seiza`, `chair`); an unknown kind shows the first one.
- **Pilates (feats 976 to 978):** 75 mat, standing and wall exercises in `pilates-mat` (slots 0x68A-0x6D4), and three movements of their own: `pilates-bands` (37), `pilates-props` (ring and small ball, 47) and `pilates-cable` (35), slots 0x6D5-0x74B (0x74C is free). All are logged in reps; only the cable machine asks for a weight. Exercises that existed under another name are cross-listed, not doubled. Drawn by six motions, each a table of poses: `pilroll`, `pilside`, `pilbase`, `pilband`, `pilring`, `pilcable`. The studio machines are four more movements, `pilates-reformer` (66), `pilates-tower` (21), `pilates-chair` (20) and `pilates-barrel` (16), slots 0x74D-0x7C7; next free 0x7C8. `_pilKit` draws the machines once, and seven motions use it: `refbar`, `refbox`, `refarms`, `refstand`, `piltower`, `pilchair`, `pilbarrel`. The carriage, springs, ropes, bands, ring, ball and cable are placed from the solved hands and feet in every frame, so they cannot come loose. Checked by `test/pilates976.spec.mjs` and `test/neglect955.spec.mjs`.
- **The Golden Decagon (feat 980):** ten seed plans, `seed-deca-1` to `seed-deca-10`, and the split theme `golden-decagon`: one ten-day cycle, days 5 and 10 at home, the others at an ordinary gym. Asked for as the next step after the Iron Hexagon, with every muscle in the right amount. One cycle, read as seven days, gives each of the 40 muscles that strength work can train 98 to 120% of its `mav`; the 15 that need a few minutes every day (face, eyes, jaw, mouth, voice, breath, pelvic floor) stay below on purpose and are on the home days. Each step names one lead exercise and stand-ins for a gym without it, three in four of which train the same muscles to the same degree, and carries its sets, reps and reason in its note. `DECA_LISTS` holds three lists (how to run it, what to have ready, when to stop and get help) that open from each of the ten plans. Five targets were too high for what the muscles are and were lowered: forehead, jaw sliders, chin and neck skin, scalp and ears to 2 sets a week, eye movers to 5. The maker's own log was not used: the sets follow the general targets.
- **Plans in parts (feat 980):** a plan step may carry `head` (the heading of its part), `bookend` (`warmup` or `cooldown`: the plan's own, offered on the start sheet, never scaled and never needed to complete the plan) and `secs` (how long a set takes with its rest, used in place of the pace of a set). `planPartsHtml()` is the one place that folds a plan into parts, one open at a time, in the live guide, the plan editor, the read-only view, the exercise picker and the execution view; a plan without headings is one list, as before. An agent's plan may set `head` and `bookend`, not `secs`.
- **A day at home (feat 980):** `allDay(session)` is true when most main steps of its plan have `secs`. Such a workout stays open until it is ended or the day is over, and then ends at its last set (`endReason` `day-over`). In a pause of ten minutes (`inPause`) the clocks, the rest bar, the pace notes, the heart rate and the screen lock rest. `trainedMin()` is the one length of a workout: the clock without any stretch of more than 40 minutes, or the reader's own longer limit, in which nothing was logged; at home the wait before the first set is such a stretch too. `closeWorkout()` is the one end without the button (score, heart rate, plan result, hub row), at the last set or when a linked watch recording stopped, `sessionForNow(at)` the workout a set belongs to (the open one, else the last one of the day it was done on that was logged on this device), and `logWorkoutToHub()` the one place that tells the hub, with ids, so nothing counts twice.
- **Which device a workout belongs to, and what comes after its end (feat 980):** a sync keeps one whole copy of a workout, the newest, so an open workout from another device is never gone on with or ended here (`openElsewhere`); sets logged here start one of their own. Until twelve hours after its last set it cannot be corrected, deleted from or annotated here either (`refusedHere` says so), and nothing gives this copy a newer time (`busyElsewhere`). What the app adds by itself, a watch recording or an AI review, is dated a millisecond after the copy it was added to (`touchLightly`), so it never beats a set logged elsewhere. Two windows of one browser share the storage: the one that is behind starts again when it is looked at or clicked into, or when it would end a workout; its typed sets come along and it writes nothing more meanwhile (`otherWindowSaved`). A workout nobody ended is over for every screen after twelve hours, as before, but the automatic end still finds it for a week (`forgottenWorkout`) and ends it at its last set. Such an end is dated a millisecond after the last change of the workout, not today, so a correction made meanwhile on another device wins. `keepDraft()` saves the sets typed in the open sheet before the workout they belong to ends; `draftIn()` says which typed sets are part of it: those of its own day or within twelve hours of its last set, and none from long before it began. Sets typed one evening and saved the next day go to the workout of that evening, or to a new one of that day (the last set done decides, so a sheet with sets of two days goes to the later one), and a workout started the evening before begins with its first set, with the pulse measured since (`sessionToLog`). `countLate()` works out the score, the plan result and the end again when something is added after the end, and `gradeAgain()` the score when a set is corrected, deleted or put back. A set or a cardio entry that is corrected keeps its time. The first copy of a built-in plan is the app's own (`planEditTs`), so it never beats what the reader changed or deleted on another device.
- **Correcting a logged exercise (feat 980):** the sheet then holds a copy of what is saved, never a draft (`_editExistingNow`). `savePending()` writes nothing meanwhile, and what you were logging, a superset too, waits in `modalState.draftWas`, so opening a logged exercise asks nothing any more (feat 499 did). `endEdit()` is the one way out: it brings the draft back and, if you changed something without saving, offers that once more. Before, a logged exercise that was opened and closed stayed in the sheet as a draft, and its sets could be saved a second time; `loadState()` drops such a draft of an older version. `modalState.editOf` holds which entry was opened (day, exercise, attachment, time of a set), so its attachment can be changed, sets saved while a correction waits for its Undo are kept (`had`), the sheet is read again after Fix weights (`editAgain`), and of two runs on one day the one you tapped is corrected, deleted and put back (`openedEntry`, `removeExerciseFrom`, `restoreFromTrash`). No workout ends by itself while a correction is open.
- **Which step a set counts for (feat 980):** `_allocSetsToSteps` gives a set first to the one step that names its exercise, and only then to a step that would accept the whole movement, unless without that more sets find a step and none is worse off. Spare and lighter sets of a named exercise stay with its step and do not tick off a later step of the same movement. So the coach offers an exercise of this workout again only when its sets would count at the step. The picker lists the named exercises first (`stepNamedRows`), the coach chooses among them, and on a day at home the next step stays in the part you are in (`partNow`, `stepAfter`). A run, a ride or rounds on the bag are one entry, however many rounds they had: `_allocBouts` gives it to the first open step that names it, or that asks for a movement most of whose exercises are cardio, and fills that step. Before, it counted for none, and seven plans could never be completed. When the lifts are done and stretches are left, `stretchesLeft()` says so in both dialogs and opens the first one. `planExec` no longer stores `detail`: it is worked out when it is shown.
- **Second check of the yoga and Pilates exercises (feat 979):** 59 of them also stand in the movements they belong to (`SECONDARY_PARENTS_BY_ID`), the best-known poses have their Sanskrit names in `EX_AKA`, and one exercise that existed twice is merged. `computeAlternatives` offers the exercises of the same section first, and never a pose that rests on the neck (`NECK_LOAD`) in place of a gentler one.
- **Blood pressure, and when to measure what (feat 972):** readings are rows of `state.bpLog` (`{ id, at, sys, dia, pulse, after, note, updatedAt }`, mmHg), one of `SYNC_ROWS`, so they merge row by row, with Undo, CSV and JSON export. `buildAppExportPayload` names its fields and does not name this one, so readings do not go to the AI. The page never judges one reading: `bpWeek()` averages the 7 days up to the latest one and needs 3 days, against the European home limits (2024 ESC patient guide: 120/70 and 135/85). `after` marks a reading taken during a workout or within 30 minutes of it, which stays out of the average. 180 or 120 and up shows at once what to do. The reminder is one of `bodyMeasures()`: every 30 days, and only once there is a reading. `measureHowHtml()` holds the best time for every measurement. Checked by `test/bloodpressure.spec.mjs`.
- **Second look at the drawings, part two (feat 971):** the rest of the list, about 110 films. New in the kit: `spec.axis(J)` gives the way a held handle points, and the fist tilts with it (maces); `spec.camAt(J, view)` returns a camera for one moment, or null for the usual one (`tense-and-let-go` comes closer for the shoulders and the face); `chair2`, `bent`, `roman` and the hand drill `crush` (a coil-spring gripper). The foot drills sit on a chair and are seen close up when they have a drill; the plain motion keeps the wide view, so that the reel does not crop the head. `rs` checks that hold for the whole list: every limb reaches, and no joint is under the floor. Checked by `test/drawings971.spec.mjs`.
- **Second look at the drawings, part one (feat 970):** jumps, pull-ups, burpees, carries, calf raises, pulldowns, machine rows, curls and crunches, face pulls, squats, presses and battle ropes, about 110 films. A load that is hugged takes `gearAt` between the arms and the chest. `br-sled-pull` moves its sled with every pull. `battle-ropes` is drawn by the same code as the `br-` drills. Fat-grip sleeves are `['cap', a, b, 3.7, 3.7, 'machine', 0.35]`: blue, and one step nearer the viewer, so that the bar does not cover them. `bigBall` gives a full-size exercise ball in the hands. Checked by `test/drawings970.spec.mjs`.
- **Things held their own way (feat 966):** the hand trainers are close-ups (`['hand','none',{drill}]`: `claw`, `ring`, `trainer`, `rice`, `fingerbar`). On the whole figure `spec.fingers` opens the hands and `_mHandTo` bends the wrists, so wrist curls and rollers move at the wrist. `RS_MOTIONS['oly']` with `sbx` draws a sandbag held from below, a mace held upright and the end of a landmine bar (`cp`, `dead`, `mace`, `maceSq`, `lm`, `lmRdl`); each key says where the hands are, and the thing is drawn from the hands. The W-raise lies face down on the incline bench.
- **What stands beside the moving figure (feat 964):** the step list has one row per step (`.rs-ph`); steps in a row with the same sentence share one row. A sentence used by every exercise of a film stands in the film; where an exercise needs other words they are in `RS_SAY` (exercise, step from 0, `'sentence'` or `'Label|sentence'`). Captions follow STYLE.md and hold at most 112 characters (test/captions964.spec.mjs).
- **Lit muscles (feat 964):** `rsLight` takes the muscles from the exercise's own credit list, each as bright as its share, and only the timing from the film. `rsIdle` finds the limb that rests from the movement and keeps it dark; `RS_REST` holds the exceptions. Films without a list, and those in `RS_LIT`, keep their own glow. A new catalogue exercise needs a row in `VAR_MUSCLE_CONTRIB` (or a family row): credit read off the film is only for the user's own exercises now.
- **Set-up guides (feat 964):** `GUIDE_SAY` (exact lines per exercise) is laid over `GUIDE_FIX`.
- **The missing exercises (feat 963):** the gap audit compared the catalogue, group by group, with what gyms, sports and physiotherapists use. 79 exercises were missing. They hold slots 0x5D8 to 0x626 of `EXTRA_VARIATIONS` (`GAPS963_ROWS`); the next free slot is 0x627.
  **What a new exercise needs**, in the order the tables are read: its row (`compactRowsToVars`), its credit in `VAR_MUSCLE_CONTRIB` or its area in `STRETCH_TARGET`, its level, its section in `SECTIONS` (2 to 20 in each), its log kind in `LOG_AS`, its loading tool in `VAR_EQUIP_OVERRIDES`, its other movements in `SECONDARY_PARENTS_BY_ID`, its set-up guide in `GUIDE_FIX` (`'*'` for none), its drawing in `RS_ROUTE`, its flat figure in `MOTION_ROUTE` (which also picks the set-up guide of an exercise without a `GUIDE_FIX` row: a drill without weights must not be told to raise the weights), and the pictures of its equipment in `GEAR`. `test/neglect955.spec.mjs` fails when one of the new ones lacks its text, level, credit or a drawing of its own.
  **Other names:** `EX_AKA` holds the nicknames and complaints of one exercise by its id ("carpal tunnel", "rolling thunder"). `EX_ALIASES` stays for words that many exercises share.
  **Exact names:** `_bare()` strips a title to its letters, without brackets and without the plural. When the whole query equals it, `pickerWordHit` returns 2 and the exercise leads, in the picker and in the Reference. Before this, 150 of 2,372 names did not come first when typed in full. `computeAlternatives` breaks a tie by the distance in level. Among the Best matches a logged exercise gets 16 points and more, a name that begins with the word 14 more than one that only holds it: "press" opens with your bench press, not with the press to handstand.
  **Drawings:** five new motions, each with a `drill` option: `shoulder-care`, `pinlift` (one-hand lifts), `hand-hang` (rings, pegs, rungs), `floor-drill` and `leg-drill`. The rest are options of motions that were there. `test/gaps963.spec.mjs` measures what the texts promise: the stick keeps its three points, the bar stays behind the legs, the hands leave the floor, one hand always holds a rung.
- **Each run once, each setting by its own time (feat 962):** the sync repair found while studying whether the fitness apps should be merged.
  **One run, one entry:** `runsOnce()` runs at start, after every import and in every merge. A `garmin:` row and a Strava row that begin within two minutes of each other, neither more than five times as long as the other, are one activity. The Strava row stays and takes over what it lacks: numbers, the linked workout, a delete. Each activity keeps one imported entry, the one changed last; what the reader typed on another moves to it or goes to the trash. Every device comes to the same answer in any order. An imported entry has the id `act-<activity>` and the activity's start as its `updatedAt`, so two devices make the same entry and no import is newer than an edit. The tombstone of a deleted import carries `run` and is never pruned, since its activity is still in the list. `notRun` on a workout holds the activities the reader took off it.
  **Which exercise:** `_STRAVA_CARDIO_MAP` reads Strava's names and Garmin's. The third part of a row is where that type landed before; an entry still there moves, one the reader moved stays. A type that is no cardio (a motorcycle ride) maps to null and makes no entry.
  **Settings:** `state.syncAt` holds when each setting (`unit`) and each entry (`favoriteVars/<id>`) was last changed. A time without an entry means it was removed. `syncStamp()` in `saveState` finds what changed by comparing with the last save, so no writer has to remember it, and `syncMerge` takes the newest of each. A new synced setting goes into `SETTINGS_KEYS`; a map by id or a list of rows also goes into `SYNC_MAPS` or `SYNC_ROWS`. Before this, a push first took in the cloud copy whole and undid the change that caused it.
  **Workouts:** `sessionStamp()` gives a workout its own `updatedAt` when its text changed and its time did not (it ended by itself, a plan was put to it, its last set was deleted), so the cloud's older copy no longer wins the draw. What every device works out for itself (`runsOnce`, the start-up) renews `_syncWas` and counts as no change. The stamping may fail; the save goes ahead without it.
  **Storage:** `stateText()` leaves out a plan's newest revision when it equals the plan, and `loadState` puts it back. Write the state to localStorage only through it. The cloud copy and the exports stay whole. A version from before this one cannot read what it leaves out, so if this is ever taken back, the line in `loadState` has to stay.
- **Search order, guides that fit, plans whose steps change (feat 961):** the second half of the gap audit, about finding things and about texts shared by a whole movement.
  **The word before its letters:** both searches still find everything `pickerMatches` finds, and sort it by `_startsWords`: a movement with every typed word in its own name, then one with them in an exercise's name or other names, then one that only lists such an exercise, then those that hold the letters somewhere. `EX_LATIN` gained what people type for the complaint ("tech neck", "bunion"); a `+` joins words that count only together, so "flat" alone does not bring up flat feet.
  **Set-up guides:** a guide belongs to a movement, or to a pattern when the movement has none (`positionFromPattern`), and was shown for every exercise in it. `GUIDE_FIX` corrects it by exercise: lines that do not fit are left out (`*` = no guide at all) and lines that should say something else do. A row that starts with `@name` takes that entry of `positionByPattern` in the place of the movement's guide, and `@` alone shows only the lines of the row. It was made by reading all of them beside their exercise. A new exercise gets the movement's guide, so read that guide beside it and add a row when it does not fit. `OWN_SETUP` is for drills that do the opposite of their movement: no guide, no general set-up and no movement cue read aloud.
  **Built-in plans whose steps change:** `SEED_STEPS_WAS` holds the fingerprint of the steps a plan had. A reader's copy with those steps and the app's words takes the new steps as its next revision, marked `app: true`; workouts done before are still judged by the steps they had (`planAtRevision`). `planEditTs` and `planNewer` leave the app's revisions out, so they never beat an edit made on another device. When you change the steps of a built-in plan, add the old fingerprint. A plan with EMOM in its name lasts one minute per set (`emomPlan`).
  **The chart:** six more deep muscles in `ANATOMY_LAYERS`. `chartDeep` and `chartFace` find the muscle of a glossary entry, and `showOnChart` turns the deep layer on or opens the face chart.
- **One exercise, one place, one history (feat 960):** the gap audit after the new categories found the same exercise listed under two movements, credit copied from a movement to exercises that work something else, and links missing between movements.
  **Doubles:** `VAR_DUP_RECONCILE` holds 111 pairs. `keptVar(uuid)` gives the exercise whose history the copy joins, `standIn(uuid)` the one shown in its place; they differ for the five `solo` pairs, where the copy was several exercises under one name ("Fat-Grip Pull-Up or Curl") and keeps its own sets. `joinCopies()` moves everything stored by exercise (sessions, notes, videos, weights, favourites, pins, plan steps and their saved revisions, supersets, the open set) at every start and after every import or sync, because a device that has not updated yet can send the copy back. It does nothing the second time and does not touch `savedAt`. Two entries of one exercise in the same workout or superset stay two, because an entry is found by its exercise: under one id, deleting one would take both. A moved entry remembers its old exercise in `was`, so the fingerprint of an AI review and of a confirmed set stays the same, and Undo can give a copy its own name back when it took the free one meanwhile (`restoreFromTrash`). When a copy that was always timed joins an exercise that was counted, its sets get `u: 's'`. A new per-exercise store goes in `PER_EXERCISE`.
  **Hidden and shown:** a mark on the exercise shown hides it only when all its copies are marked too (`isMarked`, `toggleMark`), because a mark on one of the two was there to keep the other. An exercise counts as available when its own movement or the one its copy was in is (`_HOMES`), and the picker lists it under the one that is not hidden (`listedAtHome`).
  **How an exercise is logged:** `LOG_AS` gained the drills nobody counts and the band work that has no weight. Changing the kind of an exercise somebody has already logged would turn 15 reps into 15 seconds, so `LOG_WAS` names the old kind, and an exercise with one set of that kind (`_COUNTED`, filled by `joinCopies`) keeps it. A set timed from now on says so itself (`u: 's'`, `setUnit`), as a distance keeps its unit, so an old backup, an old device or a deleted workout can never turn reps into seconds or back.
  **What an exercise trains:** 358 exercises have a row of their own in `VAR_MUSCLE_CONTRIB`. `shareTables(c)` sums a row by head, muscle and group, and `varHitsMuscle(uuid, id, level, secondary)` asks it: a muscle is a main one when its share is at least 85% of the largest and a fifth of the work, and an exercise that spreads its work so thin that no group has 18% is a main exercise for none. Credit guessed from a drawing counts as "also trains" only from a quarter share; the test pins the list of exercises that have nothing better.
  **Plan steps:** `_allocSetsToSteps` hands out the sets both ways, in the order of the plan and with each step's own exercise first, and keeps the way that fills more. In a list of steps an exercise stands under the step that names it (`optionOwns`, `_execStepOfVar`), and in a running workout under the step its sets count for (`planStepForVar`).
  **A set without a weight** is in as soon as its reps, time or distance are (`setIn`), for the rest timer, the current set, the plan, the voice and the warning before typed sets are lost. Each of those asked for a weight before. The weight can be left empty wherever it is no part of the measure (`wFree`, everything but weight and reps).
  **Grades:** today's set and the earlier ones go through the same score (`gradeScorer`, `setScorer`). From feat 517 to feat 959 today's weighted pull-up, dip, push-up or carry was scored on its added weight alone, so steady progress read "D". `regrade()` runs in `joinCopies` and works the grades stored since then out again; `finalScore.v` 2 marks one that is right. In a timed drill with a tool (swings, a sledgehammer) only the tool and an arm move, so `_exHoldRows` adds a twentieth of the bodyweight to the load, not all of it.
  **Another exercise under the same sets:** `countKind` says whether an exercise is counted in reps, seconds or metres. When it changes, the weights go along and the counts do not, and the app asks first when two sets or more would be lost. **A clock** on an exercise that is done for long (a sauna, a workout against the clock, club swings) may run for three hours before the set counts as forgotten (`longClock`), and the workout does not end around it.
  **Links:** `SECONDARY_PARENTS_BY_ID` gained 350. In a movement's list the linked exercises follow its own sections, grouped by the movement they come from (`viaSecs`, `secsOf`, `bySection`).
  **Alternatives** compare what two exercises train (shared weight of the muscle shares, at least 0.45), or for a stretch the muscles it lengthens, or for a mobility drill its areas. At most one level harder than the exercise itself. They are worked out when the tab is opened.
  **A past entry open for correction** counts as an activity (`editingPast`): the sync waits, a page redraw leaves the sheet as it is, and every correction stamps the workout, or the next sync would put the old weight back.
  **Names of movements:** `FAM_WAS` keeps the ten old names for the searches. The two movements of cardio machines are one: `applyExtraFamilies` adds the second under the same title and `dedupeFamilies` joins them, leaving out hidden copies. A plan step that names the second stays as written, because a device on the old version still has it: look a movement up with `resolveFamilyId`.
- **The words (feat 959):** the maker found that the spoken briefs, and much else, read like an older AI: slogans, half sentences, dashes, "the whole job". `STYLE.md` now says how every text a reader sees or hears is written, field by field, and `test/style.spec.mjs` checks the mechanical part of it on every exercise, plan, glossary entry and phrase of the interface. All 2,404 exercises, the family texts, the position guide, 226 plans, the glossary, the coaching pages, the three guides and 252 interface strings were rewritten to it. Every rewritten text was compared with the old one, because a rewrite must not lose a number, a setting or a warning; the ones that were wrong were checked against a source and corrected.
  **Names:** 299 exercises whose name was shorthand were written out. `TITLE_WAS` keeps the old name by uuid, and the picker's search, a plan's pattern step and an import by name still know it. Rules that read a title (`EX_ALIASES`, `EX_LATIN`, `EQUIP_MATCH`, `exMode`, the drawing templates) see the new one, so a new rule must be written for the new names.
  **Plans a reader already has:** `SEED_WORDS_WAS` holds a fingerprint of every wording each built-in plan has had. A stored copy with one of those takes the new words; a plan the reader reworded keeps theirs. `cloneSeedPlan`, its revisions and the reader's edits are otherwise untouched.
  **One equipment rule:** `varMatchesEquip` serves the planner, the picker and the Reference: the name, then the tool the log opens with, then what the movement can use. The Reference had its own rule that read cues and set-ups, and so found a "bar" in any sentence. `bandOnly` is an exercise worked against a band alone: nothing to load, and it counts as bodyweight.
  **What an AI writes into the app** follows the same rules: `COWORK_WORDS` stands in every channel's instructions and in the morning brief. The coaches' own lines (`COACH_MORE`, the personas) keep their voices and are not part of this.
  **Mobility areas by id:** a drill whose words no longer name the area it reaches has an `@area` entry in `STRETCH_TARGET`.
- **Drawings open where the muscle shows (feat 956):** every drawing opened from yaw 26, a little behind the right side, which hides the chest, the arms and the front of the legs. The pixels the lit muscles change were measured over the whole catalogue from ten angles; `RS_YAW_MOVE` (by movement), `RS_YAW_ID` (by exercise) and `RS_YAW_KEEP` (the ones that keep the old angle) set the 3D view's eye in `rsRoutedSpec`, and never override a drawing that sets its own. The older neck drills lit the traps on a neck a few pixels wide: `_rsNeckFace` puts them on the close-up of feat 955 with their plate, harness, band, pad or hand, and `body: 'side'` keeps the Side view and the stills on the whole figure. In such a spec the figure's right (+z) is -x of the close-up, so `hs`, `hy` and `mSide` are turned round there.
- **The categories a reader browses by (feat 958):** the picker's one category button stepped through eleven groups at a tap each, and some movements had grown to 130 exercises with no order in them. `CATEGORIES` is a map over movement ids: 14 categories, each with its groups. The movements' own `mega` and `sub` stay as they are, because rest times, the coach's cues, the muscle credit and the clock read them; a movement missing from the map falls under its own `mega`, and `test/categories958.spec.mjs` finds one that was forgotten. `SECTIONS` cuts the 43 longest movements into 220 named sections (1,724 exercises, each in exactly one): exercises done the same way sit together. An exercise listed from another movement goes in the section of the copy it replaces, else last under "Also listed here".
  One sheet serves both pages (`categorySheet`): tiles for the categories, then the groups, then the sections, each with its count, and a count is of different exercises. In the picker the choice is Category, Group and Section buttons, and only the narrowest one shows as a filter chip. The labels have their own translation keys (`category: Chest`), since "Chest" is also a tape measurement and font.js has no context for a key. Tests must wait 450 ms before the first tap on a sheet: it ignores ghost taps for 400 ms.
  `toast()` lets a plain message wait (`_toastNext`, the newest one) while a bar with a button is up: the daily study note could wipe Undo off the screen.
- **What a rolling drill lights, and muscles seen through the body (feat 957):** `RS_LIT` says which muscle each rolling, pressing or stretching drill works, and on which side (`spec.mSide` now works on the arms too); before, they lit the arms that hold the body up. A muscle no camera can see (under the ribs, between the thighs, pressed on a ball) is drawn a second time, faintly, over the body: `spec.thru`, set for every lit smash or release drill and for `RS_THRU`. An eye in `RS_YAWS` may carry a slide and a zoom after its two angles (`yaw,pitch,dx,dy,k`), and an exercise with an eye of its own always opens on it. The lit pixels are now measured as the mean over the working part of the rep, since one moment misled: whole groups (overhead presses, machine presses, crunches) turned out to show almost nothing. A second scan projects the hands, feet and head through the opening camera for the whole rep and lists the drawings where one leaves the picture; only the close-ups may.
- **The muscles nobody trains (feat 955):** the maker asked for an audit of "any weird muscle group I am somehow neglecting, even like the face". Four researchers went through the body (head, neck and throat, shoulder to low back, hip to toes), two others checked every claim against its source, and a critic read the result as a user: 246 named muscles, 154 directions of movement. Eighty-eight exercises were missing and 540 of 2,312 credited the wrong muscles or shares.
  **Rows and slots:** `FACE955_ROWS`, `EYE955_ROWS`, `VOICE955_ROWS`, `HAND955_ROWS` and `CONTROL955_ROWS` are five new movements (`face-training`, `eye-training`, `voice-training`, `hand-training`, `muscle-control`); `HEAD955_ROWS` and `BODY955_ROWS` join the movements they belong to. Slots 0x580-0x5D7, next free 0x5D8.
  **The model:** the group `face` (forehead, eye closers, smile, chin and neck skin, scalp and ears, eye movers), and `pterygoids`, `throat`, `voice`, `forearm-rotators`, `quadratus-lumborum` and `knee-rotators`, all `minor`: they read neutral until you train them. Deep ones have no shape on the map. An EMPTY row in `VAR_MUSCLE_CONTRIB` means "trains nothing" (a stretch, a skill, or a few unloaded squeezes inside a family of lifts). Rule for credit: an unloaded control drill credits only the small muscle it is for, never the chest, lats, traps, abs, back or hamstrings; stretches and releases go in `STRETCH_TARGET`.
  **Corrected defaults, with the reason:** squat and leg press credit the adductors and not the hamstrings (ten weeks of full squats: adductors +6.2%, hamstrings unchanged, Kubo 2019, MED/31230110); push-ups had no split of their own and paid the chest alone; deadlifts, rows, pull-ups, pulldowns and shrugs pay the grip and the brachialis a little, except the ones done with hooks; lunges give the side glutes a share; hammer and reverse curls the thumb-side forearm. One exercise at a time: seated calf raises to the soleus (PMC10753835), kickbacks and one-leg bridges to the glute max (PMC3201064), reverse wrist curls to the extensors, side planks and suitcase carries to the quadratus lumborum (MED/11415616), levers and handstands to what holds them, battle ropes in a squat, lunge or hop to the legs as well. The two wrist-roller directions had each other's names. The small grip shares do not make 150 pulls "forearm work" in a plan step: `varHitsMuscle` asks 15% of a secondary forearm or brachialis.
  **The list of what you leave out:** `neglectedMuscles` (the card `renderNeglectCard` on the Volume page) names every muscle that got less than one set in four weeks, main muscles first. A stretch or a release counts as one set. Three things the weekly bars cannot see: `NEGLECT_SPORT` (sport, cardio and held poses pay no volume on purpose; one session counts here as one set of its main muscles, or a runner would be told the calves got nothing), `NEGLECT_RELEASE` (the older foam-roller drills by the muscle under the ball) and `NEGLECT_PARTS` (parts one bar hides: the short head of the hamstring, which only knee bending reaches, the rectus femoris, which squats hardly train, the upper and lower traps). `exercisesForMuscle` offers what leads with the muscle, then the next best shares, then stretches.
  **The close-ups:** a spec with `face: true` is drawn by `rsFaceSvg`, one with `hcu` (a function of the frame that returns one or two hands) by `rsHandSvg`; both paint through `_cuPaint` and skip `rsScene`. The face reads its fields from the keys' `fc` (every key must carry the same fields: deep blends hold a missing number constant); the hand poses are computed, with the thumb given by directions (`T()`), and `rsHandFinger` gives a finger's joints to the drills that touch it. The older jaw, tongue, lip and palate drills and the two rubber-band hand drills moved onto them. `isolate` holds the whole-body drills where little moves; `spec.mSide` lights a muscle on one side, `absf`/`absg` move and light the six parts of the abs, `pecb` one pec.
  **Found by a last look** (five more reviewers: the drawings twice, the words, the code, and using it on a phone): `injectExtraFamiliesIntoReference` runs before the extras and adds to a card that exists, and `mirrorRestIntoReference` gives whatever is still missing an entry, so an exercise can no longer lose its text (87 had no entry in the release before); `EX_LATIN` holds the muscle names, matched as whole words (`a+b`: only when both are asked for), so "quads" does not find the quadratus; a minor muscle is never "over"; `smallDrillStep` times a drill for a small muscle at about a minute with no rest; `OWN_SETUP` lists the few exercises whose movement's general setup would say the opposite; an eye (`cam.eye`) may bring its own dx and dy; `spec.hairUp` ties long hair up when it would hide the work. The tool that caught the drawings nobody could read is node_modules/.rs/glow.mjs: it counts the pixels a working muscle changes in the view an exercise opens in.
  **In the app:** the category button Head & Neck (`headPart`, `inMega`, `inSub`: neck, jaw and mouth never had one); the face close-up under the muscle map; the face chart on the Anatomy page; `EX_ALIASES` by muscle name, so "popliteus" or "pec minor" finds what trains it; a general setup to read aloud for neck and grip drills (`positionByPattern`).
  **Left out on purpose:** drills a therapist must teach (Mendelsohn and Masako swallows, nauli: glossary only), the towel turn of the upper neck (near the arteries to the brain), one-finger hangs, a ball behind the knee, near copies (the soleus push-up is a line on the seated heel raise; toes in and toes out are the calf raise's own Toe Angle option, with what each one grows in its tip). Face exercises are described as control, not as a cure for wrinkles: the one study everybody quotes had 27 women, 11 dropouts and no comparison group. Tests: test/neglect955.spec.mjs.
- **All things psoas, all things Kegel (feat 954):** `PSOAS954_ROWS` (slots 0x561-0x57F) holds the 31 that were missing, spread over the movements they belong to: hip flexor strength in `hip-training`, the Garhammer raise in `abs-dynamic`, the stretches in `static-stretch`, the squeezes in `breath-pelvic-training`, the reverse Kegel in `breathing` (letting go is not training volume, so it credits nothing). Facts behind the text: straight leg raises held near 60 degrees put the psoas above 60% of its maximum and iliopsoas work rises toward end range (Juan 2024, PMC11546833); NIDDK's Kegel page (3 to 10 second holds, three times a day, three to six weeks to a first change); cones beat no treatment and may match squeezes (Cochrane, Herbison 2013); biofeedback did not beat plain squeezes in 600 women (OPAL, Hagen 2020); hypopressives do not raise pelvic floor strength on their own (PubMed 33218562); a floor that is always tight should let go first. `EX_ALIASES` makes "psoas" and "kegel" find them by name, the older ones too, and the four poses that let the floor go list `pelvic-floor` in `STRETCH_TARGET`.
  **The Kegel clock:** a `HIIT_BLOCKS` entry with `calm: true` says "Squeeze" and "Let go" instead of the coach's work and rest lines, is offered on the exercise only (never on the HIIT page), runs every hold on the exercise you opened, and is saved as ONE set as long as one hold, because the pelvic floor's weekly target counts rounds. `workoutSyncHold` now holds for `activityRunning()` (a workout or an interval clock), and font.js keeps the screen on for as long as it is held: a clock with no workout open used to let the phone dim.
  **Credit:** `RIG_TO_MUSCLE` had no hip flexors, so sprints, high knees, climbers and tucks credited them nothing; the drawings of leg raises, sit-ups, hollow holds, L-sits, climbers, pikes, dead bugs and runs now list them too (not the Janda sit-up, which is done to switch them off).
  **Boxes** in the drawings show the end that faces the viewer (`endL`, `backS` in the stage renderer); they always painted the right-hand end. Tests: test/psoaskegel954.spec.mjs.
- **Undo, not "Are you sure?" (feat 953, standard 35):** `deleteWithUndo(kind, label, data, gone, back)` keeps a copy in `state.trash` (30 days, 200 entries, this device only, never synced), runs `gone()`, saves, draws and offers Undo for 8 seconds (`undoToast`; a tap beside the button only closes the message). `restoreFromTrash` puts the thing back, lifts its tombstone and stamps it newer than the delete, so another device that already heard of the delete takes it back; plans carry `restoredAt` for that. `removeExerciseFrom` is the one way to take an exercise out of a workout: the History page's own delete left no tombstone, so the next sync brought the workout back. Overwriting (reverting a plan, fixing logged weights, clearing the sheet) offers Undo without the trash. A question first is kept for wiping everything, for unsaved sets when you change exercise (feat 499), and for readers who turned on hold-to-confirm (`holdFirst`). Tests: test/undo953.spec.mjs.
- **Back, addresses, coming back, keys, shortcuts (feat 952, standards 36, 39, 43 and 44):** each page is an entry in the browser's history with its own address (`#/history`) and `{ gt: its number, page, y: scroll, sheet }`. `LAYERS` is the one list of what can lie over a page, from the top down, each with its test and its way to close: Escape and Back both take the first that is open (`closeTopLayer`), so add a new sheet there and nowhere else. Back with something open closes it and steps forward again, so no entry is lost. Entry 0 only catches the last Back; entry 1 is made at the first tap, because Chrome skips entries made before one. The app's own Back button moves at once and lets the browser catch up (`_navI` is where the app is, `_histI` where the browser is). `openFirstPage` opens the page in the address, its scroll and the exercise sheet; with no address it is Workout, as feat 241 decided. `?do=start` comes from the home-screen shortcut and is wiped from the address at once. Keys: `?` lists them, `/` searches, Space plays or pauses, the arrows move within a section, never while a text field has the focus. Tests: test/back952.spec.mjs.
- **Fast with years of data, and nothing from outside becomes markup (feat 951, standards 22 and 38):** `withHistMemo(fn)` remembers what `_memo(key, fn)` works out for as long as one screen is being drawn (`renderCurrentPage`, `renderModal`): each exercise's history, a hold's rows, the log newest first, the body log, the plateaus. Outside it everything is read afresh, and a save empties it. Use `_memo` only for reads. `parseOutside(text)` is the one door for files, the cloud copy, AI replies and shared feeds, and `parseStored` for this app's own storage (a backup the hub restored lands there): prototype keys are dropped, a `<` before a letter becomes `‹`, and straight quotes in a text that goes on to assign something become curly. Before it, hostile text in 32 kinds of field (ids, dates, weights) ran as code. Escape where text is drawn as well. `_saveFailed` shows a bar when the browser refuses a save. Tests: test/outside951.spec.mjs, test/years951.spec.mjs.
- **The first page waits for what it needs (feat 950):** the app is several classic scripts in one file, and the tracker's script draws the first page while the later ones are still being read. With a workout running, the Workout page draws the muscle map, whose shapes (`ANATOMY_REGIONS`) come later, so the start-up stopped there: an empty page and no rest timer. The first `navTo('workout')` now falls back to `DOMContentLoaded` when it cannot draw yet. Anything the start-up draws must either live above it or be ready for that. Test: test/boottoworkout.spec.mjs.
- **A pelvis that turns, a shoe that bends, and the last three borrowed drawings (feat 949):** three additions to the rig. `pt` (degrees, on a pose) turns the pelvis about the spine on its own: the hip joints move and the trunk's surface takes up the difference between it and `twist`, the shoulders. A foot with its heel up now stops with the ball on the floor (`rsRigFrame` limits the tilt) and its toes lie flat: `tq` on the solved leg is their pitch and the shoe is drawn in two pieces; 365 drawings had put the toes up to 13 cm through the floor. `turn` on a leg turns the foot about its shin, for a leg lying on its side. With them: `RS_MOTIONS['v-squat']`, a rigid lever about an axle 90 cm up behind the lifter (sizes measured from pictures of the Hammer Strength machine, good to about 5% and 3 degrees; the back pad goes from 20 degrees back at the top to 4 forward at the bottom, the opposite of a pendulum squat); the boxer's stance and cross (hips 47 degrees off square in the guard to 25 past it, turning about the front hip joint; shoulders 45 to 37; the back foot pivots on its ball; medians from motion capture, except the foot's turn, which is what coaches teach); and the lying twist (`floor-pose` kind `sptwist`: the pelvis rolls 70 degrees, both shoulders stay down). A drawing can choose its three-quarter camera with `cam.eye`: these are seen from the open side. Tests: test/feet949.spec.mjs.
- **Workouts against the clock: shorter is better (feat 948):** `isClockVar` is a timed exercise in the workouts category (16 of them). `setScorer` scores its sets by speed (3600 / seconds), so everything that ranks sets follows: the set tag, the trend, the grades, the rest timer. What shows a time turns the score back (`3600 / score`). `exBestSets` keeps the shortest time as the record, `exTargetProgress` counts a rung per second faster, and `exClockRows` / `clockView` fill the holds' popup by session: time, difference and record, with a second plot of speed where the first time is 100. The AI brief and the workout review say "lower is better". Sets with no weight still do not count toward the workout grade. Tests: test/clock948.spec.mjs.
- **Ten borrowed drawings replaced (feat 947):** the handstand push-up takes `close`, `hp: 'ball'` (the second hand up on a ball) and `one` (one hand on the floor, the hips shifted over it, a touch lower so the arm reaches); the archer push-up takes `leverBall` (a ball under the straight arm's hand that rolls out as the body goes down, a key every fifth so the arm stays straight); `machine-kickback` takes `multi` (standing side-on, a padded roller on a lever about the hip's own axis, behind the thigh above the knee); `sled` takes `tank` (a box on four wheels) `mill` (the treadmill's belt and push bars) and `pull` with `barrow` (the wheelbarrow sled dragged back by its own handles); `floor-stretch` takes `leg1` (the other foot against the inner thigh) and `lateral-lunge` takes `still` (the side lunge held on one side; it flowed across like the Cossack). Tests: test/nearest947.spec.mjs.
- **Holds have a table and a chart (feat 946):** the All-weights popup (feats 422 / 515) was kept from holds because its numbers are e1RM and Epley odds, and `exWeightRows` skips weight 0, so a plank or a dead hang had nothing. `exHoldRows` gives the same rows in seconds (longest, last, 90-day best, total, odds) plus one per session; the popup is one sheet with three fillings (lifts by weight, holds by weight, holds by session; a bodyweight-only hold shows its row as four tiles above the sessions) and the chart takes a view object (`WT_LIFT`, `holdView`) instead of assuming weights on the x axis. **The model:** weights are compared on Rohmert's endurance curve (`holdT` / `holdF`; sources and limits beside the code), not Epley. What a hold loads besides the weight on it is written down nowhere, so `holdBase` fits it from your own records, between 0 and your bodyweight, from pairs of holds done within three weeks of each other (bests months apart made someone moving up in plates look as if they stood still), leaving out any weight whose longest hold was matched with more weight on (`holdHard`: a warm-up or a target time, not an all-out hold; one light warm-up had turned the odds to 99%). Odds start from a line through your last eight days at that weight, so ten rising planks and the same ten falling no longer get the same number, and are pulled toward what the other weights say; `HOLD_SPREAD` and `HOLD_LUCK` were tuned on simulated lifters of known ability. By session, each best hold is put at the weight you work at most often ("as if at 35 lb"), the holds' answer to an e1RM trend. **One scale for a hold everywhere** (feat 517's rule): `getHistoryByKey` gives a hold's `topSet` as its best hold on that scale, worked out when first asked for, so the set tag, the live grade and workout grade (`gradeScorer`), the day's list, the history page, the suggestion card, the Progression page, the plateau note, the Trends slide and the morning brief agree with the popup; averages with lifts (the overall index, a muscle's index) take its `max`, the force it shows, because seconds rise much faster than strength. `isHoldVar` leaves out workouts against the clock (Fran, Murph), where longer is worse; `isStrengthHold` also leaves out stretches, mobility, breathing and recovery, which are never stalled and never a record in the brief, and no hold counts against the readiness score. Shared with the lifts since then: the reading stays in view at the foot of the chart (it was under the buttons on a phone), the plot comes before the line names, each line has a dot of its own shape, a clicked point stays while the mouse goes to Load, focus stays put and Escape closes the popup on top, `fmtAgo` counts calendar days, and projected weights step from your lightest one. Tests: test/holdtable.spec.mjs.
- **Battle ropes and the tire flip machine (feat 945):** two families, `battle-rope-work` (123 drills, cardio/conditioning, timed sets with no load, kept off the cardio-bout form in `isCardioVar`) and `tire-flip-machine` (9, full/strongman, weight and reps), written from a sourced list of every rope drill and every use of the TireFlip 180 style machine. One rope drawing for all the drills: `RS_MOTIONS['battle-rope']` with `o.pat` (what the arms do: waves, slams, circles, snakes, arcs, presses, pulls, kicks) over `o.pos` (what the body does: a static stance, or a cycle such as squats, lunges, shuffles, jumps, kneel-to-stand, planks, burpees); the arms cycle several times over a moving body, once when the jump or lunge is the rep. Hands held together or a turned chest are placed from the middle of the shoulders (rel targets would part them). The rope is drawn from each hand to its anchor with a frozen wave (vertical, sideways, round), taut for pulls, lying on the floor through a burpee; other ends: a pole, a bar overhead, a sled, a partner holding it or anchoring it in a plank. `RS_MOTIONS['tire-machine']`: the half tire turns about its hinge (`th`, -9 on the near bumpers to 189 on the far), the hands ride it (a key every hundredth between two holding keys, so they follow the arc), and the second half of a solo loop is the first turned 180 degrees about the machine (`rot`): the lifter walks round and flips it back. Partner kinds draw the partner as the lifter half a loop later, turned. Gear: `battle-rope` (free, by title) and `m-tire-flip` (station). Tests: test/ropes945.spec.mjs. The drawing review (132 sheets, 9 wrong and 75 minor on the first pass) found mostly engine-wide faults, now fixed at the root: a pose without `fdir` keeps the last one's in a blend, so every foot here says how it is pitched (`MF`, the tire's `L`), and a kneeling foot is -180 so it turns over toes-down; two ropes moved together carry the same wave (`sync`); standing drills dip with the stroke; walks and shuffles are a `gait` of step events (each planted foot stays put); burpees hop with the hips up and pick the ropes up at the last hands-down; phase names come from what the hands do in each half (`lab`: Over, Sweep, Slam/Lift, Down/Up, In/Out, Wave); the Cossack and side lunges keep the trailing leg straight with the feet planted; the endless biceps rope hangs a kettlebell below the hands (over a high bar it would train the triceps). The test now also keeps every toe above the floor. **Each drill keeps its own clock:** the keys are sampled along the loop and the phases run at an even speed (`lin` on a phase, `rsAt`), so the arms ease each stroke while the body keeps moving (eased phases stopped the squat, the walk and the rope at every half wave); `cs` is the seconds one arm cycle really takes, and the drills where the jump is the rep are written in seconds, with `leap` (push off, a flight as long as gravity takes, landing on the toes) and `lunge` (the step before the drop): a star jump or a slam used to take 0.6 s. A pattern whose hands never stop is a function of the cycle, not keys (`over`, `circ`, `swing`). For the throws the hips lead over planted feet and the back foot pivots (`plant`; the hips used to turn away from the throw). Side-to-side ropes hang down to the floor and are seen from higher up (`cam.eye`). A rope pulled hand over hand is one rope through both hands, its free end hanging from the pulling one. At the tire machine the feet stay outside the frame until the front foot steps between the bumpers, and the walk round is planted steps along a path.
- **More of their own (feat 944):** `rsPartnerFootOn(c)` stands a partner beside the lifter with one foot on the leg (the superfriend quad and calf smashes: it was a shoe and a leg in shorts); pad work's partner holds the mitts (it was two forearms in the air), the mitts 3 cm nearer so the knuckles land. pull-up `chair` (the jackknife pull-up: the bar at 172 so the hips hang at seat height, the heels on a chair 70 cm in front all rep) and `wrist` (the uneven pull-up: the free hand on the working wrist, 6 cm down the forearm, found from each key's own arm; the bar elbow forward-down at the top); both finish 5 cm higher so the chin clears the bar. situp `butterfly` (soles pressed together with `roll` -75, knees out, an AbMat wedge, the hands on the floor overhead and past the feet). burpee `pushUp: 2` (the eight-count: two push-ups and a standing finish, no jump) and `pullBar` (the burpee pull-up: the jump catches a bar at 228, hands 30 out, a pull-up with the chin over, and a straight drop). The review also fixed every burpee push-up's chest (now near the floor; it stopped 12 cm up), the calf smash's toes-under (the foot square to the shin, the knee down) and the partner's sole on the calf, and the quad smash's arms (long on the floor). Not done: pad work's cross does not yet pivot the back foot and turn the hip (the shared boxing drawing).
- **The partner (feat 943):** `rsPartner(pose, W)` draws a second person as a slate mannequin out of prop shapes (two trunk capsules, a pelvis and a shoulder bar, limbs, a ball head, `RS_MAT.partner`), so it never reads as the reader's avatar; `pose` is a rig pose in the partner's own frame and `W` carries it into the world. The rig-wide option `partner` (rsApplyMods; in feat 703's shared set) places it from the lifter's frame every moment: `ride` (the piggyback squat: the rider's trunk along the lifter's, 24 behind and 8 up, the knees at the waist 24 out, the shins slanting back so the feet stay well off the floor at the bottom, the arms over the shoulders; the lifter's hands hooked under the knees in every key), `press` (the partner-resisted push-up: kneeling on the far side, so the side camera sees the lifter, both hands between the shoulder blades, sitting taller as the back rises so the arms keep about 56 cm, the elbows bending back, never over the lifter's head), `towel` (the partner towel curl: kneeling in front, the towel's middle in the lifter's hands and its ends taut toward the partner's lap; no band), and `hold` (the partner-anchored floor back extension: kneeling behind the feet, both hands on the lower legs, the camera moved toward the feet). Each rewrites the phase cues that named the old stand-in. A two-agent review found the rider's feet nearly on the floor at the bottom and the presser's forward elbow over the lifter's head; both fixed. Next: the superfriend smashes and the pad work, which draw only part of a partner.
- **Nine more of their own (feat 942):** the gym-floor NEAREST stand-ins of feat 912 and two prison bridges of feat 913, plus the head bridge. row `rowCurl` (the hammer row-curl: the row ends with the elbows 10 degrees above level and the forearms hanging straight down, 80 degrees inside, then the elbows stay put and bend to 32 degrees; each hand is placed where that elbow makes it and the pole aims the elbow back at it; the dumbbells turn with the hands, `hand: 90`); rotation `titanic` (sat on the end of a bench leaning back 26 degrees, the knees bent and the feet off the floor; one hand lowers the bell beside the bench until the arm hangs straight from the turned shoulder, back over the belly where both hands hold it, then the other side, `_rsTwoSides`); thruster `horns` (one bell by the horns: hike, clean to the chest, press, down behind the head with the elbows up, back over, squat, thrust, down; the hands placed from the shoulders (`rel`), waypoints out in front of the face and above the head keep the bell off the head, the elbows down and in under the horns at the chest and in the squat, `kbDir` lays it along the arms at the hike); squat `duck` + `stand` (the mother-ducker stands up out of each staggered step); squat `monkey` (a 16 cm box, the deep squat leaning 48 degrees, one hand pulls the bell off the floor in front of the box and both meet on the handle to change over, two sides); jump frog `dbs` (death frogs: a dumbbell in each hand turning with it (`dbAxis: 'hand'`), the feet 60 cm apart, the squat 3 cm higher so the bells and not the hands reach the floor, and a sumo stand after each landing); bridge `headBridge` with `_mHeadBridge(fx, fz, d)` (set, mid and top: the hands planted just beyond the ears for the whole rep, the elbows up; at the top the neck extends (look -40), the head is on its crown under the shoulders, which rise a head's height; the mid key keeps the head rolling on the mat, never into it; it was the wrestler's bridge); floor-pose backbend `up` (the wall walk up starts in the bridge, so its first phase walks up) and `close` (the closing bridge lowers out of the bridge through the head bridge to lying, the hands where they landed and the feet walking out; the loop then starts standing). The backbend's wall stands 12 cm further back, drawn by the motion (`ownWall`: the shared wall of `rsApplyMods` stood where the old one did), and the hands walk down it one over the other; with no wall the arms reach long overhead and the hips stay forward over the feet until the hands land (it borrowed the wall walk's hands-on-the-wall pose in mid-air, the hips behind the heels). `rsRigFrame`'s second side (`twoSides`) mirrors `lean` and `hy` as well as `twist`. Still NEAREST: the three partner exercises (they need a second figure), the prison overrides marked at their routes (feat 913) and the two machines of feat 929.
- **The overhead walking lunge (feat 941):** routed to the lunge with a barbell locked out overhead (it held dumbbells, NEAREST in feat 912); the lunge's overhead bar sits 58 cm above the shoulders, as the squat's (feat 823), since at 60 the wide grip was just past arm's length and the hands fell short of the bar.
- **Props for the prison and home exercises (feat 940):** eleven NEAREST stand-ins of feats 912, 913 and 927 get their own drawing: inverted-row `table` (the hands on a table edge 74 cm up, the top over the body), floor-pose `jackknife` (the hands on a seat) and `tablesq` (sitting back on long arms from a table edge), floor-pose `uneven` (one foot up on a medicine ball), floor-pose `benchdip` with `lap` (a bag across the thighs), the duck walk's goblet hold when the movement has a kettlebell or a dumbbell, pistol `handBall` (a hand coming down onto a ball beside the standing foot), wall-stretch `vpull` (leaning back from a post, the body pivoting at the ankles), rsApplyMods `broom` (a broom handle and two bags where the bar is; rig-wide, so it is in feat 703's shared list), smash `ham` (the roller under the thighs), and foam-adductors routed to the existing smash `add`. Still NEAREST: hammer-row-curl, kb-titanic, kb-barbarian-clean-thrust, kb-mother-ducker (it has its bell now), kb-monkey-king, db-death-frogs, overhead-walking-lunge, head-bridge, wall-walk-bridge-up, closing-bridge, and the three partner exercises (piggyback squat, partner-resisted push-up, partner towel curl), which need a second figure. The independent review of the renders caught seven flaws, all fixed: the jackknife and uneven squats stopped at parallel, the supported squat hung back off straight arms like a wall sit (now a full squat with the knees forward and the elbows bending), the goblet duck walk drew two bells (`kbOne`), the vertical pull's elbows flared out hugging the post, the hamstring roll's thighs floated over the roller with the hands sliding (now resting on it, the hands planted), and the older adductor roll had its thigh hovering, its foot in the air and its forearms sliding (now on the roller, the foot down, the forearms placed and planted).
- **Kneeling feet on the floor (feat 939):** a foot pointing back with the knee down (`fdir` near 180) had its ankle at standing height (`RS.ankleY`, 7), and the shoe, drawn on the sole side of the ankle, floated 6 to 8 cm above the floor in 66 exercises (the review of the feat 938 renders found it). rsRigFrame now brings such an ankle down toward 3 cm on its arc round the knee and tips the foot 6 degrees down (`kw`, faded in by the knee and ankle heights and the foot's direction, so nothing jumps; a straight leg lying face down rests the same way). Thirteen kneeling foot targets, the front splits' and the get-up's are set at 3 directly, and the camel's hands come down 4 cm to the heels. node_modules/.rs/kneelscan.mjs lists what is left: 11, all with the shin on a roller or a ball, or a leg in the air. Two older tests now expect the resting foot: feat 735's reach list (the targets on the floor) and the partner calf smash's foot turn (25 degrees, it was 30: the foot starts 6 degrees lower).
- **The twist drawn, and thirteen more stretches (feat 938):** a pose's `twist` used to move only the shoulder joints (`shAt` in rsRigFrame), so the drawn chest stayed square to the hips. rsRigFrame now hands it on as `J.tw`, and rsScene turns every point of the trunk about the spine (`TQ`, segment by segment: none of it at the pelvis, the whole twist at the shoulders), so the shoulder line meets the shoulder joints. The head keeps its own turn (`hy`); the neck cords, collarbones and hair ends that sit on the trunk go through `TQ`. Every twisting movement changes with it (thread the needle, the TRX rotation, Russian twists, the saw). Thirteen stand-ins of feat 914 get their own drawings in `STRETCH_OWN`: side-lying `book` (the open book: the top hand swept on an arc from its shoulder, the chest turning 75 degrees, the upper back coming down to the floor); prone-ext `scorpion` (the body rolls 70 degrees about the bottom hip, `pz` and `lean` putting that hip and the shoulders on the roll's axis, and the twist turns the upper trunk back so the chest stays down; the lifting knee stays on the floor while the heel comes up on its arc) and `sphinx` (each elbow placed an upper arm below its shoulder); floor-pose `fold`, `widefold`, `prayer` (the elbows placed on a bench, the hips solved on the planted knee's arc so each shoulder is an upper arm from its elbow) and `adrock`; wall-stretch `crossbend`, `upright` and the cow-face `towel`; neck `nod`, and `stretch` with `seat` (a hand under the seat); lunge-stretch `hips`. Two new pose fields: `hike` (cm: the first leg's hip that much higher than the second's, for a pelvis that tips) and `glide` (cm: the neck and head slid straight back over the shoulders; the neck `tuck` and `nod` positions use it, and the neck motion's `Mid` gives a middle key its own values). The low lunge's back ankle goes up to 23.5 cm with the foot at 70 degrees, so the rigid shoe's toe meets the floor (it went 5 cm in). An independent review of the renders caught the scorpion's arms arching (now placed from the shoulders, straight), the prayer stretch's forearms running through the head at the start (the hands now above it), the crossed-leg lean's front knee bent 30-45 degrees (now both legs long and the back hip dropped with `hike`), the chin tuck with no glide, and kneeling feet drawn about 5 cm above the floor: a foot pointing back (`fdir` 180) at standing ankle height floats, so the new kneeling poses put the ankle 3 cm up. The older kneeling poses (camel, heels, hero and others) still float and are to be fixed across the catalogue. Four close stand-ins are left: the head-to-knee fold, the side-lunge adductor stretch, the overhead triceps stretch and the lying spinal twist.
- **Prison leg raises (feat 937):** the leg-raise drawing takes `kb` and `kt` (the knee bend at the bottom and the top), `ft` (how far the thighs come up) and `mid` (a middle key: the frog raise's knees-in before the legs go up straight). On the floor the feet are placed, not angled (joint angles fold the shin up over the thigh past 100 degrees of hip flexion), and a half-bent leg swings on its arc so the bend holds. Five NEAREST stand-ins of feat 913 are retired.
- **Stretches drawn as themselves, first seven (feat 931):** the 42 stretches of feat 914 were drawn with stand-ins (`STRETCH_DRAW_AS`); seven of the worst now have their own wall-stretch kinds: `calf` (straight, bent, step, ankle), `side-arm` (biceps, pec) and `clasp`; feat 932 adds six floor-pose kinds on the back (`lyham`, `kneechest`, `happybaby`, `crossglute`, `recbutterfly`, `wallstraddle`). Feat 933 adds wall-stretch `quad` and `across` and floor-pose `heels`, `toesquat` and `hero`; a hanging arm reaches no lower than about 73 cm, so the held ankle of the standing quad stretch starts at 86 cm. Feat 934 adds the side-lying `quad` (its hand targets are where the ankle lands, in the rolled body frame that `rsFrame` reports), floor-pose `chairfig4`, `chairbend` and `seatext`, and applies `STRETCH_OWN` LAST in the route block: a later pin had put the seated side bend back on its feet. Feat 936 adds neck `levator` and `front` and the all-fours `wristback` (the palms cannot turn round on the floor yet; the rock-back is right). Every new pose also runs the catalogue-wide checks in burnmachine.spec (nothing more than 4 cm into the floor at nine sample times). `STRETCH_OWN` pins their drawings AFTER the stand-in loop, so each still borrows its stand-in's older route (what kind of movement it is) and the motion-route check keeps them off the mobility placeholder; `RS_GEAR` is cleared for them, because it would override the kind. In a two-limb array the second limb's z is mirrored: give it the first limb's side sign. The straight-knee calf stretch is placed from the rig's 88.4 cm leg: with the heel 54 cm behind, the hips sit over the front heel and drop as they travel to the wall, so the back knee stays straight. The rest of the stand-ins (the open book, the scorpion, and the close ones such as the forward folds and the sphinx) are next.
- **Sync proven safe on two devices (feat 930, house standard 30):** `sync-recipe.mjs` lets the house test (`node ../CoworkSyncHub/sync-check.mjs GymTracker315`) sign in through the app's own connect and log a finished made-up workout on each device. Result on 2026-12-20, local: the stale phone wrote once, always on top of what it had read; the newer record survived; both edits kept. The test's stand-in for Google sign-in answers through the callback given at `initTokenClient`, so the app now routes that callback to the current request's handler as well as setting `tokenClient.callback` (Google's documented pattern); real sign-in is unchanged.
- **Machines (feat 929):** 51 machine models (`group` legs, upper, core, station; all `floor: true`), drawn by four modellers from the researched measurements and makers' photos, each checked from three sides and at thumbnail size. The machine files build on the sample helpers (`gBox`, `gStack`, `gBeam` in models-m-sample.js), so assemble them after it. Every machine links to at least one exercise; the V-squat machine and the multi-hip machine had none, so `MACHINE929_ROWS` adds the V-Squat Machine (leg-press family) and the Multi-Hip Machine Kickback (glute accessories), slots 0x4DB-0x4DC, next free 0x4DD. An attachment choice still wins over the machine for the picture beside an exercise's name.
- **Sync waits for the workout (feat 928, house standard 34):** `workoutSyncHold()` runs on every save: while `getActiveSession()` is set it holds `appFont.cloud.hold('workout')`, and `syncHeld()` stops the push after each save, the scheduled pull (logged "skipped — a workout is running") and the start-up pull, because each merges the cloud copy into the running workout and redraws. Ending or discarding releases the hold and one push follows. Sync now still runs. Async `runDataOp` work and Sync now show `appFont.busy`. `cloudOAuthHandleRedirect` shares one in-flight handling, so the start-up call and a direct call cannot split one sign-in return.
- **Missing exercises and shoulder credit (feat 927):** the catalogue was compared with the public-domain free-exercise-db; most of its 714 unmatched names were ours under other names. Thirteen real gaps were added (`MISSING927_ROWS`, slots 0x4CE-0x4DA) with drawings: the bridge's `bar` (padded bar, plates to the floor), the rollout's `bar` (on full-size plates) and the sled's `harness` (forward drag on a strap from the belt). Credit taken from an animation now splits the shoulder by the movement's name (`RIG_DELT_BY`: raise or upright row to the side, fly, row or pull-apart to the back with the rhomboids, press or push to the front); six the animation got wrong have their own rows. Left out on purpose: swimming strokes (a choice set on the pool swim would split its history), the Olympic split variants and niche drills.
- **Equipment from research (feat 926):** six web researchers (2026-12-20) measured the real things from makers' pages and product photos; the notes and coordinates are kept out of the repo. Result: 71 models in groups `pull`, `mag`, `arm`, `strap`, `free` (machines to follow). All four old MAG pictures were wrong (plates in line with the bar; the real palm plates stand across the ends); the nine official MAG bars are drawn from the maker's photos with a cut-plate solid (`'e'`). A model may carry `hands` (cm between the hands, shown in the reader's units), `ex` (exercises done with it, which also puts it beside the exercise's name), `re` (the same by title) and `also` (gallery only). `SUBOPT_EDITS` renames and adds attachment choices once, for both copies of a set (the catalogue's `variation.subvariation`, applied before `SUB_OPTION_INDEX` is built, and the Reference's `subvariations`); uuids never change. `SUBOPT_DEPRECATED` may now point an option at another option of the same exercise (the "Cambered bar" and "Close neutral handle" give way to the lat bar and the triangle). No exercise that had no set was given one: that would split its logged history.
- **Every theme readable (feat 925):** the light theme (the default on a phone set to light) had text at 1:1 against its card: 11,649 pieces of text under 4:1 over all pages, because about 350 rules fixed a colour chosen for the dark theme. Fixed greys are now `--text` / `--text2` / `--text3` and the card variables; a status colour used as TEXT is its ink (`--accent-ink`, `--good-ink`, `--warn-ink`, `--danger-ink`, `--info-ink`, `--gold-ink`), and text on the accent is `--on-accent` / `--on-accent2`. `applyTheme()` works them all out per theme: it moves the colour lighter (dark theme) or darker (light theme) until it reaches 4.5:1 on the least helpful of the theme's surfaces, and does the same for `--text2` and `--text3`. A colour set in code goes through `inkFor(hex)`. New CSS must not fix a grey or put a raw status colour on text; test/readable.spec.mjs scans nine pages in four themes and checks the variables in every theme.
- **Finger-sized (feat 925, house standard 33):** one `@media (pointer: coarse)` block at the end of the main stylesheet gives every control 44 px; a mouse keeps the tighter rows. CSS and template text under 12 px became 12 px (chart axes, icons and the 3D stage's own labels excepted). The exercise screen's actions are a grid of named tiles, four across, with the fold handle beside them: every action stays visible with its name. Plan rows and split days are two lines on a phone (name, then effort, time, sets). `.gloss-panel.as-page` starts under the top bar; the Reference's pill row sticks at `top: 0` of its own scroller.
- **Fixed with it (feat 924):** `limbRowHtml()` is always `.open`: the rule that folds the attachment row (feat 631) had hidden the one-limb choice on all 63 exercises that have one, and the tests clicked it by script. `.full` no longer repaints `.danger` buttons in the accent. `rsStandSpec()` stands with its arms down.
- **Model renderer (feat 924):** `g3Mesh(parts)` turns a model's solids (tube, flat-ended tube, ball, rounded box, swept strap, lathe, plate, mirror) into triangles once; `g3Draw(mesh, w, h, yaw, pitch, frame, floor)` draws them into a depth buffer and lights each pixel: no library, no WebGL, no images. `gearPic()` is a still as an `<img>` made once per model and size, `gearLazy()` paints a gallery as it scrolls into view, the sheet paints a canvas and lowers its resolution if the device cannot keep turning. `gearForVar()` is the picture beside an exercise's name, `gearExercises()` the exercises a model is for.
- **Reference bodies on demand (feat 923):** `renderRef()` writes each movement card as its header and an empty `.exercise-body`, and keeps a function per movement in `_refBody`; `refFill(id)` writes the body the first time the card is opened (`toggleEx`) or jumped to (`_refRevealVariation`, `refDrillTo`). Opening the Reference went from 2,300 ms and 470,000 elements to 190 ms and 11,000. A test that needs every variation in the page calls `refFill` for each card first.
- **Gear models, the last two (feat 922):** `cambered-bar` and `dual-rope` (the "MAG dual-rope" choice on the face pull); `gearForOption` now finds a model for every `Attachment` choice, and test/gearmodels.spec.mjs requires that.
- **Sweep: muscle credit from the animation (feat 921):** `muscleContribForVar` ends in `rigContribForVar(info)`: for the whole-body families (mega `full`, except the attachment guide and the tempo methods) and cardio's `plyo` / `conditioning`, which have no muscle group to fall back on, the credit is read from the exercise's animation (`rsRoutedSpec(id).phases[].m`): rig muscles at 60% or more of the strongest, shared by intensity through `RIG_TO_MUSCLE`, cached per variation id. 672 exercises gained credit; steady cardio, stretches, mobility, recovery and the workout templates still credit nothing on purpose. A row in `VAR_MUSCLE_CONTRIB` overrides it. In `varHitsMuscle` a rig-derived credit never matches as a secondary muscle (an "any quad work" step went from 177 choices to 410 otherwise). Same batch: eight more `VAR_DUP_RECONCILE` pairs (the two kettlebell swings and the two wall sits stay: built-in plans use one copy and a one-limb pair hangs off the other), and `trx-work` / `tempo-methods` moved to `full/specialty`, `cardio-machines-extra` to `cardio/machine` (in both catalogue copies).
- **The Reference only while it is open (feat 920):** the panel was rendered at start and kept hidden: 470,129 of the page's 470,292 elements. `renderRef()` now returns at once (and empties `#ref-exercises`) unless `currentPage === 'reference'`, and `_surfacePanelForPage` empties it on leaving. At rest the page is about 9,000 elements and a `document.querySelectorAll` costs 0.07 ms instead of 5 to 10; the price is about 2 s to open the Reference, once each visit. Jumps into it (`_refRevealVariation`, `refDrillTo`) already navigate first. Not done: building variation bodies only when a movement is opened, which would take most of the 2 s away. Same batch: `hiitAskReps` (after a block, a rep exercise is asked for its reps per round; the runner had saved seconds as reps), `csvBodyComp` reads the fields entries really have, and the straight-arm pulldown gained the wide lat bar.
- **Gear models (feat 918):** the maker asked for good 3D models of attachments and equipment, for reference and as a quick check when picking a variation ("the same MAG grip"). `GEAR` holds each model as tubes and balls in centimetres; `gearSvg(id, yaw, px, cls, tight)` turns, tips, orders and draws them, each tube as ONE rounded polyline three times over (edge, body, sheen): cutting tubes into pieces for truer ordering showed every piece as a bead. A wrap (`'w'`: a rubber grip, a collar) takes the depth of the tube listed before it, so a grip at the far end is not hidden by its own bar. Shown in three places: a gallery on the Equipment page, a thumbnail on each choice of an exercise's "Attachment" set (`gearForOption`, by the option's own words), and a sheet (`openGearSheet`) with the model large, turning (not under reduced motion), draggable, with Previous and Next. Names and "what to look for" lines are catalogue content, English only. This batch is the 15 cable attachments; written from memory, with the web search budget for the session spent, so the shapes are the common ones and the MAG paddles are fat tubes. Feat 919 added the bars and free weights (group `free`: barbell, EZ curl bar, dumbbell, kettlebell, trap bar, farmer's handle, Swiss bar, safety squat bar) and the wide T-bar handle, and `gearForOption` now takes the exercise's `family::variation` key (`GEAR_SETS`), because "EZ bar" on a cable curl and on a barbell curl are different objects and the cable pushdown's set is labelled "Bar". Owed: the cambered lat bar and MAG dual-rope, machines, and the audit for missing attachments.
- **Intervals from the exercise (feat 917):** the maker had never used the HIIT blocks and asked for them to be folded in with the exercises. The page left the Execute menu (still at `navTo('hiit')`); the exercise screen has an Intervals button (`intervalsBtnHtml`, under the sets) that opens a choice sheet: four clocks (`HIIT_CLOCKS`) run on the exercise in hand, plus any preset block that uses it, plus the full list. A clock builds a one-exercise block on the spot and goes through the same size sheet, runner and `hiitFinalize`. Clocks are offered on timed exercises only: the runner saves seconds, and on a rep exercise those seconds read as reps. Known and left for the sweep: the preset blocks already do exactly that to burpees, mountain climbers and the jump-rope exercises.
- **An avatar in your proportions (feat 916):** the maker asked for an avatar that matches the user's proportions, accepting that animations only have to look clean at the default ones, and for the avatar and the muscle map to work together. `rsBuild(fig)` turns the Body page's data into factors on the 3D figure (drawn for a 180 cm reference): girths, or BMI without them, scale the radius of the legs, arms, neck and the four torso sections through the renderer's existing `SC` and `tz`/`tr`; inseam, arm span and shoulder width, each as a share of height, give `kL`, `kA`, `kS`, and the trunk factor `kT` takes up what the legs leave so the figure keeps one height. All clamped. `rsFitJoints(J, B)` re-proportions one frame without touching the motions: legs grow from the ankles, the trunk from the hips, arms from the shoulders. Props stay where they are, so a fitted hand can miss its bar; for that reason `rsStageSvg` fits only when `opts.fit` is set (the avatar, the muscle map) or the reader turned on `state.rsFitAnim`. With no measurements `rsBuild` is null and every drawing is byte-for-byte the old one. The muscle map already followed the wireframe's "My profile" build; new is `state.heatAvatar`: the heatmap card draws the 3D avatar front and back and lights its 16 muscles from the same group values (`RS_HEAT_TERM`), the atlas staying the detailed, tappable view. Not done: lengths on the flat wireframe and atlas (their landmarks are fixed numbers), and an arms-down avatar pose.
- **Every measurement, with its own reminder (feat 915):** the maker asked for all body measurements, a staleness setting for each one, and the alerts on the home screen. `bodyMeasures()` is the one list: the five scale readings, the tape (`GIRTH_FIELDS`, now with shoulders, forearm, wrist, ankle), the lengths (`LENGTH_FIELDS`: inseam, arm span, shoulder width, stored in the same dated `bodyComp` entries) and the profile's height. `state.measureNag[key]` holds a reminder interval in days (0 = never); without one the default applies: the scale readings follow the two older switches and "stale after", tape 30 days and lengths a year but only once logged, height and inseam until they exist. `measuresDue()` feeds the home-screen card (`measuresDueHtml`, hidden during a workout) and, filtered to the scale readings, the workout-start toast, which keeps its wording. One sheet (`openMeasureNagSheet`, choice sheets, no dropdown) sets the intervals from the card or from Settings. A tape-only save carries the last weight forward flagged `weightCarried`, because every reader of `bodyComp` expects a weight; `latestBodyCompWith('weightKg')` and the weight chart skip flagged entries, so it never reads as a weigh-in. `stepHeightCm()`: inseam / 0.45 when an inseam is logged, else the height, else 170. That old code looked for `muscleMass` and `boneMass`, fields that never existed (the entries hold `muscleMassKg`, `boneMassKg`), so those two warnings always said "not recorded"; fixed by the new list. app-data.json schema 2.
- **Stretches that know their muscles (feat 914):** the maker asked for the missing stretches, each knowing the muscle group it targets, because a stretching plan is coming. `STRETCH_ROWS` adds 47 static stretches (slots 0x49F-0x4CD) chosen so that every body part has at least two. `STRETCH_TARGET` maps a stretch id to the muscle ids it lengthens, most stretched first, for all 82 stretches (the 26 that were there, the new ones, and the TRX, Swiss-ball and sleeper stretches in other families); an `@area` token names a mobility-map area that is a joint or has no muscle here. It is kept apart from `VAR_MUSCLE_CONTRIB` on purpose: a stretch is not training volume. `stretchTargets(uuid)` is the one reader; the mobility map uses it in place of guessing from the title (which had put "chin to chest" on the chest), the picker's muscle search field includes it, and the exercise page shows a Stretches block. The plan can pick by muscle from the same table. Drawing: `STRETCH_DRAW_AS` lends each new stretch the route of the nearest existing one (NEAREST). Own drawings are owed.
- **Prison and cell training (feat 913):** the maker saw "prisoner push-ups" in a reel and asked for the whole field: exercises, workouts and vocabulary. Three row tables. `PRISON_ROWS` (45 variations in existing families, slots 0x45D-0x489): the prisoner push-up (reps in the bottom half of the range, never locking out), the steps that were missing from the six ten-step ladders that Convict Conditioning sets out, and two burpee variants. The full ladders, with the ids of the steps that were already in the catalogue, are in test/prison.spec.mjs and in the "Ten Steps" glossary entry; a new step says "Step N of 10 to ..." in its `best`. `PRISON_WOD_ROWS` (10, slots 0x48A-0x493) is a new family `prison-workouts` in mega `workouts`, sub `wod`, beside the benchmark WODs: logged for time (`LOG_AS.time0`), no figure (the family is in the coverage test's EXCLUDE, like `benchmark-wods`; the wall-sit rounds still get a wall sit from their title). `IMPROV_ROWS` (11, slots 0x494-0x49E, next free 0x49F) is a new family `improvised-weights`: bags of water or books, a broom handle, a table, a bunk, a partner. Sets and reps are this app's own guidance, not the book's standards. No new seed plans: the four cell plans of feat 258 pick exercises by family and find the new ones.

  Facts: five research passes (the books, the named workouts, improvised weights, prison culture, and a claim-by-claim check of 24 statements) read the sources and the text was corrected to match. Corrected: the Juarez Valley method is said by its book's authors alone to come from the state prison in Ciudad Juarez (not "the Juarez Valley"); the Jailhouse Method is shown in the book with lunges, and the burpee countdown is older and better known as prison burpees; the Deck of Pain in the book is push-ups for the whole deck, with suits as the common variant and jokers a house rule; card squats are exactly 100 and the book asks for two passes; "prisoner push-up" as a name traces to a 2026 video; the lever handstand push-up's helping arm lies out in front, palm up; Ryan Ferguson's conviction was thrown out and the entries say so; Solitary Fitness, Cell Workout, ConBody, Weight Pile and the Zimmer Amendment got their dates and wording fixed. Three workouts have no prison source and now say so (the cross ladder, the squat and wall-sit rounds, and the app's own Cell Murph, first drafted as "Prison Murph"). Limits: the web-search allowance ran out part-way and the second-opinion pass on the research did not run, so single-source points are worded as reports ("said to", "reported of", "the authors say"). The research also listed things not yet in the app (Mandela's cell routine, towel rows, the eight-count bodybuilder, sprawls, the Convict Conditioning 2 ladders and routines): a later batch.

  Wiring: `LOG_AS` for every row whose title would log it wrongly (the workouts by time, the leg raises and bridges as bodyweight with no load, the bag lifts as weight and reps, the bag carry by distance); `VAR_EQUIP_OVERRIDES` null where there is nothing to load plates on; `VAR_MUSCLE_CONTRIB` for the handstand push-ups, leg raises, bridges and improvised lifts, which also moves the existing handstand and pike push-ups from chest to shoulders and the back bridge hold from abs to the back of the body; `difficultyOverrides`; `EX_ORIGIN_NAMED` rows at the TOP of the table (first match wins, and "Jailhouse 20 (Burpee Countdown)" must not be credited to Royal Burpee), one of them matching "step N of 10" in the `best`; `MOTION_ROUTE` wherever the title guesses another movement (a jackknife squat is not the jackknife sit-up).

  Drawing: no new motion (the count stays 126). New options: `rom: [from, to]` in `rsApplyMods`, for any motion: the phases run over that part of the movement only, and a pause at an end this version never reaches is relabelled "Partway" (it reads the phase values, so it also works for a drawing whose keys run top first, like the pistol squat); push-up `{kneel}` (the knees on the floor; the title word "Kneeling" sets it); squat `{close}` (heels and knees together); floor-pose kinds `shsquat`, `angled` and `backbend` (with `wall`), `{reps}` for the wheel and the reverse plank, `{under}` (a ball under the back), and `{wall}` for the headstand.

  **Still on the nearest drawing** (marked NEAREST at the route): lever-push-up (the archer push-up, no ball), the close, uneven, lever and one-arm handstand push-ups (the two-arm wall handstand push-up), jackknife-squat (no chair under the hands), supported-squat (straps on a post, not a table edge), uneven-squat (one foot ahead, no ball), assisted-one-leg-squat (no ball under the hand), vertical-pull (straps, not a door frame), jackknife-pull-up (legs out in front, no chair), uneven-pull-up (one arm, no hand on the wrist), the lying knee, bent-leg and frog raises and the hanging bent-leg and frog raises (one knee angle for all; the frog raises do not straighten), head-bridge (the wrestler's bridge), the wall-walking and closing bridges (drawn down and back up), burpee-pull-up (no bar), eight-count-push-up (one push-up), broomstick-bag-squat (a barbell), table-inverted-row (a bar), loaded-bench-dip (no load), piggyback-squat and partner-resisted-push-up (no partner), partner-towel-curl (a band).
- **Many more coach lines (feat 900):** `COACH_MORE` (after COACH_PERSONAS) adds about 30 lines per coaching moment (start, end, records, target, plan half/last/done, rest long/quip, pace lull) and about 20 per flavour cue (set start/end, HIIT work/rest/prep, go) for each of the nine voiced coaches, 3,945 in all, concatenated onto `lines` / `flavor` at load. English only, like the voices. `coachPick` keeps the last ~70% of a pool's picks out (per key, in memory),  so a line returns only after most of the others. The gruff coach keeps plain set calls (voice only, feat 296). When a set is given (a record, a target) only lines that say it are picked.
- **Loose ends found running the old tests (feat 802):** the stair climber's steps run into a housing box at the top (a finite flight wraps one step per stride, and its new top step appeared from nothing); the handstand's own wall draws only with the wall option, since every option must change the drawing (rsrig feat 626). Four older tests now check the corrected movements: the inchworm from standing (783), the stair climber's props function (782), the hammer dumbbell turning with the hand (793), the decline sit-up's own bench (785).
  (plate, harness). Without `pos` it is the old standing nod (chin tucks, stretches, the jaw). Hands holding a plate
  are aimed from the rig's own head sums (`headAt`), and the plate is placed from `J` (`headOf`), so they agree.
  The rig has a sideways head tilt, `hs` (degrees, + toward +z), used by side-lying and banded side bends; the face
  follows it (`hp`). `disc` also takes a vector axis. The harness is drawn by one helper: a strap round the head, one
  over the crown, chains to a ring and a plate hung 40 below it; the banded lifts tie the harness to a post.