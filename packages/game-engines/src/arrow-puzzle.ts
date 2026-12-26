import {
  clampCampaignLevel,
  createSeededRng,
  getArrowLevelConfig,
} from './levels';

export type ArrowDirection = 'up' | 'down' | 'left' | 'right';

export interface ArrowCell {
  row: number;
  col: number;
  dir: ArrowDirection;
}

export interface ArrowPuzzleState {
  level: number;
  size: number;
  grid: Array<ArrowDirection | null>; // row-major size*size
  totalArrows: number;
  cleared: number;
  moves: number;
  mistakes: number;
  blockedIndex: number | null;
  history: Array<Array<ArrowDirection | null>>;
  phase: 'playing' | 'won';
}

const DIRS: readonly ArrowDirection[] = ['up', 'down', 'left', 'right'];

function getDelta(dir: ArrowDirection): [number, number] {
  if (dir === 'up') return [-1, 0];
  if (dir === 'down') return [1, 0];
  if (dir === 'left') return [0, -1];
  return [0, 1];
}

export function getArrowBlockerIndex(
  grid: Array<ArrowDirection | null>,
  size: number,
  index: number,
): number | null {
  const dir = grid[index];
  if (!dir) return null;
  const r0 = Math.floor(index / size);
  const c0 = index % size;
  const [dr, dc] = getDelta(dir);

  let r = r0 + dr;
  let c = c0 + dc;
  while (r >= 0 && r < size && c >= 0 && c < size) {
    const idx = r * size + c;
    if (grid[idx] !== null) return idx;
    r += dr;
    c += dc;
  }
  return null;
}

export function canArrowEscape(
  grid: Array<ArrowDirection | null>,
  size: number,
  index: number,
): boolean {
  if (!grid[index]) return false;
  return getArrowBlockerIndex(grid, size, index) === null;
}

export function findArrowHintIndex(state: ArrowPuzzleState): number | null {
  for (let i = 0; i < state.grid.length; i += 1) {
    if (canArrowEscape(state.grid, state.size, i)) return i;
  }
  return null;
}

/**
 * Generates a 100% solvable Arrow Puzzle level by inserting arrows strictly in reverse
 * escape order: every newly inserted arrow has a clear ray to the board edge over all
 * previously inserted arrows. Removing them in forward order is mathematically guaranteed.
 */
export function createArrowPuzzleState(level = 1): ArrowPuzzleState {
  const safeLevel = clampCampaignLevel(level);
  const { size, targetArrows } = getArrowLevelConfig(safeLevel);
  const rng = createSeededRng(safeLevel * 2654435761 + 17);
  const grid: Array<ArrowDirection | null> = Array(size * size).fill(null);

  let placed = 0;
  for (let attempt = 0; attempt < size * size * 20 && placed < targetArrows; attempt += 1) {
    const empties: number[] = [];
    for (let i = 0; i < grid.length; i += 1) {
      if (grid[i] === null) empties.push(i);
    }
    if (empties.length === 0) break;

    const idx = empties[Math.floor(rng() * empties.length)];
    const shuffledDirs = [...DIRS].sort(() => rng() - 0.5);
    for (const dir of shuffledDirs) {
      grid[idx] = dir;
      if (getArrowBlockerIndex(grid, size, idx) === null) {
        placed += 1;
        break;
      }
      grid[idx] = null;
    }
  }

  return {
    level: safeLevel,
    size,
    grid,
    totalArrows: placed,
    cleared: 0,
    moves: 0,
    mistakes: 0,
    blockedIndex: null,
    history: [],
    phase: placed === 0 ? 'won' : 'playing',
  };
}

export function clickArrowTile(
  state: ArrowPuzzleState,
  index: number,
): ArrowPuzzleState {
  if (state.phase !== 'playing') return state;
  if (index < 0 || index >= state.grid.length || state.grid[index] === null) {
    return state;
  }

  const blocker = getArrowBlockerIndex(state.grid, state.size, index);
  if (blocker !== null) {
    return {
      ...state,
      mistakes: state.mistakes + 1,
      moves: state.moves + 1,
      blockedIndex: blocker,
    };
  }

  const nextGrid = [...state.grid];
  nextGrid[index] = null;
  const cleared = state.cleared + 1;
  const won = nextGrid.every((c) => c === null);

  return {
    ...state,
    grid: nextGrid,
    cleared,
    moves: state.moves + 1,
    blockedIndex: null,
    history: [...state.history, state.grid],
    phase: won ? 'won' : 'playing',
  };
}

export function undoArrowMove(state: ArrowPuzzleState): ArrowPuzzleState {
  if (state.history.length === 0) return state;
  const previous = state.history[state.history.length - 1];
  return {
    ...state,
    grid: previous,
    cleared: Math.max(0, state.cleared - 1),
    blockedIndex: null,
    history: state.history.slice(0, -1),
    phase: 'playing',
  };
}
