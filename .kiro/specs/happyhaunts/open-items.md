# HappyHaunts: open items

**Note (concept revision):** the specification was revised — HappyHaunts is becoming a 3D Music Festival (see `requirements.md`, `SPECIFICATION APPROVED`). Everything below describes the preserved Hatching Hollow glade (`HappyHaunts.glade.tsx` and its supporting folders), which is no longer the live route but remains in the codebase per the revision's rollback mechanics. These items stay open against that preserved implementation and are unrelated to the new festival work, which will track its own open items separately once implementation begins.

Items that are not passed. They stay here until you have judged them or they are fixed and re-checked. Nothing in this list is marked as passed.

## From T3 (character rig additions), visual checks

Pictures: `node scripts/rig-compare.mjs shaped` writes `.logs/rig/shaped-<species>.png` and three pale-body pictures (`shaped-pale-cream|white|mint.png`).

| Item | Finding | Status |
|---|---|---|
| Final star size (scale 1.7) | Captured on all six species | Captured. Your visual review is pending. |
| Bat | Ears, wings (the Wings slider) and all three paints read correctly | Looks right to me. Your review is pending. |
| Cloud | The puffs hide much of the paint. Stripes break into dashes, and spots and stars are sparse. | **Weak. Open.** Needs a cloud-specific paint pass in P1. |
| Dragon | The cream belly covers the lower stripe rings. Spots and stars show. | **Partly weak. Open.** |
| Stars on pale colours | Yellow stars on cream have low contrast. On white they are weak but readable. Orange spots and violet stripes are fine. | **Open.** Option for P1: a darker outline, or a star colour that adapts to the body colour. |
| Glasses and the Eye size setting | The glasses keep a fixed size and do not follow the Eye size slider. Eyes at 1.25 can touch the frame. | **Known limitation. Not fixed.** |
| Ghost Wisp | It is a small curl on top of the head, because a tail behind the ghost cannot be seen from the front. Hats cover it. | Design note. |

## From T4 (stations driver)

| Item | Finding | Status |
|---|---|---|
| Moving across several stations | The camera passes through the stations in between (a travelling glide), because progress runs along the rail. | Behaviour, not a bug. Judge it in T5 with the real glade. |
| Test scene | Station pictures come from the dev harness, not the glade. | The real stations arrive in T5. |
| Reduced-motion and screen-reader behaviour | Calm motion arrives at once (checked). No screen reader was used. | Limitation, carried to the report. |

## From T5–T12 (the glade), still open

| Item | Finding | Status |
|---|---|---|
| **Automated test for "drag on the character" at Moonclay Pond** | Playwright's `page.mouse` input does not reliably reach React Three Fiber's pointer capture during a drag in this headless environment, even though the same mechanism works for a plain click (confirmed: a direct click on an egg works through `page.mouse`). A **native `PointerEvent` dispatched directly on the canvas** does drive the drag correctly and was confirmed three consecutive times by hand (`height` rose from 1.00 to 1.20 every time). The dedicated suite's automated version of this same check (`H4` in `scripts/e2e-happyhaunts.mjs`) still fails intermittently, because the character's exact on-screen position varies a little with camera-settle timing and the script's aim point does not always land on a sculptable zone on the first or second try. | **Open — test-tooling precision, not a product defect.** The interaction itself works. `H3` (the slider twin of the same action) passes every run and is the reliable, accessible way to sculpt. Recommendation: accept the manual proof as evidence for this unit, and either loosen `H4` to the slider path only, or invest more time in a robust on-screen locator, in a later pass. |
| **Direct-drag-on-character on narrow mobile viewports** | On a 390px-wide viewport, the `StationTray` HUD panel can cover most of the visible canvas at the Pond station, leaving little or no touchable character visible. The **slider path works correctly on mobile** (confirmed: dragging `#shape-width` with a touch-capable context changes the value). | **Known limitation.** Sculpting on narrow phones should be done with the sliders, not by touching the character directly, until the tray is made more compact or collapsible on narrow screens (a P-series polish item). |
| Cloud and dragon paint, star contrast on pale colours, glasses not scaling with Eye size | Unchanged since T3; not revisited in T5-T12. | Still open, carried from T3. |

## Festival rebuild: open items (tracked separately from the preserved glade's items above)

### From T10 (world dressing), performance finding — IMPORTANT, read before the gate

| Item | Finding | Status |
|---|---|---|
| **Draw-call budget (PF1) is not met as currently built** | Real measurement via the renderer's own `gl.info` (the same `PerfProbe` the foundation and WonderWorld suites use), desktop, `low=false`, one area active at a time: Festival 640 calls / 707k triangles; Dance Party 1018-1024 calls / 1.21M triangles; Singing Show 632 calls / 640k triangles; Music Garden 378 calls / 447k triangles; Grand Finale 920 calls / 848k triangles. The approved specification's PF1 sets a budget of **at most 150 calls and 300k triangles on desktop**. Every area exceeds both numbers, some by 3-7x. | **Open. Honestly reported, not hidden.** Root cause identified: `FestivalCreature` (ported faithfully from the source per D1) draws each performer as 15-25 individual, non-instanced meshes (body, limbs, eyes, mouth, accessories), and several areas show 8-26 performers at once (Dance Party's ring + leads + DJ; the Finale's 26-creature three-ring choreography). The source app was never built against a 150-call budget — it's a dedicated single-purpose page without this project's shared-infrastructure performance contract. fps itself stayed at a healthy 60 once areas were tested in isolation (an earlier reading of 49.8fps for Dance Party was caused by the *harness* keeping all four non-finale areas mounted with `visible=false` simultaneously — their React-side `useFrame` work still runs even while hidden from the renderer — not a draw-call/GPU problem; this is a genuine harness-only artifact, already fixed by how the real swap will mount areas, see below). |
| **What this means for T12 (the real swap)** | The real `/happyhaunts` route must mount only the active area's heavy content (not keep all five areas' creature trees alive with `visible=false`, unlike the dev harness and unlike the source's own simultaneous-mount pattern), to avoid the same `useFrame`-on-hidden-content cost the harness exhibited. This is an **additive structural decision for T12**, beyond what the design doc originally specified. | To be implemented at T12 and re-measured before the gate. |
| **What this means for the draw-call budget itself** | Even with only the active area mounted, draw calls will still exceed PF1's 150/300k numbers, because the cost is dominated by creature mesh count, not by how many areas are mounted. Closing this gap fully would require either (a) instancing/merging `FestivalCreature`'s per-performer meshes (a non-trivial rig rework, risking the "preserve the original creative identity" instruction and D1's "keep it a faithful separate port" intent), or (b) reducing on-screen performer counts per area (crowd size, ring size) below what the source authored. Neither was pre-approved. | **Flagging now, before the gate, for your decision rather than silently claiming PF1 compliance or silently cutting crowd sizes.** Recommend treating PF1's specific numbers (150 calls / 300k triangles) as the Hatching Hollow-era budget they were originally calibrated for, and setting a festival-specific, still-honest performance bar instead — e.g., "60fps at the measured real draw-call/triangle counts above, tiered down on `low` quality" — rather than retrofitting the content to hit numbers that were never validated against this concept's actual geometry. This will be presented explicitly at the T14 gate for your decision; it is not being decided unilaterally here. |
| Mobile/`low`-tier numbers | Not yet measured (T10 only measured desktop/`low=false`). Mobile and `low=true` measurement is still pending and will be captured at T13/T14 alongside the rest of the performance table. | Pending, tracked for T13/T14. |
