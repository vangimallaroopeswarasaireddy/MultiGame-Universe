import { Injectable, NotFoundException } from '@nestjs/common';
import { RoomStatus as PrismaRoomStatus } from '@multigame/database';
import type {
  GameDto,
  GameModeDto,
  LeaderboardEntryDto,
  TournamentDto,
} from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  fromPrismaTournamentStatus,
  mapGameToDto,
  toPrismaGameStatus,
} from '../common/mappers';
import type { CreateTournamentDto, GamesQueryDto } from './games.dto';

@Injectable()
export class GamesService {
  constructor(private readonly prisma: PrismaService) {}

  async listGames(query: GamesQueryDto = {}): Promise<GameDto[]> {
    const where: Record<string, unknown> = {};

    if (query.category && query.category !== 'All') {
      where['category'] = { equals: query.category, mode: 'insensitive' };
    }
    if (query.status && query.status !== 'all') {
      where['status'] = toPrismaGameStatus(
        query.status as 'planned' | 'in_development' | 'playable',
      );
    }
    if (query.search && query.search.trim().length > 0) {
      const q = query.search.trim();
      where['OR'] = [
        { name: { contains: q, mode: 'insensitive' } },
        { shortTagline: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rows = await this.prisma.game.findMany({
      where,
      include: {
        modes: { orderBy: { code: 'asc' } },
        _count: {
          select: {
            rooms: { where: { status: PrismaRoomStatus.WAITING, isPrivate: false } },
          },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    return rows.map(mapGameToDto);
  }

  async getGameBySlug(slug: string): Promise<GameDto> {
    const game = await this.prisma.game.findUnique({
      where: { slug },
      include: {
        modes: { orderBy: { code: 'asc' } },
        _count: {
          select: {
            rooms: { where: { status: PrismaRoomStatus.WAITING, isPrivate: false } },
          },
        },
      },
    });
    if (!game) {
      throw new NotFoundException(`Game "${slug}" not found.`);
    }
    return mapGameToDto(game);
  }

  async getGameModes(slug: string): Promise<GameModeDto[]> {
    const game = await this.getGameBySlug(slug);
    return game.modes;
  }

  async listLeaderboards(gameSlug?: string): Promise<LeaderboardEntryDto[]> {
    const rows = await this.prisma.userGameStat.findMany({
      where: gameSlug ? { game: { slug: gameSlug } } : undefined,
      include: {
        game: { select: { slug: true, name: true } },
        user: {
          select: {
            profile: {
              select: { username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
      orderBy: [{ rating: 'desc' }, { wins: 'desc' }],
      take: 50,
    });

    return rows.map((row, idx) => ({
      rank: idx + 1,
      userId: row.userId,
      username: row.user.profile?.username ?? 'player',
      displayName: row.user.profile?.displayName ?? 'Player',
      avatarUrl: row.user.profile?.avatarUrl ?? null,
      gameSlug: row.game.slug,
      gameName: row.game.name,
      rating: row.rating,
      matchesPlayed: row.matchesPlayed,
      wins: row.wins,
      losses: row.losses,
      draws: row.draws,
      bestScore: row.bestScore,
      winRate:
        row.matchesPlayed > 0
          ? Math.round((row.wins / row.matchesPlayed) * 100)
          : 0,
    }));
  }

  async listTournaments(): Promise<TournamentDto[]> {
    const rows = await this.prisma.tournament.findMany({
      include: { game: { select: { slug: true, name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return rows.map((t) => ({
      id: t.id,
      gameId: t.gameId,
      gameSlug: t.game.slug,
      gameName: t.game.name,
      title: t.title,
      description: t.description,
      format: t.format,
      status: fromPrismaTournamentStatus(t.status),
      maxParticipants: t.maxParticipants,
      startsAt: t.startsAt ? t.startsAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    }));
  }

  async createTournament(
    organizerUserId: string,
    dto: CreateTournamentDto,
  ): Promise<TournamentDto> {
    const game = await this.prisma.game.findUnique({
      where: { slug: dto.gameSlug },
    });
    if (!game) {
      throw new NotFoundException(`Game "${dto.gameSlug}" not found.`);
    }

    const created = await this.prisma.tournament.create({
      data: {
        gameId: game.id,
        organizerUserId,
        title: dto.title.trim(),
        description: dto.description?.trim() ?? '',
        format: dto.format ?? 'single_elimination',
        maxParticipants: dto.maxParticipants ?? 16,
        startsAt: dto.startsAt ? new Date(dto.startsAt) : null,
      },
      include: { game: { select: { slug: true, name: true } } },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: organizerUserId,
        action: 'tournament.created',
        targetType: 'tournament',
        targetId: created.id,
        metadata: { gameSlug: game.slug, title: created.title },
      },
    });

    return {
      id: created.id,
      gameId: created.gameId,
      gameSlug: created.game.slug,
      gameName: created.game.name,
      title: created.title,
      description: created.description,
      format: created.format,
      status: fromPrismaTournamentStatus(created.status),
      maxParticipants: created.maxParticipants,
      startsAt: created.startsAt ? created.startsAt.toISOString() : null,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
