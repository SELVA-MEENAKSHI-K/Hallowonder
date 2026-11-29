---
inclusion: always
---

# Mandatory Module-by-Module Approval Workflow

This workflow is permanent. It applies to the shared foundation and to all eight modules. It overrides any urge to "keep going".

## Units of work and their order

0. Shared foundation (spec: `.kiro/specs/immersive-universe/`)
1. WonderWorld
2. HappyHaunts
3. PumpkinFamilies
4. Dreamland Explorer
5. Kindness Carnival
6. Imagination Studio
7. Memory Garden
8. WonderFest

The order changes only with the owner's explicit approval. Work on one unit at a time. Never run two units in parallel.

## Three separate approvals for every unit

| Stage | The agent does | The agent then STOPS until the owner writes |
|---|---|---|
| 1. Specification | Presents the complete specification for the unit | `SPECIFICATION APPROVED` |
| 2. Implementation plan | Presents the implementation plan | `IMPLEMENTATION APPROVED` |
| 3. Build, test, present | Implements only that unit, runs the whole completion gate, presents screenshots or a live preview, test results, known limitations and completed features | `FINAL COMPLETION APPROVED` |

- The next unit's specification stage may begin only after the previous unit's `FINAL COMPLETION APPROVED`.
- Approvals are never transferable. Approving one stage, one unit, or part of a document approves nothing else.
- Silence, partial feedback, "looks good" or praise is NOT approval. If wording is ambiguous, ask.
- Do not proceed automatically under any circumstances.

## What is allowed before approval

- Before `SPECIFICATION APPROVED`: read-only inspection, and writing the specification itself.
- Before `IMPLEMENTATION APPROVED`: no application code, no dependency changes, no scene files, no placeholder scenes.
- Never create placeholder scenes for modules that are not the current unit.
- Build only the shared systems that the current unit needs, or that future modules cannot do without. Do not pre-build other modules' features.

## Completion gate (every unit must pass all eight)

1. Visual experience review (the owner judges)
2. Character and object interaction tests
3. Animation tests
4. Desktop and mobile tests
5. Data persistence tests
6. Accessibility checks
7. Performance checks (real fps, draw calls and triangles)
8. Regression tests for every previously completed unit, plus `npm run typecheck`, `npm test`, `npm run validate:content`, `npm run build` and the browser regression

A unit is not complete because its 3D scene renders.

## Every module must also satisfy

- Its own unique 3D environment and its own distinct creative interaction.
- A complete animated experience, not an ordinary form-based or card-based primary experience.
- Preserved existing functionality and saved data.
- Reuse of shared technical systems without repeating the same user experience.
- Compatibility with every previously completed unit.

## Safety net

- Never use Revert Changes, `git reset`, `git checkout` over work, or any destructive command unless the owner asks.
- Commit to Git only when the owner approves. Never commit on the agent's own initiative.
- Always state known limitations honestly, including that mobile checks are browser emulation unless a real device was used.
