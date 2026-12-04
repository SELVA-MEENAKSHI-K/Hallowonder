# HappyHaunts (Module 02), Revised Concept: Specification

**Unit:** 2 of 9. **Status:** `SPECIFICATION APPROVED`. Awaiting the implementation plan and then `IMPLEMENTATION APPROVED`.
**Supersedes:** the "Hatching Hollow" specification (nurture-an-egg concept: Egg Nest, Moonclay Pond, Costume Tree, Dance Floor, Friendship Meadow). That specification's full text is preserved in git history (commits up to and including the session that built T0–T12 and the visual polish pass) and its implementation is preserved on disk as `HappyHaunts.glade.tsx` and supporting folders (section 7). Nothing is deleted.
**Written:** Mon 23 Nov 2026 (session date per environment clock). Companion file: `design.md`.

## 1. What exists today

| Item | Today |
|---|---|
| Live page (pre-revision) | `src/modules/happyhaunts/HappyHaunts.tsx` — the Hatching Hollow glade. Five stations, egg hatching, creature sculpting (`shape`), costume dressing, dance-move teaching, naming/saving, a two-friend meadow. Built T0–T12 plus a visual polish pass; never reached `FINAL COMPLETION APPROVED` — paused for a landing-page check and a `happyhaunts-source/` review, which led to this revision. |
| Rollback page | `src/modules/happyhaunts/HappyHaunts.legacy.tsx` — the original form-and-cards page. |
| Data | `HauntCharacter` (`src/types.ts`): id, name, species, personality, catchphrase, color, accent, costume, accessory, expression, animation, `inspiredBy?`, `shape?: CharacterShape`, `dance?: CharacterDance`, createdAt, updatedAt. |
| Consumers that must keep working | `src/three/cast/cast.ts` (`fromCharacter`, `buildCast`), `src/three/scenes/FestivalScene.tsx` (WonderFest's existing, unrelated scene — not to be confused with the new music-festival areas), `src/modules/dreamland/DestinationPage.tsx`, `src/content/kindness.ts`, `src/store/useApp.ts`/`Repository` (`characters` collection), `CharacterBadge`, the WonderWorld plaque counter (`gatewayData.ts`). |
| `happyhaunts-source/` | A complete reference Vite+R3F app: a 5-area music festival (Festival plaza, Dance Party, Singing Show, Music Garden, Grand Finale), a cinematic `CameraDirector`, a Web Audio synthesis engine with sung vocals, a 7-species creature rig with 9 beat-driven poses, auto-tour, `zustand` v4 state, non-Fredoka CSS. Reference only; not a runtime dependency. |

## 2. The approved concept

HappyHaunts becomes a **3D Halloween Music Festival**. The module's verb changes from "nurture" to **celebrate**: you walk between concert areas and lightly join a performance, rather than building a character from an egg. Five areas around a central plaza:

| # | Area | Feel | Interaction | Camera |
|---|---|---|---|---|
| 1 | **Festival** (arrival plaza) | Castle-backed main stage, monster band, dancing crowd, speaker towers, fireworks | Tap a creature to twirl it | Scripted cinematic shots, cross-fading on the beat |
| 2 | **Dance Party** | Colour-reactive light-up floor, glitter jack-o'-lantern disco ball, dancer ring | Tap a floor tile for a colour ripple; tap a dancer to twirl | Orbiting shots, drag-to-look, pinch-zoom |
| 3 | **Singing Show** | Moon-shell bandstand, four-part choir, velvet curtains | Watch/sing along; karaoke word-by-word lyric highlighting | Close shots on the singers |
| 4 | **Music Garden** | Lily-pond clearing, glowing willows, nine playable instruments (bells, drums, crystals) | Tap or press A–L to play an instrument over the backing track; a gentle self-playing phrase runs when idle | Wide, calm shots |
| 5 | **Grand Finale** | Three rings of every creature around a huge jack-o'-lantern, hand-holding circle | Watch the multi-stage choreographed finale (arrival → circle dance → jumps → hand-holding circle → ending) with fireworks, then "Celebrate again" | A long scripted flight through all stages |

**Auto-tour** ("Watch the whole night") is user-optional: a visible control starts it; an equally visible, always-reachable control stops it and restores manual area control at any moment. It never starts on its own and never disables the manual nav dock.

## 3. Decisions (all five answered and locked)

| ID | Decision | Effect |
|---|---|---|
| **D1** | Separate `FestivalCreature` rig, kept apart from `CharacterModel`. | `CharacterModel.tsx` and every other module built on it is untouched by this work. Zero shared-contract risk. |
| **D2** | Option A: no character creation in HappyHaunts. No egg, sculpting, costume tree, or save flow in this module. | `HauntCharacter` data and the `characters` Repository collection are preserved exactly; other modules keep reading them. HappyHaunts stops being the module that writes to that collection. The festival cast is fixed/authored `FestivalCreature`s, not user data. Known accepted consequence: nothing else in the codebase currently creates a `HauntCharacter`, so character creation is orphaned until/unless another module picks it up later — a deliberate trade-off, not an oversight. |
| **D3** | Full vocal synthesis ported: choir, lyrics sync, instruments, beat-based music. Not simplified. | Highest-effort, highest-risk piece of the build. No shortcuts. |
| **D4** | Auto-tour is opt-in and user-stoppable at all times. | Manual nav dock always present and functional, tour or no tour. |
| **D5** | Three preserved, inert historical versions. | `HappyHaunts.legacy.tsx` (original form), `HappyHaunts.glade.tsx` + `glade/`, `hatch/`, `sculpt/`, `wardrobe/`, `dance/` (Hatching Hollow), and `happyhaunts-source/` (reference) all remain in the repository, untouched and unrouted except for whichever version is live. |

## 4. What is preserved (hard constraints)

- **P1** WonderWorld and the shared foundation (`src/three/world/*`, `src/three/cast/*`, atmosphere, rail camera, `Pickable`/`ActionDock`, `PerfProbe`) are not modified. Foundation's 31 steps and WonderWorld's 18 steps must still pass unchanged.
- **P2** `HauntCharacter`, `content/characters.ts`, and the `characters` Repository collection keep their current shape and data. No existing saved character is deleted, migrated, or altered.
- **P3** `CharacterBadge` stays exported from `@/modules/happyhaunts/HappyHaunts`.
- **P4** `CharacterModel`'s public API and every other consumer's rendering stays byte-identical (guaranteed structurally by D1).
- **P5** Three inert historical versions remain in the tree per D5, each one import-switch away from being live again.
- **P6** `happyhaunts-source/` stays at the project root, untouched, not imported as a runtime dependency, not deleted.
- **P7** No conventional website/cards/forms as the primary experience anywhere in this module — fully immersive 3D throughout, with one named, reported exception for the no-WebGL fallback (A4).
- **P8** Persistence only through the `Repository` interface where persistence is needed at all; no direct Firebase imports in components; no new runtime npm dependency.
- **P9** Design system: Fredoka typography, existing palette, `.glass` panels, 48px touch targets, `prefers-reduced-motion` support, keyboard reachability with visible focus rings.
- **P10** Product safety rules: no horror/violence/jump-scares, no leaderboards/scores/pressure-timers, no chat or personal-data exposure, every UI string through `src/lib/i18n.ts`.
- **P11** Nothing in this module may delete, mutate, or lock out existing `characters` data or the Repository's CRUD contract for it.

## 5. Architecture conflicts and resolutions (confirmed)

| # | Conflict | Resolution |
|---|---|---|
| 1 | Source is a standalone Vite app, no router/`SceneCanvas`/`useQuality`. | Port scene content only, mounted through `SceneCanvas` inside `WorldStage`. Source's `App.jsx`/`main.jsx`/`index.html`/`vite.config.js` are reference only. |
| 2 | Separate creature rig (D1). | New `src/three/FestivalCreature.tsx`, ported from `creatures/Creature.jsx`: 7 species (pumpkin, ghost, cat, bat, sprout, mummy, puff), the 9-pose beat-driven system, singer/drummer/player roles. Fully independent of `CharacterModel.tsx`. |
| 3 | Source's `CameraDirector.jsx` (scripted shots + drag-orbit) vs. the scroll/step rail camera. | A new, additive camera path: a self-contained `FestivalCameraDirector` taking over `useThree().camera` inside the festival's `scene()` render prop (same pattern `GladeScene` uses), not a new `WorldStage` driver. Honors `SceneCanvas` pause-when-hidden; routes reduced-motion through `useMotionOK()`. |
| 4 | Full audio synthesis engine is new capability (D3). | New subsystem at `src/services/audio/festivalEngine.ts`. Respects the global sound on/off setting, stays silent until a user gesture starts the `AudioContext`, zero external network requests (100% synthesized). |
| 5 | Source's flat `zustand` v4 global store. | Rebuilt as module-local state (plain React state or a zustand v5 store scoped to this module only, never the global `useApp`) — ephemeral playback/UI state, consistent with D2 removing any save path here. |
| 6 | Source styling: own CSS vars, non-Fredoka fonts, raw English strings, no Tailwind. | Every UI surface rebuilt in Tailwind with Fredoka and `i18n.ts` keys. No source CSS ported verbatim, no new font files. |
| 7 | `HauntCharacter` CRUD becomes unused by this module. | Resolved by D2/P11: the module stops writing to `characters`; everything that reads it elsewhere is unaffected. |
| 8 | Visual tone: source is saturated arcade/heavy bloom; HALLOWONDER favors softer pastel-glow, with HappyHaunts' mint/pink module identity. | Preserve the source's vivid concert-at-night stage look (the "original creative identity" you asked to keep) while keeping it clearly non-scary per the hard safety rules; the mint/pink module-identity accent lives in the UI chrome (nav dock, HUD, lyrics panel), not the stage lighting itself. |
| 9 | `@react-three/postprocessing` `Bloom`/`Vignette` — available, unused elsewhere in HALLOWONDER. | Adopted for this module specifically (first use of `EffectComposer` in HALLOWONDER), gated behind device-quality tier (reduced/disabled at `quality === 'low'`), tracked explicitly in performance requirements (PF4). |

## 6. Dependency audit

No new npm dependency required. `three`, `@react-three/fiber`, `@react-three/drei` (incl. `MeshReflectorMaterial`), `@react-three/postprocessing`, and `zustand` v5 are already present at compatible versions. Web Audio is a browser API. Non-Fredoka fonts are not adopted.

## 7. Rollback mechanics (D5)

- `HappyHaunts.tsx` (currently the glade) moves to `HappyHaunts.glade.tsx`, left inert, not routed.
- `HappyHaunts.legacy.tsx` stays exactly where it is, already inert.
- `glade/`, `hatch/`, `sculpt/`, `wardrobe/`, `dance/` folders stay in the tree, unimported by the live route.
- A new `HappyHaunts.tsx` is written for the festival and becomes the live route — same one-line-switch rollback pattern already proven for the legacy page.
- `happyhaunts-source/` stays at the project root, untouched, not imported, not deleted.
- `CharacterModel.tsx`'s `shape`/`routine`/pattern props stay in place (unused by the live route, still exercised by existing unit tests and `rig-compare.mjs`) — not removed.
- Rolling back to Hatching Hollow or the original form is a one-line import swap in `App.tsx`, with zero data loss either direction (D2/P11 guarantee `characters` data is untouched regardless of which version is live).

## 8. Requirements

### Experience
- **E1** The module opens in a 3D festival plaza with five areas (Festival, Dance Party, Singing Show, Music Garden, Grand Finale) — never a form, cards, or conventional page.
- **E2** Each area has its distinct place, interactive act, and camera treatment per section 2.
- **E3** A manual nav dock lets a user jump to any area at any time, always present and always functional.
- **E4** An optional auto-tour plays all five areas in sequence on a timer; starting it never disables manual navigation; stopping it is always one tap/click/key away.
- **E5** Preserved interactive acts: tap-to-twirl creatures (Festival, Dance Party), tap-floor-tile colour ripple (Dance Party), tap/key (A–L) instrument play (Music Garden), karaoke lyric highlighting (Singing Show).
- **E6** Beat-synchronized choreography, scripted cinematic camera shots per area, and the full multi-stage Grand Finale sequence are preserved.
- **E7** Full synthesized music plays per area: drums, bass, lead instruments, and sung vocal choir with lyric sync in Singing Show and the Finale, beat-locked to the visuals.
- **E8** No character-creation, egg-hatching, sculpting, or costume UI exists anywhere in this module.
- **E9** Existing saved `HauntCharacter` data is never read as a requirement for this module to function, and is never written, altered, or deleted by this module.

### Accessibility
- **A1** Every tap/click interaction (twirl, play an instrument, change area, start/stop tour, mute) has a keyboard-reachable twin with a visible focus ring and an accessible name.
- **A2** `prefers-reduced-motion`: camera swings/orbits are replaced or substantially slowed; light-beam swings and floor colour cycles are audited so nothing flashes faster than 3×/second in any mode.
- **A3** Lyrics and key state changes (area changed, tour started/stopped, instrument played) are available to screen readers via a live region, not only the visual overlay.
- **A4 (named, accepted limitation)** No-WebGL fallback is a static/animated 2D `SceneFallback`-style scene, not a feature-parity 2D workshop. Explicit, reported reduction from the prior spec's accessibility bar.
- **A5** Mute and tour-stop controls are always reachable and keyboard-operable, at every point in the experience.

### Performance
- **PF1** Desktop and mobile draw-call/triangle budgets re-measured per area (festival scenes are visually denser than Hatching Hollow's stations); device-tiered reduction via `useQuality()`, mirroring the source's own `low` flag.
- **PF2** Only the active area's heavy scene elements render; inactive areas stay hidden/culled.
- **PF3** Audio synthesis runs on the Web Audio graph, never the R3F render loop; must not stutter the frame loop; fully suspends when sound is off.
- **PF4** `EffectComposer` (`Bloom`/`Vignette`) is explicitly measured against frame budget and disabled/reduced at the `low` quality tier; gets its own line in the gate report.
- **PF5** Module code loads only on the HappyHaunts route; the landing chunk does not grow.

### Safety and content
- **S1–S6** No horror, no scores/pressure, no chat/personal data, i18n for every string, no new fonts/analytics/external requests, no legal-compliance claims.

### Quality bar
- **Q1** Matches or exceeds the visual/spectacle bar of WonderWorld and the Hatching Hollow glade, reading as clearly more "performance/concert" in flavor, deliberately preserving the source's creative identity rather than flattening it into HALLOWONDER's softer default tone.

## 9. Risks

| Risk | Status |
|---|---|
| Rig change regresses `CharacterModel` consumers | Eliminated by D1 — new rig is fully separate. |
| Orphaning character creation with nowhere else to create one | Accepted, not eliminated. Known, named consequence of D2. |
| Vocal synthesis is the highest-effort, highest-risk technical piece | Confirmed, not reduced, by D3. Expect some automated-test friction (similar in kind to the prior module's documented drag-test tooling limitation), to be reported honestly. |
| Auto-tour removing user control | Eliminated by D4. |
| Data loss / breaking other modules' character reads | Eliminated by D2/P11/D5. |
| New `Bloom`/`Vignette` composer pass as an unprecedented performance pattern | New, explicitly tracked (PF4); not assumed safe by analogy. |
| Visual-identity tension between source's saturated look and HALLOWONDER's softer system | Resolved by explicit instruction: preserve the world's visual identity; HALLOWONDER's skin applies to UI chrome only. |
| Scope: still a large multi-system port (rig + camera director + full audio engine + 5 scenes) | Unchanged in kind, reduced in total surface relative to keeping character creation alongside it (Option C, not chosen). Sized honestly in the implementation plan. |

## 10. Out of scope
Changing WonderWorld, Families, Dreamland, WonderFest, Kindness, Memory Garden, Imagination Studio, or the shared foundation. Starting any module beyond HappyHaunts. Deleting any existing code path or data. Any git commit, push, or merge without explicit approval.
