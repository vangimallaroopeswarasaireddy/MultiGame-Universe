import { describe, expect, it } from 'vitest';
import {
  TEN_GAMES_CATALOG,
  isValidRoomCode,
  isValidUsername,
  isUuid,
} from '@multigame/shared';

describe('TEN_GAMES_CATALOG', () => {
  it('contains all 14 unique games in the catalog', () => {
    expect(TEN_GAMES_CATALOG).toHaveLength(14);

    const slugs = new Set(TEN_GAMES_CATALOG.map((g) => g.slug));
    expect(slugs.size).toBe(14);

    const expectedSlugs = [
      'chess',
      'ludo',
      'tic-tac-toe',
      'carrom',
      'snake',
      'prism-cards',
      'sudoku',
      '2048',
      'quiz',
      'pool',
      'arrow-puzzle',
      'block-blaster',
      'bubble-shooter',
      'merge-block',
    ];
    for (const slug of expectedSlugs) {
      expect(slugs.has(slug)).toBe(true);
    }
  });

  it('marks all 14 implemented games as playable', () => {
    const playable = TEN_GAMES_CATALOG.filter((g) => g.status === 'playable');
    expect(playable).toHaveLength(14);
  });

  it('defines valid player bounds, rules, features, and modes for every game', () => {
    for (const game of TEN_GAMES_CATALOG) {
      expect(game.minPlayers).toBeGreaterThanOrEqual(1);
      expect(game.maxPlayers).toBeGreaterThanOrEqual(game.minPlayers);
      expect(game.avgDurationMin).toBeGreaterThan(0);
      expect(game.rulesSummary.length).toBeGreaterThanOrEqual(3);
      expect(game.features.length).toBeGreaterThanOrEqual(3);
      expect(game.modes.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('validates room codes, usernames, and UUIDs accurately', () => {
    expect(isValidRoomCode('ABC123')).toBe(true);
    expect(isValidRoomCode('ab')).toBe(false);
    expect(isValidUsername('player_one')).toBe(true);
    expect(isValidUsername('bad user!')).toBe(false);
    expect(isUuid('11111111-1111-4111-8111-111111111111')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
  });
});
