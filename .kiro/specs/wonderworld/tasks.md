# WonderWorld: Implementation Plan

**Status:** Presented, awaiting `IMPLEMENTATION APPROVED`. Written Sun 29 Nov 2026, about 22:15.
**Specification:** approved with D1 yes, D2 yes (no needless refactoring), D3 yes, D4 yes, D5 yes (conditional), D6 (WonderWorld first, Dreamland only if time allows, cut-off unconfirmed), D7 yes.

## 1. What I found while checking the code (defects and facts)

| # | Finding | Consequence for the plan |
|---|---|---|
| 1 | `scenes/village/VillageScene.tsx` imports four files that do not exist (`./Cottages`, `./Gates`, `./Signpost`, `useChapterIndex`). | Rewrite the scene. Reuse only `layout.ts` (pure placement). |
| 2 | `layout.ts` has been excluded from the typecheck and has no tests. | Compile it, adapt it, add unit tests (T2), then remove the exclusion. |
| 3 | `lib/terrain.ts` `terrainHeight` has a mound under the landing page's portal (z about -16 to -20). That would raise the ground under the Kindness gate. | `lib/terrain.ts` stays untouched (the landing page uses it). The village gets its own height function in `villageLayout.ts`, calm along the path. |
| 4 | The earlier village pilot measured 56 to 172 draw calls and 222k to 275k triangles on desktop, and 137k to 186k on mobile. That is over the mobile budget. | No reuse of `scenes/home/Instanced.tsx` or `Terrain.tsx`. The village uses the merged kit builders that measured about 14 calls for the whole harness set. Budget check at the end of T3, before any landmark is built. |
| 5 | `services/audio.ts` has no one-shot sound. The `chime` voice is a private ambient note. Sound is off by default and only starts after the explorer turns it on. | Per D5 there is no chime unless you approve D8 below. |
| 6 | The changed regression step clicks a button named "Open Memory Garden". If both the HUD button and the dock list carried that name and both were visible, the step would match two elements. | Only the current chapter's HUD button is visible. Dock items live in a collapsed panel, which the role query ignores. Checked by the new test. |
| 7 | Regression step "Hub card" uses `ul >> a[href="/path"]` and takes the first match. | The module cards stay the only `ul` with those links. Everything in the journey that opens a module is a `button`. |
| 8 | The page currently has one `h1` ("WonderWorld"). | The HUD keeps a persistent `h1` so the page always has exactly one. |
| 9 | Pilot and harness measurements showed a warm-up dip in the first seconds. | Reported honestly, as before. Measurements wait 6 seconds. |

## 2. Safety design: the live hub stays working until the swap

- The old `Hub.tsx` and `HubScene.tsx` are untouched through T1 to T8.
- The new village is built and tested at a development-only route (`/dev/village`), in the same way as the harness. It is excluded from the production build.
- Only T9 swaps `/world` to the new journey. If time runs out before T9, the app ships with the old hub, fully working.
- After T9 the old files stay in the repo, unused, until you approve deleting them.

## 3. Tasks, in order

| Task | Work | Files | Hours | Done when |
|---|---|---|---|---|
| **T0** | Create branch `feature/wonderworld` from the current head (G1). Commit the three spec files as the first WIP. Baseline: `tsc`, tests, build, 31 foundation steps all green. | none | 0.3 | Baseline green |
| **T1** | **Extract the shared kit (D2).** Move only what WonderWorld uses: `mulberry`, `jitter`, `glowFlat`, `smoothstep`, tree, lamp post, flowers, patch pumpkin, `buildTerrain(heightFn, seg)`, `Fireflies`, `SoftShadows`, `makeGlow`. The harness imports them from `src/three/kit`. House, gate, pumpkin hero, star, lantern, jar, mushrooms and crystals stay in the harness (not needed here). | `src/three/kit/*` new. `harnessBuilders.ts`, `HarnessScenery.tsx`, `WorldKitHarness.tsx` edited | 0.8 | Harness screenshots visually identical, 31 of 31, probe numbers within noise of the last run |
| **T2** | **Pure logic and tests.** Adapt `villageLayout.ts` (seven gate poses, village height function, cottages, trees, pumpkins, lamps, rail keys for 8 chapters), `villageAtmosphere.ts` (8 keys, sunset to night), `gatewayData.ts` (ids, chapter index, colours, plaque text for 0, 1, many), flight timing. Remove the `village` exclusion from `tsconfig`. | `src/modules/wonderworld/village/*.ts`, `*.test.ts`, `tsconfig.json` | 1.2 | Unit tests pass, `tsc` 0 errors |
| **T3** | **Village world.** Terrain, glowing road, fences, cottages, trees, lamps, pumpkins, flowers, signpost "WonderWorld" (3D sign), soft shadows, fireflies, mist, sky props (islands, clouds, butterflies). Dev route `/dev/village` with the real `WorldStage`, rail and atmosphere. | `village/dressing.ts`, `VillageScene.tsx`, `VillageDevPage.tsx`, `App.tsx` (dev route) | 1.8 | **Budget gate:** at most 60 draw calls and 100k triangles without landmarks or cast, 60 fps. If not met I fix it before T4. |
| **T4** | **Landmarks 1 to 3** plus the wake host: Ghost House, Pumpkin Cottage, Globe Tower. Shared `trim` helpers (roof edge, window frame, arched door, lantern bulbs). | `village/gateways/{trim,ghostHouse,pumpkinCottage,globeTower}.ts`, `Landmark.tsx` | 2.2 | Each reads as a distinct silhouette in a screenshot at thumbnail size |
| **T5** | **Landmarks 4 to 7**: Carnival Tent, Art Studio, Garden Arch, Festival Stage. | `village/gateways/*.ts` | 2.4 | All seven distinct. Perf with all landmarks: at most 90 calls without cast. |
| **T6** | **Journey and HUD.** Eight chapters, rail, bloom tuning, `JourneyHud` (h1, greeting, emoji, name, blurb, plaque text, "Open {name}" button), seven `Pickable`s and seven dock actions, wake logic (one awake at a time), 3D plaque signs with live counts, live-region text, i18n keys. | `JourneyHud.tsx`, `gatewayData.ts`, `i18n.ts`, scene wiring | 1.8 | Pickable count equals dock count. Camera hits each chapter pose. |
| **T7** | **Enter flight.** `useEnterFlight` (override pose, 1.1 s, 1.6 s fallback, cleanup on unmount), calm fade, same path for click, tap, button, dock and keyboard. Chime only if G2 is approved. | `useEnterFlight.ts` | 0.8 | All seven open their module in every input mode. Flight never leaves the page stuck. |
| **T8** | **The living village.** The user's friends and families stroll the square (cast kit, caps 4 / 2 / 1), starter friends if none. The two waving characters from the old hub carry over. | `VillageScene.tsx`, walk plans in `villageLayout.ts` | 0.8 | Cast measured. Mobile stays within budget, otherwise mobile count drops to 1 and I report it. |
| **T9** | **Page swap.** `Hub.tsx` renders the journey, then the existing sections moved intact into `sections/` (stats, WonderMap card with `hub-wondermap`, kindness card, module cards, badges). 2D alternative for no-WebGL. `useAmbient('wonder')` kept. Change the one regression step (D1). | `Hub.tsx`, `sections/*`, `scripts/e2e-smoke.mjs` (one step) | 1.2 | 56 of 56 with the one edited step. `/world?nogl=1` shows seven links. |
| **T10** | **Tests.** `scripts/e2e-wonderworld.mjs` (list in section 4), `capture-world.mjs` run against `/world` at all 8 chapters on desktop and mobile. | `scripts/*` | 1.5 | Suite green on desktop and mobile emulation, real GPU |
| **T11** | **Gate and report.** All checks, screenshots of 8 chapters on both viewports, perf table, limitations, changed-files list. Update steering (`architecture.md`: `three/kit`, `modules/wonderworld/village`) and `tasks.md` results. Stop for `FINAL COMPLETION APPROVED`. | docs, steering | 1.2 | Gate report presented |

**Build total: about 16 hours.** Add 1.5 to 3 hours for visual iteration after your review. The bottom-up total (about 17.5 to 19) lands slightly above the 13 to 18 hours in the specification, so I am reporting that rather than hiding it.

## 4. Checks

**After every task:** `tsc`, `npm test`, a quick browser look at the affected view.
**At T1, T5, T9 and T11 (boundaries):** `tsc`, `npm test`, `validate:content`, `npm run build`, the 31 foundation steps, the 56-step regression.
**Performance:** measured with the probe on the real GPU after T3, T5, T8 and T11, against desktop 150 calls and 300k triangles, mobile 90 calls and 150k triangles, at least 55 fps after warm-up.

**New browser tests (`e2e-wonderworld.mjs`):**
1. `/world` renders one canvas, `hub-scene` has `data-fallback="false"`, one `h1`, zero console errors, zero external requests.
2. The camera reaches each of the 8 poses, and the chapter controls, scroll and dock all agree.
3. 7 Pickables equal 7 dock actions, each named "Open {module}".
4. Wake by arrival, hover and keyboard focus. Only one awake at a time. Highlight and cursor reset.
5. Enter all seven modules by 3D click, HUD button and dock keyboard. Correct route each time.
6. Calm mode: no flight, short fade, navigation works. No motion.
7. No-WebGL: seven links, other sections present.
8. Mobile 390x844 touch: every control at least 48 px, no overlap with chapter controls, Controls button or tab bar, finger scroll works, tap enters.
9. Seeded friends, families, progress, creations and memories appear as plaques and cast. Data unchanged after enter and return.
10. Accessibility: keyboard order, live-region text, contrast on the HUD over a bright sunset, 3 flashes per second never exceeded (brightness sampling).
11. Leak: three mount cycles leave geometry and texture counts unchanged. Probe silent without the flag.

## 5. Schedule

Start time depends on when you approve. The build stage has no approvals inside it, so it can run while you are away. I stop only at the final report.

| Block | Hours of work | After approval |
|---|---|---|
| T0 to T3 (foundation of the village, budget gate) | 4.1 | by about +4 h |
| T4 to T5 (seven landmarks) | 4.6 | by about +9 h |
| T6 to T9 (journey, flight, cast, swap) | 4.6 | by about +14 h |
| T10 to T11 (tests, gate, report) | 2.7 | by about +17 h |
| Your review, then iteration | 1.5 to 3 | |

If you approve tonight (Sun 29 Nov), the report would land around Monday afternoon. If you approve Monday at 08:00, it lands around Monday midnight, leaving Tuesday for iteration and packaging.

## 6. Dreamland Explorer (D6)

Dreamland starts only if all of these are true, and I will tell you at the time:
1. WonderWorld has passed its gate and you have written `FINAL COMPLETION APPROVED`.
2. At least 10 hours remain before the cut-off, which must be given to me. I will not assume it.
3. Packaging time (4 to 5 hours) is still protected.
If the cut-off is Tuesday morning, Dreamland is out and the remaining time goes to WonderWorld polish and packaging.

## 7. Scheduling risk (flagged)

**The competition cut-off time and time zone are unconfirmed.** Everything above assumes it is late enough on Tuesday for packaging. If it is earlier, the order of loss is: Dreamland first, then WonderWorld iteration time, then the extra landmark detail passes (never the seven landmarks themselves). Because the old hub stays live until T9, the app is submittable at every point before the swap.

## 8. Risks

| Risk | Mitigation |
|---|---|
| Seven landmarks look primitive | Shared `trim` helpers, a thumbnail-silhouette check per landmark, and the Moonlit Hollow bar as the reference |
| Draw calls over budget | The T3 budget gate, merged geometry, cast cap, measurement at four points |
| Long unattended build | Local WIP commit after every task on its own branch, no destructive commands, old hub untouched until T9 |
| Regression step edit hides a real break | The edited step keeps the same assertion (reaches `/memory`). It differs only in scrolling to the chapter first. |
| Mobile checks are emulation only | Stated in every report. No real device. |

## 9. What I will not do

- Start Dreamland or any other module.
- Change data shapes, stores, content JSON, Firebase or `lib/terrain.ts`.
- Delete the old hub files.
- Push, merge, or commit to `main`.
- Remove or reduce a spec requirement without asking.

## 10. Approvals needed with `IMPLEMENTATION APPROVED`

| ID | Question | My recommendation |
|---|---|---|
| **G1** | Create `feature/wonderworld` from the current head (the foundation branch is not merged) and make local WIP commits only, including committing the three spec files first? Never push or merge. | Yes |
| **G2** | The audio service has no one-shot sound, so by D5 there is no chime. May I add a small public `ambient.chime()` method (about 12 lines) that plays one soft note only while ambient sound is already on, so it respects the mute setting? | Yes, small and safe. Without it, WonderWorld is silent on wake. |


## 11. Results (written at the end of the build stage)

All of T0 to T11 are built. Deviations from this plan, each reported in the gate report:
- The old `scenes/village` drafts were not repaired. `VillageScene` was rewritten, and only the placement idea was reused, in `villageLayout.ts`. The drafts stay excluded from the typecheck, unused.
- The enter flight navigates from one 1.1 s timer (not a 1.1 s flight plus a separate 1.6 s fallback), which is stronger: dropped frames cannot delay it.
- Real shadow maps are not used in the village (the foundation key light aims at the world origin, which suits a small clearing, not a 90-unit road). Soft contact shadows are used instead.
- Cast limits: high 4, medium 1 (not 2, which measured 92 draw calls on a phone against a budget of 90), low 1.
- `ChapterNav` shows the chapter name instead of dots below 768 px when a stage has more than 5 chapters, and `WorldStage` hides the chapter controls and dock when WebGL is missing. Both changes are additive.
- G2: no chime, as decided. Wake is silent.
