# Roadmap: time, what can finish before the deadline, and the other seven modules

**Written:** Sun 29 Nov 2026, 21:45. **Deadline:** Tue 1 Dec (cut-off time and time zone not yet given, see D6).
Status: proposal. Changing the module order needs your explicit approval, so nothing here is applied.

## 1. Honest capacity

| Item | Hours |
|---|---|
| Wall-clock from now to the end of Tue 1 Dec | about 50 |
| Sleep and breaks (assumed) | -14 to -16 |
| Tuesday packaging (final build, production check, demo notes, final regression, screenshots) | -4 to -5 |
| Approval waits (3 stages per unit, assumed 20 to 40 minutes each) | -3 to -4 |
| **Build capacity** | **about 25** |

This depends on how fast you can answer. It also assumes I work through Monday without long idle gaps. If the cut-off is earlier on Tuesday, capacity drops by the hours lost.

## 2. WonderWorld effort

| Package | Hours |
|---|---|
| W0 Extract shared builders to `src/three/kit`, harness re-verified | 1.0 |
| W1 Village terrain, path, dressing, sky props | 2.0 |
| W2 Seven landmarks (about 40 minutes each, shared trim helper) | 4.0 to 5.0 |
| W3 Journey: chapters, rail keys, eight atmosphere keys, bloom tuning | 1.5 |
| W4 Wake and enter, plaques with live data, cast in the square | 2.5 |
| W5 Page integration, sections moved, 2D alternative, strings, mobile layout | 1.5 |
| W6 Unit and browser tests, performance capture, regression, screenshots, fixes | 3.0 |
| Visual iteration after your review | 1.5 to 3.0 |
| **Total** | **13 to 18** |

## 3. What can be finished before the deadline

| Outcome | Likelihood | What it needs |
|---|---|---|
| WonderWorld complete, tested, approved | High | Approvals within about 30 minutes each, starting Monday morning |
| Packaging and a clean final regression on Tuesday | High | Protected time, no new feature work after Tuesday morning |
| **One more module fully upgraded (Dreamland Explorer)** | Medium | WonderWorld done by Monday evening, and its own spec, plan and gate (about 6 to 9 hours plus approvals) |
| Two more modules | Low | Not realistic without cutting quality |
| All seven | Not possible | Remaining demand is 53 to 74 hours (section 4) |

The other modules keep working exactly as today, with the foundation's site-wide Fredoka and their existing 3D scenes. I will not describe them as upgraded.

## 4. Plan for the remaining seven (proposed order, with reasons)

| Priority | Module | Immersive concept | Reuses | Hours |
|---|---|---|---|---|
| 1 | **04 Dreamland Explorer** | A journey from the globe down into each of the five lands. The five destination 3D scenes and the MapLibre globe already exist, so the work is the scroll journey and the transitions | `WorldStage`, `AtmosphereRig`, the existing `environments/*`, `Pickable`, kit builders | 6 to 9 |
| 2 | **02 HappyHaunts** | A "Friend Meadow": your characters live and wave in a meadow, you dress and pose them in place | `useCast`, `CastActor`, `CharacterModel`, kit | 7 to 10 |
| 3 | **07 Memory Garden** | A night garden that grows as you plant memories, scroll to walk through the seasons | `plantKit` draft (235 lines), kit terrain, fireflies, glow | 7 to 10 |
| 4 | 05 Kindness Carnival | A carnival of lanterns you light and release | kit, `Pickable`, fireworks as glow points | 7 to 10 |
| 5 | 03 PumpkinFamilies | A cosy lane of homes, one per family, with a family tree you walk along | cast, kit builders, `SignText` | 8 to 11 |
| 6 | 06 Imagination Studio | A floating workshop where you place and paint with real tools | kit; needs the deferred drag and snap tools | 9 to 12 |
| 7 | 08 WonderFest | A festival square with stages and parades of your friends | cast, kit, WonderWorld's festival stage landmark | 9 to 12 |
| | **Total** | | | **53 to 74** |

Why this order: Dreamland has the most existing 3D to reuse and is the module judges are most likely to open next. HappyHaunts is the core creative loop and showcases the cast. Memory Garden has a draft kit and a strong emotional pitch. The last four need new interaction systems (drag, snap, drawing) that the foundation deferred, so they cost the most.
Everything after priority 1 is after the deadline unless WonderWorld finishes early. These stay on the roadmap. None of the original vision is dropped.

## 5. Proposed schedule

| When | Work | Needs from you |
|---|---|---|
| Sun 29 Nov late | Spec presented (now) | Read it. Answer D1 to D7 if you can. |
| Mon 30 Nov 08:00 to 08:30 | Implementation plan presented | `SPECIFICATION APPROVED` first |
| Mon 30 Nov 09:00 to 21:00 | W0 to W6 build, with a screenshot check at the end of W2 and W4 | `IMPLEMENTATION APPROVED` |
| Mon 30 Nov 21:00 to 23:00 | Gate report, screenshots, test results | Your review and `FINAL COMPLETION APPROVED` |
| Tue 1 Dec morning | Fixes from your review. Start Dreamland only if Monday finished on time. | Quick feedback |
| Tue 1 Dec afternoon | Packaging only: production build, final regression, notes | none |

## 6. Cut list if time runs short (reported, never applied silently)

In this order, each needing your agreement:
1. Fewer cast actors in the village (4 to 2).
2. Landmark wake effects reduced to glow only (keep the resident wave).
3. Plaques on three landmarks instead of six.
4. Floating islands and butterflies from the old hub dropped.
5. Shorter journey (eight stops kept, less scroll).
I will not cut: the seven unique landmarks, the night sky blend, wake and enter, accessibility, the 2D alternative, any preserved feature.
