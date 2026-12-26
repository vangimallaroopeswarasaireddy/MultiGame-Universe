import crypto from 'node:crypto';
import {
  ConflictException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { UserRole as PrismaUserRole } from '@multigame/database';
import type { AuthProviderInfo, AuthSessionResponse, PlatformKind } from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';
import { getAdminEmails, getGoogleClientIds, getSessionTtlDays } from '../config/env';
import { mapUserToProfileDto } from '../common/mappers';
import type { AuthenticatedUserContext } from './auth.decorators';
import { hashPassword, verifyPassword } from './password';

export interface VerifiedGoogleIdentity {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
  picture?: string;
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function makeInitialUsername(email: string, seed: string): string {
  const local = (email.split('@')[0] ?? 'player')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 14);
  const suffix = seed.slice(-4).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  return `${local || 'player'}_${suffix}`;
}

@Injectable()
export class AuthService {
  private readonly oauthClient = new OAuth2Client();

  constructor(private readonly prisma: PrismaService) {}

  getProviderInfo(): AuthProviderInfo[] {
    const { webClientId, androidClientId, allClientIds } = getGoogleClientIds();
    const configured = allClientIds.length > 0;
    return [
      {
        id: 'google',
        label: 'Google',
        configured,
        mode: 'Google OAuth 2.0 OIDC ID Token (verified server-side via google-auth-library)',
        platforms: ['web', 'android'],
        notes: configured
          ? 'Google Sign-In backend verification is enabled. Clients submit a Google ID token for cryptographic verification.'
          : 'Google Sign-In is NOT configured yet. Set GOOGLE_WEB_CLIENT_ID and/or GOOGLE_ANDROID_CLIENT_ID on the server. No login is simulated.',
        requiredEnv: [
          'GOOGLE_WEB_CLIENT_ID',
          'GOOGLE_ANDROID_CLIENT_ID',
          'SESSION_SECRET',
        ],
        webClientIdConfigured: Boolean(webClientId),
        androidClientIdConfigured: Boolean(androidClientId),
      },
      {
        id: 'email',
        label: 'Email & Password',
        configured: true,
        mode: 'Email registration & login with per-user salted scrypt hashing and PostgreSQL sessions',
        platforms: ['web', 'android'],
        notes: 'Passwords are never stored in plaintext. Sessions use SHA-256-hashed opaque tokens.',
        requiredEnv: ['DATABASE_URL'],
        webClientIdConfigured: true,
        androidClientIdConfigured: true,
      },
    ];
  }

  async registerWithEmail(
    emailInput: string,
    password: string,
    displayName: string,
    platform: PlatformKind = 'web',
    userAgent?: string,
  ): Promise<AuthSessionResponse> {
    const email = emailInput.trim().toLowerCase();
    const cleanName = displayName.trim().slice(0, 32);
    const passwordHash = await hashPassword(password);
    const adminEmails = getAdminEmails();
    const shouldBeAdmin = adminEmails.has(email);

    const result = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.user.findUnique({ where: { email } });
      if (existing) {
        throw new ConflictException('An account with this email already exists.');
      }

      const usernameBase = makeInitialUsername(email, crypto.randomBytes(4).toString('hex'));
      const existingUsername = await tx.profile.findUnique({
        where: { username: usernameBase },
      });
      const uniqueUsername = existingUsername
        ? `${usernameBase.slice(0, 18)}_${crypto.randomBytes(2).toString('hex')}`
        : usernameBase;

      const user = await tx.user.create({
        data: {
          email,
          emailVerified: false,
          passwordHash,
          role: shouldBeAdmin ? PrismaUserRole.ADMIN : PrismaUserRole.PLAYER,
          profile: {
            create: {
              username: uniqueUsername,
              displayName: cleanName,
              avatarUrl: null,
              onlineStatus: 'online',
            },
          },
        },
        include: { profile: true },
      });

      await tx.notification.create({
        data: {
          userId: user.id,
          type: 'welcome',
          title: 'Welcome to MultiGame Universe',
          body: 'Your account is ready. Explore all 14 games or create a multiplayer room lobby.',
          payload: { provider: 'email' },
        },
      });
      await tx.auditLog.create({
        data: {
          actorUserId: user.id,
          action: 'user.registered',
          targetType: 'user',
          targetId: user.id,
          metadata: { provider: 'email', platform, role: user.role },
        },
      });

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashSessionToken(rawToken);
      const ttlMs = getSessionTtlDays() * 24 * 60 * 60 * 1000;
      const expiresAt = new Date(Date.now() + ttlMs);

      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash,
          platform,
          userAgent: userAgent?.slice(0, 250) ?? null,
          expiresAt,
        },
      });

      return { rawToken, expiresAt, user };
    });

    return {
      token: result.rawToken,
      expiresAt: result.expiresAt.toISOString(),
      user: mapUserToProfileDto(result.user),
    };
  }

  async loginWithEmail(
    emailInput: string,
    password: string,
    platform: PlatformKind = 'web',
    userAgent?: string,
  ): Promise<AuthSessionResponse> {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    const valid = await verifyPassword(password, user?.passwordHash);
    if (!user || !valid || !user.isActive) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(rawToken);
    const ttlMs = getSessionTtlDays() * 24 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + ttlMs);

    await this.prisma.session.create({
      data: {
        userId: user.id,
        tokenHash,
        platform,
        userAgent: userAgent?.slice(0, 250) ?? null,
        expiresAt,
      },
    });

    return {
      token: rawToken,
      expiresAt: expiresAt.toISOString(),
      user: mapUserToProfileDto(user),
    };
  }

  async verifyGoogleIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
    const { allClientIds } = getGoogleClientIds();
    if (allClientIds.length === 0) {
      throw new ServiceUnavailableException({
        error:
          'Google Sign-In is not configured on this server. Set GOOGLE_WEB_CLIENT_ID and/or GOOGLE_ANDROID_CLIENT_ID and retry.',
        code: 'GOOGLE_OAUTH_NOT_CONFIGURED',
      });
    }

    try {
      const ticket = await this.oauthClient.verifyIdToken({
        idToken,
        audience: allClientIds,
      });
      const payload = ticket.getPayload();
      if (!payload || !payload.sub || !payload.email) {
        throw new UnauthorizedException('Google token is missing required identity claims.');
      }
      if (!payload.email_verified) {
        throw new UnauthorizedException('Google account email must be verified.');
      }
      return {
        sub: payload.sub,
        email: payload.email.toLowerCase(),
        emailVerified: true,
        name: payload.name,
        picture: payload.picture,
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      throw new UnauthorizedException('Invalid or expired Google ID token.');
    }
  }

  async signInWithGoogle(
    idToken: string,
    platform: PlatformKind = 'web',
    userAgent?: string,
  ): Promise<AuthSessionResponse> {
    const identity = await this.verifyGoogleIdToken(idToken);
    const adminEmails = getAdminEmails();
    const shouldBeAdmin = adminEmails.has(identity.email);

    const result = await this.prisma.$transaction(async (tx) => {
      const existingOAuth = await tx.oAuthAccount.findUnique({
        where: {
          provider_providerUserId: {
            provider: 'google',
            providerUserId: identity.sub,
          },
        },
        include: {
          user: { include: { profile: true } },
        },
      });

      let user = existingOAuth?.user ?? null;
      let isNewUser = false;

      if (!user) {
        const existingByEmail = await tx.user.findUnique({
          where: { email: identity.email },
          include: { profile: true },
        });
        user = existingByEmail;
      }

      if (!user) {
        isNewUser = true;
        const usernameBase = makeInitialUsername(identity.email, identity.sub);
        const existingUsername = await tx.profile.findUnique({
          where: { username: usernameBase },
        });
        const uniqueUsername = existingUsername
          ? `${usernameBase.slice(0, 18)}_${crypto.randomBytes(2).toString('hex')}`
          : usernameBase;

        user = await tx.user.create({
          data: {
            email: identity.email,
            emailVerified: identity.emailVerified,
            role: shouldBeAdmin ? PrismaUserRole.ADMIN : PrismaUserRole.PLAYER,
            profile: {
              create: {
                username: uniqueUsername,
                displayName:
                  identity.name?.trim() || identity.email.split('@')[0] || 'Player',
                avatarUrl: identity.picture ?? null,
                onlineStatus: 'online',
              },
            },
          },
          include: { profile: true },
        });
      } else if (shouldBeAdmin && user.role !== PrismaUserRole.ADMIN) {
        user = await tx.user.update({
          where: { id: user.id },
          data: { role: PrismaUserRole.ADMIN },
          include: { profile: true },
        });
      }

      await tx.oAuthAccount.upsert({
        where: {
          provider_providerUserId: {
            provider: 'google',
            providerUserId: identity.sub,
          },
        },
        create: {
          userId: user.id,
          provider: 'google',
          providerUserId: identity.sub,
          email: identity.email,
        },
        update: {
          email: identity.email,
        },
      });

      if (isNewUser) {
        await tx.notification.create({
          data: {
            userId: user.id,
            type: 'welcome',
            title: 'Welcome to MultiGame Universe',
            body: 'Your account is verified. Explore all 14 games or create a multiplayer room lobby.',
            payload: { milestone: 'M1' },
          },
        });
        await tx.auditLog.create({
          data: {
            actorUserId: user.id,
            action: 'user.registered',
            targetType: 'user',
            targetId: user.id,
            metadata: { provider: 'google', platform, role: user.role },
          },
        });
      }

      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = hashSessionToken(rawToken);
      const ttlMs = getSessionTtlDays() * 24 * 60 * 60 * 1000;
      const expiresAt = new Date(Date.now() + ttlMs);

      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash,
          platform,
          userAgent: userAgent?.slice(0, 250) ?? null,
          expiresAt,
        },
      });

      return { rawToken, expiresAt, user };
    });

    return {
      token: result.rawToken,
      expiresAt: result.expiresAt.toISOString(),
      user: mapUserToProfileDto(result.user),
    };
  }

  async verifySessionToken(rawToken: string): Promise<AuthenticatedUserContext> {
    if (!rawToken || rawToken.trim().length < 16) {
      throw new UnauthorizedException('Authentication token is invalid.');
    }

    const tokenHash = hashSessionToken(rawToken.trim());
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          select: { id: true, email: true, role: true, isActive: true },
        },
      },
    });

    if (
      !session ||
      session.revokedAt !== null ||
      session.expiresAt.getTime() <= Date.now() ||
      !session.user.isActive
    ) {
      throw new UnauthorizedException('Session is invalid or has expired.');
    }

    return {
      userId: session.user.id,
      sessionId: session.id,
      email: session.user.email,
      role: session.user.role,
    };
  }

  async revokeSession(rawToken?: string): Promise<void> {
    if (!rawToken || rawToken.trim().length < 16) return;
    const tokenHash = hashSessionToken(rawToken.trim());
    await this.prisma.session
      .updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      .catch(() => undefined);
  }
}
