import { CATEGORY_ACCENTS, STATUS_META, colors } from '@multigame/design-system';
import type { GameDto } from '@multigame/shared';

export interface GameCardViewModel {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  category: GameDto['category'];
  categoryAccent: string;
  statusLabel: string;
  statusColor: string;
  statusBg: string;
  statusBorder: string;
  playersLabel: string;
  durationLabel: string;
  milestoneLabel: string;
  ctaLabel: string;
  isPlayable: boolean;
  coverImage: string | null;
  glyph: string;
}

const GAME_GLYPHS: Record<string, string> = {
  chess: '♔',
  ludo: '⚄',
  'tic-tac-toe': '✕○',
  carrom: '◎',
  snake: '∿',
  'prism-cards': '◈',
  sudoku: '9×9',
  '2048': '2K',
  quiz: '?',
  pool: '⑧',
};

export function formatPlayerRange(minPlayers: number, maxPlayers: number): string {
  return minPlayers === maxPlayers
    ? `${minPlayers}P`
    : `${minPlayers}–${maxPlayers}P`;
}

export function formatDuration(avgDurationMin: number): string {
  return `${avgDurationMin}m`;
}

export function getGameGlyph(slug: string): string {
  return GAME_GLYPHS[slug] ?? '◆';
}

export function buildGameCardViewModel(game: GameDto): GameCardViewModel {
  const status = STATUS_META[game.status];
  const isPlayable = game.status === 'playable';

  return {
    id: game.id,
    slug: game.slug,
    name: game.name,
    tagline: game.shortTagline,
    category: game.category,
    categoryAccent: CATEGORY_ACCENTS[game.category] ?? colors.primary,
    statusLabel: status.label,
    statusColor: status.color,
    statusBg: status.backgroundColor,
    statusBorder: status.borderColor,
    playersLabel: formatPlayerRange(game.minPlayers, game.maxPlayers),
    durationLabel: formatDuration(game.avgDurationMin),
    milestoneLabel: game.milestone,
    ctaLabel: isPlayable ? 'Play now' : 'Details',
    isPlayable,
    coverImage: game.coverImage,
    glyph: getGameGlyph(game.slug),
  };
}
