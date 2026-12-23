# How the words in GymTracker are written

For every text a reader sees or hears: exercises, spoken briefs, plans, the glossary, guides, help, and
what the AI writes through Cowork. `test/style.spec.mjs` checks the mechanical part of this page.

The reader stands in a gym between two sets, phone in one hand or an earbud in one ear. They want to
know what to do, and why only when the reason changes what they do. Write what a good coach would say
to them once, calmly, in whole sentences.

## The rules

1. **Whole sentences.** Each one has a verb and can be read aloud as it stands.
   "Bar to mid-chest." → "Lower the bar to the middle of your chest." One exception: the first sentence of a
   cue may simply say what the exercise is. "A push-up where you sink back until your forearms rest on the floor."
2. **Every sentence carries a fact or an instruction.** If it only sounds good, cut it. No closing
   maxims, slogans or pep talk. "Gentle is the whole brief." → cut.
3. **Say the thing itself.** Muscles and exercises do not earn, pay, cheat, scream, own, demand or
   steal anything. Nothing is a killer, a beast, a king, brutal, savage or a game changer.
4. **No "X, not Y" as a flourish.** Name the wrong version only when people really do it, and as an
   instruction: "Push your hips back. Do not squat down."
5. **No shorthand.** Write out &, +, /, →, ~, w/, DB, BB, KB, BW, ROM, OHP, reps out of context.
   In sentences write "30 seconds", "45 degrees", "twice", never "30s", "45°", "2x". kg, lb and % are fine.
6. **No capitals for stress**, no "!" and no em dash. Use a full stop, a comma, a colon or brackets.
7. **No empty words:** really, truly, simply, just, actually, quietly, honest, proper, literally,
   ultimate, essential, key, crucial, unlock, dial in, secret, magic, underrated, humbling, killer,
   brutal, nasty, insane, bulletproof, torch, smoke, crush, "the point", "the whole job". "Just" is fine
   for a place or a time: "just above your knee", "just before you land".
8. **Not three words at a time.** Two or three short fragments in a row read like a telegram. Join
   what belongs together; keep one idea to a sentence and most sentences under 20 words.
9. **Everyday word first,** the technical name after it when it helps:
   "the muscle on the front of your shin (tibialis anterior)".
10. **Talk to the reader:** you, your. Not "the lifter", not "we" (except "we found no trial of it").
11. **Say how sure it is.** "Studies found", "many people find", "we found no trial" are different
    claims. Never raise the certainty of the old text.
12. **Lose nothing true.** Every number, setting, safety warning and piece of equipment in the old
    text is in the new one, once. Add no number and no fact that is not in the old text or certain from
    the exercise itself. If the old text looks wrong, say so in the report; do not pass it on as fact.
13. **Spelling:** colour, centre, metre, programme, grey; but -ize (mobilize, stabilize) and toward. No
    contractions: "do not", "it is", "you are". They read aloud more clearly, and other languages are
    translated from this text.
14. **Steps that work when you follow them in order.** The setup ends with the body in place and the weight in your
    hands: lie back, take the handles, get into the push-up position. The movement starts there: unrack the bar, lift
    the hips, tighten the band. It ends safely: put the bar back, let go one hand at a time, sit up slowly. When only one
    side works and nobody could guess when to change, say it. Where there are two of something, name the one you
    mean: "your front leg", "your lifting arm", never "that leg" or "your elbow". "It" and "this" may point to only one thing.

## An exercise, field by field

The spoken brief reads: the title, what it works (made from the data), "Pick it for" and `best`, `cue`,
Setup, Movement, the first two mistakes, `tip`, `warning`. So these must not repeat each other, and each must
make sense on its own on a card. Say a thing once, in the field where it is needed first.

- **best**: what you would pick it for, after the words "Best for" or "Pick it for". A plain noun phrase, up
  to 7 words, first letter capital: "Heavy strength work", "Tight hip flexors", "Finishing a chest day". Name the
  body part in it when that is the reason to pick it. A label of the form "Step 7 of 10 to the One-Arm
  Push-Up" stays exactly as it is (the voice says "It is step 7 of 10 …"). "Area 14 · Ankle, Foot & Toes"
  becomes a phrase: "Stiff ankles, feet and toes".
  It promises nothing the text does not say, and it has to sound like something a person would want: not "Calves
  that rolling has not helped" but "Tight calves".
- **cue**: one or two sentences: what this version is, or the one thing that makes it work.
- **setup**: 1 to 5 steps before the first rep. Each step is an instruction.
- **movement**: 1 to 6 steps of one rep, in order (a whole workout may take up to 10). Each step is an
  instruction.
- **mistakes**: 1 to 4, the most important two first, because only those are read aloud. Each finishes the
  sentence "A common mistake is …": "letting the bar drift toward your stomach". Written with a capital for
  the list: "Letting the bar drift toward your stomach". One that only says a step backwards ("Not
  squeezing at the top") may go when the step already says it.
- **tip**: none, or 1 to 3 sentences that change what the reader does: when to use it, how to make it
  harder or easier, what to try if it hurts, how to log it.
- **warning**: who should not do it, or what to stop for. Never softened.
- **prog**: sets and reps, kept as it is: "3 × 6-10 per side".

## The other texts, kind by kind

- **Plan names** sit on a tile and in lists. Keep the words people know the plan by. A dash becomes a colon:
  "Upper Power — Heavy Then Volume" → "Upper Power: Heavy Then Volume". "&" becomes "and". Names people really use
  stay (5×5, PPL). Up to about 45 characters.
- **Plan descriptions**: one to three sentences: what the session trains, how it is laid out, and who or what it suits.
  Before: "Quad and ham volume for an hour — press and extensions for the front, curls and a hinge for the back, calves to
  finish." After: "An hour of leg volume. Squats or leg presses, followed by leg extensions, train the front of the thigh.
  Curls train the back, lunges train both, and calf raises finish the session."
- **Plan step notes** are read aloud when the step begins, and shown under it. One or two sentences, under 160 characters.
  "Bench — 5 × 3, 3 min rest." → "Bench press, 5 sets of 3, with 3 minutes of rest between sets." "Triceps." → "This one is for your
  triceps." The set count shown beside the step is part of the data: do not contradict it.
- **Glossary**: the first sentence says what the word means, without "A term for". One to four sentences. An abbreviation
  is written out once. A definition that is already right stays word for word.
- **Coaching pages**: headings and points in a list. A point may be a phrase, but it must make sense on its own, and a
  symbol becomes a word: "Base → Build → Peak" → "Base, then build, then peak". HTML tags stay where they are.
- **Labels, tags and headings** (name, tag, sub, h, label): short phrases, no full stop. "4 min · 20s on / 10s off × 8" →
  "4 minutes: 20 seconds on, 10 off, 8 rounds".
- **Position notes** follow a label such as Feet, Knees or Breath. A phrase or a short sentence that tells the reader what to do
  with that part: "Down & back, packed throughout" → "Pulled down and back the whole time".
- **Coach descriptions** and the coaches' spoken lines keep their character; only the rule breaks go.
- **Captions** under a drawing are read on a small picture that moves: "45°" may stay there.

## The interface

Buttons, hints, headings, popups and errors, on top of the rules above.

- **Labels and buttons** are as short as they can be and still be clear. "&" and "+" may stay in a short label, an arrow at the
  edge of a short button ("← Back"), and "~" right before a number in a compact figure. A menu path is written with ›.
- **Hints, errors and empty states** are whole sentences: what happened, then what to do. "Nothing here!" → "No sessions yet. Log
  a set on the Workout page and it appears here."
- **Between a name and its value** use a colon, a comma, brackets or a new sentence, never a dash.
- **Names stay names.** A text that mentions a page, a button or a setting uses exactly the word that stands on it.
- **No developer words** (state, render, payload, feature numbers) and no jokes that explain nothing.
- **Capitals** only for real abbreviations and for the big timer words (GET READY, LET GO).
- **Grammar holds for every value** a {placeholder} can have, 1 included. Use the plural form of `t.n`.
- **A changed phrase costs 16 translations**, so change one only when a reader would notice the difference.
- **Statements about data** ("stays in your browser", "nothing is sent") must be true for every setting, or name the exception.

## Before and after

**Barbell Flat Bench Press**
- cue, before: "Bar to mid-chest. Drive heels into floor. Slight arch, glutes tight."
- cue, after: "The main barbell press for the chest. Keep your heels pushing into the floor and a slight arch in your back from the first rep to the last."
- movement, before: "Unrack, bring bar over chest" · "Lower to mid-chest/nipple line" · "Light touch, no bounce" · "Drive up and slightly back"
- movement, after: "Unrack the bar and bring it over your chest" · "Lower it to the middle of your chest, level with the nipples" · "Touch lightly, without a bounce" · "Press it up and slightly back, toward your face"
- tip, before: "Use a spotter on heavy sets. Bar path is a slight J — chest up & back toward face."
- tip, after: "Use a spotter or safety arms on heavy sets."  (the path moved into the movement)

**Tiger Bend Push-Up**
- cue, before: "Lower body using FOREARMS — not just hands. Forearm contacts floor, then press to top."
- cue, after: "A push-up where you sink back until your forearms rest on the floor, then press up to straight arms again."
- tip, before: "Brutal triceps. Build strict close-grip push-ups to 20+ first."
- tip, after: "This push-up is very hard on your triceps and elbows. Work up to 20 strict close-grip push-ups first."

**Unsupported Cable Press with Rotation**
- tip, before: "Closest thing a cable stack has to a throw — keep it light and fast rather than grinding."
- tip, after: "Use a light weight and move fast, as if you were throwing it."

**Gentle Hip Distraction**
- tip, before: "Gentle is the whole brief. It is the entry point for an angry hip."
- tip, after: "Start here if your hip is irritable, before any stronger hip stretch."

**A glossary entry that is already right**
- "Solid rubber plates, all the same diameter from 10 kg up, that can be dropped from overhead. Used in
  weightlifting and anywhere the bar gets dropped. Drop them only on a platform or rubber floor."

**An exercise that is already right** (leave these alone)
- Toe Squeeze, cue: "Put a wine cork or a folded sock between two toes and press the toes together."
- tip: "Foot clinics give it for hammertoes and toe cramps. We found no trial of it. With a bunion do
  the toe spread-out instead."
