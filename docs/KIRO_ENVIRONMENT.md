# Kiro Environment Inspection & Compatibility Assessment

Inspected on 2026-11-23 from within the Kiro workspace.

## Installed Powers
| Power | What it provides | Used? | Reason |
|---|---|---|---|
| `kironomics` | Usage tracking, leaderboards, badges | No | Developer gamification; not part of the product and a leaderboard would contradict the product's no-competition rule for children. |
| `supabase-hosted` | Supabase MCP (Postgres, auth, storage, edge functions) | No | The required backend is **Firebase** (Auth + Firestore). Supabase would add an unrequested second backend. |

## MCP integrations
Only the `supabase` server (via the Supabase power) is available. No MCP servers for Firebase, map data, 3D, testing or documentation were found. No such integrations were invented.

## Resulting approach
- **Frontend / 3D / mapping / Firebase:** direct npm libraries (React, R3F, drei, MapLibre, Firebase SDK) with docs consulted through web search.
- **Research:** web search used to verify festival facts, with sources stored in destination JSON.
- **Testing:** Playwright (`playwright-core` driving the installed Microsoft Edge) + Vitest, run via npm scripts.
- **Kiro features used:** specs (`.kiro/specs/hallowonder`), steering (`.kiro/steering/*.md`), hooks (`.kiro/hooks`).
- If a Firebase power or MCP server becomes available later, it could be used to deploy `firestore.rules` and inspect data.
