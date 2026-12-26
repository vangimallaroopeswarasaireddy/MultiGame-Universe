import { RotateCcw } from 'lucide-react';
import type { TicTacToeState } from '@multigame/game-engines';
import { Button } from './ui/DesignSystem';

interface TicTacToeBoardProps {
  state: TicTacToeState;
  interactive: boolean;
  onCellClick: (cellIndex: number) => void;
  statusText: string;
  subText?: string;
  onRematch?: () => void;
  rematchLabel?: string;
}

export function TicTacToeBoard({
  state,
  interactive,
  onCellClick,
  statusText,
  subText,
  onRematch,
  rematchLabel = 'Rematch',
}: TicTacToeBoardProps) {
  const winningSet = new Set(state.winningLine ?? []);
  const playerX = state.players.find((p) => p.mark === 'X');
  const playerO = state.players.find((p) => p.mark === 'O');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${
            state.phase === 'active' && state.currentMark === 'X'
              ? 'border-[#7657FF] bg-[#7657FF]/15'
              : 'border-white/8 bg-[#101626]'
          }`}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#F5F7FF]">
              {playerX?.displayName ?? 'Player X'}
            </p>
            <p className="text-[11px] text-[#9AA7BC]">Seat 1</p>
          </div>
          <span className="font-display text-xl font-bold text-[#7657FF]">X</span>
        </div>

        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 transition-colors ${
            state.phase === 'active' && state.currentMark === 'O'
              ? 'border-[#36D9E8] bg-[#36D9E8]/15'
              : 'border-white/8 bg-[#101626]'
          }`}
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-[#F5F7FF]">
              {playerO?.displayName ?? 'Player O'}
            </p>
            <p className="text-[11px] text-[#9AA7BC]">Seat 2</p>
          </div>
          <span className="font-display text-xl font-bold text-[#36D9E8]">O</span>
        </div>
      </div>

      <div className="flex flex-col gap-1 text-center">
        <p className="font-display text-base font-semibold text-[#F5F7FF]">{statusText}</p>
        {subText && <p className="text-xs text-[#9AA7BC]">{subText}</p>}
      </div>

      <div
        role="grid"
        aria-label="Tic Tac Toe board"
        className="mx-auto grid w-full max-w-[336px] grid-cols-3 gap-2.5 rounded-2xl border border-white/10 bg-[#101626] p-3"
      >
        {state.board.map((cell, index) => {
          const isWinning = winningSet.has(index);
          const disabled = !interactive || cell !== null || state.phase !== 'active';

          return (
            <button
              key={index}
              type="button"
              role="gridcell"
              aria-label={`Cell ${index + 1}${cell ? `, occupied by ${cell}` : ', empty'}`}
              disabled={disabled}
              onClick={() => onCellClick(index)}
              className={`flex aspect-square items-center justify-center rounded-xl border transition-[background-color,border-color,transform] duration-150 focus-visible:outline-2 focus-visible:outline-[#36D9E8] ${
                isWinning
                  ? 'border-[#28C98A] bg-[#28C98A]/20'
                  : cell === null && !disabled
                    ? 'cursor-pointer border-white/10 bg-[#151E30] hover:border-[#7657FF]/60 hover:bg-[#1B263C] active:scale-[0.97]'
                    : 'cursor-default border-white/6 bg-[#0C1220]'
              }`}
            >
              {cell === 'X' && (
                <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
                  <path
                    d="M16 16 L48 48 M48 16 L16 48"
                    stroke={isWinning ? '#28C98A' : '#7657FF'}
                    strokeWidth="7"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {cell === 'O' && (
                <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r="18"
                    fill="none"
                    stroke={isWinning ? '#28C98A' : '#36D9E8'}
                    strokeWidth="7"
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>

      {state.moves.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {state.moves.map((m) => (
            <span
              key={m.moveNumber}
              className="rounded-md border border-white/8 bg-[#101626] px-2 py-0.5 font-mono text-[11px] text-[#9AA7BC] tabular-nums"
            >
              #{m.moveNumber} {m.mark}→{m.cellIndex + 1}
            </span>
          ))}
        </div>
      )}

      {state.phase === 'finished' && onRematch && (
        <div className="flex justify-center pt-1">
          <Button onClick={onRematch}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{rematchLabel}</span>
          </Button>
        </div>
      )}
    </div>
  );
}
