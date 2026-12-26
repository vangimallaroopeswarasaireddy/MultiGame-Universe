import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Lightbulb,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import {
  MAX_CAMPAIGN_LEVEL,
  canArrowEscape,
  clickArrowTile,
  createArrowPuzzleState,
  findArrowHintIndex,
  getArrowLevelConfig,
  undoArrowMove,
  type ArrowDirection,
  type ArrowPuzzleState,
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

const DIR_STYLE: Record<ArrowDirection, string> = {
  up: 'border-[#36D9E8]/45 bg-[#36D9E8]/15 text-[#36D9E8] hover:bg-[#36D9E8]/25',
  down: 'border-[#7657FF]/45 bg-[#7657FF]/15 text-[#C4B5FD] hover:bg-[#7657FF]/25',
  left: 'border-[#F5B841]/45 bg-[#F5B841]/15 text-[#FDE68A] hover:bg-[#F5B841]/25',
  right: 'border-[#28C98A]/45 bg-[#28C98A]/15 text-[#6EE7B7] hover:bg-[#28C98A]/25',
};

function ArrowIcon({ dir, size }: { dir: ArrowDirection; size: number }) {
  const cls = size >= 7 ? 'h-4 w-4 stroke-[2.4]' : size >= 6 ? 'h-5 w-5 stroke-[2.4]' : 'h-6 w-6 stroke-[2.5]';
  if (dir === 'up') return <ArrowUp className={cls} />;
  if (dir === 'down') return <ArrowDown className={cls} />;
  if (dir === 'left') return <ArrowLeft className={cls} />;
  return <ArrowRight className={cls} />;
}

export function ArrowPuzzleView({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<GameCampaignProgress>(() =>
    getCampaignProgress('arrow-puzzle'),
  );
  const [state, setState] = useState<ArrowPuzzleState>(() =>
    createArrowPuzzleState(getCampaignProgress('arrow-puzzle').lastLevel),
  );
  const [hintIdx, setHintIdx] = useState<number | null>(null);
  const completedRef = useRef<number | null>(null);

  const loadLevel = useCallback((lvl: number) => {
    const safe = Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, lvl));
    completedRef.current = null;
    setHintIdx(null);
    setProgress(saveCampaignLastLevel('arrow-puzzle', safe));
    setState(createArrowPuzzleState(safe));
  }, []);

  useEffect(() => {
    return subscribeCampaignProgress('arrow-puzzle', setProgress);
  }, []);

  useEffect(() => {
    if (state.phase === 'won' && completedRef.current !== state.level) {
      completedRef.current = state.level;
      setProgress(markCampaignLevelComplete('arrow-puzzle', state.level));
    }
  }, [state.phase, state.level]);

  const handleTile = useCallback((idx: number) => {
    setHintIdx(null);
    setState((prev) => clickArrowTile(prev, idx));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        loadLevel(state.level);
      } else if (lower === 'z') {
        e.preventDefault();
        setHintIdx(null);
        setState((prev) => undoArrowMove(prev));
      } else if (lower === 'h') {
        e.preventDefault();
        setHintIdx(findArrowHintIndex(state));
      } else if (e.key === 'Enter' && state.phase === 'won' && state.level < MAX_CAMPAIGN_LEVEL) {
        e.preventDefault();
        loadLevel(state.level + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [loadLevel, state]);

  const cfg = getArrowLevelConfig(state.level);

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
              Arrow Puzzle
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              Slide unblocked arrows out ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">H</kbd> hint ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Z</kbd> undo ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setHintIdx(findArrowHintIndex(state))}
            disabled={state.phase === 'won'}
          >
            <Lightbulb className="h-4 w-4 text-[#F5B841]" />
            <span>Hint</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={state.history.length === 0}
            onClick={() => {
              setHintIdx(null);
              setState((prev) => undoArrowMove(prev));
            }}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </Button>
          <Button size="sm" onClick={() => loadLevel(state.level)}>
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      <CampaignLevelBar
        currentLevel={state.level}
        progress={progress}
        goalLabel={`Clear ${state.totalArrows} arrows (${cfg.size}×${cfg.size})`}
        onSelectLevel={loadLevel}
      />

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-8">
          {state.phase === 'won' && (
            <div className="mb-3 flex w-full max-w-[460px] items-center justify-between gap-3 rounded-xl border border-[#28C98A]/40 bg-[#28C98A]/15 px-4 py-2.5 text-sm text-[#D5F5E7]">
              <span className="font-semibold">
                {state.level >= MAX_CAMPAIGN_LEVEL
                  ? 'All 270 levels mastered!'
                  : `Level ${state.level} cleared! Next unlocked.`}
              </span>
              {state.level < MAX_CAMPAIGN_LEVEL && (
                <Button size="sm" onClick={() => loadLevel(state.level + 1)}>
                  Next level
                </Button>
              )}
            </div>
          )}

          <div
            className="grid w-full max-w-[min(460px,calc(100vh-14rem))] gap-1.5 rounded-2xl border border-white/10 bg-[#080B14] p-2.5"
            style={{ gridTemplateColumns: `repeat(${state.size}, minmax(0, 1fr))` }}
          >
            {state.grid.map((dir, idx) => {
              const isBlocker = state.blockedIndex === idx;
              const isHint = hintIdx === idx;
              const escapable = dir !== null && canArrowEscape(state.grid, state.size, idx);

              if (!dir) {
                return (
                  <div
                    key={idx}
                    className="aspect-square rounded-lg border border-white/4 bg-[#0C1220]"
                  />
                );
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleTile(idx)}
                  aria-label={`Arrow ${dir}${escapable ? ' clear' : ' blocked'}`}
                  className={`flex aspect-square cursor-pointer items-center justify-center rounded-lg border transition-transform duration-100 active:scale-95 ${
                    DIR_STYLE[dir]
                  } ${
                    isHint
                      ? 'ring-2 ring-[#F5B841] ring-offset-2 ring-offset-[#080B14]'
                      : isBlocker
                        ? 'border-[#FF5C72] bg-[#FF5C72]/25 text-[#FFC2CA] ring-2 ring-[#FF5C72]'
                        : ''
                  }`}
                >
                  <ArrowIcon dir={dir} size={state.size} />
                </button>
              );
            })}
          </div>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-3 p-5">
            <div className="grid grid-cols-2 gap-3 text-center tabular-nums">
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Grid</p>
                <p className="font-display text-2xl font-bold text-[#F5B841]">
                  {state.size}×{state.size}
                </p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Remaining</p>
                <p className="font-display text-2xl font-bold text-[#36D9E8]">
                  {state.totalArrows - state.cleared}
                </p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Moves</p>
                <p className="font-display text-xl font-bold text-[#F5F7FF]">{state.moves}</p>
              </div>
              <div className="rounded-xl bg-[#0C1220] p-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">Mistakes</p>
                <p className="font-display text-xl font-bold text-[#FF5C72]">{state.mistakes}</p>
              </div>
            </div>

            <p className="rounded-xl border border-white/8 bg-[#0C1220] p-3 text-xs leading-relaxed text-[#9AA7BC]">
              270 guaranteed-solvable levels scaling from <strong className="text-[#28C98A]">4×4 Easy</strong> to{' '}
              <strong className="text-[#FF5C72]">8×8 Very Hard</strong>. Progress saves automatically in your browser.
            </p>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
