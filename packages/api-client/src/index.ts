import type {
  ApiHealthResponse,
  AchievementDto,
  AuditLogDto,
  AuthProviderInfo,
  AuthSessionResponse,
  FriendshipDto,
  GameDto,
  GameRoomDto,
  LeaderboardEntryDto,
  LevelProgressDto,
  MatchHistoryItemDto,
  NotificationDto,
  OnlineMatchDto,
  PlatformKind,
  PlayerProfileDto,
  PlayerSummaryDto,
  PrivacySettingsDto,
  RoomMessageDto,
  TournamentDto,
} from '@multigame/shared';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export interface ApiClientConfig {
  /** Base URL including version prefix, e.g. "http://localhost:3000/api/v1" or "/api/v1" */
  baseUrl: string;
  /** Optional token resolver returning the active session token for authenticated routes. */
  getToken?: () => string | null | Promise<string | null>;
  /** Optional custom fetch implementation (useful in tests). */
  fetchImpl?: typeof fetch;
}

export interface GameCatalogFilters {
  category?: string;
  status?: string;
  search?: string;
}

export interface UpdateProfilePayload {
  displayName?: string;
  username?: string;
  bio?: string;
  privacySettings?: PrivacySettingsDto;
}

export interface CreateRoomPayload {
  gameSlug: string;
  name: string;
  modeCode: string;
  isPrivate: boolean;
  maxPlayers: number;
}

export interface CreateTournamentPayload {
  gameSlug: string;
  title: string;
  description: string;
  format: 'single_elimination' | 'round_robin';
  maxParticipants: number;
  startsAt?: string | null;
}

export interface AdminReportDto {
  id: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'dismissed' | 'actioned';
  reporterName: string;
  reportedUserId: string;
  reportedName: string;
  reportedIsActive: boolean;
  createdAt: string;
}

export interface AdminQuizBankResponse {
  total: number;
  byCategory: Record<string, number>;
  byDifficulty: Record<string, number>;
  questions: Array<{
    id: string;
    category: string;
    difficulty: string;
    prompt: string;
    options: readonly string[];
    correctIndex: number;
  }>;
}

export interface AdminOverviewResponse {
  stats: {
    users: number;
    games: number;
    activeRooms: number;
    tournaments: number;
    openReports?: number;
  };
  users: Array<{
    id: string;
    email: string;
    role: string;
    isActive?: boolean;
    displayName: string | null;
    username: string | null;
    createdAt: string;
  }>;
  auditLogs: AuditLogDto[];
}

function normalizeBaseUrl(raw: string): string {
  return raw.replace(/\/+$/, '');
}

export class MultiGameApiClient {
  private readonly baseUrl: string;
  private readonly getToken?: () => string | null | Promise<string | null>;
  private readonly fetchImpl: typeof fetch;

  constructor(config: ApiClientConfig) {
    this.baseUrl = normalizeBaseUrl(config.baseUrl);
    this.getToken = config.getToken;
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  private async request<T>(
    path: string,
    options: RequestInit & { requireAuth?: boolean } = {},
  ): Promise<T> {
    const { requireAuth = false, headers: customHeaders, ...init } = options;
    const headers = new Headers(customHeaders);

    if (init.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    if (this.getToken) {
      const token = await this.getToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      } else if (requireAuth) {
        throw new ApiError('Please sign in to perform this action.', 401, 'AUTH_REQUIRED');
      }
    } else if (requireAuth) {
      throw new ApiError('Please sign in to perform this action.', 401, 'AUTH_REQUIRED');
    }

    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        ...init,
        headers,
      });
    } catch (error) {
      throw new ApiError(
        error instanceof Error
          ? `Unable to reach the MultiGame Universe API: ${error.message}`
          : 'Unable to reach the MultiGame Universe API.',
        0,
        'NETWORK_ERROR',
      );
    }

    const body = (await response.json().catch(() => ({}))) as T & {
      error?: string;
      message?: string | string[];
      code?: string;
    };

    if (!response.ok) {
      const message =
        typeof body.error === 'string'
          ? body.error
          : Array.isArray(body.message)
            ? body.message.join(', ')
            : typeof body.message === 'string'
              ? body.message
              : `Request failed with status ${response.status}.`;
      throw new ApiError(message, response.status, body.code);
    }

    return body;
  }

  health(): Promise<ApiHealthResponse> {
    return this.request<ApiHealthResponse>('/health');
  }

  async getAuthProviders(): Promise<AuthProviderInfo[]> {
    const data = await this.request<{ providers: AuthProviderInfo[] }>('/auth/providers');
    return data.providers;
  }

  signInWithGoogle(idToken: string, platform: PlatformKind = 'web'): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ idToken, platform }),
    });
  }

  registerWithEmail(
    email: string,
    password: string,
    displayName: string,
    platform: PlatformKind = 'web',
  ): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, displayName, platform }),
    });
  }

  loginWithEmail(
    email: string,
    password: string,
    platform: PlatformKind = 'web',
  ): Promise<AuthSessionResponse> {
    return this.request<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password, platform }),
    });
  }

  logout(): Promise<{ status: string }> {
    return this.request<{ status: string }>('/auth/logout', {
      method: 'POST',
    });
  }

  async getMe(): Promise<PlayerProfileDto> {
    const data = await this.request<{ user: PlayerProfileDto }>('/users/me', {
      requireAuth: true,
    });
    return data.user;
  }

  async updateMe(patch: UpdateProfilePayload): Promise<PlayerProfileDto> {
    const data = await this.request<{ user: PlayerProfileDto }>('/users/me', {
      method: 'PATCH',
      requireAuth: true,
      body: JSON.stringify(patch),
    });
    return data.user;
  }

  async getGames(filters?: GameCatalogFilters): Promise<GameDto[]> {
    const query = new URLSearchParams();
    if (filters?.category && filters.category !== 'All') {
      query.set('category', filters.category);
    }
    if (filters?.status && filters.status !== 'all') {
      query.set('status', filters.status);
    }
    if (filters?.search?.trim()) {
      query.set('search', filters.search.trim());
    }
    const qs = query.toString();
    const data = await this.request<{ games: GameDto[]; total: number }>(
      `/games${qs ? `?${qs}` : ''}`,
    );
    return data.games;
  }

  async getGame(slug: string): Promise<GameDto> {
    const data = await this.request<{ game: GameDto }>(
      `/games/${encodeURIComponent(slug)}`,
    );
    return data.game;
  }

  getRooms(gameSlug?: string): Promise<{ rooms: GameRoomDto[]; onlinePlayers: number }> {
    const qs = gameSlug ? `?gameSlug=${encodeURIComponent(gameSlug)}` : '';
    return this.request<{ rooms: GameRoomDto[]; onlinePlayers: number }>(`/rooms${qs}`);
  }

  async createRoom(payload: CreateRoomPayload): Promise<GameRoomDto> {
    const data = await this.request<{ room: GameRoomDto }>('/rooms', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(payload),
    });
    return data.room;
  }

  matchmake(gameSlug: string): Promise<{ room: GameRoomDto; matched: boolean }> {
    return this.request<{ room: GameRoomDto; matched: boolean }>('/rooms/matchmake', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ gameSlug }),
    });
  }

  getRoom(idOrCode: string): Promise<{ room: GameRoomDto; messages: RoomMessageDto[] }> {
    return this.request<{ room: GameRoomDto; messages: RoomMessageDto[] }>(
      `/rooms/${encodeURIComponent(idOrCode)}`,
      { requireAuth: true },
    );
  }

  async joinRoom(idOrCode: string): Promise<GameRoomDto> {
    const data = await this.request<{ room: GameRoomDto }>(
      `/rooms/${encodeURIComponent(idOrCode)}/join`,
      { method: 'POST', requireAuth: true },
    );
    return data.room;
  }

  async leaveRoom(idOrCode: string): Promise<GameRoomDto | null> {
    const data = await this.request<{ room: GameRoomDto | null }>(
      `/rooms/${encodeURIComponent(idOrCode)}/leave`,
      { method: 'POST', requireAuth: true },
    );
    return data.room;
  }

  async toggleRoomReady(idOrCode: string): Promise<GameRoomDto> {
    const data = await this.request<{ room: GameRoomDto }>(
      `/rooms/${encodeURIComponent(idOrCode)}/ready`,
      { method: 'POST', requireAuth: true },
    );
    return data.room;
  }

  async getRoomMatch(idOrCode: string): Promise<OnlineMatchDto | null> {
    const data = await this.request<{ match: OnlineMatchDto | null }>(
      `/rooms/${encodeURIComponent(idOrCode)}/match`,
      { requireAuth: true },
    );
    return data.match;
  }

  async getNotifications(): Promise<NotificationDto[]> {
    const data = await this.request<{ notifications: NotificationDto[] }>('/notifications', {
      requireAuth: true,
    });
    return data.notifications;
  }

  async markNotificationRead(id: string): Promise<boolean> {
    const data = await this.request<{ updated: boolean }>(
      `/notifications/${encodeURIComponent(id)}/read`,
      { method: 'POST', requireAuth: true },
    );
    return data.updated;
  }

  async getLeaderboards(gameSlug?: string): Promise<LeaderboardEntryDto[]> {
    const path =
      gameSlug && gameSlug !== 'all'
        ? `/leaderboards/${encodeURIComponent(gameSlug)}`
        : '/leaderboards';
    const data = await this.request<{ entries: LeaderboardEntryDto[] }>(path);
    return data.entries;
  }

  async getTournaments(): Promise<TournamentDto[]> {
    const data = await this.request<{ tournaments: TournamentDto[] }>('/tournaments');
    return data.tournaments;
  }

  async createTournament(payload: CreateTournamentPayload): Promise<TournamentDto> {
    const data = await this.request<{ tournament: TournamentDto }>('/tournaments', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify(payload),
    });
    return data.tournament;
  }

  getAdminOverview(): Promise<AdminOverviewResponse> {
    return this.request<AdminOverviewResponse>('/admin/overview', {
      requireAuth: true,
    });
  }

  async adminUpdateGame(
    slug: string,
    patch: { status?: 'planned' | 'in_development' | 'playable'; isAvailable?: boolean; isFeatured?: boolean },
  ): Promise<GameDto> {
    const data = await this.request<{ game: GameDto }>(
      `/admin/games/${encodeURIComponent(slug)}`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify(patch),
      },
    );
    return data.game;
  }

  async adminGetReports(status?: string): Promise<AdminReportDto[]> {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    const data = await this.request<{ reports: AdminReportDto[] }>(
      `/admin/reports${qs}`,
      { requireAuth: true },
    );
    return data.reports;
  }

  async adminUpdateReport(
    reportId: string,
    status: AdminReportDto['status'],
    note?: string,
  ): Promise<{ id: string; status: AdminReportDto['status'] }> {
    const data = await this.request<{
      report: { id: string; status: AdminReportDto['status'] };
    }>(`/admin/reports/${encodeURIComponent(reportId)}`, {
      method: 'PATCH',
      requireAuth: true,
      body: JSON.stringify({ status, note }),
    });
    return data.report;
  }

  async adminUpdateUser(
    userId: string,
    patch: { role?: 'player' | 'admin'; isActive?: boolean },
  ): Promise<AdminOverviewResponse['users'][number]> {
    const data = await this.request<{ user: AdminOverviewResponse['users'][number] }>(
      `/admin/users/${encodeURIComponent(userId)}`,
      {
        method: 'PATCH',
        requireAuth: true,
        body: JSON.stringify(patch),
      },
    );
    return data.user;
  }

  adminGetQuizBank(): Promise<AdminQuizBankResponse> {
    return this.request<AdminQuizBankResponse>('/admin/quiz-bank', {
      requireAuth: true,
    });
  }

  async searchPlayers(q: string): Promise<PlayerSummaryDto[]> {
    const data = await this.request<{ players: PlayerSummaryDto[] }>(
      `/players/search?q=${encodeURIComponent(q)}`,
      { requireAuth: true },
    );
    return data.players;
  }

  async getFriends(): Promise<FriendshipDto[]> {
    const data = await this.request<{ friends: FriendshipDto[] }>('/friends', {
      requireAuth: true,
    });
    return data.friends;
  }

  async sendFriendRequest(addresseeUserId: string): Promise<FriendshipDto> {
    const data = await this.request<{ friendship: FriendshipDto }>('/friends/request', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ addresseeUserId }),
    });
    return data.friendship;
  }

  async respondFriendRequest(
    friendshipId: string,
    action: 'accept' | 'decline',
  ): Promise<FriendshipDto> {
    const data = await this.request<{ friendship: FriendshipDto }>(
      `/friends/${encodeURIComponent(friendshipId)}/respond`,
      {
        method: 'POST',
        requireAuth: true,
        body: JSON.stringify({ action }),
      },
    );
    return data.friendship;
  }

  async removeFriend(friendshipId: string): Promise<void> {
    await this.request(`/friends/${encodeURIComponent(friendshipId)}`, {
      method: 'DELETE',
      requireAuth: true,
    });
  }

  async blockUser(blockedUserId: string): Promise<void> {
    await this.request('/users/block', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ blockedUserId }),
    });
  }

  async reportPlayer(reportedUserId: string, reason: string, details = ''): Promise<void> {
    await this.request('/reports', {
      method: 'POST',
      requireAuth: true,
      body: JSON.stringify({ reportedUserId, reason, details }),
    });
  }

  async getAchievements(): Promise<AchievementDto[]> {
    const data = await this.request<{ achievements: AchievementDto[] }>('/achievements');
    return data.achievements;
  }

  async getMyMatchHistory(): Promise<MatchHistoryItemDto[]> {
    const data = await this.request<{ matches: MatchHistoryItemDto[] }>('/matches/me', {
      requireAuth: true,
    });
    return data.matches;
  }

  async getLevelProgress(): Promise<LevelProgressDto[]> {
    const data = await this.request<{ progress: LevelProgressDto[] }>('/progress', {
      requireAuth: true,
    });
    return data.progress;
  }

  async syncLevelProgress(
    gameSlug: string,
    payload: { unlockedLevel: number; lastLevel: number; completedLevels: number[] },
  ): Promise<LevelProgressDto> {
    const data = await this.request<{ progress: LevelProgressDto }>(
      `/progress/${encodeURIComponent(gameSlug)}`,
      {
        method: 'PUT',
        requireAuth: true,
        body: JSON.stringify(payload),
      },
    );
    return data.progress;
  }
}

export function createApiClient(config: ApiClientConfig): MultiGameApiClient {
  return new MultiGameApiClient(config);
}
