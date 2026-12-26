import { useMemo, useState } from 'react';
import { Dices, Flag, Handshake, Play, Sparkles } from 'lucide-react';
import {
  canPlayPrismCard,
  CARROM_BOARD_SIZE,
  generateLegalChessMoves,
  getCarromPockets,
  getLegalLudoTokens,
  getLudoTrackSquare,
  getPoolPockets,
  POOL_HEIGHT,
  POOL_WIDTH,
  type ChessPiece,
  type OnlineCarromMatchState,
  type OnlineChessMatchState,
  type OnlineLudoMatchState,
  type OnlinePoolMatchState,
  type PrismCard,
  type PrismSuit,
} from '@multigame/game-engines';
import type { OnlineMatchDto } from '@multigame/shared';
import { Button } from './ui/DesignSystem';

const CHESS_GLYPH: Record<string, string> = {
  wk: '♔', wq: '♕', wr: '♖', wb: '♗', wn: '♘', wp: '♙',
  bk: '♚', bq: '♛', br: '♜', bb: '♝', bn: '♞', bp: '♟',
};

const SUIT_CLASS: Record<PrismSuit | 'wild', string> = {
  crimson: 'border-rose-400/50 bg-rose-500/20 text-rose-100',
  sapphire: 'border-sky-400/50 bg-sky-500/20 text-sky-100',
  emerald: 'border-emerald-400/50 bg-emerald-500/20 text-emerald-100',
  amber: 'border-amber-400/50 bg-amber-500/20 text-amber-100',
  wild: 'border-violet-400/60 bg-violet-500/25 text-violet-100',
};

const LUDO_DOT: Record<string, string> = {
  red: 'bg-rose-500',
  blue: 'bg-sky-500',
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
};

interface SanitizedPrismState {
  kind: 'prism-cards';
  players: Array<{ playerId: string; seatIndex: number; displayName: string }>;
  prism: {
    activeSuit: PrismSuit;
    direction: 1 | -1;
    currentPlayerIndex: number;
    topCard: PrismCard;
    drawPileCount: number;
    phase: 'playing' | 'finished';
    winnerId: string | null;
    statusMessage: string;
    players: Array<{
      id: string;
      name: string;
      cardCount: number;
      hand?: PrismCard[];
    }>;
  };
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
}

interface SanitizedQuizState {
  kind: 'quiz';
  players: Array<{ playerId: string; displayName: string; score: number; streak: number }>;
  currentIndex: number;
  totalQuestions: number;
  revealed: boolean;
  answeredPlayerIds: string[];
  myAnswer: number | null;
  question: {
    id: string;
    category: string;
    difficulty: string;
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number | null;
    explanation: string | null;
  } | null;
  phase: 'playing' | 'finished';
  winnerPlayerId: string | null;
  isDraw: boolean;
}

interface OnlineMatchBoardProps {
  match: OnlineMatchDto;
  userId: string;
  isHost: boolean;
  onAction: (action: Record<string, unknown>) => void;
  onRematch: () => void;
}

function pieceLabel(piece: ChessPiece): string {
  return CHESS_GLYPH[`${piece.color}${piece.type}`] ?? '?';
}

function cardLabel(card: PrismCard): string {
  if (card.kind === 'number') return String(card.value ?? 0);
  if (card.kind === 'prism_wild') return 'WILD';
  if (card.kind === 'prism_draw4') return '+4';
  if (card.kind === 'draw2') return '+2';
  if (card.kind === 'skip') return 'SKIP';
  return 'REV';
}

export function OnlineMatchBoard({
  match,
  userId,
  isHost,
  onAction,
  onRematch,
}: OnlineMatchBoardProps) {
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [wildSuit, setWildSuit] = useState<PrismSuit>('sapphire');
  const [carromStrikerX, setCarromStrikerX] = useState<number>(CARROM_BOARD_SIZE / 2);
  const [carromAngleDeg, setCarromAngleDeg] = useState<number>(-90);
  const [carromPower, setCarromPower] = useState<number>(0.8);
  const [poolAngleDeg, setPoolAngleDeg] = useState<number>(0);
  const [poolPower, setPoolPower] = useState<number>(0.82);

  const chessState = match.gameSlug === 'chess' ? (match.state as OnlineChessMatchState) : null;
  const chessLegal = useMemo(
    () => (chessState ? generateLegalChessMoves(chessState.chess) : []),
    [chessState],
  );

  if (match.gameSlug === 'chess' && chessState) {
    const me = chessState.players.find((p) => p.playerId === userId);
    const isMyTurn =
      match.status === 'active' && me !== undefined && chessState.chess.turn === me.color;
    const legalFromSelected =
      selectedSq === null ? [] : chessLegal.filter((m) => m.from === selectedSq);
    const legalTargets = new Set(legalFromSelected.map((m) => m.to));
    const winner = chessState.players.find((p) => p.playerId === chessState.winnerPlayerId);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#F5F7FF]">
              {chessState.phase === 'finished'
                ? chessState.isDraw
                  ? `Draw (${chessState.chess.drawReason ?? 'agreement'})`
                  : `${winner?.displayName ?? 'Player'} wins (${chessState.chess.status})`
                : isMyTurn
                  ? `Your turn (${me?.color === 'w' ? 'White' : 'Black'})`
                  : `Opponent's turn (${chessState.chess.turn === 'w' ? 'White' : 'Black'})`}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              Server-authoritative FIDE Chess via chess.js
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {match.status === 'active' && me && (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => onAction({ type: 'draw' })}
                >
                  <Handshake className="h-3.5 w-3.5" />
                  <span>
                    {chessState.drawOfferedBy && chessState.drawOfferedBy !== userId
                      ? 'Accept Draw'
                      : 'Offer Draw'}
                  </span>
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => onAction({ type: 'resign' })}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Resign</span>
                </Button>
              </>
            )}
            {isHost && chessState.phase === 'finished' && (
              <Button size="sm" onClick={onRematch}>
                <Play className="h-3.5 w-3.5" />
                <span>Start rematch</span>
              </Button>
            )}
          </div>
        </div>

        <div className="mx-auto grid max-w-[440px] grid-cols-8 overflow-hidden rounded-xl border border-white/15">
          {chessState.chess.board.map((piece, sq) => {
            const r = Math.floor(sq / 8);
            const c = sq % 8;
            const dark = (r + c) % 2 === 1;
            const isSel = sq === selectedSq;
            const isTarget = legalTargets.has(sq);
            return (
              <button
                key={sq}
                type="button"
                disabled={!isMyTurn}
                onClick={() => {
                  if (!isMyTurn || !me) return;
                  if (selectedSq !== null && legalTargets.has(sq)) {
                    const mv = legalFromSelected.find((m) => m.to === sq);
                    if (mv) {
                      onAction({
                        type: 'move',
                        from: mv.from,
                        to: mv.to,
                        promotion: mv.promotion,
                      });
                    }
                    setSelectedSq(null);
                    return;
                  }
                  if (piece && piece.color === me.color) {
                    setSelectedSq(sq);
                  } else {
                    setSelectedSq(null);
                  }
                }}
                className={`relative flex aspect-square items-center justify-center text-2xl sm:text-3xl ${
                  dark ? 'bg-[#1A2438]' : 'bg-[#2C3A56]'
                } ${isSel ? 'ring-2 ring-inset ring-[#36D9E8]' : ''}`}
              >
                {piece && (
                  <span className={piece.color === 'w' ? 'text-[#F5F7FF]' : 'text-[#080B14]'}>
                    {pieceLabel(piece)}
                  </span>
                )}
                {isTarget && (
                  <span
                    className={`pointer-events-none absolute rounded-full ${
                      piece
                        ? 'inset-1 border-2 border-[#36D9E8]/80'
                        : 'h-3 w-3 bg-[#36D9E8]/75'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {chessState.chess.moves.length > 0 && (
          <p className="font-mono text-xs text-[#9AA7BC]">
            Moves: {chessState.chess.moves.map((m) => m.notation).join(' ')}
          </p>
        )}
      </div>
    );
  }

  if (match.gameSlug === 'ludo') {
    const state = match.state as OnlineLudoMatchState;
    const activeSlot = state.players[state.ludo.currentPlayerIndex];
    const isMyTurn = match.status === 'active' && activeSlot?.playerId === userId;
    const activeLudoPlayer = state.ludo.players[state.ludo.currentPlayerIndex];
    const legalTokens =
      state.ludo.awaitingMove && state.ludo.dice !== null
        ? getLegalLudoTokens(activeLudoPlayer, state.ludo.dice)
        : [];
    const winner = state.players.find((p) => p.playerId === state.winnerPlayerId);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#F5F7FF]">
              {state.phase === 'finished'
                ? `${winner?.displayName ?? 'Player'} wins Ludo!`
                : state.ludo.message}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              Server-rolled dice via crypto.randomInt
            </p>
          </div>
          <div className="flex items-center gap-2">
            {isMyTurn && !state.ludo.awaitingMove && (
              <Button size="sm" onClick={() => onAction({ type: 'roll' })}>
                <Dices className="h-4 w-4" />
                <span>Roll die</span>
              </Button>
            )}
            {isHost && state.phase === 'finished' && (
              <Button size="sm" onClick={onRematch}>
                <Play className="h-3.5 w-3.5" />
                <span>Start rematch</span>
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#080B14] px-4 py-3 text-sm">
          <span className="text-[#9AA7BC]">Last roll:</span>
          <span className="font-mono text-2xl font-bold text-[#36D9E8]">
            {state.ludo.dice ?? '—'}
          </span>
          <span className="text-xs text-[#9AA7BC]">
            · Turn: {activeSlot?.displayName ?? 'Player'}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {state.ludo.players.map((lp, pIdx) => {
            const slot = state.players[pIdx];
            const isActive = pIdx === state.ludo.currentPlayerIndex;
            const isMe = slot?.playerId === userId;
            return (
              <div
                key={lp.color}
                className={`rounded-xl border p-4 ${
                  isActive ? 'border-[#36D9E8]/60 bg-[#36D9E8]/8' : 'border-white/8 bg-[#101626]'
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-3 w-3 rounded-full ${LUDO_DOT[lp.color] ?? 'bg-white'}`} />
                    <span className="text-sm font-semibold text-[#F5F7FF]">
                      {slot?.displayName ?? lp.name} {isMe ? '(You)' : ''}
                    </span>
                  </div>
                  <span className="font-mono text-xs uppercase text-[#9AA7BC]">{lp.color}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {lp.tokens.map((prog, ti) => {
                    const canMove = isMyTurn && isActive && legalTokens.includes(ti);
                    const sq = getLudoTrackSquare(pIdx, prog);
                    const label =
                      prog === -1
                        ? 'Yard'
                        : prog === 56
                          ? 'Home!'
                          : prog >= 51
                            ? `Col ${prog - 50}/5`
                            : `Sq ${sq ?? prog}`;
                    return (
                      <button
                        key={ti}
                        type="button"
                        disabled={!canMove}
                        onClick={() => onAction({ type: 'move_token', tokenIndex: ti })}
                        className={`rounded-lg border px-2.5 py-2 text-xs font-medium ${
                          canMove
                            ? 'border-[#28C98A] bg-[#28C98A]/20 text-[#D5F5E7] hover:bg-[#28C98A]/30'
                            : 'border-white/10 bg-[#080B14] text-[#9AA7BC]'
                        }`}
                      >
                        Token #{ti + 1}: {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (match.gameSlug === 'prism-cards') {
    const state = match.state as SanitizedPrismState;
    const p = state.prism;
    const myIndex = p.players.findIndex((pl) => pl.id === userId);
    const me = myIndex >= 0 ? p.players[myIndex] : null;
    const isMyTurn = match.status === 'active' && p.currentPlayerIndex === myIndex;
    const winner = p.players.find((pl) => pl.id === p.winnerId);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#F5F7FF]">
              {state.phase === 'finished'
                ? `${winner?.name ?? 'Player'} wins Prism Cards!`
                : p.statusMessage}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              Opponents&apos; hands stay hidden server-side (anti-cheat sanitized)
            </p>
          </div>
          {isHost && state.phase === 'finished' && (
            <Button size="sm" onClick={onRematch}>
              <Play className="h-3.5 w-3.5" />
              <span>Start rematch</span>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {p.players.map((pl, idx) => (
            <div
              key={pl.id}
              className={`rounded-lg border px-3 py-2 text-xs ${
                idx === p.currentPlayerIndex
                  ? 'border-[#36D9E8]/60 bg-[#36D9E8]/12 text-[#F5F7FF]'
                  : 'border-white/10 bg-[#101626] text-[#9AA7BC]'
              }`}
            >
              {pl.name} · {pl.cardCount} cards
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-[#080B14] p-4">
          <div className={`rounded-xl border px-5 py-6 text-center font-display text-xl font-bold ${SUIT_CLASS[p.topCard.suit]}`}>
            {cardLabel(p.topCard)}
            <div className="mt-1 text-[10px] font-mono uppercase">{p.topCard.suit}</div>
          </div>
          <div className="space-y-1 text-xs text-[#9AA7BC]">
            <p>
              Active suit:{' '}
              <span className="font-semibold uppercase text-[#F5F7FF]">{p.activeSuit}</span>
            </p>
            <p>Draw pile: {p.drawPileCount} cards</p>
            {isMyTurn && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span>Wild suit:</span>
                {(['crimson', 'sapphire', 'emerald', 'amber'] as PrismSuit[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setWildSuit(s)}
                    className={`rounded px-2 py-0.5 uppercase ${
                      wildSuit === s ? 'bg-[#7657FF] text-white' : 'bg-white/10 text-[#9AA7BC]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
          {isMyTurn && (
            <Button
              size="sm"
              variant="secondary"
              className="ml-auto"
              onClick={() => onAction({ type: 'draw_card' })}
            >
              Draw card
            </Button>
          )}
        </div>

        {me?.hand && (
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#9AA7BC]">Your hand ({me.hand.length})</p>
            <div className="flex flex-wrap gap-2">
              {me.hand.map((card) => {
                const playable =
                  isMyTurn && canPlayPrismCard(card, p.topCard, p.activeSuit);
                return (
                  <button
                    key={card.id}
                    type="button"
                    disabled={!playable}
                    onClick={() =>
                      onAction({
                        type: 'play_card',
                        cardId: card.id,
                        ...(card.suit === 'wild' ? { chosenSuit: wildSuit } : {}),
                      })
                    }
                    className={`min-w-[66px] rounded-xl border px-3 py-4 text-center font-display text-sm font-bold transition ${
                      SUIT_CLASS[card.suit]
                    } ${
                      playable
                        ? 'cursor-pointer hover:-translate-y-1 ring-1 ring-white/40'
                        : 'opacity-45'
                    }`}
                  >
                    <div>{cardLabel(card)}</div>
                    <div className="mt-1 font-mono text-[9px] uppercase">{card.suit}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (match.gameSlug === 'quiz') {
    const state = match.state as SanitizedQuizState;
    const q = state.question;
    const sorted = [...state.players].sort((a, b) => b.score - a.score);
    const alreadyAnswered = state.answeredPlayerIds.includes(userId);
    const winner = state.players.find((p) => p.playerId === state.winnerPlayerId);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-[#F5F7FF]">
              <Sparkles className="h-4 w-4 text-[#36D9E8]" />
              {state.phase === 'finished'
                ? state.isDraw
                  ? 'Quiz ended in a tie!'
                  : `${winner?.displayName ?? 'Player'} wins the Quiz!`
                : `Question ${state.currentIndex + 1} of ${state.totalQuestions}`}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              Answers locked &amp; graded server-side; correct option hidden until everyone submits
            </p>
          </div>
          {state.phase === 'finished' && isHost && (
            <Button size="sm" onClick={onRematch}>
              <Play className="h-3.5 w-3.5" />
              <span>Start rematch</span>
            </Button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {sorted.map((p) => (
            <div
              key={p.playerId}
              className="rounded-lg border border-white/10 bg-[#101626] px-3 py-1.5 text-xs text-[#F5F7FF]"
            >
              {p.displayName}: <span className="font-mono text-[#36D9E8]">{p.score}</span>
              {state.answeredPlayerIds.includes(p.playerId) && !state.revealed && (
                <span className="ml-1.5 text-[#28C98A]">✓</span>
              )}
            </div>
          ))}
        </div>

        {q && (
          <div className="space-y-3 rounded-xl border border-white/10 bg-[#080B14] p-5">
            <div className="flex items-center gap-2 text-xs text-[#9AA7BC]">
              <span className="rounded bg-[#7657FF]/20 px-2 py-0.5 text-[#C4B5FD]">
                {q.category}
              </span>
              <span className="capitalize">{q.difficulty}</span>
            </div>
            <p className="font-display text-lg font-semibold text-[#F5F7FF]">{q.prompt}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt, idx) => {
                const isMine = state.myAnswer === idx;
                const isCorrect = state.revealed && q.correctIndex === idx;
                const isWrong = state.revealed && isMine && q.correctIndex !== idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={alreadyAnswered || state.revealed || state.phase === 'finished'}
                    onClick={() => onAction({ type: 'answer', optionIndex: idx })}
                    className={`rounded-lg border px-4 py-3 text-left text-sm transition ${
                      isCorrect
                        ? 'border-[#28C98A] bg-[#28C98A]/20 text-[#D5F5E7]'
                        : isWrong
                          ? 'border-[#FF5C72] bg-[#FF5C72]/20 text-[#FFE1E6]'
                          : isMine
                            ? 'border-[#36D9E8] bg-[#36D9E8]/15 text-[#F5F7FF]'
                            : 'border-white/12 bg-[#101626] text-[#F5F7FF] hover:border-[#7657FF]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {state.revealed && q.explanation && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#9AA7BC]">
                <p>{q.explanation}</p>
                {state.phase === 'playing' && (
                  <Button size="sm" onClick={() => onAction({ type: 'next_question' })}>
                    Next question
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (match.gameSlug === 'carrom') {
    const state = match.state as OnlineCarromMatchState;
    const activeSlot = state.players[state.carrom.turn];
    const isMyTurn = match.status === 'active' && activeSlot?.playerId === userId;
    const pockets = getCarromPockets();
    const winner = state.players.find((p) => p.playerId === state.winnerPlayerId);
    const strikerY = state.carrom.turn === 0 ? CARROM_BOARD_SIZE - 102 : 102;
    const aimRad = (carromAngleDeg * Math.PI) / 180;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#F5F7FF]">
              {state.phase === 'finished'
                ? state.isDraw
                  ? 'Carrom ended in a draw!'
                  : `${winner?.displayName ?? 'Player'} wins Carrom!`
                : state.carrom.lastMessage}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              {state.players[0]?.displayName} (White): {state.carrom.scores[0]} ·{' '}
              {state.players[1]?.displayName} (Black): {state.carrom.scores[1]} ·
              Server-authoritative physics
            </p>
          </div>
          {isHost && state.phase === 'finished' && (
            <Button size="sm" onClick={onRematch}>
              <Play className="h-3.5 w-3.5" />
              <span>Start rematch</span>
            </Button>
          )}
        </div>

        <svg
          viewBox={`0 0 ${CARROM_BOARD_SIZE} ${CARROM_BOARD_SIZE}`}
          className="mx-auto w-full max-w-[380px] rounded-2xl border-8 border-[#3B2314] bg-[#C59A62]"
        >
          {pockets.map((p, idx) => (
            <circle key={idx} cx={p.x} cy={p.y} r={24} fill="#05070D" />
          ))}
          <circle
            cx={CARROM_BOARD_SIZE / 2}
            cy={CARROM_BOARD_SIZE / 2}
            r={62}
            fill="none"
            stroke="#5A371E"
            strokeWidth={2}
            opacity={0.5}
          />
          {state.carrom.discs
            .filter((d) => !d.pocketed)
            .map((d) => (
              <circle
                key={d.id}
                cx={d.kind === 'striker' && isMyTurn ? carromStrikerX : d.x}
                cy={d.kind === 'striker' ? strikerY : d.y}
                r={d.radius}
                fill={
                  d.kind === 'white'
                    ? '#F5F7FF'
                    : d.kind === 'black'
                      ? '#1E293B'
                      : d.kind === 'queen'
                        ? '#EF4444'
                        : '#36D9E8'
                }
                stroke="rgba(255,255,255,0.45)"
                strokeWidth={1.5}
              />
            ))}
          {isMyTurn && (
            <line
              x1={carromStrikerX}
              y1={strikerY}
              x2={carromStrikerX + Math.cos(aimRad) * 95 * carromPower}
              y2={strikerY + Math.sin(aimRad) * 95 * carromPower}
              stroke="#F5B841"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
        </svg>

        {isMyTurn && (
          <div className="mx-auto flex max-w-md flex-col gap-3 rounded-xl border border-white/10 bg-[#080B14] p-4 text-xs text-[#9AA7BC]">
            <label className="flex items-center justify-between gap-3">
              <span>Striker X</span>
              <input
                type="range"
                min={115}
                max={CARROM_BOARD_SIZE - 115}
                value={carromStrikerX}
                onChange={(e) => setCarromStrikerX(Number(e.target.value))}
                className="flex-1 accent-[#36D9E8]"
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Aim ({carromAngleDeg}°)</span>
              <input
                type="range"
                min={-175}
                max={175}
                value={carromAngleDeg}
                onChange={(e) => setCarromAngleDeg(Number(e.target.value))}
                className="flex-1 accent-[#7657FF]"
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Power ({Math.round(carromPower * 100)}%)</span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={carromPower}
                onChange={(e) => setCarromPower(Number(e.target.value))}
                className="flex-1 accent-[#28C98A]"
              />
            </label>
            <Button
              size="sm"
              onClick={() =>
                onAction({
                  type: 'shoot',
                  strikerX: carromStrikerX,
                  angleRad: aimRad,
                  power: carromPower,
                })
              }
            >
              Shoot striker
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (match.gameSlug === 'pool') {
    const state = match.state as OnlinePoolMatchState;
    const activeSlot = state.players[state.pool.turn];
    const isMyTurn = match.status === 'active' && activeSlot?.playerId === userId;
    const pockets = getPoolPockets();
    const cue = state.pool.balls.find((b) => b.number === 0 && !b.pocketed);
    const winner = state.players.find((p) => p.playerId === state.winnerPlayerId);
    const aimRad = (poolAngleDeg * Math.PI) / 180;
    const ballFill = (n: number) => {
      if (n === 0) return '#FFFFFF';
      if (n === 8) return '#111827';
      const palette = ['#F59E0B', '#2563EB', '#DC2626', '#7C3AED', '#EA580C', '#059669', '#991B1B'];
      return palette[(n - 1) % palette.length];
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-[#F5F7FF]">
              {state.phase === 'finished'
                ? `${winner?.displayName ?? 'Player'} wins 8-Ball Pool!`
                : state.pool.lastMessage}
            </p>
            <p className="text-xs text-[#9AA7BC]">
              Turn: {activeSlot?.displayName ?? 'Player'} · Server-authoritative physics
            </p>
          </div>
          {isHost && state.phase === 'finished' && (
            <Button size="sm" onClick={onRematch}>
              <Play className="h-3.5 w-3.5" />
              <span>Start rematch</span>
            </Button>
          )}
        </div>

        <svg
          viewBox={`0 0 ${POOL_WIDTH} ${POOL_HEIGHT}`}
          className="mx-auto w-full max-w-[540px] rounded-2xl border-8 border-[#3B2314] bg-[#0F6B4B]"
        >
          {pockets.map((p, idx) => (
            <circle key={idx} cx={p.x} cy={p.y} r={20} fill="#05070D" />
          ))}
          {state.pool.balls
            .filter((b) => !b.pocketed)
            .map((b) => (
              <circle
                key={b.number}
                cx={b.x}
                cy={b.y}
                r={b.radius}
                fill={ballFill(b.number)}
                stroke={b.number >= 9 ? '#FFFFFF' : 'rgba(255,255,255,0.45)'}
                strokeWidth={b.number >= 9 ? 3 : 1}
              />
            ))}
          {isMyTurn && cue && (
            <line
              x1={cue.x}
              y1={cue.y}
              x2={cue.x + Math.cos(aimRad) * 115 * poolPower}
              y2={cue.y + Math.sin(aimRad) * 115 * poolPower}
              stroke="#36D9E8"
              strokeWidth={3}
              strokeDasharray="6 4"
            />
          )}
        </svg>

        {isMyTurn && (
          <div className="mx-auto flex max-w-md flex-col gap-3 rounded-xl border border-white/10 bg-[#080B14] p-4 text-xs text-[#9AA7BC]">
            <label className="flex items-center justify-between gap-3">
              <span>Aim ({poolAngleDeg}°)</span>
              <input
                type="range"
                min={-180}
                max={180}
                value={poolAngleDeg}
                onChange={(e) => setPoolAngleDeg(Number(e.target.value))}
                className="flex-1 accent-[#36D9E8]"
              />
            </label>
            <label className="flex items-center justify-between gap-3">
              <span>Power ({Math.round(poolPower * 100)}%)</span>
              <input
                type="range"
                min={0.2}
                max={1}
                step={0.05}
                value={poolPower}
                onChange={(e) => setPoolPower(Number(e.target.value))}
                className="flex-1 accent-[#28C98A]"
              />
            </label>
            <Button
              size="sm"
              onClick={() =>
                onAction({
                  type: 'shoot',
                  angleRad: aimRad,
                  power: poolPower,
                })
              }
            >
              Shoot cue ball
            </Button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
