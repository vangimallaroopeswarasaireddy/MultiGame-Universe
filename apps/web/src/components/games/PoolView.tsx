import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import {
  AI_BOT_NAMES,
  POOL_HEIGHT,
  POOL_WIDTH,
  createPoolState,
  getPoolPockets,
  pickPoolBotShot,
  placeCueBall,
  shootPoolCue,
  stepPoolPhysics,
  type PoolState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const POOL_BOT_NAME = AI_BOT_NAMES[1]; // Sai

const BALL_COLORS: Record<number, string> = {
  0: '#F8FAFC',
  1: '#EAB308',
  2: '#2563EB',
  3: '#DC2626',
  4: '#7C3AED',
  5: '#EA580C',
  6: '#16A34A',
  7: '#991B1B',
  8: '#0F172A',
  9: '#EAB308',
  10: '#2563EB',
  11: '#DC2626',
  12: '#7C3AED',
  13: '#EA580C',
  14: '#16A34A',
  15: '#991B1B',
};

export function PoolView({ onBack }: { onBack: () => void }) {
  const [vsAi, setVsAi] = useState(true);
  const [state, setState] = useState<PoolState>(() => createPoolState());
  const stateRef = useRef(state);
  const trackerRef = useRef<{ pocketed: number[]; firstHit: number | null }>({
    pocketed: [],
    firstHit: null,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const [aim, setAim] = useState<{ x: number; y: number } | null>(null);

  stateRef.current = state;

  const isBotTurn = vsAi && state.turn === 1 && state.phase === 'aiming';

  const resetRack = useCallback(() => {
    trackerRef.current = { pocketed: [], firstHit: null };
    draggingRef.current = false;
    setAim(null);
    setState(createPoolState());
  }, []);

  // Physics loop
  useEffect(() => {
    if (state.phase !== 'moving') return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const next = stepPoolPhysics(stateRef.current, dt, trackerRef.current);
      setState(next);
      if (next.phase === 'moving') {
        raf = requestAnimationFrame(tick);
      } else {
        trackerRef.current = { pocketed: [], firstHit: null };
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.phase]);

  // Solo AI turn (Sai controls Player 2 seat)
  useEffect(() => {
    if (!isBotTurn) return;
    const timer = window.setTimeout(() => {
      const shot = pickPoolBotShot(stateRef.current);
      const prepared = shot.cuePlace
        ? placeCueBall(stateRef.current, shot.cuePlace.x, shot.cuePlace.y)
        : stateRef.current;
      trackerRef.current = { pocketed: [], firstHit: null };
      setState(shootPoolCue(prepared, shot.angleRad, shot.power));
    }, 750);
    return () => window.clearTimeout(timer);
  }, [isBotTurn]);

  // Keyboard shortcut: R for new rack
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        resetRack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetRack]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, POOL_WIDTH, POOL_HEIGHT);

    ctx.fillStyle = '#2B1D14';
    ctx.fillRect(0, 0, POOL_WIDTH, POOL_HEIGHT);
    ctx.fillStyle = '#0F4C5C';
    ctx.fillRect(28, 28, POOL_WIDTH - 56, POOL_HEIGHT - 56);

    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(POOL_WIDTH * 0.25, 28);
    ctx.lineTo(POOL_WIDTH * 0.25, POOL_HEIGHT - 28);
    ctx.stroke();

    for (const p of getPoolPockets()) {
      ctx.fillStyle = '#080B14';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    const cue = state.balls.find((b) => b.number === 0);
    if (state.phase === 'aiming' && cue && aim) {
      const dx = cue.x - aim.x;
      const dy = cue.y - aim.y;
      const dist = Math.min(200, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#F5B841';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cue.x, cue.y);
      ctx.lineTo(cue.x + Math.cos(ang) * dist * 1.6, cue.y + Math.sin(ang) * dist * 1.6);
      ctx.stroke();
      ctx.restore();
    }

    for (const b of state.balls) {
      if (b.pocketed) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.number >= 9 ? '#F8FAFC' : BALL_COLORS[b.number];
      ctx.fill();

      if (b.number >= 9) {
        ctx.clip();
        ctx.fillStyle = BALL_COLORS[b.number];
        ctx.fillRect(b.x - b.radius, b.y - b.radius * 0.52, b.radius * 2, b.radius * 1.04);
      }

      ctx.strokeStyle = b.number === 0 ? '#36D9E8' : 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.stroke();

      if (b.number > 0) {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#080B14';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(b.number), b.x, b.y + 0.5);
      }
      ctx.restore();
    }
  }, [state, aim]);

  const toCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * POOL_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * POOL_HEIGHT,
    };
  };

  const cue = state.balls.find((b) => b.number === 0);
  const powerPct =
    cue && aim ? Math.round(Math.min(1, Math.hypot(cue.x - aim.x, cue.y - aim.y) / 200) * 100) : 0;

  const displayMessage = isBotTurn
    ? `${POOL_BOT_NAME} is aiming the cue ball...`
    : state.lastMessage.replace(/Player 2/g, vsAi ? POOL_BOT_NAME : 'Player 2');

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
              Pool / Billiards (8-Ball)
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Drag back from the cue ball to shoot · Click felt on ball-in-hand ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> new rack
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={vsAi ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setVsAi(true);
              resetRack();
            }}
          >
            vs {POOL_BOT_NAME}
          </Button>
          <Button
            variant={!vsAi ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => {
              setVsAi(false);
              resetRack();
            }}
          >
            Local 1v1
          </Button>
          <Button variant="secondary" size="sm" onClick={resetRack}>
            <RotateCcw className="h-4 w-4" />
            <span>New rack</span>
          </Button>
        </div>
      </div>

      <SurfaceCard className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className={state.turn === 0 ? 'font-bold text-[#F5B841]' : 'text-[#9AA7BC]'}>
              You ({state.groups[0] ?? 'open'})
            </span>
            <span className={state.turn === 1 ? 'font-bold text-[#36D9E8]' : 'text-[#9AA7BC]'}>
              {vsAi ? POOL_BOT_NAME : 'Player 2'} ({state.groups[1] ?? 'open'})
            </span>
          </div>
          <div className="flex items-center gap-3">
            {aim && (
              <span className="font-mono text-[#36D9E8] tabular-nums">Power {powerPct}%</span>
            )}
            <span className="text-[#D8E0F0]">{displayMessage}</span>
          </div>
        </div>

        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={POOL_WIDTH}
            height={POOL_HEIGHT}
            className={`aspect-[760/400] w-full max-w-[min(860px,calc((100vh-12.5rem)*1.9))] touch-none rounded-xl border border-white/15 ${
              isBotTurn ? 'cursor-wait' : 'cursor-crosshair'
            }`}
            onClick={(e) => {
              if (!state.ballInHand || state.phase !== 'aiming' || isBotTurn) return;
              const pt = toCanvasPoint(e);
              setState((prev) => placeCueBall(prev, pt.x, pt.y));
            }}
            onPointerDown={(e) => {
              if (state.phase !== 'aiming' || isBotTurn) return;
              draggingRef.current = true;
              setAim(toCanvasPoint(e));
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current || state.phase !== 'aiming' || isBotTurn) return;
              setAim(toCanvasPoint(e));
            }}
            onPointerUp={(e) => {
              if (!draggingRef.current || state.phase !== 'aiming' || isBotTurn) return;
              draggingRef.current = false;
              const pt = toCanvasPoint(e);
              if (cue) {
                const dx = cue.x - pt.x;
                const dy = cue.y - pt.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 16) {
                  trackerRef.current = { pocketed: [], firstHit: null };
                  setState((prev) =>
                    shootPoolCue(prev, Math.atan2(dy, dx), Math.min(1, dist / 200)),
                  );
                }
              }
              setAim(null);
            }}
          />
        </div>
      </SurfaceCard>
    </section>
  );
}
