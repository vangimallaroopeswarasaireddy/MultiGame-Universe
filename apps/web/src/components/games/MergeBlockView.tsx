import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import {
  areAdjacentCells,
  computeMergedValue,
  createMergeBlockState,
  findBestMergeHint,
  getMergeCluster,
  mergeBlockCluster,
  undoMergeBlock,
  type MergeBlockSize,
  type MergeBlockState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const MERGE_SIZES: readonly MergeBlockSize[] = [4, 5, 6, 8];

const BLOCK_STYLE: Record<number, string> = {
  2: 'bg-[#172136] border-white/15 text-[#F5F7FF]',
  4: 'bg-[#1F3561] border-[#3B82F6]/45 text-[#DBEAFE]',
  8: 'bg-[#0F4C5C] border-[#36D9E8]/55 text-[#CFFAFE]',
  16: 'bg-[#166534] border-[#28C98A]/60 text-[#DCFCE7]',
  32: 'bg-[#5B21B6] border-[#A855F7]/65 text-[#F3E8FF]',
  64: 'bg-[#9A3412] border-[#FB923C]/65 text-[#FFEDD5]',
  128: 'bg-[#B45309] border-[#F5B841]/75 text-[#FEF3C7]',
  256: 'bg-[#BE123C] border-[#FB7185]/75 text-[#FFE4E6]',
  512: 'bg-[#7657FF] border-[#C4B5FD]/80 text-[#FFFFFF]',
  1024: 'bg-[#0D9488] border-[#5EEAD4]/85 text-[#FFFFFF]',
  2048: 'bg-[#F5B841] border-[#FDE68A] text-[#080B14]',
};

export function MergeBlockView({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<MergeBlockState>(() => createMergeBlockState(4));
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hintIndices, setHintIndices] = useState<number[]>([]);
  const [dragChain, setDragChain] = useState<number[]>([]);
  const draggingRef = useRef(false);
  const dragChainRef = useRef<number[]>([]);

  dragChainRef.current = dragChain;

  const switchMode = useCallback((nextSize: MergeBlockSize) => {
    setHoverIdx(null);
    setHintIndices([]);
    setDragChain([]);
    draggingRef.current = false;
    setState((prev) => createMergeBlockState(nextSize, prev.bestScores));
  }, []);

  const resetCurrent = useCallback(() => {
    setHoverIdx(null);
    setHintIndices([]);
    setDragChain([]);
    draggingRef.current = false;
    setState((prev) => createMergeBlockState(prev.size, prev.bestScores));
  }, []);

  useEffect(() => {
    const finishDrag = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      const chain = dragChainRef.current;
      setDragChain([]);
      if (chain.length >= 2) {
        const target = chain[chain.length - 1];
        setHintIndices([]);
        setState((prev) => mergeBlockCluster(prev, target, chain));
      } else if (chain.length === 1) {
        setHintIndices([]);
        setState((prev) => mergeBlockCluster(prev, chain[0]));
      }
    };
    window.addEventListener('pointerup', finishDrag);
    return () => window.removeEventListener('pointerup', finishDrag);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        resetCurrent();
      } else if (lower === 'z') {
        e.preventDefault();
        setHintIndices([]);
        setState((prev) => undoMergeBlock(prev));
      } else if (lower === 'h') {
        e.preventDefault();
        setHintIndices(findBestMergeHint(state));
      } else if (lower === 'm') {
        e.preventDefault();
        const nextIdx = (MERGE_SIZES.indexOf(state.size) + 1) % MERGE_SIZES.length;
        switchMode(MERGE_SIZES[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetCurrent, state, switchMode]);

  const hoverCluster = useMemo(() => {
    if (dragChain.length > 0 || hoverIdx === null || state.gameOver) return [];
    const cluster = getMergeCluster(state.board, state.size, hoverIdx);
    return cluster.length >= 2 ? cluster : [];
  }, [dragChain.length, hoverIdx, state.board, state.gameOver, state.size]);

  const activeSet = useMemo(() => {
    if (dragChain.length > 0) return new Set(dragChain);
    return new Set(hoverCluster);
  }, [dragChain, hoverCluster]);

  const hintSet = useMemo(() => new Set(hintIndices), [hintIndices]);

  const previewInfo = useMemo(() => {
    const list = dragChain.length >= 2 ? dragChain : hoverCluster;
    if (list.length < 2) return null;
    const base = state.board[list[0]];
    if (!base) return null;
    return {
      count: list.length,
      base,
      result: computeMergedValue(base, list.length),
    };
  }, [dragChain, hoverCluster, state.board]);

  const handlePointerDown = (idx: number) => {
    if (state.gameOver || !state.board[idx]) return;
    draggingRef.current = true;
    setDragChain([idx]);
  };

  const handlePointerEnter = (idx: number) => {
    setHoverIdx(idx);
    if (!draggingRef.current) return;
    setDragChain((prev) => {
      if (prev.length === 0) return [idx];
      const last = prev[prev.length - 1];
      if (idx === last) return prev;
      if (prev.length >= 2 && idx === prev[prev.length - 2]) {
        return prev.slice(0, -1);
      }
      if (prev.includes(idx)) return prev;
      if (state.board[idx] !== state.board[prev[0]]) return prev;
      if (!areAdjacentCells(state.size, last, idx)) return prev;
      return [...prev, idx];
    });
  };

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
              Merge Block
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Endless high-score mode ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">M</kbd> 4×4–8×8 ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">H</kbd> hint ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Z</kbd> undo ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/12 bg-[#101626] p-0.5">
            {MERGE_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => switchMode(sz)}
                className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  state.size === sz
                    ? 'bg-[#7657FF] text-[#F5F7FF]'
                    : 'text-[#9AA7BC] hover:text-[#F5F7FF]'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={state.gameOver}
            onClick={() => setHintIndices(findBestMergeHint(state))}
          >
            <Lightbulb className="h-4 w-4 text-[#F5B841]" />
            <span>Hint</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={state.history.length === 0}
            onClick={() => {
              setHintIndices([]);
              setState((prev) => undoMergeBlock(prev));
            }}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </Button>
          <Button size="sm" onClick={resetCurrent}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-8">
          <div className="mb-2.5 flex h-7 w-full max-w-[min(480px,calc(100vh-12rem))] items-center justify-between text-xs">
            <span className="font-mono text-[#9AA7BC]">
              Mode:{' '}
              <strong className="text-[#36D9E8]">
                {state.size}×{state.size} Grid
              </strong>
            </span>
            {previewInfo ? (
              <span className="rounded-full border border-[#F5B841]/50 bg-[#F5B841]/15 px-3 py-0.5 font-mono font-semibold text-[#FDE68A] tabular-nums">
                {previewInfo.count} × {previewInfo.base} → {previewInfo.result}
              </span>
            ) : state.lastMergeInfo ? (
              <span className="font-mono text-[#28C98A] tabular-nums">
                +{state.lastMergeInfo.gained} ({state.lastMergeInfo.count}×
                {state.lastMergeInfo.fromValue}→{state.lastMergeInfo.toValue})
              </span>
            ) : (
              <span className="text-[#9AA7BC]">Hover or drag matching blocks</span>
            )}
          </div>

          {state.gameOver && (
            <div className="mb-3 flex w-full max-w-[min(480px,calc(100vh-12rem))] items-center justify-between gap-3 rounded-xl border border-[#FF5C72]/40 bg-[#FF5C72]/15 px-4 py-2.5 text-sm text-[#FFC2CA]">
              <span>No matching pairs left. Final score: {state.score}</span>
              <Button size="sm" onClick={resetCurrent}>
                Try again
              </Button>
            </div>
          )}

          <div
            onPointerLeave={() => setHoverIdx(null)}
            className={`grid w-full max-w-[min(480px,calc(100vh-12rem))] select-none touch-none rounded-2xl border border-white/10 bg-[#080B14] p-2.5 ${
              state.size === 8 ? 'gap-1' : state.size === 6 ? 'gap-1.5' : 'gap-2'
            }`}
            style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
          >
            {state.board.map((val, idx) => {
              const isHighlighted = activeSet.has(idx);
              const isHint = hintSet.has(idx);
              const style =
                BLOCK_STYLE[val] ?? 'bg-[#F5B841] border-[#FDE68A] text-[#080B14]';
              const textSize =
                state.size === 8
                  ? val >= 1024
                    ? 'text-[10px]'
                    : val >= 128
                      ? 'text-xs'
                      : 'text-sm'
                  : state.size === 6
                    ? val >= 1024
                      ? 'text-xs'
                      : val >= 128
                        ? 'text-sm'
                        : 'text-base'
                    : state.size === 5
                      ? val >= 1024
                        ? 'text-sm'
                        : val >= 128
                          ? 'text-base'
                          : 'text-xl'
                      : val >= 1024
                        ? 'text-xl'
                        : val >= 128
                          ? 'text-2xl'
                          : 'text-3xl';

              return (
                <button
                  key={`${state.size}-${idx}`}
                  type="button"
                  aria-label={`Cell ${idx + 1} value ${val}`}
                  onPointerDown={() => handlePointerDown(idx)}
                  onPointerEnter={() => handlePointerEnter(idx)}
                  className={`flex aspect-square cursor-pointer items-center justify-center border font-display font-bold tabular-nums transition-transform duration-100 ${
                    state.size === 8 ? 'rounded-md' : 'rounded-xl border-2'
                  } ${style} ${textSize} ${
                    isHighlighted
                      ? 'scale-[0.95] ring-2 ring-[#F5B841] ring-offset-1 ring-offset-[#080B14]'
                      : isHint
                        ? 'ring-2 ring-[#36D9E8] ring-offset-1 ring-offset-[#080B14]'
                        : ''
                  }`}
                >
                  {val}
                </button>
              );
            })}
          </div>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="grid grid-cols-2 gap-3 p-5 text-center tabular-nums">
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Score</p>
              <p className="font-display text-2xl font-bold text-[#F5F7FF]">{state.score}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">
                Best ({state.size}×{state.size})
              </p>
              <p className="font-display text-2xl font-bold text-[#F5B841]">
                {state.bestScores[state.size]}
              </p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Top Block</p>
              <p className="font-display text-xl font-bold text-[#28C98A]">{state.maxTile}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Moves</p>
              <p className="font-display text-xl font-bold text-[#36D9E8]">{state.moves}</p>
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-2 p-5 text-xs leading-relaxed text-[#9AA7BC]">
            <p className="font-mono text-[10px] tracking-widest text-[#F5B841] uppercase">
              Merge Scaling
            </p>
            <p>
              <strong className="text-[#F5F7FF]">2 blocks</strong> double once (2+2 → 4).{' '}
              <strong className="text-[#F5F7FF]">3 blocks</strong> jump two tiers (2+2+2 → 8).{' '}
              <strong className="text-[#F5F7FF]">4+ blocks</strong> trigger big chain jumps!
            </p>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
