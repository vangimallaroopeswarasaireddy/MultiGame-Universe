import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  clickArrowTile,
  createArrowPuzzleState,
  findArrowHintIndex,
  MAX_CAMPAIGN_LEVEL,
  undoArrowMove,
  type ArrowDirection,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const GLYPH: Record<ArrowDirection, string> = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

export function ArrowPuzzleScreen() {
  const [state, setState] = useState(() => createArrowPuzzleState(1));
  const [hintIdx, setHintIdx] = useState<number | null>(null);

  const loadLevel = (level: number) => {
    setHintIdx(null);
    setState(createArrowPuzzleState(Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, level))));
  };

  const cellPct = `${Math.floor(92 / state.size)}%` as const;

  return (
    <View style={styles.container}>
      <SurfaceCard style={styles.statsRow}>
        <Text style={styles.meta}>Level {state.level}</Text>
        <Text style={styles.score}>
          {state.cleared} / {state.totalArrows} cleared
        </Text>
        <Text style={styles.meta}>Moves: {state.moves}</Text>
      </SurfaceCard>

      <View style={styles.grid}>
        {state.grid.map((dir, idx) => (
          <TouchableOpacity
            key={idx}
            disabled={!dir}
            onPress={() => {
              setHintIdx(null);
              setState((prev) => clickArrowTile(prev, idx));
            }}
            style={[
              styles.cell,
              { width: cellPct },
              !dir && styles.emptyCell,
              hintIdx === idx && styles.hintCell,
              state.blockedIndex === idx && styles.blockedCell,
            ]}
          >
            <Text style={styles.arrowText}>{dir ? GLYPH[dir] : ''}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {state.phase === 'won' && (
        <PrimaryButton
          label={`Level ${state.level} cleared! Next level →`}
          onPress={() => loadLevel(state.level + 1)}
        />
      )}

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Hint"
            onPress={() => setHintIdx(findArrowHintIndex(state))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Undo"
            onPress={() => {
              setHintIdx(null);
              setState((prev) => undoArrowMove(prev));
            }}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton label="Reset" onPress={() => loadLevel(state.level)} />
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
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meta: {
    color: colors.muted,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  score: {
    color: colors.highlight,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
  },
  cell: {
    aspectRatio: 1,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(54, 217, 232, 0.45)',
    backgroundColor: 'rgba(54, 217, 232, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCell: {
    borderColor: 'transparent',
    backgroundColor: '#101626',
  },
  hintCell: {
    borderColor: colors.success,
    backgroundColor: 'rgba(40, 201, 138, 0.28)',
  },
  blockedCell: {
    borderColor: colors.error,
    backgroundColor: 'rgba(255, 92, 114, 0.28)',
  },
  arrowText: {
    color: colors.text,
    fontSize: 20,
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
