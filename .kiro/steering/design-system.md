# Design System Steering

## Palette (CSS variables in `src/index.css`)
Pumpkin orange `#ff8a1f`, lavender `#b9a4ff`, magical violet `#7c4dff`, golden yellow `#ffd24a`, pastel pink `#ffb3d1`, mint `#8fe3c0`, midnight sky `#1c1450` (sky only, never UI surface text colour).

## Typography
Headings and UI use Fredoka, loaded from local files in `public/fonts` (Latin only; Tamil falls back to the system font). No external font requests. Fallbacks: `ui-rounded`, `Trebuchet MS`. Body ≥ 16px, line-height 1.5. Contrast ≥ 4.5:1 for text.

## Shapes & motion
Large radii (20–32px), soft glows, glass panels (`.glass`). Buttons min 48px touch target. Motion is gentle: springs, floating, no strobing.

## Module identities
01 WonderWorld violet/gold · 02 HappyHaunts mint/pink · 03 PumpkinFamilies orange/cream · 04 Dreamland sky-blue/lavender · 05 Kindness Carnival pink/gold · 06 Imagination Studio lavender/mint · 07 Memory Garden mint/golden · 08 WonderFest magenta/orange. Defined in `src/content/modules.ts`.
