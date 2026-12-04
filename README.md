<img width="2752" height="1536" alt="Gemini_Generated_Image_3ksvnx3ksvnx3ksv (3)" src="https://github.com/user-attachments/assets/ea51d27c-1c7f-425c-addf-e251332d0c0c" /><img width="2752" height="1536" alt="Gemini_Generated_Image_3ksvnx3ksvnx3ksv (2)" src="https://github.com/user-attachments/assets/e851aace-73c0-4e01-8fec-65f3da801a31" /># HALLOWONDER – The Happier Side of Halloween
<img width="2752" height="1536" alt="Gemini_Generated_Image_3ksvnx3ksvnx3ksv" src="https://github.com/user-attachments/assets/25ad5043-ac43-4a20-8969-0cae1016e57d" />


An immersive, child-friendly 3D web universe: friendly ghosts, pumpkin families, kindness, creativity, and a **WonderMap** globe that shows how real communities around the world celebrate, remember and share happiness. *One World, Many Celebrations, Endless Happiness.*

Built with React 18, TypeScript, Vite, Tailwind CSS v4, React Router, Three.js + React Three Fiber + drei, Framer Motion, GSAP, MapLibre GL JS, and optional Firebase (Auth + Firestore).

## The eight modules
| # | Module | What you can do |
|---|---|---|
| 01 | **WonderWorld** | 3D landing village with a portal, hub with seven doorways, gateway to WonderMap |
| 02 | **HappyHaunts** | Create/edit/copy/delete friendly characters with a live 3D preview; starter friends inspired by places |
| 03 | **PumpkinFamilies** | Imaginary families, homes, interactive family tree, positive family activities |
| 04 | **Dreamland Explorer** | Five fantasy lands in 3D + **WonderMap** (3D globe, flat MapLibre map, festival calendar) |
| 05 | **Kindness Carnival** | Daily/friendship/sharing/helping/appreciation activities, lantern string, badges (no scores or timers) |
| 06 | **Imagination Studio** | Pumpkin, costume and house designers with destination-inspired starting points; personal gallery |
| 07 | **Memory Garden** | Private memory cards that grow into a 3D garden; water daily; achievement lanterns |
| 08 | **WonderFest** | Costume showcase, pumpkin festival, performances, world celebrations, seasonal fun, messages |

### WonderMap destinations
London (UK) · Dublin (Ireland) · Salem (USA) · Mexico (Día de Muertos) · Tokyo (Japan). Each has a dedicated procedural 3D environment, ambient sound, a fictional local character, discoverable objects, activities and **sourced** facts. Every statement is labelled *verified fact*, *documented tradition*, *fictional character* or *imaginary fun*. Día de Muertos is presented as its own tradition, never as Halloween.

## Quick start
```bash
npm install
npm run dev          # http://localhost:5173
```
No configuration is needed. Without Firebase variables the app runs in **Local Demonstration Mode**: everything is saved in your browser (`localStorage`) and nothing leaves the device.

### Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Serve the build (`npx vite preview --port 4173`) |
| `npm run typecheck` | TypeScript only |
| `npm test` | Unit tests (geo maths, validation, i18n) |
| `npm run validate:content` | Validates destination JSON (schema, sources, guardrails). Add `-- --online` to check source URLs |
| `npm run e2e` | Browser smoke test (needs Chrome/Edge + a running preview on :4173). Set `GPU=1` to use the real GPU; software WebGL is very slow with the 3D homepage |

## Enabling Firebase (optional cloud sync)
1. Create a Firebase project; enable **Authentication → Anonymous** and **Email/Password**, and create a **Firestore** database.
2. Copy `.env.example` to `.env.local` and fill in the six `VITE_FIREBASE_*` values (web-app identifiers; never commit real ones).
3. Deploy `firestore.rules` (each explorer can only read/write `explorers/{their uid}/…`).
4. Restart `npm run dev`. The nav shows “☁️ Cloud sync”. A grown-up can add an email/password in **Grown-ups corner** so the explorer can return on another device.

The Firebase path is implemented and type-checked but has **not been exercised against a live Firebase project** in this build. Verify it with your own project before relying on it.

## Map data and network use
* The globe uses Natural Earth 110m country polygons (public domain), shipped locally in `public/data/countries.geojson` (rebuild with `node scripts/prepare-geo.mjs`). It works offline.
* The flat map layers OpenStreetMap-compatible raster tiles over the same local GeoJSON. If tiles fail or you are offline, a notice appears and the simple country map stays usable. Set `VITE_MAP_TILES_URL` to use your own tile provider; the public OSM tile server has a [usage policy](https://operations.osmfoundation.org/policies/tiles/) that does not suit heavy traffic.

## Adding a new country or festival (no rebuild)
1. Copy `public/content/destinations/london.json` to `public/content/destinations/<id>.json` and edit it (coordinates must be real; every factual statement needs `sourceIds`; keep fiction in `narrative` and `imaginary`).
2. Add `"<id>"` to `public/content/destinations/index.json`.
3. Run `npm run validate:content`.
4. Optional: a dedicated 3D scene. Create a component in `src/three/environments/` and register its `sceneId` in `registry.tsx`. Without one, a generic autumn scene is used.

## Project structure
```
.kiro/            specs (requirements/design/tasks), steering, hooks
docs/             Kiro environment assessment
public/content/   destination JSON (data, not code)
public/data/      Natural Earth GeoJSON
scripts/          content validator, geo prep, e2e smoke test
src/
  components/     ui + layout
  content/        modules, characters, kindness, studio, families, festival, fantasy, memory
  features/
    wondermap/    map rendering only (globe, MapLibre, calendar)
    destination/  story engine pieces (labels, sources, activities)
  modules/        one folder per module page
  services/       content loader, repository (local/Firestore), audio, firebaseBackend
  store/          Zustand stores
  three/          SceneCanvas (fallbacks), props, characters, scenes, environments
```

## Child safety, privacy and accessibility
* Nickname + emoji avatar only; grown-up consent checkbox; no chat, comments or public sharing; text fields reject links, emails and phone numbers.
* Grown-ups corner: privacy summary, download all data, delete everything.
* Keyboard navigation, skip link, focus rings, labelled 3D regions with text/list alternatives, calm-motion setting plus `prefers-reduced-motion`, sound off by default, no flashing effects.
* 3D falls back to illustrated 2D when WebGL is missing, fails, or is forced off with `?nogl=1`. `?quality=low|medium|high` overrides the quality tier.
* This project does **not** claim compliance with COPPA, GDPR-K or any other law. It has not been audited.

  ![Uploading Gemini_Generated_Image_3ksvnx3ksvnx3ksv (3).png…]()


## Languages
UI strings go through `src/lib/i18n.ts` (English complete, Tamil starter set that falls back to English). Tamil text should be reviewed by a fluent speaker. Story content is English; the data model is ready for per-field translations.

## Known limitations
* Tamil covers only a few menu strings.
* Firebase mode is untested against a live project.
* 3D assets are procedural and stylised, not photoreal. Sound is synthesised, not recorded music.
* Heavy 3D pages run slowly in software-rendered browsers; real GPUs are fine.
