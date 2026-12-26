import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  canPlaceBlock,
  createBlockBlasterState,
  placeBlockPiece,
  type BlockShape,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const PIECE_COLORS: Record<number, string> = {
  1: '#36D9E8',
  2: '#7657FF',
  3: '#258BFF',
  4: '#28C98A',
  5: '#F5B841',
  6: '#FF5C72',
};

function ShapePreview({ shape }: { shape: BlockShape }) {
  const maxR = Math.max(...shape.cells.map((c) => c[0])) + 1;
  const maxC = Math.max(...shape.cells.map((c) => c[1])) + 1;
  const set = new Set(shape.cells.map(([r, c]) => `${r},${c}`));
  return (
    <View style={{ gap: 2 }}>
      {Array.from({ length: maxR }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 2 }}>
          {Array.from({ length: maxC }, (_, c) => (
            <View
              key={c}
              style={{
                width: 11,
                height: 11,
                borderRadius: 2,
                backgroundColor: set.has(`${r},${c}`)
                  ? PIECE_COLORS[shape.color] ?? colors.highlight
                  : 'transparent',
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

export function BlockBlasterScreen() {
  const [state, setState] = useState(() => createBlockBlasterState(0));
  const [selectedTray, setSelectedTray] = useState<number | null>(0);
  const selectedPiece = selectedTray !== null ? state.tray[selectedTray] : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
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
          <Text style={styles.label}>LINES</Text>
          <Text style={styles.value}>{state.linesCleared}</Text>
        </View>
      </SurfaceCard>

      <View style={styles.board}>
        {state.board.map((val, idx) => {
          const r = Math.floor(idx / state.size);
          const c = idx % state.size;
          const ok =
            selectedPiece !== null &&
            canPlaceBlock(state.board, selectedPiece, r, c, state.size);
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => {
                if (selectedTray === null || !selectedPiece) return;
                if (!canPlaceBlock(state.board, selectedPiece, r, c, state.size)) return;
                setState((prev) => placeBlockPiece(prev, selectedTray, r, c));
                setSelectedTray(null);
              }}
              style={[
                styles.cell,
                {
                  backgroundColor: val ? PIECE_COLORS[val] ?? colors.primary : '#101626',
                },
                ok && val === 0 && styles.validAnchor,
              ]}
            />
          );
        })}
      </View>

      <Text style={styles.helper}>
        {state.gameOver
          ? 'No pieces fit — tap Restart!'
          : selectedPiece
            ? 'Tap an anchor square on the board to place the selected block.'
            : 'Select a block from the tray below.'}
      </Text>

      <View style={styles.trayRow}>
        {state.tray.map((piece, idx) => (
          <TouchableOpacity
            key={idx}
            disabled={!piece}
            onPress={() => setSelectedTray(idx)}
            style={[
              styles.traySlot,
              selectedTray === idx && piece && styles.trayActive,
              !piece && styles.trayEmpty,
            ]}
          >
            {piece ? <ShapePreview shape={piece} /> : <Text style={styles.label}>Used</Text>}
          </TouchableOpacity>
        ))}
      </View>

      <PrimaryButton
        label="Restart"
        onPress={() => {
          setSelectedTray(0);
          setState((prev) => createBlockBlasterState(prev.bestScore));
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxxl },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  label: { color: colors.muted, fontSize: typography.size.xs, textAlign: 'center' },
  value: { color: colors.text, fontSize: typography.size.xl, fontWeight: typography.weight.bold, textAlign: 'center' },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
  },
  cell: { width: '11.9%', aspectRatio: 1, borderRadius: 4 },
  validAnchor: { borderWidth: 1, borderColor: 'rgba(54,217,232,0.35)' },
  helper: { color: colors.textSecondary, fontSize: typography.size.xs, textAlign: 'center' },
  trayRow: { flexDirection: 'row', gap: 8 },
  traySlot: {
    flex: 1,
    minHeight: 86,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  trayActive: { borderColor: colors.highlight, backgroundColor: colors.card },
  trayEmpty: { opacity: 0.4 },
});
