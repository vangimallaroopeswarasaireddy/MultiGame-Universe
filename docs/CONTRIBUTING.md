# Contributing to MultiGame Universe

Thank you for contributing! MultiGame Universe targets **Web and Android only** (no iOS or Apple Sign-In) with **free and open-source** tooling first.

## Workflow

1. Inspect existing packages and follow the shared architecture (`apps/*`, `packages/*`, `database/prisma`).
2. Keep game mechanics inside `packages/game-engines/` — independent from React, React Native, or HTTP controllers.
3. Never commit `.env` files, credentials, or API secrets.
4. Do not mark an unfinished game as `playable`.
5. Run all checks before opening a PR:
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   pnpm build
   ```
6. Update the relevant docs under `docs/` whenever APIs, schema, or game rules change.

## Original Assets & Rules

- **Prism Cards** must remain 100% original (zero trademarked card branding or art).
- **Quiz** questions must be original, public-domain, or properly licensed with sources noted.
- **Chess** rules are powered by the MIT-licensed `chess.js` library.
