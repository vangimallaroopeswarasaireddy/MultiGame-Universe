import { createRequire } from 'node:module';
import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TEN_GAMES_CATALOG } from '@multigame/shared';
import { GameStatus as PrismaGameStatus, UserRole as PrismaUserRole } from '@multigame/database';

const nodeRequire = createRequire(import.meta.url);
const { AppModule } = nodeRequire('../apps/api/dist/app.module.js');
const { PrismaService } = nodeRequire('../apps/api/dist/prisma/prisma.service.js');

function toPrismaStatus(s: string) {
  if (s === 'in_development') return PrismaGameStatus.IN_DEVELOPMENT;
  if (s === 'playable') return PrismaGameStatus.PLAYABLE;
  return PrismaGameStatus.PLANNED;
}

describe('MultiGame Universe API (NestJS integration)', () => {
  let app: INestApplication;
  let dbConnected = true;

  const seededGames = TEN_GAMES_CATALOG.map((g, idx) => ({
    id: `00000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
    slug: g.slug,
    name: g.name,
    shortTagline: g.shortTagline,
    description: g.description,
    category: g.category,
    status: toPrismaStatus(g.status),
    milestone: g.milestone,
    minPlayers: g.minPlayers,
    maxPlayers: g.maxPlayers,
    avgDurationMin: g.avgDurationMin,
    difficultyTiers: g.difficultyTiers,
    rulesSummary: g.rulesSummary,
    features: g.features,
    coverImage: g.coverImage,
    sortOrder: g.sortOrder,
    isFeatured: g.isFeatured,
    isAvailable: true,
    modes: g.modes.map((m, mIdx) => ({
      id: `00000000-0000-4000-9000-${String(idx * 10 + mIdx + 1).padStart(12, '0')}`,
      ...m,
    })),
    _count: { rooms: 0 },
  }));

  const usersByEmail = new Map<
    string,
    {
      id: string;
      email: string;
      emailVerified: boolean;
      passwordHash: string | null;
      role: typeof PrismaUserRole.PLAYER;
      isActive: boolean;
      createdAt: Date;
      profile: {
        username: string;
        displayName: string;
        avatarUrl: null;
        bio: string;
        onlineStatus: string;
        showPresence: boolean;
        allowInvites: boolean;
        showMatchHistory: boolean;
        xp: number;
        level: number;
        totalMatches: number;
        wins: number;
        losses: number;
        draws: number;
      };
    }
  >();

  const mockPrisma = {
    $transaction: async <T>(fn: (tx: typeof mockPrisma) => Promise<T>) => fn(mockPrisma),
    checkDatabaseConnection: async () =>
      dbConnected
        ? { connected: true }
        : { connected: false, error: 'Simulated disconnected DB' },
    game: {
      findMany: async () => seededGames,
      findUnique: async ({ where }: { where: { slug?: string } }) =>
        seededGames.find((g) => g.slug === where.slug) ?? null,
    },
    gameRoom: {
      findMany: async () => [],
    },
    userGameStat: {
      findMany: async () => [],
    },
    tournament: {
      findMany: async () => [],
    },
    session: {
      create: async () => ({ id: 'sess-created' }),
      findUnique: async ({ where }: { where: { tokenHash: string } }) => {
        const crypto = nodeRequire('node:crypto') as typeof import('node:crypto');
        const expectedHash = crypto
          .createHash('sha256')
          .update('valid-player-session-token')
          .digest('hex');
        if (where.tokenHash === expectedHash) {
          return {
            id: 'sess-1',
            userId: 'u-player-1',
            tokenHash: expectedHash,
            revokedAt: null,
            expiresAt: new Date(Date.now() + 60_000),
            user: {
              id: 'u-player-1',
              email: 'player@example.com',
              role: PrismaUserRole.PLAYER,
              isActive: true,
            },
          };
        }
        return null;
      },
      updateMany: async () => ({ count: 0 }),
    },
    profile: {
      findUnique: async () => null,
    },
    notification: {
      create: async () => ({ id: 'note-1' }),
    },
    auditLog: {
      create: async () => ({ id: 'audit-1' }),
    },
    user: {
      create: async ({
        data,
      }: {
        data: {
          email: string;
          emailVerified: boolean;
          passwordHash: string | null;
          role: typeof PrismaUserRole.PLAYER;
          profile: { create: { username: string; displayName: string; avatarUrl: null; onlineStatus: string } };
        };
      }) => {
        const created = {
          id: 'u-email-1',
          email: data.email,
          emailVerified: data.emailVerified,
          passwordHash: data.passwordHash,
          role: data.role,
          isActive: true,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          profile: {
            username: data.profile.create.username,
            displayName: data.profile.create.displayName,
            avatarUrl: null,
            bio: '',
            onlineStatus: data.profile.create.onlineStatus,
            showPresence: true,
            allowInvites: true,
            showMatchHistory: true,
            xp: 0,
            level: 1,
            totalMatches: 0,
            wins: 0,
            losses: 0,
            draws: 0,
          },
        };
        usersByEmail.set(created.email, created);
        return created;
      },
      findUnique: async ({ where }: { where: { email?: string; id?: string } }) => {
        if (where.email && usersByEmail.has(where.email)) {
          return usersByEmail.get(where.email)!;
        }
        if (where.email && where.email !== 'player@example.com') {
          return null;
        }
        return {
          id: 'u-player-1',
          email: 'player@example.com',
          emailVerified: true,
          passwordHash: null,
          role: PrismaUserRole.PLAYER,
          isActive: true,
          createdAt: new Date('2026-01-01T00:00:00Z'),
          profile: {
            username: 'player_one',
            displayName: 'Player One',
            avatarUrl: null,
            bio: '',
            onlineStatus: 'online',
            showPresence: true,
            allowInvites: true,
            showMatchHistory: true,
            xp: 0,
            level: 1,
            totalMatches: 0,
            wins: 0,
            losses: 0,
            draws: 0,
          },
        };
      },
    },
    $disconnect: async () => undefined,
  };

  beforeAll(async () => {
    delete process.env['GOOGLE_WEB_CLIENT_ID'];
    delete process.env['GOOGLE_ANDROID_CLIENT_ID'];

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    dbConnected = true;
    delete process.env['GOOGLE_WEB_CLIENT_ID'];
    delete process.env['GOOGLE_ANDROID_CLIENT_ID'];
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/v1/health reports ok when DB connected and degraded/503 on ready when down', async () => {
    const okRes = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(okRes.body.status).toBe('ok');
    expect(okRes.body.database).toBe('connected');
    expect(okRes.body.platforms).toEqual(['web', 'android']);

    dbConnected = false;
    const degradedRes = await request(app.getHttpServer()).get('/api/v1/health').expect(200);
    expect(degradedRes.body.status).toBe('degraded');
    expect(degradedRes.body.database).toBe('disconnected');
    await request(app.getHttpServer()).get('/api/v1/health/ready').expect(503);
  });

  it('GET /api/v1/games returns all 14 games as playable', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/games').expect(200);
    expect(res.body.total).toBe(14);
    expect(res.body.games).toHaveLength(14);
    const playable = res.body.games.filter(
      (g: { status: string }) => g.status === 'playable',
    );
    expect(playable).toHaveLength(14);
  });

  it('GET /api/v1/games/:slug returns details or 404', async () => {
    const chess = await request(app.getHttpServer()).get('/api/v1/games/chess').expect(200);
    expect(chess.body.game.name).toBe('Chess');
    await request(app.getHttpServer()).get('/api/v1/games/unknown-game').expect(404);
  });

  it('reports Google OAuth honestly unconfigured and returns 503 instead of simulating login', async () => {
    const providers = await request(app.getHttpServer())
      .get('/api/v1/auth/providers')
      .expect(200);
    expect(providers.body.providers[0].id).toBe('google');
    expect(providers.body.providers[0].configured).toBe(false);
    expect(providers.body.providers[1].id).toBe('email');
    expect(providers.body.providers[1].configured).toBe(true);

    const signIn = await request(app.getHttpServer())
      .post('/api/v1/auth/google')
      .send({ idToken: 'fake-token', platform: 'web' })
      .expect(503);
    expect(signIn.body.code).toBe('GOOGLE_OAUTH_NOT_CONFIGURED');
  });

  it('validates DTOs and rejects protected endpoints without a valid session token', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/google')
      .send({ idToken: 'tok', platform: 'ios' })
      .expect(400);

    await request(app.getHttpServer()).get('/api/v1/users/me').expect(401);
    await request(app.getHttpServer()).post('/api/v1/rooms').send({}).expect(401);
    await request(app.getHttpServer()).get('/api/v1/admin/overview').expect(401);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/users/me')
      .set('Authorization', 'Bearer valid-player-session-token')
      .expect(200);
    expect(meRes.body.user.email).toBe('player@example.com');
    expect(meRes.body.user.role).toBe('player');

    await request(app.getHttpServer())
      .get('/api/v1/admin/overview')
      .set('Authorization', 'Bearer valid-player-session-token')
      .expect(403);
  });

  it('allows guest access to public rooms, leaderboards, and tournaments', async () => {
    await request(app.getHttpServer()).get('/api/v1/rooms').expect(200);
    await request(app.getHttpServer()).get('/api/v1/leaderboards').expect(200);
    await request(app.getHttpServer()).get('/api/v1/tournaments').expect(200);
  });

  it('registers, rejects duplicates, hashes passwords with scrypt, and authenticates via email', async () => {
    const regRes = await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'NewUser@Example.com',
        password: 'ValidPassword!9',
        displayName: 'New Player',
        platform: 'web',
      })
      .expect(201);
    expect(regRes.body.user.email).toBe('newuser@example.com');
    expect(regRes.body.token).toHaveLength(64);
    const stored = usersByEmail.get('newuser@example.com');
    expect(stored?.passwordHash?.startsWith('scrypt$')).toBe(true);
    expect(stored?.passwordHash).not.toContain('ValidPassword!9');

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({
        email: 'newuser@example.com',
        password: 'ValidPassword!9',
        displayName: 'Dup',
      })
      .expect(409);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'newuser@example.com', password: 'ValidPassword!9' })
      .expect(200);
    expect(loginRes.body.token).toHaveLength(64);

    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'newuser@example.com', password: 'WrongPassword!1' })
      .expect(401);
  });
});
