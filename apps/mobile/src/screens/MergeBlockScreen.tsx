import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  createMergeBlockState,
  findBestMergeHint,
  mergeBlockCluster,
  undoMergeBlock,
  type MergeBlockSize,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const SIZES: MergeBlockSize[] = [4, 5, 6, 8];

function blockBg(v: number): string {
  if (v <= 2) return '#1E2942';
  if (v <= 4) return '#27406B';
  if (v <= 8) return '#5B4DFF';
  if (v <= 16) return '#7657FF';
  if (v <= 32) return '#258BFF';
  if (v <= 64) return '#36D9E8';
  return '#28C98A';
}

export function MergeBlockScreen() {
  const [size, setSize] = useState<MergeBlockSize>(4);
  const [state, setState] = useState(() => createMergeBlockState(4));
  const [hintSet, setHintSet] = useState<Set<number>>(new Set());

  const switchSize = (next: MergeBlockSize) => {
    setSize(next);
    setHintSet(new Set());
    setState((prev) => createMergeBlockState(next, prev.bestScores));
  };

  const cellWidth = `${Math.floor(96 / size)}%` as const;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.sizeRow}>
        {SIZES.map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => switchSize(s)}
            style={[styles.sizeBtn, s === size && styles.sizeActive]}
          >
            <Text style={styles.sizeText}>
              {s}×{s}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <SurfaceCard style={styles.statsRow}>
        <View>
          <Text style={styles.label}>SCORE</Text>
          <Text style={styles.value}>{state.score}</Text>
        </View>
        <View>
          <Text style={styles.label}>BEST</Text>
          <Text style={styles.value}>{state.bestScores[state.size] ?? 0}</Text>
        </View>
        <View>
          <Text style={styles.label}>MAX</Text>
          <Text style={styles.value}>{state.maxTile}</Text>
        </View>
      </SurfaceCard>

      <View style={styles.board}>
        {state.board.map((val, idx) => (
          <TouchableOpacity
            key={idx}
            onPress={() => {
              setHintSet(new Set());
              setState((prev) => mergeBlockCluster(prev, idx));
            }}
            style={[
              styles.cell,
              { width: cellWidth, backgroundColor: blockBg(val) },
              hintSet.has(idx) && styles.hintCell,
            ]}
          >
            <Text
              style={[
                styles.cellText,
                size >= 8 && styles.smallText,
                val >= 64 && styles.darkText,
              ]}
            >
              {val}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {state.gameOver && (
        <Text style={styles.overText}>No adjacent matches left — tap Restart.</Text>
      )}

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Hint"
            onPress={() => setHintSet(new Set(findBestMergeHint(state)))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Undo"
            onPress={() => {
              setHintSet(new Set());
              setState((prev) => undoMergeBlock(prev));
            }}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Restart"
            onPress={() => {
              setHintSet(new Set());
              setState((prev) => createMergeBlockState(prev.size, prev.bestScores));
            }}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxxl },
  sizeRow: { flexDirection: 'row', gap: 8 },
  sizeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  sizeActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sizeText: { color: colors.text, fontSize: typography.size.xs, fontWeight: typography.weight.bold },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  label: { color: colors.muted, fontSize: typography.size.xs, textAlign: 'center' },
  value: { color: colors.text, fontSize: typography.size.lg, fontWeight: typography.weight.bold, textAlign: 'center' },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 6,
  },
  cell: {
    aspectRatio: 1,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  hintCell: { borderWidth: 2, borderColor: colors.success },
  cellText: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  smallText: { fontSize: 10 },
  darkText: { color: '#080B14' },
  overText: { color: colors.error, textAlign: 'center', fontSize: typography.size.sm },
  actions: { flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
