# HALLOWONDER – Implementation Tasks

Legend: `[x]` done and verified · `[ ]` not done. Each task lists its completion criteria.

**Verification status (last run):** `npm run typecheck` (0 errors), `npm run build`, `npm test` (20 tests) and `npm run validate:content` pass. The browser regression (`GPU=1 npm run e2e`, 55 steps in Chrome on the machine's real GPU) passes 55/55; software WebGL also works but is very slow with the new homepage. **Not verified:** Firebase mode against a live project (code written and type-checked only); Tamil beyond a few menu strings; real-device Android testing (mobile emulation only).

Phase 0, Phase 10 and Phase 11 are additional to the nine phases requested.

## Phase 11: Homepage cinematic 3D transformation (P0 of the visual audit)
Source of truth: the visual and technical audit (the 3D was real but looked like a flat daytime diorama inside a normal website). Scope: homepage files only; all eight modules untouched.

- [x] 11.1 Post-processing. `@react-three/postprocessing` + `postprocessing` added (own `post` chunk, 92 kB). Bloom, subtle Depth of Field (auto-focus follows the camera: friends first, portal at the end), Vignette, filmic tone mapping. *Done when:* lit emissive objects visibly glow on a real GPU. Files: `three/scenes/home/Effects.tsx`.
- [x] 11.2 Cinematic Halloween night. Dark indigo sky with stars, fog-free glowing moon, cool moonlight with soft shadows, warm flickering lantern lights (never faster than ~1 Hz), violet portal light and beam, glowing pumpkin faces, rising sky lanterns, fireflies, drifting mist. *Done when:* screenshots show night scene with soft shadows. Files: `WonderWorldScene.tsx`, `home/Atmosphere.tsx`, `home/Instanced.tsx`.
- [x] 11.3 Terrain and pathway. Flat green disc replaced by displaced rolling hills sharing one height function with every prop (`lib/terrain.ts`, 8 unit tests), a lantern-lit cobbled path with glowing gold trim leading to the portal on a mound, standing stones with glowing runes. *Done when:* path and props sit on the hills. Files: `home/Terrain.tsx`, `lib/terrain.ts`.
- [x] 11.4 Camera choreography. GSAP intro fly-in, damped scroll-linked walk down the path (sticky full-viewport canvas in a taller scroll track), mouse parallax plus idle drift (so touch screens feel alive), portal dive on Enter with a 4.6 s failsafe. Off-axis view offset keeps the scene clear of the text. *Done when:* verified at start, 50% and end of scroll. Files: `home/CameraRig.tsx`, `Welcome.tsx`.
- [x] 11.5 Text layout. Panel replaced by a left-aligned column (bottom on tall screens) over soft scrims; fades out while walking; a closing "The portal is open" Enter button appears near the portal. *Done when:* portal and characters are never covered at 1366, 1920 and 390 px.
- [x] 11.6 Depth and animation. Foreground (framing pumpkins/trees, DoF blur), middle ground (heroes beside the path, wandering ghost/bat/dragon on orbits), background (houses, hills, floating islands, moon). Float/orbit amplitudes raised; sky lanterns, fireflies, breathing and hopping pumpkins. Calm-motion keeps a visible 0.4 strength (not 0.12). *Done when:* motion is clearly visible and calm mode is gentle, not frozen.
- [x] 11.7 Performance. Instanced pumpkins/trees/lamps/lanterns/fireflies (a few draw calls for the whole village), shared merged geometry, adaptive "lite" mode (drops Depth of Field and MSAA, smaller shadow map when under 30 fps), quality tiers (high/medium/low), canvas pauses when the hero is off-screen, low tier skips the composer. *Measured on an integrated AMD Radeon GPU:* 57 fps at 1366x768, about 34 fps at 1920x1080, 60 fps on a 390 px mobile emulation; about 500 draw calls and 260k triangles per frame including shadow passes.
- [x] 11.8 Checks. TypeScript clean, production build OK, 20 unit tests, content validator OK, full browser regression 55/55, homepage verified visually at 1366, 1920 and 390 px (start, mid-walk, end, below the hero, reduced motion, no-WebGL).

Bugs found and fixed during this phase:
- A QA probe subscribed to the frame loop with a positive priority, which stops react-three-fiber's automatic rendering and blanked the canvas at low quality. It is now mounted only when the composer is active and `hw.e2e` is set.
- The Enter failsafe timers were never cancelled, so a late timer could send the child back to `/world` while they filled in the profile form. Navigation is now idempotent and timers are cleared on unmount.
- Without WebGL the one-screen-tall track made scroll progress resolve to 1, hiding the opening text and showing the closing panel. Progress is pinned to 0 there.
- The off-screen pause missed the case where the hero only touches the viewport edge; it now pauses when the intersection ratio is 0.

Remaining issues:
- [ ] 11.9 Below the hero the page is still ordinary cards on a CSS gradient (planned P1: one persistent canvas behind the page).
- [ ] 11.10 Module pages still use small 3D boxes inside normal pages (P1).
- [ ] 11.11 No real hero models or textures yet (P3).
- [ ] 11.12 Shared `motionScale()` still drops to 0.12 in calm mode on the other pages (homepage uses its own 0.4); change it when the other pages are touched.
- [x] 11.14 Found during the dev-server visual check: from 1280 to about 1700 px wide the top bar was 1566 px wide, so the Settings gear and the explorer menu (Grown-ups corner, Switch explorer) were off-screen and the page scrolled sideways by up to 286 px. Fixed in `components/layout/AppLayout.tsx`: between 1280 and 1600 px inactive modules show only their emoji (name kept for screen readers and as a tooltip), full labels from 1600 px. Verified at 1024/1280/1366/1440/1536/1920 (overflow 0, both buttons in view) and covered by a new e2e step.
- [ ] 11.15 3D hub (`/world`): the seven module name labels overlap each other at 1366 px. All modules stay reachable through the top bar and the cards below. Belongs to the P1 hub/module work.
- [ ] 11.16 WonderFest: the costume name labels overlap along the bottom of the 3D scene at 1366 px. Same P1 area.
- [ ] 11.13 Real Android device and a discrete-GPU PC were not tested; software-GL screenshots can show black frames because of long frame times (verified as a capture artifact on the real GPU).

## Phase 0: Kiro environment
- [x] 0.1 Kiro environment inspection (Powers, MCP). *Done when:* `docs/KIRO_ENVIRONMENT.md` lists installed Powers/MCP and decisions.
- [x] 0.2 Power and MCP compatibility assessment. *Done when:* each Power marked used/not used with reason.
- [x] 0.3 Steering files. *Done when:* product, architecture, coding-standards, design-system exist in `.kiro/steering`.
- [x] 0.4 Hooks for repetitive validation. *Done when:* `.kiro/hooks` has typecheck/content-validation hooks.

## Phase 1: Project foundation and configuration
- [x] 1.1 Vite + React + TS + Tailwind v4 + Router configured. *Done when:* `npm run build` succeeds.
- [x] 1.2 Env config + local demonstration mode. *Done when:* app runs with no env vars; `.env.example` documents Firebase keys.
- [x] 1.3 Types, i18n, storage helpers, device capability detection.

## Phase 2: Design system and shared components
- [x] 2.1 Tokens, glass panels, buttons, cards, modal, toast, loader, empty state, error boundary. *Done when:* used by all modules.
- [x] 2.2 Responsive layout: top nav, mobile tab bar, skip link, back button.

## Phase 3: 3D welcome universe (Module 01)
- [x] 3.1 Procedural prop library (pumpkin, ghost, lantern, cloud, butterfly, tree, island, house, portal).
- [x] 3.2 Landing scene with portal and camera dive; reduced-motion + no-WebGL fallbacks.
- [x] 3.3 WonderWorld hub with 8 module portals.

## Phase 4: Interactive modules
- [x] 4.1 HappyHaunts (create/edit/delete/duplicate, 3D preview, profile cards).
- [x] 4.2 PumpkinFamilies (families, members, tree, homes, activities).
- [x] 4.3 Dreamland Explorer: 5 fantasy locations with 3D environments and discoveries.
- [x] 4.4 Kindness Carnival (activities, badges, lantern progress).
- [x] 4.5 Imagination Studio (pumpkin, costume, house, character; gallery).
- [x] 4.6 Memory Garden (cards, 3D garden growth, achievements, edit/delete).
- [x] 4.7 WonderFest (costume showcase, pumpkin festival, performances, messages, international showcases).

## Phase 5: Global experience (WonderMap)
- [x] 5.1 Cultural content architecture: JSON schema, loader, cache, validator script.
- [x] 5.2 Geographical data integration: Natural Earth GeoJSON prepared by script.
- [x] 5.3 3D globe: rotate, zoom, markers, focus tween.
- [x] 5.4 MapLibre flat map with offline fallback.
- [x] 5.5 Destination marker interactions + city selection + festival calendar.
- [x] 5.6 City environment transitions (travel overlay) and return-to-globe.
- [x] 5.7 Five destination environments (London, Dublin, Salem, Mexico, Tokyo) with ambient sound.
- [x] 5.8 Story engine (7 stages), fact/fiction labels, sources, activities.
- [x] 5.9 Integration with all eight modules.

## Phase 6: Backend and persistence
- [x] 6.1 Repository interface + LocalRepository.
- [x] 6.2 FirestoreRepository + Firebase Auth (anonymous + parent email link) + `firestore.rules`. *Caveat:* implemented and type-checked, not run against a live Firebase project.
- [x] 6.3 Profiles, consent, export/delete (Grown-ups page).

## Phase 7: Animations and interactions
- [x] 7.1 Idle animation (float, blink, wave), hover effects, particles, ambient light drift.
- [x] 7.2 Scroll-based reveal animations; reduced-motion handling.

## Phase 8: Responsive optimisation
- [x] 8.1 Mobile map optimisation (touch, smaller textures, quality tiers).
- [x] 8.2 Verified at 390px (touch emulation) and 820px: no horizontal overflow on 15 routes, globe marker tap works. *Correction:* an earlier version of this line also claimed 1280px, but that width was never tested; a later check found the top bar was clipped there (see 11.14). Desktop widths 1280/1366/1440/1536/1920 are now covered by an automated step.

## Phase 9: Testing and bug fixing
- [x] 9.1 Unit tests (geo math, validation, content).
- [x] 9.2 Content validation script.
- [x] 9.3 Browser smoke test across every route/primary button, console errors checked.
- [x] 9.4 Map tests: rotation, zoom, selection, city transitions, offline fallback.
- [x] 9.5 Typecheck and production build clean.

## Phase 10: Final integration and documentation
- [x] 10.1 README with setup, Firebase configuration, structure, adding destinations.
