# Testing Guide

MultiGame Universe uses **Vitest**, **Supertest**, **ESLint 9**, and **TypeScript strict mode**.

## Commands

```bash
pnpm typecheck          # Strict TypeScript check across all 8 workspaces
pnpm lint               # ESLint 9 across apps, packages, tests, and sw.js
pnpm test               # Run all unit, integration, and platform-restriction suites
pnpm build              # Build shared packages, API, and code-split Web bundle
pnpm check:android      # Validate Android-only Expo configuration
```

## Existing Test Suites

| Suite | Coverage |
| --- | --- |
| `tests/catalog.test.ts` | Canonical 14-game catalog integrity, statuses, bounds, modes, validators |
| `tests/game-engines.test.ts` | Registry blueprints, playable flags, hidden-state & physics flags |
| `tests/tic-tac-toe.test.ts` | Exhaustive alpha-beta minimax proof (never loses playing X or O), draws, wins |
| `tests/all-games.test.ts` | 2048, Snake, Sudoku uniqueness, Quiz, Prism Cards viewer filtering, Ludo, Chess (`chess.js`), Carrom/Pool physics & AI shots, Arrow Puzzle (Lv 1–270 8×8 solvability), Block Blaster, Bubble Shooter HD 3, Merge Block (`4×4/5×5/6×6/8×8`) |
| `tests/password.test.ts` | Per-user salted `scrypt` hashing and timing-safe verification |
| `tests/api-client.test.ts` | Typed REST client headers, errors, and payload mapping |
| `tests/api.integration.test.ts` | NestJS health/readiness, 14-game catalog, Google OAuth honesty (`503`), Email register/duplicate/login/wrong-password, RBAC & guest access |
| `tests/platform-restrictions.test.ts` | Enforces Web + Android only (no iOS / Apple Sign-In) |

## Planned QA Expansion

- Playwright E2E suite covering desktop (`1280×720`) and mobile Web viewports.
- Multi-client Socket.IO concurrency, replay-protection, and reconnect tests.
- Android emulator smoke test workflow for all future native screens.
