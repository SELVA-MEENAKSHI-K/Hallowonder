# Immersive Universe: Shared Foundation (Minimum), Requirements

**Version:** 2, Foundation-Minimum. Replaces version 1 (43 requirements).
**Status:** Draft, awaiting `SPECIFICATION APPROVED`. The scope decision (Option A) is not a specification approval.
**Scope:** the smallest shared foundation that a polished WonderWorld genuinely needs. WonderWorld is a separate unit with its own specification, plan and approvals. The other seven modules are not planned here.

## 1. Purpose

Give WonderWorld, and every later module, one reliable base for scroll-driven 3D worlds with a keyboard route through everything, without giving any two modules the same experience. The foundation provides systems only. It contains no module scenery, stories or creative mechanics.

## 2. Scope

| In the minimum foundation | Deferred (kept in the long-term architecture, built by the unit that first needs it) |
|---|---|
| Scroll story stage, chapters, camera rail, atmosphere, effects | GLB asset slot and manifest (`Asset`, `assetManifest`) |
| Chapter controls, Action Dock, `Pickable`, skip link, live region | `gait` option on `CharacterModel` |
| Cast selector and a walk-and-wave actor | Rig v2: shape sculpting, hug, carry, sit, sleep, dance routines |
| Local Fredoka font and 3D sign text | Family choreography, story-beat engine |
| Performance probe and capture script | Dragging, snapping, surface drawing, hold-to-warm |
| A small development harness (not shipped) | Context-loss recovery suite, full leak suite |
| Additive-data policy (written, not yet enforced by tests) | Data-policy test and the Firebase defaults check |
|  | Tamil review, real-phone testing, automated accessibility scanner |

**Excluded from the foundation:** the village, gateways, dioramas, cottages and signpost (WonderWorld) and the plant kit (Memory Garden). Their existing draft files stay untouched, unwired and excluded from the typecheck.

## 3. Glossary

- **Stage:** a sticky full-height canvas inside a tall scroll track.
- **Chapter:** one named stop in a scroll story (`id`, `label`, `at` from 0 to 1).
- **Rail:** the camera path through chapter keyframes.
- **Atmosphere key:** the sky, fog and light state at one chapter.
- **Action Dock:** the keyboard and screen-reader list of everything that can be done in the 3D scene.
- **Cast:** the explorer's characters and family members, normalised for use in any scene.
- **Calm motion:** the existing setting `useSettings.calmMotion`, also set by the operating system's reduced-motion preference.
- **Tier:** `high`, `medium` or `low` quality from `lib/device.ts`.

## 4. Requirements (EARS notation; "the kit" means the foundation)

### 4.1 Scroll story stage
- **F-R1** WHEN a module mounts a stage and WebGL is available, the kit SHALL render exactly one canvas, sticky and full height below the top bar, inside a scroll track whose height is set in screen heights separately for desktop and mobile.
- **F-R2** The kit SHALL expose scroll progress (0 to 1) as a ref that scene code reads in the render loop. Scrolling SHALL NOT re-render React on every scroll event.
- **F-R3** The kit SHALL expose the nearest chapter index as React state that changes only when progress crosses the midpoint between two chapters.
- **F-R4** WHEN `goTo(i)` is called, the kit SHALL scroll the page to chapter *i*, smoothly, or instantly with calm motion.
- **F-R5** WHERE WebGL is unavailable, the kit SHALL render no scroll track and SHALL still switch chapters through the chapter controls, so the module can show its 2D alternative.
- **F-R6** WHEN the stage is fully scrolled out of view, the kit SHALL stop rendering, and SHALL resume when it returns.

### 4.2 Camera
- **F-R7** The kit SHALL move the camera along a smooth path that passes exactly through each chapter's keyframe (position, look-at target, optional field of view) and comes to rest on it.
- **F-R8** WHEN a module sets an override pose, the camera SHALL glide to it, and SHALL return to the rail when the override is cleared.
- **F-R9** WHERE calm motion is off, the kit SHALL add gentle mouse parallax and slow idle drift. WHERE calm motion is on, it SHALL add neither, SHALL apply no damping to progress, and SHALL apply overrides instantly.
- **F-R10** WHERE the viewport is portrait, the kit SHALL widen the field of view so the scene still fits.
- **F-R11** The camera SHALL never shake or cut. Its speed SHALL never exceed what the rail defines.

### 4.3 Atmosphere
- **F-R12** The kit SHALL blend sky, stars, sun or moon, fog, and the hemisphere and key lights between chapter keys by scroll progress, never faster than the rail spacing allows.
- **F-R13** The sky and stars SHALL follow the camera, so they never come closer.
- **F-R14** WHERE the tier is `high` or `medium`, the kit SHALL apply bloom, vignette and filmic tone mapping. WHERE the tier is `low`, it SHALL mount no post-processing composer.
- **F-R15** Nothing the kit renders SHALL flash faster than 3 times per second. Glow pulses SHALL be no faster than 1 Hz.

### 4.4 Accessibility
- **F-R16** The kit SHALL provide an Action Dock in which every 3D action a module registers is a real button or link with an accessible name, operable by keyboard.
- **F-R17** WHEN an Action Dock item gains focus or hover, the kit SHALL report its id so the module can highlight the matching 3D object.
- **F-R18** The chapter controls (previous, next, one per chapter) SHALL be keyboard operable with a visible focus ring, and SHALL announce the new chapter through a polite live region.
- **F-R19** The kit SHALL provide a "skip the 3D scene" link that moves focus past the stage.
- **F-R20** The canvas SHALL have `role="img"` and a descriptive label. Keyboard focus SHALL never enter or get trapped in the canvas.
- **F-R21** Controls the kit renders SHALL be at least 48 px tall. Chapter dots SHALL be at least 32 px wide with at least 8 px spacing.
- **F-R22** Text the kit renders SHALL have a contrast ratio of at least 4.5:1.
- **F-R23** WHERE calm motion is on, no automatic camera flight, parallax or idle drift SHALL run.

### 4.5 Cast (minimum)
- **F-R24** The kit SHALL provide a cast selector that returns the explorer's characters and family members (a linked `characterId` borrows that character's look), each normalised with defaults for any missing field. WHERE the explorer has none, it SHALL return the existing starter friends, so a scene is never empty.
- **F-R25** The kit SHALL provide an actor that walks along a list of waypoints at a speed set by species, faces its direction of travel, pauses to idle or wave, and loops. The walking lean and bob SHALL be applied by the actor's own wrapper.
- **F-R26** The kit SHALL limit fully animated actors by tier (high 6, medium 4, low 2), and SHALL render actors beyond the limit, or farther than 28 units from the camera, still.
- **F-R27** The foundation SHALL NOT modify `CharacterModel`. Every existing use SHALL behave exactly as before.

### 4.6 Typography and 3D text
- **F-R28** The kit SHALL serve Fredoka from local files and SHALL make no request to any font CDN.
- **F-R29** 3D sign text SHALL be limited to Basic Latin and Latin-1 characters and SHALL use the local font, so the text library never fetches a fallback font.

### 4.7 Performance
- **F-R30** The kit SHALL stay within the budgets in the design for the reference harness on each tier.
- **F-R31** Kit code that runs every frame SHALL allocate no objects.
- **F-R32** The performance probe SHALL run only with `?debug=1` or the test flag, and SHALL cost nothing otherwise.
- **F-R33** Three mount and unmount cycles of the harness SHALL leave the renderer's geometry and texture counts at their starting values.

### 4.8 Data
- **F-R34** The foundation SHALL add no stored field and SHALL change no existing stored field.
- **F-R35** The design SHALL record the additive-field policy that later modules follow.

### 4.9 Quality, safety and process
- **F-R36** All user-visible text the kit adds SHALL go through `src/lib/i18n.ts`. English SHALL be complete and Tamil MAY be partial.
- **F-R37** The kit SHALL contain no horror, scores, timers or public sharing.
- **F-R38** Existing functionality SHALL be preserved. Typecheck, unit tests, content validation, the production build and the 56-step browser regression SHALL stay green at every task boundary.
- **F-R39** The kit SHALL use only the pinned stack (three 0.169, @react-three/fiber 8.18, drei 9.122, postprocessing 2.19.1, React 18, GSAP 3.15) and SHALL add no dependency.
- **F-R40** The foundation SHALL be delivered only through the three-stage process in `.kiro/steering/module-workflow.md`. Work SHALL happen on a separate Git branch, and the agent SHALL NOT commit, merge or push without the owner's explicit permission.

### 4.10 Development harness
- **F-R41** The kit SHALL include a small development-only route, `/dev/world-kit`, that exercises the stage with a neutral four-chapter scene. It SHALL be absent from the production bundle.

## 5. Deferred requirements (kept so the long-term architecture is preserved)

| Deferred | Original intent | First needed by |
|---|---|---|
| D-R1 GLB-ready asset slot, empty manifest, no CDN decoder | Swap any procedural prop for an authored model later | Any module with authored art |
| D-R2 `gait` option on `CharacterModel` | Shared walking lean in every scene | HappyHaunts (rig v2) |
| D-R3 Rig v2 (sculpt, hug, carry, sit, sleep, dance routines) | Living characters | HappyHaunts, PumpkinFamilies |
| D-R4 Story-beat engine | Deterministic, safe staged stories | PumpkinFamilies, Dreamland |
| D-R5 Dragging, snapping, drawing, hold-to-warm | Direct creation | Imagination Studio, Memory Garden |
| D-R6 Data-policy test and Firebase defaults check | Old saved data keeps loading | First module that adds a stored field |
| D-R7 Context-loss recovery and full leak suite | Robustness | Before any public release |
| D-R8 Real-device, screen-reader and scanner testing | Assurance beyond emulation | Before any public release |

## 6. Acceptance summary

The foundation passes when:
1. every unit test for its pure logic passes;
2. the harness browser tests pass on desktop and mobile emulation on the real GPU;
3. measured budgets are met, or any miss is reported with the number;
4. the existing regression is unchanged;
5. you give `FINAL COMPLETION APPROVED`.
