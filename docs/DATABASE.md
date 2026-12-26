# Database Schema (PostgreSQL + Prisma)

Schema path: `database/prisma/schema.prisma`.

All tables use UUID primary keys, explicit foreign-key cascade rules, unique constraints, indexes, and UTC `timestamptz` timestamps.

## Core M1 Models

- `User` (`users`) — Email (unique), `email_verified`, `role` (`PLAYER` | `MODERATOR` | `ADMIN`), `is_active`.
- `Profile` (`profiles`) — Unique `username`, `display_name`, `avatar_url`, `bio`, `online_status`, privacy flags, `xp`, `level`, aggregate match stats.
- `Session` (`sessions`) — SHA-256 `token_hash` (unique), `platform` (`web` | `android`), `user_agent`, `expires_at`, `revoked_at`.
- `OAuthAccount` (`oauth_accounts`) — Linked `google` provider subject ID (`@@unique([provider, providerUserId])`).
- `Game` (`games`) — 10 seeded platform games with category, `status` (`PLANNED` | `IN_DEVELOPMENT` | `PLAYABLE`), milestone, rules, features.
- `GameMode` (`game_modes`) — Game mode definitions linked to `games` (`@@unique([gameId, code])`).
- `GameRoom` (`game_rooms`) — Public/private lobbies with unique 6-character invite code.

## Supporting Models

- `RoomPlayer` (`room_players`) — Seat assignments, ready state, host/player role.
- `RoomMessage` (`room_messages`) — Persisted room chat history.
- `UserGameStat` (`user_game_stats`) — Per-game ratings and win/loss/draw stats.
- `Notification` (`notifications`) — In-app notification inbox.
- `Tournament` (`tournaments`) — Tournament metadata and formats.
- `AuditLog` (`audit_logs`) — Security and catalog mutation audit trail.

## Migrations & Seeding

```bash
# Start PostgreSQL locally
docker compose up -d postgres

# Generate Prisma Client
pnpm db:generate

# Create/apply migrations during development
pnpm db:migrate

# Apply committed SQL migrations (CI / production)
pnpm db:deploy

# Idempotently seed all 10 games and their modes
pnpm db:seed
```
