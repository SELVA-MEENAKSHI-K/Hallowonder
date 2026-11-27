# Coding Standards

- TypeScript `strict`. No `any` unless commented. Shared types live in `src/types.ts`.
- Function components + hooks. One exported component per file, PascalCase file names; helpers camelCase.
- Never hardcode secrets. Read config from `import.meta.env.VITE_*` only.
- Every button must perform a real action. No decorative buttons.
- Every interactive element is keyboard reachable with a visible focus ring and an accessible name.
- Animations must honour `prefers-reduced-motion` (use `useMotionOK()` / `useReducedMotion`). No flashing faster than 3 times per second.
- Never import `firebase/*` outside `src/services/firebase*`.
- 3D: reuse geometries/materials (`useMemo`), cap `dpr`, avoid per-frame allocations, dispose via R3F.
- Validate user input at the form boundary (length limits, trimmed, no URLs or contact info in names).
- Before finishing a change run: `npm run typecheck`, `npm run validate:content`, `npm test`, `npm run build`.
