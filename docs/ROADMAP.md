# Development Roadmap

## Completed
- **Milestone 1 — Foundation:** `pnpm` + Turborepo monorepo (`apps/web`, `apps/mobile`, `apps/api`, `packages/*`, `database/prisma`), PostgreSQL 16 + Prisma migrations, Swagger UI, CI workflow, Web + Android only (no iOS).
- **Milestone 2 — Tic Tac Toe (Full Stack):** Engine + exhaustive unbeatable minimax AI + local 1v1 + server-authoritative online 1v1 (Socket.IO + PostgreSQL `GameMatch`/`MatchMove`) + native Android screen.
- **14-Game Web Arena Expansion:** All 14 games genuinely playable on Web with compact `1280×720` layout, keyboard/mouse controls, named AI bots (`Rohan`, `Sai`, `Sasidhar`, `Navadeep`), **270-level ladder** (`Easy 1–60` → `Medium 61–130` → `Hard 131–200` → `Very Hard 201–270`) on Arrow Puzzle, Bubble Shooter HD 3 & Sudoku, and endless `4×4 / 5×5 / 6×6 / 8×8` Merge Block & Block Blaster.
- **Batch A — Auth, PWA & Performance:** Email + Password auth (`crypto.scrypt` salted hashing, timing-safe verify, rate limits, additive DB migration), PWA manifest + service worker, Vite lazy route splitting, synced docs & health metadata.
- **Batch B — Verified Chess & Docs:** `chess.js`-backed FIDE engine (threefold repetition, 50-move rule, insufficient material, stalemate, PGN export, resign/draw controls), `LICENSE`, `TESTING.md`, `ROADMAP.md`, `CONTRIBUTING.md`, updated `GAME_RULES.md` & `API.md`.
- **Batch C — Social & Ecosystem:** Migration `20261226180000_social_ecosystem` applied, 8 achievements seeded and verified live on `/achievements`, `SocialModule` backend, lazy `/friends`, `/achievements`, `/history` Web UI, signed-in monotonic 270-level progress sync (`PUT /api/v1/progress/:gameSlug`), and unit tests.
- **Batch D — Multiplayer Expansion:** Server-authoritative multiplayer engines for **all 7/7 competitive games** (**Tic Tac Toe, Chess, Ludo, Prism Cards, Quiz, Carrom, and Pool**) in `packages/game-engines/src/multiplayer.ts`, anti-cheat hidden-state sanitization, deterministic fixed-step physics simulation (Carrom & Pool), `actionId` idempotency, 60s reconnect grace timers, `POST /api/v1/rooms/matchmake`, Quick Match lobby buttons, and `OnlineMatchBoard.tsx`.
- **Batch E — Admin, Security & E2E Config:** Expanded Admin Console (`Catalog`, `Reports`, `Users`, `Quiz Bank`, `Audit Log`) with self-lockout prevention and session revocation on suspend, `tests/security.test.ts`, and Playwright E2E configuration (`playwright.config.ts` + `tests/e2e/smoke.spec.ts`).
- **Batch F — Android Parity (14/14) & Deployment Guide:** All **14 / 14 native Android game screens** implemented in `apps/mobile` sharing `@multigame/game-engines` (`pnpm check:android` & typecheck passing), plus updated free-tier limits & EAS APK checklist in `docs/DEPLOYMENT.md`.

## Remaining Release / Optional Tasks
- Run Playwright E2E suite (`pnpm add -D @playwright/test; pnpm exec playwright install chromium; pnpm exec playwright test`).
- Initialize Git (`git init`), commit cleanly (`.gitignore` excludes `.env` and `client_secret_*.json`), and rotate any previously shared Google OAuth client secret before deploying.
- Build and QA the Android preview APK via Expo EAS (`npx eas build --platform android --profile preview` in `apps/mobile`) or Android Emulator (`pnpm dev:mobile`).
- Add `HttpOnly` cookie session mode and Redis Socket.IO adapter if scaling beyond a single backend instance.
