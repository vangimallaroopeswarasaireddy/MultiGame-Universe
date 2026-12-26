import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  GAME_CATEGORIES,
  type ApiHealthResponse,
  type GameCategory,
  type GameDto,
  type GameRoomDto,
  type LeaderboardEntryDto,
  type NotificationDto,
  type PlayerProfileDto,
  type TournamentDto,
} from '@multigame/shared';
import { buildGameCardViewModel } from '@multigame/game-ui';
import { api, getStoredSessionToken, setStoredSessionToken } from './lib/api';
import { hydrateCampaignProgressFromServer } from './lib/progression';
import { disconnectSocket } from './lib/socket';
import { GameArtwork } from './components/GameArtwork';
import { GameDetailModal } from './components/GameDetailModal';
import { AuthModal } from './components/AuthModal';
import { LoginView } from './components/LoginView';
import { HomeStage } from './components/HomeStage';
import { SiteFooter } from './components/SiteFooter';

const RoomsView = lazy(() =>
  import('./components/RoomsView').then((m) => ({ default: m.RoomsView })),
);
const RankingsView = lazy(() =>
  import('./components/RankingsView').then((m) => ({ default: m.RankingsView })),
);
const TournamentsView = lazy(() =>
  import('./components/TournamentsView').then((m) => ({ default: m.TournamentsView })),
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView })),
);
const AdminView = lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView })),
);
const FriendsView = lazy(() =>
  import('./components/FriendsView').then((m) => ({ default: m.FriendsView })),
);
const AchievementsView = lazy(() =>
  import('./components/AchievementsView').then((m) => ({ default: m.AchievementsView })),
);
const MatchHistoryView = lazy(() =>
  import('./components/MatchHistoryView').then((m) => ({ default: m.MatchHistoryView })),
);
const TicTacToeView = lazy(() =>
  import('./components/TicTacToeView').then((m) => ({ default: m.TicTacToeView })),
);
const Game2048View = lazy(() =>
  import('./components/games/Game2048View').then((m) => ({ default: m.Game2048View })),
);
const SnakeView = lazy(() =>
  import('./components/games/SnakeView').then((m) => ({ default: m.SnakeView })),
);
const SudokuView = lazy(() =>
  import('./components/games/SudokuView').then((m) => ({ default: m.SudokuView })),
);
const QuizView = lazy(() =>
  import('./components/games/QuizView').then((m) => ({ default: m.QuizView })),
);
const PrismCardsView = lazy(() =>
  import('./components/games/PrismCardsView').then((m) => ({ default: m.PrismCardsView })),
);
const LudoView = lazy(() =>
  import('./components/games/LudoView').then((m) => ({ default: m.LudoView })),
);
const ChessView = lazy(() =>
  import('./components/games/ChessView').then((m) => ({ default: m.ChessView })),
);
const CarromView = lazy(() =>
  import('./components/games/CarromView').then((m) => ({ default: m.CarromView })),
);
const PoolView = lazy(() =>
  import('./components/games/PoolView').then((m) => ({ default: m.PoolView })),
);
const ArrowPuzzleView = lazy(() =>
  import('./components/games/ArrowPuzzleView').then((m) => ({ default: m.ArrowPuzzleView })),
);
const BlockBlasterView = lazy(() =>
  import('./components/games/BlockBlasterView').then((m) => ({ default: m.BlockBlasterView })),
);
const BubbleShooterView = lazy(() =>
  import('./components/games/BubbleShooterView').then((m) => ({ default: m.BubbleShooterView })),
);
const MergeBlockView = lazy(() =>
  import('./components/games/MergeBlockView').then((m) => ({ default: m.MergeBlockView })),
);
import {
  BrandMark,
  Button,
  EmptyState,
  ErrorBanner,
  MobileBottomNav,
  SkeletonCard,
  SurfaceCard,
  type AppRoute,
} from './components/ui/DesignSystem';

type SortOption = 'recommended' | 'name' | 'fastest' | 'players' | 'milestone';

const CATEGORIES: Array<'All' | GameCategory> = ['All', ...GAME_CATEGORIES];

const ROUTE_PATHS: Record<AppRoute, string> = {
  home: '/',
  games: '/games',
  'play-chess': '/play/chess',
  'play-ludo': '/play/ludo',
  'play-tic-tac-toe': '/play/tic-tac-toe',
  'play-carrom': '/play/carrom',
  'play-snake': '/play/snake',
  'play-prism-cards': '/play/prism-cards',
  'play-sudoku': '/play/sudoku',
  'play-2048': '/play/2048',
  'play-quiz': '/play/quiz',
  'play-pool': '/play/pool',
  'play-arrow-puzzle': '/play/arrow-puzzle',
  'play-block-blaster': '/play/block-blaster',
  'play-bubble-shooter': '/play/bubble-shooter',
  'play-merge-block': '/play/merge-block',
  rooms: '/rooms',
  rankings: '/rankings',
  tournaments: '/tournaments',
  friends: '/friends',
  achievements: '/achievements',
  history: '/history',
  profile: '/profile',
  login: '/login',
  admin: '/admin',
};

const SLUG_TO_PLAY_ROUTE: Record<string, AppRoute> = {
  chess: 'play-chess',
  ludo: 'play-ludo',
  'tic-tac-toe': 'play-tic-tac-toe',
  carrom: 'play-carrom',
  snake: 'play-snake',
  'prism-cards': 'play-prism-cards',
  sudoku: 'play-sudoku',
  '2048': 'play-2048',
  quiz: 'play-quiz',
  pool: 'play-pool',
  'arrow-puzzle': 'play-arrow-puzzle',
  'block-blaster': 'play-block-blaster',
  'bubble-shooter': 'play-bubble-shooter',
  'merge-block': 'play-merge-block',
};

const PLAY_ROUTE_LABELS: Partial<Record<AppRoute, string>> = {
  'play-chess': 'Chess',
  'play-ludo': 'Ludo',
  'play-tic-tac-toe': 'Tic Tac Toe',
  'play-carrom': 'Carrom',
  'play-snake': 'Snake',
  'play-prism-cards': 'Prism Cards',
  'play-sudoku': 'Sudoku',
  'play-2048': '2048',
  'play-quiz': 'Quiz',
  'play-pool': 'Pool / Billiards',
  'play-arrow-puzzle': 'Arrow Puzzle',
  'play-block-blaster': 'Block Blaster',
  'play-bubble-shooter': 'Bubble Shooter HD 3',
  'play-merge-block': 'Merge Block',
};

function isPlayRoute(route: AppRoute): boolean {
  return route.startsWith('play-');
}

function resolveRouteFromPath(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const match = (Object.entries(ROUTE_PATHS) as Array<[AppRoute, string]>).find(
    ([, p]) => p === clean,
  );
  return match ? match[0] : 'home';
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRouteFromPath(window.location.pathname),
  );
  const [health, setHealth] = useState<ApiHealthResponse | null>(null);
  const [games, setGames] = useState<GameDto[]>([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [gamesError, setGamesError] = useState<string | null>(null);

  const [publicRooms, setPublicRooms] = useState<GameRoomDto[]>([]);
  const [leaderboards, setLeaderboards] = useState<LeaderboardEntryDto[]>([]);
  const [tournaments, setTournaments] = useState<TournamentDto[]>([]);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);

  const [categoryFilter, setCategoryFilter] = useState<'All' | GameCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | GameDto['status']>('all');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedGame, setSelectedGame] = useState<GameDto | null>(null);
  const [lobbyGameSlug, setLobbyGameSlug] = useState<string | null>(null);
  const [deepLinkJoinCode, setDeepLinkJoinCode] = useState<string | null>(null);

  const [user, setUser] = useState<PlayerProfileDto | null>(null);
  const [sessionChecked, setSessionChecked] = useState(() => !getStoredSessionToken());
  const [pendingPlayRoute, setPendingPlayRoute] = useState<AppRoute | null>(null);
  const [guestMode, setGuestMode] = useState(() => {
    try {
      return window.sessionStorage.getItem('mg_guest_mode') === '1';
    } catch {
      return false;
    }
  });
  const [guestName, setGuestName] = useState(() => {
    try {
      return window.sessionStorage.getItem('mg_guest_name') ?? '';
    } catch {
      return '';
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const activateGuestMode = useCallback((name?: string): boolean => {
    const cleanName = (name ?? '').trim().slice(0, 24);
    if (!cleanName) return false;
    setGuestMode(true);
    setGuestName(cleanName);
    try {
      window.sessionStorage.setItem('mg_guest_mode', '1');
      window.sessionStorage.setItem('mg_guest_name', cleanName);
    } catch {
      // sessionStorage may be unavailable in restricted browsers
    }
    return true;
  }, []);

  const clearGuestMode = useCallback(() => {
    setGuestMode(false);
    setGuestName('');
    try {
      window.sessionStorage.removeItem('mg_guest_mode');
      window.sessionStorage.removeItem('mg_guest_name');
    } catch {
      // ignore storage cleanup errors
    }
  }, []);

  const navigate = useCallback(
    (next: AppRoute, skipAuthGate = false) => {
      let target = next;
      if (isPlayRoute(next) && !skipAuthGate && !user && !guestMode) {
        setPendingPlayRoute(next);
        target = 'login';
      } else if (!isPlayRoute(next) && next !== 'login') {
        setPendingPlayRoute(null);
      }

      setRoute(target);
      const targetPath = ROUTE_PATHS[target];
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user, guestMode],
  );

  useEffect(() => {
    if (!sessionChecked) return;
    if (isPlayRoute(route) && !user && !guestMode) {
      setPendingPlayRoute(route);
      setRoute('login');
      if (window.location.pathname !== '/login') {
        window.history.replaceState({}, '', '/login');
      }
    }
  }, [route, sessionChecked, user, guestMode]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(resolveRouteFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const fetchCatalog = useCallback(async () => {
    setGamesLoading(true);
    setGamesError(null);
    try {
      const list = await api.getGames();
      setGames(list);
    } catch (err) {
      setGames([]);
      setGamesError(
        err instanceof Error
          ? err.message
          : 'Could not load the game catalog from the backend API.',
      );
    } finally {
      setGamesLoading(false);
    }
  }, []);

  const fetchLiveContext = useCallback(async () => {
    const [healthRes, roomsRes, lbRes, tourRes] = await Promise.allSettled([
      api.health(),
      api.getRooms(),
      api.getLeaderboards(),
      api.getTournaments(),
    ]);
    if (healthRes.status === 'fulfilled') setHealth(healthRes.value);
    else setHealth(null);
    if (roomsRes.status === 'fulfilled') setPublicRooms(roomsRes.value.rooms);
    if (lbRes.status === 'fulfilled') setLeaderboards(lbRes.value);
    if (tourRes.status === 'fulfilled') setTournaments(tourRes.value);
  }, []);

  const restoreSession = useCallback(async () => {
    if (!getStoredSessionToken()) {
      setUser(null);
      setSessionChecked(true);
      return;
    }
    try {
      const profile = await api.getMe();
      setUser(profile);
      hydrateCampaignProgressFromServer().catch(() => undefined);
      const notes = await api.getNotifications().catch(() => []);
      setNotifications(notes);
    } catch {
      setStoredSessionToken(null);
      setUser(null);
      setNotifications([]);
    } finally {
      setSessionChecked(true);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
    fetchLiveContext();
    restoreSession();

    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code && /^[a-zA-Z0-9]{4,8}$/.test(code)) {
      setDeepLinkJoinCode(code.toUpperCase());
      navigate('rooms');
    }
  }, [fetchCatalog, fetchLiveContext, restoreSession, navigate]);

  const filteredGames = useMemo(() => {
    const list = games.filter((g) => {
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && g.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          g.name.toLowerCase().includes(q) ||
          g.shortTagline.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sortBy === 'fastest') sorted.sort((a, b) => a.avgDurationMin - b.avgDurationMin);
    if (sortBy === 'players') sorted.sort((a, b) => b.maxPlayers - a.maxPlayers);
    if (sortBy === 'milestone') sorted.sort((a, b) => a.milestone.localeCompare(b.milestone));
    if (sortBy === 'recommended') sorted.sort((a, b) => a.sortOrder - b.sortOrder);
    return sorted;
  }, [games, categoryFilter, statusFilter, sortBy, searchQuery]);

  const handleOpenLobbyForGame = (game: GameDto) => {
    setSelectedGame(null);
    setLobbyGameSlug(game.slug);
    navigate('rooms');
  };

  const handlePlayGame = (game: GameDto) => {
    setSelectedGame(null);
    const targetRoute = SLUG_TO_PLAY_ROUTE[game.slug];
    if (targetRoute) {
      navigate(targetRoute);
      return;
    }
    handleOpenLobbyForGame(game);
  };

  const handleSignedIn = (profile: PlayerProfileDto) => {
    clearGuestMode();
    setUser(profile);
    fetchLiveContext();
    hydrateCampaignProgressFromServer().catch(() => undefined);
    api.getNotifications().then(setNotifications).catch(() => undefined);
    const next = pendingPlayRoute ?? (route === 'login' ? 'home' : null);
    setPendingPlayRoute(null);
    if (next) navigate(next, true);
  };

  const handleSignOut = async () => {
    disconnectSocket();
    await api.logout().catch(() => undefined);
    setStoredSessionToken(null);
    setUser(null);
    setNotifications([]);
    setPendingPlayRoute(null);
    navigate('home', true);
  };

  const renderGameCard = (game: GameDto) => {
    const vm = buildGameCardViewModel(game);

    return (
      <article
        key={vm.id}
        className="group flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#151E30] transition-[border-color,transform] duration-200 ease-out hover:border-[#7657FF]/45"
      >
        <button
          type="button"
          onClick={() => setSelectedGame(game)}
          className="text-left focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#36D9E8]"
        >
          <GameArtwork game={game} className="aspect-[4/3] w-full" />
        </button>

        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-center gap-2 text-xs text-[#9AA7BC]">
            <span>{vm.category}</span>
            <span aria-hidden="true">·</span>
            <span style={{ color: vm.statusColor }}>{vm.statusLabel}</span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedGame(game)}
            className="mt-1.5 text-left focus-visible:outline-2 focus-visible:outline-[#36D9E8]"
          >
            <h3 className="font-display text-lg font-semibold text-[#F5F7FF] transition-colors group-hover:text-[#36D9E8]">
              {vm.name}
            </h3>
          </button>

          <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-[#9AA7BC]">
            {vm.tagline}
          </p>

          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/8 pt-3.5">
            <span className="text-xs text-[#9AA7BC] tabular-nums">
              {vm.playersLabel} · {vm.durationLabel} · {vm.milestoneLabel}
            </span>
            <button
              type="button"
              onClick={() =>
                vm.isPlayable ? handlePlayGame(game) : setSelectedGame(game)
              }
              className="text-xs font-semibold text-[#F5F7FF] whitespace-nowrap transition-colors hover:text-[#36D9E8] focus-visible:outline-2 focus-visible:outline-[#36D9E8]"
            >
              {vm.ctaLabel}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#080B14] pb-[62px] text-[#F5F7FF] md:pb-0">
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#080B14]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-6">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="inline-flex shrink-0 items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-[#F5F7FF] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#36D9E8]"
          >
            <BrandMark className="h-6 w-6 shrink-0" />
            <span>MultiGame Universe</span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[#9AA7BC] md:flex"
          >
            {(
              [
                ['home', 'Home'],
                ['games', 'Games'],
                ['rooms', 'Rooms'],
                ['rankings', 'Rankings'],
                ['tournaments', 'Tournaments'],
              ] as Array<[AppRoute, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => navigate(key)}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#F5F7FF] focus-visible:outline-2 focus-visible:outline-[#36D9E8] ${
                  route === key
                    ? 'text-[#F5F7FF] underline decoration-[#7657FF] decoration-2 underline-offset-8'
                    : ''
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate('profile')}
                className="max-w-[160px] truncate"
              >
                {user.displayName}
              </Button>
            ) : (
              <div className="flex items-center gap-2">
                {guestMode && (
                  <span
                    title={`Playing as Guest: ${guestName || 'Guest'}`}
                    className="max-w-[140px] truncate rounded-full border border-[#36D9E8]/35 bg-[#36D9E8]/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-[#36D9E8]"
                  >
                    {guestName && guestName !== 'Guest' ? `GUEST · ${guestName}` : 'GUEST'}
                  </span>
                )}
                <Button size="sm" onClick={() => navigate('login')}>
                  Sign in
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {route === 'login' && (
          <LoginView
            onSignedIn={handleSignedIn}
            initialGuestName={guestName === 'Guest' ? '' : guestName}
            pendingGameName={pendingPlayRoute ? PLAY_ROUTE_LABELS[pendingPlayRoute] : undefined}
            onContinueAsGuest={(name) => {
              if (!activateGuestMode(name)) return;
              const next = pendingPlayRoute ?? 'games';
              setPendingPlayRoute(null);
              navigate(next, true);
            }}
          />
        )}

        {route === 'home' && (
          <HomeStage
            user={user}
            health={health}
            games={games}
            gamesLoading={gamesLoading}
            gamesError={gamesError}
            publicRooms={publicRooms}
            leaderboards={leaderboards}
            tournaments={tournaments}
            notifications={notifications}
            onPlayGame={handlePlayGame}
            onInspectGame={setSelectedGame}
            onNavigateGames={(category) => {
              if (category) setCategoryFilter(category);
              navigate('games');
            }}
            onNavigateRooms={(joinCode) => {
              if (joinCode) setDeepLinkJoinCode(joinCode);
              navigate('rooms');
            }}
            onNavigateRankings={() => navigate('rankings')}
            onNavigateTournaments={() => navigate('tournaments')}
            onNavigateProfile={() => navigate('profile')}
            onRetryCatalog={fetchCatalog}
          />
        )}

        {route === 'games' && (
          <section className="mg-page-enter mx-auto max-w-6xl space-y-8 px-6 py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F7FF]">
                  Game library
                </h1>
                <p className="mt-1.5 text-sm text-[#9AA7BC]">
                  All fourteen MultiGame Universe titles fetched from the NestJS API with honest
                  implementation status.
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9AA7BC]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search games..."
                  aria-label="Search games"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#151E30] pr-3 pl-9 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-white/8 bg-[#101626] p-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#7657FF] text-[#F5F7FF]'
                        : 'text-[#9AA7BC] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  aria-label="Filter by implementation status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | GameDto['status'])}
                  className="h-9 rounded-lg border border-white/12 bg-[#151E30] px-3 text-xs text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                >
                  <option value="all">All statuses</option>
                  <option value="in_development">In development</option>
                  <option value="planned">Planned</option>
                  <option value="playable">Playable</option>
                </select>

                <select
                  aria-label="Sort games"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="h-9 rounded-lg border border-white/12 bg-[#151E30] px-3 text-xs text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                >
                  <option value="recommended">Sort: Recommended</option>
                  <option value="name">Sort: Name (A–Z)</option>
                  <option value="fastest">Sort: Fastest first</option>
                  <option value="players">Sort: Most players</option>
                  <option value="milestone">Sort: Milestone</option>
                </select>
              </div>
            </div>

            {gamesError && (
              <div className="space-y-3">
                <ErrorBanner message={gamesError} />
                <Button variant="secondary" size="sm" onClick={fetchCatalog}>
                  Retry API request
                </Button>
              </div>
            )}

            {gamesLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            ) : filteredGames.length === 0 && !gamesError ? (
              <SurfaceCard>
                <EmptyState
                  title="No matching games"
                  description="Try clearing your search or switching to another category filter."
                />
              </SurfaceCard>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredGames.map(renderGameCard)}
              </div>
            )}
          </section>
        )}

        <Suspense
          fallback={
            <section className="mx-auto max-w-6xl px-6 py-10">
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            </section>
          }
        >
        {(user || guestMode) && route === 'play-tic-tac-toe' && (
          <TicTacToeView
            playerName={user?.displayName ?? (guestName || 'Guest')}
            onBackToGames={() => navigate('games')}
            onOpenOnlineLobby={() => {
              setLobbyGameSlug('tic-tac-toe');
              navigate('rooms');
            }}
          />
        )}
        {(user || guestMode) && route === 'play-chess' && <ChessView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-ludo' && <LudoView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-carrom' && <CarromView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-snake' && <SnakeView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-prism-cards' && (
          <PrismCardsView
            playerName={user?.displayName ?? (guestName || 'You')}
            onBack={() => navigate('games')}
          />
        )}
        {(user || guestMode) && route === 'play-sudoku' && <SudokuView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-2048' && <Game2048View onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-quiz' && <QuizView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-pool' && <PoolView onBack={() => navigate('games')} />}
        {(user || guestMode) && route === 'play-arrow-puzzle' && (
          <ArrowPuzzleView onBack={() => navigate('games')} />
        )}
        {(user || guestMode) && route === 'play-block-blaster' && (
          <BlockBlasterView onBack={() => navigate('games')} />
        )}
        {(user || guestMode) && route === 'play-bubble-shooter' && (
          <BubbleShooterView onBack={() => navigate('games')} />
        )}
        {(user || guestMode) && route === 'play-merge-block' && (
          <MergeBlockView onBack={() => navigate('games')} />
        )}

        {route === 'rooms' && (
          <RoomsView
            games={games}
            user={user}
            guestMode={guestMode}
            guestName={guestName}
            initialGameSlug={lobbyGameSlug}
            initialJoinCode={deepLinkJoinCode}
            onClearJoinCode={() => setDeepLinkJoinCode(null)}
            onRequireAuth={() => setAuthModalOpen(true)}
            onBrowseGames={() => navigate('games')}
          />
        )}

        {route === 'rankings' && <RankingsView games={games} />}

        {route === 'tournaments' && <TournamentsView games={games} user={user} />}

        {route === 'friends' && (
          <FriendsView user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}

        {route === 'achievements' && <AchievementsView />}

        {route === 'history' && (
          <MatchHistoryView user={user} onRequireAuth={() => setAuthModalOpen(true)} />
        )}

        {route === 'profile' &&
          (user ? (
            <ProfileView
              user={user}
              onUserUpdated={setUser}
              onSignOut={handleSignOut}
              onOpenAdmin={() => navigate('admin')}
            />
          ) : (
            <section className="mx-auto max-w-xl px-6 py-20 text-center">
              <h1 className="font-display text-2xl font-semibold text-[#F5F7FF]">
                Sign in to view your profile
              </h1>
              <p className="mt-2 text-sm text-[#9AA7BC]">
                Manage your display name, privacy preferences, notifications, and account
                settings.
              </p>
              <Button className="mt-6" onClick={() => navigate('login')}>
                Go to sign in
              </Button>
            </section>
          ))}

        {route === 'admin' &&
          (user?.role === 'admin' ? (
            <AdminView games={games} onGamesChanged={fetchCatalog} />
          ) : (
            <section className="mx-auto max-w-xl px-6 py-20 text-center">
              <h1 className="font-display text-2xl font-semibold text-[#F5F7FF]">
                Administrator access required
              </h1>
              <p className="mt-2 text-sm text-[#9AA7BC]">
                This area is protected by server-side role verification.
              </p>
            </section>
          ))}
        </Suspense>
      </main>

      <SiteFooter onNavigate={navigate} />

      <MobileBottomNav route={route} onNavigate={navigate} />

      <GameDetailModal
        game={selectedGame}
        onClose={() => setSelectedGame(null)}
        onOpenLobby={handleOpenLobbyForGame}
        onPlayNow={handlePlayGame}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSignedIn={handleSignedIn}
        initialGuestName={guestName === 'Guest' ? '' : guestName}
        onContinueAsGuest={(name) => {
          if (!activateGuestMode(name)) return;
          setAuthModalOpen(false);
        }}
      />
    </div>
  );
}
