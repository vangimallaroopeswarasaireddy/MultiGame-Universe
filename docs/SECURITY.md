# Security

## Implemented M1 Safeguards

- **Secret Hygiene:** `.env` files are gitignored; `.env.example` contains placeholders only. Automated test `tests/platform-restrictions.test.ts` scans workspace source files for private keys, hardcoded API keys, iOS configs, and Apple Sign-In references.
- **Session Storage:** Backend generates 256-bit random opaque tokens via `node:crypto` and persists only SHA-256 hashes in `sessions.token_hash`. Tokens expire automatically and are immediately revocable via `POST /api/v1/auth/logout`.
- **Google Token Validation:** `google-auth-library` cryptographically verifies ID tokens against configured Web and Android OAuth client IDs and enforces `email_verified === true`.
- **Input Validation:** NestJS global `ValidationPipe` enforces `whitelist: true` and `forbidNonWhitelisted: true` across all DTOs.
- **HTTP Hardening:** Helmet headers, configurable CORS allowlist (`CORS_ORIGINS`), and `@nestjs/throttler` rate limiting (120 req/min global, 20 req/min on `/auth/google`).
- **Authorization & RBAC:** Server-side `SessionAuthGuard` and `RolesGuard` protect `/users/me`, `/rooms` mutations, `/notifications`, `/admin/*`, and `POST /tournaments`.
- **Socket.IO Authentication:** Handshake verifies the DB-backed session token before allowing room subscriptions or chat messages.
- **Database Safety:** Parameterized Prisma queries only; zero raw string-concatenated SQL.
- **Audit Logging:** User registration, room creation, tournament creation, and admin game updates append entries to `audit_logs`.

## Planned Production Hardening (M2+)

- Switch Web session transport from `sessionStorage` Bearer token to `HttpOnly; Secure; SameSite=Lax` cookie with CSRF protection.
- Add Redis-backed rate limiting and Socket.IO adapter when scaling horizontally.
- Add automated dependency auditing (`pnpm audit`) in CI.
