# HALLOWONDER – Design

## 1. Architecture overview
Single-page React app (Vite). Optional Firebase backend. No custom server.

```
┌─────────────── React app ───────────────┐
│ Router ── pages/modules (lazy)          │
│  ├─ components/ui + layout              │
│  ├─ three/ (SceneCanvas, props, scenes) │
│  ├─ features/wondermap  (map rendering) │
│  ├─ features/destination (story engine) │
│  └─ store (Zustand)                     │
│        │                                │
│  services: content · auth · repository  │
└────────┼────────────────────────────────┘
   public/content/*.json   Firebase (Auth + Firestore) | localStorage
```

## 2. Frontend
- **Routing** (React Router): `/` welcome, `/hello` profile gate, `/world` hub, `/happyhaunts`, `/families`, `/dreamland`, `/dreamland/place/:id`, `/dreamland/world/:destinationId`, `/kindness`, `/studio`, `/memory`, `/wonderfest`, `/grownups`, `*` not found.
- **Module navigation:** top bar (desktop) + bottom tab bar/drawer (mobile), module colour identity from `content/modules.ts`, Back buttons on every deep page.
- **State:** Zustand `useApp` (profile, collections, progress, toasts) and `useSettings` (sound, motion, language, quality). Persisted settings in localStorage.
- **i18n:** `t(key)` with `en` complete and `ta` partial; falls back to English. Narrative content uses `LocalizedText = string | {en, ta?}` ready for translation.

## 3. Backend & data
`Repository` interface:
```
listCollection(profileId, name) / upsert(profileId, name, item) / remove(...)
getProgress / saveProgress / wipe(profileId)
```
- **LocalRepository:** keys `hw.v1.<profileId>.<collection>`.
- **FirestoreRepository:** `explorers/{uid}` (profile), `explorers/{uid}/characters|families|creations|memories/{id}`, `explorers/{uid}/progress/main`.
- **Security rules** (`firestore.rules`): only the signed-in uid can read/write its own subtree; field-size limits.
- Firebase Storage is not needed: all art is procedural parameter data, so no images/PII are uploaded.

### Data relationships
Explorer 1─* Character; Explorer 1─* Family 1─* FamilyMember(optionally → Character); Explorer 1─* Creation(kind: pumpkin|costume|house); Explorer 1─* Memory(→ optional destinationId); Explorer 1─1 Progress {kindness[], badges[], discoveries[], destinations{}, wateredOn}.

## 4. Destination content model (`public/content/destinations/<id>.json`)
```
destinationId, country, countryCode, city, latitude, longitude,
celebrationKind, festivalName, festivalDateInformation{summary, calendar[{month,day,endDay?,label}]},
culturalDescription (Statement[]), historicalContext (Statement[]),
cities[{name,lat,lon,note,noteSourceIds}],
narrative{ title, characters[{id,name,species,color,intro,kind:'fictional-character'}], stages{...}, conclusion },
environmentAssetReferences{ sceneId, palette, ambient, props[] },
discoveries[{id,label,emoji,position,fact: Statement|null, imaginary?: string}],
interactiveActivities[{id,type,title,instructions,config,successMessage}],
verifiedSources[{id,title,publisher,url}]
```
`Statement = { text, kind: 'verified-fact'|'documented-practice'|'fictional-character'|'imaginary-scenario', sourceIds?: string[] }`.
`scripts/validate-content.mjs` enforces this schema (coordinates in range, source ids resolve, facts have sources, forbidden words).

## 5. 3D scene architecture
- `SceneCanvas` wraps R3F `<Canvas>`: capability check → error boundary → Suspense loader → 2D fallback. DPR clamp, `frameloop="demand"` when hidden.
- **Procedural props** in `three/props`: Pumpkin, Ghost (blink, wave, float), Lantern, Cloud, Butterfly, MagicTree, FloatingIsland, House, Portal, Stars/Sparkles (drei), Marigold, PapelPicado, DoubleDecker, ClockTower, Torii, etc.
- **Scenes:** `WonderWorldScene` (landing + dive), `HubScene`, `GlobeScene` (WonderMap), `CharacterPreview`, `PumpkinPreview`, `HousePreview`, `FantasyEnvironment` (5 Dreamland variants by data), `environments/{London,Dublin,Salem,Mexico,Tokyo}` (distinct architecture, lighting, animation), `MemoryGardenScene`, `FestivalScene`.
- **Hotspots:** data-driven discoverable objects rendered in each environment by one `Hotspots` component; each has a hover glow, click handler and keyboard-accessible HTML list alternative.
- **Transitions:** GSAP camera dive on landing; WonderMap uses an eased camera tween plus Framer Motion overlay when travelling.

## 6. Animation architecture
`useFrame` for continuous idle motion (float, blink, wave). Framer Motion for UI. GSAP only for the landing camera path. `useMotionOK()` gates all non-essential animation. Ambient lighting changes use slow sine-based colour/intensity drift (< 0.2 Hz).

## 7. Authentication flow
Open app → if no profile → `/hello` (nickname, avatar, grown-up consent) → `AuthService.createExplorer`.
Local: profile list in localStorage. Firebase: `signInAnonymously` then profile doc; optional `linkWithCredential(email/password)` on the Grown-ups page. Sign out → `/hello`.

## 8. WonderMap
- **Globe:** `features/wondermap/GlobeView`. Country polygons from `public/data/countries.geojson` drawn onto an equirectangular `CanvasTexture` (ocean gradient, land fill, borders), mapped on a sphere; atmosphere shell; markers positioned via `latLonToVector3`. `OrbitControls` for rotate/zoom (pinch on touch), camera tween to focus a lat/lon.
- **Flat map:** `features/wondermap/FlatMap` using MapLibre with a style combining local GeoJSON fill layers (always available) and OSM-compatible raster tiles (when online), markers from the same destination list. `map.on('error')` + `navigator.onLine` drive an offline banner.
- **Calendar:** `features/wondermap/FestivalCalendar`.
- Separation: map components accept `MapMarker[]` and callbacks only.

## 9. Error handling
Error boundaries per route and per canvas; toasts for persistence failures; content loader retries with localStorage cache; friendly empty states; 404 page.

## 10. Responsive strategy
Tailwind breakpoints; canvases use container height with `min-h`; quality tiers (`high`, `medium`, `low`) from `device.ts` (pointer type, memory, cores, screen) → particles count, DPR, shadows, antialias.

## 11. Performance
Lazy routes, manual chunks, instanced/low-poly meshes, shared geometries, no textures except one canvas texture for globe (2048×1024 desktop, 1024×512 mobile), `PerformanceMonitor` from drei lowers DPR on slow frames.

## 12. Security & privacy
No secrets in code; `.env.local` ignored. Input sanitiser blocks URLs/emails/phones. No third-party analytics. Only external requests: OSM tiles (when the flat map is open) and Firebase when configured. Content Security recommendations in README. Export/delete in Grown-ups page. No legal-compliance claims.
