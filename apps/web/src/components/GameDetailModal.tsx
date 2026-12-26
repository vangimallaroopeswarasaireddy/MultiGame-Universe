import { useEffect } from 'react';
import { X, Users, Clock, ArrowRight } from 'lucide-react';
import type { GameDto } from '@multigame/shared';
import { GameArtwork } from './GameArtwork';
import { Button, STATUS_DISPLAY } from './ui/DesignSystem';

interface GameDetailModalProps {
  game: GameDto | null;
  onClose: () => void;
  onOpenLobby: (game: GameDto) => void;
  onPlayNow?: (game: GameDto) => void;
}

export function GameDetailModal({
  game,
  onClose,
  onOpenLobby,
  onPlayNow,
}: GameDetailModalProps) {
  useEffect(() => {
    if (!game) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [game, onClose]);

  if (!game) return null;
  const statusInfo = STATUS_DISPLAY[game.status];
  const playerRange =
    game.minPlayers === game.maxPlayers
      ? `${game.minPlayers} player`
      : `${game.minPlayers}–${game.maxPlayers} players`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="game-detail-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-white/12 bg-[#151E30] text-[#F5F7FF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 w-full sm:h-64">
          <GameArtwork game={game} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#151E30] via-[#151E30]/45 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close game details"
            className="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#080B14]/80 text-[#F5F7FF] transition-colors hover:bg-[#080B14] focus-visible:outline-2 focus-visible:outline-[#36D9E8]"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="absolute right-6 bottom-5 left-6">
            <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-[#9AA7BC]">
              <span>{game.category}</span>
              <span aria-hidden="true">·</span>
              <span className={statusInfo.className}>{statusInfo.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">Milestone {game.milestone}</span>
            </div>
            <h2
              id="game-detail-title"
              className="font-display text-2xl font-semibold tracking-tight text-[#F5F7FF] sm:text-3xl"
            >
              {game.name}
            </h2>
          </div>
        </div>

        <div className="space-y-7 p-6 sm:p-8">
          <div className="space-y-3">
            <p className="max-w-[68ch] text-sm leading-relaxed text-[#D8E0F0] sm:text-base">
              {game.description}
            </p>
            <div className="flex flex-wrap items-center gap-5 text-xs text-[#9AA7BC]">
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-[#36D9E8]" aria-hidden="true" />
                {playerRange}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-[#258BFF]" aria-hidden="true" />
                Avg {game.avgDurationMin} min
              </span>
              <span className="tabular-nums">
                Difficulty: {game.difficultyTiers.join(' · ')}
              </span>
            </div>
          </div>

          <div className="border-t border-white/8 pt-6">
            <h3 className="mb-3 font-display text-sm font-semibold text-[#F5F7FF]">
              Game modes
            </h3>
            <div className="grid gap-3 sm:grid-cols-2">
              {game.modes.map((mode) => (
                <div
                  key={mode.id}
                  className="rounded-xl border border-white/8 bg-[#101626] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#F5F7FF]">{mode.label}</span>
                    <span className="text-xs text-[#9AA7BC]">
                      {mode.isOnline ? 'Online' : 'Local'}
                      {mode.isRanked ? ' · Ranked' : ''}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#9AA7BC]">
                    {mode.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 border-t border-white/8 pt-6 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 font-display text-sm font-semibold text-[#F5F7FF]">
                Rules summary
              </h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[#D8E0F0] sm:text-sm">
                {game.rulesSummary.map((rule, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="font-mono text-xs text-[#9AA7BC] tabular-nums">
                      0{i + 1}.
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="mb-3 font-display text-sm font-semibold text-[#F5F7FF]">
                Engineering targets
              </h3>
              <ul className="space-y-2 text-xs leading-relaxed text-[#D8E0F0] sm:text-sm">
                {game.features.map((feat, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-[#36D9E8]" aria-hidden="true">
                      –
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-white/8 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#9AA7BC]">
              {game.slug === 'tic-tac-toe'
                ? 'Playable vs AI, Local 1v1, and server-authoritative Online 1v1 (Web & Android).'
                : 'Playable live on Web right now! Pre-game room lobbies are available for coordination.'}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {game.status === 'playable' && onPlayNow && (
                <Button onClick={() => onPlayNow(game)}>
                  <span>Play now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              )}
              <Button
                variant={game.status === 'playable' ? 'secondary' : 'primary'}
                onClick={() => onOpenLobby(game)}
              >
                <span>Open room lobby</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
