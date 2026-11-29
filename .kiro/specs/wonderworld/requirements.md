# WonderWorld (Module 01): Specification

**Unit:** 1 of 9 (Foundation done, this is the first module). **Status:** Presented, awaiting `SPECIFICATION APPROVED`.
**Written:** Sun 29 Nov 2026, 21:45. Companion files: `design.md` (technical approach), `roadmap.md` (estimate, cut list, plan for the other seven modules).
Nothing in this unit is built until `SPECIFICATION APPROVED` and then `IMPLEMENTATION APPROVED`.

## 1. What WonderWorld is

WonderWorld is the gateway. Today `/world` is a 3D hero with seven floating portals above a page of cards. It becomes a scroll-driven walk through a lantern-lit village at dusk. Each of the seven other modules is a landmark building on the path. You scroll to walk, the sky deepens from sunset to a starry night, each landmark wakes as you arrive, and you step through its door to enter that module.

**The creative interaction that belongs only to WonderWorld: "Wake and Enter."** A landmark wakes when you arrive, hover, or focus it: its door glows, its resident waves, its lanterns brighten. Touching it, or pressing its button, makes the camera fly through the door and opens the module. No other module uses this verb.

## 2. In scope and out of scope

**In scope**
- The village scene, seven unique landmark buildings, the journey (camera, sky, lights), wake and enter, the user's own friends strolling in the village, live data plaques, the HUD, the 2D alternative.
- Moving the reusable scenery builders from the development harness into a shared kit (`src/three/kit`), so other modules reuse them (D2).
- Restyling the existing page sections below the journey, without removing any of them.

**Out of scope (not built, not promised)**
- Any change to the other seven modules, the WonderMap globe, stores, data shapes, Firebase or content JSON.
- New persistence. WonderWorld only reads existing data.
- GLB models, the rig v2, dragging, drawing, voice, multiplayer, chat.
- Removing any existing feature. The old `HubScene.tsx` stays in the repo, unused, until you approve its deletion.

## 3. The journey: eight chapters

| # | Chapter | Camera | Sky | What you see |
|---|---|---|---|---|
| 0 | Arrival | High and wide, looking down the path | Sunset, pink and gold, low sun | The whole village, the seven landmarks glowing along the path, a signpost reading "WonderWorld", floating islands and clouds carried over from the old hub, the nickname greeting in the HUD |
| 1 | HappyHaunts | On the path, looking left | Dusk, violet | The Ghost House |
| 2 | PumpkinFamilies | On the path, looking right | Dusk, warm orange | The Pumpkin Cottage |
| 3 | Dreamland Explorer | Looking left | Blue hour | The Globe Tower |
| 4 | Kindness Carnival | Looking right | Blue hour, pink glow | The Carnival Tent |
| 5 | Imagination Studio | Looking left | Deep violet | The Art Studio |
| 6 | Memory Garden | Looking right | Night, mint glow | The Garden Arch |
| 7 | WonderFest | Looking left, then up | Starry night, moon | The Festival Stage |

Below the journey the page continues with the existing sections (section 8).

## 4. The seven landmarks

Each has its own silhouette, palette (from `modules.ts`), resident and signature animation. All are procedural, built from merged, vertex-coloured geometry like the harness scenery. None is a recoloured copy of another.

| Module | Landmark | Resident | Wakes with | Plaque (live data, existing store) |
|---|---|---|---|---|
| 02 HappyHaunts | **Ghost House**: round white cottage, ghost-shaped door, weathervane ghost | A ghost | The door glows mint, windows blink, the ghost waves | "{n} friends made" (`characters`) |
| 03 PumpkinFamilies | **Pumpkin Cottage**: a huge ribbed pumpkin with a chimney, round windows | A pumpkin pal | Chimney puffs soft smoke, windows warm up | "{n} families" (`families`) |
| 04 Dreamland Explorer | **Globe Tower**: stone tower with a slowly turning glass globe | A cloud friend | The globe spins faster and lights its continents | "{n} places visited" (`progress.visitedPlaces`) |
| 05 Kindness Carnival | **Carnival Tent**: striped pink and gold tent, string lights | A cat | The string lights ripple, a lantern floats up | "{n} kind lanterns" (`progress.kindness`) |
| 06 Imagination Studio | **Art Studio**: paint-splashed barn with a giant easel and floating brushes | A bat | Brushes paint a colour arc in the air | "{n} creations" (`creations`) |
| 07 Memory Garden | **Garden Arch**: flower arch with sunflowers and glowing seeds | A butterfly cloud | Seeds rise and open into small blooms | "{n} memories" (`memories`) |
| 08 WonderFest | **Festival Stage**: stage with banners, bunting and lantern fireworks | A dragon | Banners flutter, soft lantern fireworks burst | "Join the festival" (no count) |

Plaque text is 3D `SignText` and also appears as text in the HUD, so screen readers get it. Counts of zero read "No {things} yet. Start one!" and never imply a deficit.

## 5. Requirements

### 5.1 Preservation (nothing silently removed)
- **P1** Every existing hub feature stays: nickname greeting, the six stat tiles, the WonderMap feature card with its `hub-wondermap` test id, the "Kindness for today" card, the seven module cards, and the badge list. They move below the journey and keep their data and behaviour.
- **P2** The seven module routes and their destinations are unchanged.
- **P3** `/world` keeps the `hub-scene` test id with a `data-fallback` attribute, and the skip link remains the first Tab stop.
- **P4** The landing page's camera dive continues to land on `/world`. The Arrival chapter is the first frame after it.
- **P5** `useAmbient('wonder')` keeps playing its ambient layer under the same rules as today.
- **P6** No store, repository, content or schema change. Saved data and existing profiles work untouched.
- **P7** The foundation kit API changes only by addition. The harness and its 31 browser tests still pass.
- **P8** The 56-step regression still passes. At most one step changes, and only if you approve D1.

### 5.2 Experience
- **E1** Scrolling moves the camera along the path through the eight chapters. The chapter controls, the dock and the keyboard use the same movement.
- **E2** The atmosphere blends from sunset to starry night across the chapters, with warm lantern glow growing as it darkens.
- **E3** Seven landmarks, each unique in silhouette and palette, each with its resident and its wake animation.
- **E4** Wake: arriving at a chapter, hovering, or focusing a landmark wakes it. Only one is fully awake at a time.
- **E5** Enter: tapping or clicking a landmark, pressing its "Open {name}" button, or pressing Enter on its dock item starts a 1.1 second flight through the door, then navigates. The flight always finishes by navigating, even if animation frames are dropped (fallback at 1.6 s). In calm mode there is no flight, only a short fade, then navigation.
- **E6** The village is alive: up to 4 of the user's own friends and family members (from `characters` and `families`) stroll the square and wave, using the cast kit. With no saved friends the starter friends appear. Mobile and low tiers show fewer (section 5.4).
- **E7** Carried over from the old hub so no part of the vision is lost: floating islands with a tree and a pumpkin, drifting clouds, butterflies, warm lanterns and two waving characters.
- **E8** Each chapter's HUD shows the module's emoji, name, one-line blurb, the live plaque text, and a primary "Open {name}" button of at least 48 px.
- **E9** Without WebGL, the 2D alternative is the existing card list plus a short message. All seven modules stay one click away.

### 5.3 Accessibility
- **A1** Every 3D landmark is a `Pickable` with a matching real button in the Action Dock named "Open {module}". The browser test counts both and requires them to match.
- **A2** Keyboard only: Tab reaches the skip link, the chapter controls, the Controls dock, the "Open" button, and all cards. Every control has a visible focus ring and an accessible name.
- **A3** Chapter changes are announced through the live region ("HappyHaunts, stop 2 of 8").
- **A4** The canvas has a descriptive label. Text contrast on the HUD panels is at least 4.5:1, including over a bright sunset sky.
- **A5** Calm motion (the existing setting and `prefers-reduced-motion`): no flight, no parallax or drift, slower resident motion, no flashing. Nothing flashes more than 3 times per second in any mode.
- **A6** Touch targets are at least 48 px. On a 390 px wide screen the HUD never overlaps the chapter controls, the Controls button or the bottom tab bar.
- **A7** Page scroll works with a finger on the canvas (`pageScroll`).

### 5.4 Performance (measured on the real GPU with the probe, as in the foundation)
- **PF1** Desktop at most 150 draw calls and 300k triangles. Mobile at most 90 calls and 150k triangles. At least 55 fps at every chapter on the machine tested.
- **PF2** Cast limit by tier: high 4, medium 2, low 1 animated actors. If measurement shows the mobile budget is exceeded, the mobile count drops to 1, and I report it.
- **PF3** Real shadows only on the high tier. Other tiers use the soft contact shadows.
- **PF4** The landing chunk stays within 5 kB of today's 111.85 kB. The village code loads only on `/world` (lazy).
- **PF5** No geometry or texture growth over three mount and unmount cycles.
- **PF6** Warm-up is reported honestly (the first seconds can dip, as measured in the foundation).

### 5.5 Safety and content (product steering)
- **S1** No horror, no jump scares. Ghosts are friends. Midnight blue is sky only, never a UI surface text colour.
- **S2** No scores, timers, ranks or pressure. Counts are shown as "so far", never as targets.
- **S3** Nicknames only. No real names, emails or contact details in any plaque or HUD text.
- **S4** Every new UI string goes through `src/lib/i18n.ts` (English complete, Tamil partial and unreviewed, as noted before).
- **S5** No legal-compliance claims. No new external requests, fonts or analytics.

### 5.6 Visual quality bar (you judge this)
- **Q1** At least the quality of the approved Moonlit Hollow harness, plus: a different composition (a long road, not a clearing), seven distinct landmarks, and visible depth (foreground, midground, far hills).
- **Q2** No primitive-looking building. Every landmark has at least three layers of detail (shape, trim, glow) and a unique silhouette that reads at thumbnail size.
- **Q3** The sunset-to-night change is visible between any two adjacent chapters.

## 6. Acceptance: the eight-check gate for this unit

| Gate check | How WonderWorld is checked |
|---|---|
| 1 Visual review | Screenshots of all 8 chapters on desktop and mobile, plus the live preview. You judge. |
| 2 Interaction | Wake on hover, focus and arrival; enter by click, tap, button and keyboard for all seven; the cast waves; cursor and highlight reset. |
| 3 Animation | Camera hits each chapter pose; the atmosphere blends; residents animate; the flight finishes; calm mode removes motion; no flashing. |
| 4 Desktop and mobile | 1440x900 and 390x844 touch emulation: layout, 48 px targets, no overlap, scroll with the finger. Real-device testing is not done. |
| 5 Persistence | Seeded saved friends, families, progress and creations appear as plaques and cast; data is unchanged after entering and returning. |
| 6 Accessibility | Dock and Pickable twin count, keyboard path, live region, contrast, focus visible, calm mode, no-WebGL fallback. No screen-reader run. |
| 7 Performance | Probe numbers at all 8 chapters on both viewports, against PF1 to PF5. |
| 8 Regression | The foundation 31 steps, the 56-step regression, `tsc`, `npm test`, `validate:content`, `npm run build`. |

New browser tests live in `scripts/e2e-wonderworld.mjs`, separate from the 56-step regression.

## 7. Regression impact (exact)

| Existing step | Impact |
|---|---|
| Hub renders 3D + module links | Unchanged. `hub-scene` and `data-fallback="false"` remain. |
| Hub card → each of 7 modules | Unchanged. Module cards stay as `ul a[href]` links. |
| **3D hub portal label buttons navigate** | **Changes (D1).** It clicks a button named "Open Memory Garden" straight after loading `/world`. In the journey that button belongs to the 6th landmark and is not on screen at the start. The step will first scroll to that chapter, or open Controls. The assertion (reach `/memory`) stays. |
| No-WebGL fallback | Unchanged. `hub-scene` gets `data-fallback="true"`, and the module links remain. |
| Keyboard skip link | Unchanged. |
| Responsive overflow on `/world` at 390 and 820 | Unchanged. No horizontal overflow. |

## 8. The page below the journey (kept, restyled)

Stats tiles (6), "WonderMap: One World, Many Celebrations" card, "Kindness for today", "All the doorways" cards, and "Your lantern badges". Same data, same links, same test ids. Restyled with the glass panels and Fredoka headings so the page reads as one piece.

## 9. Decisions needed from you

| ID | Question | My recommendation |
|---|---|---|
| D1 | Change the one regression step ("3D hub portal label buttons navigate") to scroll to the chapter first? | Yes. The alternative is a permanent row of seven buttons over the scene, which would cover it. |
| D2 | Move the harness scenery builders (trees, lamps, terrain, fireflies, soft shadows, glow) into `src/three/kit`, with the harness importing them from there? | Yes. It saves hours in every later module. The harness tests re-run to prove no change. |
| D3 | Journey length: 680 svh on desktop and 560 svh on mobile (about 85 svh per chapter). | Accept. Shorter feels rushed, longer drags. |
| D4 | Cast: 4 on high, 2 on medium, 1 on low; mobile reduced if over budget. | Accept. |
| D5 | A soft chime when a landmark wakes, only if the existing audio service already has a chime and respects its mute. Otherwise silent. | Accept. |
| D6 | Competition cut-off time and time zone, and the proposed order for the remaining seven modules (see `roadmap.md`). | Tell me the time. Order needs your approval. |
| D7 | May I present the implementation plan in the same message as your spec approval response? Approvals stay separate. | Yes, it saves a round trip. |

## 10. Risks

| Risk | Mitigation |
|---|---|
| Seven unique landmarks is the largest part of the work | Shared builder kit, one landmark per 35 to 45 minutes, a fixed order by visibility, and a cut list (`roadmap.md`) that I report instead of applying silently |
| Mobile draw calls near the 90 limit | Cast cap, merged geometry, measured at every chapter before I present |
| Cast actors cost about 20 draw calls each | Cap per tier, and the cast count is a single constant |
| Tall scroll track and sticky stage on iOS Safari | Already handled in the foundation (`svh` units); real iOS is not tested |
| Time | Section 11 and `roadmap.md` |

## 11. Time (summary; detail in `roadmap.md`)

Focused work for WonderWorld is 13 to 18 hours including tests, performance and the gate report. Wall-clock is longer because of the two approval waits. See `roadmap.md` for what can be finished before the deadline.
