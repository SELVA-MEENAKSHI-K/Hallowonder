# HappyHaunts (Revised): Technical Design

**Status:** Specification approved. This design document is the technical companion to `requirements.md`. The implementation plan (tasks, order, checks, schedule) is a separate document, presented after this and awaiting `IMPLEMENTATION APPROVED`.
**Supersedes:** the Hatching Hollow design document. That content is preserved in git history; the Hatching Hollow implementation itself is preserved on disk per `requirements.md` section 7.

## 1. Reuse map

| Need | Reused | New |
|---|---|---|
| Scene mounting, error boundary, 2D fallback, device tiering | `SceneCanvas`, `useQuality` | none |
| Camera glide between areas when not using the cinematic director, atmosphere blending, pause when hidden, probe, Controls dock, live region | Foundation `src/three/world/*` (the stations driver built for Hatching Hollow, `driver="steps"`, is available but the festival's primary camera is the new `FestivalCameraDirector`, not this driver — see section 3) | `FestivalCameraDirector` |
| Moonlit/night scenery primitives (seeded random, instancing patterns, glow sprites) | `src/three/kit/*` conventions, where directly applicable | Festival-specific world builders (castle, towers, stage, dance floor, bandstand, garden, finale rings), ported from `happyhaunts-source/src/world/*` and `src/scenes/*` |
| Creature rendering | — (deliberately not `CharacterModel`, per D1) | `src/three/FestivalCreature.tsx`, ported from `happyhaunts-source/src/creatures/Creature.jsx` |
| Ambient ON/OFF setting | `useSettings().sound` | A dedicated synthesis engine that respects it |
| Text in 3D / announcements | `SignText`, ARIA live region pattern already used by the glade | Lyrics live-region text |
| Reduced motion | `useMotionOK()` | Explicit per-effect audit (beams, floor cycles, camera swing) |

## 2. Folder layout

```
src/modules/happyhaunts/
  HappyHaunts.tsx                      route component (new, the live festival)
  HappyHaunts.legacy.tsx               preserved: the original form/cards page (D5)
  HappyHaunts.glade.tsx                preserved: the Hatching Hollow glade entry point (D5, inert)
  glade/ hatch/ sculpt/ wardrobe/ dance/   preserved: Hatching Hollow's supporting folders (D5, inert, unimported by the live route)
  festival/
    FestivalScene.module.tsx           top-level scene composition for the five areas (name chosen to avoid clashing with the existing src/three/scenes/FestivalScene.tsx, which is WonderFest's unrelated scene)
    areas/
      ArrivalPlaza.tsx   DanceParty.tsx   SingingShow.tsx   MusicGarden.tsx   GrandFinale.tsx
    world/
      Sky.tsx  Ground.tsx  Paths.tsx  Flora.tsx  Castle.tsx  Lanterns.tsx  Flyers.tsx   (ported from happyhaunts-source/src/world/World.jsx, split into named files per one-exported-component-per-file)
      Props.tsx                        jack-o'-lantern, bulb strings, catenary helper (ported from world/Props.jsx)
      Effects.tsx                      halo, fireworks, floating notes, stage beams (ported from world/Effects.jsx)
    layout.ts                          pure: area positions/rotations/radii (ported from world/layout.js), no React or three.js
    store.ts                           module-local zustand v5 store: area, tour, muted, ended, run (ephemeral UI state only, never the global useApp)
    FestivalCameraDirector.tsx         ported from CameraDirector.jsx, adapted to SceneCanvas/useMotionOK
    HUD/
      FestivalHUD.tsx  NavDock.tsx  LyricsPanel.tsx  TourControls.tsx   (Tailwind + Fredoka + i18n, no source CSS)
src/three/
  FestivalCreature.tsx                 new, separate rig (D1), ported from creatures/Creature.jsx
src/services/audio/
  festivalEngine.ts                    the synthesis engine (ported from audio/engine.js), a class exposing init/play/beat/kick/mouth/gardenNote/chirp/boom
  festivalSongs.ts                     song/lyric data (ported from audio/songs.js)
scripts/e2e-happyhaunts-festival.mjs   new dedicated suite (old scripts/e2e-happyhaunts.mjs is preserved untouched; it still exercises HappyHaunts.glade.tsx if that version is ever made live again)
```
One exported component per file, PascalCase file names, camelCase helpers, per coding standards. Pure logic (`layout.ts`, parts of the audio engine's math) has unit tests; it has no React or three.js dependency where practical.

## 3. The camera: a second, additive pattern

The existing `driver="steps"` addition to `WorldStage` (built for Hatching Hollow) is **not reused as the festival's primary camera**, because the source's `CameraDirector` does something structurally different from a step/rail glide: per-area scripted multi-shot sequences that rotate on a bar count, cross-faded with an eased arc, *plus* live pointer-drag-orbit and pinch-zoom layered on top, independent of any scroll or step progress value. Forcing this into the `driver` abstraction would either weaken the director's behavior or complicate `WorldStage`'s contract for every future consumer.

Instead, `FestivalCameraDirector` is a self-contained component rendered inside the festival scene's own `<Canvas>` tree (mounted via `SceneCanvas`, same wrapping every other module uses), taking direct control of `useThree().camera` via `useFrame`, exactly as the source does — but with these adaptations:
- `reduced` (reduced-motion) comes from `useMotionOK()`, not a local `matchMedia` call.
- The component respects `SceneCanvas`'s pause-when-hidden (`paused` prop threaded through, same pattern `Welcome.tsx`'s landing scene already uses) — no camera animation runs or accumulates time while off-screen.
- Pointer-drag-orbit and pinch-zoom are preserved (`pointerdown`/`pointermove`/`wheel` on `gl.domElement`), since dragging-to-look is a named preserved feature.
- The per-area shot lists (`SHOTS` in the source) and the finale's multi-stage bar-driven flight (`desired()`'s `finale` branch) are ported as-is, in spirit, with position/target math unchanged — this is the piece most directly responsible for the "cinematic" feel D3's sibling instruction (preserve the original creative identity) is protecting.

## 4. The creature rig (new, separate — D1)

`FestivalCreature.tsx` ports `creatures/Creature.jsx` in full:
- 7 species (`pumpkin`, `ghost`, `cat`, `bat`, `sprout`, `mummy`, `puff`), each with its own `Body` geometry branch, same shapes/proportions as source.
- 9 named poses (`bounce`, `wave`, `spin`, `clap`, `jump`, `sway`, `point`, `shimmy`, `cheer`) as a pure `pose(move, beat, seed) -> numbers` function, unit-testable independent of React/three.
- Role-based behavior (`dancer`, `singer`, `drummer`, `player`, `choir`) driving which pose channel is active and, for singers, mouth shape from the audio engine's `mouth(part)` return.
- Click-to-chirp interaction (`onClick`, poke/hop response, floating note emission) ported as-is — this satisfies E5's "tap a creature to twirl it."
- Blink timing, wing-flap (bat), float offset (ghost/bat) ported as-is.

This file has **zero import relationship** with `CharacterModel.tsx`. No shared geometry cache, no shared material cache, no shared prop types. This is the structural guarantee behind D1 and P4.

## 5. The audio engine (new capability — D3)

`src/services/audio/festivalEngine.ts` ports `audio/engine.js`'s `Engine` class in full: a 25ms-interval step scheduler, a `beat()`/`kick()` clock derived from `AudioContext.currentTime`, drum/bass/lead instrument synthesis via `OscillatorNode`/`BiquadFilterNode` chains, a convolution reverb built from generated noise (no sample file), and the vocal engine (`sing()`, formant bandpass filtering per vowel, `vocalNotes()` mapping lyric syllables to sung notes per choir part, `mouth(part)` returning live mouth-openness for rig lip-sync).

Adaptations from the source:
- `init()` only ever runs after a user gesture (already the source's behavior — `AudioContext` requires one — but explicitly wired to the same gesture that currently starts `useAmbient`, so sound behavior is consistent app-wide).
- A module-level singleton is avoided in favor of one engine instance per mounted festival scene, torn down on unmount (the source's `export const audio = new Engine()` singleton pattern is adapted since our app is a long-lived SPA with route-level mount/unmount, unlike the source's single-page app that never unmounts this).
- `setMuted()` is wired to `useSettings().sound` so the existing global sound toggle controls this engine too, rather than introducing a second, independent mute control that could contradict it. The source's own in-HUD mute button becomes a local "mute just the festival" control layered on top, consistent with A5.
- No sample/asset files anywhere — confirmed zero new static assets, consistent with P10/S6.

`festivalSongs.ts` ports `audio/songs.js`'s chord/melody/lyric data verbatim (it's content data, not logic): the five songs (`arrival`, `festival`, `dance`, `singing`, `finale`) and the `LYRICS` array feeding both the sung audio and the `LyricsPanel` karaoke display.

## 6. The five areas

Each area is a ported, adapted version of the corresponding `happyhaunts-source/src/scenes/*.jsx` file, rendered as a named component under `festival/areas/`, visible/hidden by a `visible` group toggle exactly as the source does (`<group visible={!finale}>`), not mounted/unmounted, so re-entering an area doesn't restart its internal animation state unexpectedly — matching the source's existing behavior.

| Component | Ported from | Notes |
|---|---|---|
| `ArrivalPlaza.tsx` | `scenes/Festival.jsx` | Band, crowd, speaker towers, fireworks trigger logic |
| `DanceParty.tsx` | `scenes/DanceParty.jsx` | Reactive floor (`Instances`/`InstancedMesh` click handler for the ripple), disco pumpkin, `MeshReflectorMaterial` gated to `quality !== 'low'` |
| `SingingShow.tsx` | `scenes/SingingShow.jsx` | Four-part choir, spotlight opacity driven by `audio.mouth(part)` |
| `MusicGarden.tsx` | `scenes/Garden.jsx` | Nine instruments, keyboard A–L handler, pentatonic scale so any tap order sounds pleasant |
| `GrandFinale.tsx` | `scenes/Finale.jsx` | Three-ring choreography, bar-gated fireworks including the heart-shaped burst, "Celebrate again" reset via the module store's `run` counter |

World dressing (`Sky`, `Ground`, `Paths`, `Flora`, `Castle`, `Lanterns`, `Flyers`) is ported from `world/World.jsx`, split into one component per file. `Props.tsx` and `Effects.tsx` carry the shared jack-o'-lantern/bulb-string/halo/fireworks/beam primitives used across multiple areas, matching the source's own reuse pattern.

## 7. State (module-local, not global)

`festival/store.ts` is a small zustand v5 store, **scoped to this module** (imported only from `festival/*`, never from `useApp` or any other module):
```ts
interface FestivalState {
  started: boolean; area: AreaId; tour: boolean; muted: boolean; ended: boolean; run: number;
  enter(tour?: boolean): void;
  go(area: AreaId, keepTour?: boolean): void;
  startTour(): void; stopTour(): void;
  toggleMute(): void;
  setEnded(v: boolean): void;
  tickTour(): void;
}
```
This is a direct, typed port of the source's `store.js`, with `toggleMute` wired to also call `useSettings().setSound` (section 5) so the two mute concepts stay consistent rather than diverging. **No field here is persisted** — confirmed ephemeral, consistent with D2 removing any save path from this module.

## 8. No-WebGL fallback (A4, named reduction)

`Workshop2D`-style full parity (built for Hatching Hollow) is **not** attempted for the festival — a concert experience has no meaningful form-based equivalent. The fallback is a `SceneFallback`-style static/lightly-animated 2D scene (emoji-based, consistent with other modules' existing fallbacks, e.g. the landing page's `SceneFallback`), with the lyrics/live-region text still available since that's plain DOM, not WebGL-dependent. This is reported as an explicit, intentional reduction from the prior spec's 2D-parity bar, not a silent gap.

## 9. Rendering and performance budget plan

| Area | Draw calls (estimate, desktop) | Notes |
|---|---|---|
| Arrival Plaza | ~45–60 | Band (5–6 creatures), 8-strong dancing crowd, 2 speakers, bulb strings (instanced), beams (instanced-friendly via shared geometry) |
| Dance Party | ~35–50 | 121-tile instanced floor (1 draw call for the grid plus 1 for the optional reflector), disco pumpkin + 70-dot instanced sparkle ring, 10 ring dancers + 2 leads |
| Singing Show | ~30–40 | 4 choir singers, 5 backing/audience creatures, curtain geometry, bandstand shell arcs |
| Music Garden | ~25–35 | 9 instruments, 5 idle dancer creatures, 3 willow trees (each with ~7 foliage blobs + 18 hanging strands, partially instanced) |
| Grand Finale | ~50–70 | Highest cost: 26 crew creatures across 3 rings, a 150-point instanced hand-link ring, 11 jack-o'-lanterns, fireworks points buffer (1 draw call, GPU-bound by particle count not calls) |

Every area not currently active is hidden via the `visible` toggle (PF2), so the real per-frame cost is dominated by whichever single area is showing plus the always-mounted camera director, audio engine (CPU, not GPU), and the fireworks/notes point-buffers (which persist across areas since fireworks can fire from Festival and Finale). `Bloom`/`Vignette` (conflict #9) adds one additional full-screen composite pass, measured separately and disabled at `quality === 'low'` per PF4. Device-tiering (`low` prop threaded through, mirroring the source's own `mobile`-detected `low` state but driven by `useQuality()` instead of a local `matchMedia` check) reduces instance counts (lanterns 100→50, sparkles 420→180/200→80, Dance Party reflector off, multisampling off) exactly as the source already does internally — this logic ports directly.

## 10. Tests

- **Unit (pure):** `layout.ts` (area positions), the `pose()` function (finite output for all 9 moves × all phases × all 7 species, no NaN/undefined), the audio engine's pure helpers where separable from `AudioContext` (e.g. `vowelOf`, `vocalNotes()` note-mapping, `midi()`/`chord()` parsing in `festivalSongs.ts`), the module store's pure transitions (`go`, `tickTour`'s area-advance logic).
- **Browser (`scripts/e2e-happyhaunts-festival.mjs`, new, separate from the preserved `e2e-happyhaunts.mjs`):** render and area-switch via the nav dock; keyboard equivalents for area switch, mute, tour start/stop, and instrument play (A–L); auto-tour advances through all five areas and can be stopped at any point, restoring manual control; tap-to-twirl on a creature in Festival and Dance Party; floor-tile tap ripple in Dance Party; lyrics panel updates during Singing Show and Finale; Grand Finale reaches its ending state and "Celebrate again" resets it; calm mode (reduced motion) audit — no flashing faster than 3/sec, camera swings reduced; no-WebGL fallback renders with live-region text present; mute truly silences (checked via a flag/spy on the engine, not actual audio assertion); contrast and focus-ring checks on the HUD; regression — WonderWorld 18/18 and Foundation 31/31 unaffected; `tsc`, `vitest`, `validate:content`, `build` all green.
- The existing `e2e-happyhaunts.mjs` (Hatching Hollow) and `e2e-smoke.mjs`'s two HappyHaunts steps are **not deleted**, but since the live route no longer hosts a character-creation form, the smoke suite's two HappyHaunts steps need a decision in the implementation plan: either repoint them at the new festival's nav/tour/twirl interactions (parallel to how D1 of the original spec rewrote them for the glade), or retire them with a documented reason (no creation form exists to drive). This will be proposed explicitly in the implementation plan, not decided silently here.

## 11. Risks (design-level, see requirements.md section 9 for the full risk register)

| Risk | Mitigation |
|---|---|
| Two unrelated things both named "Festival" (WonderFest's existing `FestivalScene.tsx` vs. this module's new Arrival Plaza area) | Naming: the new file is `festival/FestivalScene.module.tsx` and `festival/areas/ArrivalPlaza.tsx` (not `Festival.tsx`), specifically to avoid import collisions and reviewer confusion with the pre-existing, unrelated `src/three/scenes/FestivalScene.tsx` used by WonderFest. |
| Audio engine instance lifecycle in a route-mounted SPA vs. the source's never-unmounted single-page app | One engine instance per mount, explicit teardown (`AudioContext.close()` or suspend) on unmount, tested via a mount/unmount cycle browser check (mirroring the existing "leak over three mounts" pattern already used for the glade). |
| `EffectComposer` performance cost, first use in this codebase | Measured in isolation before being accepted into the per-area budget table (section 9); disabled at `low` tier by default. |
| Vocal synthesis correctness/testability | Primarily verified by manual listening and a visual lip-sync/lyric-highlight check rather than automated audio-waveform assertions (consistent with how the project already handles hard-to-automate interactions, e.g. the documented H4 drag-test limitation) — flagged honestly, not hidden, if automated coverage ends up thin here. |
