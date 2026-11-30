# HappyHaunts: open items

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
