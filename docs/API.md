# API & Real-Time Events

Interactive Swagger UI is served live at `GET /api/docs` (OpenAPI JSON at `GET /api/docs-json`).

Base prefix: `/api/v1`.

## REST Endpoints

### Health
- `GET /api/v1/health` — Returns API status (`ok` or `degraded`), milestone (`14-game-web-v1`), version (`0.2.0`), uptime, platforms (`["web","android"]`), and real PostgreSQL connectivity status.
- `GET /api/v1/health/ready` — Readiness probe; returns HTTP `503` if PostgreSQL is unreachable.

### Authentication (Guest + Google OAuth 2.0 + Email/Password)
- `GET /api/v1/auth/providers` — Reports real configuration status for `google` and `email`.
- `POST /api/v1/auth/register` — Salted `crypto.scrypt` hashing; rate-limited `10/min`; returns `201` with `{ token, expiresAt, user }` or `409` on duplicate email.
- `POST /api/v1/auth/login` — Timing-safe verification; rate-limited `20/min`; returns `200` with `{ token, expiresAt, user }` or `401` on invalid credentials.
- `POST /api/v1/auth/google` — Cryptographically verifies Google ID token via `google-auth-library`. Returns `503 GOOGLE_OAUTH_NOT_CONFIGURED` if credentials are missing; never simulates login.
- `POST /api/v1/auth/logout` — Revokes the active session token in PostgreSQL (`sessions.revoked_at`).

### Users & Notifications (Bearer session token required)
- `GET /api/v1/users/me` — Returns authenticated `PlayerProfileDto`.
- `PATCH /api/v1/users/me` — Updates display name, username, bio, and privacy settings.
- `GET /api/v1/notifications` — Lists recent player notifications.
- `POST /api/v1/notifications/:id/read` — Marks a notification read.

### Social, Achievements, Match History & Progress
- `GET /api/v1/players/search?q=` — Search players by username or display name (auth required, respects `showPresence`).
- `GET /api/v1/friends` — List accepted friends and pending requests (auth required).
- `POST /api/v1/friends/request` — Send a friend request (auth required).
- `POST /api/v1/friends/:id/respond` — Accept or decline an incoming friend request (recipient only).
- `DELETE /api/v1/friends/:id` — Remove friend or cancel request (member only).
- `POST /api/v1/users/block` — Block another player and remove any friendship (auth required).
- `POST /api/v1/reports` — Submit a player moderation report (auth required).
- `GET /api/v1/achievements` — List all **8 seeded achievements** (includes unlock state when Bearer token is provided).
- `GET /api/v1/matches/me` — Recent online match history for the signed-in player.
- `GET /api/v1/progress` — Fetch synced 270-level progress rows from PostgreSQL (auth required).
- `PUT /api/v1/progress/:gameSlug` — Monotonically merge and persist 270-level progress for `arrow-puzzle`, `bubble-shooter`, or `sudoku` (auth required).

### Game Catalog & Competition (Guest accessible)
- `GET /api/v1/games?category=&status=&search=` — Returns the seeded **14-game catalog (41 modes)**.
- `GET /api/v1/games/:slug` — Full game details, modes, rules summary, and features.
- `GET /api/v1/games/:slug/modes` — Configured modes for a game.
- `GET /api/v1/leaderboards`, `GET /api/v1/leaderboards/:gameSlug` — Verified match rankings.
- `GET /api/v1/tournaments` — Scheduled tournaments (`POST /api/v1/tournaments` requires `ADMIN`).

### Multiplayer Rooms, Matchmaking & Authoritative Matches
- `GET /api/v1/rooms?gameSlug=` — Lists active public rooms (guest accessible).
- `POST /api/v1/rooms` — Create public or private lobby (auth required).
- `POST /api/v1/rooms/matchmake` — Public matchmaking: joins an open waiting public room or creates one (auth required).
- `GET /api/v1/rooms/:idOrCode` — Room detail and chat history (auth required).
- `GET /api/v1/rooms/:idOrCode/match` — Latest server-authoritative match state, sanitized per viewer (auth required).
- `POST /api/v1/rooms/:idOrCode/join`, `/leave`, `/ready` — Room seat management (auth required).

Online server-authoritative engines (**7/7 competitive games**): **`tic-tac-toe`**, **`chess`**, **`ludo`**, **`prism-cards`**, **`quiz`**, **`carrom`**, **`pool`**.

### Administration (`ADMIN` role required)
- `GET /api/v1/admin/overview` — Platform stats (incl. `openReports`), recent accounts (incl. `isActive`), and audit logs.
- `PATCH /api/v1/admin/games/:slug` — Update game status, availability, or featured flag (audited).
- `GET /api/v1/admin/reports?status=` — List player moderation reports.
- `PATCH /api/v1/admin/reports/:id` — Update report status (`open`/`reviewed`/`dismissed`/`actioned`, audited).
- `PATCH /api/v1/admin/users/:id` — Suspend/reactivate account (revokes active sessions) or update role (prevents self-lockout/self-demotion, audited).
- `GET /api/v1/admin/quiz-bank` — Inspect built-in original Quiz question bank distribution.

## Socket.IO Gateway (`/socket.io`)

Clients authenticate during handshake with `{ auth: { token: "<session-token>" } }`. Invalid or missing tokens are disconnected immediately.

- **Client → Server:** `room:join`, `room:leave`, `room:ready`, `chat:send`, `match:sync`, `match:start`, `match:move` (`{ roomId, matchId, cellIndex? | action?, actionId? }`)
- **Server → Client:** `room:updated`, `room:player_joined`, `room:player_left`, `room:error`, `chat:received`, `player:presence_updated` (60s `reconnecting` grace window), `match:state` (per-socket sanitized — hides opponent Prism hands and unrevealed Quiz answers)
