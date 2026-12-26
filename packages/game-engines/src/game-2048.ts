export type Direction2048 = 'up' | 'down' | 'left' | 'right';

export interface Game2048State {
  board: number[]; // 16 cells (row-major 4x4)
  score: number;
  bestScore: number;
  moves: number;
  won: boolean;
  keepPlaying: boolean;
  over: boolean;
  history: Array<{ board: number[]; score: number; moves: number }>;
}

function getEmptyIndices(board: readonly number[]): number[] {
  const empty: number[] = [];
  for (let i = 0; i < 16; i += 1) {
    if (board[i] === 0) empty.push(i);
  }
  return empty;
}

export function spawnRandomTile(
  board: number[],
  rng: () => number = Math.random,
): number[] {
  const empty = getEmptyIndices(board);
  if (empty.length === 0) return board;
  const idx = empty[Math.floor(rng() * empty.length)];
  const next = [...board];
  next[idx] = rng() < 0.9 ? 2 : 4;
  return next;
}

export function createGame2048State(
  bestScore = 0,
  rng: () => number = Math.random,
): Game2048State {
  let board = Array<number>(16).fill(0);
  board = spawnRandomTile(board, rng);
  board = spawnRandomTile(board, rng);
  return {
    board,
    score: 0,
    bestScore,
    moves: 0,
    won: false,
    keepPlaying: false,
    over: false,
    history: [],
  };
}

function slideLineLeft(line: number[]): { result: number[]; gained: number; moved: boolean } {
  const nonZero = line.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;

  for (let i = 0; i < nonZero.length; i += 1) {
    if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
      const val = nonZero[i] * 2;
      merged.push(val);
      gained += val;
      i += 1;
    } else {
      merged.push(nonZero[i]);
    }
  }

  while (merged.length < 4) merged.push(0);
  const moved = merged.some((v, i) => v !== line[i]);
  return { result: merged, gained, moved };
}

export function canMove2048(board: readonly number[]): boolean {
  for (let i = 0; i < 16; i += 1) {
    if (board[i] === 0) return true;
    const r = Math.floor(i / 4);
    const c = i % 4;
    if (c < 3 && board[i] === board[i + 1]) return true;
    if (r < 3 && board[i] === board[i + 4]) return true;
  }
  return false;
}

export function moveGame2048(
  state: Game2048State,
  direction: Direction2048,
  rng: () => number = Math.random,
): Game2048State {
  if (state.over) return state;

  const next = [...state.board];
  let gained = 0;
  let moved = false;

  for (let lineIdx = 0; lineIdx < 4; lineIdx += 1) {
    const indices =
      direction === 'left'
        ? [lineIdx * 4, lineIdx * 4 + 1, lineIdx * 4 + 2, lineIdx * 4 + 3]
        : direction === 'right'
          ? [lineIdx * 4 + 3, lineIdx * 4 + 2, lineIdx * 4 + 1, lineIdx * 4]
          : direction === 'up'
            ? [lineIdx, lineIdx + 4, lineIdx + 8, lineIdx + 12]
            : [lineIdx + 12, lineIdx + 8, lineIdx + 4, lineIdx];

    const lineValues = indices.map((idx) => next[idx]);
    const slid = slideLineLeft(lineValues);
    if (slid.moved) moved = true;
    gained += slid.gained;
    indices.forEach((idx, i) => {
      next[idx] = slid.result[i];
    });
  }

  if (!moved) return state;

  const withSpawn = spawnRandomTile(next, rng);
  const score = state.score + gained;
  const bestScore = Math.max(state.bestScore, score);
  const reached2048 = withSpawn.some((v) => v >= 2048);
  const over = !canMove2048(withSpawn);

  return {
    board: withSpawn,
    score,
    bestScore,
    moves: state.moves + 1,
    won: state.won || reached2048,
    keepPlaying: state.keepPlaying,
    over,
    history: [
      ...state.history.slice(-19),
      { board: [...state.board], score: state.score, moves: state.moves },
    ],
  };
}

export function undoGame2048(state: Game2048State): Game2048State {
  if (state.history.length === 0) return state;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    board: [...prev.board],
    score: prev.score,
    moves: prev.moves,
    over: false,
    history: state.history.slice(0, -1),
  };
}

export function getMaxTile2048(board: readonly number[]): number {
  return board.reduce((m, v) => (v > m ? v : m), 0);
}
