import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  createGame2048State,
  moveGame2048,
  undoGame2048,
  type Direction2048,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

function tileColor(value: number): string {
  if (value === 0) return '#151E30';
  if (value === 2) return '#27344E';
  if (value === 4) return '#314468';
  if (value === 8) return '#7657FF';
  if (value === 16) return '#5B4DFF';
  if (value === 32) return '#258BFF';
  if (value === 64) return '#36D9E8';
  return '#28C98A';
}

export function Game2048Screen() {
  const [state, setState] = useState(() => createGame2048State(0));

  const move = (dir: Direction2048) => {
    setState((prev) => moveGame2048(prev, dir));
  };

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
          <Text style={styles.label}>MOVES</Text>
          <Text style={styles.value}>{state.moves}</Text>
        </View>
      </SurfaceCard>

      <View style={styles.grid}>
        {state.board.map((val, idx) => (
          <View
            key={idx}
            style={[styles.cell, { backgroundColor: tileColor(val) }]}
          >
            <Text style={[styles.cellText, val >= 64 && styles.darkText]}>
              {val === 0 ? '' : val}
            </Text>
          </View>
        ))}
      </View>

      {state.over && (
        <Text style={styles.status}>No moves left — tap New Game to try again.</Text>
      )}
      {state.won && !state.over && (
        <Text style={styles.winStatus}>You reached 2048! Keep going for a higher score.</Text>
      )}

      <View style={styles.dpad}>
        <TouchableOpacity style={styles.padBtn} onPress={() => move('up')}>
          <Text style={styles.padText}>▲</Text>
        </TouchableOpacity>
        <View style={styles.dpadRow}>
          <TouchableOpacity style={styles.padBtn} onPress={() => move('left')}>
            <Text style={styles.padText}>◄</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.padBtn} onPress={() => move('down')}>
            <Text style={styles.padText}>▼</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.padBtn} onPress={() => move('right')}>
            <Text style={styles.padText}>►</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Undo"
            onPress={() => setState((prev) => undoGame2048(prev))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="New Game"
            onPress={() => setState((prev) => createGame2048State(prev.bestScore))}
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cell: {
    width: '22.8%',
    aspectRatio: 1,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold,
  },
  darkText: {
    color: '#080B14',
  },
  status: {
    color: colors.error,
    fontSize: typography.size.sm,
    textAlign: 'center',
  },
  winStatus: {
    color: colors.success,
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
