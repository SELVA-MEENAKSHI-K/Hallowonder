# HappyHaunts: Technical Design

**Status:** Part of the specification stage. The implementation plan (tasks, order, checks, schedule) comes only after `SPECIFICATION APPROVED`.

## 1. Reuse map

| Need | Reused | New |
|---|---|---|
| Camera moves, atmosphere blending, bloom, pause when hidden, probe, Controls dock, live region | Foundation `src/three/world/*` | A stations driver for the stage (see 2) |
| Touching 3D objects with keyboard twins | `Pickable`, `ActionDock` | none |
| Walking between stations, meadow friends | `cast/walker`, `useCast`, `CastActor` | Station routes |
| Moonlit scenery | `src/three/kit`: seeded random, trees, flowers, terrain from a height function, fireflies, soft shadows, glow texture; `modules/dev/harnessBuilders.ts` mushroom and crystal builders (move to the kit when used) | Glade layout and five station builders |
| Text in 3D | `SignText` | Signposts, pot labels |
| The friend | `CharacterModel` | Additive `shape` and `routine` props, attach pose, hatch pose |
| Names and saying validation, save, remove, toasts | `validateName`, `validateText`, `useApp` | none |
| Starter data, species, costumes, personalities | `content/characters.ts` | Eggs, moves, paints, shape ranges (new content files) |

## 2. New shared systems (reusable by later modules)

| System | What it is | Why it is shared |
|---|---|---|
| **Stations driver** | `WorldStage` gains `driver="steps"`: no scroll track; `goTo` sets the smoothed progress directly; the camera, atmosphere and ChapterNav-style step bar work as today. Scroll mode is unchanged. | Dreamland, Memory Garden, Studio and Families are station-based, not road-based |
| **`useDrag`** | Pointer-capture drag with a deadzone, delta in world or screen units, touch and mouse, cancel on pointer leave, no per-move allocation | Sculpt, dress-up drags, and later drawing, snapping, planting |
| **`useHold`** | Press-and-hold progress (0..1) with a keyboard twin (hold Space or Enter, or repeated presses) and a calm option | Warming now; watering and lighting later |
| **`useSnap`** | Move an object to a target with a spring and settle | Costume attach now; furniture and decor later |
All three are pure-logic cores (unit tested) plus thin hooks, and none runs when idle.

## 3. Folder layout

```
src/modules/happyhaunts/
  HappyHaunts.tsx                 route component (same default export); re-exports CharacterBadge
  CharacterBadge.tsx
  glade/
    GladeScene.tsx   gladeLayout.ts   gladeAtmosphere.ts   gladeBuilders.ts
    stations/ EggNest.tsx  MoonclayPond.tsx  CostumeTree.tsx  DanceFloor.tsx  FriendshipMeadow.tsx
    HeroFriend.tsx               the friend being made; walks between stations
  hatch/    egg.ts (pure state machine)  EggModel.tsx  eggDesigns.ts  ShellBurst.tsx
  sculpt/   shape.ts (clamp, defaults, normalise, species mapping, pure)  SculptHandles.tsx  paints.ts
  wardrobe/ wardrobe.ts (pure: current outfit, toggle)  Ornaments.tsx
  dance/    moves.ts (eight moves as pure pose functions)  routine.ts (pure sequencer)  MovePads.tsx  BeatLanterns.tsx
  tray/     StationTray.tsx  NameLantern.tsx  FriendCard.tsx  Workshop2D.tsx  JourneyBar.tsx
src/three/interaction/            useDrag.ts  useHold.ts  useSnap.ts  (shared)
src/content/                      eggs.ts  moves.ts  (new)  characters.ts (unchanged ids)
scripts/e2e-happyhaunts.mjs
```
One exported component per file. Pure logic has no React and no three.js, and has unit tests.

## 4. The rig changes (additive)

`CharacterModel` gets two optional props. Without them nothing changes.
- `shape?: Shape` becomes a few scale and position multipliers applied to the existing groups (body, head or face group, ears, tail, wings, eyes, cheeks) and a vertex-colour pattern texture on the body material. No new geometry per frame, no allocation.
- `routine?: { moves: MoveId[]; tempo; playing: boolean; onBeat?: (i: number) => void; onDone?: () => void }`. When playing, each beat is a move: a pure function `pose(move, phase) -> { y, rz, ry, sy, armL, armR }` that replaces the idle loop's numbers. When it finishes the friend bows and returns to its idle.
- A `hatch` pose (a hop and a blink) and an `outfit transition` (a short settle) reuse the same pose channel.
- Species differences stay inside `CharacterModel` (for example a ghost has no legs, so Hop is a soft bounce of the body).

## 5. The state machines (pure, tested)
- **Egg:** `choose -> warming(0..1) -> cracked1 -> cracked2 -> hatched`. Warmth only rises. A hold adds `dt / 2.0`, a press adds `1 / 6`. Calm mode skips the wobble but not the stages.
- **Journey:** `egg -> shape -> dress -> dance -> name -> saved`, with a jump to any station for an existing friend. A new friend that is not yet saved is a draft in memory only; nothing is written until Save.
- **Routine:** up to 8 slots, add, replace, remove, clear; tempo 70 / 96 / 120; the sequencer returns the move and its phase for a time. No judging.
- **Sculpt:** every setter clamps to the ranges, and `normalise` fills defaults, so data can never be out of range.

## 6. Interaction map (each with a twin)

| 3D action | Gesture | Twin |
|---|---|---|
| Choose an egg | tap or click | radio group "Choose an egg" (names contain the species label) |
| Warm | press and hold, or tap repeatedly | button "Warm the egg" (hold or repeat) |
| Mould body, head, ears, tail, eyes, cheeks | drag on the part | one slider each, plus Reset |
| Turn the turntable | drag the ring | Rotate left and right buttons |
| Paint | tap a paint pot | radio group "Pattern" and a colour group |
| Dress | tap or drag an ornament | radio groups "Costume" and "Accessory" |
| Expression | tap a face bubble | radio group "Expression" |
| Teach a move | tap a pad | buttons "Add Hop" and so on, and the beat list |
| Remove a move | tap its lantern | "Remove move 3" buttons |
| Show me | tap the stage button | button "Show me" |
| Tempo | tap a lantern stand | radio group "Tempo" |
| Pick a friend in the meadow | tap | the `character-list` entries |
All of them are `Pickable`s and `DockAction`s, so the foundation's twin-count test applies.

## 7. Rendering budget plan
The glade is large, but stations are about 9 units apart and only one is in view, so frustum culling removes the rest.

| Per station | Draw calls (estimate) |
|---|---|
| Glade ground and shared dressing (merged) | 4 |
| Station set (merged solid plus glow) | 3 to 5 |
| The friend (a `CharacterModel`) | about 22 to 28 with costume |
| Egg Nest: six eggs, each its own mesh for the wobble | 6 |
| Meadow: 2 friends | 44 to 56 |
| Fireflies, soft shadows, atmosphere, effects | about 20 |
The meadow is still the worst case and is measured first. With 2 friends the estimate is about 90 draw calls on high. If a phone goes over 90, I report it and save in the scenery, not in the friends.

## 8. No-WebGL workshop
`Workshop2D` is a plain form-like page (not the glade): species choice, sliders, outfit radios, move list, name and save, plus the friend list. It satisfies the preservation list and the old regression assertions directly, and it is what users of devices without 3D get.

## 9. Tests
- **Unit (pure):** egg machine, shape clamp and normalise (including garbage input), move poses (finite for all phases and species), routine sequencer and tempo, wardrobe toggle, drag and hold cores, data additivity (old records unchanged by a round trip), plaque-like text for announcements.
- **Browser (`e2e-happyhaunts.mjs`):** render and station poses; the twin count; hatch by hold, by repeated press and by keyboard; faraway egg adoption; sculpt by drag and slider with clamps and undo; dress and undress; teach, remove, replay; name validation messages; save, reload, edit, copy, delete; old records without the new fields; other modules still show the friend (Families link); calm mode; no-WebGL workshop; mobile 390x844 with a real touch drag; keyboard-only journey; contrast; no flashing; leak over mount cycles; probe at five stations.
- The updated two steps in `e2e-smoke.mjs` drive the journey by the same ids and names (D1).

## 10. Risks

| Risk | Mitigation |
|---|---|
| Scope is large for the time left | Vertical slice first (section 13 of the requirements), the D7 reductions already applied, the old page stays live until the swap |
| The rig's species-specific parts make sculpting uneven | A per-species mapping table, clamped ranges, and a render test of every species at the range extremes |
| Drag on touch fights page scrolling | The glade page does not scroll; `touch-action: none` on the canvas; a real-touch browser test |
| Meadow draw calls | Culling, the cap, and a measurement before any other station is finished |
| Sculpt patterns on a procedural body | A small vertex-colour or texture pattern per species body, built once |
| Time estimates | Reported honestly at each step |
