import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  applySudokuDigit,
  applySudokuHint,
  createSeededRng,
  createSudokuState,
  getSudokuLevelConfig,
  MAX_CAMPAIGN_LEVEL,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

function makeLevel(level: number) {
  const cfg = getSudokuLevelConfig(level);
  return createSudokuState(cfg.difficulty, createSeededRng(cfg.seed));
}

export function SudokuScreen() {
  const [level, setLevel] = useState(1);
  const [state, setState] = useState(() => makeLevel(1));

  const loadLevel = (lvl: number) => {
    const safe = Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, lvl));
    setLevel(safe);
    setState(makeLevel(safe));
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.statsRow}>
        <Text style={styles.meta}>Level {level}</Text>
        <Text style={styles.meta}>
          Mistakes: {state.mistakes}/{state.maxMistakes}
        </Text>
        <Text style={styles.meta}>Hints: {state.hintsUsed}</Text>
      </SurfaceCard>

      <View style={styles.board}>
        {state.values.map((val, idx) => {
          const r = Math.floor(idx / 9);
          const c = idx % 9;
          const given = state.puzzle[idx] !== 0;
          const selected = state.selectedIndex === idx;
          const wrong = !given && val !== 0 && val !== state.solution[idx];
          return (
            <TouchableOpacity
              key={idx}
              onPress={() => setState((prev) => ({ ...prev, selectedIndex: idx }))}
              style={[
                styles.cell,
                c % 3 === 2 && c < 8 && styles.thickRight,
                r % 3 === 2 && r < 8 && styles.thickBottom,
                selected && styles.selected,
                wrong && styles.wrongCell,
              ]}
            >
              <Text
                style={[
                  styles.cellText,
                  given && styles.givenText,
                  wrong && styles.wrongText,
                ]}
              >
                {val === 0 ? '' : val}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {state.completed && (
        <PrimaryButton
          label={`Solved! Level ${Math.min(MAX_CAMPAIGN_LEVEL, level + 1)} →`}
          onPress={() => loadLevel(level + 1)}
        />
      )}
      {state.failed && (
        <Text style={styles.errorText}>Too many mistakes — tap Reset to retry.</Text>
      )}

      <View style={styles.pad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
          <TouchableOpacity
            key={d}
            style={styles.numBtn}
            onPress={() =>
              setState((prev) =>
                prev.selectedIndex === null
                  ? prev
                  : applySudokuDigit(prev, prev.selectedIndex, d),
              )
            }
          >
            <Text style={styles.numText}>{d}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.actions}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label={state.notesMode ? 'Notes: ON' : 'Notes: OFF'}
            onPress={() => setState((prev) => ({ ...prev, notesMode: !prev.notesMode }))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Hint"
            onPress={() => setState((prev) => applySudokuHint(prev))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton label="Reset" onPress={() => loadLevel(level)} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxxl },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between' },
  meta: { color: colors.muted, fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  board: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderColor: colors.highlight,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  cell: {
    width: '11.1111%',
    aspectRatio: 1,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  thickRight: { borderRightWidth: 2, borderRightColor: colors.highlight },
  thickBottom: { borderBottomWidth: 2, borderBottomColor: colors.highlight },
  selected: { backgroundColor: 'rgba(118, 87, 255, 0.32)' },
  wrongCell: { backgroundColor: colors.errorSoft },
  cellText: { color: colors.highlight, fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  givenText: { color: colors.text, fontWeight: typography.weight.bold },
  wrongText: { color: colors.error },
  errorText: { color: colors.error, textAlign: 'center', fontSize: typography.size.sm },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  numBtn: {
    width: '18%',
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
  },
  numText: { color: colors.text, fontSize: typography.size.md, fontWeight: typography.weight.bold },
  actions: { flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
