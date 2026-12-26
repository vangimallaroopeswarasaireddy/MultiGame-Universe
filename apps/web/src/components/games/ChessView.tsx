import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Copy, Flag, Handshake, RotateCcw, Undo2 } from 'lucide-react';
import {
  AI_BOT_NAMES,
  applyChessMove,
  createChessState,
  drawChessByAgreement,
  exportChessPgn,
  generateLegalChessMoves,
  pickChessBotMove,
  resignChess,
  undoChessMove,
  type ChessDifficulty,
  type ChessMove,
  type ChessPiece,
  type ChessState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const GLYPH: Record<ChessPiece['color'], Record<ChessPiece['type'], string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
};

export function ChessView({ onBack }: { onBack: () => void }) {
  const [vsAi, setVsAi] = useState(true);
  const [difficulty, setDifficulty] = useState<ChessDifficulty>('medium');
  const [state, setState] = useState<ChessState>(() => createChessState());
  const [selectedSq, setSelectedSq] = useState<number | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);

  const legalMoves = useMemo(() => generateLegalChessMoves(state), [state]);
  const movesFromSelected = useMemo(
    () => (selectedSq === null ? [] : legalMoves.filter((m) => m.from === selectedSq)),
    [legalMoves, selectedSq],
  );
  const targetSet = useMemo(
    () => new Set(movesFromSelected.map((m) => m.to)),
    [movesFromSelected],
  );

  // Bot plays Black
  useEffect(() => {
    if (
      !vsAi ||
      state.turn !== 'b' ||
      (state.status !== 'playing' && state.status !== 'check')
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      const move = pickChessBotMove(state, difficulty);
      if (move) {
        setState((prev) => applyChessMove(prev, move));
        setSelectedSq(null);
      }
    }, 320);

    return () => window.clearTimeout(timer);
  }, [vsAi, difficulty, state]);

  const handleSquareClick = (sq: number) => {
    if (state.status !== 'playing' && state.status !== 'check') return;
    if (vsAi && state.turn === 'b') return;

    if (selectedSq !== null) {
      const matchMoves = movesFromSelected.filter((m) => m.to === sq);
      if (matchMoves.length > 0) {
        // Auto-promote to Queen when promoting (standard quick play)
        const chosen: ChessMove =
          matchMoves.find((m) => m.promotion === 'q') ?? matchMoves[0];
        setState((prev) => applyChessMove(prev, chosen));
        setSelectedSq(null);
        return;
      }
    }

    const piece = state.board[sq];
    if (piece && piece.color === state.turn) {
      setSelectedSq(sq);
    } else {
      setSelectedSq(null);
    }
  };

  const lastMove = state.moves[state.moves.length - 1];
  const blackLabel = vsAi ? AI_BOT_NAMES[3] : 'Black';
  const drawLabel =
    state.drawReason === 'threefold_repetition'
      ? 'Draw by threefold repetition'
      : state.drawReason === 'fifty_move'
        ? 'Draw by 50-move rule'
        : state.drawReason === 'insufficient_material'
          ? 'Draw (insufficient material)'
          : state.drawReason === 'agreement'
            ? 'Draw by agreement'
            : 'Draw';
  const statusText =
    state.status === 'checkmate'
      ? `Checkmate — ${state.winner === 'w' ? 'White' : blackLabel} wins!`
      : state.status === 'resigned'
        ? `Resigned — ${state.winner === 'w' ? 'White' : blackLabel} wins!`
        : state.status === 'stalemate'
          ? 'Stalemate — draw'
          : state.status === 'draw'
            ? drawLabel
            : state.status === 'check'
              ? `${state.turn === 'w' ? 'White' : blackLabel} is in CHECK`
              : `${state.turn === 'w' ? 'White' : blackLabel} to move`;
  const isActive = state.status === 'playing' || state.status === 'check';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'r') {
        e.preventDefault();
        setSelectedSq(null);
        setState(createChessState());
      } else if (key === 'z') {
        e.preventDefault();
        setSelectedSq(null);
        setState((prev) =>
          prev.history.length === 0
            ? prev
            : vsAi && prev.history.length >= 2
              ? undoChessMove(undoChessMove(prev))
              : undoChessMove(prev),
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vsAi]);

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-2.5 py-1.5 text-xs font-medium text-[#9AA7BC] hover:text-[#F5F7FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Games</span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">Chess</h1>
            <p className="text-xs text-[#9AA7BC]">
              Full FIDE rules · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Z</kbd> undo · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> new game
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={state.history.length === 0}
            onClick={() => {
              setSelectedSq(null);
              setState((prev) =>
                vsAi && prev.history.length >= 2
                  ? undoChessMove(undoChessMove(prev))
                  : undoChessMove(prev),
              );
            }}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setSelectedSq(null);
              setState(createChessState());
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>New game</span>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center p-4 lg:col-span-8">
          <div className="mb-2.5 flex w-full max-w-[min(510px,calc(100vh-12rem))] items-center justify-between text-xs">
            <span className="font-semibold text-[#F5F7FF]">{statusText}</span>
            <span className="font-mono text-[#9AA7BC]">
              {vsAi ? `Black: ${AI_BOT_NAMES[3]}` : 'Local 1v1'}
            </span>
          </div>

          <div className="grid w-full max-w-[min(510px,calc(100vh-12rem))] grid-cols-8 overflow-hidden rounded-xl border-2 border-white/15">
            {state.board.map((piece, sq) => {
              const r = Math.floor(sq / 8);
              const c = sq % 8;
              const isLight = (r + c) % 2 === 0;
              const isSelected = selectedSq === sq;
              const isTarget = targetSet.has(sq);
              const isLast = lastMove?.from === sq || lastMove?.to === sq;

              return (
                <button
                  key={sq}
                  type="button"
                  onClick={() => handleSquareClick(sq)}
                  aria-label={`Square ${sq}`}
                  className={`relative flex aspect-square items-center justify-center text-3xl select-none sm:text-4xl ${
                    isSelected
                      ? 'bg-[#7657FF]/65'
                      : isLast
                        ? 'bg-[#F5B841]/30'
                        : isLight
                          ? 'bg-[#2A3752]'
                          : 'bg-[#121B2E]'
                  }`}
                >
                  {piece && (
                    <span
                      className={
                        piece.color === 'w'
                          ? 'text-[#F5F7FF] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]'
                          : 'text-[#080B14] drop-shadow-[0_0_2px_rgba(255,255,255,0.45)]'
                      }
                    >
                      {GLYPH[piece.color][piece.type]}
                    </span>
                  )}
                  {isTarget && (
                    <span
                      className={`pointer-events-none absolute rounded-full ${
                        piece
                          ? 'inset-1 border-2 border-[#36D9E8]'
                          : 'h-3 w-3 bg-[#36D9E8]/80'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-2">
              <Button variant={vsAi ? 'primary' : 'secondary'} size="sm" onClick={() => setVsAi(true)}>
                vs {AI_BOT_NAMES[3]}
              </Button>
              <Button variant={!vsAi ? 'primary' : 'secondary'} size="sm" onClick={() => setVsAi(false)}>
                Local 1v1
              </Button>
            </div>
            {vsAi && (
              <div className="grid grid-cols-3 gap-1.5">
                {(['easy', 'medium', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`h-9 rounded-lg border text-xs font-semibold capitalize ${
                      difficulty === d
                        ? 'border-[#36D9E8]/60 bg-[#36D9E8]/15 text-[#36D9E8]'
                        : 'border-white/10 bg-[#0C1220] text-[#9AA7BC]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-white/8 pt-3">
              <Button
                variant="secondary"
                size="sm"
                disabled={!isActive}
                onClick={() => setState((prev) => resignChess(prev, prev.turn))}
                className="flex-1"
              >
                <Flag className="h-3.5 w-3.5 text-[#FF5C72]" />
                <span>Resign</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={!isActive}
                onClick={() => setState((prev) => drawChessByAgreement(prev))}
                className="flex-1"
              >
                <Handshake className="h-3.5 w-3.5 text-[#F5B841]" />
                <span>Draw</span>
              </Button>
            </div>

            <div className="space-y-1.5 border-t border-white/8 pt-3 text-xs text-[#9AA7BC]">
              <p>
                Captured by White:{' '}
                <span className="text-base text-[#F5F7FF]">
                  {state.capturedByWhite.map((t) => GLYPH.b[t]).join(' ') || '—'}
                </span>
              </p>
              <p>
                Captured by Black:{' '}
                <span className="text-base text-[#F5F7FF]">
                  {state.capturedByBlack.map((t) => GLYPH.w[t]).join(' ') || '—'}
                </span>
              </p>
            </div>
          </SurfaceCard>

          <SurfaceCard className="max-h-60 overflow-y-auto p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                Move history ({state.moves.length} ply)
              </p>
              <button
                type="button"
                disabled={state.moves.length === 0}
                onClick={() => {
                  const pgn = exportChessPgn(state);
                  if (!pgn) return;
                  navigator.clipboard?.writeText(pgn).catch(() => undefined);
                  setCopiedPgn(true);
                  window.setTimeout(() => setCopiedPgn(false), 1800);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0C1220] px-2 py-1 font-mono text-[10px] text-[#36D9E8] hover:border-[#36D9E8]/50 disabled:opacity-40"
              >
                {copiedPgn ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedPgn ? 'Copied' : 'Copy PGN'}</span>
              </button>
            </div>
            <div className="space-y-1 font-mono text-xs text-[#D8E0F0] tabular-nums">
              {Array.from({ length: Math.ceil(state.moves.length / 2) }).map((_, turnIdx) => {
                const whiteMove = state.moves[turnIdx * 2];
                const blackMove = state.moves[turnIdx * 2 + 1];
                return (
                  <div
                    key={turnIdx}
                    className="grid grid-cols-[2rem_1fr_1fr] gap-2 rounded bg-[#0C1220] px-2.5 py-1"
                  >
                    <span className="text-[#9AA7BC]">{turnIdx + 1}.</span>
                    <span>{whiteMove?.notation ?? ''}</span>
                    <span className="text-[#36D9E8]">{blackMove?.notation ?? ''}</span>
                  </div>
                );
              })}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
