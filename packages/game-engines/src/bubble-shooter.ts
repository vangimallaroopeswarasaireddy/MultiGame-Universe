import { clampCampaignLevel, getBubbleLevelConfig } from './levels';

export const BUBBLE_WIDTH = 480;
export const BUBBLE_HEIGHT = 560;
export const BUBBLE_RADIUS = 22;
export const BUBBLE_ROW_HEIGHT = BUBBLE_RADIUS * Math.sqrt(3);
export const BUBBLE_MAX_COLS = 10;
export const BUBBLE_SHOOTER_X = BUBBLE_WIDTH / 2;
export const BUBBLE_SHOOTER_Y = BUBBLE_HEIGHT - 44;
export const BUBBLE_DANGER_Y = BUBBLE_HEIGHT - 96;

export const BUBBLE_COLORS: readonly string[] = [
  '#EF4444', // Crimson
  '#3B82F6', // Sapphire
  '#22C55E', // Emerald
  '#F5B841', // Amber
  '#A855F7', // Amethyst
  '#06B6D4', // Cyan
];

export interface GridBubble {
  row: number;
  col: number;
  color: number; // index into BUBBLE_COLORS
}

export interface MovingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
}

export interface BubbleShooterState {
  level: number;
  bubbles: GridBubble[];
  currentColor: number;
  nextColor: number;
  moving: MovingBubble | null;
  shotsUntilDrop: number;
  ceilingOffsetRows: number;
  score: number;
  bestScore: number;
  poppedTotal: number;
  droppedTotal: number;
  phase: 'aiming' | 'moving' | 'won' | 'gameover';
  message: string;
}

export function getBubbleColsForRow(row: number): number {
  return row % 2 === 0 ? BUBBLE_MAX_COLS : BUBBLE_MAX_COLS - 1;
}

export function getBubbleCenter(
  row: number,
  col: number,
  ceilingOffsetRows = 0,
): { x: number; y: number } {
  const rowWidth = getBubbleColsForRow(row) * BUBBLE_RADIUS * 2;
  const startX = (BUBBLE_WIDTH - rowWidth) / 2 + BUBBLE_RADIUS;
  return {
    x: startX + col * BUBBLE_RADIUS * 2,
    y: BUBBLE_RADIUS + 8 + (row + ceilingOffsetRows) * BUBBLE_ROW_HEIGHT,
  };
}

function activeColorsForLevel(level: number): number {
  return getBubbleLevelConfig(level).colors;
}

function pickNextColor(bubbles: GridBubble[], level: number, rng: () => number): number {
  const present = Array.from(new Set(bubbles.map((b) => b.color)));
  if (present.length > 0) {
    return present[Math.floor(rng() * present.length)];
  }
  return Math.floor(rng() * activeColorsForLevel(level));
}

function getNeighbors(row: number, col: number): Array<[number, number]> {
  const even = row % 2 === 0;
  const deltas: ReadonlyArray<[number, number]> = even
    ? [
        [0, -1],
        [0, 1],
        [-1, -1],
        [-1, 0],
        [1, -1],
        [1, 0],
      ]
    : [
        [0, -1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 0],
        [1, 1],
      ];
  return deltas
    .map(([dr, dc]) => [row + dr, col + dc] as [number, number])
    .filter(([r, c]) => r >= 0 && c >= 0 && c < getBubbleColsForRow(r));
}

export function createBubbleShooterState(
  level = 1,
  bestScore = 0,
  startingScore = 0,
  rng: () => number = Math.random,
): BubbleShooterState {
  const safeLevel = clampCampaignLevel(level);
  const cfg = getBubbleLevelConfig(safeLevel);
  const colorCount = cfg.colors;
  const initialRows = cfg.initialRows;
  const bubbles: GridBubble[] = [];

  for (let r = 0; r < initialRows; r += 1) {
    const cols = getBubbleColsForRow(r);
    for (let c = 0; c < cols; c += 1) {
      const color = Math.floor(rng() * colorCount);
      bubbles.push({ row: r, col: c, color });
    }
  }

  return {
    level: safeLevel,
    bubbles,
    currentColor: pickNextColor(bubbles, safeLevel, rng),
    nextColor: pickNextColor(bubbles, safeLevel, rng),
    moving: null,
    shotsUntilDrop: cfg.dropEvery,
    ceilingOffsetRows: 0,
    score: startingScore,
    bestScore: Math.max(bestScore, startingScore),
    poppedTotal: 0,
    droppedTotal: 0,
    phase: 'aiming',
    message: `Level ${safeLevel} (${cfg.tier.label}) — pop 3+ matching bubbles!`,
  };
}

export function clampBubbleAngle(angleRad: number): number {
  return Math.max(-Math.PI + 0.16, Math.min(-0.16, angleRad));
}

export function traceBubbleTrajectory(
  state: BubbleShooterState,
  angleRad: number,
): Array<{ x: number; y: number }> {
  const ang = clampBubbleAngle(angleRad);
  let x = BUBBLE_SHOOTER_X;
  let y = BUBBLE_SHOOTER_Y;
  let vx = Math.cos(ang);
  const vy = Math.sin(ang);
  const points: Array<{ x: number; y: number }> = [{ x, y }];
  const ceilingY = BUBBLE_RADIUS + 8 + state.ceilingOffsetRows * BUBBLE_ROW_HEIGHT;
  const step = 8;

  for (let i = 0; i < 160; i += 1) {
    x += vx * step;
    y += vy * step;
    if (x < BUBBLE_RADIUS) {
      x = BUBBLE_RADIUS;
      vx = Math.abs(vx);
      points.push({ x, y });
    } else if (x > BUBBLE_WIDTH - BUBBLE_RADIUS) {
      x = BUBBLE_WIDTH - BUBBLE_RADIUS;
      vx = -Math.abs(vx);
      points.push({ x, y });
    }
    if (y <= ceilingY) {
      points.push({ x, y: ceilingY });
      break;
    }
    const hit = state.bubbles.some((b) => {
      const p = getBubbleCenter(b.row, b.col, state.ceilingOffsetRows);
      return Math.hypot(x - p.x, y - p.y) <= BUBBLE_RADIUS * 1.9;
    });
    if (hit) {
      points.push({ x, y });
      break;
    }
  }

  if (points[points.length - 1]?.x !== x || points[points.length - 1]?.y !== y) {
    points.push({ x, y });
  }
  return points;
}

export function swapShooterBubble(state: BubbleShooterState): BubbleShooterState {
  if (state.phase !== 'aiming') return state;
  return {
    ...state,
    currentColor: state.nextColor,
    nextColor: state.currentColor,
  };
}

export function fireBubbleShot(
  state: BubbleShooterState,
  angleRad: number,
  speed = 760,
): BubbleShooterState {
  if (state.phase !== 'aiming') return state;
  const ang = clampBubbleAngle(angleRad);
  return {
    ...state,
    phase: 'moving',
    moving: {
      x: BUBBLE_SHOOTER_X,
      y: BUBBLE_SHOOTER_Y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      color: state.currentColor,
    },
  };
}

function snapBubbleToGrid(
  bubbles: GridBubble[],
  x: number,
  y: number,
  ceilingOffsetRows: number,
): { row: number; col: number } {
  const occupied = new Set(bubbles.map((b) => `${b.row},${b.col}`));
  const approxRow = Math.max(
    0,
    Math.round((y - (BUBBLE_RADIUS + 8)) / BUBBLE_ROW_HEIGHT) - ceilingOffsetRows,
  );
  let best: { row: number; col: number } = { row: approxRow, col: 0 };
  let bestDist = Infinity;

  for (let r = Math.max(0, approxRow - 2); r <= approxRow + 2; r += 1) {
    const cols = getBubbleColsForRow(r);
    for (let c = 0; c < cols; c += 1) {
      if (occupied.has(`${r},${c}`)) continue;
      const p = getBubbleCenter(r, c, ceilingOffsetRows);
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < bestDist) {
        bestDist = d;
        best = { row: r, col: c };
      }
    }
  }
  return best;
}

export function stepBubbleShot(
  state: BubbleShooterState,
  dt: number,
  rng: () => number = Math.random,
): BubbleShooterState {
  if (state.phase !== 'moving' || !state.moving) return state;

  const moving = { ...state.moving };
  const substeps = 3;
  const subDt = dt / substeps;
  const ceilingY = BUBBLE_RADIUS + 8 + state.ceilingOffsetRows * BUBBLE_ROW_HEIGHT;
  let collided = false;

  for (let s = 0; s < substeps; s += 1) {
    moving.x += moving.vx * subDt;
    moving.y += moving.vy * subDt;

    if (moving.x < BUBBLE_RADIUS) {
      moving.x = BUBBLE_RADIUS;
      moving.vx = Math.abs(moving.vx);
    } else if (moving.x > BUBBLE_WIDTH - BUBBLE_RADIUS) {
      moving.x = BUBBLE_WIDTH - BUBBLE_RADIUS;
      moving.vx = -Math.abs(moving.vx);
    }

    if (moving.y <= ceilingY) {
      moving.y = ceilingY;
      collided = true;
      break;
    }

    if (
      state.bubbles.some((b) => {
        const p = getBubbleCenter(b.row, b.col, state.ceilingOffsetRows);
        return Math.hypot(moving.x - p.x, moving.y - p.y) <= BUBBLE_RADIUS * 1.9;
      })
    ) {
      collided = true;
      break;
    }
  }

  if (!collided) {
    return { ...state, moving };
  }

  // Snap to nearest open hex cell
  const slot = snapBubbleToGrid(state.bubbles, moving.x, moving.y, state.ceilingOffsetRows);
  const placed: GridBubble = { row: slot.row, col: slot.col, color: moving.color };
  let bubbles = [...state.bubbles, placed];

  // BFS for connected same-color cluster
  const byKey = new Map<string, GridBubble>();
  for (const b of bubbles) byKey.set(`${b.row},${b.col}`, b);

  const visited = new Set<string>([`${placed.row},${placed.col}`]);
  const queue: GridBubble[] = [placed];
  const cluster: GridBubble[] = [];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    cluster.push(curr);
    for (const [nr, nc] of getNeighbors(curr.row, curr.col)) {
      const k = `${nr},${nc}`;
      if (visited.has(k)) continue;
      const nb = byKey.get(k);
      if (nb && nb.color === placed.color) {
        visited.add(k);
        queue.push(nb);
      }
    }
  }

  let popped = 0;
  let dropped = 0;
  let message = 'Line up a 3+ color match!';

  if (cluster.length >= 3) {
    const removeSet = new Set(cluster.map((b) => `${b.row},${b.col}`));
    bubbles = bubbles.filter((b) => !removeSet.has(`${b.row},${b.col}`));
    popped = cluster.length;

    // Remove floating islands not connected to row 0
    const remainingMap = new Map<string, GridBubble>();
    for (const b of bubbles) remainingMap.set(`${b.row},${b.col}`, b);
    const anchored = new Set<string>();
    const anchorQueue: GridBubble[] = [];
    for (const b of bubbles) {
      if (b.row === 0) {
        anchored.add(`${b.row},${b.col}`);
        anchorQueue.push(b);
      }
    }
    while (anchorQueue.length > 0) {
      const curr = anchorQueue.shift()!;
      for (const [nr, nc] of getNeighbors(curr.row, curr.col)) {
        const k = `${nr},${nc}`;
        if (anchored.has(k)) continue;
        const nb = remainingMap.get(k);
        if (nb) {
          anchored.add(k);
          anchorQueue.push(nb);
        }
      }
    }
    const beforeDrop = bubbles.length;
    bubbles = bubbles.filter((b) => anchored.has(`${b.row},${b.col}`));
    dropped = beforeDrop - bubbles.length;
    message =
      dropped > 0
        ? `Popped ${popped} + dropped ${dropped} floating!`
        : `Popped ${popped} bubbles!`;
  }

  let shotsUntilDrop = popped > 0 ? state.shotsUntilDrop : state.shotsUntilDrop - 1;
  let ceilingOffsetRows = state.ceilingOffsetRows;
  if (popped === 0 && shotsUntilDrop <= 0) {
    ceilingOffsetRows += 1;
    shotsUntilDrop = getBubbleLevelConfig(state.level).dropEvery;
    message = 'Ceiling dropped 1 row! Stay above the danger line.';
  }

  const clearedAll = bubbles.length === 0;
  const hitDanger = bubbles.some(
    (b) => getBubbleCenter(b.row, b.col, ceilingOffsetRows).y + BUBBLE_RADIUS >= BUBBLE_DANGER_Y,
  );
  const scoreGain =
    popped * 10 * (popped >= 5 ? 2 : 1) + dropped * 15 + (clearedAll ? 500 : 0);
  const score = state.score + scoreGain;
  const bestScore = Math.max(state.bestScore, score);

  return {
    ...state,
    bubbles,
    currentColor: state.nextColor,
    nextColor: pickNextColor(bubbles, state.level, rng),
    moving: null,
    shotsUntilDrop,
    ceilingOffsetRows,
    score,
    bestScore,
    poppedTotal: state.poppedTotal + popped,
    droppedTotal: state.droppedTotal + dropped,
    phase: clearedAll ? 'won' : hitDanger ? 'gameover' : 'aiming',
    message: clearedAll
      ? `Level ${state.level} cleared! +500 bonus!`
      : hitDanger
        ? 'Bubbles crossed the danger line — Game Over!'
        : message,
  };
}
