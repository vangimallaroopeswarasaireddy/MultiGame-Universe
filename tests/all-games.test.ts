import { describe, expect, it } from 'vitest';
import {
  AI_BOT_NAMES,
  CAMPAIGN_TIERS,
  MAX_CAMPAIGN_LEVEL,
  QUIZ_QUESTION_BANK,
  advanceQuizQuestion,
  answerQuizQuestion,
  applyChessMove,
  applySudokuDigit,
  canMove2048,
  clickArrowTile,
  countSudokuSolutions,
  createArrowPuzzleState,
  createBlockBlasterState,
  createBubbleShooterState,
  createCarromState,
  createChessState,
  createGame2048State,
  createLudoState,
  createMergeBlockState,
  createPoolState,
  createPrismDeck,
  createPrismGameState,
  createQuizSession,
  createSnakeState,
  createSudokuState,
  drawChessByAgreement,
  exportChessPgn,
  findArrowHintIndex,
  findBestMergeHint,
  fireBubbleShot,
  generateLegalChessMoves,
  getArrowLevelConfig,
  getBlockBlasterLevelConfig,
  getBubbleLevelConfig,
  getCampaignTier,
  getMergeBlockLevelConfig,
  getSudokuLevelConfig,
  launchCarromShot,
  mergeBlockCluster,
  moveGame2048,
  moveLudoToken,
  pickCarromBotShot,
  pickChessBotMove,
  pickPoolBotShot,
  placeBlockPiece,
  playPrismCard,
  queueSnakeDirection,
  resignChess,
  rollLudoDie,
  serializePrismStateForViewer,
  shootPoolCue,
  stepBubbleShot,
  stepCarromPhysics,
  stepPoolPhysics,
  stepSnake,
  swapShooterBubble,
  traceBubbleTrajectory,
  undoArrowMove,
  undoChessMove,
  undoGame2048,
  undoMergeBlock,
} from '@multigame/game-engines';

describe('2048 engine', () => {
  it('merges adjacent tiles accurately once per turn and supports undo', () => {
    const base = {
      ...createGame2048State(),
      board: [2, 2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      score: 0,
      moves: 0,
      history: [],
    };
    const next = moveGame2048(base, 'left', () => 0);
    expect(next.board[0]).toBe(4);
    expect(next.board[1]).toBe(4);
    expect(next.score).toBe(4);
    expect(canMove2048(next.board)).toBe(true);
    const undone = undoGame2048(next);
    expect(undone.board.slice(0, 4)).toEqual([2, 2, 4, 0]);
  });
});

describe('Snake engine', () => {
  it('prevents instant 180-degree reversal and detects wall collision', () => {
    let s = createSnakeState('classic', 0, 6, 6);
    s = queueSnakeDirection(s, 'left'); // ignored because heading right
    expect(s.queuedDirection).toBe('right');
    s = queueSnakeDirection(s, 'up');
    expect(s.queuedDirection).toBe('up');
    s.phase = 'playing';
    for (let i = 0; i < 10; i += 1) {
      s = stepSnake(s);
    }
    expect(s.phase).toBe('gameover');
  });
});

describe('Sudoku engine', () => {
  it('generates a uniquely solvable 9x9 puzzle and detects mistakes/completion', () => {
    const state = createSudokuState('easy');
    expect(state.puzzle).toHaveLength(81);
    expect(countSudokuSolutions(state.puzzle, 2)).toBe(1);

    const emptyIdx = state.puzzle.findIndex((v) => v === 0);
    const wrongDigit = (state.solution[emptyIdx] % 9) + 1;
    const afterWrong = applySudokuDigit(state, emptyIdx, wrongDigit);
    expect(afterWrong.mistakes).toBe(1);

    const afterRight = applySudokuDigit(state, emptyIdx, state.solution[emptyIdx]);
    expect(afterRight.values[emptyIdx]).toBe(state.solution[emptyIdx]);
  });
});

describe('Quiz engine', () => {
  it('tracks score, streaks, explanations, and finishes cleanly', () => {
    expect(QUIZ_QUESTION_BANK.length).toBeGreaterThanOrEqual(30);
    let q = createQuizSession('Science', 3);
    const first = q.questions[0];
    q = answerQuizQuestion(q, first.correctIndex, 10);
    expect(q.score).toBe(150);
    expect(q.streak).toBe(1);
    q = advanceQuizQuestion(q);
    expect(q.currentIndex).toBe(1);
  });
});

describe('Prism Cards engine', () => {
  it('builds a 108-card original deck and filters hidden opponent hands per viewer', () => {
    expect(createPrismDeck()).toHaveLength(108);
    const state = createPrismGameState(['Alice', 'Bot 1', 'Bot 2']);
    const view = serializePrismStateForViewer(state, 'p-0');
    expect(view.players[0].hand).toHaveLength(7);
    expect(view.players[1].hand).toBeUndefined();
    expect(view.players[1].cardCount).toBe(7);

    const top = view.topCard;
    const playable = state.players[0].hand.find(
      (c) => c.suit === 'wild' || c.suit === state.activeSuit || (c.kind === 'number' && c.value === top.value),
    );
    if (playable) {
      const next = playPrismCard(state, 'p-0', playable.id, 'emerald');
      expect(next.players[0].hand.length).toBeLessThanOrEqual(6);
    }
  });
});

describe('Ludo engine', () => {
  it('unlocks a token on a 6 and forfeits on three consecutive 6s', () => {
    let ludo = createLudoState(4, 1);
    ludo = rollLudoDie(ludo, () => 0.99); // rolls 6
    expect(ludo.dice).toBe(6);
    expect(ludo.awaitingMove).toBe(true);
    ludo = moveLudoToken(ludo, 0);
    expect(ludo.players[0].tokens[0]).toBe(0);
    expect(ludo.currentPlayerIndex).toBe(0); // bonus roll

    ludo = rollLudoDie(ludo, () => 0.99); // 2nd 6
    ludo = moveLudoToken(ludo, 0);
    ludo = rollLudoDie(ludo, () => 0.99); // 3rd consecutive 6 -> forfeit
    expect(ludo.currentPlayerIndex).toBe(1);
    expect(ludo.consecutiveSixes).toBe(0);
  });
});

describe('Chess engine', () => {
  it('generates 20 legal opening moves, supports AI replies and undo, and detects Fool’s Mate', () => {
    let chess = createChessState();
    const openingMoves = generateLegalChessMoves(chess);
    expect(openingMoves).toHaveLength(20);

    // Fool's Mate: 1. f3 e5 2. g4 Qh4#
    const play = (fromAlg: string, toAlg: string) => {
      const files = 'abcdefgh';
      const from = (8 - Number(fromAlg[1])) * 8 + files.indexOf(fromAlg[0]);
      const to = (8 - Number(toAlg[1])) * 8 + files.indexOf(toAlg[0]);
      const found = generateLegalChessMoves(chess).find((m) => m.from === from && m.to === to);
      expect(found).toBeDefined();
      chess = applyChessMove(chess, found!);
    };

    play('f2', 'f3');
    play('e7', 'e5');
    play('g2', 'g4');
    play('d8', 'h4');
    expect(chess.status).toBe('checkmate');
    expect(chess.winner).toBe('b');

    const undone = undoChessMove(chess);
    expect(undone.turn).toBe('b');
    expect(pickChessBotMove(undone, 'easy')).not.toBeNull();
    expect(exportChessPgn(undone)).toContain('f3');

    // Threefold repetition detection via chess.js
    let rep = createChessState();
    const playAlg = (fromAlg: string, toAlg: string) => {
      const files = 'abcdefgh';
      const from = (8 - Number(fromAlg[1])) * 8 + files.indexOf(fromAlg[0]);
      const to = (8 - Number(toAlg[1])) * 8 + files.indexOf(toAlg[0]);
      const found = generateLegalChessMoves(rep).find((m) => m.from === from && m.to === to);
      expect(found).toBeDefined();
      rep = applyChessMove(rep, found!);
    };
    for (let i = 0; i < 2; i += 1) {
      playAlg('g1', 'f3');
      playAlg('g8', 'f6');
      playAlg('f3', 'g1');
      playAlg('f6', 'g8');
    }
    expect(rep.status).toBe('draw');
    expect(rep.drawReason).toBe('threefold_repetition');

    const resigned = resignChess(createChessState(), 'w');
    expect(resigned.status).toBe('resigned');
    expect(resigned.winner).toBe('b');
    const agreed = drawChessByAgreement(createChessState());
    expect(agreed.status).toBe('draw');
    expect(agreed.drawReason).toBe('agreement');
  });
});

describe('Carrom & Pool physics engines', () => {
  it('initializes 19 coins + striker in Carrom and settles after shot', () => {
    const carrom = createCarromState();
    expect(carrom.discs).toHaveLength(20); // 9W + 9B + 1 Queen + 1 Striker
    let moving = launchCarromShot(carrom, -Math.PI / 2, 0.85);
    const pocketed: string[] = [];
    for (let i = 0; i < 400 && moving.phase === 'moving'; i += 1) {
      moving = stepCarromPhysics(moving, 0.016, pocketed as never);
    }
    expect(['aiming', 'finished']).toContain(moving.phase);
  });

  it('initializes 16 balls in Pool and settles after break shot', () => {
    const pool = createPoolState();
    expect(pool.balls).toHaveLength(16);
    let moving = shootPoolCue(pool, 0, 0.9);
    const tracker = { pocketed: [] as number[], firstHit: null as number | null };
    for (let i = 0; i < 500 && moving.phase === 'moving'; i += 1) {
      moving = stepPoolPhysics(moving, 0.016, tracker);
    }
    expect(tracker.firstHit).not.toBeNull();
    expect(['aiming', 'finished']).toContain(moving.phase);
  });

  it('produces valid AI bot shots for Carrom and Pool with configured bot names', () => {
    expect(AI_BOT_NAMES).toEqual(['Rohan', 'Sai', 'Sasidhar', 'Navadeep']);

    const carrom = createCarromState();
    const carromShot = pickCarromBotShot({ ...carrom, turn: 1 }, () => 0.5);
    expect(carromShot.strikerX).toBeGreaterThanOrEqual(115);
    expect(carromShot.strikerX).toBeLessThanOrEqual(485);
    expect(carromShot.power).toBeGreaterThan(0.2);
    expect(carromShot.power).toBeLessThanOrEqual(1);
    expect(Number.isFinite(carromShot.angleRad)).toBe(true);

    const pool = createPoolState();
    const poolShot = pickPoolBotShot({ ...pool, turn: 1 }, () => 0.5);
    expect(poolShot.power).toBeGreaterThan(0.2);
    expect(poolShot.power).toBeLessThanOrEqual(1);
    expect(Number.isFinite(poolShot.angleRad)).toBe(true);

    const poolWithBallInHand = pickPoolBotShot({ ...pool, turn: 1, ballInHand: true }, () => 0.5);
    expect(Number.isFinite(poolWithBallInHand.angleRad)).toBe(true);
    if (poolWithBallInHand.cuePlace) {
      expect(poolWithBallInHand.cuePlace.x).toBeGreaterThan(28);
      expect(poolWithBallInHand.cuePlace.x).toBeLessThan(732);
    }
  });
});

describe('Arrow Puzzle, Block Blaster & Bubble Shooter HD 3', () => {
  it('generates 100% solvable Arrow Puzzle levels and supports undo', () => {
    let state = createArrowPuzzleState(1);
    expect(state.totalArrows).toBeGreaterThan(0);

    // Solve the entire board strictly via hint selection
    for (let step = 0; step < state.totalArrows + 2 && state.phase === 'playing'; step += 1) {
      const hint = findArrowHintIndex(state);
      expect(hint).not.toBeNull();
      const prevCleared = state.cleared;
      state = clickArrowTile(state, hint!);
      expect(state.cleared).toBe(prevCleared + 1);
      if (step === 0) {
        const undone = undoArrowMove(state);
        expect(undone.cleared).toBe(prevCleared);
        state = clickArrowTile(undone, hint!);
      }
    }
    expect(state.phase).toBe('won');
    expect(state.cleared).toBe(state.totalArrows);
  });

  it('places pieces in Block Blaster, clears a full row, and awards bonus points', () => {
    const base = createBlockBlasterState(0, () => 0); // 1x1 pieces at rng()=0
    const board = [...base.board];
    for (let c = 0; c < 7; c += 1) board[c] = 1;
    const ready = { ...base, board };
    const next = placeBlockPiece(ready, 0, 0, 7, () => 0);
    expect(next.linesCleared).toBe(1);
    expect(next.score).toBeGreaterThan(10);
    expect(next.board.slice(0, 8).every((v) => v === 0)).toBe(true);
  });

  it('supports aiming, wall ricochet preview, bubble swap, and physics settlement in Bubble Shooter', () => {
    const initial = createBubbleShooterState(1, 0, 0, () => 0.1);
    expect(initial.bubbles.length).toBeGreaterThan(20);
    const swapped = swapShooterBubble(initial);
    expect(swapped.currentColor).toBe(initial.nextColor);
    const ray = traceBubbleTrajectory(initial, -0.35);
    expect(ray.length).toBeGreaterThanOrEqual(2);

    let moving = fireBubbleShot(initial, -Math.PI / 2, 760);
    for (let i = 0; i < 160 && moving.phase === 'moving'; i += 1) {
      moving = stepBubbleShot(moving, 0.016, () => 0.1);
    }
    expect(['aiming', 'won', 'gameover']).toContain(moving.phase);
  });

  it('supports 4x4, 5x5, 6x6, and 8x8 Merge Block modes, cluster merging, drag-chain merge, and undo', () => {
    const emptyBests = { 4: 0, 5: 0, 6: 0, 8: 0 };
    for (const sz of [4, 5, 6, 8] as const) {
      const state = createMergeBlockState(sz, emptyBests, () => 0.1);
      expect(state.size).toBe(sz);
      expect(state.board).toHaveLength(sz * sz);
      const hint = findBestMergeHint(state);
      expect(hint.length).toBeGreaterThanOrEqual(2);
      const merged = mergeBlockCluster(state, hint[0], undefined, () => 0.1);
      expect(merged.score).toBeGreaterThan(0);
      expect(merged.moves).toBe(1);
      expect(undoMergeBlock(merged).score).toBe(0);
    }

    const classic = createMergeBlockState(4, emptyBests, () => 0.1);
    const forced = {
      ...classic,
      board: [4, 4, 4, 2, 2, 8, 2, 8, 8, 2, 8, 2, 2, 8, 2, 8],
    };
    const dragged = mergeBlockCluster(forced, 2, [0, 1, 2], () => 0.1);
    expect(dragged.mergesCount).toBe(1);
    expect(dragged.lastMergeInfo?.count).toBe(3);
    expect(dragged.lastMergeInfo?.toValue).toBe(16); // 4 -> 8 -> 16 (3-block merge)
    expect(dragged.score).toBe(48);
  });

  it('scales Easy -> Medium -> Hard -> Very Hard cleanly up to level 270', () => {
    expect(MAX_CAMPAIGN_LEVEL).toBe(270);
    expect(CAMPAIGN_TIERS.map((t) => t.label)).toEqual([
      'Easy',
      'Medium',
      'Hard',
      'Very Hard',
    ]);
    expect(getCampaignTier(1).id).toBe('easy');
    expect(getCampaignTier(60).id).toBe('easy');
    expect(getCampaignTier(61).id).toBe('medium');
    expect(getCampaignTier(130).id).toBe('medium');
    expect(getCampaignTier(131).id).toBe('hard');
    expect(getCampaignTier(200).id).toBe('hard');
    expect(getCampaignTier(201).id).toBe('very_hard');
    expect(getCampaignTier(270).id).toBe('very_hard');

    // Arrow Puzzle level 270 (8x8 Very Hard) must be 100% solvable via hints
    expect(getArrowLevelConfig(1).size).toBe(4);
    expect(getArrowLevelConfig(270).size).toBe(8);
    let arrow270 = createArrowPuzzleState(270);
    for (let i = 0; i < arrow270.totalArrows + 2 && arrow270.phase === 'playing'; i += 1) {
      const h = findArrowHintIndex(arrow270);
      expect(h).not.toBeNull();
      arrow270 = clickArrowTile(arrow270, h!);
    }
    expect(arrow270.phase).toBe('won');

    // Monotonic progression for Bubble Shooter, Sudoku, Block Blaster & Merge Block
    expect(getBubbleLevelConfig(1).colors).toBe(4);
    expect(getBubbleLevelConfig(270).colors).toBe(6);
    expect(getBubbleLevelConfig(270).dropEvery).toBeLessThan(getBubbleLevelConfig(1).dropEvery);
    expect(getSudokuLevelConfig(1).difficulty).toBe('easy');
    expect(getSudokuLevelConfig(270).difficulty).toBe('expert');
    expect(getBlockBlasterLevelConfig(270).targetScore).toBeGreaterThan(
      getBlockBlasterLevelConfig(1).targetScore,
    );
    expect(getMergeBlockLevelConfig(270).targetTile).toBe(1024);
    expect(getMergeBlockLevelConfig(1).targetTile).toBe(32);
  });
});
