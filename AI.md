# AI.md — MultiGame Universe

Operating guide for AI coding agents contributing to MultiGame Universe.

## 1. Project Identity & Platform Restrictions

- **Name:** MultiGame Universe — *Play Together. Compete Everywhere.*
- **Supported Platforms:** **Web and Android ONLY.** Never add iOS, Xcode, CocoaPods, `.xcodeproj`, `bundleIdentifier`, or Apple Sign-In configuration.
- **Authentication:** **Google Sign-In only**, verified server-side via `google-auth-library`. Never simulate login success.
- **Infrastructure:** Free and open-source first. Never enable paid services or purchase domains/plans without explicit approval.
- **Design:** Obsidian dark theme (`#080B14` canvas, `#101626` surface, `#151E30` cards, `#7657FF` violet, `#258BFF` blue, `#36D9E8` cyan). Shared tokens live in `packages/design-system`.

## 2. Non-Negotiable Rules

1. Inspect the repository before modifying files.
2. Never claim a game is `playable` until rules, server validation, UI, and tests are implemented.
3. Never simulate authentication or fake database catalog responses.
4. Never commit `.env`, private keys, OAuth secrets, keystores, or real API tokens.
5. Keep all game rules and hidden state (Prism Cards hands, Quiz answers) server-authoritative.
6. Run `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm check:android` after changes and report exact outputs honestly.
7. Update `docs/` whenever APIs, schema, or auth configuration change.

## 3. Monorepo Layout

- `apps/web` — React 19 + Vite + Tailwind CSS v4 frontend
- `apps/mobile` — React Native + Expo SDK 53 (Android only)
- `apps/api` — NestJS 10 + Socket.IO + Swagger + Prisma backend
- `packages/shared` — Shared DTOs, `GameEngine` interface, canonical 10-game catalog
- `packages/api-client` — Shared typed HTTP client
- `packages/design-system` — Cross-platform design tokens
- `packages/game-engines` — Server-authoritative game engine registry & blueprints
- `packages/game-ui` — Shared cross-platform card presenters & glyphs
- `database/prisma` — PostgreSQL Prisma schema, SQL migrations, and idempotent seed
- `tests/` — Vitest unit, platform-restriction, secret-hygiene, and NestJS API integration tests
- `docs/` — Architecture, database, API, auth, security, rules, and deployment docs
