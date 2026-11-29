# WonderWorld: Technical Design

**Status:** Part of the specification stage. The implementation plan (tasks, order, per-task checks) comes after `SPECIFICATION APPROVED`.

## 1. Reuse map

| Need | Reused from | New work |
|---|---|---|
| Scroll story, camera rail, atmosphere, effects, chapter controls, dock, live region, pause, probe | Foundation `src/three/world/*` (unchanged API; only additions) | Chapter data, rail keys, atmosphere keys |
| Real shadows | `WorldStage shadows` and `AtmosphereRig shadows` (added during the harness review) | none |
| Touching 3D objects | `Pickable`, `ActionDock` | Wake and enter wiring |
| Friends in the village | `useCast`, `CastActor`, `walker` | Walk plans around the square |
| Text in 3D | `SignText` (local Fredoka) | Plaques and the signpost |
| Soft shadows, glow texture, fireflies, trees, lamps, mushrooms, flowers, terrain from a height function, seeded random, `jitter` | `src/modules/dev/harnessBuilders.ts` and `HarnessScenery.tsx`, extracted to `src/three/kit` (D2) | Village-specific parameters |
| Path and terrain height | `src/lib/terrain.ts` (`pathX`, `terrainHeight`), already used by the landing scene | none |
| Placement | Village draft `src/three/scenes/village/layout.ts` (95 lines, pure, seeded): gate poses, cottages, trees, pumpkins, lamps, rail keys | Review, adapt, unit-test, then lift the tsconfig exclusion |
| Carried-over props | `Cloud`, `FloatingIsland`, `Butterfly`, `Lantern`, `CharacterModel` from `src/three` | none |
| Existing page sections | `Hub.tsx` DOM below the scene | Moved intact into the new page |

## 2. Files

```
src/three/kit/                      shared (extracted, reused by later modules)
  builders.ts  glowTexture.ts  Fireflies.tsx  SoftShadows.tsx  terrain.ts
src/modules/wonderworld/
  Hub.tsx                           route component, same default export and path
  village/
    VillageScene.tsx                composes terrain, dressing, landmarks, cast, sky props
    villageLayout.ts                pure placement and rail keys (from the draft)
    villageAtmosphere.ts            eight atmosphere keys
    dressing.ts                     path, fences, cottages, trees, lamps, pumpkins (merged geometry)
    gateways/                       one builder per landmark, plus Landmark.tsx (wake animation host)
      ghostHouse.ts  pumpkinCottage.ts  globeTower.ts  carnivalTent.ts  artStudio.ts  gardenArch.ts  festivalStage.ts
    gatewayData.ts                  pure: ids, chapter index, colours, plaque text from store counts
    useEnterFlight.ts               camera override, 1.1 s flight, navigation, 1.6 s fallback, calm fade
    JourneyHud.tsx                  chapter card: emoji, name, blurb, plaque text, "Open" button
  sections/                         the existing DOM sections, moved intact
    StatsSection.tsx  FeaturedSection.tsx  DoorwaysSection.tsx  BadgesSection.tsx
scripts/e2e-wonderworld.mjs         new browser tests
```
One exported component per file, PascalCase components, camelCase helpers, as in the coding standards.

## 3. Rendering budget plan

| Part | Draw calls | Notes |
|---|---|---|
| Terrain | 1 | Vertex-coloured, 96 segments (68 on medium and low) |
| Dressing (path, fences, cottages, trees, lamps, pumpkins, flowers) | 1 solid + 1 glowing | Merged, flat-shaded |
| Soft shadows | 1 | One instanced mesh |
| Seven landmarks | 2 to 3 each, about 18 total | Solid, glowing, plus one animated part where needed |
| Sky props (clouds, islands, butterflies) | 4 to 6 | Reuse existing, instanced where possible |
| Fireflies | 1 | Points |
| Probe, atmosphere, effects | about 20 | As measured in the foundation |
| Cast | about 20 per actor | The cost to watch |

Expected: about 60 calls plus the cast on desktop, so 4 actors is about 140. That is inside 150 but tight, so the cast count is one constant and I measure before presenting. Mobile is 1 to 2 actors.

## 4. Wake and enter

State is one `awake` id in `VillageScene` (a single source for hover, focus, dock highlight and arrival). `Landmark.tsx` receives `awake` and runs the landmark's own animation through a damped 0..1 value, so wake and sleep are smooth. `useEnterFlight(path)`:
1. Sets the rail camera override to a pose in the doorway (the foundation already supports override glide).
2. After 1.1 s calls `navigate(path)`. A 1.6 s timer navigates regardless, and is cleared on unmount.
3. Calm mode: no override, a 150 ms CSS fade, then navigate.
The primary "Open" button, the dock item, the 3D click and the keyboard call the same function.

## 5. No-WebGL and loading

`WorldStage` already renders the fallback node when WebGL is missing. The fallback is a message plus the doorway cards at the top, and the other sections below. The village chunk is lazy (`React.lazy`) so the landing page does not pay for it, and a lightweight first-frame sky gradient shows while it loads.

## 6. Unit and browser tests

**Unit (pure):** `villageLayout` (seven gate poses ordered, no overlaps, all clear of the path, rail keys finite and increasing), `gatewayData` (plaque text for 0, 1, many; no negative wording), flight timing (finishes, fallback fires once).
**Browser (`e2e-wonderworld.mjs`):** render and fallback attribute; 8 camera poses; 7 Pickables equal 7 dock actions; wake by hover, focus and arrival; enter all seven by click, button and keyboard; calm mode has no flight; no-WebGL shows 7 links; mobile layout and 48 px; seeded data shows in plaques and cast; data unchanged afterwards; console errors and external requests zero; probe numbers at 8 chapters on both viewports.

## 7. Known technical risks

- Procedural landmarks can look primitive. Mitigation: a shared "trim" helper (roof edges, window frames, door arches, lantern bulbs) used by all seven, so each gets detail cheaply.
- Camera and sticky layout interplay with the existing top bar and bottom tabs on mobile. Already solved in the foundation; verified again on this page.
- Draft files in `scenes/village` have not been compiled since they were excluded. Expect type fixes.
