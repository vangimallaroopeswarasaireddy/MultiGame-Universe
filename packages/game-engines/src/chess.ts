import { Chess, type Square } from 'chess.js';

export type ChessColor = 'w' | 'b';
export type ChessPieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type ChessDifficulty = 'easy' | 'medium' | 'hard';
export type ChessDrawReason =
  | 'stalemate'
  | 'threefold_repetition'
  | 'fifty_move'
  | 'insufficient_material'
  | 'agreement'
  | null;

export interface ChessPiece {
  color: ChessColor;
  type: ChessPieceType;
}

export interface ChessMove {
  from: number; // 0..63 (row 0 = rank 8, row 7 = rank 1)
  to: number;
  promotion?: 'q' | 'r' | 'b' | 'n';
  isCastleKingside?: boolean;
  isCastleQueenside?: boolean;
  isEnPassant?: boolean;
  captured?: ChessPiece;
  notation: string;
}

export interface ChessState {
  board: Array<ChessPiece | null>;
  turn: ChessColor;
  fen: string;
  pgn: string;
  moves: ChessMove[];
  capturedByWhite: ChessPieceType[];
  capturedByBlack: ChessPieceType[];
  status: 'playing' | 'check' | 'checkmate' | 'stalemate' | 'draw' | 'resigned';
  drawReason: ChessDrawReason;
  winner: ChessColor | null;
  history: string[]; // previous PGN snapshots for immutable undo
}

const FILES = 'abcdefgh';
const PIECE_VALUE: Record<ChessPieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export function sqToCoord(sq: number): [number, number] {
  return [Math.floor(sq / 8), sq % 8];
}

export function coordToSq(row: number, col: number): number {
  return row * 8 + col;
}

export function sqToAlg(sq: number): string {
  const [r, c] = sqToCoord(sq);
  return `${FILES[c]}${8 - r}`;
}

export function algToSq(alg: string): number {
  const file = FILES.indexOf(alg[0]);
  const rank = Number(alg[1]);
  return coordToSq(8 - rank, file);
}

function hydrateChess(pgn: string): Chess {
  const chess = new Chess();
  if (pgn.trim().length > 0) {
    chess.loadPgn(pgn);
  }
  return chess;
}

function extractBoard(chess: Chess): Array<ChessPiece | null> {
  const grid = chess.board();
  const out: Array<ChessPiece | null> = Array(64).fill(null);
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const cell = grid[r][c];
      if (cell) {
        out[coordToSq(r, c)] = { color: cell.color, type: cell.type };
      }
    }
  }
  return out;
}

function buildStateFromChess(
  chess: Chess,
  history: string[],
  override?: {
    status: ChessState['status'];
    drawReason: ChessDrawReason;
    winner: ChessColor | null;
  },
): ChessState {
  const verboseHistory = chess.history({ verbose: true });
  const moves: ChessMove[] = verboseHistory.map((m) => ({
    from: algToSq(m.from),
    to: algToSq(m.to),
    promotion: m.promotion as ChessMove['promotion'],
    isCastleKingside: m.flags.includes('k'),
    isCastleQueenside: m.flags.includes('q'),
    isEnPassant: m.flags.includes('e'),
    captured: m.captured
      ? { color: m.color === 'w' ? 'b' : 'w', type: m.captured }
      : undefined,
    notation: m.san,
  }));

  const capturedByWhite: ChessPieceType[] = [];
  const capturedByBlack: ChessPieceType[] = [];
  for (const m of verboseHistory) {
    if (m.captured) {
      if (m.color === 'w') capturedByWhite.push(m.captured);
      else capturedByBlack.push(m.captured);
    }
  }

  let status: ChessState['status'] = 'playing';
  let drawReason: ChessDrawReason = null;
  let winner: ChessColor | null = null;

  if (override) {
    status = override.status;
    drawReason = override.drawReason;
    winner = override.winner;
  } else if (chess.isCheckmate()) {
    status = 'checkmate';
    winner = chess.turn() === 'w' ? 'b' : 'w';
  } else if (chess.isStalemate()) {
    status = 'stalemate';
    drawReason = 'stalemate';
  } else if (chess.isThreefoldRepetition()) {
    status = 'draw';
    drawReason = 'threefold_repetition';
  } else if (chess.isDrawByFiftyMoves()) {
    status = 'draw';
    drawReason = 'fifty_move';
  } else if (chess.isInsufficientMaterial()) {
    status = 'draw';
    drawReason = 'insufficient_material';
  } else if (chess.isDraw()) {
    status = 'draw';
    drawReason = 'fifty_move';
  } else if (chess.isCheck()) {
    status = 'check';
  }

  return {
    board: extractBoard(chess),
    turn: chess.turn(),
    fen: chess.fen(),
    pgn: chess.pgn(),
    moves,
    capturedByWhite,
    capturedByBlack,
    status,
    drawReason,
    winner,
    history,
  };
}

export function createChessState(): ChessState {
  const chess = new Chess();
  return buildStateFromChess(chess, []);
}

export function generateLegalChessMoves(state: ChessState): ChessMove[] {
  if (
    state.status === 'checkmate' ||
    state.status === 'stalemate' ||
    state.status === 'draw' ||
    state.status === 'resigned'
  ) {
    return [];
  }
  const chess = hydrateChess(state.pgn);
  return chess.moves({ verbose: true }).map((m) => ({
    from: algToSq(m.from),
    to: algToSq(m.to),
    promotion: m.promotion as ChessMove['promotion'],
    isCastleKingside: m.flags.includes('k'),
    isCastleQueenside: m.flags.includes('q'),
    isEnPassant: m.flags.includes('e'),
    captured: m.captured
      ? { color: m.color === 'w' ? 'b' : 'w', type: m.captured }
      : undefined,
    notation: m.san,
  }));
}

export function applyChessMove(state: ChessState, move: ChessMove): ChessState {
  if (state.status !== 'playing' && state.status !== 'check') return state;
  const chess = hydrateChess(state.pgn);
  const applied = chess.move({
    from: sqToAlg(move.from) as Square,
    to: sqToAlg(move.to) as Square,
    promotion: move.promotion,
  });
  if (!applied) return state;
  return buildStateFromChess(chess, [...state.history, state.pgn]);
}

export function undoChessMove(state: ChessState): ChessState {
  if (state.history.length === 0) return state;
  const previousPgn = state.history[state.history.length - 1];
  const chess = hydrateChess(previousPgn);
  return buildStateFromChess(chess, state.history.slice(0, -1));
}

export function resignChess(state: ChessState, resigningColor: ChessColor): ChessState {
  if (state.status !== 'playing' && state.status !== 'check') return state;
  const chess = hydrateChess(state.pgn);
  return buildStateFromChess(chess, state.history, {
    status: 'resigned',
    drawReason: null,
    winner: resigningColor === 'w' ? 'b' : 'w',
  });
}

export function drawChessByAgreement(state: ChessState): ChessState {
  if (state.status !== 'playing' && state.status !== 'check') return state;
  const chess = hydrateChess(state.pgn);
  return buildStateFromChess(chess, state.history, {
    status: 'draw',
    drawReason: 'agreement',
    winner: null,
  });
}

export function exportChessPgn(state: ChessState): string {
  return state.pgn;
}

function evaluateChessInstance(chess: Chess, perspective: ChessColor): number {
  if (chess.isCheckmate()) {
    return chess.turn() === perspective ? -100_000 : 100_000;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
    return 0;
  }

  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      const p = board[r][c];
      if (!p) continue;
      // Subtle center control bonus for richer play
      const centerBonus = (3.5 - Math.abs(r - 3.5)) + (3.5 - Math.abs(c - 3.5));
      const val = PIECE_VALUE[p.type] + centerBonus * 4;
      score += p.color === perspective ? val : -val;
    }
  }
  return score;
}

function minimaxChess(
  chess: Chess,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: ChessColor,
): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateChessInstance(chess, perspective);
  }

  const moves = chess.moves({ verbose: true });
  if (maximizing) {
    let best = -Infinity;
    for (const m of moves) {
      chess.move(m);
      const val = minimaxChess(chess, depth - 1, alpha, beta, false, perspective);
      chess.undo();
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const m of moves) {
    chess.move(m);
    const val = minimaxChess(chess, depth - 1, alpha, beta, true, perspective);
    chess.undo();
    if (val < best) best = val;
    if (best < beta) beta = best;
    if (beta <= alpha) break;
  }
  return best;
}

export function pickChessBotMove(
  state: ChessState,
  difficulty: ChessDifficulty = 'medium',
  rng: () => number = Math.random,
): ChessMove | null {
  const legal = generateLegalChessMoves(state);
  if (legal.length === 0) return null;

  if (difficulty === 'easy') {
    return legal[Math.floor(rng() * legal.length)];
  }

  const depth = difficulty === 'hard' ? 2 : 1;
  const chess = hydrateChess(state.pgn);
  const perspective = chess.turn();
  const candidates = chess.moves({ verbose: true });
  // Shuffle lightly so repeated games show varied openings
  const ordered = [...candidates].sort(() => rng() - 0.5);

  let bestMove = ordered[0];
  let bestScore = -Infinity;

  for (const m of ordered) {
    chess.move(m);
    const val = minimaxChess(
      chess,
      depth - 1,
      -Infinity,
      Infinity,
      false,
      perspective,
    );
    chess.undo();
    if (val > bestScore) {
      bestScore = val;
      bestMove = m;
    }
  }

  return {
    from: algToSq(bestMove.from),
    to: algToSq(bestMove.to),
    promotion: bestMove.promotion as ChessMove['promotion'],
    isCastleKingside: bestMove.flags.includes('k'),
    isCastleQueenside: bestMove.flags.includes('q'),
    isEnPassant: bestMove.flags.includes('e'),
    captured: bestMove.captured
      ? { color: bestMove.color === 'w' ? 'b' : 'w', type: bestMove.captured }
      : undefined,
    notation: bestMove.san,
  };
}
