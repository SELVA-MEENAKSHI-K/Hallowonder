# Immersive Universe: Shared Foundation (Minimum), Tasks

**Version:** 2, Foundation-Minimum. **Status:** DRAFT. These tasks are **not approved and must not be started** until the owner writes `SPECIFICATION APPROVED`, then receives the implementation plan and writes `IMPLEMENTATION APPROVED` (see `.kiro/steering/module-workflow.md`).
**Scope:** the shared foundation only. No tasks here for WonderWorld or any other module.

## Approval ledger

| Unit | Specification | Implementation plan | Final completion |
|---|---|---|---|
| Shared foundation (minimum) | Presented, awaiting `SPECIFICATION APPROVED` | Not presented | Not approved |
| 1 WonderWorld | Not started | Not started | Not started |
| 2 to 8 | Not started | Not started | Not started |

Rules for every task: keep typecheck, `npm test`, `npm run validate:content`, `npm run build` and the 56-step regression green at the end of each task. No new dependency. Work on a feature branch. **Never commit, merge or push without the owner's explicit permission.** Mark a task done only after its tests pass.

## Essential tasks (11)

| Task | What | Files | Hours (build + tests) | Done when |
|---|---|---|---|---|
| F-T1 | Baseline check, record commit `6dcf08f`, create the feature branch (no commit) | none | 0.25 to 0.5 | Baseline checks pass |
| F-T2 | Pure logic and unit tests | `chapters`, `rail`, `atmosphere`, `damp`, review `geom` | 1 to 1.5 | Tests pass, no hot-path allocation |
| F-T3 | Scroll director, smoother, stage, CSS | `useScrollDirector`, `ProgressSmoother`, `WorldStage`, `index.css` | 1.5 to 2.5 | Harness scrolls, index changes only at midpoints, pause works |
| F-T4 | Camera hook | `useRailCamera` | 1 to 1.5 | Passes every keyframe, override glides, still in calm mode |
| F-T5 | Atmosphere and effects | `AtmosphereRig`, `WorldEffects` | 1.5 to 2 | Keys blend, low tier has no composer, no flash above 3 Hz |
| F-T6 | Accessibility components and strings | `ChapterNav`, `ActionDock`, `Pickable`, skip link, `i18n.ts` | 1.5 to 2.5 | Keyboard-only operable, targets at least 48 px |
| F-T7 | Fonts and 3D text | `index.css`, `index.html`, `SignText` | 0.75 to 1 | Zero external requests, Fredoka in headings and 3D |
| F-T8 | Cast (minimum) | `cast`, `useCast`, `walker`, `CastActor` | 1.5 to 2 | Unit tests pass, actors walk and wave, cap works, `CharacterModel` untouched |
| F-T9 | Probe, capture script, minimal harness | `PerfProbe`, `capture-world.mjs`, `WorldKitHarness`, `App.tsx` | 1.5 to 2 | Numbers captured, harness absent from `dist/` |
| F-T10 | Browser tests (the 10 in the design) | e2e script | 1 to 1.5 | All pass, desktop and mobile emulation, real GPU |
| F-T11 | Cleanup, docs and completion gate (F-T1 to F-T10 done; results in the gate report) | `tsconfig.json`, `vitest.config.ts`, steering files, gate report | 1 to 1.5 | Eight gate checks done, report presented, **stop** |
| | **Total** | | **12.5 to 18.5 hours** | |

Add your approval waits (three for this unit) on top. A full regression run takes about 4 minutes.

## Order

```
F-T1 -> F-T2 -> F-T3 -> F-T4 -> F-T5
                  |                |
                  '-> F-T6 -> F-T7 -'
          F-T8 (after F-T2)   F-T9 (after F-T3, grows with each task)
          F-T10 (after F-T3..F-T9) -> F-T11
```

## Deferred (not in this unit; each is built by the first unit that needs it)

| Deferred item | First needed by | Estimate when built |
|---|---|---|
| GLB asset slot and manifest | A module with authored art | 0.5 to 1 h |
| `gait` option on `CharacterModel` | HappyHaunts | 0.5 to 1 h |
| Rig v2 (sculpt, hug, carry, sit, sleep, dance) | HappyHaunts, PumpkinFamilies | Module-sized |
| Story-beat engine | PumpkinFamilies, Dreamland | Module-sized |
| Dragging, snapping, drawing, hold-to-warm | Imagination Studio, Memory Garden | Module-sized |
| Data-policy test and Firebase defaults check | First module adding a stored field | 1 to 1.5 h |
| Context-loss recovery and full leak suite | Before any public release | 1 to 2 h |
| Real device, screen-reader and scanner testing | Before any public release | Needs a device or a dev dependency |

## What WonderWorld will depend on

See design section 13. WonderWorld's own specification, plan and approvals come after the foundation's `FINAL COMPLETION APPROVED`. Indicative WonderWorld estimate (not part of this unit, to be confirmed in its specification): about 14 to 23 hours.

## December 1 competition execution timeline

This is a competition submission, not the project deadline. Times assume you respond to each approval within about an hour. The current time on this machine is the night of Friday 27 November.

| When | Work | Your checkpoint |
|---|---|---|
| **Fri 27 night** | You review this revised specification | `SPECIFICATION APPROVED` (or changes) |
| **Sat 28 morning** | Foundation implementation plan presented | `IMPLEMENTATION APPROVED` |
| **Sat 28 day** | F-T1 to F-T9 | |
| **Sat 28 late / Sun 29 early** | F-T10, F-T11, foundation gate report | `FINAL COMPLETION APPROVED` |
| **Sun 29 morning** | WonderWorld specification, then plan | `SPECIFICATION APPROVED`, `IMPLEMENTATION APPROVED` |
| **Sun 29 day to night** | WonderWorld build (village, gateways, cast, flights) | |
| **Mon 30 day** | Mobile, performance, test updates, polish, regression | |
| **Mon 30 evening** | WonderWorld gate report with screenshots, **then feature freeze** | `FINAL COMPLETION APPROVED` |
| **Tue 1 Dec** | Production build, deploy, final regression on the live build, demo materials, submit. No new features | |

**Total demand:** about 12.5 to 18.5 hours (foundation) plus about 14 to 23 hours (WonderWorld) plus about 3 to 4 hours of packaging: roughly **30 to 46 hours** against a window of about 30 to 36 productive hours. The low end fits and the high end does not. That is why the cut list below exists.

**Always-available fallback:** the committed baseline `6dcf08f` already passes the full 56-step regression. All new work stays on a separate branch and reaches the main line only if it passes the whole gate and you approve. If Monday evening's review fails, we submit the baseline.

**Cut list, if time runs short (quality of what remains does not drop), in order:**
1. WonderWorld gateway dioramas become static emblem props.
2. Strolling cast reduced from four or more actors to two.
3. The "who lives in the square" choice becomes automatic.
4. Secondary village scenery.
5. Within the foundation: the harness stays minimal, and `F-T10` keeps only the tests that cover WonderWorld's dependencies.

## Presenting the long-term vision truthfully

- State per module: **Complete (immersive):** WonderWorld only, if it passes its gate. **Playable today:** the other seven. **Planned:** their immersive editions.
- Say only what was measured, on this machine, and that mobile checks were browser emulation.
- Make no legal-compliance claim (COPPA, GDPR-K or WCAG). Describe the privacy measures actually implemented: nicknames only, data stays on the device in local mode.

## Known limitations (stated in advance)

- Mobile results are browser emulation, not a real phone.
- Only the integrated AMD GPU on this machine is measured.
- No screen-reader session and no scanning tool.
- Visual quality is your judgement.
- Hour estimates are plus or minus 40%.
