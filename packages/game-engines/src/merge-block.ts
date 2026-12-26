export type MergeBlockSize = 4 | 5 | 6 | 8;

export interface MergeBlockState {
  size: MergeBlockSize;
  board: number[]; // row-major size*size, values are powers of 2 (>= 2)
  score: number;
  bestScores: Record<MergeBlockSize, number>;
  moves: number;
  maxTile: number;
  mergesCount: number;
  lastMergeInfo: { count: number; fromValue: number; toValue: number; gained: number } | null;
  gameOver: boolean;
  history: Array<{
    board: number[];
    score: number;
    moves: number;
    maxTile: number;
    mergesCount: number;
  }>;
}

function getNeighbors(size: MergeBlockSize, index: number): number[] {
  const r = Math.floor(index / size);
  const c = index % size;
  const out: number[] = [];
  if (r > 0) out.push((r - 1) * size + c);
  if (r + 1 < size) out.push((r + 1) * size + c);
  if (c > 0) out.push(r * size + (c - 1));
  if (c + 1 < size) out.push(r * size + (c + 1));
  return out;
}

export function getMergeCluster(
  board: readonly number[],
  size: MergeBlockSize,
  startIndex: number,
): number[] {
  const value = board[startIndex];
  if (!value || startIndex < 0 || startIndex >= board.length) return [];

  const visited = new Set<number>([startIndex]);
  const queue: number[] = [startIndex];
  const cluster: number[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    cluster.push(curr);
    for (const nb of getNeighbors(size, curr)) {
      if (!visited.has(nb) && board[nb] === value) {
        visited.add(nb);
        queue.push(nb);
      }
    }
  }
  return cluster;
}

export function computeMergedValue(baseValue: number, clusterLength: number): number {
  if (clusterLength < 2) return baseValue;
  const tiers = Math.min(4, clusterLength - 1);
  return baseValue * 2 ** tiers;
}

export function areAdjacentCells(
  size: MergeBlockSize,
  indexA: number,
  indexB: number,
): boolean {
  const rA = Math.floor(indexA / size);
  const cA = indexA % size;
  const rB = Math.floor(indexB / size);
  const cB = indexB % size;
  return Math.abs(rA - rB) + Math.abs(cA - cB) === 1;
}

export function hasAnyMergeMove(board: readonly number[], size: MergeBlockSize): boolean {
  for (let i = 0; i < board.length; i += 1) {
    const v = board[i];
    if (!v) continue;
    const r = Math.floor(i / size);
    const c = i % size;
    if (c + 1 < size && board[i + 1] === v) return true;
    if (r + 1 < size && board[i + size] === v) return true;
  }
  return false;
}

export function findBestMergeHint(state: MergeBlockState): number[] {
  const seen = new Set<number>();
  let best: number[] = [];

  for (let i = 0; i < state.board.length; i += 1) {
    if (seen.has(i) || !state.board[i]) continue;
    const cluster = getMergeCluster(state.board, state.size, i);
    for (const idx of cluster) seen.add(idx);
    if (cluster.length >= 2) {
      if (
        cluster.length > best.length ||
        (cluster.length === best.length &&
          state.board[cluster[0]] > (state.board[best[0]] ?? 0))
      ) {
        best = cluster;
      }
    }
  }
  return best;
}

function getSpawnValue(maxTile: number, _size: MergeBlockSize, rng: () => number): number {
  const roll = rng();
  if (maxTile >= 256 && roll < 0.14) return 16;
  if (maxTile >= 64 && roll < 0.28) return 8;
  if (roll < 0.45) return 4;
  return 2;
}

function applyGravityAndRefill(
  board: number[],
  size: MergeBlockSize,
  maxTile: number,
  rng: () => number,
): number[] {
  const next = [...board];
  for (let c = 0; c < size; c += 1) {
    const columnValues: number[] = [];
    for (let r = size - 1; r >= 0; r -= 1) {
      const val = next[r * size + c];
      if (val > 0) columnValues.push(val);
    }
    while (columnValues.length < size) {
      columnValues.push(getSpawnValue(maxTile, size, rng));
    }
    for (let r = size - 1; r >= 0; r -= 1) {
      next[r * size + c] = columnValues[size - 1 - r];
    }
  }
  return next;
}

export function createMergeBlockState(
  size: MergeBlockSize = 4,
  bestScores: Record<MergeBlockSize, number> = { 4: 0, 5: 0, 6: 0, 8: 0 },
  rng: () => number = Math.random,
): MergeBlockState {
  const count = size * size;
  const board = Array.from({ length: count }, () =>
    getSpawnValue(2, size, rng),
  );

  // Guarantee at least one legal merge on opening board
  if (!hasAnyMergeMove(board, size) && count >= 2) {
    board[1] = board[0];
  }

  const maxTile = board.reduce((m, v) => Math.max(m, v), 0);
  return {
    size,
    board,
    score: 0,
    bestScores: { ...bestScores },
    moves: 0,
    maxTile,
    mergesCount: 0,
    lastMergeInfo: null,
    gameOver: false,
    history: [],
  };
}

export function mergeBlockCluster(
  state: MergeBlockState,
  targetIndex: number,
  customIndices?: number[],
  rng: () => number = Math.random,
): MergeBlockState {
  if (state.gameOver) return state;
  if (targetIndex < 0 || targetIndex >= state.board.length) return state;
  const baseValue = state.board[targetIndex];
  if (!baseValue) return state;

  let cluster: number[];
  if (customIndices && customIndices.length >= 2) {
    // Validate custom drag chain: unique, same value, connected orthogonally
    const unique = Array.from(new Set(customIndices));
    const allMatch =
      unique.length >= 2 &&
      unique.every(
        (idx) => idx >= 0 && idx < state.board.length && state.board[idx] === baseValue,
      ) &&
      unique.includes(targetIndex);
    if (!allMatch) return state;
    let connected = true;
    for (let i = 1; i < customIndices.length; i += 1) {
      if (!areAdjacentCells(state.size, customIndices[i - 1], customIndices[i])) {
        connected = false;
        break;
      }
    }
    if (!connected) return state;
    cluster = unique;
  } else {
    cluster = getMergeCluster(state.board, state.size, targetIndex);
  }

  if (cluster.length < 2) return state;

  const mergedValue = computeMergedValue(baseValue, cluster.length);
  const gained = mergedValue * cluster.length;

  const cleared = [...state.board];
  for (const idx of cluster) {
    cleared[idx] = idx === targetIndex ? mergedValue : 0;
  }

  const nextMaxTile = Math.max(state.maxTile, mergedValue);
  const refilled = applyGravityAndRefill(cleared, state.size, nextMaxTile, rng);
  const score = state.score + gained;
  const bestScores: Record<MergeBlockSize, number> = {
    ...state.bestScores,
    [state.size]: Math.max(state.bestScores[state.size] ?? 0, score),
  };

  return {
    ...state,
    board: refilled,
    score,
    bestScores,
    moves: state.moves + 1,
    maxTile: Math.max(nextMaxTile, ...refilled),
    mergesCount: state.mergesCount + 1,
    lastMergeInfo: {
      count: cluster.length,
      fromValue: baseValue,
      toValue: mergedValue,
      gained,
    },
    gameOver: !hasAnyMergeMove(refilled, state.size),
    history: [
      ...state.history.slice(-19),
      {
        board: [...state.board],
        score: state.score,
        moves: state.moves,
        maxTile: state.maxTile,
        mergesCount: state.mergesCount,
      },
    ],
  };
}

export function undoMergeBlock(state: MergeBlockState): MergeBlockState {
  if (state.history.length === 0) return state;
  const prev = state.history[state.history.length - 1];
  return {
    ...state,
    board: [...prev.board],
    score: prev.score,
    moves: prev.moves,
    maxTile: prev.maxTile,
    mergesCount: prev.mergesCount,
    lastMergeInfo: null,
    gameOver: false,
    history: state.history.slice(0, -1),
  };
}
