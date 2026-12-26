import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import {
  AI_BOT_NAMES,
  CARROM_BOARD_SIZE,
  createCarromState,
  getBaselineY,
  getCarromPockets,
  launchCarromShot,
  pickCarromBotShot,
  positionCarromStriker,
  stepCarromPhysics,
  type CarromDiscKind,
  type CarromState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const CARROM_BOT_NAME = AI_BOT_NAMES[0]; // Rohan

export function CarromView({ onBack }: { onBack: () => void }) {
  const [vsAi, setVsAi] = useState(true);
  const [state, setState] = useState<CarromState>(() => createCarromState());
  const stateRef = useRef(state);
  const pocketedRef = useRef<CarromDiscKind[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ x: number; y: number } | null>(null);
  const [aim, setAim] = useState<{ x: number; y: number } | null>(null);

  stateRef.current = state;

  const isBotTurn = vsAi && state.turn === 1 && state.phase === 'aiming';

  const resetBoard = useCallback(() => {
    pocketedRef.current = [];
    dragRef.current = null;
    setAim(null);
    setState(createCarromState());
  }, []);

  // Physics simulation loop
  useEffect(() => {
    if (state.phase !== 'moving') return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const next = stepCarromPhysics(stateRef.current, dt, pocketedRef.current);
      setState(next);
      if (next.phase === 'moving') {
        raf = requestAnimationFrame(tick);
      } else {
        pocketedRef.current = [];
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.phase]);

  // Solo AI turn (Rohan controls Black coins on seat 1)
  useEffect(() => {
    if (!isBotTurn) return;
    const timer = window.setTimeout(() => {
      const shot = pickCarromBotShot(stateRef.current);
      const positioned = positionCarromStriker(stateRef.current, shot.strikerX);
      pocketedRef.current = [];
      setState(launchCarromShot(positioned, shot.angleRad, shot.power));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [isBotTurn]);

  // Keyboard shortcuts: A/D or Left/Right slide striker, R resets
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'r') {
        e.preventDefault();
        resetBoard();
        return;
      }
      if (stateRef.current.phase !== 'aiming' || (vsAi && stateRef.current.turn === 1)) return;
      if (e.key === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        setState((prev) => positionCarromStriker(prev, prev.strikerX - 18));
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        setState((prev) => positionCarromStriker(prev, prev.strikerX + 18));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vsAi, resetBoard]);

  // Draw board canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = CARROM_BOARD_SIZE;
    ctx.clearRect(0, 0, s, s);

    ctx.fillStyle = '#3B281B';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#E5C69A';
    ctx.fillRect(22, 22, s - 44, s - 44);

    ctx.strokeStyle = 'rgba(80, 42, 24, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, 58, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 40, 40, 0.55)';
    ctx.strokeRect(112, getBaselineY(0) - 10, s - 224, 20);
    ctx.strokeRect(112, getBaselineY(1) - 10, s - 224, 20);

    for (const p of getCarromPockets()) {
      ctx.fillStyle = '#080B14';
      ctx.beginPath();
      ctx.arc(p.x, p.y, state.pocketRadius, 0, Math.PI * 2);
      ctx.fill();
    }

    const striker = state.discs.find((d) => d.kind === 'striker');
    if (state.phase === 'aiming' && striker && aim) {
      const dx = striker.x - aim.x;
      const dy = striker.y - aim.y;
      const len = Math.min(180, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = '#7657FF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(striker.x, striker.y);
      ctx.lineTo(striker.x + Math.cos(ang) * len * 1.45, striker.y + Math.sin(ang) * len * 1.45);
      ctx.stroke();
      ctx.restore();
    }

    for (const d of state.discs) {
      if (d.pocketed) continue;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
      ctx.fillStyle =
        d.kind === 'white'
          ? '#F8FAFC'
          : d.kind === 'black'
            ? '#1E293B'
            : d.kind === 'queen'
              ? '#DC2626'
              : '#7657FF';
      ctx.fill();
      ctx.lineWidth = d.kind === 'striker' ? 3 : 1.5;
      ctx.strokeStyle = d.kind === 'striker' ? '#36D9E8' : '#0F172A';
      ctx.stroke();
    }
  }, [state, aim]);

  const toCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CARROM_BOARD_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CARROM_BOARD_SIZE,
    };
  };

  const striker = state.discs.find((d) => d.kind === 'striker');
  const powerPct =
    striker && aim ? Math.round(Math.min(1, Math.hypot(striker.x - aim.x, striker.y - aim.y) / 180) * 100) : 0;

  const displayMessage = isBotTurn
    ? `${CARROM_BOT_NAME} is lining up a shot...`
    : state.lastMessage.replace(/Player 2 \(Black\)/g, vsAi ? `${CARROM_BOT_NAME} (Black)` : 'Player 2 (Black)');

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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">Carrom</h1>
            <p className="text-xs text-[#9AA7BC]">
              Drag back from the striker to shoot · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">A</kbd>/<kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">D</kbd> or Arrows slide · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={vsAi ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setVsAi(true);
              resetBoard();
            }}
          >
            vs {CARROM_BOT_NAME}
          </Button>
          <Button
            variant={!vsAi ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setVsAi(false);
              resetBoard();
            }}
          >
            Local 1v1
          </Button>
          <Button variant="secondary" size="sm" onClick={resetBoard}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-8">
          <canvas
            ref={canvasRef}
            width={CARROM_BOARD_SIZE}
            height={CARROM_BOARD_SIZE}
            className={`aspect-square w-full max-w-[min(510px,calc(100vh-12rem))] touch-none rounded-xl border border-white/15 ${
              isBotTurn ? 'cursor-wait' : 'cursor-crosshair'
            }`}
            onPointerDown={(e) => {
              if (state.phase !== 'aiming' || isBotTurn) return;
              const pt = toCanvasPoint(e);
              dragRef.current = pt;
              setAim(pt);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!dragRef.current || state.phase !== 'aiming' || isBotTurn) return;
              setAim(toCanvasPoint(e));
            }}
            onPointerUp={(e) => {
              if (!dragRef.current || state.phase !== 'aiming' || isBotTurn) return;
              const pt = toCanvasPoint(e);
              if (striker) {
                const dx = striker.x - pt.x;
                const dy = striker.y - pt.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 14) {
                  pocketedRef.current = [];
                  setState((prev) =>
                    launchCarromShot(prev, Math.atan2(dy, dx), Math.min(1, dist / 180)),
                  );
                }
              }
              dragRef.current = null;
              setAim(null);
            }}
          />
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-4 p-5">
            <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
              <div
                className={`rounded-xl border p-3 ${
                  state.turn === 0 && state.phase !== 'finished'
                    ? 'border-[#F5B841]/55 bg-[#F5B841]/10'
                    : 'border-white/8 bg-[#0C1220]'
                }`}
              >
                <p className="font-mono text-[10px] text-[#9AA7BC]">You (White)</p>
                <p className="font-display text-2xl font-bold text-[#F5F7FF]">{state.scores[0]}</p>
              </div>
              <div
                className={`rounded-xl border p-3 ${
                  state.turn === 1 && state.phase !== 'finished'
                    ? 'border-[#36D9E8]/55 bg-[#36D9E8]/10'
                    : 'border-white/8 bg-[#0C1220]'
                }`}
              >
                <p className="font-mono text-[10px] text-[#9AA7BC]">
                  {vsAi ? `${CARROM_BOT_NAME} (Black)` : 'P2 (Black)'}
                </p>
                <p className="font-display text-2xl font-bold text-[#36D9E8]">{state.scores[1]}</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between font-mono text-[10px] text-[#9AA7BC] uppercase">
                <label htmlFor="carrom-baseline">Striker position</label>
                <span className="text-[#36D9E8] tabular-nums">Power {powerPct}%</span>
              </div>
              <input
                id="carrom-baseline"
                type="range"
                min={115}
                max={CARROM_BOARD_SIZE - 115}
                value={state.strikerX}
                disabled={state.phase !== 'aiming' || isBotTurn}
                onChange={(e) => setState((prev) => positionCarromStriker(prev, Number(e.target.value)))}
                className="w-full accent-[#7657FF]"
              />
              <div className="h-1.5 overflow-hidden rounded-full bg-[#080B14]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#28C98A] via-[#F5B841] to-[#FF5C72] transition-[width] duration-75"
                  style={{ width: `${powerPct}%` }}
                />
              </div>
            </div>

            <p className="rounded-xl border border-white/8 bg-[#0C1220] p-3 text-xs leading-relaxed text-[#D8E0F0]">
              {displayMessage}
            </p>
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="text-[#F5B841]">Queen: {state.queenStatus.replace(/_/g, ' ')}</span>
              <span className="text-[#9AA7BC]">
                {state.turn === 0 ? 'Your turn' : vsAi ? `${CARROM_BOT_NAME}'s turn` : 'P2 turn'}
              </span>
            </div>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
