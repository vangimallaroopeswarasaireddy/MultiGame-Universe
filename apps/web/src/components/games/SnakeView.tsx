import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import {
  SNAKE_SPEED_MS,
  createSnakeState,
  queueSnakeDirection,
  stepSnake,
  type SnakeDirection,
  type SnakeSpeed,
  type SnakeState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

export function SnakeView({ onBack }: { onBack: () => void }) {
  const [speed, setSpeed] = useState<SnakeSpeed>('classic');
  const [state, setState] = useState<SnakeState>(() => createSnakeState('classic'));

  useEffect(() => {
    if (state.phase !== 'playing') return;
    const id = window.setInterval(() => {
      setState((prev) => stepSnake(prev));
    }, SNAKE_SPEED_MS[speed]);
    return () => window.clearInterval(id);
  }, [state.phase, speed]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        setState((prev) => createSnakeState(speed, prev.bestScore));
        return;
      }
      const map: Record<string, SnakeDirection> = {
        arrowup: 'up',
        arrowdown: 'down',
        arrowleft: 'left',
        arrowright: 'right',
        w: 'up',
        s: 'down',
        a: 'left',
        d: 'right',
      };
      if (e.key === ' ') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          phase:
            prev.phase === 'playing'
              ? 'paused'
              : prev.phase === 'paused' || prev.phase === 'ready'
                ? 'playing'
                : prev.phase,
        }));
        return;
      }
      const dir = map[lower];
      if (!dir) return;
      e.preventDefault();
      setState((prev) => queueSnakeDirection(prev, dir));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [speed]);

  const restart = (nextSpeed: SnakeSpeed = speed) => {
    setSpeed(nextSpeed);
    setState((prev) => createSnakeState(nextSpeed, prev.bestScore));
  };

  const snakeSet = new Set(state.snake.map((p) => `${p.x},${p.y}`));
  const headKey = `${state.snake[0].x},${state.snake[0].y}`;
  const foodKey = `${state.food.x},${state.food.y}`;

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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">Snake</h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Arrows</kbd> / <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">WASD</kbd> steer · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Space</kbd> pause · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={state.phase === 'gameover'}
            onClick={() =>
              setState((prev) => ({
                ...prev,
                phase: prev.phase === 'playing' ? 'paused' : 'playing',
              }))
            }
          >
            {state.phase === 'playing' ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{state.phase === 'playing' ? 'Pause' : 'Start'}</span>
          </Button>
          <Button size="sm" onClick={() => restart()}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3 tabular-nums">
              <div className="rounded-xl bg-[#0C1220] p-3 text-center">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Score</p>
                <p className="font-display text-2xl font-bold text-[#36D9E8]">{state.score}</p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3 text-center">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Best</p>
                <p className="font-display text-2xl font-bold text-[#F5B841]">{state.bestScore}</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">Speed</p>
              <div className="grid grid-cols-3 gap-2">
                {(['slow', 'classic', 'turbo'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => restart(s)}
                    className={`h-9 rounded-lg border text-xs font-semibold capitalize ${
                      speed === s
                        ? 'border-[#36D9E8]/60 bg-[#36D9E8]/15 text-[#36D9E8]'
                        : 'border-white/10 bg-[#0C1220] text-[#9AA7BC] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-white/8 pt-4">
              <p className="text-center font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                Controls
              </p>
              <div className="grid grid-cols-3 gap-2">
                <div />
                <Button variant="secondary" size="sm" onClick={() => setState((p) => queueSnakeDirection(p, 'up'))} aria-label="Up">
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <div />
                <Button variant="secondary" size="sm" onClick={() => setState((p) => queueSnakeDirection(p, 'left'))} aria-label="Left">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setState((p) => queueSnakeDirection(p, 'down'))} aria-label="Down">
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => setState((p) => queueSnakeDirection(p, 'right'))} aria-label="Right">
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-8">
          <div className="mb-2.5 flex w-full max-w-[min(560px,calc((100vh-12rem)*1.25))] items-center justify-between text-xs text-[#9AA7BC]">
            <span>
              Length: <strong className="text-[#F5F7FF] tabular-nums">{state.snake.length}</strong>
            </span>
            <span className={state.phase === 'gameover' ? 'text-[#FF5C72] font-semibold' : 'text-[#28C98A]'}>
              {state.phase === 'ready'
                ? 'Press any direction or Start'
                : state.phase === 'paused'
                  ? 'Paused'
                  : state.phase === 'gameover'
                    ? `Game Over · Score ${state.score}`
                    : 'Running'}
            </span>
          </div>

          <div
            className="grid w-full max-w-[min(560px,calc((100vh-12rem)*1.25))] gap-[2px] rounded-xl border border-white/10 bg-[#080B14] p-2"
            style={{ gridTemplateColumns: `repeat(${state.width}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: state.width * state.height }).map((_, idx) => {
              const x = idx % state.width;
              const y = Math.floor(idx / state.width);
              const key = `${x},${y}`;
              const isHead = key === headKey;
              const isBody = !isHead && snakeSet.has(key);
              const isFood = key === foodKey;

              return (
                <div
                  key={key}
                  className={`aspect-square rounded-[3px] ${
                    isHead
                      ? 'bg-[#36D9E8]'
                      : isBody
                        ? 'bg-[#7657FF]'
                        : isFood
                          ? 'rounded-full bg-[#28C98A]'
                          : 'bg-[#101626]'
                  }`}
                />
              );
            })}
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}
