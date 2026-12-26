import { GameStatus as PrismaGameStatus, RoomStatus as PrismaRoomStatus, TournamentStatus as PrismaTournamentStatus, UserRole as PrismaUserRole } from '@multigame/database';
import type {
  GameDto,
  GameRoomDto,
  GameStatus,
  PlayerProfileDto,
  UserRole,
} from '@multigame/shared';

export function fromPrismaGameStatus(status: PrismaGameStatus): GameStatus {
  if (status === PrismaGameStatus.PLAYABLE) return 'playable';
  if (status === PrismaGameStatus.IN_DEVELOPMENT) return 'in_development';
  return 'planned';
}

export function toPrismaGameStatus(status: GameStatus): PrismaGameStatus {
  if (status === 'playable') return PrismaGameStatus.PLAYABLE;
  if (status === 'in_development') return PrismaGameStatus.IN_DEVELOPMENT;
  return PrismaGameStatus.PLANNED;
}

export function fromPrismaRole(role: PrismaUserRole): UserRole {
  if (role === PrismaUserRole.ADMIN) return 'admin';
  if (role === PrismaUserRole.MODERATOR) return 'moderator';
  return 'player';
}

export function fromPrismaRoomStatus(
  status: PrismaRoomStatus,
): GameRoomDto['status'] {
  if (status === PrismaRoomStatus.IN_PROGRESS) return 'in_progress';
  if (status === PrismaRoomStatus.CLOSED) return 'closed';
  return 'waiting';
}

export function fromPrismaTournamentStatus(status: PrismaTournamentStatus): string {
  return status.toLowerCase();
}

export interface UserWithProfileRecord {
  id: string;
  email: string;
  emailVerified: boolean;
  role: PrismaUserRole;
  createdAt: Date;
  profile: {
    username: string;
    displayName: string;
    avatarUrl: string | null;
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
  } | null;
}

export function mapUserToProfileDto(user: UserWithProfileRecord): PlayerProfileDto {
  const profile = user.profile;
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    role: fromPrismaRole(user.role),
    username: profile?.username ?? `player_${user.id.slice(0, 8)}`,
    displayName: profile?.displayName ?? user.email.split('@')[0] ?? 'Player',
    avatarUrl: profile?.avatarUrl ?? null,
    bio: profile?.bio ?? '',
    onlineStatus: profile?.onlineStatus ?? 'offline',
    privacySettings: {
      showPresence: profile?.showPresence ?? true,
      allowInvites: profile?.allowInvites ?? true,
      showMatchHistory: profile?.showMatchHistory ?? true,
    },
    xp: profile?.xp ?? 0,
    level: profile?.level ?? 1,
    totalMatches: profile?.totalMatches ?? 0,
    wins: profile?.wins ?? 0,
    losses: profile?.losses ?? 0,
    draws: profile?.draws ?? 0,
    createdAt: user.createdAt.toISOString(),
  };
}

export interface GameWithModesRecord {
  id: string;
  slug: string;
  name: string;
  shortTagline: string;
  description: string;
  category: string;
  status: PrismaGameStatus;
  milestone: string;
  minPlayers: number;
  maxPlayers: number;
  avgDurationMin: number;
  difficultyTiers: string[];
  rulesSummary: string[];
  features: string[];
  coverImage: string | null;
  sortOrder: number;
  isFeatured: boolean;
  isAvailable: boolean;
  modes: Array<{
    id: string;
    code: string;
    label: string;
    description: string;
    minPlayers: number;
    maxPlayers: number;
    isOnline: boolean;
    isRanked: boolean;
  }>;
  _count?: { rooms: number };
}

export function mapGameToDto(game: GameWithModesRecord): GameDto {
  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    shortTagline: game.shortTagline,
    description: game.description,
    category: game.category as GameDto['category'],
    status: fromPrismaGameStatus(game.status),
    milestone: game.milestone,
    minPlayers: game.minPlayers,
    maxPlayers: game.maxPlayers,
    avgDurationMin: game.avgDurationMin,
    difficultyTiers: game.difficultyTiers,
    rulesSummary: game.rulesSummary,
    features: game.features,
    coverImage: game.coverImage,
    sortOrder: game.sortOrder,
    isFeatured: game.isFeatured,
    isAvailable: game.isAvailable,
    openRoomCount: game._count?.rooms ?? 0,
    modes: game.modes.map((m) => ({
      id: m.id,
      code: m.code,
      label: m.label,
      description: m.description,
      minPlayers: m.minPlayers,
      maxPlayers: m.maxPlayers,
      isOnline: m.isOnline,
      isRanked: m.isRanked,
    })),
  };
}
