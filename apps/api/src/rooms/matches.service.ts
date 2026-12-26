import crypto from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  MatchStatus as PrismaMatchStatus,
  RoomStatus as PrismaRoomStatus,
} from '@multigame/database';
import {
  applyOnlineMatchAction,
  createOnlineMatchState,
  isOnlineMultiplayerSupported,
  sanitizeOnlineMatchStateForViewer,
} from '@multigame/game-engines';
import type { OnlineMatchDto } from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';

function secureRng(): number {
  return crypto.randomInt(0, 1_000_000) / 1_000_000;
}

function computeEloDelta(ratingA: number, ratingB: number, scoreA: number): number {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  return Math.round(32 * (scoreA - expectedA));
}

const MAX_RECENT_ACTION_IDS = 5000;

@Injectable()
export class MatchesService {
  private readonly processedActionIds = new Set<string>();
  private readonly actionIdQueue: string[] = [];

  constructor(private readonly prisma: PrismaService) {}

  private rememberActionId(key: string): void {
    this.processedActionIds.add(key);
    this.actionIdQueue.push(key);
    if (this.actionIdQueue.length > MAX_RECENT_ACTION_IDS) {
      const oldest = this.actionIdQueue.shift();
      if (oldest) this.processedActionIds.delete(oldest);
    }
  }

  private mapMatchToDto(
    match: {
      id: string;
      roomId: string | null;
      status: PrismaMatchStatus;
      stateJson: unknown;
      startedAt: Date;
      finishedAt: Date | null;
      game: { slug: string };
    },
    viewerUserId?: string,
  ): OnlineMatchDto {
    const state = viewerUserId
      ? sanitizeOnlineMatchStateForViewer(
          match.game.slug,
          match.stateJson,
          viewerUserId,
        )
      : match.stateJson;

    return {
      matchId: match.id,
      roomId: match.roomId ?? '',
      gameSlug: match.game.slug,
      status: match.status.toLowerCase() as OnlineMatchDto['status'],
      state,
      startedAt: match.startedAt.toISOString(),
      finishedAt: match.finishedAt ? match.finishedAt.toISOString() : null,
    };
  }

  sanitizeMatchForViewer(rawMatch: OnlineMatchDto, viewerUserId: string): OnlineMatchDto {
    return {
      ...rawMatch,
      state: sanitizeOnlineMatchStateForViewer(
        rawMatch.gameSlug,
        rawMatch.state,
        viewerUserId,
      ),
    };
  }

  async getLatestMatchForRoom(
    roomId: string,
    requesterUserId: string,
  ): Promise<OnlineMatchDto | null> {
    const member = await this.prisma.roomPlayer.findUnique({
      where: { roomId_userId: { roomId, userId: requesterUserId } },
    });
    if (!member) {
      throw new ForbiddenException('You are not a member of this room.');
    }

    const match = await this.prisma.gameMatch.findFirst({
      where: { roomId },
      orderBy: { startedAt: 'desc' },
      include: { game: { select: { slug: true } } },
    });

    return match ? this.mapMatchToDto(match, requesterUserId) : null;
  }

  async startMatch(roomId: string, requesterUserId: string): Promise<OnlineMatchDto> {
    const room = await this.prisma.gameRoom.findUnique({
      where: { id: roomId },
      include: {
        game: { select: { id: true, slug: true, name: true, minPlayers: true, maxPlayers: true } },
        players: {
          orderBy: { seatIndex: 'asc' },
          include: {
            user: { select: { profile: { select: { displayName: true } } } },
          },
        },
      },
    });

    if (!room) throw new NotFoundException('Room not found.');
    if (room.hostUserId !== requesterUserId) {
      throw new ForbiddenException('Only the room host can start the match.');
    }
    if (!isOnlineMultiplayerSupported(room.game.slug)) {
      throw new BadRequestException(
        `${room.game.name} online server-authoritative engine is not enabled yet.`,
      );
    }

    const minNeeded = Math.max(2, room.game.minPlayers);
    if (room.players.length < minNeeded) {
      throw new ConflictException(
        `${room.game.name} requires at least ${minNeeded} players in the room.`,
      );
    }
    if (
      (room.game.slug === 'tic-tac-toe' ||
        room.game.slug === 'chess' ||
        room.game.slug === 'carrom' ||
        room.game.slug === 'pool') &&
      room.players.length !== 2
    ) {
      throw new ConflictException(`${room.game.name} requires exactly 2 players.`);
    }
    if (!room.players.every((p) => p.isReady)) {
      throw new ConflictException('All players must mark ready before starting.');
    }

    const playerSlots = room.players.map((p) => ({
      playerId: p.userId,
      seatIndex: p.seatIndex,
      displayName: p.user.profile?.displayName ?? 'Player',
    }));

    const initialState = createOnlineMatchState(
      room.game.slug,
      playerSlots,
      secureRng,
      Date.now(),
    );

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.gameMatch.updateMany({
        where: { roomId: room.id, status: PrismaMatchStatus.ACTIVE },
        data: { status: PrismaMatchStatus.ABANDONED, finishedAt: new Date() },
      });

      const match = await tx.gameMatch.create({
        data: {
          roomId: room.id,
          gameId: room.game.id,
          modeCode: room.modeCode,
          status: PrismaMatchStatus.ACTIVE,
          stateJson: initialState as unknown as object,
        },
        include: { game: { select: { slug: true } } },
      });

      await tx.gameRoom.update({
        where: { id: room.id },
        data: { status: PrismaRoomStatus.IN_PROGRESS },
      });

      await tx.auditLog.create({
        data: {
          actorUserId: requesterUserId,
          action: 'match.started',
          targetType: 'game_match',
          targetId: match.id,
          metadata: { roomId: room.id, gameSlug: room.game.slug },
        },
      });

      return match;
    });

    // Returns unsanitized match so RealtimeGateway can project per-viewer state
    return this.mapMatchToDto(created);
  }

  async submitMove(params: {
    roomId: string;
    matchId: string;
    actorUserId: string;
    cellIndex?: number;
    action?: Record<string, unknown>;
    actionId?: string;
  }): Promise<{ match: OnlineMatchDto; finished: boolean; duplicate?: boolean }> {
    const existing = await this.prisma.gameMatch.findUnique({
      where: { id: params.matchId },
      include: { game: { select: { id: true, slug: true } } },
    });

    if (!existing || existing.roomId !== params.roomId) {
      throw new NotFoundException('Active match not found for this room.');
    }
    if (!isOnlineMultiplayerSupported(existing.game.slug)) {
      throw new BadRequestException('Unsupported online game engine.');
    }

    const dedupeKey =
      params.actionId && params.actionId.length > 0 && params.actionId.length <= 100
        ? `${params.matchId}:${params.actionId}`
        : null;
    if (dedupeKey && this.processedActionIds.has(dedupeKey)) {
      return {
        match: this.mapMatchToDto(existing),
        finished: existing.status === PrismaMatchStatus.FINISHED,
        duplicate: true,
      };
    }

    if (existing.status !== PrismaMatchStatus.ACTIVE) {
      throw new ConflictException('This match is already finished.');
    }

    const normalizedAction: Record<string, unknown> = params.action
      ? params.action
      : { type: 'place', cellIndex: params.cellIndex };

    const outcome = applyOnlineMatchAction(
      existing.game.slug,
      existing.stateJson,
      params.actorUserId,
      normalizedAction,
      secureRng,
      Date.now(),
    );
    if (!outcome.valid) {
      throw new BadRequestException(outcome.reason);
    }

    if (dedupeKey) {
      this.rememberActionId(dedupeKey);
    }

    const isFinished = outcome.finished;

    const updated = await this.prisma.$transaction(async (tx) => {
      const moveCount = await tx.matchMove.count({ where: { matchId: existing.id } });
      await tx.matchMove.create({
        data: {
          matchId: existing.id,
          moveNumber: moveCount + 1,
          playerUserId: params.actorUserId,
          actionJson: (params.actionId
            ? { ...normalizedAction, actionId: params.actionId }
            : normalizedAction) as object,
        },
      });

      const matchRow = await tx.gameMatch.update({
        where: { id: existing.id },
        data: {
          stateJson: outcome.nextState as unknown as object,
          status: isFinished ? PrismaMatchStatus.FINISHED : PrismaMatchStatus.ACTIVE,
          winnerUserId: isFinished ? outcome.winnerUserId : null,
          isDraw: isFinished ? outcome.isDraw : false,
          finishedAt: isFinished ? new Date() : null,
        },
        include: { game: { select: { slug: true } } },
      });

      if (isFinished) {
        await tx.gameRoom.update({
          where: { id: params.roomId },
          data: { status: PrismaRoomStatus.WAITING },
        });

        const players = (
          outcome.nextState as { players: Array<{ playerId: string }> }
        ).players;

        const stats = await Promise.all(
          players.map((p) =>
            tx.userGameStat.upsert({
              where: { userId_gameId: { userId: p.playerId, gameId: existing.game.id } },
              create: { userId: p.playerId, gameId: existing.game.id },
              update: {},
            }),
          ),
        );

        const eloDeltas = new Map<string, number>();
        if (players.length === 2) {
          const score0 = outcome.isDraw
            ? 0.5
            : outcome.winnerUserId === players[0].playerId
              ? 1
              : 0;
          const d0 = computeEloDelta(stats[0].rating, stats[1].rating, score0);
          eloDeltas.set(players[0].playerId, d0);
          eloDeltas.set(players[1].playerId, -d0);
        }

        for (let i = 0; i < players.length; i += 1) {
          const player = players[i];
          const stat = stats[i];
          const isWin = !outcome.isDraw && outcome.winnerUserId === player.playerId;
          const isDraw = outcome.isDraw;
          const isLoss = !isWin && !isDraw;
          const xpGain = isWin ? 40 : isDraw ? 20 : 12;
          const delta = eloDeltas.get(player.playerId) ?? (isWin ? 16 : isDraw ? 0 : -6);

          await tx.userGameStat.update({
            where: { id: stat.id },
            data: {
              rating: Math.max(100, stat.rating + delta),
              matchesPlayed: { increment: 1 },
              wins: isWin ? { increment: 1 } : undefined,
              draws: isDraw ? { increment: 1 } : undefined,
              losses: isLoss ? { increment: 1 } : undefined,
              streak: isWin ? { increment: 1 } : 0,
            },
          });

          const profile = await tx.profile.update({
            where: { userId: player.playerId },
            data: {
              xp: { increment: xpGain },
              totalMatches: { increment: 1 },
              wins: isWin ? { increment: 1 } : undefined,
              draws: isDraw ? { increment: 1 } : undefined,
              losses: isLoss ? { increment: 1 } : undefined,
            },
          });

          const expectedLevel = Math.floor(profile.xp / 100) + 1;
          if (expectedLevel !== profile.level) {
            await tx.profile.update({
              where: { id: profile.id },
              data: { level: expectedLevel },
            });
          }
        }

        await tx.auditLog.create({
          data: {
            actorUserId: params.actorUserId,
            action: 'match.completed',
            targetType: 'game_match',
            targetId: existing.id,
            metadata: {
              roomId: params.roomId,
              gameSlug: existing.game.slug,
              winnerUserId: outcome.winnerUserId,
              isDraw: outcome.isDraw,
              totalMoves: moveCount + 1,
            },
          },
        });
      }

      return matchRow;
    });

    return { match: this.mapMatchToDto(updated), finished: isFinished };
  }
}
