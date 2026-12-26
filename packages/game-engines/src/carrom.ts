export type CarromDiscKind = 'white' | 'black' | 'queen' | 'striker';

export interface CarromDisc {
  id: string;
  kind: CarromDiscKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pocketed: boolean;
}

export interface CarromState {
  boardSize: number; // logical 600x600 square
  pocketRadius: number;
  discs: CarromDisc[];
  turn: 0 | 1; // 0 = white coins (bottom baseline), 1 = black coins (top baseline)
  scores: [number, number];
  queenStatus: 'on_board' | 'pending_cover_0' | 'pending_cover_1' | 'covered_0' | 'covered_1';
  strikerX: number; // 115..485
  phase: 'aiming' | 'moving' | 'finished';
  winner: 0 | 1 | 'draw' | null;
  lastMessage: string;
}

export const CARROM_BOARD_SIZE = 600;
const POCKET_RADIUS = 26;
const COIN_RADIUS = 13;
const STRIKER_RADIUS = 17;
const WALL_MARGIN = 22;

export function getCarromPockets() {
  return [
    { x: WALL_MARGIN + 10, y: WALL_MARGIN + 10 },
    { x: CARROM_BOARD_SIZE - WALL_MARGIN - 10, y: WALL_MARGIN + 10 },
    { x: WALL_MARGIN + 10, y: CARROM_BOARD_SIZE - WALL_MARGIN - 10 },
    { x: CARROM_BOARD_SIZE - WALL_MARGIN - 10, y: CARROM_BOARD_SIZE - WALL_MARGIN - 10 },
  ];
}

export function getBaselineY(player: 0 | 1): number {
  return player === 0 ? CARROM_BOARD_SIZE - 102 : 102;
}

export function createCarromState(): CarromState {
  const c = CARROM_BOARD_SIZE / 2;
  const discs: CarromDisc[] = [
    { id: 'queen', kind: 'queen', x: c, y: c, vx: 0, vy: 0, radius: COIN_RADIUS, pocketed: false },
  ];

  // Inner ring (6 alternating coins)
  const r1 = COIN_RADIUS * 2.18;
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    discs.push({
      id: `inner-${i}`,
      kind: i % 2 === 0 ? 'white' : 'black',
      x: c + Math.cos(a) * r1,
      y: c + Math.sin(a) * r1,
      vx: 0,
      vy: 0,
      radius: COIN_RADIUS,
      pocketed: false,
    });
  }

  // Outer ring (12 alternating coins: 6 white, 6 black -> 9 total each!)
  const r2 = COIN_RADIUS * 4.25;
  for (let i = 0; i < 12; i += 1) {
    const a = (i * Math.PI) / 6;
    discs.push({
      id: `outer-${i}`,
      kind: i % 2 === 0 ? 'white' : 'black',
      x: c + Math.cos(a) * r2,
      y: c + Math.sin(a) * r2,
      vx: 0,
      vy: 0,
      radius: COIN_RADIUS,
      pocketed: false,
    });
  }

  discs.push({
    id: 'striker',
    kind: 'striker',
    x: c,
    y: getBaselineY(0),
    vx: 0,
    vy: 0,
    radius: STRIKER_RADIUS,
    pocketed: false,
  });

  return {
    boardSize: CARROM_BOARD_SIZE,
    pocketRadius: POCKET_RADIUS,
    discs,
    turn: 0,
    scores: [0, 0],
    queenStatus: 'on_board',
    strikerX: c,
    phase: 'aiming',
    winner: null,
    lastMessage: 'Player 1 (White) — position striker & drag to shoot!',
  };
}

export function positionCarromStriker(state: CarromState, x: number): CarromState {
  if (state.phase !== 'aiming') return state;
  const clamped = Math.max(115, Math.min(CARROM_BOARD_SIZE - 115, x));
  return {
    ...state,
    strikerX: clamped,
    discs: state.discs.map((d) =>
      d.kind === 'striker' ? { ...d, x: clamped, y: getBaselineY(state.turn) } : d,
    ),
  };
}

export function launchCarromShot(
  state: CarromState,
  angleRad: number,
  power: number, // 0..1
): CarromState {
  if (state.phase !== 'aiming') return state;
  const speed = 220 + Math.max(0.08, Math.min(1, power)) * 900;
  return {
    ...state,
    phase: 'moving',
    discs: state.discs.map((d) =>
      d.kind === 'striker'
        ? {
            ...d,
            x: state.strikerX,
            y: getBaselineY(state.turn),
            vx: Math.cos(angleRad) * speed,
            vy: Math.sin(angleRad) * speed,
            pocketed: false,
          }
        : d,
    ),
  };
}

function respawnCenterCoin(discs: CarromDisc[], kind: 'white' | 'black' | 'queen'): void {
  const target = discs.find((d) => d.kind === kind && d.pocketed);
  if (!target) return;
  target.pocketed = false;
  target.vx = 0;
  target.vy = 0;
  target.x = CARROM_BOARD_SIZE / 2 + (Math.random() - 0.5) * 14;
  target.y = CARROM_BOARD_SIZE / 2 + (Math.random() - 0.5) * 14;
}

export function stepCarromPhysics(
  state: CarromState,
  dt: number,
  pocketedThisShot: CarromDiscKind[],
): CarromState {
  if (state.phase !== 'moving') return state;
  const discs = state.discs.map((d) => ({ ...d }));
  const pockets = getCarromPockets();
  const minWall = WALL_MARGIN;
  const maxWall = CARROM_BOARD_SIZE - WALL_MARGIN;
  const damping = Math.pow(0.24, dt);

  for (const d of discs) {
    if (d.pocketed) continue;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.vx *= damping;
    d.vy *= damping;

    if (Math.hypot(d.vx, d.vy) < 8) {
      d.vx = 0;
      d.vy = 0;
    }

    // Wall bounces
    if (d.x - d.radius < minWall) {
      d.x = minWall + d.radius;
      d.vx = Math.abs(d.vx) * 0.78;
    } else if (d.x + d.radius > maxWall) {
      d.x = maxWall - d.radius;
      d.vx = -Math.abs(d.vx) * 0.78;
    }
    if (d.y - d.radius < minWall) {
      d.y = minWall + d.radius;
      d.vy = Math.abs(d.vy) * 0.78;
    } else if (d.y + d.radius > maxWall) {
      d.y = maxWall - d.radius;
      d.vy = -Math.abs(d.vy) * 0.78;
    }

    // Pocket check
    for (const p of pockets) {
      if (Math.hypot(d.x - p.x, d.y - p.y) < POCKET_RADIUS) {
        d.pocketed = true;
        d.vx = 0;
        d.vy = 0;
        pocketedThisShot.push(d.kind);
        break;
      }
    }
  }

  // Elastic disc-to-disc collisions
  for (let i = 0; i < discs.length; i += 1) {
    for (let j = i + 1; j < discs.length; j += 1) {
      const a = discs[i];
      const b = discs[j];
      if (a.pocketed || b.pocketed) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = a.radius + b.radius;
      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const relNormal = rvx * nx + rvy * ny;
        if (relNormal < 0) {
          const massA = a.kind === 'striker' ? 2.2 : 1;
          const massB = b.kind === 'striker' ? 2.2 : 1;
          const impulse = (-(1 + 0.88) * relNormal) / (1 / massA + 1 / massB);
          a.vx -= (impulse * nx) / massA;
          a.vy -= (impulse * ny) / massA;
          b.vx += (impulse * nx) / massB;
          b.vy += (impulse * ny) / massB;
        }
      }
    }
  }

  const stillMoving = discs.some((d) => !d.pocketed && (d.vx !== 0 || d.vy !== 0));
  if (stillMoving) {
    return { ...state, discs };
  }

  // Resolve turn rules after shot settles
  const myKind: 'white' | 'black' = state.turn === 0 ? 'white' : 'black';
  const strikerFoul = pocketedThisShot.includes('striker');
  const pocketedMine = pocketedThisShot.filter((k) => k === myKind).length;
  const pocketedQueen = pocketedThisShot.includes('queen');
  let queenStatus = state.queenStatus;
  let lastMessage = '';

  if (strikerFoul) {
    respawnCenterCoin(discs, myKind);
    if (pocketedQueen || queenStatus === `pending_cover_${state.turn}`) {
      respawnCenterCoin(discs, 'queen');
      queenStatus = 'on_board';
    }
    lastMessage = `Foul! Striker pocketed — penalty coin returned to center.`;
  } else {
    if (pocketedQueen && pocketedMine > 0) {
      queenStatus = state.turn === 0 ? 'covered_0' : 'covered_1';
      lastMessage = `Queen pocketed and covered! +3 bonus points.`;
    } else if (pocketedQueen) {
      queenStatus = state.turn === 0 ? 'pending_cover_0' : 'pending_cover_1';
      lastMessage = `Queen pocketed! Cover it on your next shot.`;
    } else if (queenStatus === `pending_cover_${state.turn}`) {
      if (pocketedMine > 0) {
        queenStatus = state.turn === 0 ? 'covered_0' : 'covered_1';
        lastMessage = `Queen covered successfully!`;
      } else {
        respawnCenterCoin(discs, 'queen');
        queenStatus = 'on_board';
        lastMessage = `Queen not covered — returned to center.`;
      }
    } else if (pocketedMine > 0) {
      lastMessage = `Nice shot! Pocketed ${pocketedMine} ${myKind} coin(s). Shoot again!`;
    } else {
      lastMessage = `Turn passes to Player ${state.turn === 0 ? '2 (Black)' : '1 (White)'}.`;
    }
  }

  const whiteRemaining = discs.filter((d) => d.kind === 'white' && !d.pocketed).length;
  const blackRemaining = discs.filter((d) => d.kind === 'black' && !d.pocketed).length;
  const scores: [number, number] = [
    9 - whiteRemaining + (queenStatus === 'covered_0' ? 3 : 0),
    9 - blackRemaining + (queenStatus === 'covered_1' ? 3 : 0),
  ];

  const finished = whiteRemaining === 0 || blackRemaining === 0;
  const keepTurn = !strikerFoul && (pocketedMine > 0 || pocketedQueen) && !finished;
  const nextTurn: 0 | 1 = keepTurn ? state.turn : state.turn === 0 ? 1 : 0;

  // Reset striker
  const striker = discs.find((d) => d.kind === 'striker');
  if (striker) {
    striker.pocketed = false;
    striker.vx = 0;
    striker.vy = 0;
    striker.x = CARROM_BOARD_SIZE / 2;
    striker.y = getBaselineY(nextTurn);
  }

  return {
    ...state,
    discs,
    turn: nextTurn,
    scores,
    queenStatus,
    strikerX: CARROM_BOARD_SIZE / 2,
    phase: finished ? 'finished' : 'aiming',
    winner: finished
      ? scores[0] > scores[1]
        ? 0
        : scores[1] > scores[0]
          ? 1
          : 'draw'
      : null,
    lastMessage: finished
      ? scores[0] === scores[1]
        ? 'Carrom match ends in a draw!'
        : `Player ${scores[0] > scores[1] ? '1 (White)' : '2 (Black)'} wins (${scores[0]}–${scores[1]})!`
      : lastMessage,
  };
}

export interface CarromBotShot {
  strikerX: number;
  angleRad: number;
  power: number;
}

function isSegmentBlocked(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  blockers: CarromDisc[],
  clearance: number,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1) return false;
  for (const d of blockers) {
    const t = ((d.x - ax) * dx + (d.y - ay) * dy) / lenSq;
    if (t <= 0.08 || t >= 0.92) continue;
    const px = ax + dx * t;
    const py = ay + dy * t;
    if (Math.hypot(d.x - px, d.y - py) < d.radius + clearance) {
      return true;
    }
  }
  return false;
}

export function pickCarromBotShot(
  state: CarromState,
  rng: () => number = Math.random,
): CarromBotShot {
  const myKind: 'white' | 'black' = state.turn === 0 ? 'white' : 'black';
  const sy = getBaselineY(state.turn);
  const pockets = getCarromPockets();
  const active = state.discs.filter((d) => !d.pocketed && d.kind !== 'striker');
  const preferQueen = state.queenStatus === `pending_cover_${state.turn}`;
  const candidates = active.filter(
    (d) =>
      d.kind === myKind ||
      (d.kind === 'queen' && (state.queenStatus === 'on_board' || preferQueen)),
  );
  const targets = candidates.length > 0 ? candidates : active;

  let bestScore = -Infinity;
  let bestShot: CarromBotShot | null = null;

  for (const target of targets) {
    const others = active.filter((d) => d.id !== target.id);
    for (const pocket of pockets) {
      const pdx = pocket.x - target.x;
      const pdy = pocket.y - target.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist < 1) continue;
      const ux = pdx / pdist;
      const uy = pdy / pdist;

      const gx = target.x - ux * (COIN_RADIUS + STRIKER_RADIUS);
      const gy = target.y - uy * (COIN_RADIUS + STRIKER_RADIUS);

      for (let sx = 130; sx <= CARROM_BOARD_SIZE - 130; sx += 34) {
        const sdx = gx - sx;
        const sdy = gy - sy;
        const sdist = Math.hypot(sdx, sdy);
        if (sdist < 24) continue;
        const dot = (sdx / sdist) * ux + (sdy / sdist) * uy;
        if (dot < 0.32) continue;

        let score = dot * 120 - pdist * 0.22 - sdist * 0.14;
        if (target.kind === 'queen' && preferQueen) score += 24;
        if (isSegmentBlocked(sx, sy, gx, gy, others, STRIKER_RADIUS * 0.85)) score -= 85;
        if (isSegmentBlocked(target.x, target.y, pocket.x, pocket.y, others, COIN_RADIUS * 0.85)) {
          score -= 70;
        }
        // Keep away from own baseline fouls
        const angleRad = Math.atan2(sdy, sdx);
        const power = Math.max(0.42, Math.min(0.95, 0.38 + (sdist + pdist) / 860));
        if (score > bestScore) {
          bestScore = score;
          bestShot = { strikerX: sx, angleRad, power };
        }
      }
    }
  }

  if (bestShot) {
    return {
      strikerX: bestShot.strikerX,
      angleRad: bestShot.angleRad + (rng() - 0.5) * 0.035,
      power: Math.max(0.35, Math.min(0.98, bestShot.power + (rng() - 0.5) * 0.06)),
    };
  }

  const fallback = targets[0];
  if (!fallback) {
    return { strikerX: CARROM_BOARD_SIZE / 2, angleRad: state.turn === 0 ? -Math.PI / 2 : Math.PI / 2, power: 0.6 };
  }
  const sx = CARROM_BOARD_SIZE / 2;
  return {
    strikerX: sx,
    angleRad: Math.atan2(fallback.y - sy, fallback.x - sx),
    power: 0.72,
  };
}
