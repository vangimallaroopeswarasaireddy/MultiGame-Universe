import type { GameCategory, GameStatus } from './types';

export const SUPPORTED_PLATFORMS = ['web', 'android'] as const;

export const GAME_CATEGORIES: readonly GameCategory[] = [
  'Strategy',
  'Board',
  'Casual',
  'Cards',
  'Sports',
  'Arcade',
  'Puzzle',
  'Trivia',
];

export const GAME_STATUSES: readonly GameStatus[] = [
  'planned',
  'in_development',
  'playable',
];

export const ROOM_CODE_REGEX = /^[A-Z0-9]{4,8}$/;
export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,24}$/;
export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidRoomCode(value: string): boolean {
  return ROOM_CODE_REGEX.test(value.trim().toUpperCase());
}

export function isValidUsername(value: string): boolean {
  return USERNAME_REGEX.test(value.trim());
}

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}
