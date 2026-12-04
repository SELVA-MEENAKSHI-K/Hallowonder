# HappyHaunts: Implementation Plan

**Status:** Superseded by the revised Music Festival concept (`SPECIFICATION APPROVED` for the revision). The plan below (T0–T13, P1) built the Hatching Hollow glade and is kept here as a historical record of completed, preserved work — it is not the plan going forward. It describes `HappyHaunts.glade.tsx` and its supporting folders exactly as they exist on disk today, preserved per the revised specification's D5/section 7.

**A new implementation plan for the Music Festival concept is being prepared separately and will replace this document's "current plan" status once presented. No code for the festival is written until that plan receives `IMPLEMENTATION APPROVED`.**

---

## Historical record: the Hatching Hollow implementation plan (completed through T12 + a visual polish pass; never reached `FINAL COMPLETION APPROVED`)

**Original status:** Presented (revised for the final D7 decisions). D1 yes, D2 yes, D3 yes, D4 yes, D5 no, D6 yes, D7 yes and applied, D8 deadline unconfirmed.

### 0. Scope that plan built (D7 applied)

| Area | Built |
|---|---|
| Egg hatching | Six eggs, three crack stages, hold or repeated press, the hatch, seven faraway starter eggs, `?new=1`. |
| Creature sculpting | Drag and slider twins for height, width, head, ears, tail, eyes and cheeks, body and costume colours, undo and reset. Paint choices: 4 (none, spots, stripes, stars). |
| Costume customisation | All 5 costumes and 8 accessories, 6 colours, 5 expressions, attach and detach. No mirror. |
| Dance teaching | Pads, 8 beat lanterns, teach, replace, remove, "Show me", bow, 3 tempos. 8 moves: Hop, Sway, Spin, Wave, Clap, Wiggle, Bow, Jazz hands. |
| World | Five stations about 9 units apart, a 0.7 s camera glide, a short friend walk. |
| Meadow | 2 friends visible at a time on every device, with Previous and Next friend buttons, and every friend in the accessible list. |

This plan's tasks T0 through T12, plus the P1 visual polish pass, were executed in full on `feature/happyhaunts` and verified against the full checks list (tsc, vitest 182/182, validate:content, build, foundation 31/31, WonderWorld 18/18, dedicated suite 19/20 with one documented Playwright-tooling limitation on H4). The 56-step smoke regression re-run after the polish pass, and the T13 gate/report step, were the two items still outstanding when the concept revision was requested. **No `FINAL COMPLETION APPROVED` was given for this plan.** Full task-by-task detail, the before/after rig pixel-compare methodology, the exact file list, and the risk register for this plan are preserved in git history on `feature/happyhaunts` for reference.

### Where this implementation lives now

- Entry point: `HappyHaunts.glade.tsx` (moved from the live `HappyHaunts.tsx` as part of the revision's rollback mechanics).
- Supporting folders: `glade/`, `hatch/`, `sculpt/`, `wardrobe/`, `dance/` under `src/modules/happyhaunts/`.
- All of the above are preserved, unrouted, and not imported by the live route. Making this version live again is a one-line import swap in `App.tsx`, per the revised specification's rollback mechanics (section 7 of `requirements.md`).
