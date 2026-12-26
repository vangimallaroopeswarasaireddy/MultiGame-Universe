export type MatchPhase = 'waiting' | 'active' | 'paused' | 'finished' | 'abandoned';

export interface PlayerSlot {
  playerId: string;
  seatIndex: number;
  displayName: string;
  isBot?: boolean;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  code?: string;
}

export interface GameEngine<State, Action, Config, Result> {
  readonly slug: string;
  readonly minPlayers: number;
  readonly maxPlayers: number;
  createInitialState(config: Config, players: PlayerSlot[]): State;
  validateAction(state: State, playerId: string, action: Action): ValidationResult;
  applyAction(state: State, playerId: string, action: Action): State;
  getLegalActions?(state: State, playerId: string): Action[];
  getCurrentPlayer(state: State): string | null;
  getGameStatus(state: State): MatchPhase;
  serializeState(state: State, viewerId: string): unknown;
  getResult(state: State): Result | null;
}

export interface EngineActionEnvelope<TAction = unknown> {
  eventId: string;
  roomId: string;
  sequenceNumber: number;
  action: TAction;
  submittedAt: string;
}
