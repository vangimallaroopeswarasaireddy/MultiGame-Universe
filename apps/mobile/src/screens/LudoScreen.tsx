import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  createLudoState,
  getLegalLudoTokens,
  moveLudoToken,
  pickLudoBotToken,
  rollLudoDie,
  type LudoState,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

function runBots(start: LudoState): LudoState {
  let curr = start;
  let guard = 0;
  while (
    curr.phase === 'playing' &&
    curr.players[curr.currentPlayerIndex].isBot &&
    guard < 16
  ) {
    guard += 1;
    curr = rollLudoDie(curr);
    if (curr.awaitingMove) {
      curr = moveLudoToken(curr, pickLudoBotToken(curr));
    }
  }
  return curr;
}

export function LudoScreen() {
  const [state, setState] = useState(() => createLudoState(4, 1));
  const active = state.players[state.currentPlayerIndex];
  const isHumanTurn = state.phase === 'playing' && !active.isBot;
  const legal =
    isHumanTurn && state.awaitingMove && state.dice !== null
      ? getLegalLudoTokens(active, state.dice)
      : [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.topCard}>
        <Text style={styles.message}>{state.message}</Text>
        <Text style={styles.dice}>Last Roll: {state.dice ?? '—'}</Text>
      </SurfaceCard>

      {isHumanTurn && !state.awaitingMove && (
        <PrimaryButton
          label="Roll Die"
          onPress={() => setState((prev) => runBots(rollLudoDie(prev)))}
        />
      )}

      {state.players.map((p, pIdx) => (
        <SurfaceCard key={p.color} style={styles.playerCard}>
          <Text style={styles.playerTitle}>
            {p.name} ({p.color.toUpperCase()})
          </Text>
          <View style={styles.tokens}>
            {p.tokens.map((prog, ti) => {
              const canTap = pIdx === state.currentPlayerIndex && legal.includes(ti);
              return (
                <TouchableOpacity
                  key={ti}
                  disabled={!canTap}
                  onPress={() =>
                    setState((prev) => runBots(moveLudoToken(prev, ti)))
                  }
                  style={[styles.tokenBtn, canTap && styles.tokenActive]}
                >
                  <Text style={styles.tokenText}>
                    #{ti + 1}: {prog === -1 ? 'Yard' : prog === 56 ? 'Home' : `${prog}/56`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </SurfaceCard>
      ))}

      <PrimaryButton label="New Match" onPress={() => setState(createLudoState(4, 1))} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxxl },
  topCard: { gap: 4 },
  message: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  dice: { color: colors.highlight, fontSize: typography.size.lg, fontWeight: typography.weight.bold },
  playerCard: { gap: spacing.xs },
  playerTitle: { color: colors.textSecondary, fontSize: typography.size.xs, fontWeight: typography.weight.bold },
  tokens: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tokenBtn: {
    width: '48%',
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    padding: 8,
    alignItems: 'center',
  },
  tokenActive: { borderColor: colors.success, backgroundColor: 'rgba(40, 201, 138, 0.2)' },
  tokenText: { color: colors.text, fontSize: typography.size.xs },
});
