import { AI_BOT_NAMES } from './bots';

export type LudoColor = 'red' | 'blue' | 'green' | 'yellow';

export interface LudoPlayer {
  index: number;
  name: string;
  color: LudoColor;
  isBot: boolean;
  /** Progress per token: -1 = yard, 0..50 = outer track steps from start, 51..55 = home column, 56 = finished */
  tokens: [number, number, number, number];
}

export interface LudoState {
  players: LudoPlayer[];
  currentPlayerIndex: number;
  dice: number | null;
  consecutiveSixes: number;
  awaitingMove: boolean;
  winnerIndex: number | null;
  phase: 'playing' | 'finished';
  message: string;
}

export const LUDO_START_OFFSETS: readonly number[] = [0, 13, 26, 39];
export const LUDO_SAFE_SQUARES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
const LUDO_COLORS: readonly LudoColor[] = ['red', 'blue', 'green', 'yellow'];

export function getLudoTrackSquare(playerIndex: number, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO_START_OFFSETS[playerIndex] + progress) % 52;
}

export function createLudoState(
  playerCount = 4,
  humanSeats = 1,
): LudoState {
  const count = Math.max(2, Math.min(4, playerCount));
  const names = [AI_BOT_NAMES[3], AI_BOT_NAMES[0], AI_BOT_NAMES[1], AI_BOT_NAMES[2]];
  const players: LudoPlayer[] = Array.from({ length: count }, (_, i) => ({
    index: i,
    name: i < humanSeats ? (i === 0 ? 'Player 1' : `Player ${i + 1}`) : names[i],
    color: LUDO_COLORS[i],
    isBot: i >= humanSeats,
    tokens: [-1, -1, -1, -1],
  }));

  return {
    players,
    currentPlayerIndex: 0,
    dice: null,
    consecutiveSixes: 0,
    awaitingMove: false,
    winnerIndex: null,
    phase: 'playing',
    message: `${players[0].name} (${players[0].color}) — roll the die!`,
  };
}

export function getLegalLudoTokens(player: LudoPlayer, dice: number): number[] {
  const legal: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const p = player.tokens[i];
    if (p === 56) continue;
    if (p === -1) {
      if (dice === 6) legal.push(i);
    } else if (p + dice <= 56) {
      legal.push(i);
    }
  }
  return legal;
}

export function rollLudoDie(
  state: LudoState,
  rng: () => number = Math.random,
): LudoState {
  if (state.phase !== 'playing' || state.awaitingMove) return state;
  const dice = Math.floor(rng() * 6) + 1;
  const player = state.players[state.currentPlayerIndex];
  const consecutiveSixes = dice === 6 ? state.consecutiveSixes + 1 : 0;

  if (consecutiveSixes >= 3) {
    const nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
    return {
      ...state,
      dice,
      consecutiveSixes: 0,
      awaitingMove: false,
      currentPlayerIndex: nextIdx,
      message: `${player.name} rolled three 6s — turn forfeited! ${state.players[nextIdx].name}'s turn.`,
    };
  }

  const legal = getLegalLudoTokens(player, dice);
  if (legal.length === 0) {
    const nextIdx = (state.currentPlayerIndex + 1) % state.players.length;
    return {
      ...state,
      dice,
      consecutiveSixes: 0,
      awaitingMove: false,
      currentPlayerIndex: nextIdx,
      message: `${player.name} rolled ${dice} — no legal moves. ${state.players[nextIdx].name}'s turn.`,
    };
  }

  return {
    ...state,
    dice,
    consecutiveSixes,
    awaitingMove: true,
    message: `${player.name} rolled ${dice}! Choose a highlighted token.`,
  };
}

export function moveLudoToken(state: LudoState, tokenIndex: number): LudoState {
  if (state.phase !== 'playing' || !state.awaitingMove || state.dice === null) {
    return state;
  }

  const player = state.players[state.currentPlayerIndex];
  const legal = getLegalLudoTokens(player, state.dice);
  if (!legal.includes(tokenIndex)) return state;

  const players: LudoPlayer[] = state.players.map((p) => ({
    ...p,
    tokens: [...p.tokens] as [number, number, number, number],
  }));
  const active = players[state.currentPlayerIndex];
  const prev = active.tokens[tokenIndex];
  const next = prev === -1 ? 0 : prev + state.dice;
  active.tokens[tokenIndex] = next;

  let capturedText = '';
  let extraTurn = state.dice === 6 || next === 56;

  // Check capture on outer track non-safe squares
  const landingSquare = getLudoTrackSquare(active.index, next);
  if (landingSquare !== null && !LUDO_SAFE_SQUARES.has(landingSquare)) {
    for (const opp of players) {
      if (opp.index === active.index) continue;
      for (let ti = 0; ti < 4; ti += 1) {
        if (getLudoTrackSquare(opp.index, opp.tokens[ti]) === landingSquare) {
          opp.tokens[ti] = -1;
          extraTurn = true;
          capturedText = ` Captured ${opp.name}'s token!`;
        }
      }
    }
  }

  if (active.tokens.every((t) => t === 56)) {
    return {
      ...state,
      players,
      awaitingMove: false,
      winnerIndex: active.index,
      phase: 'finished',
      message: `${active.name} (${active.color}) brings all 4 tokens home and wins!`,
    };
  }

  const nextPlayerIndex = extraTurn
    ? state.currentPlayerIndex
    : (state.currentPlayerIndex + 1) % players.length;

  return {
    ...state,
    players,
    currentPlayerIndex: nextPlayerIndex,
    awaitingMove: false,
    consecutiveSixes: extraTurn && state.dice === 6 ? state.consecutiveSixes : 0,
    message: `${active.name} moved token #${tokenIndex + 1}.${capturedText} ${
      extraTurn ? 'Bonus roll!' : `${players[nextPlayerIndex].name}'s turn.`
    }`,
  };
}

export function pickLudoBotToken(state: LudoState): number {
  const player = state.players[state.currentPlayerIndex];
  const legal = getLegalLudoTokens(player, state.dice ?? 1);
  if (legal.length === 1) return legal[0];

  // Heuristic: prioritize finish > capture > exit yard > advance furthest token
  let best = legal[0];
  let bestScore = -1;

  for (const ti of legal) {
    const prev = player.tokens[ti];
    const next = prev === -1 ? 0 : prev + (state.dice ?? 1);
    let score = next;
    if (next === 56) score += 200;
    if (prev === -1) score += 60;
    const sq = getLudoTrackSquare(player.index, next);
    if (sq !== null && !LUDO_SAFE_SQUARES.has(sq)) {
      const canCapture = state.players.some(
        (opp) =>
          opp.index !== player.index &&
          opp.tokens.some((ot) => getLudoTrackSquare(opp.index, ot) === sq),
      );
      if (canCapture) score += 150;
      if (LUDO_SAFE_SQUARES.has(sq)) score += 25;
    }
    if (score > bestScore) {
      bestScore = score;
      best = ti;
    }
  }

  return best;
}
