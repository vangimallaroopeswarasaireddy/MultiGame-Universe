import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import {
  BLOCK_BOARD_SIZE,
  canPlaceBlock,
  createBlockBlasterState,
  getClearingLinesPreview,
  placeBlockPiece,
  type BlockBlasterState,
  type BlockShape,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const COLOR_MAP: Record<number, string> = {
  1: 'bg-[#EF4444] border-[#FCA5A5]/60',
  2: 'bg-[#3B82F6] border-[#93C5FD]/60',
  3: 'bg-[#22C55E] border-[#86EFAC]/60',
  4: 'bg-[#F5B841] border-[#FDE68A]/60',
  5: 'bg-[#A855F7] border-[#D8B4FE]/60',
  6: 'bg-[#06B6D4] border-[#67E8F9]/60',
};

function PieceMiniGrid({
  shape,
  selected,
  onClick,
  slotLabel,
}: {
  shape: BlockShape | null;
  selected: boolean;
  onClick: () => void;
  slotLabel: string;
}) {
  if (!shape) {
    return (
      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-white/10 bg-[#080B14] font-mono text-[10px] text-[#4E5E7A]">
        Placed
      </div>
    );
  }

  const maxR = Math.max(...shape.cells.map(([r]) => r)) + 1;
  const maxC = Math.max(...shape.cells.map(([, c]) => c)) + 1;
  const cellSet = new Set(shape.cells.map(([r, c]) => `${r},${c}`));

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex h-24 cursor-pointer flex-col items-center justify-center rounded-xl border p-2 transition-colors ${
        selected
          ? 'border-[#36D9E8] bg-[#36D9E8]/15 ring-2 ring-[#36D9E8]/50'
          : 'border-white/12 bg-[#0C1220] hover:border-white/30'
      }`}
    >
      <span className="absolute top-1.5 left-2 font-mono text-[9px] text-[#9AA7BC]">
        {slotLabel}
      </span>
      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${maxC}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: maxR * maxC }).map((_, i) => {
          const r = Math.floor(i / maxC);
          const c = i % maxC;
          return (
            <div
              key={i}
              className={`h-3.5 w-3.5 rounded-[3px] border ${
                cellSet.has(`${r},${c}`)
                  ? COLOR_MAP[shape.color]
                  : 'border-transparent bg-transparent'
              }`}
            />
          );
        })}
      </div>
    </button>
  );
}

export function BlockBlasterView({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<BlockBlasterState>(() => createBlockBlasterState());
  const [selectedSlot, setSelectedSlot] = useState<number | null>(0);
  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);

  const selectedShape = selectedSlot !== null ? state.tray[selectedSlot] : null;

  const reset = useCallback(() => {
    setHoverCell(null);
    setSelectedSlot(0);
    setState((prev) => createBlockBlasterState(prev.bestScore));
  }, []);

  const handlePlace = useCallback(
    (row: number, col: number) => {
      if (selectedSlot === null || !state.tray[selectedSlot]) return;
      if (!canPlaceBlock(state.board, state.tray[selectedSlot]!, row, col)) return;
      setState((prev) => {
        const next = placeBlockPiece(prev, selectedSlot, row, col);
        const firstAvailable = next.tray.findIndex((p) => p !== null);
        setSelectedSlot(firstAvailable >= 0 ? firstAvailable : null);
        return next;
      });
    },
    [selectedSlot, state.board, state.tray],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        reset();
      } else if (e.key === '1' || e.key === '2' || e.key === '3') {
        const slot = Number(e.key) - 1;
        if (state.tray[slot]) setSelectedSlot(slot);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reset, state.tray]);

  const preview = useMemo(() => {
    if (!selectedShape || !hoverCell) {
      return { valid: false, cellKeys: new Set<string>(), clearRows: new Set<number>(), clearCols: new Set<number>() };
    }
    const valid = canPlaceBlock(state.board, selectedShape, hoverCell.row, hoverCell.col);
    const cellKeys = new Set<string>();
    for (const [dr, dc] of selectedShape.cells) {
      const r = hoverCell.row + dr;
      const c = hoverCell.col + dc;
      if (r >= 0 && r < BLOCK_BOARD_SIZE && c >= 0 && c < BLOCK_BOARD_SIZE) {
        cellKeys.add(`${r},${c}`);
      }
    }
    const clears = valid
      ? getClearingLinesPreview(state.board, selectedShape, hoverCell.row, hoverCell.col)
      : { rows: [], cols: [] };
    return {
      valid,
      cellKeys,
      clearRows: new Set(clears.rows),
      clearCols: new Set(clears.cols),
    };
  }, [selectedShape, hoverCell, state.board]);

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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">
              Block Blaster
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Endless high-score mode ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">1–3</kbd> select tray ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> new game
            </p>
          </div>
        </div>

        <Button size="sm" onClick={reset}>
          <RotateCcw className="h-4 w-4" />
          <span>New game</span>
        </Button>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-7">
          {state.gameOver && (
            <div className="mb-3 flex w-full max-w-[460px] items-center justify-between gap-3 rounded-xl border border-[#FF5C72]/40 bg-[#FF5C72]/15 px-4 py-2.5 text-sm text-[#FFC2CA]">
              <span>No tray piece fits. Final score: {state.score}</span>
              <Button size="sm" onClick={reset}>
                Play again
              </Button>
            </div>
          )}

          <div
            onMouseLeave={() => setHoverCell(null)}
            className="grid w-full max-w-[min(480px,calc(100vh-12rem))] grid-cols-8 gap-1 rounded-2xl border border-white/10 bg-[#080B14] p-2.5"
          >
            {state.board.map((val, idx) => {
              const r = Math.floor(idx / BLOCK_BOARD_SIZE);
              const c = idx % BLOCK_BOARD_SIZE;
              const isGhost = preview.cellKeys.has(`${r},${c}`);
              const willBlast = preview.clearRows.has(r) || preview.clearCols.has(c);

              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Row ${r + 1} Column ${c + 1}`}
                  onMouseEnter={() => setHoverCell({ row: r, col: c })}
                  onClick={() => handlePlace(r, c)}
                  className={`aspect-square rounded-md border transition-colors ${
                    willBlast
                      ? 'border-[#F5B841] bg-[#F5B841]/40'
                      : isGhost && preview.valid
                        ? 'border-[#36D9E8] bg-[#36D9E8]/35'
                        : isGhost && !preview.valid
                          ? 'border-[#FF5C72]/70 bg-[#FF5C72]/25'
                          : val > 0
                            ? COLOR_MAP[val]
                            : 'border-white/5 bg-[#101626] hover:border-white/15'
                  }`}
                />
              );
            })}
          </div>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-5">
          <SurfaceCard className="grid grid-cols-2 gap-3 p-4 text-center tabular-nums">
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Score</p>
              <p className="font-display text-2xl font-bold text-[#F5F7FF]">{state.score}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Best</p>
              <p className="font-display text-2xl font-bold text-[#F5B841]">{state.bestScore}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Lines Cleared</p>
              <p className="font-display text-xl font-bold text-[#36D9E8]">{state.linesCleared}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Combo Streak</p>
              <p className="font-display text-xl font-bold text-[#28C98A]">
                {state.streak > 0 ? `${state.streak}x` : '–'}
              </p>
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-3 p-4">
            <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
              Piece Tray (keys 1–3)
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {state.tray.map((shape, idx) => (
                <PieceMiniGrid
                  key={idx}
                  slotLabel={String(idx + 1)}
                  shape={shape}
                  selected={selectedSlot === idx && shape !== null}
                  onClick={() => {
                    if (shape) setSelectedSlot(idx);
                  }}
                />
              ))}
            </div>
            {state.lastBlastCount > 0 && (
              <p className="rounded-lg bg-[#28C98A]/15 px-3 py-2 text-center font-mono text-xs font-semibold text-[#28C98A]">
                Blasted {state.lastBlastCount} line{state.lastBlastCount === 1 ? '' : 's'}!
              </p>
            )}
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
