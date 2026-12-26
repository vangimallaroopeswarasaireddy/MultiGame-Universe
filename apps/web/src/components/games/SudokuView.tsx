import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Eraser, Lightbulb, Pencil, RotateCcw } from 'lucide-react';
import {
  MAX_CAMPAIGN_LEVEL,
  applySudokuDigit,
  applySudokuHint,
  createSeededRng,
  createSudokuState,
  getSudokuLevelConfig,
  type SudokuState,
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

function createLevelSudoku(level: number): SudokuState {
  const cfg = getSudokuLevelConfig(level);
  return createSudokuState(cfg.difficulty, createSeededRng(cfg.seed));
}

export function SudokuView({ onBack }: { onBack: () => void }) {
  const [progress, setProgress] = useState<GameCampaignProgress>(() =>
    getCampaignProgress('sudoku'),
  );
  const [level, setLevel] = useState<number>(
    () => getCampaignProgress('sudoku').lastLevel,
  );
  const [state, setState] = useState<SudokuState>(() =>
    createLevelSudoku(getCampaignProgress('sudoku').lastLevel),
  );
  const [seconds, setSeconds] = useState(0);
  const completedRef = useRef<number | null>(null);

  const loadLevel = useCallback((lvl: number) => {
    const safe = Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, lvl));
    completedRef.current = null;
    setLevel(safe);
    setSeconds(0);
    setProgress(saveCampaignLastLevel('sudoku', safe));
    setState(createLevelSudoku(safe));
  }, []);

  useEffect(() => {
    return subscribeCampaignProgress('sudoku', setProgress);
  }, []);

  useEffect(() => {
    if (state.completed && completedRef.current !== level) {
      completedRef.current = level;
      setProgress(markCampaignLevelComplete('sudoku', level));
    }
  }, [state.completed, level]);

  useEffect(() => {
    if (state.completed || state.failed) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [state.completed, state.failed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const lower = e.key.toLowerCase();
      if (lower === 'n') {
        e.preventDefault();
        setState((prev) => ({ ...prev, notesMode: !prev.notesMode }));
        return;
      }
      if (lower === 'h') {
        e.preventDefault();
        setState((prev) => applySudokuHint(prev));
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        loadLevel(level);
        return;
      }
      if (e.key === 'Enter' && state.completed && level < MAX_CAMPAIGN_LEVEL) {
        e.preventDefault();
        loadLevel(level + 1);
        return;
      }
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight'
      ) {
        e.preventDefault();
        setState((prev) => {
          const idx = prev.selectedIndex ?? 40;
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const nr =
            e.key === 'ArrowUp' ? Math.max(0, r - 1) : e.key === 'ArrowDown' ? Math.min(8, r + 1) : r;
          const nc =
            e.key === 'ArrowLeft' ? Math.max(0, c - 1) : e.key === 'ArrowRight' ? Math.min(8, c + 1) : c;
          return { ...prev, selectedIndex: nr * 9 + nc };
        });
        return;
      }
      if (state.selectedIndex === null) return;
      if (e.key >= '1' && e.key <= '9') {
        setState((prev) =>
          prev.selectedIndex === null
            ? prev
            : applySudokuDigit(prev, prev.selectedIndex, Number(e.key)),
        );
      } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        setState((prev) =>
          prev.selectedIndex === null
            ? prev
            : applySudokuDigit(prev, prev.selectedIndex, 0),
        );
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [level, loadLevel, state.completed, state.selectedIndex]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  const cfg = getSudokuLevelConfig(level);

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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">Sudoku</h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Arrows</kbd> move ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">1–9</kbd> digit ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">N</kbd> notes ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">H</kbd> hint ·{' '}
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <Button size="sm" onClick={() => loadLevel(level)}>
          <RotateCcw className="h-4 w-4" />
          <span>Restart level</span>
        </Button>
      </div>

      <CampaignLevelBar
        currentLevel={level}
        progress={progress}
        goalLabel={`Solve 9×9 (${cfg.tier.label})`}
        onSelectLevel={loadLevel}
      />

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center p-4 lg:col-span-8">
          <div className="mb-3 flex w-full max-w-[440px] items-center justify-between font-mono text-xs tabular-nums">
            <span className="text-[#9AA7BC]">
              Time: <strong className="text-[#F5F7FF]">{mins}:{secs}</strong>
            </span>
            <span className={state.mistakes >= 3 ? 'text-[#FF5C72]' : 'text-[#9AA7BC]'}>
              Mistakes: <strong>{state.mistakes}/{state.maxMistakes}</strong>
            </span>
            <span className="text-[#36D9E8]">Hints: {state.hintsUsed}</span>
          </div>

          {state.completed && (
            <div className="mb-3 flex w-full max-w-[440px] items-center justify-between gap-3 rounded-xl border border-[#28C98A]/40 bg-[#28C98A]/15 px-4 py-2.5 text-sm text-[#D5F5E7]">
              <span className="font-semibold">
                Level {level} solved in {mins}:{secs}!
              </span>
              {level < MAX_CAMPAIGN_LEVEL && (
                <Button size="sm" onClick={() => loadLevel(level + 1)}>
                  Next level
                </Button>
              )}
            </div>
          )}
          {state.failed && (
            <div className="mb-3 flex w-full max-w-[440px] items-center justify-between gap-3 rounded-xl border border-[#FF5C72]/40 bg-[#FF5C72]/15 px-4 py-2.5 text-sm text-[#FFC2CA]">
              <span>Mistake limit reached.</span>
              <Button size="sm" onClick={() => loadLevel(level)}>
                Retry level
              </Button>
            </div>
          )}

          <div className="grid w-full max-w-[min(440px,calc(100vh-14.5rem))] grid-cols-9 overflow-hidden rounded-xl border-2 border-[#36D9E8]/40 bg-[#080B14]">
            {state.values.map((val, idx) => {
              const r = Math.floor(idx / 9);
              const c = idx % 9;
              const isGiven = state.puzzle[idx] !== 0;
              const isSelected = state.selectedIndex === idx;
              const selR = state.selectedIndex !== null ? Math.floor(state.selectedIndex / 9) : -1;
              const selC = state.selectedIndex !== null ? state.selectedIndex % 9 : -1;
              const samePeer = selR === r || selC === c;
              const isWrong = !isGiven && val !== 0 && val !== state.solution[idx];
              const borderR = c === 2 || c === 5 ? 'border-r-2 border-r-[#36D9E8]/35' : 'border-r border-r-white/10';
              const borderB = r === 2 || r === 5 ? 'border-b-2 border-b-[#36D9E8]/35' : 'border-b border-b-white/10';

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, selectedIndex: idx }))}
                  className={`relative flex aspect-square items-center justify-center font-mono text-base font-semibold tabular-nums transition-colors sm:text-lg ${borderR} ${borderB} ${
                    isSelected
                      ? 'bg-[#7657FF]/35 text-[#F5F7FF]'
                      : isWrong
                        ? 'bg-[#FF5C72]/25 text-[#FF5C72]'
                        : samePeer
                          ? 'bg-[#151E30]'
                          : 'bg-[#0C1220]'
                  } ${isGiven ? 'text-[#F5F7FF]' : 'text-[#36D9E8]'}`}
                >
                  {val !== 0 ? (
                    val
                  ) : state.notes[idx].length > 0 ? (
                    <span className="text-[9px] leading-tight text-[#9AA7BC]">
                      {state.notes[idx].join('')}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-4 p-5">
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant={state.notesMode ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => setState((p) => ({ ...p, notesMode: !p.notesMode }))}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Notes</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setState((p) =>
                    p.selectedIndex === null ? p : applySudokuDigit(p, p.selectedIndex, 0),
                  )
                }
              >
                <Eraser className="h-3.5 w-3.5" />
                <span>Erase</span>
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setState((p) => applySudokuHint(p))}
              >
                <Lightbulb className="h-3.5 w-3.5 text-[#F5B841]" />
                <span>Hint</span>
              </Button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() =>
                    setState((p) =>
                      p.selectedIndex === null ? p : applySudokuDigit(p, p.selectedIndex, d),
                    )
                  }
                  className="h-12 rounded-xl border border-white/12 bg-[#101626] font-mono text-lg font-bold text-[#F5F7FF] transition-colors hover:border-[#7657FF] hover:bg-[#1B263C]"
                >
                  {d}
                </button>
              ))}
            </div>

            <p className="rounded-xl border border-white/8 bg-[#0C1220] p-3 text-xs text-[#9AA7BC]">
              Each level 1–270 generates a seeded, uniquely solvable board from{' '}
              <strong className="text-[#28C98A]">Easy</strong> (42 clues) to{' '}
              <strong className="text-[#FF5C72]">Very Hard</strong> (25 clues).
            </p>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
