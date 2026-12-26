import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AI_BOT_NAMES,
  pickTicTacToeBotMove,
  ticTacToeEngine,
  type TicTacToeDifficulty,
  type TicTacToeState,
} from '@multigame/game-engines';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

type LocalMode = 'ai' | 'local';

function createState(
  mode: LocalMode,
  playerName: string,
  difficulty: TicTacToeDifficulty,
): TicTacToeState {
  const aiName =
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
      displayName: mode === 'ai' ? aiName : 'Player 2',
      isBot: mode === 'ai',
    },
  ]);
}

export function TicTacToeScreen() {
  const { user } = useAppContext();
  const playerName = user?.displayName ?? 'Player 1';
  const [mode, setMode] = useState<LocalMode>('ai');
  const [difficulty, setDifficulty] = useState<TicTacToeDifficulty>('hard');
  const [state, setState] = useState<TicTacToeState>(() =>
    createState('ai', playerName, 'hard'),
  );
  const [tally, setTally] = useState({ x: 0, o: 0, draws: 0 });
  const [botThinking, setBotThinking] = useState(false);

  const restart = (
    nextMode: LocalMode = mode,
    nextDiff: TicTacToeDifficulty = difficulty,
  ) => {
    setBotThinking(false);
    setState(createState(nextMode, playerName, nextDiff));
  };

  useEffect(() => {
    if (mode !== 'ai' || state.phase !== 'active' || state.currentMark !== 'O') {
      return;
    }
    setBotThinking(true);
    const timer = setTimeout(() => {
      const cell = pickTicTacToeBotMove(state.board, 'O', difficulty);
      const next = ticTacToeEngine.applyAction(state, 'bot', {
        type: 'place',
        cellIndex: cell,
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
      clearTimeout(timer);
      setBotThinking(false);
    };
  }, [mode, difficulty, state]);

  const handlePressCell = (cellIndex: number) => {
    if (state.phase !== 'active' || botThinking) return;
    const actor = mode === 'ai' ? 'p1' : state.currentMark === 'X' ? 'p1' : 'p2';
    const check = ticTacToeEngine.validateAction(state, actor, {
      type: 'place',
      cellIndex,
    });
    if (!check.valid) return;
    const next = ticTacToeEngine.applyAction(state, actor, {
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

  const winSet = new Set(state.winningLine ?? []);
  const currentName =
    state.players.find((p) => p.mark === state.currentMark)?.displayName ?? state.currentMark;
  const winnerName =
    state.players.find((p) => p.mark === state.winnerMark)?.displayName ?? state.winnerMark;

  const statusText =
    state.phase === 'finished'
      ? state.isDraw
        ? 'Draw match'
        : `${winnerName} (${state.winnerMark}) wins!`
      : botThinking
        ? 'AI thinking...'
        : `${currentName}'s turn (${state.currentMark})`;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.controlsCard}>
        <View style={styles.segmentRow}>
          {(
            [
              ['ai', 'vs AI'],
              ['local', 'Local 1v1'],
            ] as const
          ).map(([key, label]) => (
            <Pressable
              key={key}
              onPress={() => {
                setMode(key);
                restart(key, difficulty);
              }}
              style={[styles.segmentBtn, mode === key && styles.segmentBtnActive]}
            >
              <Text style={[styles.segmentText, mode === key && styles.segmentTextActive]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        {mode === 'ai' && (
          <View style={styles.diffRow}>
            {(
              [
                ['easy', 'Easy'],
                ['medium', 'Medium'],
                ['hard', 'Minimax'],
              ] as const
            ).map(([key, label]) => (
              <Pressable
                key={key}
                onPress={() => {
                  setDifficulty(key);
                  restart('ai', key);
                }}
                style={[styles.diffBtn, difficulty === key && styles.diffBtnActive]}
              >
                <Text style={[styles.diffText, difficulty === key && styles.diffTextActive]}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        <View style={styles.tallyRow}>
          <View style={styles.tallyBox}>
            <Text style={styles.tallyLabel}>X wins</Text>
            <Text style={[styles.tallyValue, { color: colors.primary }]}>{tally.x}</Text>
          </View>
          <View style={styles.tallyBox}>
            <Text style={styles.tallyLabel}>Draws</Text>
            <Text style={[styles.tallyValue, { color: colors.textSecondary }]}>
              {tally.draws}
            </Text>
          </View>
          <View style={styles.tallyBox}>
            <Text style={styles.tallyLabel}>O wins</Text>
            <Text style={[styles.tallyValue, { color: colors.highlight }]}>{tally.o}</Text>
          </View>
        </View>
      </SurfaceCard>

      <Text style={styles.statusText}>{statusText}</Text>

      <View style={styles.board}>
        {state.board.map((cell, index) => {
          const isWin = winSet.has(index);
          const disabled = botThinking || cell !== null || state.phase !== 'active';
          return (
            <Pressable
              key={index}
              disabled={disabled}
              onPress={() => handlePressCell(index)}
              android_ripple={{ color: 'rgba(118, 87, 255, 0.25)' }}
              accessibilityLabel={`Cell ${index + 1}${cell ? ` ${cell}` : ' empty'}`}
              style={[
                styles.cell,
                isWin && styles.cellWin,
              ]}
            >
              <Text
                style={[
                  styles.cellMark,
                  cell === 'X' && { color: isWin ? colors.success : colors.primary },
                  cell === 'O' && { color: isWin ? colors.success : colors.highlight },
                ]}
              >
                {cell ?? ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <PrimaryButton
        label={state.phase === 'finished' ? 'Play again' : 'Reset board'}
        onPress={() => restart()}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  controlsCard: {
    gap: spacing.md,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  segmentBtn: {
    flex: 1,
    height: 40,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  segmentText: {
    color: colors.muted,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  segmentTextActive: {
    color: colors.text,
  },
  diffRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  diffBtn: {
    flex: 1,
    height: 36,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diffBtnActive: {
    borderColor: colors.highlight,
    backgroundColor: colors.highlightSoft,
  },
  diffText: {
    color: colors.muted,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
  },
  diffTextActive: {
    color: colors.highlight,
  },
  tallyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  tallyBox: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    alignItems: 'center',
  },
  tallyLabel: {
    color: colors.muted,
    fontSize: 11,
  },
  tallyValue: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
    marginTop: 2,
  },
  statusText: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
    textAlign: 'center',
  },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: 12,
    justifyContent: 'center',
  },
  cell: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellWin: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  cellMark: {
    fontSize: 44,
    fontWeight: typography.weight.bold,
  },
});
