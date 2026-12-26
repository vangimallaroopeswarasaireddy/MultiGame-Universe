# MultiGame Universe

**Play Together. Compete Everywhere.**  
**Platforms:** Web and Android **ONLY** (no iOS, no Apple Sign-In).

Unified multi-game gaming platform built with free and open-source technologies featuring **14 playable games on BOTH Web and Android**, **41 modes**, **8 seeded achievements**, **Guest + Google OAuth + Email/Password** authentication, **5 server-authoritative online multiplayer games + Quick Match**, **Friends & Match History**, **Admin moderation console**, **PWA installability**, and **PostgreSQL + Prisma**.

## Tech Stack

- **Monorepo:** `pnpm` workspaces + Turborepo
- **Web (`apps/web`):** React 19, Vite 6 (route code splitting), TypeScript (strict), Tailwind CSS v4, PWA manifest + service worker
- **Android (`apps/mobile`):** React Native + Expo SDK 53, TypeScript (strict), React Navigation (Android ONLY, **14/14 playable screens**)
- **Backend (`apps/api`):** NestJS 10, Node.js, Socket.IO, `class-validator`, Helmet, Throttler, Swagger UI (`/api/docs`)
- **Database (`database/prisma`):** PostgreSQL 16 + Prisma ORM (`User`, `Profile`, `Session`, `OAuthAccount`, `Game`, `GameMode`, `GameRoom`, `RoomPlayer`, `RoomMessage`, `UserGameStat`, `Notification`, `Tournament`, `AuditLog`, `GameMatch`, `MatchMove`, `Friendship`, `BlockedUser`, `PlayerReport`, `Achievement`, `UserAchievement`, `GameLevelProgress`)
- **Shared Packages:** `shared`, `api-client`, `design-system`, `game-engines` (with `chess.js` FIDE engine + `multiplayer.ts`), `game-ui`
- **Auth:**
  - **Guest mode** (client-side display name for local/AI/puzzle play)
  - **Email & Password** (`POST /api/v1/auth/register`, `POST /api/v1/auth/login`) using Node `crypto.scrypt` with per-user random salt + timing-safe comparison
  - **Google OAuth 2.0** ID token verification via `google-auth-library`
  - Revocable SHA-256-hashed PostgreSQL sessions (never simulated)
- **Testing & CI:** Vitest (`11` suites / `56` tests), Supertest, Playwright E2E config (`tests/e2e/smoke.spec.ts`), ESLint 9, TypeScript strict mode, GitHub Actions (`.github/workflows/ci.yml`)

## 14 Seeded Games (14/14 Playable on Web & Android)

| # | Game | Slug | Category | Mode & Highlights | Online Multiplayer | Android |
|---|---|---|---|---|---|---|
| 1 | Chess | `chess` | Strategy | FIDE rules (`chess.js`), vs `Navadeep` AI, local 1v1, draw/resign/PGN | **Authoritative 1v1** | **Playable** |
| 2 | Ludo | `ludo` | Board | 2–4P race, vs `Rohan`/`Sai`/`Sasidhar`, server-rolled dice | **Authoritative 2–4P** | **Playable** |
| 3 | Tic Tac Toe | `tic-tac-toe` | Casual | vs `Rohan`/`Sai`/`Sasidhar`, local 1v1 | **Authoritative 1v1** | **Playable** |
| 4 | Carrom | `carrom` | Sports | 2D disc physics, Queen cover, vs `Rohan` AI, local 1v1 | Local/AI | **Playable** |
| 5 | Snake | `snake` | Arcade | Slow/Classic/Turbo, Arrows/WASD/Space & touch D-pad | Solo | **Playable** |
| 6 | Prism Cards | `prism-cards` | Cards | Original 108-card game, viewer-filtered hands, vs `Rohan`/`Sai`/`Sasidhar` | **Authoritative 2–4P** | **Playable** |
| 7 | Sudoku | `sudoku` | Puzzle | Unique-solution generator, notes/hints, **270 levels** (synced when signed in) | Solo | **Playable** |
| 8 | 2048 | `2048` | Puzzle | 4×4 slide/merge, undo, Arrows/WASD & touch D-pad | Solo | **Playable** |
| 9 | Quiz | `quiz` | Trivia | 30 original questions, 5 categories, hidden answers until reveal | **Authoritative 2–8P** | **Playable** |
| 10 | Pool / Billiards | `pool` | Sports | 8-ball 2D physics, vs `Sai` AI, local 1v1 | Local/AI | **Playable** |
| 11 | Arrow Puzzle | `arrow-puzzle` | Puzzle | Reverse-escape solvable grids (`4×4 → 8×8`), **270 levels** (synced) | Solo | **Playable** |
| 12 | Block Blaster | `block-blaster` | Puzzle | Endless 8×8 polyomino puzzle, blast preview & combos | Solo | **Playable** |
| 13 | Bubble Shooter HD 3 | `bubble-shooter` | Arcade | Original procedural bubbles, ricochet preview, **270 levels** (synced) | Solo | **Playable** |
| 14 | Merge Block | `merge-block` | Puzzle | Endless `4×4 / 5×5 / 6×6 / 8×8` click & drag-chain merge | Solo | **Playable** |

## Quick Start

```bash
# 1. Install workspace dependencies
pnpm install

# 2. Configure local environment variables (never commit .env)
cp .env.example .env

# 3. Start PostgreSQL 16 locally (via Docker Compose)
docker compose up -d postgres

# 4. Generate Prisma client, apply migrations, and seed 14 games (41 modes) + 8 achievements
pnpm db:generate
pnpm db:deploy
pnpm db:seed

# 5. Start API + Web (run mobile separately)
pnpm dev:api       # NestJS API on http://localhost:3000/api/v1 & Swagger at /api/docs
pnpm dev:web       # React + Vite on http://localhost:5173
pnpm dev:mobile    # Expo Android app (Android Emulator or Expo Go on Android)
```

## Verification Commands

```bash
pnpm build         # Build shared packages, database, API, and Web
pnpm lint          # ESLint 9 across the monorepo
pnpm typecheck     # TypeScript strict typecheck across workspaces
pnpm test          # 11 Vitest suites (56 tests: engines, multiplayer, social, security, API)
pnpm check:android # Verify Expo config targets Android ONLY
```

## Documentation

- [AI.md](./AI.md) — Operating guide for AI coding agents
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Monorepo boundaries and roadmap
- [docs/DATABASE.md](./docs/DATABASE.md) — Prisma schema, migration, and seed workflow
- [docs/API.md](./docs/API.md) — REST API v1, Swagger, and Socket.IO contract
- [docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md) — Guest, Email/Password & Google OAuth 2.0 setup
- [docs/SECURITY.md](./docs/SECURITY.md) — Security controls and hygiene
- [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) — Free-tier hosting, limits, and Android APK build
- [docs/GAME_RULES.md](./docs/GAME_RULES.md) — Rules overview for all 14 games
- [docs/TESTING.md](./docs/TESTING.md) — Testing strategy & QA commands
- [docs/ROADMAP.md](./docs/ROADMAP.md) — Milestone progress tracker
- [docs/CONTRIBUTING.md](./docs/CONTRIBUTING.md) — Contribution guidelines
