import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { SocialService } from '../apps/api/src/social/social.service';

function makeUser(
  id: string,
  username: string,
  displayName: string,
  showPresence = true,
  onlineStatus = 'online',
) {
  return {
    id,
    isActive: true,
    profile: {
      username,
      displayName,
      avatarUrl: null,
      onlineStatus,
      showPresence,
      level: 3,
    },
  };
}

function createMockPrisma() {
  const users = new Map([
    ['u1', makeUser('u1', 'rohan', 'Rohan', true, 'online')],
    ['u2', makeUser('u2', 'sai', 'Sai', false, 'online')],
    ['u3', makeUser('u3', 'navadeep', 'Navadeep', true, 'offline')],
  ]);
  const friendships: Array<{
    id: string;
    requesterId: string;
    addresseeId: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
  }> = [];
  const notifications: Array<Record<string, unknown>> = [];
  const blocked: Array<{ blockerId: string; blockedId: string }> = [];
  const reports: Array<Record<string, unknown>> = [];
  const progress = new Map<
    string,
    {
      userId: string;
      gameSlug: string;
      unlockedLevel: number;
      lastLevel: number;
      completedLevels: number[];
      updatedAt: Date;
    }
  >();

  return {
    users,
    friendships,
    notifications,
    blocked,
    reports,
    progress,
    user: {
      findMany: vi.fn(async () => [users.get('u2')!, users.get('u3')!]),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) =>
        users.get(where.id) ?? null,
      ),
    },
    friendship: {
      findMany: vi.fn(async () =>
        friendships.map((f) => ({
          ...f,
          requester: users.get(f.requesterId),
          addressee: users.get(f.addresseeId),
        })),
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { OR: Array<{ requesterId: string; addresseeId: string }> };
        }) =>
          friendships.find((f) =>
            where.OR.some(
              (cond) =>
                f.requesterId === cond.requesterId && f.addresseeId === cond.addresseeId,
            ),
          ) ?? null,
      ),
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
        const found = friendships.find((f) => f.id === where.id);
        if (!found) return null;
        return {
          ...found,
          requester: users.get(found.requesterId),
          addressee: users.get(found.addresseeId),
        };
      }),
      create: vi.fn(
        async ({
          data,
        }: {
          data: { requesterId: string; addresseeId: string; status: string };
        }) => {
          const row = {
            id: `f-${friendships.length + 1}`,
            ...data,
            createdAt: new Date('2026-12-26T00:00:00Z'),
            updatedAt: new Date('2026-12-26T00:00:00Z'),
          };
          friendships.push(row);
          return {
            ...row,
            addressee: users.get(row.addresseeId),
          };
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: { status: string };
        }) => {
          const row = friendships.find((f) => f.id === where.id)!;
          row.status = data.status;
          row.updatedAt = new Date('2026-12-26T00:01:00Z');
          return {
            ...row,
            requester: users.get(row.requesterId),
          };
        },
      ),
      delete: vi.fn(async ({ where }: { where: { id: string } }) => {
        const idx = friendships.findIndex((f) => f.id === where.id);
        if (idx >= 0) friendships.splice(idx, 1);
      }),
      deleteMany: vi.fn(
        async ({
          where,
        }: {
          where: { OR: Array<{ requesterId: string; addresseeId: string }> };
        }) => {
          for (let i = friendships.length - 1; i >= 0; i--) {
            const f = friendships[i]!;
            if (
              where.OR.some(
                (cond) =>
                  f.requesterId === cond.requesterId && f.addresseeId === cond.addresseeId,
              )
            ) {
              friendships.splice(i, 1);
            }
          }
          return { count: 1 };
        },
      ),
    },
    notification: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        notifications.push(data);
        return { id: `n-${notifications.length}` };
      }),
    },
    blockedUser: {
      upsert: vi.fn(
        async ({ create }: { create: { blockerId: string; blockedId: string } }) => {
          blocked.push(create);
          return create;
        },
      ),
    },
    playerReport: {
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        reports.push(data);
        return { id: `r-${reports.length}` };
      }),
    },
    achievement: {
      findMany: vi.fn(async () => [
        {
          id: 'a1',
          code: 'first_match',
          title: 'First Match',
          description: 'Play once',
          category: 'starter',
          xpReward: 50,
          icon: 'sparkles',
        },
        {
          id: 'a2',
          code: 'chess_master',
          title: 'Chess Master',
          description: 'Win chess',
          category: 'mastery',
          xpReward: 250,
          icon: 'crown',
        },
      ]),
    },
    userAchievement: {
      findMany: vi.fn(async () => [
        {
          achievementId: 'a1',
          unlockedAt: new Date('2026-12-26T00:00:00Z'),
        },
      ]),
    },
    gameMatch: {
      findMany: vi.fn(async () => [
        {
          id: 'm1',
          game: { slug: 'chess', name: 'Chess' },
          modeCode: 'classic',
          status: 'FINISHED',
          isDraw: false,
          winnerUserId: 'u1',
          startedAt: new Date('2026-12-26T00:00:00Z'),
          finishedAt: new Date('2026-12-26T00:10:00Z'),
        },
        {
          id: 'm2',
          game: { slug: 'tic-tac-toe', name: 'Tic Tac Toe' },
          modeCode: 'classic',
          status: 'FINISHED',
          isDraw: true,
          winnerUserId: null,
          startedAt: new Date('2026-12-26T01:00:00Z'),
          finishedAt: new Date('2026-12-26T01:02:00Z'),
        },
        {
          id: 'm3',
          game: { slug: 'ludo', name: 'Ludo' },
          modeCode: 'classic',
          status: 'FINISHED',
          isDraw: false,
          winnerUserId: 'u2',
          startedAt: new Date('2026-12-26T02:00:00Z'),
          finishedAt: new Date('2026-12-26T02:20:00Z'),
        },
      ]),
    },
    gameLevelProgress: {
      findMany: vi.fn(async () => Array.from(progress.values())),
      findUnique: vi.fn(
        async ({
          where,
        }: {
          where: { userId_gameSlug: { userId: string; gameSlug: string } };
        }) =>
          progress.get(
            `${where.userId_gameSlug.userId}:${where.userId_gameSlug.gameSlug}`,
          ) ?? null,
      ),
      upsert: vi.fn(
        async ({
          where,
          create,
          update,
        }: {
          where: { userId_gameSlug: { userId: string; gameSlug: string } };
          create: {
            userId: string;
            gameSlug: string;
            unlockedLevel: number;
            lastLevel: number;
            completedLevels: number[];
          };
          update: {
            unlockedLevel: number;
            lastLevel: number;
            completedLevels: number[];
          };
        }) => {
          const key = `${where.userId_gameSlug.userId}:${where.userId_gameSlug.gameSlug}`;
          const existing = progress.get(key);
          const next = {
            ...(existing ?? create),
            ...update,
            updatedAt: new Date('2026-12-26T03:00:00Z'),
          };
          progress.set(key, next);
          return next;
        },
      ),
    },
  };
}

describe('SocialService (Batch C)', () => {
  it('hides online presence when peer disabled showPresence', async () => {
    const prisma = createMockPrisma();
    const svc = new SocialService(prisma as never);
    const res = await svc.searchPlayers('u1', 'sa');
    expect(res[0]?.onlineStatus).toBe('hidden');
    expect(res[1]?.onlineStatus).toBe('offline');
  });

  it('rejects self friend requests, duplicates, and unauthorized acceptances', async () => {
    const prisma = createMockPrisma();
    const svc = new SocialService(prisma as never);

    await expect(svc.sendFriendRequest('u1', 'u1')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    const created = await svc.sendFriendRequest('u1', 'u2');
    expect(created.status).toBe('pending');
    expect(created.direction).toBe('outgoing');
    expect(prisma.notifications).toHaveLength(1);

    await expect(svc.sendFriendRequest('u2', 'u1')).rejects.toBeInstanceOf(
      ConflictException,
    );

    await expect(
      svc.respondToFriendRequest('u1', created.id, 'accept'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const accepted = await svc.respondToFriendRequest('u2', created.id, 'accept');
    expect(accepted.status).toBe('accepted');
  });

  it('blocks users and removes existing friendships, and rejects self-block/report', async () => {
    const prisma = createMockPrisma();
    const svc = new SocialService(prisma as never);
    await svc.sendFriendRequest('u1', 'u2');

    await expect(svc.blockUser('u1', 'u1')).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.reportPlayer('u1', 'u1', 'spam')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    const blockRes = await svc.blockUser('u1', 'u2');
    expect(blockRes.blocked).toBe(true);
    expect(prisma.friendships).toHaveLength(0);

    const reportRes = await svc.reportPlayer('u1', 'u2', 'cheating', ' suspicious move ');
    expect(reportRes.status).toBe('open');
  });

  it('maps achievement unlock state and match history outcomes', async () => {
    const prisma = createMockPrisma();
    const svc = new SocialService(prisma as never);

    const achs = await svc.listAchievements('u1');
    expect(achs).toHaveLength(2);
    expect(achs[0]?.unlocked).toBe(true);
    expect(achs[1]?.unlocked).toBe(false);

    const matches = await svc.listMyMatchHistory('u1');
    expect(matches.map((m) => m.outcome)).toEqual(['win', 'draw', 'loss']);
  });

  it('merges 270-level progress monotonically and rejects non-leveled games', async () => {
    const prisma = createMockPrisma();
    const svc = new SocialService(prisma as never);

    await expect(
      svc.upsertLevelProgress('u1', 'block-blaster', 2, 2, [1]),
    ).rejects.toBeInstanceOf(BadRequestException);

    const first = await svc.upsertLevelProgress('u1', 'arrow-puzzle', 5, 5, [1, 2, 3, 4]);
    expect(first.unlockedLevel).toBe(5);

    const merged = await svc.upsertLevelProgress('u1', 'arrow-puzzle', 3, 2, [2, 6, 999]);
    expect(merged.unlockedLevel).toBe(5);
    expect(merged.lastLevel).toBe(2);
    expect(merged.completedLevels).toEqual([1, 2, 3, 4, 6]);
  });
});
