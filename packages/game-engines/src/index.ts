import {
  TEN_GAMES_CATALOG,
  type GameEngine,
  type GameStatus,
} from '@multigame/shared';
import { ticTacToeEngine } from './tic-tac-toe';

export * from './bots';
export * from './levels';
export * from './tic-tac-toe';
export * from './game-2048';
export * from './snake';
export * from './sudoku';
export * from './quiz';
export * from './prism-cards';
export * from './ludo';
export * from './chess';
export * from './carrom';
export * from './pool';
export * from './arrow-puzzle';
export * from './block-blaster';
export * from './bubble-shooter';
export * from './merge-block';
export * from './multiplayer';

export interface EngineBlueprint {
  slug: string;
  name: string;
  milestone: string;
  status: GameStatus;
  minPlayers: number;
  maxPlayers: number;
  requiresHiddenState: boolean;
  requiresPhysicsSim: boolean;
}

export class NotImplementedEngineError extends Error {
  public readonly slug: string;
  public readonly milestone: string;

  constructor(slug: string, milestone: string) {
    super(
      `Game engine "${slug}" is not implemented yet (scheduled for Milestone ${milestone}).`,
    );
    this.name = 'NotImplementedEngineError';
    this.slug = slug;
    this.milestone = milestone;
  }
}

export const GAME_BLUEPRINTS: readonly EngineBlueprint[] = TEN_GAMES_CATALOG.map((game) => ({
  slug: game.slug,
  name: game.name,
  milestone: game.milestone,
  status: game.status,
  minPlayers: game.minPlayers,
  maxPlayers: game.maxPlayers,
  requiresHiddenState: game.slug === 'prism-cards' || game.slug === 'quiz',
  requiresPhysicsSim:
    game.slug === 'carrom' || game.slug === 'pool' || game.slug === 'bubble-shooter',
}));

const registeredEngines = new Map<
  string,
  GameEngine<unknown, unknown, unknown, unknown>
>();

const PLAYABLE_SLUGS = new Set<string>([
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
]);

export function registerGameEngine(
  engine: GameEngine<unknown, unknown, unknown, unknown>,
): void {
  registeredEngines.set(engine.slug, engine);
  PLAYABLE_SLUGS.add(engine.slug);
}

registerGameEngine(
  ticTacToeEngine as unknown as GameEngine<unknown, unknown, unknown, unknown>,
);

export function isGamePlayable(slug: string): boolean {
  return PLAYABLE_SLUGS.has(slug);
}

export function getGameEngine(
  slug: string,
): GameEngine<unknown, unknown, unknown, unknown> {
  const found = registeredEngines.get(slug);
  if (found) return found;

  const blueprint = GAME_BLUEPRINTS.find((b) => b.slug === slug);
  throw new NotImplementedEngineError(slug, blueprint?.milestone ?? 'future');
}

export function listRegisteredEngineSlugs(): string[] {
  return Array.from(PLAYABLE_SLUGS.values());
}
