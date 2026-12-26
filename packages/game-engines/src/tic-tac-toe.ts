import type {
  GameEngine,
  MatchPhase,
  PlayerSlot,
  ValidationResult,
} from '@multigame/shared';

export type TicTacToeMark = 'X' | 'O';
export type TicTacToeCell = TicTacToeMark | null;
export type TicTacToeDifficulty = 'easy' | 'medium' | 'hard';

export interface TicTacToePlayer {
  playerId: string;
  seatIndex: number;
  displayName: string;
  mark: TicTacToeMark;
  isBot?: boolean;
}

export interface TicTacToeMove {
  moveNumber: number;
  playerId: string;
  mark: TicTacToeMark;
  cellIndex: number;
  playedAt: string;
}

export interface TicTacToeState {
  board: TicTacToeCell[];
  players: TicTacToePlayer[];
  currentMark: TicTacToeMark;
  phase: MatchPhase;
  winnerMark: TicTacToeMark | null;
  winnerPlayerId: string | null;
  winningLine: [number, number, number] | null;
  isDraw: boolean;
  moves: TicTacToeMove[];
}

export interface TicTacToeAction {
  type: 'place';
  cellIndex: number;
}

export interface TicTacToeConfig {
  startingMark?: TicTacToeMark;
}

export interface TicTacToeResult {
  winnerPlayerId: string | null;
  winnerMark: TicTacToeMark | null;
  isDraw: boolean;
  winningLine: [number, number, number] | null;
  totalMoves: number;
}

export const TIC_TAC_TOE_WIN_LINES: ReadonlyArray<[number, number, number]> = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function getOppositeMark(mark: TicTacToeMark): TicTacToeMark {
  return mark === 'X' ? 'O' : 'X';
}

export function findTicTacToeWinner(board: readonly TicTacToeCell[]): {
  winnerMark: TicTacToeMark;
  winningLine: [number, number, number];
} | null {
  for (const line of TIC_TAC_TOE_WIN_LINES) {
    const [a, b, c] = line;
    const cell = board[a];
    if (cell !== null && cell === board[b] && cell === board[c]) {
      return { winnerMark: cell, winningLine: line };
    }
  }
  return null;
}

export function getEmptyCells(board: readonly TicTacToeCell[]): number[] {
  const empty: number[] = [];
  for (let i = 0; i < 9; i += 1) {
    if (board[i] === null) empty.push(i);
  }
  return empty;
}

function getCurrentPlayerRecord(state: TicTacToeState): TicTacToePlayer | null {
  return state.players.find((p) => p.mark === state.currentMark) ?? null;
}

export class TicTacToeEngine
  implements
    GameEngine<TicTacToeState, TicTacToeAction, TicTacToeConfig, TicTacToeResult>
{
  public readonly slug = 'tic-tac-toe';
  public readonly minPlayers = 2;
  public readonly maxPlayers = 2;

  createInitialState(
    config: TicTacToeConfig,
    players: PlayerSlot[],
  ): TicTacToeState {
    if (players.length !== 2) {
      throw new Error('Tic Tac Toe requires exactly 2 players.');
    }

    const sorted = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
    const assigned: TicTacToePlayer[] = [
      {
        playerId: sorted[0].playerId,
        seatIndex: sorted[0].seatIndex,
        displayName: sorted[0].displayName,
        mark: 'X',
        isBot: sorted[0].isBot,
      },
      {
        playerId: sorted[1].playerId,
        seatIndex: sorted[1].seatIndex,
        displayName: sorted[1].displayName,
        mark: 'O',
        isBot: sorted[1].isBot,
      },
    ];

    return {
      board: Array<TicTacToeCell>(9).fill(null),
      players: assigned,
      currentMark: config.startingMark ?? 'X',
      phase: 'active',
      winnerMark: null,
      winnerPlayerId: null,
      winningLine: null,
      isDraw: false,
      moves: [],
    };
  }

  validateAction(
    state: TicTacToeState,
    playerId: string,
    action: TicTacToeAction,
  ): ValidationResult {
    if (state.phase !== 'active') {
      return {
        valid: false,
        code: 'MATCH_NOT_ACTIVE',
        reason: 'This match is already finished.',
      };
    }

    if (!action || action.type !== 'place') {
      return {
        valid: false,
        code: 'INVALID_ACTION',
        reason: 'Unsupported action type.',
      };
    }

    if (
      !Number.isInteger(action.cellIndex) ||
      action.cellIndex < 0 ||
      action.cellIndex > 8
    ) {
      return {
        valid: false,
        code: 'INVALID_CELL',
        reason: 'Cell index must be an integer between 0 and 8.',
      };
    }

    const actor = state.players.find((p) => p.playerId === playerId);
    if (!actor) {
      return {
        valid: false,
        code: 'NOT_A_PLAYER',
        reason: 'You are not a participant in this match.',
      };
    }

    if (actor.mark !== state.currentMark) {
      return {
        valid: false,
        code: 'NOT_YOUR_TURN',
        reason: `It is ${state.currentMark}'s turn.`,
      };
    }

    if (state.board[action.cellIndex] !== null) {
      return {
        valid: false,
        code: 'CELL_OCCUPIED',
        reason: 'That cell is already occupied.',
      };
    }

    return { valid: true };
  }

  applyAction(
    state: TicTacToeState,
    playerId: string,
    action: TicTacToeAction,
  ): TicTacToeState {
    const check = this.validateAction(state, playerId, action);
    if (!check.valid) {
      throw new Error(check.reason ?? 'Invalid Tic Tac Toe move.');
    }

    const nextBoard = [...state.board];
    nextBoard[action.cellIndex] = state.currentMark;

    const move: TicTacToeMove = {
      moveNumber: state.moves.length + 1,
      playerId,
      mark: state.currentMark,
      cellIndex: action.cellIndex,
      playedAt: new Date().toISOString(),
    };

    const win = findTicTacToeWinner(nextBoard);
    if (win) {
      const winnerPlayer = state.players.find((p) => p.mark === win.winnerMark);
      return {
        ...state,
        board: nextBoard,
        phase: 'finished',
        winnerMark: win.winnerMark,
        winnerPlayerId: winnerPlayer?.playerId ?? null,
        winningLine: win.winningLine,
        isDraw: false,
        moves: [...state.moves, move],
      };
    }

    const draw = nextBoard.every((cell) => cell !== null);
    if (draw) {
      return {
        ...state,
        board: nextBoard,
        phase: 'finished',
        winnerMark: null,
        winnerPlayerId: null,
        winningLine: null,
        isDraw: true,
        moves: [...state.moves, move],
      };
    }

    return {
      ...state,
      board: nextBoard,
      currentMark: getOppositeMark(state.currentMark),
      moves: [...state.moves, move],
    };
  }

  getLegalActions(state: TicTacToeState, playerId: string): TicTacToeAction[] {
    if (state.phase !== 'active') return [];
    const current = getCurrentPlayerRecord(state);
    if (!current || current.playerId !== playerId) return [];
    return getEmptyCells(state.board).map((cellIndex) => ({
      type: 'place',
      cellIndex,
    }));
  }

  getCurrentPlayer(state: TicTacToeState): string | null {
    if (state.phase !== 'active') return null;
    return getCurrentPlayerRecord(state)?.playerId ?? null;
  }

  getGameStatus(state: TicTacToeState): MatchPhase {
    return state.phase;
  }

  serializeState(state: TicTacToeState, _viewerId: string): TicTacToeState {
    // Tic Tac Toe is a perfect-information game (no hidden hands).
    return {
      ...state,
      board: [...state.board],
      players: state.players.map((p) => ({ ...p })),
      moves: state.moves.map((m) => ({ ...m })),
      winningLine: state.winningLine ? [...state.winningLine] : null,
    };
  }

  getResult(state: TicTacToeState): TicTacToeResult | null {
    if (state.phase !== 'finished') return null;
    return {
      winnerPlayerId: state.winnerPlayerId,
      winnerMark: state.winnerMark,
      isDraw: state.isDraw,
      winningLine: state.winningLine,
      totalMoves: state.moves.length,
    };
  }
}

function minimaxScore(
  board: TicTacToeCell[],
  maximizingMark: TicTacToeMark,
  activeMark: TicTacToeMark,
  depth: number,
  alpha: number,
  beta: number,
): number {
  const win = findTicTacToeWinner(board);
  if (win) {
    return win.winnerMark === maximizingMark ? 10 - depth : depth - 10;
  }

  const empty = getEmptyCells(board);
  if (empty.length === 0) return 0;

  const isMaximizing = activeMark === maximizingMark;
  let best = isMaximizing ? -Infinity : Infinity;
  let a = alpha;
  let b = beta;

  for (const idx of empty) {
    board[idx] = activeMark;
    const score = minimaxScore(
      board,
      maximizingMark,
      getOppositeMark(activeMark),
      depth + 1,
      a,
      b,
    );
    board[idx] = null;

    if (isMaximizing) {
      if (score > best) best = score;
      if (best > a) a = best;
    } else {
      if (score < best) best = score;
      if (best < b) b = best;
    }
    if (b <= a) break;
  }

  return best;
}

function findImmediateWinningMove(
  board: readonly TicTacToeCell[],
  mark: TicTacToeMark,
): number | null {
  for (const idx of getEmptyCells(board)) {
    const trial = [...board];
    trial[idx] = mark;
    if (findTicTacToeWinner(trial)?.winnerMark === mark) return idx;
  }
  return null;
}

/**
 * Computes the best Tic Tac Toe cell index for an AI player.
 * - "easy": random valid move
 * - "medium": take immediate win, block opponent's win, else center/corner preference
 * - "hard": unbeatable alpha-beta minimax (never loses from any reachable state)
 */
export function pickTicTacToeBotMove(
  board: readonly TicTacToeCell[],
  botMark: TicTacToeMark,
  difficulty: TicTacToeDifficulty,
  rng: () => number = Math.random,
): number {
  const empty = getEmptyCells(board);
  if (empty.length === 0) {
    throw new Error('No legal moves remain on the Tic Tac Toe board.');
  }

  if (difficulty === 'easy') {
    const choice = Math.floor(rng() * empty.length);
    return empty[choice];
  }

  if (difficulty === 'medium') {
    const winMove = findImmediateWinningMove(board, botMark);
    if (winMove !== null) return winMove;

    const blockMove = findImmediateWinningMove(board, getOppositeMark(botMark));
    if (blockMove !== null) return blockMove;

    if (board[4] === null) return 4;
    const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
    if (corners.length > 0) {
      return corners[Math.floor(rng() * corners.length)];
    }
    return empty[Math.floor(rng() * empty.length)];
  }

  // Hard (Unbeatable Minimax with alpha-beta pruning)
  let bestMove = empty[0];
  let bestScore = -Infinity;
  const trialBoard = [...board];

  // Fast symmetric opening on empty board to keep instant UX
  if (empty.length === 9) return 4;

  for (const idx of empty) {
    trialBoard[idx] = botMark;
    const score = minimaxScore(
      trialBoard,
      botMark,
      getOppositeMark(botMark),
      1,
      -Infinity,
      Infinity,
    );
    trialBoard[idx] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = idx;
    }
  }

  return bestMove;
}

export const ticTacToeEngine = new TicTacToeEngine();
