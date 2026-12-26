import { describe, expect, it } from 'vitest';
import {
  GAME_BLUEPRINTS,
  getGameEngine,
  isGamePlayable,
  listRegisteredEngineSlugs,
} from '@multigame/game-engines';

describe('Game engines registry (all 14 live)', () => {
  it('lists blueprints for all 14 games', () => {
    expect(GAME_BLUEPRINTS).toHaveLength(14);
  });

  it('reports all 14 games as playable and registers TicTacToe GameEngine', () => {
    const slugs = listRegisteredEngineSlugs();
    expect(slugs).toHaveLength(14);
    for (const blueprint of GAME_BLUEPRINTS) {
      expect(isGamePlayable(blueprint.slug)).toBe(true);
    }
    expect(getGameEngine('tic-tac-toe').slug).toBe('tic-tac-toe');
  });

  it('flags hidden-state and physics requirements accurately', () => {
    const prism = GAME_BLUEPRINTS.find((b) => b.slug === 'prism-cards');
    const quiz = GAME_BLUEPRINTS.find((b) => b.slug === 'quiz');
    const carrom = GAME_BLUEPRINTS.find((b) => b.slug === 'carrom');
    const pool = GAME_BLUEPRINTS.find((b) => b.slug === 'pool');
    const bubble = GAME_BLUEPRINTS.find((b) => b.slug === 'bubble-shooter');

    expect(prism?.requiresHiddenState).toBe(true);
    expect(quiz?.requiresHiddenState).toBe(true);
    expect(carrom?.requiresPhysicsSim).toBe(true);
    expect(pool?.requiresPhysicsSim).toBe(true);
    expect(bubble?.requiresPhysicsSim).toBe(true);
  });
});
