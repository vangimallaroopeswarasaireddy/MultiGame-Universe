export type PoolGroup = 'solids' | 'stripes';

export interface PoolBall {
  number: number; // 0 = cue, 1-7 = solids, 8 = eight, 9-15 = stripes
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pocketed: boolean;
}

export interface PoolState {
  width: number;
  height: number;
  balls: PoolBall[];
  turn: 0 | 1;
  groups: [PoolGroup | null, PoolGroup | null];
  ballInHand: boolean;
  phase: 'aiming' | 'moving' | 'finished';
  winner: 0 | 1 | null;
  lastMessage: string;
}

export const POOL_WIDTH = 760;
export const POOL_HEIGHT = 400;
const RAIL = 28;
const BALL_RADIUS = 11.5;
const POCKET_RADIUS = 22;

export function getPoolPockets() {
  return [
    { x: RAIL, y: RAIL },
    { x: POOL_WIDTH / 2, y: RAIL - 3 },
    { x: POOL_WIDTH - RAIL, y: RAIL },
    { x: RAIL, y: POOL_HEIGHT - RAIL },
    { x: POOL_WIDTH / 2, y: POOL_HEIGHT - RAIL + 3 },
    { x: POOL_WIDTH - RAIL, y: POOL_HEIGHT - RAIL },
  ];
}

export function createPoolState(): PoolState {
  const balls: PoolBall[] = [
    { number: 0, x: POOL_WIDTH * 0.25, y: POOL_HEIGHT / 2, vx: 0, vy: 0, radius: BALL_RADIUS, pocketed: false },
  ];

  // Classic 15-ball triangle rack with 8-ball in center
  const rackX = POOL_WIDTH * 0.72;
  const rackY = POOL_HEIGHT / 2;
  const dx = BALL_RADIUS * Math.sqrt(3) + 0.5;
  const dy = BALL_RADIUS * 2 + 0.6;
  const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
  let idx = 0;

  for (let row = 0; row < 5; row += 1) {
    const startY = rackY - (row * dy) / 2;
    for (let col = 0; col <= row; col += 1) {
      balls.push({
        number: order[idx++],
        x: rackX + row * dx,
        y: startY + col * dy,
        vx: 0,
        vy: 0,
        radius: BALL_RADIUS,
        pocketed: false,
      });
    }
  }

  return {
    width: POOL_WIDTH,
    height: POOL_HEIGHT,
    balls,
    turn: 0,
    groups: [null, null],
    ballInHand: false,
    phase: 'aiming',
    winner: null,
    lastMessage: 'Player 1 — drag back from the cue ball to break!',
  };
}

export function placeCueBall(state: PoolState, x: number, y: number): PoolState {
  if (!state.ballInHand || state.phase !== 'aiming') return state;
  const cx = Math.max(RAIL + BALL_RADIUS + 2, Math.min(POOL_WIDTH - RAIL - BALL_RADIUS - 2, x));
  const cy = Math.max(RAIL + BALL_RADIUS + 2, Math.min(POOL_HEIGHT - RAIL - BALL_RADIUS - 2, y));
  const blocked = state.balls.some(
    (b) => b.number !== 0 && !b.pocketed && Math.hypot(b.x - cx, b.y - cy) < BALL_RADIUS * 2.1,
  );
  if (blocked) return state;

  return {
    ...state,
    balls: state.balls.map((b) =>
      b.number === 0 ? { ...b, x: cx, y: cy, vx: 0, vy: 0, pocketed: false } : b,
    ),
  };
}

export function shootPoolCue(state: PoolState, angleRad: number, power: number): PoolState {
  if (state.phase !== 'aiming') return state;
  const speed = 220 + Math.max(0.08, Math.min(1, power)) * 980;
  return {
    ...state,
    phase: 'moving',
    ballInHand: false,
    balls: state.balls.map((b) =>
      b.number === 0
        ? { ...b, vx: Math.cos(angleRad) * speed, vy: Math.sin(angleRad) * speed }
        : b,
    ),
  };
}

function getGroupOfBall(ballNum: number): PoolGroup | null {
  if (ballNum >= 1 && ballNum <= 7) return 'solids';
  if (ballNum >= 9 && ballNum <= 15) return 'stripes';
  return null;
}

export function stepPoolPhysics(
  state: PoolState,
  dt: number,
  tracker: { pocketed: number[]; firstHit: number | null },
): PoolState {
  if (state.phase !== 'moving') return state;
  const balls = state.balls.map((b) => ({ ...b }));
  const pockets = getPoolPockets();
  const damping = Math.pow(0.28, dt);

  for (const b of balls) {
    if (b.pocketed) continue;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.vx *= damping;
    b.vy *= damping;
    if (Math.hypot(b.vx, b.vy) < 7) {
      b.vx = 0;
      b.vy = 0;
    }

    // Pocket check first so corner balls sink cleanly
    let sunk = false;
    for (const p of pockets) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < POCKET_RADIUS) {
        b.pocketed = true;
        b.vx = 0;
        b.vy = 0;
        tracker.pocketed.push(b.number);
        sunk = true;
        break;
      }
    }
    if (sunk) continue;

    // Cushion restitution
    if (b.x - b.radius < RAIL) {
      b.x = RAIL + b.radius;
      b.vx = Math.abs(b.vx) * 0.82;
    } else if (b.x + b.radius > POOL_WIDTH - RAIL) {
      b.x = POOL_WIDTH - RAIL - b.radius;
      b.vx = -Math.abs(b.vx) * 0.82;
    }
    if (b.y - b.radius < RAIL) {
      b.y = RAIL + b.radius;
      b.vy = Math.abs(b.vy) * 0.82;
    } else if (b.y + b.radius > POOL_HEIGHT - RAIL) {
      b.y = POOL_HEIGHT - RAIL - b.radius;
      b.vy = -Math.abs(b.vy) * 0.82;
    }
  }

  // Elastic ball-to-ball collisions
  for (let i = 0; i < balls.length; i += 1) {
    for (let j = i + 1; j < balls.length; j += 1) {
      const a = balls[i];
      const b = balls[j];
      if (a.pocketed || b.pocketed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist > 0 && dist < minDist) {
        if (tracker.firstHit === null && (a.number === 0 || b.number === 0)) {
          tracker.firstHit = a.number === 0 ? b.number : a.number;
        }
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal < 0) {
          const impulse = -(1 + 0.94) * velAlongNormal * 0.5;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;
        }
      }
    }
  }

  const stillMoving = balls.some((b) => !b.pocketed && (b.vx !== 0 || b.vy !== 0));
  if (stillMoving) {
    return { ...state, balls };
  }

  const scratched = tracker.pocketed.includes(0);
  const sunkEight = tracker.pocketed.includes(8);
  const groups: [PoolGroup | null, PoolGroup | null] = [...state.groups];
  const opp: 0 | 1 = state.turn === 0 ? 1 : 0;

  // Assign solids/stripes on first legal non-8 ball pocket
  if (groups[0] === null && !scratched) {
    const firstObj = tracker.pocketed.find((n) => n !== 0 && n !== 8);
    if (firstObj !== undefined) {
      const grp = getGroupOfBall(firstObj);
      if (grp) {
        groups[state.turn] = grp;
        groups[opp] = grp === 'solids' ? 'stripes' : 'solids';
      }
    }
  }

  const myGroup = groups[state.turn];
  const remainingMine = myGroup
    ? balls.filter((b) => !b.pocketed && getGroupOfBall(b.number) === myGroup).length
    : 7;

  // 8-ball ending rules
  if (sunkEight) {
    const wonLegally = myGroup !== null && remainingMine === 0 && !scratched;
    const winner = wonLegally ? state.turn : opp;
    return {
      ...state,
      balls,
      groups,
      phase: 'finished',
      winner,
      lastMessage: wonLegally
        ? `Player ${state.turn + 1} legally pockets the 8-ball and wins!`
        : `Foul on the 8-ball! Player ${winner + 1} wins the rack.`,
    };
  }

  const firstHitGroup = tracker.firstHit !== null ? getGroupOfBall(tracker.firstHit) : null;
  const wrongFirstHit =
    myGroup !== null &&
    tracker.firstHit !== null &&
    ((remainingMine > 0 && firstHitGroup !== myGroup) ||
      (remainingMine === 0 && tracker.firstHit !== 8));
  const foul = scratched || tracker.firstHit === null || wrongFirstHit;

  const pocketedMine = tracker.pocketed.some((n) => {
    const grp = getGroupOfBall(n);
    return grp !== null && (myGroup === null || grp === myGroup);
  });

  const keepTurn = !foul && pocketedMine;
  const nextTurn: 0 | 1 = keepTurn ? state.turn : opp;

  if (scratched) {
    const cue = balls.find((b) => b.number === 0);
    if (cue) {
      cue.pocketed = false;
      cue.vx = 0;
      cue.vy = 0;
      cue.x = POOL_WIDTH * 0.25;
      cue.y = POOL_HEIGHT / 2;
    }
  }

  return {
    ...state,
    balls,
    groups,
    turn: nextTurn,
    ballInHand: foul,
    phase: 'aiming',
    lastMessage: foul
      ? `Foul (${scratched ? 'scratch' : wrongFirstHit ? 'wrong ball first' : 'no contact'})! Player ${nextTurn + 1} gets ball-in-hand.`
      : keepTurn
        ? `Nice shot! Player ${state.turn + 1} shoots again.`
        : `Player ${nextTurn + 1}'s turn (${groups[nextTurn] ?? 'open table'}).`,
  };
}

export interface PoolBotShot {
  angleRad: number;
  power: number;
  cuePlace?: { x: number; y: number };
}

function isPoolSegmentBlocked(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  blockers: PoolBall[],
  clearance: number,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1) return false;
  for (const b of blockers) {
    const t = ((b.x - ax) * dx + (b.y - ay) * dy) / lenSq;
    if (t <= 0.08 || t >= 0.92) continue;
    const px = ax + dx * t;
    const py = ay + dy * t;
    if (Math.hypot(b.x - px, b.y - py) < b.radius + clearance) {
      return true;
    }
  }
  return false;
}

export function pickPoolBotShot(
  state: PoolState,
  rng: () => number = Math.random,
): PoolBotShot {
  const cue = state.balls.find((b) => b.number === 0);
  if (!cue) return { angleRad: 0, power: 0.7 };

  const active = state.balls.filter((b) => !b.pocketed && b.number !== 0);
  const myGroup = state.groups[state.turn];
  const myBalls = myGroup
    ? active.filter((b) => getGroupOfBall(b.number) === myGroup)
    : active.filter((b) => b.number !== 8);
  const targets = myBalls.length > 0 ? myBalls : active.filter((b) => b.number === 8);
  const poolTargets = targets.length > 0 ? targets : active;
  const pockets = getPoolPockets();

  // If ball-in-hand, pick a clean spot aligned behind a legal ball toward a pocket
  let cueX = cue.x;
  let cueY = cue.y;
  let cuePlace: { x: number; y: number } | undefined;

  if (state.ballInHand && poolTargets.length > 0) {
    for (const target of poolTargets) {
      const nearestPocket = pockets
        .slice()
        .sort(
          (a, b) =>
            Math.hypot(a.x - target.x, a.y - target.y) -
            Math.hypot(b.x - target.x, b.y - target.y),
        )[0];
      const dx = nearestPocket.x - target.x;
      const dy = nearestPocket.y - target.y;
      const dist = Math.hypot(dx, dy) || 1;
      const candidateX = Math.max(
        RAIL + BALL_RADIUS + 8,
        Math.min(POOL_WIDTH - RAIL - BALL_RADIUS - 8, target.x - (dx / dist) * 115),
      );
      const candidateY = Math.max(
        RAIL + BALL_RADIUS + 8,
        Math.min(POOL_HEIGHT - RAIL - BALL_RADIUS - 8, target.y - (dy / dist) * 115),
      );
      const blocked = active.some(
        (b) => Math.hypot(b.x - candidateX, b.y - candidateY) < BALL_RADIUS * 2.5,
      );
      if (!blocked) {
        cueX = candidateX;
        cueY = candidateY;
        cuePlace = { x: candidateX, y: candidateY };
        break;
      }
    }
  }

  let bestScore = -Infinity;
  let bestShot: { angleRad: number; power: number } | null = null;

  for (const target of poolTargets) {
    const others = active.filter((b) => b.number !== target.number);
    for (const pocket of pockets) {
      const pdx = pocket.x - target.x;
      const pdy = pocket.y - target.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 1) continue;
      const ux = pdx / pdist;
      const uy = pdy / pdist;

      const gx = target.x - ux * (BALL_RADIUS * 2);
      const gy = target.y - uy * (BALL_RADIUS * 2);
      const cdx = gx - cueX;
      const cdy = gy - cueY;
      const cdist = Math.hypot(cdx, cdy);
      if (cdist < 8) continue;

      const dot = (cdx / cdist) * ux + (cdy / cdist) * uy;
      if (dot < 0.25) continue;

      let score = dot * 130 - pdist * 0.16 - cdist * 0.12;
      if (isPoolSegmentBlocked(cueX, cueY, gx, gy, others, BALL_RADIUS * 0.9)) score -= 95;
      if (isPoolSegmentBlocked(target.x, target.y, pocket.x, pocket.y, others, BALL_RADIUS * 0.9)) {
        score -= 75;
      }
      if (score > bestScore) {
        bestScore = score;
        bestShot = {
          angleRad: Math.atan2(cdy, cdx),
          power: Math.max(0.45, Math.min(0.95, 0.42 + (cdist + pdist) / 960)),
        };
      }
    }
  }

  if (bestShot) {
    return {
      angleRad: bestShot.angleRad + (rng() - 0.5) * 0.03,
      power: Math.max(0.35, Math.min(0.98, bestShot.power + (rng() - 0.5) * 0.06)),
      cuePlace,
    };
  }

  const fallback = poolTargets[0];
  return {
    angleRad: fallback ? Math.atan2(fallback.y - cueY, fallback.x - cueX) : 0,
    power: 0.72,
    cuePlace,
  };
}
