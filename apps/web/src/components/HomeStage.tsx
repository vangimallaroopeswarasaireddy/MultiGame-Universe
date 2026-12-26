import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Play,
  Radio,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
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
import { CATEGORY_ACCENTS } from '@multigame/design-system';
import { buildGameCardViewModel } from '@multigame/game-ui';
import { GameArtwork } from './GameArtwork';
import { Button, ErrorBanner, SkeletonCard, SurfaceCard } from './ui/DesignSystem';

interface HomeStageProps {
  user: PlayerProfileDto | null;
  health: ApiHealthResponse | null;
  games: GameDto[];
  gamesLoading: boolean;
  gamesError: string | null;
  publicRooms: GameRoomDto[];
  leaderboards: LeaderboardEntryDto[];
  tournaments: TournamentDto[];
  notifications: NotificationDto[];
  onPlayGame: (game: GameDto) => void;
  onInspectGame: (game: GameDto) => void;
  onNavigateGames: (category?: 'All' | GameCategory) => void;
  onNavigateRooms: (joinCode?: string) => void;
  onNavigateRankings: () => void;
  onNavigateTournaments: () => void;
  onNavigateProfile: () => void;
  onRetryCatalog: () => void;
}

const ROADMAP_SLOTS = [
  { id: 'M1', label: 'Foundation', state: 'Done', detail: 'Monorepo, NestJS, Prisma, OAuth' },
  { id: 'M2', label: 'Tic Tac Toe', state: 'Live', detail: 'Minimax AI, Local & Online 1v1 + Android' },
  { id: 'ALL 14', label: 'Web Game Arenas', state: 'Live', detail: 'Classic, Physics, Arrow Puzzle, Block Blaster, Bubble Shooter HD 3, Merge Block' },
  { id: 'NEXT', label: 'Online Sync & Android', state: 'Next', detail: 'Multiplayer sockets & native mobile screens for all 14' },
];

export function HomeStage({
  user,
  health,
  games,
  gamesLoading,
  gamesError,
  publicRooms,
  leaderboards,
  tournaments,
  notifications,
  onPlayGame,
  onInspectGame,
  onNavigateGames,
  onNavigateRooms,
  onNavigateRankings,
  onNavigateTournaments,
  onNavigateProfile,
  onRetryCatalog,
}: HomeStageProps) {
  const spotlightGames = useMemo(() => {
    if (games.length === 0) return [];
    const playable = games.filter((g) => g.status === 'playable');
    const featured = games.filter((g) => g.isFeatured && g.status !== 'playable');
    const rest = games.filter((g) => !g.isFeatured && g.status !== 'playable').slice(0, 2);
    return [...playable, ...featured, ...rest];
  }, [games]);

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [spotlightPaused, setSpotlightPaused] = useState(false);

  useEffect(() => {
    if (spotlightGames.length <= 1 || spotlightPaused) return;
    const id = window.setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % spotlightGames.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [spotlightGames.length, spotlightPaused]);

  const activeSpotlight =
    spotlightGames.length > 0
      ? spotlightGames[spotlightIndex % spotlightGames.length]
      : null;

  const activeSpotlightVm = activeSpotlight
    ? buildGameCardViewModel(activeSpotlight)
    : null;

  const totalModes = useMemo(
    () => games.reduce((sum, g) => sum + g.modes.length, 0),
    [games],
  );

  const playableGame = useMemo(
    () => games.find((g) => g.status === 'playable') ?? null,
    [games],
  );

  const divisionCounts = useMemo(() => {
    const map = new Map<GameCategory, { count: number; live: number }>();
    for (const cat of GAME_CATEGORIES) {
      map.set(cat, { count: 0, live: 0 });
    }
    for (const g of games) {
      const current = map.get(g.category) ?? { count: 0, live: 0 };
      current.count += 1;
      if (g.status === 'playable') current.live += 1;
      map.set(g.category, current);
    }
    return map;
  }, [games]);

  const playableCount = useMemo(
    () => games.filter((g) => g.status === 'playable').length,
    [games],
  );

  const tickerItems = useMemo(
    () => [
      {
        tone: 'text-[#28C98A]',
        text: `ALL GAMES LIVE · ${playableCount}/${games.length || 14} PLAYABLE NOW`,
      },
      {
        tone: 'text-[#F5B841]',
        text: `GRAND LINEUP · ${games.length || 14} TITLES · ${totalModes || 41} MODES`,
      },
      {
        tone: 'text-[#36D9E8]',
        text: `OPEN LOBBIES · ${publicRooms.length} ACTIVE ROOM${publicRooms.length === 1 ? '' : 'S'}`,
      },
      {
        tone: health?.database === 'connected' ? 'text-[#28C98A]' : 'text-[#FF5C72]',
        text:
          health?.database === 'connected'
            ? 'BACKEND · ONLINE · POSTGRES CONNECTED'
            : health
              ? 'BACKEND · DEGRADED · DB OFFLINE'
              : 'BACKEND · CHECKING CONNECTION',
      },
      {
        tone: 'text-[#D8E0F0]',
        text: 'CHESS · LUDO · TIC TAC TOE · CARROM · SNAKE · PRISM CARDS · SUDOKU · 2048 · QUIZ · POOL · ARROW PUZZLE · BLOCK BLASTER · BUBBLE SHOOTER HD 3 · MERGE BLOCK',
      },
      {
        tone: 'text-[#9B6BFF]',
        text: 'CROSS-PLATFORM · WEB & ANDROID ONLY',
      },
    ],
    [games.length, totalModes, publicRooms.length, health, playableCount],
  );

  const xpProgress = user ? Math.min(100, user.xp % 100) : 0;

  return (
    <div className="mg-page-enter">
      {/* Live Broadcast Ticker Strip */}
      <div
        className="mg-marquee-wrap overflow-hidden border-b border-white/8 bg-[#0C1220]"
        aria-label="Live arena status ticker"
      >
        <div className="mg-marquee-track py-2">
          {[...tickerItems, ...tickerItems].map((item, idx) => (
            <div
              key={`${item.text}-${idx}`}
              className="flex shrink-0 items-center gap-2.5 px-6 font-mono text-[11px] font-medium tracking-wider whitespace-nowrap"
            >
              <span
                className={`mg-live-dot h-1.5 w-1.5 rounded-full bg-current ${item.tone}`}
                aria-hidden="true"
              />
              <span className={item.tone}>{item.text}</span>
              <span className="text-white/15" aria-hidden="true">
                |
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Main Arena Stage Hero (inspired by live draft/auction broadcast framing, built uniquely) */}
      <section className="mg-stage-bg relative border-b border-white/8">
        <div className="mx-auto max-w-6xl space-y-8 px-6 py-10 sm:py-12">
          {/* Personalized Player Purse / Season Card when signed in */}
          {user && (
            <div className="flex flex-col gap-5 rounded-2xl border border-[#F5B841]/25 bg-[#101626]/90 p-5 backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 rounded-full border-2 border-[#F5B841]/60 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#F5B841]/60 bg-[#7657FF]/25 font-display text-lg font-bold text-[#F5F7FF]">
                    {user.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-[#F5B841] uppercase">
                    Verified contender · Level {user.level}
                  </p>
                  <p className="font-display text-lg font-semibold text-[#F5F7FF]">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-[#9AA7BC] tabular-nums">
                    {user.xp} XP · {user.wins}W / {user.draws}D / {user.losses}L · {user.totalMatches} matches
                  </p>
                </div>
              </div>

              <div className="flex w-full flex-col gap-2 sm:w-64">
                <div className="flex items-center justify-between font-mono text-[11px] text-[#9AA7BC] tabular-nums">
                  <span>LVL {user.level} PROGRESS</span>
                  <span className="text-[#F5B841]">{xpProgress}/100 XP</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#080B14]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#7657FF] via-[#36D9E8] to-[#F5B841]"
                    style={{ width: `${Math.max(4, xpProgress)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left Stage Column */}
            <div className="flex flex-col justify-between gap-8 lg:col-span-7">
              <div className="space-y-5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F5B841]/35 bg-[#F5B841]/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#F5B841] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Grand Arena · Season 01 Draft</span>
                </div>

                <h1 className="font-display text-4xl leading-[1.06] font-bold tracking-tight text-[#F5F7FF] sm:text-5xl lg:text-[54px]">
                  One Stage.{' '}
                  <span className="bg-gradient-to-r from-[#F5B841] via-[#36D9E8] to-[#7657FF] bg-clip-text text-transparent">
                    Fourteen Contenders.
                  </span>
                </h1>

                <p className="max-w-[54ch] text-base leading-relaxed text-[#9AA7BC]">
                  Every classic and original title steps onto the stage with live lobbies,
                  verified Google accounts, server-authoritative turns, and transparent
                  build status across Web and Android.
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Button
                    size="lg"
                    onClick={() =>
                      playableGame ? onPlayGame(playableGame) : onNavigateGames('All')
                    }
                    className="bg-gradient-to-r from-[#7657FF] to-[#258BFF] hover:from-[#6746F0] hover:to-[#1E79E6]"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {playableGame ? `Play ${playableGame.name}` : 'Explore Lineup'}
                    </span>
                  </Button>
                  <Button variant="secondary" size="lg" onClick={() => onNavigateRooms()}>
                    <Users className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
                    <span>Draft Lobby</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => onNavigateGames('All')}
                    className="inline-flex items-center gap-1.5 px-2 text-sm font-medium text-[#D8E0F0] transition-colors hover:text-[#F5B841]"
                  >
                    <span>Full Lot Sheet</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Auction-HUD Style 3-Cell Live Telemetry Strip */}
              <div className="grid grid-cols-3 divide-x divide-white/8 overflow-hidden rounded-2xl border border-white/10 bg-[#101626]/90">
                <div className="p-4">
                  <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                    Playable Now
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#28C98A] tabular-nums">
                    {gamesLoading ? '–' : `${playableCount}/${games.length}`}
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                    Total Lots
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#F5B841] tabular-nums">
                    {gamesLoading ? '–' : games.length}
                  </p>
                </div>
                <div className="p-4">
                  <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                    Modes Ready
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-[#36D9E8] tabular-nums">
                    {gamesLoading ? '–' : totalModes}
                  </p>
                </div>
              </div>
            </div>

            {/* Right Stage Column: Interactive "NOW ON THE BLOCK" Spotlight Card */}
            <div
              className="lg:col-span-5"
              onMouseEnter={() => setSpotlightPaused(true)}
              onMouseLeave={() => setSpotlightPaused(false)}
            >
              {gamesLoading ? (
                <SkeletonCard className="h-[420px]" />
              ) : activeSpotlight && activeSpotlightVm ? (
                <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#F5B841]/35 bg-[#101626] shadow-[0_24px_60px_-24px_rgba(118,87,255,0.45)]">
                  {/* Spotlight Top Bar */}
                  <div className="flex items-center justify-between border-b border-white/8 bg-[#0C1220] px-4 py-2.5">
                    <div className="flex items-center gap-2 font-mono text-[11px] font-semibold tracking-wider text-[#F5B841] uppercase">
                      <span
                        className={`mg-live-dot h-2 w-2 rounded-full ${
                          activeSpotlightVm.isPlayable ? 'bg-[#28C98A]' : 'bg-[#F5B841]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {activeSpotlightVm.isPlayable
                          ? 'Playable Now'
                          : `Lot 0${activeSpotlight.sortOrder} · Preview`}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous spotlight game"
                        onClick={() =>
                          setSpotlightIndex(
                            (prev) =>
                              (prev - 1 + spotlightGames.length) % spotlightGames.length,
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-[#9AA7BC] transition-colors hover:border-white/25 hover:text-[#F5F7FF]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next spotlight game"
                        onClick={() =>
                          setSpotlightIndex((prev) => (prev + 1) % spotlightGames.length)
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-[#9AA7BC] transition-colors hover:border-white/25 hover:text-[#F5F7FF]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Artwork Stage */}
                  <div className="relative h-48 w-full overflow-hidden sm:h-52">
                    <GameArtwork game={activeSpotlight} className="h-full w-full" />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101626] via-[#101626]/20 to-transparent" />
                    <span
                      className="absolute top-3 right-3 rounded-full border px-3 py-1 font-mono text-[11px] font-semibold backdrop-blur-xs"
                      style={{
                        color: activeSpotlightVm.statusColor,
                        backgroundColor: activeSpotlightVm.statusBg,
                        borderColor: activeSpotlightVm.statusBorder,
                      }}
                    >
                      {activeSpotlightVm.statusLabel}
                    </span>
                  </div>

                  {/* Spotlight Body */}
                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div>
                      <p
                        className="font-mono text-[11px] font-semibold tracking-wider uppercase"
                        style={{ color: activeSpotlightVm.categoryAccent }}
                      >
                        {activeSpotlight.category} Division
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-[#F5F7FF]">
                        {activeSpotlight.name}
                      </h2>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#9AA7BC]">
                        {activeSpotlight.shortTagline}
                      </p>
                    </div>

                    {/* Auction-style 3-Tile Specs */}
                    <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
                      <div className="rounded-lg border border-white/8 bg-[#0C1220] px-3 py-2 text-center">
                        <p className="text-[10px] text-[#9AA7BC]">PLAYERS</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#F5F7FF]">
                          {activeSpotlightVm.playersLabel}
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#0C1220] px-3 py-2 text-center">
                        <p className="text-[10px] text-[#9AA7BC]">AVG TIME</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#36D9E8]">
                          {activeSpotlightVm.durationLabel}
                        </p>
                      </div>
                      <div className="rounded-lg border border-white/8 bg-[#0C1220] px-3 py-2 text-center">
                        <p className="text-[10px] text-[#9AA7BC]">RELEASE</p>
                        <p className="mt-0.5 text-sm font-semibold text-[#F5B841]">
                          {activeSpotlightVm.milestoneLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-1.5">
                        {spotlightGames.map((g, idx) => (
                          <button
                            key={g.id}
                            type="button"
                            aria-label={`Spotlight ${g.name}`}
                            onClick={() => setSpotlightIndex(idx)}
                            className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                              idx === spotlightIndex % spotlightGames.length
                                ? 'w-6 bg-[#F5B841]'
                                : 'w-1.5 bg-white/20 hover:bg-white/40'
                            }`}
                          />
                        ))}
                      </div>

                      <Button
                        size="sm"
                        variant={activeSpotlightVm.isPlayable ? 'primary' : 'secondary'}
                        onClick={() =>
                          activeSpotlightVm.isPlayable
                            ? onPlayGame(activeSpotlight)
                            : onInspectGame(activeSpotlight)
                        }
                      >
                        <span>
                          {activeSpotlightVm.isPlayable ? 'Enter Arena' : 'Inspect Lot'}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <SurfaceCard className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center">
                  <p className="font-display text-lg font-semibold text-[#F5F7FF]">
                    Stage awaiting live catalog
                  </p>
                  <p className="mt-1.5 text-xs text-[#9AA7BC]">
                    Connect the NestJS API and PostgreSQL to populate the live draft stage.
                  </p>
                  <Button variant="secondary" size="sm" className="mt-4" onClick={onRetryCatalog}>
                    Retry API
                  </Button>
                </SurfaceCard>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Franchise-Style Divisions Strip (like auction team table row, built uniquely) */}
      <section className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold tracking-widest text-[#F5B841] uppercase">
              Arena divisions
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#F5F7FF]">
              Pick your category table
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigateGames('All')}
            className="text-xs font-medium text-[#36D9E8] hover:text-[#F5F7FF]"
          >
            View all divisions
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {GAME_CATEGORIES.map((category) => {
            const accent = CATEGORY_ACCENTS[category];
            const stats = divisionCounts.get(category) ?? { count: 0, live: 0 };
            return (
              <button
                key={category}
                type="button"
                onClick={() => onNavigateGames(category)}
                className="group relative overflow-hidden rounded-xl border border-white/8 bg-[#101626] p-3.5 text-left transition-[border-color,transform] duration-150 hover:-translate-y-0.5 hover:border-white/25"
              >
                <div
                  className="absolute inset-x-0 top-0 h-0.5"
                  style={{ backgroundColor: accent }}
                  aria-hidden="true"
                />
                <p className="font-display text-sm font-semibold text-[#F5F7FF] transition-colors group-hover:text-[#F5B841]">
                  {category}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[#9AA7BC] tabular-nums">
                  {stats.count} {stats.count === 1 ? 'lot' : 'lots'}
                </p>
                {stats.live > 0 ? (
                  <p className="mt-1.5 font-mono text-[10px] font-semibold text-[#28C98A]">
                    ● {stats.live} LIVE
                  </p>
                ) : (
                  <p className="mt-1.5 font-mono text-[10px] text-[#6B7A94]">QUEUED</p>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Broadcast Split Board: 10-Game Lot Sheet + Live Stage Desk */}
      <section className="mx-auto max-w-6xl px-6 pb-14">
        {gamesError && (
          <div className="mb-6 space-y-3">
            <ErrorBanner message={gamesError} />
            <Button variant="secondary" size="sm" onClick={onRetryCatalog}>
              Retry catalog request
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: The Big Board (All 10 Games Lot Sheet) */}
          <SurfaceCard className="overflow-hidden lg:col-span-8">
            <div className="flex flex-col gap-2 border-b border-white/8 bg-[#0C1220] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#F5B841] uppercase">
                  Official season roster
                </p>
                <h2 className="font-display text-xl font-semibold text-[#F5F7FF]">
                  The 14-Game Draft Board
                </h2>
              </div>
              <span className="font-mono text-xs text-[#9AA7BC] tabular-nums">
                {games.filter((g) => g.status === 'playable').length} live ·{' '}
                {games.filter((g) => g.status !== 'playable').length} upcoming
              </span>
            </div>

            {gamesLoading ? (
              <div className="grid gap-3 p-5 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <SkeletonCard key={i} className="h-24" />
                ))}
              </div>
            ) : (
              <div className="divide-y divide-white/6">
                {games.map((game, idx) => {
                  const vm = buildGameCardViewModel(game);
                  const lotNumber = String(idx + 1).padStart(2, '0');
                  return (
                    <div
                      key={game.id}
                      className="flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-white/[0.025]"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          vm.isPlayable ? onPlayGame(game) : onInspectGame(game)
                        }
                        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
                      >
                        <span className="w-7 shrink-0 font-mono text-xs font-semibold text-[#F5B841]/85 tabular-nums">
                          #{lotNumber}
                        </span>
                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#101626]">
                          <GameArtwork game={game} className="h-full w-full" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-display text-sm font-semibold text-[#F5F7FF]">
                              {vm.name}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                              style={{
                                color: vm.statusColor,
                                backgroundColor: vm.statusBg,
                              }}
                            >
                              {vm.isPlayable ? 'LIVE' : vm.statusLabel}
                            </span>
                          </div>
                          <p className="truncate text-xs text-[#9AA7BC] tabular-nums">
                            {vm.category} · {vm.playersLabel} · {vm.durationLabel} ·{' '}
                            {vm.milestoneLabel}
                          </p>
                        </div>
                      </button>

                      <Button
                        size="sm"
                        variant={vm.isPlayable ? 'primary' : 'ghost'}
                        onClick={() =>
                          vm.isPlayable ? onPlayGame(game) : onInspectGame(game)
                        }
                      >
                        {vm.isPlayable ? 'Play' : 'Details'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>

          {/* Right: Live Stage Desk */}
          <div className="space-y-5 lg:col-span-4">
            <SurfaceCard className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#F5F7FF]">
                    Open lobbies
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateRooms()}
                  className="text-xs font-medium text-[#36D9E8] hover:text-[#F5F7FF]"
                >
                  Open desk
                </button>
              </div>
              {publicRooms.length === 0 ? (
                <p className="text-xs leading-relaxed text-[#9AA7BC]">
                  No open public tables right now. Host a Tic Tac Toe 1v1 room and invite
                  a friend with a 6-character code.
                </p>
              ) : (
                <div className="divide-y divide-white/6">
                  {publicRooms.slice(0, 3).map((room) => (
                    <div
                      key={room.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#F5F7FF]">{room.name}</p>
                        <p className="text-[#9AA7BC] tabular-nums">
                          {room.gameName} · {room.playerCount}/{room.maxPlayers}P
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onNavigateRooms(room.code)}
                      >
                        Join
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-[#F5B841]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#F5F7FF]">
                    Rankings desk
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onNavigateRankings}
                  className="text-xs font-medium text-[#36D9E8] hover:text-[#F5F7FF]"
                >
                  Full board
                </button>
              </div>
              {leaderboards.length === 0 ? (
                <p className="text-xs leading-relaxed text-[#9AA7BC]">
                  Clean slate! Complete a ranked online Tic Tac Toe match to claim the #1
                  spot on the board.
                </p>
              ) : (
                <div className="divide-y divide-white/6 text-xs tabular-nums">
                  {leaderboards.slice(0, 4).map((entry) => (
                    <div
                      key={`${entry.userId}-${entry.gameSlug}`}
                      className="flex items-center justify-between py-2"
                    >
                      <span className="truncate text-[#F5F7FF]">
                        <span className="mr-2 font-mono text-[#F5B841]">#{entry.rank}</span>
                        {entry.displayName}
                      </span>
                      <span className="font-mono text-[#36D9E8]">{entry.rating}</span>
                    </div>
                  ))}
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#28C98A]" aria-hidden="true" />
                  <h3 className="font-display text-base font-semibold text-[#F5F7FF]">
                    Up next on stage
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onNavigateTournaments}
                  className="text-xs font-medium text-[#36D9E8] hover:text-[#F5F7FF]"
                >
                  Events
                </button>
              </div>
              <div className="space-y-2.5">
                {ROADMAP_SLOTS.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-start justify-between gap-3 rounded-lg border border-white/6 bg-[#0C1220] px-3 py-2"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[#F5F7FF]">
                        <span className="mr-1.5 font-mono text-[#F5B841]">{slot.id}</span>
                        {slot.label}
                      </p>
                      <p className="text-[11px] text-[#9AA7BC]">{slot.detail}</p>
                    </div>
                    <span
                      className={`shrink-0 font-mono text-[10px] font-semibold uppercase ${
                        slot.state === 'Live'
                          ? 'text-[#28C98A]'
                          : slot.state === 'Next'
                            ? 'text-[#36D9E8]'
                            : slot.state === 'Done'
                              ? 'text-[#9AA7BC]'
                              : 'text-[#6B7A94]'
                      }`}
                    >
                      {slot.state}
                    </span>
                  </div>
                ))}
              </div>
              {tournaments.length > 0 && (
                <p className="mt-3 border-t border-white/6 pt-2.5 text-[11px] text-[#9AA7BC]">
                  {tournaments.length} scheduled tournament draft
                  {tournaments.length === 1 ? '' : 's'} available.
                </p>
              )}
            </SurfaceCard>

            {user && notifications.length > 0 && (
              <SurfaceCard className="p-5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-[#F5F7FF]">
                    Recent alerts
                  </h3>
                  <button
                    type="button"
                    onClick={onNavigateProfile}
                    className="text-xs text-[#36D9E8] hover:text-[#F5F7FF]"
                  >
                    View all
                  </button>
                </div>
                <div className="space-y-2">
                  {notifications.slice(0, 2).map((n) => (
                    <div key={n.id} className="rounded-lg bg-[#0C1220] p-2.5 text-xs">
                      <p className="font-medium text-[#F5F7FF]">{n.title}</p>
                      <p className="mt-0.5 text-[#9AA7BC]">{n.body}</p>
                    </div>
                  ))}
                </div>
              </SurfaceCard>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
