import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  createSnakeState,
  queueSnakeDirection,
  SNAKE_SPEED_MS,
  stepSnake,
  type SnakeDirection,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const BOARD_W = 14;
const BOARD_H = 14;

export function SnakeScreen() {
  const [state, setState] = useState(() =>
    createSnakeState('classic', 0, BOARD_W, BOARD_H),
  );

  useEffect(() => {
    if (state.phase !== 'playing') return;
    const id = setInterval(() => {
      setState((prev) => stepSnake(prev));
    }, SNAKE_SPEED_MS[state.speed] + 40);
    return () => clearInterval(id);
  }, [state.phase, state.speed]);

  const turn = (dir: SnakeDirection) => {
    setState((prev) => queueSnakeDirection(prev, dir));
  };

  const snakeSet = new Set(state.snake.map((p) => `${p.x},${p.y}`));
  const headKey = `${state.snake[0].x},${state.snake[0].y}`;
  const foodKey = `${state.food.x},${state.food.y}`;

  return (
    <View style={styles.container}>
      <SurfaceCard style={styles.statsRow}>
        <View>
          <Text style={styles.label}>SCORE</Text>
          <Text style={styles.value}>{state.score}</Text>
        </View>
        <View>
          <Text style={styles.label}>BEST</Text>
          <Text style={styles.value}>{state.bestScore}</Text>
        </View>
        <View>
          <Text style={styles.label}>LENGTH</Text>
          <Text style={styles.value}>{state.snake.length}</Text>
        </View>
      </SurfaceCard>

      <View style={styles.board}>
        {Array.from({ length: BOARD_H }, (_, y) => (
          <View key={y} style={styles.row}>
            {Array.from({ length: BOARD_W }, (_, x) => {
              const key = `${x},${y}`;
              const isHead = key === headKey;
              const isBody = snakeSet.has(key);
              const isFood = key === foodKey;
              return (
                <View
                  key={x}
                  style={[
                    styles.cell,
                    isBody && styles.snakeBody,
                    isHead && styles.snakeHead,
                    isFood && styles.food,
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>

      <Text style={styles.status}>
        {state.phase === 'ready'
          ? 'Tap any direction to start!'
          : state.phase === 'gameover'
            ? 'Game over! Tap Restart to play again.'
            : state.phase === 'paused'
              ? 'Paused'
              : 'Playing...'}
      </Text>

      <View style={styles.dpad}>
        <TouchableOpacity style={styles.padBtn} onPress={() => turn('up')}>
          <Text style={styles.padText}>▲</Text>
        </TouchableOpacity>
        <View style={styles.dpadRow}>
          <TouchableOpacity style={styles.padBtn} onPress={() => turn('left')}>
            <Text style={styles.padText}>◄</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.padBtn} onPress={() => turn('down')}>
            <Text style={styles.padText}>▼</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.padBtn} onPress={() => turn('right')}>
            <Text style={styles.padText}>►</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label={state.phase === 'paused' ? 'Resume' : 'Pause'}
            onPress={() =>
              setState((prev) => ({
                ...prev,
                phase:
                  prev.phase === 'playing'
                    ? 'paused'
                    : prev.phase === 'paused'
                      ? 'playing'
                      : prev.phase,
              }))
            }
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Restart"
            onPress={() =>
              setState((prev) =>
                createSnakeState('classic', prev.bestScore, BOARD_W, BOARD_H),
              )
            }
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.lg,
    gap: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  label: {
    color: colors.muted,
    fontSize: typography.size.xs,
    textAlign: 'center',
  },
  value: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    textAlign: 'center',
  },
  board: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    aspectRatio: 1,
    justifyContent: 'space-between',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    margin: 1,
    borderRadius: 3,
    backgroundColor: '#101626',
  },
  snakeBody: {
    backgroundColor: '#28C98A',
  },
  snakeHead: {
    backgroundColor: '#36D9E8',
  },
  food: {
    backgroundColor: '#FF5C72',
    borderRadius: 99,
  },
  status: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    textAlign: 'center',
  },
  dpad: {
    alignItems: 'center',
    gap: 8,
  },
  dpadRow: {
    flexDirection: 'row',
    gap: 8,
  },
  padBtn: {
    width: 64,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  padText: {
    color: colors.highlight,
    fontSize: 18,
    fontWeight: typography.weight.bold,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  flexOne: {
    flex: 1,
  },
});
