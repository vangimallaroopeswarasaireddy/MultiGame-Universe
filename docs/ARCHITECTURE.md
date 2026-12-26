# Architecture

## Monorepo Overview (`pnpm` + Turborepo)

```text
MultiGame-Universe/
├── apps/
│   ├── web/        React 19 + Vite + Tailwind CSS v4 (port 5173)
│   ├── mobile/     React Native + Expo SDK 53 (Android ONLY)
│   └── api/        NestJS 10 + Socket.IO + Swagger (port 3000)
├── packages/
│   ├── shared/         Types, DTOs, TEN_GAMES_CATALOG, GameEngine contract
│   ├── api-client/     Typed REST client shared by Web & Android
│   ├── design-system/  Obsidian theme tokens for Web & Android
│   ├── game-engines/   Engine registry & 10-game blueprint manifest
│   └── game-ui/        Shared game card view models & visual helpers
├── database/
│   ├── prisma/schema.prisma
│   ├── prisma/migrations/
│   └── prisma/seed.ts
├── tests/              Unit, platform-restriction, secret-hygiene & API tests
└── docs/               Project documentation
```

## Runtime Data Flow

1. **Web (`apps/web`)** calls `/api/v1/*` (proxied to `http://localhost:3000` in dev) via `@multigame/api-client` and connects Socket.IO at `/socket.io`.
2. **Android (`apps/mobile`)** calls `EXPO_PUBLIC_API_URL` (default `http://10.0.2.2:3000/api/v1` for Android Emulator) via `@multigame/api-client`, storing revocable session tokens in `expo-secure-store`.
3. **API (`apps/api`)** enforces Helmet headers, CORS origin filtering, Throttler rate limits, global `ValidationPipe`, `SessionAuthGuard`, `RolesGuard`, and persists state through `@multigame/database` (`PrismaClient`).
4. **Database (`database/prisma`)** stores users, profiles, hashed sessions, OAuth accounts, the 10-game catalog, modes, rooms, chat messages, leaderboards, tournaments, notifications, and audit logs in PostgreSQL.

## Milestone Roadmap

| Milestone | Scope | Status |
|---|---|---|
| M1 | Monorepo, NestJS + Socket.IO + Swagger, PostgreSQL + Prisma, Web + Android UI, Google OAuth verification, CI, tests, docs | Implemented |
| M2 | Tic Tac Toe rules engine, minimax AI, local 1v1, online 1v1 | Next |
| M3 | Chess and Ludo | Planned |
| M4 | Friends, presence privacy, DMs, invitations | Planned |
| M5 | Snake, Sudoku, 2048 | Planned |
| M6 | Carrom, Prism Cards (original), Pool / Billiards | Planned |
| M7 | Quiz engine, question bank, trivia battles | Planned |
| M8–M10 | Progression, achievements, tournaments, moderation, Android release QA | Planned |
