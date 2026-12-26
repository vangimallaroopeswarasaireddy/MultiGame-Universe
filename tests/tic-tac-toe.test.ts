import { describe, expect, it } from 'vitest';
import {
  TIC_TAC_TOE_WIN_LINES,
  getEmptyCells,
  pickTicTacToeBotMove,
  ticTacToeEngine,
  type TicTacToeState,
} from '@multigame/game-engines';

function newMatch(): TicTacToeState {
  return ticTacToeEngine.createInitialState({}, [
    { playerId: 'x-player', seatIndex: 0, displayName: 'Alice' },
    { playerId: 'o-player', seatIndex: 1, displayName: 'Bob' },
  ]);
}

describe('TicTacToeEngine', () => {
  it('enforces valid turn order, cell bounds, occupancy, and player membership', () => {
    let state = newMatch();
    expect(ticTacToeEngine.validateAction(state, 'o-player', { type: 'place', cellIndex: 0 }).valid).toBe(false);
    expect(ticTacToeEngine.validateAction(state, 'stranger', { type: 'place', cellIndex: 0 }).valid).toBe(false);
    expect(ticTacToeEngine.validateAction(state, 'x-player', { type: 'place', cellIndex: -1 }).valid).toBe(false);
    expect(ticTacToeEngine.validateAction(state, 'x-player', { type: 'place', cellIndex: 9 }).valid).toBe(false);
    expect(ticTacToeEngine.validateAction(state, 'x-player', { type: 'place', cellIndex: 1.5 }).valid).toBe(false);

    const prevBoard = [...state.board];
    state = ticTacToeEngine.applyAction(state, 'x-player', { type: 'place', cellIndex: 4 });
    // Ensure immutability
    expect(prevBoard[4]).toBeNull();
    expect(state.board[4]).toBe('X');
    expect(ticTacToeEngine.validateAction(state, 'o-player', { type: 'place', cellIndex: 4 }).valid).toBe(false);
    expect(ticTacToeEngine.getCurrentPlayer(state)).toBe('o-player');
  });

  it('detects all 8 winning lines and blocks further moves after finish', () => {
    for (const line of TIC_TAC_TOE_WIN_LINES) {
      let state = newMatch();
      const nonLine = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !line.includes(i));
      state = ticTacToeEngine.applyAction(state, 'x-player', { type: 'place', cellIndex: line[0] });
      state = ticTacToeEngine.applyAction(state, 'o-player', { type: 'place', cellIndex: nonLine[0] });
      state = ticTacToeEngine.applyAction(state, 'x-player', { type: 'place', cellIndex: line[1] });
      state = ticTacToeEngine.applyAction(state, 'o-player', { type: 'place', cellIndex: nonLine[1] });
      state = ticTacToeEngine.applyAction(state, 'x-player', { type: 'place', cellIndex: line[2] });

      expect(state.phase).toBe('finished');
      expect(state.winnerMark).toBe('X');
      expect(state.winnerPlayerId).toBe('x-player');
      expect(state.winningLine).toEqual(line);
      expect(state.isDraw).toBe(false);
      expect(
        ticTacToeEngine.validateAction(state, 'o-player', { type: 'place', cellIndex: nonLine[2] }).valid,
      ).toBe(false);
    }
  });

  it('detects draw when all 9 cells are filled with no winning line', () => {
    // X: 0, 2, 3, 5, 7 | O: 1, 4, 6, 8
    const sequence: Array<['x-player' | 'o-player', number]> = [
      ['x-player', 0],
      ['o-player', 1],
      ['x-player', 2],
      ['o-player', 4],
      ['x-player', 3],
      ['o-player', 6],
      ['x-player', 5],
      ['o-player', 8],
      ['x-player', 7],
    ];
    let state = newMatch();
    for (const [player, cell] of sequence) {
      state = ticTacToeEngine.applyAction(state, player, { type: 'place', cellIndex: cell });
    }
    expect(state.phase).toBe('finished');
    expect(state.isDraw).toBe(true);
    expect(state.winnerPlayerId).toBeNull();
    expect(ticTacToeEngine.getResult(state)?.totalMoves).toBe(9);
  });

  it('hard minimax AI NEVER loses from any reachable game state (playing O or X)', () => {
    function verifyUnbeatable(state: TicTacToeState, botMark: 'X' | 'O') {
      if (state.phase === 'finished') {
        expect(state.winnerMark).not.toBe(botMark === 'X' ? 'O' : 'X');
        return;
      }

      if (state.currentMark === botMark) {
        const botCell = pickTicTacToeBotMove(state.board, botMark, 'hard');
        const actor = botMark === 'X' ? 'x-player' : 'o-player';
        verifyUnbeatable(
          ticTacToeEngine.applyAction(state, actor, { type: 'place', cellIndex: botCell }),
          botMark,
        );
        return;
      }

      const humanActor = state.currentMark === 'X' ? 'x-player' : 'o-player';
      for (const cell of getEmptyCells(state.board)) {
        verifyUnbeatable(
          ticTacToeEngine.applyAction(state, humanActor, { type: 'place', cellIndex: cell }),
          botMark,
        );
      }
    }

    verifyUnbeatable(newMatch(), 'O');
    verifyUnbeatable(newMatch(), 'X');
  });

  it('medium AI takes immediate win and blocks immediate opponent win', () => {
    const winBoard = ['O', 'O', null, 'X', 'X', null, null, null, null] as const;
    expect(pickTicTacToeBotMove(winBoard, 'O', 'medium')).toBe(2);

    const blockBoard = ['X', 'X', null, 'O', null, null, null, null, null] as const;
    expect(pickTicTacToeBotMove(blockBoard, 'O', 'medium')).toBe(2);
  });

  it('easy AI always returns a legal empty cell', () => {
    const board = ['X', 'O', 'X', null, 'O', null, null, null, 'X'] as const;
    const move = pickTicTacToeBotMove(board, 'O', 'easy', () => 0.5);
    expect([3, 5, 6, 7]).toContain(move);
  });
});
