# HappyHaunts: Implementation Plan

**Status:** Presented (revised for the final D7 decisions), awaiting `IMPLEMENTATION APPROVED`. No code is written until then.
**Specification:** approved. D1 yes, D2 yes, D3 yes, D4 yes, D5 no, D6 yes, D7 yes and **applied now**, D8 deadline unconfirmed: I do not assume one and I promise nothing about it.

## 0. Scope this plan builds (D7 applied)

| Area | Built |
|---|---|
| Egg hatching | Six eggs, three crack stages, hold or repeated press, the hatch, seven faraway starter eggs, `?new=1`. **Not reduced.** |
| Creature sculpting | Drag and slider twins for height, width, head, ears, tail, eyes and cheeks, body and costume colours, undo and reset. **Not reduced.** Paint choices: **4** (none, spots, stripes, stars). |
| Costume customisation | All 5 costumes and 8 accessories, 6 colours, 5 expressions, attach and detach. **Not reduced.** **No mirror.** |
| Dance teaching | Pads, 8 beat lanterns, teach, replace, remove, "Show me", bow, 3 tempos. **Not reduced.** **8 moves:** Hop, Sway, Spin, Wave, Clap, Wiggle, Bow, Jazz hands (Stomp and Twirl dropped). |
| World | Five stations about **9 units apart**, a **0.7 s** camera glide, a short friend walk. |
| Meadow | **2 friends visible** at a time on every device, with Previous and Next friend buttons, and every friend in the accessible list. |

## 1. What I found while checking the code

| # | Finding | Consequence |
|---|---|---|
| 1 | `CharacterModel` has no named ear groups (inline meshes in the bat and cat), the face is one fixed group at (0, 0.72, 0.585), costumes sit at fixed positions, and nothing draws a pattern. | T3 adds refs and groups without moving anything. With no new props every species renders exactly as today. |
| 2 | Scaling the whole body for width and height would squash the eyes. | The face group gets an inverse scale so eyes stay round. `head` scales the face group and headwear; `eyes` scales the eyes inside it. |
| 3 | The "extra part" differs per species: cat and dragon have a tail ref, bat and dragon have wings, the ghost has no tail, the pumpkin a stem, the cloud satellite puffs. | The one `tail` setting shows a per-species label ("Tail", "Wings", "Wisp", "Stem", "Puffs") and drives the matching part. The ghost gets a small new wisp. |
| 4 | `WorldStage` is tied to page scroll. | An additive `driver="steps"` prop picks a new `useStepDirector` with the same return shape. Scroll mode is untouched. |
| 5 | The cast kit (`CastActor`, `CastMember`) is used by WonderWorld's arrival square. | By D5 it is not changed. The meadow and the hero friend use new components that call `CharacterModel` directly. The WonderWorld suite proves nothing changed there. |
| 6 | `firebaseBackend` saves with `setDoc(item)`, and Firestore rejects `undefined` field values. | Absent `shape` and `dance` are left out of the saved object. A unit test checks there is no `undefined` anywhere in it. |
| 7 | Every other `CharacterModel` consumer (WonderWorld resident, environments, scenes, Festival, Kindness, previews) passes only the existing props. | Additive props with unchanged defaults cannot affect them. Proven by a before and after picture comparison (section 5). |
| 8 | The old page uses `PageShell`, whose header takes about a quarter of the screen. | The glade page is full height like WonderWorld, with its own `h1` and a "Back to WonderWorld" button. |
| 9 | ChapterNav with 5 chapters fits a 390 px phone. | The five stations reuse it. The tool tray is a bottom sheet of at most about 220 px so stage, tray, station bar and tab bar all fit. |
| 10 | The rig costs about 22 draw calls per character. | With 2 meadow friends the meadow is about 90 calls on high. It is still measured first, in T5. |
| 11 | With only 2 friends visible, a user with more needs a way to reach the others. | Previous friend and Next friend buttons rotate which two stand on the hill, and every friend is always in the accessible `character-list`. |
| 12 | You wrote "patterns from 6 to 4". My spec counted "none" among the six paint pots. | I build four pots **including none** (none, spots, stripes, stars). If you meant four patterns **plus** none, say so and I add hearts back for about 15 minutes of work. |

## 2. Safety design
- The old `/happyhaunts` page stays live until the swap. At the swap it moves to `HappyHaunts.legacy.tsx` behind a one-line switch, so rolling back is a one-line change. It is deleted only if you approve.
- New work is built on a development-only route (`/dev/glade`) until the swap. That route is removed from the production build.
- `CharacterModel` is changed in one task (T3), behind a before and after comparison of every species, costume, accessory and expression.
- A local WIP commit after every task, on its own branch (G1). No push, no merge, nothing on `main`.

## 3. Build order: working first, then deeper
- **Stage S1 (T0 to T12):** all five stations, all four experiences and the whole egg-to-saved-friend path work, with themed but simpler scenery. Tests and measurements run here, and the swap happens here.
- **Stage P (P1, T13):** visual depth passes, then the final gate and report.

No further reduction is pre-agreed. The four core experiences are never cut. If a task slips, I report it and ask before reducing anything else.

## 4. Tasks, in order

| Task | Work | Main files | Hours | Done when |
|---|---|---|---|---|
| **T0** | After G1: create `feature/happyhaunts` from `feature/wonderworld`, commit the three spec files, baseline checks. | none | 0.3 | `tsc`, tests, build and the three suites are green |
| **T1** | **Pure logic, data and tests.** `shape.ts` (ranges, clamp, normalise, per-species mapping), `egg.ts` (state machine), `moves.ts` (**8** pose functions), `routine.ts` (sequencer, 3 tempos), `wardrobe.ts`, content for eggs, moves and **4** paints, the optional `shape` and `dance` types, and `toSaved()` that omits absent fields. | `src/modules/happyhaunts/{sculpt,hatch,dance,wardrobe}/*.ts`, `src/content/{eggs,moves}.ts`, `src/types.ts` | 1.1 | Garbage input never breaks. Every move is finite for all phases and species. Old records round-trip unchanged. No `undefined` in the saved object. |
| **T2** | **Interaction hooks (D4).** Pure cores plus thin hooks: `useDrag`, `useHold` (keyboard twin, calm option), `useSnap`. | `src/three/interaction/*` | 0.8 | Unit tests for the cores. Nothing runs when idle. |
| **T3** | **Rig additions (D3).** Capture before pictures first. Then `shape` (height and width on the root, face counter-scale, head, eyes, cheeks, ears, tail or wings or wisp or stem or puffs), a pattern layer for the 4 paints (one merged mesh), `routine` (poses, bow, done callback), a hatch hop pose, an outfit settle (`pulse`). A rig lab page `/dev/rig` shows every species at the extremes. | `CharacterModel.tsx`, `src/three/rigLab` (dev) | 2.4 | After pictures match before pictures for every default render. All species look friendly at every extreme. Full regression green. |
| **T4** | **Stations driver.** `useStepDirector` and `WorldStage driver="steps"` (additive). | `src/three/world/*` | 0.5 | The 31 foundation steps still pass, plus a new unit test |
| **T5** | **The glade.** Layout with stations about 9 units apart, a five-key atmosphere, shared dressing, five themed stations (no mirror), the hero friend who walks between them in under 1.2 s, the 0.7 s camera glide. **Meadow budget check first.** | `src/modules/happyhaunts/glade/*` | 2.5 | Five distinct stations. Meadow with 2 friends within 150 calls on desktop and 90 on mobile (or I report and save in the scenery). |
| **T6** | **Egg hatching.** `EggModel` with six designs, choosing, warming by hold and by repeated press, the crack stages, `ShellBurst` (instanced, at most 40 pieces), the hatch, the faraway eggs (same `adopt-<key>` ids), `?new=1`, announcements, calm mode. | `hatch/*`, `stations/EggNest.tsx` | 1.8 | Hatches by hold, by presses and by keyboard. Starters adopt. |
| **T7** | **Sculpting.** Drag zones on the body, head, ears, tail, eyes and cheeks, the turntable, **4** paint pots, sliders and resets as twins, one-step undo and "Back to how it hatched". | `sculpt/*`, `stations/MoonclayPond.tsx` | 1.6 | Drag and slider agree. Clamps hold. Undo works. |
| **T8** | **Costume Tree.** Ornaments, tap or drag attach with the spring, take off, expression bubbles, colour choices, radio twins with today's names. No mirror. | `wardrobe/*`, `stations/CostumeTree.tsx` | 0.8 | Every costume and accessory attaches and detaches on every species |
| **T9** | **Dance teaching.** **8** move pads, 8 beat lanterns, teach, replace, remove, "Show me", the bow, three tempos, the idle move kept, twins. | `dance/*`, `stations/DanceFloor.tsx` | 1.9 | A taught routine plays on the beat and ends in a bow. Nothing flashes faster than 3 a second. |
| **T10** | **Naming, saving, the meadow.** The name lantern with today's validation and messages, personality lanterns, save, **2** meadow friends with their saved shape and dance, Previous and Next friend, friend card with Edit, Copy ("Name Jr."), Delete ("Yes, remove it"), the accessible `character-list`, empty state. | `tray/*`, `stations/FriendshipMeadow.tsx` | 1.7 | Create, edit, copy, delete and reload all keep data. Old records load. |
| **T11** | **Swap.** `HappyHaunts.tsx` becomes the journey; the old page moves to `.legacy.tsx` behind a switch; HUD with the `h1` and the Back button; the station bar; the Controls dock; `Workshop2D` for no-WebGL; i18n strings; mobile layout; `CharacterBadge` re-export; the two regression steps rewritten (D1). | `HappyHaunts.tsx`, `tray/Workshop2D.tsx`, `scripts/e2e-smoke.mjs` | 1.7 | 56 of 56 with the two rewritten steps. `/happyhaunts?new=1` opens the nest. |
| **T12** | **Stage S1 tests.** `scripts/e2e-happyhaunts.mjs` (section 5), performance capture at the five stations on both viewports, the full regression. | `scripts/*` | 1.9 | Suite green on desktop and mobile emulation, real GPU |
| **P1** | **Visual depth.** Detail passes on each station (scenery layers, richer eggs and ornaments, particles, lighting) toward the Moonlit Hollow and WonderWorld bar. Your visual review lands here. | scenery and builders | 2.3 | Your visual review is the judge |
| **T13** | **Gate and report.** All checks, screenshots (stations, a hatching sequence, desktop and mobile), performance table, limitations, changed files, docs updated. Stop for `FINAL COMPLETION APPROVED`. | docs | 1.5 | Gate report presented |

**Bottom-up total: about 22.8 hours, likely range 20 to 25.** The earlier plan said 24.6; D7 removed about 1.8 hours. This is still within the top of the spec's 18 to 24 hours or just above it, and I am not promising it against any deadline. A working module exists from the end of T12.

## 5. Checks

**After every task:** `tsc`, `npm test`, a quick browser look.
**At T3, T11, T12 and T13 (boundaries):** `tsc`, `npm test`, `validate:content`, `npm run build`, the 31 foundation steps, the 18 WonderWorld steps, the 56-step regression, console errors and external requests at zero.

**Proof the rig change breaks nothing (T3).** Before any edit, a script renders each of the 6 species with the 5 costumes, 8 accessories, 5 expressions and 4 idle moves at default props and saves the pictures (blinking frozen). After the edit it renders them again and compares pixel by pixel. They must match. WonderWorld's resident and square friends are included.

**Performance:** the probe on the real GPU at all five stations on both viewports, against desktop 150 calls and 300k triangles and mobile 90 calls and 150k triangles, at least 55 fps after a 6 second warm-up. The meadow is measured first.

**New browser tests (`e2e-happyhaunts.mjs`):**
1. The glade renders one canvas, a single `h1` ("HappyHaunts") and the back button.
2. The camera reaches each of the 5 station poses; station bar, dock and keyboard agree; the glide is under 1 second.
3. Pickables equal twins (eggs, warm, sculpt zones, ornaments, 8 pads, lanterns, friends).
4. Hatch by hold, by repeated presses and by keyboard, with announcements and three crack stages.
5. A faraway egg adopts a starter (`meet-starters`, `adopt-cempa`, `save-character`).
6. Sculpt by real mouse drag and by slider; clamps at the extremes; undo and reset; every species stays friendly at the extremes (picture check); the four paint choices.
7. Dress and undress, colours, expression; radios with today's names.
8. Teach, replace, remove and replay a routine of the 8 moves; tempo; the bow; the lanterns never flash faster than 3 a second.
9. Naming validation (the exact two messages), save, reload, edit, copy ("Jr."), delete, empty state.
10. Old records without `shape` or `dance` load; the saved object has no `undefined`; the friend still shows in Families, Dreamland and the WonderWorld counts, and WonderWorld's square friends are unchanged (D5).
11. The meadow shows 2 friends, Next and Previous rotate them, and the list shows all.
12. Calm mode: no wobble, no petals, instant changes.
13. No-WebGL: the 2D workshop has every function.
14. Mobile 390x844 with a real touch drag on the stage, 48 px targets, nothing overlaps the tab bar or the station bar.
15. Keyboard only, egg to saved friend.
16. Contrast, no flashing, leak over three mounts, probe silent without the flag.

## 6. Schedule
No deadline is assumed. The work runs in the order above with no approvals inside the build. I stop only at the final report, and I say so if a task slips.

| Block | Hours | Gives you |
|---|---|---|
| T0 to T4 (logic, hooks, rig, driver) | 5.1 | The foundations, with the rig proven unchanged |
| T5 to T10 (glade and the four experiences) | 10.3 | All four experiences working |
| T11 to T12 (swap, tests) | 3.6 | A working, tested module live at `/happyhaunts` |
| P1 and T13 | 3.8 | Depth and the gate report |

Submission packaging time stays protected and is decided with you separately.

## 7. Risks

| Risk | Mitigation |
|---|---|
| The rig change alters other modules | The before and after comparison at T3, then full regression |
| Sculpting looks wrong on some species at the extremes | Clamped ranges, the rig lab page, a picture check of all species at the extremes |
| Meadow over budget on a phone | Measured first; savings come from scenery, not from friends |
| Drag on touch fights page scrolling | The glade page does not scroll; `touch-action: none` on the canvas; a real touch test |
| Scope is large | Two-stage order, the D7 reductions already applied, honest reporting |
| Firestore rejects `undefined` | Omit absent fields; unit test on the saved object |
| Only 3 real patterns if "none" counts as one of the four | Clarification 12 in section 1 |

## 8. What I will not do
- Change `CastActor`, `CastMember` or WonderWorld (D5), or any other module's behaviour.
- Start Dreamland Explorer or any other module.
- Push, merge, or commit to `main`.
- Delete the old HappyHaunts page without your approval.
- Cut any of the four core experiences, or reduce anything further without asking.
- Claim the module is complete before every gate check passes, or promise anything about the deadline.

## 9. Approvals needed with `IMPLEMENTATION APPROVED`

| ID | Question | My recommendation |
|---|---|---|
| **G1** | Create `feature/happyhaunts` from the current `feature/wonderworld` head and make local WIP commits only, starting with the three spec files? Never push or merge. | Yes. |
| **G2** | Swap `/happyhaunts` to the new journey at the end of Stage S1 (T11), keeping the old page behind a one-line switch for rollback, rather than only at the very end? | Yes. A working module is then live early, and rollback is one line. |
| **C1** | Clarification only: do you want 4 paint choices **including** none (my reading), or 4 patterns **plus** none? | Keep my reading unless you say otherwise. |
