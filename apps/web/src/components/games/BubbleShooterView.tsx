import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RefreshCw, RotateCcw } from 'lucide-react';
import {
  BUBBLE_COLORS,
  BUBBLE_DANGER_Y,
  BUBBLE_HEIGHT,
  BUBBLE_RADIUS,
  BUBBLE_ROW_HEIGHT,
  BUBBLE_SHOOTER_X,
  BUBBLE_SHOOTER_Y,
  BUBBLE_WIDTH,
  MAX_CAMPAIGN_LEVEL,
  clampBubbleAngle,
  createBubbleShooterState,
  fireBubbleShot,
  getBubbleCenter,
  getBubbleLevelConfig,
  stepBubbleShot,
  swapShooterBubble,
  traceBubbleTrajectory,
  type BubbleShooterState,
} from '@multigame/game-engines';
import {
  getCampaignProgress,
  markCampaignLevelComplete,
  saveCampaignLastLevel,
  subscribeCampaignProgress,
  type GameCampaignProgress,
} from '../../lib/progression';
import { Button, SurfaceCard } from '../ui/DesignSystem';
import { CampaignLevelBar } from './CampaignLevelBar';

function drawGlossyBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  colorHex: string,
) {
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.35, r * 0.12, x, y, r);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.26, colorHex);
  grad.addColorStop(1, '#080B14');

  ctx.beginPath();
  ctx.arc(x, y, r - 0.8, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();
}

export function BubbleShooterView({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<GameCampaignProgress>(() =>
    getCampaignProgress('bubble-shooter'),
  );
  const [state, setState] = useState<BubbleShooterState>(() =>
    createBubbleShooterState(getCampaignProgress('bubble-shooter').lastLevel),
  );
  const stateRef = useRef(state);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [aimAngle, setAimAngle] = useState(-Math.PI / 2);
  const completedRef = useRef<number | null>(null);

  stateRef.current = state;

  const loadLevel = useCallback((lvl: number, keepScore = false) => {
    const safe = Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, lvl));
    completedRef.current = null;
    setProgress(saveCampaignLastLevel('bubble-shooter', safe));
    setState((prev) =>
      createBubbleShooterState(safe, prev.bestScore, keepScore ? prev.score : 0),
    );
  }, []);

  useEffect(() => {
    return subscribeCampaignProgress('bubble-shooter', setProgress);
  }, []);

  useEffect(() => {
    if (state.phase === 'won' && completedRef.current !== state.level) {
      completedRef.current = state.level;
      setProgress(markCampaignLevelComplete('bubble-shooter', state.level));
    }
  }, [state.phase, state.level]);

  useEffect(() => {
    if (state.phase !== 'moving') return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      const next = stepBubbleShot(stateRef.current, dt);
      setState(next);
      if (next.phase === 'moving') {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [state.phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (e.key === ' ') {
        e.preventDefault();
        setState((prev) => swapShooterBubble(prev));
      } else if (lower === 'r') {
        e.preventDefault();
        loadLevel(state.level, false);
      } else if (e.key === 'Enter' && state.phase === 'won' && state.level < MAX_CAMPAIGN_LEVEL) {
        e.preventDefault();
        loadLevel(state.level + 1, true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loadLevel, state.level, state.phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, BUBBLE_WIDTH, BUBBLE_HEIGHT);

    const bg = ctx.createLinearGradient(0, 0, 0, BUBBLE_HEIGHT);
    bg.addColorStop(0, '#0C1322');
    bg.addColorStop(1, '#080B14');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, BUBBLE_WIDTH, BUBBLE_HEIGHT);

    const ceilingY = 8 + state.ceilingOffsetRows * BUBBLE_ROW_HEIGHT;
    ctx.fillStyle = 'rgba(118,87,255,0.22)';
    ctx.fillRect(0, 0, BUBBLE_WIDTH, ceilingY);
    ctx.strokeStyle = '#7657FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, ceilingY);
    ctx.lineTo(BUBBLE_WIDTH, ceilingY);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255,92,114,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, BUBBLE_DANGER_Y);
    ctx.lineTo(BUBBLE_WIDTH, BUBBLE_DANGER_Y);
    ctx.stroke();
    ctx.restore();

    for (const b of state.bubbles) {
      const p = getBubbleCenter(b.row, b.col, state.ceilingOffsetRows);
      drawGlossyBubble(ctx, p.x, p.y, BUBBLE_RADIUS, BUBBLE_COLORS[b.color]);
    }

    if (state.phase === 'aiming') {
      const pts = traceBubbleTrajectory(state, aimAngle);
      ctx.save();
      ctx.setLineDash([5, 8]);
      ctx.strokeStyle = BUBBLE_COLORS[state.currentColor];
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i += 1) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (state.moving) {
      drawGlossyBubble(
        ctx,
        state.moving.x,
        state.moving.y,
        BUBBLE_RADIUS,
        BUBBLE_COLORS[state.moving.color],
      );
    }

    ctx.fillStyle = '#151E30';
    ctx.beginPath();
    ctx.arc(BUBBLE_SHOOTER_X, BUBBLE_SHOOTER_Y, BUBBLE_RADIUS + 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (state.phase !== 'moving') {
      drawGlossyBubble(
        ctx,
        BUBBLE_SHOOTER_X,
        BUBBLE_SHOOTER_Y,
        BUBBLE_RADIUS,
        BUBBLE_COLORS[state.currentColor],
      );
    }

    drawGlossyBubble(
      ctx,
      BUBBLE_SHOOTER_X - 66,
      BUBBLE_SHOOTER_Y + 8,
      14,
      BUBBLE_COLORS[state.nextColor],
    );
    ctx.fillStyle = '#9AA7BC';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT', BUBBLE_SHOOTER_X - 66, BUBBLE_SHOOTER_Y + 32);
  }, [state, aimAngle]);

  const angleFromPointer = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * BUBBLE_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * BUBBLE_HEIGHT;
    return clampBubbleAngle(Math.atan2(y - BUBBLE_SHOOTER_Y, x - BUBBLE_SHOOTER_X));
  };

  const cfg = getBubbleLevelConfig(state.level);

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-3.5 px-6 py-4">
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
              Bubble Shooter HD 3
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Aim &amp; click to shoot ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Space</kbd> / right-click swap ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> retry level
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setState((prev) => swapShooterBubble(prev))}
          >
            <RefreshCw className="h-4 w-4" />
            <span>Swap</span>
          </Button>
          <Button size="sm" onClick={() => loadLevel(state.level, false)}>
            <RotateCcw className="h-4 w-4" />
            <span>Retry</span>
          </Button>
        </div>
      </div>

      <CampaignLevelBar
        currentLevel={state.level}
        progress={progress}
        goalLabel={`Clear board (${cfg.colors} colors, drop every ${cfg.dropEvery})`}
        onSelectLevel={(lvl) => loadLevel(lvl, false)}
      />

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-8">
          {state.phase === 'won' && (
            <div className="mb-3 flex w-full max-w-[440px] items-center justify-between gap-3 rounded-xl border border-[#28C98A]/40 bg-[#28C98A]/15 px-4 py-2.5 text-sm text-[#D5F5E7]">
              <span>
                {state.level >= MAX_CAMPAIGN_LEVEL
                  ? 'All 270 levels cleared!'
                  : `Level ${state.level} cleared! Next unlocked.`}
              </span>
              {state.level < MAX_CAMPAIGN_LEVEL && (
                <Button size="sm" onClick={() => loadLevel(state.level + 1, true)}>
                  Next level
                </Button>
              )}
            </div>
          )}
          {state.phase === 'gameover' && (
            <div className="mb-3 flex w-full max-w-[440px] items-center justify-between gap-3 rounded-xl border border-[#FF5C72]/40 bg-[#FF5C72]/15 px-4 py-2.5 text-sm text-[#FFC2CA]">
              <span>Game Over · Score {state.score}</span>
              <Button size="sm" onClick={() => loadLevel(state.level, false)}>
                Retry level
              </Button>
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={BUBBLE_WIDTH}
            height={BUBBLE_HEIGHT}
            className="aspect-[480/560] w-full max-w-[min(420px,calc((100vh-13.5rem)*0.857))] cursor-crosshair touch-none rounded-xl border border-white/15"
            onMouseMove={(e) => {
              setAimAngle(angleFromPointer(e));
            }}
            onClick={(e) => {
              if (state.phase !== 'aiming') return;
              const ang = angleFromPointer(e);
              setAimAngle(ang);
              setState((prev) => fireBubbleShot(prev, ang));
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setState((prev) => swapShooterBubble(prev));
            }}
          />
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-4 p-5 tabular-nums">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Score</p>
                <p className="font-display text-2xl font-bold text-[#F5F7FF]">{state.score}</p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Best</p>
                <p className="font-display text-2xl font-bold text-[#F5B841]">{state.bestScore}</p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Colors</p>
                <p className="font-display text-xl font-bold text-[#36D9E8]">{cfg.colors}</p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Drop In</p>
                <p className="font-display text-xl font-bold text-[#FF5C72]">
                  {state.shotsUntilDrop} shots
                </p>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-white/8 pt-3 text-xs text-[#9AA7BC]">
              <p>
                Bubbles remaining:{' '}
                <strong className="text-[#F5F7FF]">{state.bubbles.length}</strong>
              </p>
              <p>
                Popped: <strong className="text-[#28C98A]">{state.poppedTotal}</strong> · Floating
                drops: <strong className="text-[#36D9E8]">{state.droppedTotal}</strong>
              </p>
            </div>

            <p className="rounded-xl border border-white/8 bg-[#0C1220] p-3 text-xs leading-relaxed text-[#D8E0F0]">
              {state.message}
            </p>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
