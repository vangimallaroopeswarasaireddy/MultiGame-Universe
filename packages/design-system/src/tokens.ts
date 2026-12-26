import type { GameCategory, GameStatus } from '@multigame/shared';

/**
 * Shared dark obsidian design tokens consumed identically by Web (Tailwind CSS)
 * and Android (React Native StyleSheet).
 */
export const colors = {
  background: '#080B14',
  surface: '#101626',
  card: '#151E30',
  cardHover: '#1B263C',
  primary: '#7657FF',
  primaryHover: '#6746F0',
  secondary: '#258BFF',
  highlight: '#36D9E8',
  text: '#F5F7FF',
  textSecondary: '#D8E0F0',
  muted: '#9AA7BC',
  mutedDim: '#6B7A94',
  success: '#28C98A',
  warning: '#F59E0B',
  error: '#FF5C72',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',
  primarySoft: 'rgba(118, 87, 255, 0.16)',
  highlightSoft: 'rgba(54, 217, 232, 0.14)',
  successSoft: 'rgba(40, 201, 138, 0.14)',
  errorSoft: 'rgba(255, 92, 114, 0.14)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const typography = {
  fontFamily: {
    display: 'Plus Jakarta Sans',
    sans: 'Inter',
    mono: 'JetBrains Mono',
  },
  size: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 22,
    xxl: 28,
    hero: 36,
  },
  weight: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
} as const;

export interface StatusStyleMeta {
  label: string;
  color: string;
  backgroundColor: string;
  borderColor: string;
  tailwindText: string;
}

export const STATUS_META: Record<GameStatus, StatusStyleMeta> = {
  playable: {
    label: 'Playable',
    color: colors.success,
    backgroundColor: colors.successSoft,
    borderColor: 'rgba(40, 201, 138, 0.35)',
    tailwindText: 'text-[#28C98A]',
  },
  in_development: {
    label: 'In development',
    color: colors.highlight,
    backgroundColor: colors.highlightSoft,
    borderColor: 'rgba(54, 217, 232, 0.35)',
    tailwindText: 'text-[#36D9E8]',
  },
  planned: {
    label: 'Planned',
    color: colors.muted,
    backgroundColor: 'rgba(154, 167, 188, 0.12)',
    borderColor: 'rgba(154, 167, 188, 0.25)',
    tailwindText: 'text-[#9AA7BC]',
  },
};

export const CATEGORY_ACCENTS: Record<GameCategory, string> = {
  Strategy: '#7657FF',
  Board: '#258BFF',
  Casual: '#36D9E8',
  Sports: '#28C98A',
  Arcade: '#36D9E8',
  Cards: '#9B6BFF',
  Puzzle: '#258BFF',
  Trivia: '#F59E0B',
};

export const designSystem = {
  colors,
  spacing,
  radii,
  typography,
  STATUS_META,
  CATEGORY_ACCENTS,
} as const;
