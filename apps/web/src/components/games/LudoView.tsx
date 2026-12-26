import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Dices, RotateCcw } from 'lucide-react';
import {
  LUDO_SAFE_SQUARES,
  createLudoState,
  getLegalLudoTokens,
  getLudoTrackSquare,
  moveLudoToken,
  pickLudoBotToken,
  rollLudoDie,
  type LudoColor,
  type LudoState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from '../ui/DesignSystem';

const COLOR_HEX: Record<LudoColor, string> = {
  red: '#EF4444',
  blue: '#3B82F6',
  green: '#22C55E',
  yellow: '#F5B841',
};

// Classic 52-cell clockwise perimeter mapped onto a 15x15 grid
const TRACK_COORDS: ReadonlyArray<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

const HOME_COLS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]], // red
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]], // blue
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]], // green
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]], // yellow
];

const YARD_POSITIONS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [[2, 2], [2, 3], [3, 2], [3, 3]],
  [[2, 11], [2, 12], [3, 11], [3, 12]],
  [[11, 11], [11, 12], [12, 11], [12, 12]],
  [[11, 2], [11, 3], [12, 2], [12, 3]],
];

function getTokenCoord(playerIdx: number, tokenIdx: number, progress: number): [number, number] {
  if (progress === -1) return YARD_POSITIONS[playerIdx][tokenIdx];
  if (progress === 56) return [7, 7];
  if (progress >= 51) return HOME_COLS[playerIdx][progress - 51];
  const sq = getLudoTrackSquare(playerIdx, progress);
  return sq !== null ? TRACK_COORDS[sq] : [7, 7];
}

export function LudoView({ onBack }: { onBack: () => void }) {
  const [humans, setHumans] = useState(1);
  const [state, setState] = useState<LudoState>(() => createLudoState(4, 1));

  const currentPlayer = state.players[state.currentPlayerIndex];
  const legalTokens = useMemo(
    () =>
      state.awaitingMove && state.dice !== null
        ? getLegalLudoTokens(currentPlayer, state.dice)
        : [],
    [state.awaitingMove, state.dice, currentPlayer],
  );

  useEffect(() => {
    if (state.phase !== 'playing' || !currentPlayer.isBot) return;
    const timer = window.setTimeout(() => {
      setState((prev) => {
        if (!prev.awaitingMove) return rollLudoDie(prev);
        const tokenIdx = pickLudoBotToken(prev);
        return moveLudoToken(prev, tokenIdx);
      });
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state, currentPlayer.isBot]);

  const restart = (h: number = humans) => {
    setHumans(h);
    setState(createLudoState(4, h));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      if (key === 'r') {
        e.preventDefault();
        setState(createLudoState(4, humans));
        return;
      }
      if (state.phase !== 'playing' || currentPlayer.isBot) return;
      if ((e.key === ' ' || e.key === 'Enter') && !state.awaitingMove) {
        e.preventDefault();
        setState((prev) => rollLudoDie(prev));
        return;
      }
      if (state.awaitingMove && legalTokens.length === 1 && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setState((prev) => moveLudoToken(prev, legalTokens[0]));
        return;
      }
      if (state.awaitingMove && key >= '1' && key <= '4') {
        const ti = Number(key) - 1;
        if (legalTokens.includes(ti)) {
          e.preventDefault();
          setState((prev) => moveLudoToken(prev, ti));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [humans, state.phase, state.awaitingMove, currentPlayer.isBot, legalTokens]);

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
            <h1 className="font-display text-2xl font-bold leading-tight text-[#F5F7FF]">Ludo</h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">Space</kbd> roll · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">1–4</kbd> pick token · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant={humans === 1 ? 'primary' : 'secondary'} size="sm" onClick={() => restart(1)}>
            vs 3 Bots
          </Button>
          <Button variant={humans === 4 ? 'primary' : 'secondary'} size="sm" onClick={() => restart(4)}>
            Local 4P
          </Button>
          <Button variant="secondary" size="sm" onClick={() => restart()}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-12">
        <SurfaceCard className="flex flex-col items-center justify-center p-4 lg:col-span-7">
          <svg viewBox="0 0 15 15" className="aspect-square w-full max-w-[min(470px,calc(100vh-11.5rem))] rounded-xl border border-white/15 bg-[#0C1220]">
            {/* Corner yards */}
            <rect x="0" y="0" width="6" height="6" fill="#EF4444" fillOpacity="0.22" />
            <rect x="9" y="0" width="6" height="6" fill="#3B82F6" fillOpacity="0.22" />
            <rect x="9" y="9" width="6" height="6" fill="#22C55E" fillOpacity="0.22" />
            <rect x="0" y="9" width="6" height="6" fill="#F5B841" fillOpacity="0.22" />

            {/* Outer track cells */}
            {TRACK_COORDS.map(([r, c], idx) => (
              <g key={idx}>
                <rect
                  x={c + 0.05}
                  y={r + 0.05}
                  width="0.9"
                  height="0.9"
                  rx="0.12"
                  fill={LUDO_SAFE_SQUARES.has(idx) ? '#1B2A45' : '#101626'}
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="0.04"
                />
                {LUDO_SAFE_SQUARES.has(idx) && (
                  <circle cx={c + 0.5} cy={r + 0.5} r="0.13" fill="#F5B841" opacity="0.6" />
                )}
              </g>
            ))}

            {/* Home columns */}
            {HOME_COLS.map((cols, pIdx) =>
              cols.map(([r, c], ci) => (
                <rect
                  key={`${pIdx}-${ci}`}
                  x={c + 0.05}
                  y={r + 0.05}
                  width="0.9"
                  height="0.9"
                  rx="0.12"
                  fill={COLOR_HEX[state.players[pIdx].color]}
                  fillOpacity="0.35"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="0.04"
                />
              )),
            )}

            {/* Center Finish */}
            <rect x="6" y="6" width="3" height="3" rx="0.2" fill="#151E30" stroke="#F5B841" strokeWidth="0.08" />
            <circle cx="7.5" cy="7.5" r="0.55" fill="#F5B841" opacity="0.85" />

            {/* Tokens */}
            {state.players.map((p) =>
              p.tokens.map((prog, ti) => {
                const [r, c] = getTokenCoord(p.index, ti, prog);
                const offsetX = ((ti % 2) - 0.5) * 0.22;
                const offsetY = (Math.floor(ti / 2) - 0.5) * 0.22;
                const isLegal =
                  !currentPlayer.isBot &&
                  p.index === currentPlayer.index &&
                  legalTokens.includes(ti);

                return (
                  <g
                    key={`${p.index}-${ti}`}
                    onClick={() => {
                      if (isLegal) setState((prev) => moveLudoToken(prev, ti));
                    }}
                    style={{ cursor: isLegal ? 'pointer' : 'default' }}
                  >
                    {isLegal && (
                      <circle
                        cx={c + 0.5 + offsetX}
                        cy={r + 0.5 + offsetY}
                        r="0.4"
                        fill="none"
                        stroke="#F5F7FF"
                        strokeWidth="0.09"
                      />
                    )}
                    <circle
                      cx={c + 0.5 + offsetX}
                      cy={r + 0.5 + offsetY}
                      r="0.28"
                      fill={COLOR_HEX[p.color]}
                      stroke="#080B14"
                      strokeWidth="0.06"
                    />
                  </g>
                );
              }),
            )}
          </svg>
        </SurfaceCard>

        <div className="space-y-4 lg:col-span-5">
          <SurfaceCard className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] tracking-widest text-[#9AA7BC] uppercase">
                  Active turn
                </p>
                <p className="font-display text-xl font-bold" style={{ color: COLOR_HEX[currentPlayer.color] }}>
                  {currentPlayer.name} ({currentPlayer.color})
                </p>
              </div>
              <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-white/15 bg-[#0C1220] font-display text-2xl font-bold text-[#F5B841] tabular-nums">
                {state.dice ?? '–'}
              </div>
            </div>

            <p className="text-sm text-[#D8E0F0]">{state.message}</p>

            <Button
              className="w-full"
              disabled={state.phase !== 'playing' || state.awaitingMove || currentPlayer.isBot}
              onClick={() => setState((prev) => rollLudoDie(prev))}
            >
              <Dices className="h-4 w-4" />
              <span>Roll die</span>
            </Button>

            {!currentPlayer.isBot && state.awaitingMove && legalTokens.length > 0 && (
              <div className="space-y-2 border-t border-white/8 pt-3">
                <p className="font-mono text-[10px] text-[#9AA7BC] uppercase">
                  Choose token to move:
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {legalTokens.map((ti) => (
                    <Button
                      key={ti}
                      variant="secondary"
                      size="sm"
                      onClick={() => setState((prev) => moveLudoToken(prev, ti))}
                    >
                      Token #{ti + 1} (
                      {currentPlayer.tokens[ti] === -1
                        ? 'Exit'
                        : `${currentPlayer.tokens[ti]}→${currentPlayer.tokens[ti] + (state.dice ?? 0)}`}
                      )
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard className="divide-y divide-white/6 p-2">
            {state.players.map((p) => {
              const finishedCount = p.tokens.filter((t) => t === 56).length;
              return (
                <div key={p.index} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: COLOR_HEX[p.color] }}
                    />
                    <span className="font-medium text-[#F5F7FF]">{p.name}</span>
                  </div>
                  <span className="font-mono text-[#9AA7BC] tabular-nums">
                    {finishedCount}/4 home
                  </span>
                </div>
              );
            })}
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
