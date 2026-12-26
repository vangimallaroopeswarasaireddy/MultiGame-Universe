import { describe, expect, it } from 'vitest';
import {
  applyOnlineMatchAction,
  createOnlineMatchState,
  isOnlineMultiplayerSupported,
  ONLINE_SUPPORTED_SLUGS,
  sanitizeOnlineMatchStateForViewer,
  type OnlineChessMatchState,
  type OnlineLudoMatchState,
  type OnlinePrismMatchState,
  type OnlineQuizMatchState,
} from '@multigame/game-engines';

const P1 = { playerId: 'u-1', seatIndex: 0, displayName: 'Rohan' };
const P2 = { playerId: 'u-2', seatIndex: 1, displayName: 'Sai' };

describe('Online multiplayer engines (Batch D)', () => {
  it('registers all 5 server-authoritative online games', () => {
    expect(ONLINE_SUPPORTED_SLUGS).toEqual([
      'tic-tac-toe',
      'chess',
      'ludo',
      'prism-cards',
      'quiz',
    ]);
    expect(isOnlineMultiplayerSupported('chess')).toBe(true);
    expect(isOnlineMultiplayerSupported('snake')).toBe(false);
  });

  it('enforces turns, legality, draw agreement, and resign in online Chess', () => {
    const start = createOnlineMatchState('chess', [P1, P2]) as OnlineChessMatchState;
    expect(start.players[0].color).toBe('w');

    // Out-of-turn blocked
    const wrongTurn = applyOnlineMatchAction('chess', start, P2.playerId, {
      type: 'move',
      from: 12,
      to: 28,
    });
    expect(wrongTurn.valid).toBe(false);

    // Legal opening e2 -> e4 (from 52 to 36)
    const e4 = applyOnlineMatchAction('chess', start, P1.playerId, {
      type: 'move',
      from: 52,
      to: 36,
    });
    expect(e4.valid).toBe(true);
    if (!e4.valid) return;

    // Draw offer & accept
    const offer = applyOnlineMatchAction('chess', e4.nextState, P1.playerId, {
      type: 'draw',
    });
    expect(offer.valid).toBe(true);
    if (!offer.valid || offer.finished) return;

    const accept = applyOnlineMatchAction('chess', offer.nextState, P2.playerId, {
      type: 'draw',
    });
    expect(accept.valid).toBe(true);
    if (accept.valid) {
      expect(accept.finished).toBe(true);
      expect(accept.isDraw).toBe(true);
      expect(accept.winnerUserId).toBeNull();
    }

    // Resign
    const resign = applyOnlineMatchAction('chess', e4.nextState, P2.playerId, {
      type: 'resign',
    });
    expect(resign.valid).toBe(true);
    if (resign.valid) {
      expect(resign.finished).toBe(true);
      expect(resign.winnerUserId).toBe(P1.playerId);
    }
  });

  it('enforces server-rolled dice and turns in online Ludo', () => {
    const start = createOnlineMatchState('ludo', [P1, P2]) as OnlineLudoMatchState;

    const outOfTurn = applyOnlineMatchAction('ludo', start, P2.playerId, {
      type: 'roll',
    });
    expect(outOfTurn.valid).toBe(false);

    // Deterministic RNG returning 6 (0.95 * 6 = 5.7 -> floor 5 -> +1 = 6)
    const rolled = applyOnlineMatchAction(
      'ludo',
      start,
      P1.playerId,
      { type: 'roll' },
      () => 0.95,
    );
    expect(rolled.valid).toBe(true);
    if (!rolled.valid) return;
    const afterRoll = rolled.nextState as OnlineLudoMatchState;
    expect(afterRoll.ludo.dice).toBe(6);
    expect(afterRoll.ludo.awaitingMove).toBe(true);

    // Double roll blocked until token moved
    const doubleRoll = applyOnlineMatchAction('ludo', afterRoll, P1.playerId, {
      type: 'roll',
    });
    expect(doubleRoll.valid).toBe(false);

    const moved = applyOnlineMatchAction('ludo', afterRoll, P1.playerId, {
      type: 'move_token',
      tokenIndex: 0,
    });
    expect(moved.valid).toBe(true);
    if (moved.valid) {
      const next = moved.nextState as OnlineLudoMatchState;
      expect(next.ludo.players[0].tokens[0]).toBe(0);
    }
  });

  it('sanitizes hidden opponent hands in Prism Cards', () => {
    const start = createOnlineMatchState(
      'prism-cards',
      [P1, P2],
      () => 0.3,
    ) as OnlinePrismMatchState;

    const viewP1 = sanitizeOnlineMatchStateForViewer(
      'prism-cards',
      start,
      P1.playerId,
    ) as {
      prism: { players: Array<{ id: string; cardCount: number; hand?: unknown[] }> };
    };
    expect(viewP1.prism.players[0].hand).toHaveLength(7);
    expect(viewP1.prism.players[1].hand).toBeUndefined();
    expect(viewP1.prism.players[1].cardCount).toBe(7);

    const draw = applyOnlineMatchAction('prism-cards', start, P1.playerId, {
      type: 'draw_card',
    });
    expect(draw.valid).toBe(true);
    if (draw.valid) {
      const after = draw.nextState as OnlinePrismMatchState;
      expect(after.prism.players[0].hand).toHaveLength(8);
      expect(after.prism.currentPlayerIndex).toBe(1);
    }
  });

  it('hides Quiz correct answers until all submit and rejects duplicate answers', () => {
    const start = createOnlineMatchState(
      'quiz',
      [P1, P2],
      () => 0.2,
      1000,
    ) as OnlineQuizMatchState;

    const hiddenView = sanitizeOnlineMatchStateForViewer('quiz', start, P1.playerId) as {
      revealed: boolean;
      question: { correctIndex: number | null; explanation: string | null };
    };
    expect(hiddenView.revealed).toBe(false);
    expect(hiddenView.question.correctIndex).toBeNull();
    expect(hiddenView.question.explanation).toBeNull();

    const correctIdx = start.questions[0].correctIndex;
    const ans1 = applyOnlineMatchAction(
      'quiz',
      start,
      P1.playerId,
      { type: 'answer', optionIndex: correctIdx },
      Math.random,
      3000,
    );
    expect(ans1.valid).toBe(true);
    if (!ans1.valid) return;

    // Duplicate answer rejected
    const dup = applyOnlineMatchAction('quiz', ans1.nextState, P1.playerId, {
      type: 'answer',
      optionIndex: 0,
    });
    expect(dup.valid).toBe(false);

    // P2 answers -> question reveals
    const ans2 = applyOnlineMatchAction(
      'quiz',
      ans1.nextState,
      P2.playerId,
      { type: 'answer', optionIndex: (correctIdx + 1) % 4 },
      Math.random,
      4000,
    );
    expect(ans2.valid).toBe(true);
    if (!ans2.valid) return;

    const revealedView = sanitizeOnlineMatchStateForViewer(
      'quiz',
      ans2.nextState,
      P1.playerId,
    ) as {
      revealed: boolean;
      question: { correctIndex: number | null; explanation: string | null };
    };
    expect(revealedView.revealed).toBe(true);
    expect(revealedView.question.correctIndex).toBe(correctIdx);
    expect(revealedView.question.explanation).toBeTruthy();

    const nextQ = applyOnlineMatchAction('quiz', ans2.nextState, P1.playerId, {
      type: 'next_question',
    });
    expect(nextQ.valid).toBe(true);
    if (nextQ.valid) {
      expect((nextQ.nextState as OnlineQuizMatchState).currentIndex).toBe(1);
    }
  });
});
