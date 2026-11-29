# Immersive Universe: Shared Foundation (Minimum), Design

**Version:** 2, Foundation-Minimum. **Status:** Draft, awaiting `SPECIFICATION APPROVED`.
Stack is pinned: three 0.169, @react-three/fiber 8.18, drei 9.122, @react-three/postprocessing 2.19.1, React 18, GSAP 3.15.1 (ScrollTrigger ships in the installed package). No new dependency.

## 1. Boundary: foundation versus WonderWorld

| Foundation (this spec) | WonderWorld (its own later spec) |
|---|---|
| `WorldStage`, scroll director, smoother, chapters, rail, camera hook | The village scene, cottages, lamps, signpost, terrain use |
| `AtmosphereRig`, effects | The village's atmosphere keys and palette |
| `ChapterNav`, `ActionDock`, skip link, live region | Which gateways exist, the dock's gateway list, captions |
| `Pickable` | The gateways, their glow and the enter flight |
| Cast selector, `CastActor`, walker | Where the cast walks, who lives in the square |
| Fredoka wiring, `SignText` | The gateway name signs, any dioramas |
| `PerfProbe`, capture script, harness | WonderWorld's test scenarios |
| Additive-data policy (text only) | The one optional "who lives in the square" field |

Existing drafts for the village (`scenes/village/*`) and the plant kit (`scenes/garden/plantKit.ts`) are not part of the foundation. They stay untouched, unwired and excluded from the typecheck.

## 2. Folder layout

```
src/three/world/
  chapters.ts   rail.ts   atmosphere.ts   damp.ts        pure logic (unit tested)
  geom.ts                                                procedural geometry helpers
  useScrollDirector.ts   ProgressSmoother.tsx   useRailCamera.ts
  AtmosphereRig.tsx   WorldEffects.tsx   WorldStage.tsx
  ChapterNav.tsx   ActionDock.tsx   Pickable.tsx   SignText.tsx
  PerfProbe.tsx   index.ts
src/three/cast/
  cast.ts   useCast.ts   walker.ts   CastActor.tsx
src/modules/dev/WorldKitHarness.tsx                      development-only
scripts/capture-world.mjs                                screenshots and metrics
```
Pure files import no React and no DOM. Not built now (deferred): `Asset.tsx`, `assetManifest.ts`.

## 3. Component responsibilities

| Unit | Responsibility | Today |
|---|---|---|
| `chapters.ts` | `Chapter`, `locate`, `chapterIndex`, `smootherstep`, `evenChapters`, `scrollTarget` | Missing, write |
| `rail.ts` | `RailKey`, `class Rail { sample(p, outPos, outLook): fov }` | Missing, write |
| `atmosphere.ts` | `AtmoKey`, `blendAtmo(keys, p, out)`, no allocation | New (logic now inside the draft rig) |
| `damp.ts` | `damp(cur, target, lambda, dt)` | New |
| `geom.ts` | `paint`, `flat`, `merge`, `xf`, `bladeGeometry` | Draft exists, review |
| `useScrollDirector` | ScrollTrigger to progress ref, index state, `goTo` | Missing, write |
| `ProgressSmoother` | Damp progress, exact in calm mode | Missing, write |
| `useRailCamera` | Rail, parallax, drift, override glide, portrait FOV | Missing, write |
| `AtmosphereRig` | Sky dome, stars, sun or moon, fog, lights | Draft exists, imports missing files, finish |
| `WorldEffects` | Bloom, vignette, tone mapping by tier | Missing, write |
| `WorldStage` | Sticky stage, track height, pause when hidden, HUD slot | Draft exists, imports missing files, finish |
| `ChapterNav` | Chapter controls and live region | Missing, write |
| `ActionDock` | Keyboard and screen-reader twin | Missing, write |
| `Pickable` | Cursor, click and hover id for 3D objects | New |
| `SignText` | Local-font 3D text, Latin-only filter | Draft exists, review |
| `PerfProbe` | `window.__hwPerf` fps, calls, triangles | Missing, write |
| `cast.ts`, `useCast` | Normalised cast with starter fallback | New |
| `walker.ts`, `CastActor` | Waypoint walking, species speeds, wave pauses | New |
| `WorldKitHarness` | Neutral reference scene | New, dev only |

`WorldStage` props (sketch):
```ts
{ testId, label, chapters: Chapter[], trackSvh: [desktop, mobile],
  scene: (ctx: SceneCtx) => ReactNode,       // inside the canvas
  hud?: (ctx: HudCtx) => ReactNode,          // plain DOM over the canvas
  fallback: ReactNode, camera?, background?, bloom? }
// SceneCtx = { progress, smooth, calm, quality, chapters, goTo }
// HudCtx   = { index, goTo, chapters, calm, webgl }
```
Context does not cross the R3F canvas boundary, so everything is passed as props.

## 4. Scroll-driven camera and atmosphere

```
page scroll -> ScrollTrigger -> progress (ref, raw)
                                  |-> index (state, midpoints only) -> HUD, Dock, live region
                                  '-> ProgressSmoother -> smooth (ref)
                                         |-> useRailCamera -> camera
                                         '-> AtmosphereRig -> sky, fog, lights
```
- **Track:** a `div` of `trackSvh` screen heights. The stage inside is `position: sticky` below the top bar (`--nav-h`). Scroll length sets how long the story takes.
- **ScrollTrigger:** `start` at the track top (sticky offset), `end` at the track bottom, `invalidateOnRefresh`. Refresh once after mount and again when fonts finish loading.
- **Smoother:** `smooth += (raw - smooth) * (1 - exp(-4.5 dt))`, `dt` capped at 50 ms. In calm mode `smooth = raw`.
- **Rail:** centripetal Catmull-Rom through keyframes, segment parameter eased with `smootherstep`, so speed is zero on every chapter. `sample` writes into caller-owned vectors.
- **Camera hook:** priority -1 so it runs before the scene. Parallax up to 0.9 units horizontally and 0.35 vertically, idle drift 0.22 and 0.10, both zero in calm mode. Portrait (aspect below 0.8) adds 12 degrees of field of view. An override pose blends in with `1 - exp(-speed dt)` and back out when cleared; in calm mode it applies instantly.
- **Atmosphere:** the same `smooth` value indexes the chapter keys. `blendAtmo` interpolates in place. The sky is a shader dome that follows the camera, stars are keyed `Points`, the sun or moon is a core plus two additive halos, and fog and lights are driven by the same blend.
- **Effects:** bloom (threshold 0.82, mip blur), vignette, ACES tone mapping. The `low` tier mounts no composer, and renderer tone mapping is off when the composer is on.
- **Pause:** an `IntersectionObserver` on the track pauses rendering at ratio 0.
- **No WebGL:** no track. The HUD still receives `index` and `goTo`, and the module renders its 2D alternative.

## 5. Interaction systems (minimum)

| System | Behaviour |
|---|---|
| `Pickable` | Sets the pointer cursor on hover, runs `onPick`, reports `onHover(id)`, stops propagation, resets the cursor on unmount |
| Dock link | Focus or hover on a dock item calls `onHighlight(id)`; the module maps it to an object glow |
| `goTo` | Same code path for the chapter buttons, the dock and scroll |
| Idle motion | Modules use the existing `homeMotion()` (0.4 in calm mode) |
| Deferred | Dragging, snapping, drawing, hold-to-warm |

## 6. Cast architecture (minimum)

```ts
interface CastMember { id: string; source: 'character' | 'family' | 'starter';
  name: string; species: Species; color: string; accent: string;
  costume: string; accessory: string; expression: Expression; animation: AnimationKind }
useCast(opts?: { limit?: number; prefer?: string[] }): CastMember[]
```
- **Order:** characters, then family members (a linked `characterId` borrows that character's look), then `STARTER_FRIENDS` if the result is empty.
- **Normalisation:** every missing field gets a default from `BLANK_CHARACTER`, so older saved data and partial records never break a scene. The result is memoised on the store arrays.
- **Walker (pure):** `stepWalker(state, plan, dt, speed)` returns position, heading and phase (`walk` or `pause`). Speeds: ghost 0.9, pumpkin 0.8, bat 1.1, cat 1.2, cloud 0.7, dragon 0.9 units per second. Heading turns with `damp`. Deterministic for a given start.
- **`CastActor`:** a wrapper group moves along the walker's output, adds a small bob and forward lean while walking, and renders the unchanged `CharacterModel` inside. It waves during pauses by passing `animation="wave"`.
- **Limits:** 6 / 4 / 2 animated actors by tier. Others, and any actor farther than 28 units from the camera, render still. The caller picks priority with `prefer`.
- **Deferred:** sculpting, hug, carry, sit, sleep, dance routines, family choreography.

## 7. Accessibility design

- **Twin rule:** every 3D action a module registers appears in the Action Dock as a real button or link. Each module's gate test counts Pickables against dock actions.
- **Dock:** a "Controls" button (`aria-expanded`, `aria-controls`) opens a scrollable, grouped panel. Focus and hover call `onHighlight(id)`.
- **Chapter controls:** previous and next, one button per chapter with `aria-current="step"`, and a `role="status"` live region. Buttons are 48 px tall. Dots are at least 32 px wide with 8 px spacing.
- **Skip link:** "Skip the 3D scene" first in the stage; it moves focus to the element after the track.
- **Canvas:** `role="img"` with a description. Hit meshes are never focusable.
- **Calm motion:** no parallax, drift or damping, instant `goTo` and overrides.
- **Text:** existing design-system colours (4.5:1 or better). 3D sign text always has an outline.
- **Touch:** in scroll scenes the canvas allows vertical page scroll (`touch-action: pan-y`). A module that captures touch must show a visible "Done" control.

## 8. Performance budgets (measured by `PerfProbe` on the harness, then on WonderWorld)

| Budget | Desktop | Mobile (emulated) |
|---|---|---|
| Draw calls per frame | at most 150 | at most 90 |
| Triangles per frame | at most 300k | at most 150k |
| Frame rate (real GPU) | at least 55 fps | at least 55 fps; 30 is the floor on the low tier |
| Pixel ratio cap | 1.5 | 1.25 medium, 1 low |
| Kit overhead alone (stage, atmosphere, effects) | at most 20 calls, 40k triangles | at most 12 calls, 25k triangles |
| Geometry count after 3 mount/unmount cycles | unchanged | unchanged |
| Extra network requests | 0 | 0 |

**Honest note:** the earlier village pilot measured up to 186k triangles on the mobile emulation, above 150k. A module that cannot stay inside the budget must lower terrain detail rather than exceed it silently. The mobile triangle budget needs your decision (D4).

## 9. Data and persistence

- The foundation stores nothing and changes no stored field. It reads `characters` and `families` through `useApp`.
- **Additive-field policy for later modules (recorded here, tests deferred):** new fields are optional with defaults; a `normalize*` function fills them on read; no existing field changes meaning; every field has a size cap (local storage is about 5 MB), and `firestore.rules` is updated in the same change; each module's gate tests that previous-version data still loads.
- `LocalRepository.getProgress` already merges stored progress over `emptyProgress()`, so a new optional progress field is safe. Collection items are returned as stored, so modules normalise them on read. The Firebase backend has **not** been inspected for the same defaults, which is deferred (D-R6).

## 10. Testing strategy

**Unit (Vitest, pure logic):** chapters (locate, nearest chapter, easing endpoints, scroll target), rail (passes through every keyframe, clamps, single keyframe), atmosphere blend (endpoints, midpoint), damping, cast normalisers and starter fallback, walker (reaches waypoints, loops, pauses, species speeds, heading), geometry helpers.

**Browser (real Chrome, real GPU, against the harness), desktop and mobile emulation:**
1. The stage renders (`data-fallback="false"`) with no console error and no external request.
2. Scrolling to chosen progress values changes the chapter and the camera pose, and returns exactly on scroll back.
3. `goTo` and the chapter controls work from the keyboard alone.
4. The dock lists every registered action, and focus reports its id.
5. Calm mode has no drift, no parallax and instant jumps.
6. `?nogl=1` shows the fallback and the chapter controls still work.
7. On the mobile viewport with touch, scrolling works and controls are at least 48 px tall.
8. Scrolling the stage away stops the frame count, and it resumes on return.
9. Three mount/unmount cycles leave the geometry count unchanged.
10. Desktop and mobile performance captured at five scroll points.

**Regression, at the end of every task:** typecheck, `npm test`, `npm run validate:content`, `npm run build` and the 56-step browser regression.

**Cannot be verified here:** real phones, screen-reader speech, and "feel". They are reported as limitations.

## 11. Risks and dependencies

| Risk | Impact | Mitigation |
|---|---|---|
| Draft files (`AtmosphereRig`, `WorldStage`, `SignText`, `geom`) were written fast and import files that are gone | Hidden defects | Review line by line, finish, then un-exclude them |
| Approval latency: six serial approvals before the deadline | Biggest schedule risk | Timeline in `tasks.md`; ask early; fallback is the baseline |
| Sticky and ScrollTrigger behave differently on real phones | Wrong progress on a real device | `svh` units, refresh after fonts, touch emulation, state the real-device gap |
| Mobile triangle budget exceeded | Frame drops | Budget decision D4, lower terrain detail on medium and low tiers |
| Text library fetching fallback fonts from a CDN | Offline failure | Local font, Latin-only filter, zero-requests test |
| Slow regression runs (about 4 minutes each) | Limited number of runs | Run it at task boundaries, not on every edit |
| Shell output is sometimes dropped, accidental reverts | Lost time | Results written to log files, work on a branch |
| Site-wide font change shifts layouts | Visual regressions | Check at 1024, 1280 and 1440 px |

**Dependencies:** none new. Needs `useApp`, `useSettings`, `SceneCanvas`, `lib/device.ts`, `CharacterModel` and `characters.ts`.

## 12. Existing files proposed for modification

| File | Change | Risk |
|---|---|---|
| `src/index.css` | Fredoka `@font-face`, `--font-display`, `.world-stage`, `.world-hud-bottom`, `.glass-dark`, `--nav-h` and `--tabs-h` | Low. The font change is visible site-wide (D2) |
| `index.html` | Preload the Fredoka bold font | Low |
| `src/lib/i18n.ts` | Add `world.*` strings | Low |
| `src/App.tsx` | Lazy, development-only `/dev/world-kit` route | Low. Absent from the production bundle |
| `tsconfig.json`, `vitest.config.ts` | Remove exclusions for finished foundation files. Keep the village exclusion | Low |
| `scripts/e2e-smoke.mjs` or a new script | Foundation browser steps (see F-T10) | Low |
| `.kiro/steering/architecture.md`, `design-system.md`, `coding-standards.md` | Mention the new folders, fix the font statement, add the regression to the finish checks | None |
| `package.json` | **No change** | |

**Not modified:** `CharacterModel.tsx` (changed from version 1), `Hub.tsx`, every module page, `SceneCanvas.tsx`, `props.tsx`, the stores, repository, `types.ts`, content files, and everything in `home/`.

## 13. What WonderWorld needs from the foundation (dependencies)

| WonderWorld need | Foundation provides |
|---|---|
| Walk the village by scrolling | Stage, scroll director, smoother, rail |
| Night sky that shifts toward each gateway's colour | Atmosphere keys and rig |
| Glowing lanterns and gateways | Effects (bloom) |
| Enter flight through a gateway | Camera override |
| Seven touchable gateways with a keyboard twin | `Pickable`, Action Dock |
| Chapter-by-chapter navigation | Chapter controls and live region |
| Gateway name signs | Fredoka and `SignText` |
| Your friends strolling the village | Cast selector, `CastActor` |
| Real performance numbers for its gate | `PerfProbe`, capture script |
| Everything else (village, gateways, captions, signpost, test changes) | **WonderWorld's own unit** |

## 14. Decisions needing your approval

- **D1.** Build on the existing drafts (review and finish them) rather than restart. *Recommended yes.*
- **D2.** Switch the site-wide heading and button font to Fredoka.
- **D3.** Keep a **minimal** development harness (about 1 hour). My earlier assessment listed the harness as deferrable, but the foundation is its own unit with its own completion gate, so it needs something to show and test. *Recommended yes.*
- **D4.** Mobile triangle budget of 150k.
- **D5.** Leave the `homeMotion` versus `motionScale` calm-strength difference for later.
- **Resolved by you:** a separate Git branch is used, and nothing is committed, merged or pushed without your explicit permission (F-R40).
