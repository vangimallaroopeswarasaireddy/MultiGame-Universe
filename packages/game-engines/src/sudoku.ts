export type SudokuDifficulty = 'easy' | 'medium' | 'hard' | 'expert';

export interface SudokuState {
  puzzle: number[]; // initial givens (0 = empty), length 81
  solution: number[]; // verified unique solution, length 81
  values: number[]; // current board values, length 81
  notes: number[][]; // pencil candidates per cell
  difficulty: SudokuDifficulty;
  selectedIndex: number | null;
  notesMode: boolean;
  mistakes: number;
  maxMistakes: number;
  hintsUsed: number;
  completed: boolean;
  failed: boolean;
}

const CLUES_BY_DIFFICULTY: Record<SudokuDifficulty, number> = {
  easy: 42,
  medium: 34,
  hard: 29,
  expert: 25,
};

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isValidSudokuPlacement(
  board: readonly number[],
  index: number,
  digit: number,
): boolean {
  const row = Math.floor(index / 9);
  const col = index % 9;
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;

  for (let i = 0; i < 9; i += 1) {
    if (board[row * 9 + i] === digit && row * 9 + i !== index) return false;
    if (board[i * 9 + col] === digit && i * 9 + col !== index) return false;
  }

  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 3; c += 1) {
      const idx = (boxRow + r) * 9 + (boxCol + c);
      if (board[idx] === digit && idx !== index) return false;
    }
  }

  return true;
}

export function solveSudokuBoard(
  board: number[],
  rng?: () => number,
): boolean {
  let emptyIdx = -1;
  for (let i = 0; i < 81; i += 1) {
    if (board[i] === 0) {
      emptyIdx = i;
      break;
    }
  }
  if (emptyIdx === -1) return true;

  const digits = rng
    ? shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng)
    : [1, 2, 3, 4, 5, 6, 7, 8, 9];

  for (const d of digits) {
    if (isValidSudokuPlacement(board, emptyIdx, d)) {
      board[emptyIdx] = d;
      if (solveSudokuBoard(board, rng)) return true;
      board[emptyIdx] = 0;
    }
  }

  return false;
}

export function countSudokuSolutions(board: readonly number[], limit = 2): number {
  const work = [...board];
  let count = 0;

  function backtrack(): void {
    if (count >= limit) return;
    let emptyIdx = -1;
    let bestCandidates: number[] | null = null;

    for (let i = 0; i < 81; i += 1) {
      if (work[i] !== 0) continue;
      const cands: number[] = [];
      for (let d = 1; d <= 9; d += 1) {
        if (isValidSudokuPlacement(work, i, d)) cands.push(d);
      }
      if (cands.length === 0) return;
      if (!bestCandidates || cands.length < bestCandidates.length) {
        bestCandidates = cands;
        emptyIdx = i;
        if (cands.length === 1) break;
      }
    }

    if (emptyIdx === -1 || !bestCandidates) {
      count += 1;
      return;
    }

    for (const d of bestCandidates) {
      work[emptyIdx] = d;
      backtrack();
      work[emptyIdx] = 0;
      if (count >= limit) return;
    }
  }

  backtrack();
  return count;
}

export function generateSudokuPuzzle(
  difficulty: SudokuDifficulty = 'easy',
  rng: () => number = Math.random,
): { puzzle: number[]; solution: number[] } {
  const solution = Array<number>(81).fill(0);
  // Seed diagonal 3x3 boxes randomly first for instant diversity
  for (let box = 0; box < 3; box += 1) {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
    let k = 0;
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        solution[(box * 3 + r) * 9 + (box * 3 + c)] = digits[k++];
      }
    }
  }
  solveSudokuBoard(solution, rng);

  const targetClues = CLUES_BY_DIFFICULTY[difficulty];
  const puzzle = [...solution];
  const indices = shuffle(
    Array.from({ length: 81 }, (_, i) => i),
    rng,
  );
  let filled = 81;

  for (const idx of indices) {
    if (filled <= targetClues) break;
    const backup = puzzle[idx];
    puzzle[idx] = 0;
    // Guarantee unique solution
    if (countSudokuSolutions(puzzle, 2) !== 1) {
      puzzle[idx] = backup;
    } else {
      filled -= 1;
    }
  }

  return { puzzle, solution };
}

export function createSudokuState(
  difficulty: SudokuDifficulty = 'easy',
  rng: () => number = Math.random,
): SudokuState {
  const { puzzle, solution } = generateSudokuPuzzle(difficulty, rng);
  return {
    puzzle,
    solution,
    values: [...puzzle],
    notes: Array.from({ length: 81 }, () => []),
    difficulty,
    selectedIndex: null,
    notesMode: false,
    mistakes: 0,
    maxMistakes: 5,
    hintsUsed: 0,
    completed: false,
    failed: false,
  };
}

export function applySudokuDigit(
  state: SudokuState,
  index: number,
  digit: number,
): SudokuState {
  if (state.completed || state.failed || state.puzzle[index] !== 0) return state;

  if (digit === 0) {
    const nextValues = [...state.values];
    const nextNotes = state.notes.map((n, i) => (i === index ? [] : n));
    nextValues[index] = 0;
    return { ...state, values: nextValues, notes: nextNotes };
  }

  if (state.notesMode) {
    const current = state.notes[index];
    const updated = current.includes(digit)
      ? current.filter((d) => d !== digit)
      : [...current, digit].sort((a, b) => a - b);
    const nextNotes = state.notes.map((n, i) => (i === index ? updated : n));
    return { ...state, notes: nextNotes };
  }

  const nextValues = [...state.values];
  nextValues[index] = digit;
  const nextNotes = state.notes.map((n, i) => (i === index ? [] : n));
  const isWrong = state.solution[index] !== digit;
  const mistakes = isWrong ? state.mistakes + 1 : state.mistakes;
  const failed = mistakes >= state.maxMistakes;
  const completed =
    !failed && nextValues.every((v, i) => v === state.solution[i]);

  return {
    ...state,
    values: nextValues,
    notes: nextNotes,
    mistakes,
    failed,
    completed,
  };
}

export function applySudokuHint(state: SudokuState): SudokuState {
  if (state.completed || state.failed) return state;
  const target =
    state.selectedIndex !== null &&
    state.values[state.selectedIndex] !== state.solution[state.selectedIndex]
      ? state.selectedIndex
      : state.values.findIndex((v, i) => v !== state.solution[i]);
  if (target === -1) return state;

  const nextValues = [...state.values];
  nextValues[target] = state.solution[target];
  const nextNotes = state.notes.map((n, i) => (i === target ? [] : n));
  const completed = nextValues.every((v, i) => v === state.solution[i]);

  return {
    ...state,
    selectedIndex: target,
    values: nextValues,
    notes: nextNotes,
    hintsUsed: state.hintsUsed + 1,
    completed,
  };
}
