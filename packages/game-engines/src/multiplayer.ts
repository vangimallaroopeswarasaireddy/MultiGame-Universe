import {
  ticTacToeEngine,
  type TicTacToeState,
} from './tic-tac-toe';
import {
  applyChessMove,
  createChessState,
  drawChessByAgreement,
  generateLegalChessMoves,
  resignChess,
  type ChessState,
} from './chess';
import {
  createLudoState,
  getLegalLudoTokens,
  moveLudoToken,
  rollLudoDie,
  type LudoState,
} from './ludo';
import {
  createPrismGameState,
  drawPrismCardAndPass,
  playPrismCard,
  serializePrismStateForViewer,
  type PrismCardsState,
  type PrismSuit,
} from './prism-cards';
import {
  QUIZ_QUESTION_BANK,
  type QuizQuestion,
} from './quiz';

export const ONLINE_SUPPORTED_SLUGS = [
  'tic-tac-toe',
  'chess',
  'ludo',
  'prism-cards',
  'quiz',
] as const;

export type OnlineGameSlug = (typeof ONLINE_SUPPORTED_SLUGS)[number];

export interface OnlinePlayerSlot {
  playerId: string;
  seatIndex: number;
  displayName: string;
}

export function isOnlineMultiplayerSupported(slug: string): slug is OnlineGameSlug {
  return (ONLINE_SUPPORTED_SLUGS as readonly string[]).includes(slug);
}

export interface OnlineChessMatchState {
  kind: 'chess';
  players: Array<OnlinePlayerSlot & { color: 'w' | 'b' }>;
  chess: ChessState;
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
  isDraw: boolean;
  drawOfferedBy: string | null;
}

export interface OnlineLudoMatchState {
  kind: 'ludo';
  players: OnlinePlayerSlot[];
  ludo: LudoState;
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
  isDraw: boolean;
}

export interface OnlinePrismMatchState {
  kind: 'prism-cards';
  players: OnlinePlayerSlot[];
  prism: PrismCardsState;
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
  isDraw: boolean;
}

export interface OnlineQuizPlayerAnswer {
  playerId: string;
  selectedIndex: number;
  correct: boolean;
  pointsEarned: number;
}

export interface OnlineQuizMatchState {
  kind: 'quiz';
  players: Array<OnlinePlayerSlot & { score: number; streak: number }>;
  questions: QuizQuestion[];
  currentIndex: number;
  revealed: boolean;
  roundAnswers: OnlineQuizPlayerAnswer[];
  roundStartedAtMs: number;
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
  isDraw: boolean;
}

export type AnyOnlineMatchState =
  | TicTacToeState
  | OnlineChessMatchState
  | OnlineLudoMatchState
  | OnlinePrismMatchState
  | OnlineQuizMatchState;

export interface OnlineActionResult {
  valid: true;
  nextState: AnyOnlineMatchState;
  finished: boolean;
  winnerUserId: string | null;
  isDraw: boolean;
}

export interface OnlineActionError {
  valid: false;
  reason: string;
}

export function createOnlineMatchState(
  slug: OnlineGameSlug,
  slots: OnlinePlayerSlot[],
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
): AnyOnlineMatchState {
  if (slug === 'tic-tac-toe') {
    if (slots.length !== 2) {
      throw new Error('Tic Tac Toe requires exactly 2 players in the room.');
    }
    return ticTacToeEngine.createInitialState({}, slots);
  }

  if (slug === 'chess') {
    if (slots.length !== 2) {
      throw new Error('Chess requires exactly 2 players in the room.');
    }
    return {
      kind: 'chess',
      players: [
        { ...slots[0], color: 'w' },
        { ...slots[1], color: 'b' },
      ],
      chess: createChessState(),
      phase: 'playing',
      winnerPlayerId: null,
      isDraw: false,
      drawOfferedBy: null,
    };
  }

  if (slug === 'ludo') {
    if (slots.length < 2 || slots.length > 4) {
      throw new Error('Ludo requires 2–4 players in the room.');
    }
    const base = createLudoState(slots.length, slots.length);
    const ludo: LudoState = {
      ...base,
      players: base.players.map((p, idx) => ({
        ...p,
        name: slots[idx]?.displayName ?? p.name,
        isBot: false,
      })),
      message: `${slots[0].displayName} (${base.players[0].color}) — roll the die!`,
    };
    return {
      kind: 'ludo',
      players: [...slots],
      ludo,
      phase: 'playing',
      winnerPlayerId: null,
      isDraw: false,
    };
  }

  if (slug === 'prism-cards') {
    if (slots.length < 2 || slots.length > 4) {
      throw new Error('Prism Cards requires 2–4 players in the room.');
    }
    const base = createPrismGameState(
      slots.map((s) => s.displayName),
      rng,
    );
    const prism: PrismCardsState = {
      ...base,
      players: base.players.map((p, idx) => ({
        ...p,
        id: slots[idx].playerId,
        name: slots[idx].displayName,
        isBot: false,
      })),
    };
    return {
      kind: 'prism-cards',
      players: [...slots],
      prism,
      phase: 'playing',
      winnerPlayerId: null,
      isDraw: false,
    };
  }

  // Quiz (2-8 players)
  if (slots.length < 2 || slots.length > 8) {
    throw new Error('Quiz requires 2–8 players in the room.');
  }
  const pool = [...QUIZ_QUESTION_BANK];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return {
    kind: 'quiz',
    players: slots.map((s) => ({ ...s, score: 0, streak: 0 })),
    questions: pool.slice(0, 8),
    currentIndex: 0,
    revealed: false,
    roundAnswers: [],
    roundStartedAtMs: nowMs,
    phase: 'playing',
    winnerPlayerId: null,
    isDraw: false,
  };
}

export function applyOnlineMatchAction(
  slug: OnlineGameSlug,
  rawState: unknown,
  actorUserId: string,
  action: Record<string, unknown>,
  rng: () => number = Math.random,
  nowMs: number = Date.now(),
): OnlineActionResult | OnlineActionError {
  if (slug === 'tic-tac-toe') {
    const state = rawState as TicTacToeState;
    const cellIndex = typeof action['cellIndex'] === 'number' ? action['cellIndex'] : -1;
    const validation = ticTacToeEngine.validateAction(state, actorUserId, {
      type: 'place',
      cellIndex,
    });
    if (!validation.valid) {
      return { valid: false, reason: validation.reason ?? 'Invalid move.' };
    }
    const nextState = ticTacToeEngine.applyAction(state, actorUserId, {
      type: 'place',
      cellIndex,
    });
    return {
      valid: true,
      nextState,
      finished: nextState.phase === 'finished',
      winnerUserId: nextState.winnerPlayerId,
      isDraw: nextState.isDraw,
    };
  }

  if (slug === 'chess') {
    const state = rawState as OnlineChessMatchState;
    if (state.phase === 'finished') {
      return { valid: false, reason: 'This chess match is already finished.' };
    }
    const player = state.players.find((p) => p.playerId === actorUserId);
    if (!player) return { valid: false, reason: 'You are not a player in this match.' };

    if (action['type'] === 'resign') {
      const nextChess = resignChess(state.chess, player.color);
      const winner = state.players.find((p) => p.color === nextChess.winner)?.playerId ?? null;
      return {
        valid: true,
        nextState: {
          ...state,
          chess: nextChess,
          phase: 'finished',
          winnerPlayerId: winner,
          isDraw: false,
          drawOfferedBy: null,
        },
        finished: true,
        winnerUserId: winner,
        isDraw: false,
      };
    }

    if (action['type'] === 'draw') {
      if (state.drawOfferedBy && state.drawOfferedBy !== actorUserId) {
        const nextChess = drawChessByAgreement(state.chess);
        return {
          valid: true,
          nextState: {
            ...state,
            chess: nextChess,
            phase: 'finished',
            winnerPlayerId: null,
            isDraw: true,
            drawOfferedBy: null,
          },
          finished: true,
          winnerUserId: null,
          isDraw: true,
        };
      }
      return {
        valid: true,
        nextState: { ...state, drawOfferedBy: actorUserId },
        finished: false,
        winnerUserId: null,
        isDraw: false,
      };
    }

    if (state.chess.turn !== player.color) {
      return { valid: false, reason: 'It is not your turn.' };
    }
    const from = typeof action['from'] === 'number' ? action['from'] : -1;
    const to = typeof action['to'] === 'number' ? action['to'] : -1;
    const promo =
      action['promotion'] === 'q' ||
      action['promotion'] === 'r' ||
      action['promotion'] === 'b' ||
      action['promotion'] === 'n'
        ? action['promotion']
        : undefined;
    const legal = generateLegalChessMoves(state.chess);
    const chosen = legal.find(
      (m) => m.from === from && m.to === to && (m.promotion ?? 'q') === (promo ?? 'q'),
    );
    if (!chosen) return { valid: false, reason: 'Illegal chess move.' };

    const nextChess = applyChessMove(state.chess, chosen);
    const isFinished =
      nextChess.status === 'checkmate' ||
      nextChess.status === 'stalemate' ||
      nextChess.status === 'draw' ||
      nextChess.status === 'resigned';
    const winnerPlayerId =
      nextChess.winner !== null
        ? state.players.find((p) => p.color === nextChess.winner)?.playerId ?? null
        : null;
    const isDraw = isFinished && winnerPlayerId === null;

    return {
      valid: true,
      nextState: {
        ...state,
        chess: nextChess,
        phase: isFinished ? 'finished' : 'playing',
        winnerPlayerId,
        isDraw,
        drawOfferedBy: null,
      },
      finished: isFinished,
      winnerUserId: winnerPlayerId,
      isDraw,
    };
  }

  if (slug === 'ludo') {
    const state = rawState as OnlineLudoMatchState;
    if (state.phase === 'finished') {
      return { valid: false, reason: 'This Ludo match is already finished.' };
    }
    const activeSlot = state.players[state.ludo.currentPlayerIndex];
    if (!activeSlot || activeSlot.playerId !== actorUserId) {
      return { valid: false, reason: 'It is not your turn.' };
    }

    let nextLudo = state.ludo;
    if (action['type'] === 'roll') {
      if (state.ludo.awaitingMove) {
        return { valid: false, reason: 'Choose a legal token to move before rolling again.' };
      }
      nextLudo = rollLudoDie(state.ludo, rng);
    } else if (action['type'] === 'move_token') {
      const tokenIndex = typeof action['tokenIndex'] === 'number' ? action['tokenIndex'] : -1;
      if (!state.ludo.awaitingMove || state.ludo.dice === null) {
        return { valid: false, reason: 'Roll the die first.' };
      }
      const legal = getLegalLudoTokens(
        state.ludo.players[state.ludo.currentPlayerIndex],
        state.ludo.dice,
      );
      if (!legal.includes(tokenIndex)) {
        return { valid: false, reason: 'That token cannot move with the current roll.' };
      }
      nextLudo = moveLudoToken(state.ludo, tokenIndex);
    } else {
      return { valid: false, reason: 'Unsupported Ludo action.' };
    }

    const finished = nextLudo.phase === 'finished';
    const winnerPlayerId =
      finished && nextLudo.winnerIndex !== null
        ? state.players[nextLudo.winnerIndex]?.playerId ?? null
        : null;

    return {
      valid: true,
      nextState: {
        ...state,
        ludo: nextLudo,
        phase: finished ? 'finished' : 'playing',
        winnerPlayerId,
        isDraw: false,
      },
      finished,
      winnerUserId: winnerPlayerId,
      isDraw: false,
    };
  }

  if (slug === 'prism-cards') {
    const state = rawState as OnlinePrismMatchState;
    if (state.phase === 'finished') {
      return { valid: false, reason: 'This Prism Cards match is already finished.' };
    }
    const active = state.prism.players[state.prism.currentPlayerIndex];
    if (!active || active.id !== actorUserId) {
      return { valid: false, reason: 'It is not your turn.' };
    }

    let nextPrism = state.prism;
    if (action['type'] === 'draw_card') {
      nextPrism = drawPrismCardAndPass(state.prism, actorUserId, rng);
    } else if (action['type'] === 'play_card') {
      const cardId = typeof action['cardId'] === 'string' ? action['cardId'] : '';
      const suit =
        action['chosenSuit'] === 'crimson' ||
        action['chosenSuit'] === 'sapphire' ||
        action['chosenSuit'] === 'emerald' ||
        action['chosenSuit'] === 'amber'
          ? (action['chosenSuit'] as PrismSuit)
          : undefined;
      nextPrism = playPrismCard(state.prism, actorUserId, cardId, suit, rng);
      if (nextPrism === state.prism) {
        return { valid: false, reason: 'That card cannot be played right now.' };
      }
    } else {
      return { valid: false, reason: 'Unsupported Prism Cards action.' };
    }

    const finished = nextPrism.phase === 'finished';
    return {
      valid: true,
      nextState: {
        ...state,
        prism: nextPrism,
        phase: finished ? 'finished' : 'playing',
        winnerPlayerId: nextPrism.winnerId,
        isDraw: false,
      },
      finished,
      winnerUserId: nextPrism.winnerId,
      isDraw: false,
    };
  }

  // Quiz
  const state = rawState as OnlineQuizMatchState;
  if (state.phase === 'finished') {
    return { valid: false, reason: 'This Quiz match is already finished.' };
  }
  if (!state.players.some((p) => p.playerId === actorUserId)) {
    return { valid: false, reason: 'You are not a player in this match.' };
  }

  if (action['type'] === 'next_question') {
    if (!state.revealed) {
      return { valid: false, reason: 'Wait until the current question is revealed.' };
    }
    if (state.currentIndex + 1 >= state.questions.length) {
      const sorted = [...state.players].sort((a, b) => b.score - a.score);
      const topScore = sorted[0]?.score ?? 0;
      const isDraw = sorted.length > 1 && sorted[1]?.score === topScore;
      return {
        valid: true,
        nextState: {
          ...state,
          phase: 'finished',
          winnerPlayerId: isDraw ? null : sorted[0]?.playerId ?? null,
          isDraw,
        },
        finished: true,
        winnerUserId: isDraw ? null : sorted[0]?.playerId ?? null,
        isDraw,
      };
    }
    return {
      valid: true,
      nextState: {
        ...state,
        currentIndex: state.currentIndex + 1,
        revealed: false,
        roundAnswers: [],
        roundStartedAtMs: nowMs,
      },
      finished: false,
      winnerUserId: null,
      isDraw: false,
    };
  }

  if (action['type'] === 'answer') {
    if (state.revealed) {
      return { valid: false, reason: 'This question has already closed.' };
    }
    if (state.roundAnswers.some((a) => a.playerId === actorUserId)) {
      return { valid: false, reason: 'Answer already locked in for this question.' };
    }
    const optionIndex =
      typeof action['optionIndex'] === 'number' ? action['optionIndex'] : -1;
    if (![0, 1, 2, 3].includes(optionIndex)) {
      return { valid: false, reason: 'Invalid answer choice.' };
    }

    const q = state.questions[state.currentIndex];
    const correct = optionIndex === q.correctIndex;
    const elapsedSec = Math.max(0, (nowMs - state.roundStartedAtMs) / 1000);
    const secondsLeft = Math.max(0, 15 - elapsedSec);
    const players = state.players.map((p) => {
      if (p.playerId !== actorUserId) return p;
      if (!correct) return { ...p, streak: 0 };
      const bonus = Math.round(secondsLeft * 5) + p.streak * 20;
      return { ...p, score: p.score + 100 + bonus, streak: p.streak + 1 };
    });
    const actorBefore = state.players.find((p) => p.playerId === actorUserId)!;
    const pointsEarned = correct
      ? 100 + Math.round(secondsLeft * 5) + actorBefore.streak * 20
      : 0;

    const roundAnswers: OnlineQuizPlayerAnswer[] = [
      ...state.roundAnswers,
      { playerId: actorUserId, selectedIndex: optionIndex, correct, pointsEarned },
    ];
    const allAnswered = roundAnswers.length >= players.length;
    const isLastQuestion = state.currentIndex + 1 >= state.questions.length;
    const finished = allAnswered && isLastQuestion;

    let winnerPlayerId: string | null = null;
    let isDraw = false;
    if (finished) {
      const sorted = [...players].sort((a, b) => b.score - a.score);
      isDraw = sorted.length > 1 && sorted[1]?.score === sorted[0]?.score;
      winnerPlayerId = isDraw ? null : sorted[0]?.playerId ?? null;
    }

    return {
      valid: true,
      nextState: {
        ...state,
        players,
        roundAnswers,
        revealed: allAnswered,
        phase: finished ? 'finished' : 'playing',
        winnerPlayerId,
        isDraw,
      },
      finished,
      winnerUserId: winnerPlayerId,
      isDraw,
    };
  }

  return { valid: false, reason: 'Unsupported Quiz action.' };
}

/**
 * Strips hidden information before sending match state to a specific player.
 * - Prism Cards: opponents' hands are omitted (only cardCount is exposed).
 * - Quiz: correctIndex and explanation are hidden until all players answer.
 */
export function sanitizeOnlineMatchStateForViewer(
  slug: string,
  rawState: unknown,
  viewerUserId: string,
): unknown {
  if (slug === 'prism-cards') {
    const state = rawState as OnlinePrismMatchState;
    return {
      kind: 'prism-cards',
      players: state.players,
      prism: serializePrismStateForViewer(state.prism, viewerUserId),
      phase: state.phase,
      winnerPlayerId: state.winnerPlayerId,
      isDraw: state.isDraw,
    };
  }

  if (slug === 'quiz') {
    const state = rawState as OnlineQuizMatchState;
    const q = state.questions[state.currentIndex];
    return {
      kind: 'quiz',
      players: state.players,
      currentIndex: state.currentIndex,
      totalQuestions: state.questions.length,
      revealed: state.revealed,
      roundStartedAtMs: state.roundStartedAtMs,
      answeredPlayerIds: state.roundAnswers.map((a) => a.playerId),
      myAnswer:
        state.roundAnswers.find((a) => a.playerId === viewerUserId)?.selectedIndex ?? null,
      roundAnswers: state.revealed ? state.roundAnswers : [],
      question: q
        ? {
            id: q.id,
            category: q.category,
            difficulty: q.difficulty,
            prompt: q.prompt,
            options: q.options,
            correctIndex: state.revealed ? q.correctIndex : null,
            explanation: state.revealed ? q.explanation : null,
          }
        : null,
      phase: state.phase,
      winnerPlayerId: state.winnerPlayerId,
      isDraw: state.isDraw,
    };
  }

  return rawState;
}
