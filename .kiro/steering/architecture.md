# Architecture Steering

- Stack: React 18, TypeScript (strict), Vite, Tailwind CSS v4, React Router 6, Zustand, Three.js + React Three Fiber + drei, Framer Motion, GSAP (only for the landing camera dive), MapLibre GL JS, Firebase (Auth + Firestore, optional).
- Folders: `src/lib` (pure helpers), `src/services` (content, auth, repository, audio), `src/store`, `src/components` (ui, layout), `src/three` (props, scenes, environments), `src/modules/<name>` (one folder per module), `src/features/wondermap` (map rendering, kept separate from storytelling), `src/features/destination` (story engine).
- **Separation:** map rendering (`features/wondermap`) knows only coordinates and markers. Destination storytelling (`features/destination`) knows only destination records. They meet in `modules/dreamland`.
- **Content is data.** Destinations are JSON in `public/content/destinations` listed by `index.json`. Adding a country = add a JSON file + one line in the index. 3D scenes are looked up by `environment.sceneId` in `src/three/environments/registry.ts`; unknown ids fall back to a generic autumn scene.
- **Persistence:** all user data goes through the `Repository` interface (`src/services/repository.ts`). `LocalRepository` (localStorage, default) and `FirestoreRepository` (when env vars exist). Components never import Firebase directly.
- **Capability fallbacks:** `src/lib/device.ts` decides `webgl` / `quality` / `reducedMotion`. Every `<Canvas>` is mounted through `SceneCanvas`, which provides an error boundary, a loading state and a 2D fallback.
- Code-split by route with `React.lazy`; three, maplibre and firebase are separate chunks.
