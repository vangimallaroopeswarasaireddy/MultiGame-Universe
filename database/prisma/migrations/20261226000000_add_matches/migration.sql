-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('ACTIVE', 'FINISHED', 'ABANDONED');

-- CreateTable
CREATE TABLE "game_matches" (
    "id" UUID NOT NULL,
    "room_id" UUID,
    "game_id" UUID NOT NULL,
    "mode_code" TEXT NOT NULL DEFAULT 'online_1v1',
    "status" "MatchStatus" NOT NULL DEFAULT 'ACTIVE',
    "winner_user_id" UUID,
    "is_draw" BOOLEAN NOT NULL DEFAULT false,
    "state_json" JSONB NOT NULL DEFAULT '{}',
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),

    CONSTRAINT "game_matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_moves" (
    "id" UUID NOT NULL,
    "match_id" UUID NOT NULL,
    "move_number" INTEGER NOT NULL,
    "player_user_id" UUID,
    "action_json" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_moves_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "game_matches_room_id_idx" ON "game_matches"("room_id");

-- CreateIndex
CREATE INDEX "game_matches_game_status_idx" ON "game_matches"("game_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "match_moves_match_number_key" ON "match_moves"("match_id", "move_number");

-- AddForeignKey
ALTER TABLE "game_matches" ADD CONSTRAINT "game_matches_room_id_fkey" FOREIGN KEY ("room_id") REFERENCES "game_rooms"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_matches" ADD CONSTRAINT "game_matches_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "game_matches" ADD CONSTRAINT "game_matches_winner_user_id_fkey" FOREIGN KEY ("winner_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_moves" ADD CONSTRAINT "match_moves_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "game_matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_moves" ADD CONSTRAINT "match_moves_player_user_id_fkey" FOREIGN KEY ("player_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

