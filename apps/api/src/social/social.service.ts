import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AchievementDto,
  FriendshipDto,
  LevelProgressDto,
  MatchHistoryItemDto,
  PlayerSummaryDto,
} from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';

const ALLOWED_LEVEL_GAMES = new Set([
  'arrow-puzzle',
  'bubble-shooter',
  'sudoku',
]);

function mapSummary(user: {
  id: string;
  profile: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
    onlineStatus: string;
    showPresence: boolean;
    level: number;
  } | null;
}): PlayerSummaryDto {
  const p = user.profile;
  return {
    userId: user.id,
    username: p?.username ?? 'player',
    displayName: p?.displayName ?? 'Player',
    avatarUrl: p?.avatarUrl ?? null,
    onlineStatus: p?.showPresence ? (p.onlineStatus ?? 'offline') : 'hidden',
    level: p?.level ?? 1,
  };
}

@Injectable()
export class SocialService {
  constructor(private readonly prisma: PrismaService) {}

  async searchPlayers(userId: string, query: string): Promise<PlayerSummaryDto[]> {
    const clean = query.trim();
    if (clean.length < 2) return [];

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: userId },
        isActive: true,
        profile: {
          OR: [
            { displayName: { contains: clean, mode: 'insensitive' } },
            { username: { contains: clean, mode: 'insensitive' } },
          ],
        },
      },
      include: { profile: true },
      take: 15,
    });
    return users.map(mapSummary);
  }

  async listFriends(userId: string): Promise<FriendshipDto[]> {
    const rows = await this.prisma.friendship.findMany({
      where: {
        OR: [{ requesterId: userId }, { addresseeId: userId }],
        status: { in: ['PENDING', 'ACCEPTED'] },
      },
      include: {
        requester: { include: { profile: true } },
        addressee: { include: { profile: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return rows.map((row) => {
      const isOutgoing = row.requesterId === userId;
      const peer = isOutgoing ? row.addressee : row.requester;
      return {
        id: row.id,
        status: row.status.toLowerCase() as FriendshipDto['status'],
        direction: isOutgoing ? 'outgoing' : 'incoming',
        peer: mapSummary(peer),
        createdAt: row.createdAt.toISOString(),
      };
    });
  }

  async sendFriendRequest(requesterId: string, addresseeUserId: string): Promise<FriendshipDto> {
    if (requesterId === addresseeUserId) {
      throw new BadRequestException('You cannot add yourself as a friend.');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: addresseeUserId },
      include: { profile: true },
    });
    if (!target || !target.isActive) {
      throw new NotFoundException('Player not found.');
    }

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { requesterId, addresseeId: addresseeUserId },
          { requesterId: addresseeUserId, addresseeId: requesterId },
        ],
      },
    });
    if (existing) {
      throw new ConflictException('A friend relationship or request already exists.');
    }

    const created = await this.prisma.friendship.create({
      data: { requesterId, addresseeId: addresseeUserId, status: 'PENDING' },
      include: { addressee: { include: { profile: true } } },
    });

    await this.prisma.notification.create({
      data: {
        userId: addresseeUserId,
        type: 'friend_request',
        title: 'New friend request',
        body: 'A player wants to connect with you on MultiGame Universe.',
        payload: { friendshipId: created.id, requesterId },
      },
    });

    return {
      id: created.id,
      status: 'pending',
      direction: 'outgoing',
      peer: mapSummary(created.addressee),
      createdAt: created.createdAt.toISOString(),
    };
  }

  async respondToFriendRequest(
    userId: string,
    friendshipId: string,
    action: 'accept' | 'decline',
  ): Promise<FriendshipDto> {
    const row = await this.prisma.friendship.findUnique({
      where: { id: friendshipId },
      include: { requester: { include: { profile: true } } },
    });
    if (!row) throw new NotFoundException('Friend request not found.');
    if (row.addresseeId !== userId) {
      throw new ForbiddenException('Only the recipient can respond to this request.');
    }

    const updated = await this.prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: action === 'accept' ? 'ACCEPTED' : 'DECLINED' },
      include: { requester: { include: { profile: true } } },
    });

    return {
      id: updated.id,
      status: updated.status.toLowerCase() as FriendshipDto['status'],
      direction: 'incoming',
      peer: mapSummary(updated.requester),
      createdAt: updated.createdAt.toISOString(),
    };
  }

  async removeFriend(userId: string, friendshipId: string): Promise<void> {
    const row = await this.prisma.friendship.findUnique({ where: { id: friendshipId } });
    if (!row) throw new NotFoundException('Friendship not found.');
    if (row.requesterId !== userId && row.addresseeId !== userId) {
      throw new ForbiddenException('Not authorized to remove this relationship.');
    }
    await this.prisma.friendship.delete({ where: { id: friendshipId } });
  }

  async blockUser(blockerId: string, blockedUserId: string): Promise<{ blocked: true }> {
    if (blockerId === blockedUserId) {
      throw new BadRequestException('Cannot block yourself.');
    }
    await this.prisma.blockedUser.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId: blockedUserId } },
      create: { blockerId, blockedId: blockedUserId },
      update: {},
    });
    await this.prisma.friendship.deleteMany({
      where: {
        OR: [
          { requesterId: blockerId, addresseeId: blockedUserId },
          { requesterId: blockedUserId, addresseeId: blockerId },
        ],
      },
    });
    return { blocked: true };
  }

  async reportPlayer(
    reporterId: string,
    reportedUserId: string,
    reason: string,
    details?: string,
  ): Promise<{ reportId: string; status: 'open' }> {
    if (reporterId === reportedUserId) {
      throw new BadRequestException('Cannot report yourself.');
    }
    const created = await this.prisma.playerReport.create({
      data: {
        reporterId,
        reportedUserId,
        reason: reason.trim(),
        details: (details ?? '').trim(),
      },
    });
    return { reportId: created.id, status: 'open' };
  }

  async listAchievements(userId?: string): Promise<AchievementDto[]> {
    const all = await this.prisma.achievement.findMany({ orderBy: { xpReward: 'asc' } });
    const unlockedMap = new Map<string, Date>();
    if (userId) {
      const unlocks = await this.prisma.userAchievement.findMany({ where: { userId } });
      for (const u of unlocks) unlockedMap.set(u.achievementId, u.unlockedAt);
    }

    return all.map((a) => ({
      id: a.id,
      code: a.code,
      title: a.title,
      description: a.description,
      category: a.category,
      xpReward: a.xpReward,
      icon: a.icon,
      unlocked: unlockedMap.has(a.id),
      unlockedAt: unlockedMap.get(a.id)?.toISOString() ?? null,
    }));
  }

  async listMyMatchHistory(userId: string): Promise<MatchHistoryItemDto[]> {
    const matches = await this.prisma.gameMatch.findMany({
      where: {
        OR: [
          { winnerUserId: userId },
          { moves: { some: { playerUserId: userId } } },
          { room: { players: { some: { userId } } } },
        ],
      },
      include: { game: { select: { slug: true, name: true } } },
      orderBy: { startedAt: 'desc' },
      take: 30,
    });

    return matches.map((m) => ({
      id: m.id,
      gameSlug: m.game.slug,
      gameName: m.game.name,
      modeCode: m.modeCode,
      status: m.status.toLowerCase(),
      outcome:
        m.status !== 'FINISHED'
          ? 'active'
          : m.isDraw
            ? 'draw'
            : m.winnerUserId === userId
              ? 'win'
              : 'loss',
      startedAt: m.startedAt.toISOString(),
      finishedAt: m.finishedAt?.toISOString() ?? null,
    }));
  }

  async listLevelProgress(userId: string): Promise<LevelProgressDto[]> {
    const rows = await this.prisma.gameLevelProgress.findMany({ where: { userId } });
    return rows.map((r) => ({
      gameSlug: r.gameSlug,
      unlockedLevel: r.unlockedLevel,
      lastLevel: r.lastLevel,
      completedLevels: r.completedLevels,
      updatedAt: r.updatedAt.toISOString(),
    }));
  }

  async upsertLevelProgress(
    userId: string,
    gameSlug: string,
    unlockedLevel: number,
    lastLevel: number,
    completedLevels: number[],
  ): Promise<LevelProgressDto> {
    if (!ALLOWED_LEVEL_GAMES.has(gameSlug)) {
      throw new BadRequestException('Level sync is supported only for leveled puzzle games.');
    }
    const cleanCompleted = Array.from(
      new Set(completedLevels.filter((n) => n >= 1 && n <= 270)),
    ).sort((a, b) => a - b);

    const existing = await this.prisma.gameLevelProgress.findUnique({
      where: { userId_gameSlug: { userId, gameSlug } },
    });

    const mergedCompleted = Array.from(
      new Set([...(existing?.completedLevels ?? []), ...cleanCompleted]),
    ).sort((a, b) => a - b);
    const mergedUnlocked = Math.min(
      270,
      Math.max(existing?.unlockedLevel ?? 1, unlockedLevel),
    );
    const safeLast = Math.min(mergedUnlocked, Math.max(1, lastLevel));

    const saved = await this.prisma.gameLevelProgress.upsert({
      where: { userId_gameSlug: { userId, gameSlug } },
      create: {
        userId,
        gameSlug,
        unlockedLevel: mergedUnlocked,
        lastLevel: safeLast,
        completedLevels: mergedCompleted,
      },
      update: {
        unlockedLevel: mergedUnlocked,
        lastLevel: safeLast,
        completedLevels: mergedCompleted,
      },
    });

    return {
      gameSlug: saved.gameSlug,
      unlockedLevel: saved.unlockedLevel,
      lastLevel: saved.lastLevel,
      completedLevels: saved.completedLevels,
      updatedAt: saved.updatedAt.toISOString(),
    };
  }
}
