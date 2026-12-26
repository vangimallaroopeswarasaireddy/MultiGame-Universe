import { AI_BOT_NAMES } from './bots';

export type PrismSuit = 'crimson' | 'sapphire' | 'emerald' | 'amber';
export type PrismCardKind =
  | 'number'
  | 'skip'
  | 'reverse'
  | 'draw2'
  | 'prism_wild'
  | 'prism_draw4';

export interface PrismCard {
  id: string;
  suit: PrismSuit | 'wild';
  kind: PrismCardKind;
  value: number | null; // 0-9 for number cards
}

export interface PrismPlayer {
  id: string;
  name: string;
  isBot: boolean;
  hand: PrismCard[];
}

export interface PrismCardsState {
  players: PrismPlayer[];
  drawPile: PrismCard[];
  discardPile: PrismCard[];
  activeSuit: PrismSuit;
  currentPlayerIndex: number;
  direction: 1 | -1;
  winnerId: string | null;
  statusMessage: string;
  phase: 'playing' | 'finished';
}

export const PRISM_SUITS: readonly PrismSuit[] = [
  'crimson',
  'sapphire',
  'emerald',
  'amber',
];

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createPrismDeck(rng: () => number = Math.random): PrismCard[] {
  const deck: PrismCard[] = [];
  let seq = 1;

  for (const suit of PRISM_SUITS) {
    deck.push({ id: `pc-${seq++}`, suit, kind: 'number', value: 0 });
    for (let n = 1; n <= 9; n += 1) {
      deck.push({ id: `pc-${seq++}`, suit, kind: 'number', value: n });
      deck.push({ id: `pc-${seq++}`, suit, kind: 'number', value: n });
    }
    for (const kind of ['skip', 'reverse', 'draw2'] as const) {
      deck.push({ id: `pc-${seq++}`, suit, kind, value: null });
      deck.push({ id: `pc-${seq++}`, suit, kind, value: null });
    }
  }

  for (let i = 0; i < 4; i += 1) {
    deck.push({ id: `pc-${seq++}`, suit: 'wild', kind: 'prism_wild', value: null });
    deck.push({ id: `pc-${seq++}`, suit: 'wild', kind: 'prism_draw4', value: null });
  }

  return shuffle(deck, rng);
}

function drawCards(
  state: PrismCardsState,
  count: number,
  rng: () => number,
): { drawn: PrismCard[]; drawPile: PrismCard[]; discardPile: PrismCard[] } {
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile];
  const drawn: PrismCard[] = [];

  for (let i = 0; i < count; i += 1) {
    if (drawPile.length === 0) {
      if (discardPile.length <= 1) break;
      const top = discardPile[discardPile.length - 1];
      drawPile = shuffle(discardPile.slice(0, -1), rng);
      discardPile = [top];
    }
    const card = drawPile.pop();
    if (card) drawn.push(card);
  }

  return { drawn, drawPile, discardPile };
}

export function canPlayPrismCard(
  card: PrismCard,
  topCard: PrismCard,
  activeSuit: PrismSuit,
): boolean {
  if (card.suit === 'wild') return true;
  if (card.suit === activeSuit) return true;
  if (card.kind === 'number' && topCard.kind === 'number' && card.value === topCard.value) {
    return true;
  }
  if (card.kind !== 'number' && card.kind === topCard.kind) return true;
  return false;
}

export function createPrismGameState(
  playerNames: string[] = ['You', AI_BOT_NAMES[0], AI_BOT_NAMES[1], AI_BOT_NAMES[2]],
  rng: () => number = Math.random,
): PrismCardsState {
  const deck = createPrismDeck(rng);
  const count = Math.max(2, Math.min(4, playerNames.length));
  const players: PrismPlayer[] = playerNames.slice(0, count).map((name, i) => ({
    id: `p-${i}`,
    name,
    isBot: i !== 0,
    hand: deck.splice(deck.length - 7, 7),
  }));

  // Flip a non-wild starting card
  let startIdx = deck.length - 1;
  while (startIdx >= 0 && deck[startIdx].suit === 'wild') startIdx -= 1;
  const startCard = deck.splice(startIdx >= 0 ? startIdx : deck.length - 1, 1)[0];
  const activeSuit: PrismSuit =
    startCard.suit === 'wild' ? 'crimson' : startCard.suit;

  return {
    players,
    drawPile: deck,
    discardPile: [startCard],
    activeSuit,
    currentPlayerIndex: 0,
    direction: 1,
    winnerId: null,
    statusMessage: `Game started! Match ${activeSuit.toUpperCase()} or ${startCard.kind === 'number' ? startCard.value : startCard.kind}.`,
    phase: 'playing',
  };
}

function advanceIndex(idx: number, direction: 1 | -1, total: number, steps = 1): number {
  return (idx + direction * steps + total * 4) % total;
}

export function playPrismCard(
  state: PrismCardsState,
  playerId: string,
  cardId: string,
  chosenSuit?: PrismSuit,
  rng: () => number = Math.random,
): PrismCardsState {
  if (state.phase !== 'playing') return state;
  const actor = state.players[state.currentPlayerIndex];
  if (!actor || actor.id !== playerId) return state;

  const cardIdx = actor.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return state;
  const card = actor.hand[cardIdx];
  const top = state.discardPile[state.discardPile.length - 1];
  if (!canPlayPrismCard(card, top, state.activeSuit)) return state;

  const players = state.players.map((p, i) =>
    i === state.currentPlayerIndex
      ? { ...p, hand: p.hand.filter((c) => c.id !== cardId) }
      : { ...p, hand: [...p.hand] },
  );
  let drawPile = [...state.drawPile];
  let discardPile = [...state.discardPile, card];
  let direction = state.direction;
  const activeSuit: PrismSuit =
    card.suit === 'wild' ? (chosenSuit ?? 'sapphire') : card.suit;
  let statusMessage = `${actor.name} played ${card.suit === 'wild' ? `${card.kind} (${activeSuit})` : `${card.suit} ${card.kind === 'number' ? card.value : card.kind}`}.`;

  // Check win
  if (players[state.currentPlayerIndex].hand.length === 0) {
    return {
      ...state,
      players,
      drawPile,
      discardPile,
      activeSuit,
      winnerId: actor.id,
      phase: 'finished',
      statusMessage: `${actor.name} sheds the last card and wins Prism Cards!`,
    };
  }

  let steps = 1;
  if (card.kind === 'reverse') {
    if (players.length === 2) {
      steps = 2;
    } else {
      direction = (direction * -1) as 1 | -1;
    }
    statusMessage += ' Turn order reversed!';
  } else if (card.kind === 'skip') {
    steps = 2;
    statusMessage += ' Next player skipped!';
  } else if (card.kind === 'draw2' || card.kind === 'prism_draw4') {
    const targetIdx = advanceIndex(state.currentPlayerIndex, direction, players.length, 1);
    const amount = card.kind === 'draw2' ? 2 : 4;
    const drew = drawCards({ ...state, drawPile, discardPile }, amount, rng);
    drawPile = drew.drawPile;
    discardPile = drew.discardPile;
    players[targetIdx] = {
      ...players[targetIdx],
      hand: [...players[targetIdx].hand, ...drew.drawn],
    };
    steps = 2;
    statusMessage += ` ${players[targetIdx].name} draws +${amount}!`;
  }

  const nextIdx = advanceIndex(state.currentPlayerIndex, direction, players.length, steps);
  return {
    ...state,
    players,
    drawPile,
    discardPile,
    activeSuit,
    currentPlayerIndex: nextIdx,
    direction,
    statusMessage,
  };
}

export function drawPrismCardAndPass(
  state: PrismCardsState,
  playerId: string,
  rng: () => number = Math.random,
): PrismCardsState {
  if (state.phase !== 'playing') return state;
  const actor = state.players[state.currentPlayerIndex];
  if (!actor || actor.id !== playerId) return state;

  const drew = drawCards(state, 1, rng);
  const players = state.players.map((p, i) =>
    i === state.currentPlayerIndex
      ? { ...p, hand: [...p.hand, ...drew.drawn] }
      : { ...p, hand: [...p.hand] },
  );
  const nextIdx = advanceIndex(state.currentPlayerIndex, state.direction, players.length, 1);

  return {
    ...state,
    players,
    drawPile: drew.drawPile,
    discardPile: drew.discardPile,
    currentPlayerIndex: nextIdx,
    statusMessage: `${actor.name} drew a card.`,
  };
}

export function pickPrismBotAction(
  state: PrismCardsState,
): { type: 'play'; cardId: string; chosenSuit?: PrismSuit } | { type: 'draw' } {
  const actor = state.players[state.currentPlayerIndex];
  const top = state.discardPile[state.discardPile.length - 1];
  const playable = actor.hand.filter((c) => canPlayPrismCard(c, top, state.activeSuit));

  if (playable.length === 0) return { type: 'draw' };

  // Prefer action cards / matching suit cards over wilds
  const sorted = [...playable].sort((a, b) => {
    const score = (c: PrismCard) =>
      c.kind === 'draw2' || c.kind === 'skip' || c.kind === 'reverse'
        ? 3
        : c.suit !== 'wild'
          ? 2
          : 1;
    return score(b) - score(a);
  });

  const pick = sorted[0];
  if (pick.suit === 'wild') {
    const counts = new Map<PrismSuit, number>();
    for (const s of PRISM_SUITS) counts.set(s, 0);
    for (const c of actor.hand) {
      if (c.suit !== 'wild') counts.set(c.suit, (counts.get(c.suit) ?? 0) + 1);
    }
    const bestSuit = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    return { type: 'play', cardId: pick.id, chosenSuit: bestSuit };
  }

  return { type: 'play', cardId: pick.id };
}

/**
 * Filters opponent hands so hidden cards are never leaked to another viewer.
 */
export function serializePrismStateForViewer(
  state: PrismCardsState,
  viewerId: string,
) {
  return {
    activeSuit: state.activeSuit,
    direction: state.direction,
    currentPlayerIndex: state.currentPlayerIndex,
    topCard: state.discardPile[state.discardPile.length - 1],
    drawPileCount: state.drawPile.length,
    phase: state.phase,
    winnerId: state.winnerId,
    statusMessage: state.statusMessage,
    players: state.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      cardCount: p.hand.length,
      hand: p.id === viewerId ? p.hand : undefined,
    })),
  };
}
