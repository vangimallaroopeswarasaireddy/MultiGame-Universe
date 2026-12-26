import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Undo2 } from 'lucide-react';
import {
  createGame2048State,
  getMaxTile2048,
  moveGame2048,
  undoGame2048,
  type Direction2048,
  type Game2048State,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const TILE_STYLE: Record<number, string> = {
  0: 'bg-[#0C1220] border-white/5 text-transparent',
  2: 'bg-[#172136] border-white/10 text-[#F5F7FF]',
  4: 'bg-[#1F2D4B] border-white/15 text-[#F5F7FF]',
  8: 'bg-[#293E6B] border-[#258BFF]/40 text-[#F5F7FF]',
  16: 'bg-[#2559B8] border-[#258BFF]/60 text-[#F5F7FF]',
  32: 'bg-[#258BFF] border-[#36D9E8]/50 text-[#F5F7FF]',
  64: 'bg-[#4E42D9] border-[#7657FF]/60 text-[#F5F7FF]',
  128: 'bg-[#6A4DF2] border-[#9B6BFF]/60 text-[#F5F7FF]',
  256: 'bg-[#7657FF] border-[#36D9E8]/60 text-[#F5F7FF]',
  512: 'bg-[#0D9488] border-[#36D9E8]/70 text-[#F5F7FF]',
  1024: 'bg-[#B45309] border-[#F5B841]/70 text-[#F5F7FF]',
  2048: 'bg-[#F5B841] border-[#FDE68A] text-[#080B14]',
};

export function Game2048View({ onBack }: { onBack: () => void }) {
  const [state, setState] = useState<Game2048State>(() => createGame2048State());

  const slide = useCallback((dir: Direction2048) => {
    setState((prev) => moveGame2048(prev, dir));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        setState((prev) => createGame2048State(prev.bestScore));
        return;
      }
      if (lower === 'z') {
        e.preventDefault();
        setState((prev) => undoGame2048(prev));
        return;
      }
      const keyMap: Record<string, Direction2048> = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowleft: 'left',
        arrowright: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      };
      const dir = keyMap[lower];
      if (!dir) return;
      e.preventDefault();
      slide(dir);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slide]);

  const maxTile = getMaxTile2048(state.board);

  return (
    <section className="mg-page-enter mx-auto max-w-5xl space-y-4 px-6 py-5">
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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">2048</h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Arrows</kbd> / <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">WASD</kbd> slide · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Z</kbd> undo · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> new game
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={state.history.length === 0}
            onClick={() => setState((prev) => undoGame2048(prev))}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </Button>
          <Button
            size="sm"
            onClick={() => setState((prev) => createGame2048State(prev.bestScore))}
          >
            <RotateCcw className="h-4 w-4" />
            <span>New game</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-4">
          <SurfaceCard className="grid grid-cols-2 gap-3 p-4 tabular-nums">
            <div className="rounded-xl bg-[#0C1220] p-3 text-center">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Score</p>
              <p className="mt-0.5 font-display text-xl font-bold text-[#F5F7FF]">{state.score}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3 text-center">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Best</p>
              <p className="mt-0.5 font-display text-xl font-bold text-[#F5B841]">{state.bestScore}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3 text-center">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Moves</p>
              <p className="mt-0.5 font-display text-lg font-semibold text-[#36D9E8]">{state.moves}</p>
            </div>
            <div className="rounded-xl bg-[#0C1220] p-3 text-center">
              <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Top Tile</p>
              <p className="mt-0.5 font-display text-lg font-semibold text-[#28C98A]">{maxTile}</p>
            </div>
          </SurfaceCard>

          <SurfaceCard className="space-y-2 p-4">
            <p className="text-center font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
              Directional Pad
            </p>
            <div className="grid grid-cols-3 gap-2">
              <div />
              <Button variant="secondary" size="sm" onClick={() => slide('up')} aria-label="Move up">
                <ArrowUp className="h-4 w-4" />
              </Button>
              <div />
              <Button variant="secondary" size="sm" onClick={() => slide('left')} aria-label="Move left">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => slide('down')} aria-label="Move down">
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button variant="secondary" size="sm" onClick={() => slide('right')} aria-label="Move right">
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard className="flex flex-col items-center justify-center p-5 md:col-span-8">
          {state.won && !state.keepPlaying && (
            <div className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-[#F5B841]/40 bg-[#F5B841]/15 px-4 py-3 text-sm text-[#FDE68A]">
              <span>You reached 2048!</span>
              <Button
                size="sm"
                onClick={() => setState((prev) => ({ ...prev, keepPlaying: true }))}
              >
                Keep playing
              </Button>
            </div>
          )}

          {state.over && (
            <div className="mb-4 flex w-full items-center justify-between gap-3 rounded-xl border border-[#FF5C72]/40 bg-[#FF5C72]/15 px-4 py-3 text-sm text-[#FFC2CA]">
              <span>No legal moves remaining. Final score: {state.score}</span>
              <Button
                size="sm"
                onClick={() => setState((prev) => createGame2048State(prev.bestScore))}
              >
                Try again
              </Button>
            </div>
          )}

          <div
            role="grid"
            aria-label="2048 board"
            className="grid w-full max-w-[min(420px,calc(100vh-12rem))] grid-cols-4 gap-2.5 rounded-2xl border border-white/10 bg-[#080B14] p-3"
          >
            {state.board.map((val, idx) => (
              <div
                key={idx}
                className={`flex aspect-square items-center justify-center rounded-xl border font-display font-bold tabular-nums transition-colors duration-100 ${
                  TILE_STYLE[val] ?? 'bg-[#F5B841] border-[#FDE68A] text-[#080B14]'
                } ${val >= 1024 ? 'text-xl' : val >= 128 ? 'text-2xl' : 'text-3xl'}`}
              >
                {val > 0 ? val : ''}
              </div>
            ))}
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}
