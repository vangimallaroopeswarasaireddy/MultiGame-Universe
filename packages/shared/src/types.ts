export type GameStatus = 'planned' | 'in_development' | 'playable';

export type GameCategory =
  | 'Strategy'
  | 'Board'
  | 'Casual'
  | 'Sports'
  | 'Arcade'
  | 'Cards'
  | 'Puzzle'
  | 'Trivia';

export type UserRole = 'player' | 'moderator' | 'admin';

export type PlatformKind = 'web' | 'android';

export interface GameModeDto {
  id: string;
  code: string;
  label: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  isOnline: boolean;
  isRanked: boolean;
}

export interface GameDto {
  id: string;
  slug: string;
  name: string;
  shortTagline: string;
  description: string;
  category: GameCategory;
  status: GameStatus;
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
  modes: GameModeDto[];
  openRoomCount?: number;
}

export interface PrivacySettingsDto {
  showPresence: boolean;
  allowInvites: boolean;
  showMatchHistory: boolean;
}

export interface PlayerProfileDto {
  id: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  onlineStatus: string;
  privacySettings: PrivacySettingsDto;
  xp: number;
  level: number;
  totalMatches: number;
  wins: number;
  losses: number;
  draws: number;
  createdAt: string;
}

export interface AuthSessionResponse {
  token: string;
  expiresAt: string;
  user: PlayerProfileDto;
}

export interface RoomPlayerDto {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  seatIndex: number;
  isReady: boolean;
  role: string;
  joinedAt: string;
}

export interface RoomMessageDto {
  id: string;
  roomId: string;
  senderUserId: string;
  senderName: string;
  body: string;
  createdAt: string;
}

export interface GameRoomDto {
  id: string;
  code: string;
  gameId: string;
  gameSlug: string;
  gameName: string;
  hostUserId: string;
  hostName: string;
  name: string;
  modeCode: string;
  isPrivate: boolean;
  status: 'waiting' | 'in_progress' | 'closed';
  maxPlayers: number;
  playerCount: number;
  players: RoomPlayerDto[];
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  isRead: boolean;
  createdAt: string;
}

export interface LeaderboardEntryDto {
  rank: number;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  gameSlug: string;
  gameName: string;
  rating: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  bestScore: number;
  winRate: number;
}

export interface TournamentDto {
  id: string;
  gameId: string;
  gameSlug: string;
  gameName: string;
  title: string;
  description: string;
  format: string;
  status: string;
  maxParticipants: number;
  startsAt: string | null;
  createdAt: string;
}

export interface AuditLogDto {
  id: string;
  actorEmail: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuthProviderInfo {
  id: 'google' | 'email';
  label: string;
  configured: boolean;
  mode: string;
  platforms: PlatformKind[];
  notes: string;
  requiredEnv: string[];
  webClientIdConfigured: boolean;
  androidClientIdConfigured: boolean;
}

export interface ApiHealthResponse {
  status: 'ok' | 'degraded';
  service: string;
  milestone: string;
  version: string;
  uptimeSeconds: number;
  database: 'connected' | 'disconnected';
  databaseError?: string;
  platforms: PlatformKind[];
  timestamp: string;
}

export interface OnlineMatchDto {
  matchId: string;
  roomId: string;
  gameSlug: string;
  status: 'active' | 'finished' | 'abandoned';
  state: unknown;
  startedAt: string;
  finishedAt: string | null;
}

export interface PlayerSummaryDto {
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  onlineStatus: string;
  level: number;
}

export interface FriendshipDto {
  id: string;
  status: 'pending' | 'accepted' | 'declined';
  direction: 'incoming' | 'outgoing';
  peer: PlayerSummaryDto;
  createdAt: string;
}

export interface AchievementDto {
  id: string;
  code: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
  icon: string;
  unlocked: boolean;
  unlockedAt: string | null;
}

export interface MatchHistoryItemDto {
  id: string;
  gameSlug: string;
  gameName: string;
  modeCode: string;
  status: string;
  outcome: 'win' | 'loss' | 'draw' | 'active';
  startedAt: string;
  finishedAt: string | null;
}

export interface LevelProgressDto {
  gameSlug: string;
  unlockedLevel: number;
  lastLevel: number;
  completedLevels: number[];
  updatedAt: string;
}
