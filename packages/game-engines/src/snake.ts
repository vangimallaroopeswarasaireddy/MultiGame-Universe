export type SnakeDirection = 'up' | 'down' | 'left' | 'right';
export type SnakeSpeed = 'slow' | 'classic' | 'turbo';

export interface GridPoint {
  x: number;
  y: number;
}

export interface SnakeState {
  width: number;
  height: number;
  snake: GridPoint[]; // head at index 0
  direction: SnakeDirection;
  queuedDirection: SnakeDirection;
  food: GridPoint;
  score: number;
  bestScore: number;
  speed: SnakeSpeed;
  phase: 'ready' | 'playing' | 'paused' | 'gameover';
  steps: number;
}

export const SNAKE_SPEED_MS: Record<SnakeSpeed, number> = {
  slow: 180,
  classic: 120,
  turbo: 78,
};

const OPPOSITE: Record<SnakeDirection, SnakeDirection> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

const DELTAS: Record<SnakeDirection, GridPoint> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function spawnSnakeFood(
  width: number,
  height: number,
  snake: readonly GridPoint[],
  rng: () => number = Math.random,
): GridPoint {
  const occupied = new Set(snake.map((p) => `${p.x},${p.y}`));
  const free: GridPoint[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  if (free.length === 0) return { x: 0, y: 0 };
  return free[Math.floor(rng() * free.length)];
}

export function createSnakeState(
  speed: SnakeSpeed = 'classic',
  bestScore = 0,
  width = 20,
  height = 16,
  rng: () => number = Math.random,
): SnakeState {
  const cx = Math.floor(width / 2);
  const cy = Math.floor(height / 2);
  const snake: GridPoint[] = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ];
  return {
    width,
    height,
    snake,
    direction: 'right',
    queuedDirection: 'right',
    food: spawnSnakeFood(width, height, snake, rng),
    score: 0,
    bestScore,
    speed,
    phase: 'ready',
    steps: 0,
  };
}

export function queueSnakeDirection(
  state: SnakeState,
  nextDir: SnakeDirection,
): SnakeState {
  if (OPPOSITE[state.direction] === nextDir) return state;
  return {
    ...state,
    queuedDirection: nextDir,
    phase: state.phase === 'ready' ? 'playing' : state.phase,
  };
}

export function stepSnake(
  state: SnakeState,
  rng: () => number = Math.random,
): SnakeState {
  if (state.phase !== 'playing') return state;

  const dir = state.queuedDirection;
  const delta = DELTAS[dir];
  const head = state.snake[0];
  const nextHead: GridPoint = { x: head.x + delta.x, y: head.y + delta.y };

  // Wall collision
  if (
    nextHead.x < 0 ||
    nextHead.x >= state.width ||
    nextHead.y < 0 ||
    nextHead.y >= state.height
  ) {
    return {
      ...state,
      direction: dir,
      phase: 'gameover',
      bestScore: Math.max(state.bestScore, state.score),
    };
  }

  const ateFood = nextHead.x === state.food.x && nextHead.y === state.food.y;
  const bodyToCheck = ateFood ? state.snake : state.snake.slice(0, -1);
  const hitSelf = bodyToCheck.some((p) => p.x === nextHead.x && p.y === nextHead.y);
  if (hitSelf) {
    return {
      ...state,
      direction: dir,
      phase: 'gameover',
      bestScore: Math.max(state.bestScore, state.score),
    };
  }

  const nextSnake = [nextHead, ...state.snake];
  if (!ateFood) nextSnake.pop();

  const score = ateFood ? state.score + 10 : state.score;
  const wonBoard = ateFood && nextSnake.length === state.width * state.height;

  return {
    ...state,
    snake: nextSnake,
    direction: dir,
    food: ateFood && !wonBoard ? spawnSnakeFood(state.width, state.height, nextSnake, rng) : state.food,
    score,
    bestScore: Math.max(state.bestScore, score),
    phase: wonBoard ? 'gameover' : 'playing',
    steps: state.steps + 1,
  };
}
