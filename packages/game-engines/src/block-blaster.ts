export interface BlockShape {
  id: string;
  color: number; // 1..6
  cells: ReadonlyArray<readonly [number, number]>; // [rowOffset, colOffset]
}

export interface BlockBlasterState {
  size: number;
  board: number[]; // row-major 8x8: 0 empty, 1..6 color index
  tray: Array<BlockShape | null>; // 3 slots
  score: number;
  bestScore: number;
  streak: number;
  linesCleared: number;
  gameOver: boolean;
  lastBlastCount: number;
}

export const BLOCK_BOARD_SIZE = 8;

const SHAPE_POOL: ReadonlyArray<{ color: number; cells: ReadonlyArray<readonly [number, number]> }> = [
  { color: 1, cells: [[0, 0]] },
  { color: 2, cells: [[0, 0], [0, 1]] },
  { color: 2, cells: [[0, 0], [1, 0]] },
  { color: 3, cells: [[0, 0], [0, 1], [0, 2]] },
  { color: 3, cells: [[0, 0], [1, 0], [2, 0]] },
  { color: 4, cells: [[0, 0], [0, 1], [0, 2], [0, 3]] },
  { color: 4, cells: [[0, 0], [1, 0], [2, 0], [3, 0]] },
  { color: 5, cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]] },
  { color: 5, cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]] },
  { color: 6, cells: [[0, 0], [0, 1], [1, 0], [1, 1]] }, // 2x2
  { color: 1, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]] }, // 3x3
  { color: 2, cells: [[0, 0], [1, 0], [1, 1]] }, // small L
  { color: 2, cells: [[0, 0], [0, 1], [1, 0]] }, // small corner
  { color: 3, cells: [[0, 0], [1, 0], [2, 0], [2, 1]] }, // L4
  { color: 3, cells: [[0, 1], [1, 1], [2, 0], [2, 1]] }, // J4
  { color: 4, cells: [[0, 1], [1, 0], [1, 1], [1, 2]] }, // T4
  { color: 5, cells: [[0, 1], [0, 2], [1, 0], [1, 1]] }, // S4
  { color: 6, cells: [[0, 0], [0, 1], [1, 1], [1, 2]] }, // Z4
  { color: 4, cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]] }, // 2x3
];

let nextPieceSeq = 1;

function dealTray(rng: () => number): BlockShape[] {
  return Array.from({ length: 3 }, () => {
    const def = SHAPE_POOL[Math.floor(rng() * SHAPE_POOL.length)];
    return {
      id: `blk-${nextPieceSeq++}`,
      color: def.color,
      cells: def.cells,
    };
  });
}

export function canPlaceBlock(
  board: number[],
  shape: BlockShape,
  row: number,
  col: number,
  size = BLOCK_BOARD_SIZE,
): boolean {
  for (const [dr, dc] of shape.cells) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    if (board[r * size + c] !== 0) return false;
  }
  return true;
}

export function hasAnyLegalBlockPlacement(state: BlockBlasterState): boolean {
  for (const piece of state.tray) {
    if (!piece) continue;
    for (let r = 0; r < state.size; r += 1) {
      for (let c = 0; c < state.size; c += 1) {
        if (canPlaceBlock(state.board, piece, r, c, state.size)) return true;
      }
    }
  }
  return false;
}

export function getClearingLinesPreview(
  board: number[],
  shape: BlockShape,
  row: number,
  col: number,
  size = BLOCK_BOARD_SIZE,
): { rows: number[]; cols: number[] } {
  if (!canPlaceBlock(board, shape, row, col, size)) {
    return { rows: [], cols: [] };
  }
  const trial = [...board];
  for (const [dr, dc] of shape.cells) {
    trial[(row + dr) * size + (col + dc)] = shape.color;
  }
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < size; r += 1) {
    let full = true;
    for (let c = 0; c < size; c += 1) {
      if (trial[r * size + c] === 0) {
        full = false;
        break;
      }
    }
    if (full) rows.push(r);
  }
  for (let c = 0; c < size; c += 1) {
    let full = true;
    for (let r = 0; r < size; r += 1) {
      if (trial[r * size + c] === 0) {
        full = false;
        break;
      }
    }
    if (full) cols.push(c);
  }
  return { rows, cols };
}

export function createBlockBlasterState(
  bestScore = 0,
  rng: () => number = Math.random,
): BlockBlasterState {
  const state: BlockBlasterState = {
    size: BLOCK_BOARD_SIZE,
    board: Array(BLOCK_BOARD_SIZE * BLOCK_BOARD_SIZE).fill(0),
    tray: dealTray(rng),
    score: 0,
    bestScore,
    streak: 0,
    linesCleared: 0,
    gameOver: false,
    lastBlastCount: 0,
  };
  return state;
}

export function placeBlockPiece(
  state: BlockBlasterState,
  trayIndex: number,
  row: number,
  col: number,
  rng: () => number = Math.random,
): BlockBlasterState {
  if (state.gameOver) return state;
  const shape = state.tray[trayIndex];
  if (!shape) return state;
  if (!canPlaceBlock(state.board, shape, row, col, state.size)) return state;

  const board = [...state.board];
  for (const [dr, dc] of shape.cells) {
    board[(row + dr) * state.size + (col + dc)] = shape.color;
  }

  const fullRows: number[] = [];
  const fullCols: number[] = [];
  for (let r = 0; r < state.size; r += 1) {
    if (board.slice(r * state.size, (r + 1) * state.size).every((v) => v !== 0)) {
      fullRows.push(r);
    }
  }
  for (let c = 0; c < state.size; c += 1) {
    let full = true;
    for (let r = 0; r < state.size; r += 1) {
      if (board[r * state.size + c] === 0) {
        full = false;
        break;
      }
    }
    if (full) fullCols.push(c);
  }

  for (const r of fullRows) {
    for (let c = 0; c < state.size; c += 1) board[r * state.size + c] = 0;
  }
  for (const c of fullCols) {
    for (let r = 0; r < state.size; r += 1) board[r * state.size + c] = 0;
  }

  const blasted = fullRows.length + fullCols.length;
  const streak = blasted > 0 ? state.streak + 1 : 0;
  const points =
    shape.cells.length +
    (blasted > 0 ? blasted * 10 * blasted + (streak > 1 ? streak * 8 : 0) : 0);
  const score = state.score + points;
  const bestScore = Math.max(state.bestScore, score);

  const nextTray = [...state.tray];
  nextTray[trayIndex] = null;
  const finalTray = nextTray.every((p) => p === null) ? dealTray(rng) : nextTray;

  const nextState: BlockBlasterState = {
    ...state,
    board,
    tray: finalTray,
    score,
    bestScore,
    streak,
    linesCleared: state.linesCleared + blasted,
    lastBlastCount: blasted,
    gameOver: false,
  };
  nextState.gameOver = !hasAnyLegalBlockPlacement(nextState);
  return nextState;
}
