# HappyHaunts (Module 02): Specification

**Unit:** 2 of 9 (Foundation and WonderWorld are done). **Status:** Presented, awaiting `SPECIFICATION APPROVED`.
**Written:** Mon 30 Nov 2026, about 21:15. **Revised after D7:** the agreed scope reductions are now part of the specification (see the box below). Companion file: `design.md` (technical approach, reuse map, tests).
No application code is changed in this stage. Nothing is built until `SPECIFICATION APPROVED` and then `IMPLEMENTATION APPROVED`.

> **Scope reductions agreed in D7 and applied from here on:** four paint choices (none, spots, stripes, stars), eight dance moves (Stomp and Twirl are dropped), no mirror, stations about 9 units apart with a short 0.7 second camera glide, and two friends visible in the meadow at a time. Egg hatching, creature sculpting, costume customisation and dance teaching are never reduced.

## 1. What exists today (inspection)

| Item | Today |
|---|---|
| Page | `src/modules/happyhaunts/HappyHaunts.tsx`, 175 lines: a 3D preview of one character beside a form (name, species chips, personality select, saying, two colour pickers, costume, accessory, expression, "favourite move") and a card grid of saved friends with View, Edit, Copy and Delete. A modal offers seven starter friends. |
| Data | `HauntCharacter` (id, name, species, personality, catchphrase, color, accent, costume, accessory, expression, animation, inspiredBy, timestamps), saved through `useApp().save('characters', item)` and `remove(...)`, stored by the Repository. Name and saying go through `validateName` and `validateText` (no links, emails or phone numbers). |
| Rig | `CharacterModel` (384 lines): six procedural species, five costumes, eight accessories, five expressions, four idle loops (float, wave, dance, bounce), blinking, hover wave, click hop. It has no way to change a character's proportions and no choreography. |
| Content | `content/characters.ts`: 6 species, 5 expressions, 4 animations, 5 costumes, 8 accessories, 8 personalities, 10 body colours, 6 costume colours, 7 starter friends. |
| Used by others | `characters` is read by Families (family members borrow a friend's look), Studio, Dreamland (destination scenes), WonderFest, Kindness, the WonderWorld friends in the arrival square, and the stat tiles. `CharacterBadge` is exported from the page. `/happyhaunts?new=1` opens the creator. |
| Regression | Two steps drive the form by test id and role (see section 8), and `/happyhaunts` is in the 390 px and 820 px overflow checks. |

It is a webpage with a form and cards. It has no egg, no sculpting, no dressing-up interaction and no dance teaching.

## 2. The idea

HappyHaunts becomes **Hatching Hollow**: a moonlit, mint and pink glade where you raise a friend with your hands. The module's creative verb is **nurture**, and it is used by no other module:

1. **Warm** an egg until it hatches.
2. **Mould** the baby with moon-clay: push, pull and paint.
3. **Dress** it from a costume tree.
4. **Teach** it dance moves on a glowing floor, one beat at a time.

Then you name it, and it walks into the Friendship Meadow with the friends you already have. WonderWorld's verb is "wake and enter" along a road, so this is a different experience: a glade of five stations that you move between, with the friend walking beside you.

## 3. The world: Hatching Hollow

A round clearing in a friendly forest. A big pink-mint moon, drifting fireflies, glowing flowers, ring of luminous mushrooms. Mint and pink are the module's colours; midnight blue is sky only. Each station is a distinct place, about 9 units apart around the clearing, so every hop between stations is short, so only one is on screen at a time.

| # | Station | The place | The hands-on act | Camera |
|---|---|---|---|---|
| 1 | **Egg Nest** | A woven nest on a mossy mound, six eggs resting on cushions, a golden warming circle in the middle, garlands of lanterns | Choose an egg, warm it, watch it crack and hatch | Low and close, looking at the nest |
| 2 | **Moonclay Pond** | A pool of glowing clay-light with a stone turntable in the middle, floating sculpting orbs and paint pots around it | Mould the body, ears, tail, eyes and cheeks; paint patterns | Orbits the turntable |
| 3 | **Costume Tree** | A great friendly tree hung with costumes and hats as glowing ornaments | Tap or drag an ornament onto your friend; choose colours | Frames the friend and the tree |
| 4 | **Dance Floor** | A ring of eight beat tiles under string lights, a row of beat lanterns, eight move pads around the edge | Tap pads to teach moves, watch it learn, play the routine back | Wide, slightly above |
| 5 | **Friendship Meadow** | A soft hill with a signpost, all saved friends idling and strolling | Pick a friend to edit, copy or say goodbye to; start a new egg | Wide, looking across the hill |

For a new friend the stations are visited in order (the friend walks to each, and the camera follows). For an existing friend you can go to any station at any time.

## 4. The four features in detail

### 4.1 Egg hatching
- **Eggs.** Six eggs, one per species, each with its own pattern and hint of colour: ghost (misty swirls), pumpkin (orange ribs), bat (violet with crescent moons), cat (cream with whisker stripes), cloud (pale blue puffs), dragon (mint scales with sparkles). Choosing one lifts it to the golden circle.
- **Warm it.** Press and hold the egg (mouse, finger), or press and hold Space or Enter on the "Warm the egg" button, or press the button repeatedly. A soft ring and a gentle glow fill as it warms. About 2 seconds of holding, or 6 presses, is enough.
- **No pressure.** No timer, no score, no failure. Warmth never drains. Letting go simply pauses it.
- **Crack and hatch.** Three crack stages appear at one third, two thirds and full. The shell opens, the pieces float away as soft petals, and a baby friend does a small hop and blinks hello. In calm mode the shell fades and the baby appears with no motion.
- **Faraway eggs (starter friends).** A basket of seven ornate eggs ("Meet starter friends"): London, Dublin, Salem, Mexico, Tokyo, Wisp and Ember. Touching one shows its story and the note that these are imaginary creatures, not real people. "Adopt" hatches that starter, ready to customise.
- **Editing an existing friend** skips the egg and starts at the Moonclay Pond.

### 4.2 Creature sculpting
- **Direct touch.** On the turntable the friend can be moulded by dragging. Drag up or down on the body to make it taller or rounder. Drag sideways to widen it. Drag the ears, tail, head, eyes or cheeks (on the species that have them) to resize them. Drag the turntable ring to turn the friend.
- **Always friendly.** Every shape setting is clamped (section 6.2) so a friend can never look scary or broken. Eyes always stay round and kind. There are no teeth, no sharp shapes and no distorted faces.
- **Paint.** Four paint pots (none, spots, stripes, stars) and a pattern colour. Body colour (10) and costume colour (6) are the same palettes as today.
- **Twin controls.** Every sculpt action also has a labelled slider (keyboard arrows, 48 px tall, with a live text value) and a reset button for each setting and for all of them.
- **Undo.** One step of undo for the last change, and "Back to how it hatched".
- **Species respond differently.** Ears are for bat and cat. Tail is for cat and dragon. Wings are for bat and dragon. The ghost has a wisp tail, the pumpkin a stem and ribs, the cloud puffiness. All species support height, width, head, eyes, cheeks and patterns.

### 4.3 Costume customisation
- **Costume Tree.** The five costumes and eight accessories that exist today (same ids, so saved friends and other modules keep working) hang as glowing ornaments. Touching or dragging one makes it fly to the friend and settle on with a small spring. Touching it again takes it off. One costume and one accessory at a time, as today.
- **Colours.** The six costume colours recolour the costume and accessory accents live.
- **Expression.** The five expressions are chosen by tapping the friend's face or the five face-bubbles beside the tree.
- **Twin controls.** The same choices as radio groups with the same accessible names as today ("Wizard hat", "Excited").

### 4.4 Teaching dance moves
- **The floor.** Eight beat tiles in a ring and a row of eight beat lanterns that light in turn, softly, never flashing.
- **Eight moves** on glowing pads: Hop, Sway, Spin, Wave, Clap, Wiggle, Bow, Jazz hands. Each is a short, safe, friendly motion built from the friend's body and arms, so it looks right on every species.
- **Teaching.** Tap a pad: the friend tries the move ("Like this?") and the move drops into the next empty lantern. Up to eight moves. Tap a lantern to remove or replace a move. A "Show me" button plays the routine; the friend dances it on the beat, then takes a bow.
- **Tempo.** Three steps: Slow (70 beats a minute), Medium (96), Fast (120). The fastest pulse is 2 per second, and pulses are soft glows, so nothing flashes more than 3 times a second.
- **No judging.** No scores, no "right" or "wrong" order, no timer. Any routine, including an empty one, is fine.
- **Favourite idle** (float, wave, dance, bounce) stays as the friend's resting move when it is not performing the routine.
- **Twin controls.** The pads are buttons, the beat lanterns are a labelled list with remove buttons, tempo is a radio group, "Show me" is a button.
- **Sound.** There is no new audio API. The beat is shown by the lanterns. If the explorer has turned ambient sound on, the existing ambient music plays as today.

## 5. Naming, saving and the Friendship Meadow
- **Naming ceremony.** At the last step a name lantern asks for the name (up to 24 letters), the favourite saying (up to 60), and one of the eight personalities as lantern choices. Validation and messages are exactly today's ("Please give your friend a name", the web link, email and phone number message).
- **Saving** uses the same save action and toasts as today. "Save my friend" is available from any step once there is a name. Saving without a name takes you to the naming step and shows the message.
- **The meadow.** Saved friends idle and stroll on the hill (two are shown at a time on every device, with Previous friend and Next friend buttons to change which two; every friend is always in the list). Touching a friend shows its card: name, species, saying, and **Edit, Copy, Delete** with the same behaviour (copy becomes "Name Jr.", delete asks "Say goodbye to ...?" and says "Yes, remove it").
- **A friend list.** A plain, accessible list of all friends (`character-list`) is in the Controls panel, so every friend can be reached by keyboard and screen reader whatever the 3D shows.
- **Empty state.** With no friends the meadow is empty and the signpost invites you to the Egg Nest.

## 6. Data
### 6.1 Additive fields (D2)
`HauntCharacter` gets two optional fields. Nothing is renamed, removed or required, and existing records, other modules and Firestore keep working.
```ts
shape?: { height: number; width: number; head: number; ears: number; tail: number; eyes: number; cheeks: number; pattern: PatternId; patternColor: string };
dance?: { moves: MoveId[]; tempo: 'slow' | 'medium' | 'fast' };
```
Missing, partial or out-of-range values are replaced by defaults and clamped on read, so older and hand-edited data cannot break a scene. The record stays small (under 400 bytes extra).

### 6.2 Sculpt ranges (all clamped, steps of 0.05)
height 0.85 to 1.20, width 0.85 to 1.25, head 0.85 to 1.25, ears 0.6 to 1.5, tail 0.6 to 1.5, eyes 0.9 to 1.25, cheeks 0 to 1, default 1 (cheeks 0.4).

## 7. Preservation (nothing silently removed)
- **P1** All seven other module routes, `/happyhaunts`, and `/happyhaunts?new=1` (which opens the Egg Nest ready to hatch).
- **P2** Every existing function stays: create, validate, save, persist after reload, edit, copy ("Name Jr."), delete with confirmation, starter adoption, the four idle moves, all costumes, accessories, expressions, colours and personalities, `inspiredBy`.
- **P3** `CharacterBadge` stays exported from `@/modules/happyhaunts/HappyHaunts`.
- **P4** The `CharacterModel` API changes only by addition. With the new props absent, every other module renders exactly as today.
- **P5** Test ids and accessible names are kept wherever the function stays: `new-character`, `character-stage`, `save-character`, `character-list` (one `li` per friend), `meet-starters`, `adopt-<key>`, label "Name", the radio names, the button names Edit, Copy, "Delete X", "Yes, remove it".
- **P6** WonderWorld, Families, Studio, Dreamland, WonderFest and Kindness data and behaviour are unchanged. The foundation 31 steps and WonderWorld 18 steps still pass.
- **P7** Persistence goes only through the Repository. No Firebase import in components. No new dependency.

## 8. Requirements

### Experience
- **E1** The module opens in a 3D glade with five stations; the page is not a form with cards.
- **E2** Each station has its own place, hands-on act and camera (section 3), and the friend walks between them.
- **E3** Egg hatching works as in 4.1, including crack stages, the hatch, the faraway eggs and `?new=1`.
- **E4** Sculpting works as in 4.2, by touch and by slider, with clamps, undo and reset.
- **E5** Costume customisation works as in 4.3, with attach and detach animation.
- **E6** Dance teaching works as in 4.4: eight moves, eight beats, three tempos, play-back, bow.
- **E7** Naming, saving, the meadow and friend management work as in section 5.
- **E8** The saved shape and dance routine are used everywhere the friend is shown in this module (preview, meadow, every station).
- **E9** Each station has a distinct sound-free atmosphere shift (the sky and light blend between stations with the foundation atmosphere system).

### Accessibility
- **A1** Every 3D action has a real button, slider or radio twin, in the Controls panel and the station tray. The browser test counts Pickables against twins.
- **A2** The whole journey, from egg to saved friend, can be done with the keyboard alone. Hold actions have a press-repeatedly alternative.
- **A3** Progress is announced: "Egg warmed to 60 percent", "Cracked", "Hatched", "Taller, 1.10", "Wizard hat on", "Spin added to beat 3", "Saved".
- **A4** Every control is at least 48 px, has a visible focus ring and an accessible name. HUD text meets 4.5:1.
- **A5** Calm motion: no wobble, no petals, no wing flutter; states change instantly or fade. Nothing flashes more than 3 times a second in any mode.
- **A6** Touch: drag gestures work with a finger, the stage does not fight page scrolling (the glade page does not scroll), and a long press is never required.
- **A7** No-WebGL: a 2D Friend Workshop with the same functions (choose a species, sliders, costume choices, move list, name, save) and the friend list, so nothing is lost on a device without 3D.

### Performance (real GPU, with the probe)
- **PF1** Desktop at most 150 draw calls and 300k triangles. Mobile at most 90 calls and 150k triangles. At least 55 fps at every station after warm-up.
- **PF2** Only one station is on screen at a time, and far stations are culled. At most 2 friends visible in the meadow on every tier.
- **PF3** Sculpting changes scale and a few parameters per frame with no allocation. Hatching uses at most 40 shell pieces in one instanced mesh.
- **PF4** The module's code loads only on `/happyhaunts`. The landing chunk does not grow.

### Safety and content (product rules)
- **S1** No horror, no jump scares, no scary shapes. Ghosts are friends. Midnight blue is sky only.
- **S2** No scores, ranks, timers, streaks or "wrong" answers. Nothing can fail.
- **S3** Nicknames and friend names only. Name and saying are validated: no links, emails or phone numbers.
- **S4** Starter friends stay labelled as imaginary and never as real people or communities.
- **S5** Every new UI string goes through `src/lib/i18n.ts` (English complete; Tamil partial and unreviewed).
- **S6** No external requests, no new fonts, no analytics, no legal-compliance claims.

### Quality bar (you judge)
- **Q1** At least the quality of WonderWorld and Moonlit Hollow: five distinct stations, layered detail, soft glow, a real sense of place.
- **Q2** The egg, the clay and the dance floor each feel physical and responsive: a visible reaction within 100 ms of every touch.
- **Q3** The friend looks good in every combination: any species with any sculpt, costume and accessory.

## 9. The eight-check gate for this unit

| Gate check | How HappyHaunts is checked |
|---|---|
| 1 Visual review | Screenshots of all five stations and a hatching sequence, desktop and mobile, plus the live preview. You judge. |
| 2 Interaction | Pick and warm an egg by hold and by repeated press; hatch; sculpt by drag and by slider; dress and undress; teach, remove, replay a routine; name and save; edit, copy, delete; adopt a starter. |
| 3 Animation | The three crack stages and the hatch, the walk between stations, the attach spring, the eight moves, the bow, and calm mode with no motion. No flashing. |
| 4 Desktop and mobile | 1440x900 and 390x844 touch emulation: layout, 48 px targets, finger drag on the stage, no overlap with the tab bar. No real device. |
| 5 Persistence | Saved shape, dance, costume and colours survive a reload and an edit; old records without the new fields still load; other modules still show the friend. |
| 6 Accessibility | Keyboard-only journey, twins match 3D actions, announcements, focus rings, contrast, calm mode, no-WebGL workshop. No screen-reader run. |
| 7 Performance | Probe numbers at all five stations on both viewports. |
| 8 Regression | Foundation 31, WonderWorld 18, the 56-step regression (with the two HappyHaunts steps updated, section 10), `tsc`, `npm test`, `validate:content`, `npm run build`. |

New browser tests live in `scripts/e2e-happyhaunts.mjs`, separate from the other suites.

## 10. Regression impact (exact)

| Existing step | Impact |
|---|---|
| **HappyHaunts: empty state → create validation → save → persist → edit → copy → delete** | **Changes (D1).** It fills every field on one screen. In the glade the fields live at different stations. The new version drives the same behaviours through the journey: the same two validation messages, the same name, species, accessory and expression choices (radios with the same names), the same persistence after reload, edit, copy and delete, the same list counts. |
| **HappyHaunts: starter friend adopt** | **Changes (D1).** Same ids (`meet-starters`, `adopt-cempa`, `save-character`), with the hatch in between. |
| Overflow at 390 and 820 px on `/happyhaunts` | Unchanged. |
| Other steps that create or read characters (Families link, Studio note, destinations, WonderFest) | Unchanged. |

## 11. Out of scope
GLB models; the full rig v2 (bones and skinning); free-form vertex sculpting; recording the user's own movements; sound effects or a new audio API (declined earlier); sharing friends with anyone; changes to Families, Studio, WonderWorld or any other module's behaviour.

## 12. Decisions needed from you

| ID | Question | My recommendation |
|---|---|---|
| D1 | Rewrite the two HappyHaunts regression steps to drive the new journey (same assertions, same ids and names where the function stays)? | Yes. A one-screen form cannot exist in a five-station world. |
| D2 | Add the two optional fields `shape` and `dance` to `HauntCharacter`, additive only? | Yes. Without them sculpting and teaching cannot be saved. |
| D3 | Extend the shared `CharacterModel` with optional `shape` and `routine` props (defaults unchanged for every other module)? | Yes. It is how every module will show the friend you made. |
| D4 | Add a shared interaction kit (drag, press-and-hold with keyboard twin, snap-attach), which the foundation deferred and later modules (Studio, Families, Memory Garden) will reuse? | Yes. It is required here and saves hours later. |
| D5 | Should WonderWorld's arrival square and the friends in other modules also use the saved shape and dance when they appear? | Later, as a separate small approved change. Not part of this unit. |
| D6 | **Answered:** HappyHaunts follows the original module sequence (01 WonderWorld, then 02 HappyHaunts). No order change is needed, and Dreamland Explorer is not started. | Closed. |
| D7 | **Answered yes, applied now:** patterns 6 to 4 (none, spots, stripes, stars), moves 10 to 8 (Stomp and Twirl dropped), no mirror, shorter camera transitions (stations 9 units apart, 0.7 s glide), meadow shows 2 friends. The four core experiences stay fully functional. | Closed. |
| D8 | **Answered:** the cut-off is still unconfirmed. I assume no deadline. It stays a scheduling risk (section 13), and testing and submission packaging time stays protected. Packaging strategy is decided separately: nothing is merged or pushed, and the existing branches and commits stay as they are. | Closed, risk stays open. |

## 13. Time, honestly

Effort for the unit as specified is **18 to 24 focused hours**, including tests, performance work, the gate report and one review iteration: the interaction kit and station stage (2.5), the glade and five stations (3.5), eggs and hatching (2.5), rig shape and the sculpt tools (3), costume tree and attach (1.5), dance moves, floor and teaching (3.5), naming, save, meadow and friend management (2.5), page integration, HUD, twins, strings and mobile (1.5), tests, performance and regression (3), and a polish buffer (2 to 3).

It is Monday 30 Nov, about 21:15, and the cut-off is unconfirmed. Counting only the time to the end of Tuesday, with 4 to 5 hours kept for packaging and about 3 hours of approval waits, about 14 to 17 hours of build time remain. **That is below the 18 to 24 hours the full unit needs.** If the cut-off is earlier than the end of Tuesday, it is further below. I will not claim the module is complete unless every gate check passes. Options, for you to choose at the plan stage:
1. Approve everything as specified and keep working until it passes the gate, accepting that it may land after the deadline.
2. Keep the whole scope but build in an order that gives you a working, polished vertical slice first (egg to saved friend with all four features at a simpler visual level), then deepen each station, so something complete and honest can be submitted at any point.
3. (Done) The D7 reductions are already applied. No further reduction is pre-agreed, and the four core experiences are never cut.

Option 2 is my recommendation. Either way, the current `/happyhaunts` page stays live and working until the new world is ready to replace it.
