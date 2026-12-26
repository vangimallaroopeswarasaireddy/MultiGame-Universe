import { useEffect, useState } from 'react';
import { ArrowLeft, Users } from 'lucide-react';
import {
  AI_BOT_NAMES,
  pickTicTacToeBotMove,
  ticTacToeEngine,
  type TicTacToeDifficulty,
  type TicTacToeState,
} from '@multigame/game-engines';
import { Button, SurfaceCard } from './ui/DesignSystem';
import { TicTacToeBoard } from './TicTacToeBoard';

type LocalMode = 'ai' | 'local';

interface TicTacToeViewProps {
  playerName: string;
  onBackToGames: () => void;
  onOpenOnlineLobby: () => void;
}

function buildMatchState(mode: LocalMode, playerName: string, difficulty: TicTacToeDifficulty): TicTacToeState {
  const aiLabel =
    difficulty === 'hard'
      ? `${AI_BOT_NAMES[2]} (Hard)`
      : difficulty === 'medium'
        ? `${AI_BOT_NAMES[1]} (Medium)`
        : `${AI_BOT_NAMES[0]} (Easy)`;
  return ticTacToeEngine.createInitialState({}, [
    { playerId: 'p1', seatIndex: 0, displayName: playerName || 'Player 1' },
    {
      playerId: mode === 'ai' ? 'bot' : 'p2',
      seatIndex: 1,
      displayName: mode === 'ai' ? aiLabel : 'Player 2',
      isBot: mode === 'ai',
    },
  ]);
}

export function TicTacToeView({
  playerName,
  onBackToGames,
  onOpenOnlineLobby,
}: TicTacToeViewProps) {
  const [mode, setMode] = useState<LocalMode>('ai');
  const [difficulty, setDifficulty] = useState<TicTacToeDifficulty>('hard');
  const [state, setState] = useState<TicTacToeState>(() =>
    buildMatchState('ai', playerName, 'hard'),
  );
  const [tally, setTally] = useState({ x: 0, o: 0, draws: 0 });
  const [botThinking, setBotThinking] = useState(false);

  const restart = (nextMode: LocalMode = mode, nextDiff: TicTacToeDifficulty = difficulty) => {
    setBotThinking(false);
    setState(buildMatchState(nextMode, playerName, nextDiff));
  };

  useEffect(() => {
    if (mode !== 'ai' || state.phase !== 'active' || state.currentMark !== 'O') {
      return;
    }

    setBotThinking(true);
    const timer = window.setTimeout(() => {
      const botCell = pickTicTacToeBotMove(state.board, 'O', difficulty);
      const next = ticTacToeEngine.applyAction(state, 'bot', {
        type: 'place',
        cellIndex: botCell,
      });
      setState(next);
      setBotThinking(false);
      if (next.phase === 'finished') {
        setTally((prev) => ({
          x: prev.x + (next.winnerMark === 'X' ? 1 : 0),
          o: prev.o + (next.winnerMark === 'O' ? 1 : 0),
          draws: prev.draws + (next.isDraw ? 1 : 0),
        }));
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      setBotThinking(false);
    };
  }, [mode, difficulty, state]);

  const handleCellClick = (cellIndex: number) => {
    if (state.phase !== 'active' || botThinking) return;
    const actorId = mode === 'ai' ? 'p1' : state.currentMark === 'X' ? 'p1' : 'p2';
    const check = ticTacToeEngine.validateAction(state, actorId, {
      type: 'place',
      cellIndex,
    });
    if (!check.valid) return;

    const next = ticTacToeEngine.applyAction(state, actorId, {
      type: 'place',
      cellIndex,
    });
    setState(next);
    if (next.phase === 'finished') {
      setTally((prev) => ({
        x: prev.x + (next.winnerMark === 'X' ? 1 : 0),
        o: prev.o + (next.winnerMark === 'O' ? 1 : 0),
        draws: prev.draws + (next.isDraw ? 1 : 0),
      }));
    }
  };

  const currentPlayerName =
    state.players.find((p) => p.mark === state.currentMark)?.displayName ?? state.currentMark;
  const winnerName =
    state.players.find((p) => p.mark === state.winnerMark)?.displayName ?? state.winnerMark;

  const statusText =
    state.phase === 'finished'
      ? state.isDraw
        ? 'Match ended in a draw'
        : `${winnerName} (${state.winnerMark}) wins!`
      : botThinking
        ? 'AI is calculating its move...'
        : `${currentPlayerName}'s turn (${state.currentMark})`;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setBotThinking(false);
        setState(buildMatchState(mode, playerName, difficulty));
        return;
      }
      if (e.key >= '1' && e.key <= '9' && !botThinking && state.phase === 'active') {
        const idx = Number(e.key) - 1;
        if (state.board[idx] === null) {
          e.preventDefault();
          handleCellClick(idx);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-4 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToGames}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#101626] px-2.5 py-1.5 text-xs font-medium text-[#9AA7BC] transition-colors hover:text-[#F5F7FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Games</span>
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-[#F5F7FF]">
              Tic Tac Toe
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">1–9</kbd> place mark · <kbd className="rounded bg-white/10 px-1 font-mono text-[10px]">R</kbd> reset · Local, AI &amp; online 1v1
            </p>
          </div>
        </div>

        <Button variant="secondary" size="sm" onClick={onOpenOnlineLobby}>
          <Users className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
          <span>Online 1v1 lobby</span>
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <SurfaceCard className="space-y-5 p-6">
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#9AA7BC]">Mode</p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['ai', 'vs AI'],
                    ['local', 'Local 1v1'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setMode(key);
                      restart(key, difficulty);
                    }}
                    className={`h-10 rounded-lg border text-xs font-semibold transition-colors ${
                      mode === key
                        ? 'border-[#7657FF] bg-[#7657FF] text-[#F5F7FF]'
                        : 'border-white/12 bg-[#101626] text-[#9AA7BC] hover:text-[#F5F7FF]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {mode === 'ai' && (
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#9AA7BC]">AI difficulty</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      ['easy', 'Easy'],
                      ['medium', 'Medium'],
                      ['hard', 'Minimax'],
                    ] as const
                  ).map(([level, label]) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => {
                        setDifficulty(level);
                        restart('ai', level);
                      }}
                      className={`h-9 rounded-lg border text-xs font-medium transition-colors ${
                        difficulty === level
                          ? 'border-[#36D9E8]/60 bg-[#36D9E8]/15 text-[#36D9E8]'
                          : 'border-white/10 bg-[#101626] text-[#9AA7BC] hover:text-[#F5F7FF]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 border-t border-white/8 pt-4 text-center tabular-nums">
              <div className="rounded-xl border border-white/8 bg-[#101626] p-3">
                <p className="text-[11px] text-[#9AA7BC]">X wins</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#7657FF]">{tally.x}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#101626] p-3">
                <p className="text-[11px] text-[#9AA7BC]">Draws</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#D8E0F0]">{tally.draws}</p>
              </div>
              <div className="rounded-xl border border-white/8 bg-[#101626] p-3">
                <p className="text-[11px] text-[#9AA7BC]">O wins</p>
                <p className="mt-0.5 font-display text-lg font-bold text-[#36D9E8]">{tally.o}</p>
              </div>
            </div>

            <Button variant="secondary" className="w-full" onClick={() => restart()}>
              Reset board
            </Button>
          </SurfaceCard>

          <SurfaceCard className="p-5">
            <h2 className="font-display text-sm font-semibold text-[#F5F7FF]">
              Guest &amp; Ranked play
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9AA7BC]">
              Local and AI matches run directly in your browser using the shared{' '}
              <code className="font-mono">@multigame/game-engines</code> rules engine. To
              play ranked online matches with ELO and XP tracking, open an online 1v1 room
              lobby.
            </p>
          </SurfaceCard>
        </div>

        <SurfaceCard className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-8">
          <TicTacToeBoard
            state={state}
            interactive={!botThinking && state.phase === 'active'}
            onCellClick={handleCellClick}
            statusText={statusText}
            subText={
              mode === 'ai'
                ? difficulty === 'hard'
                  ? 'Hard uses full-depth alpha-beta minimax (unbeatable).'
                  : difficulty === 'medium'
                    ? 'Medium takes wins and blocks immediate threats.'
                    : 'Easy plays random legal moves.'
                : 'Pass-and-play mode on this device.'
            }
            onRematch={() => restart()}
            rematchLabel="Play again"
          />
        </SurfaceCard>
      </div>
    </section>
  );
}
