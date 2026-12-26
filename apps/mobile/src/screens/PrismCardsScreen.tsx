import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  canPlayPrismCard,
  createPrismGameState,
  drawPrismCardAndPass,
  pickPrismBotAction,
  playPrismCard,
  type PrismCard,
  type PrismCardsState,
  type PrismSuit,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

function suitColor(suit: PrismCard['suit']): string {
  if (suit === 'crimson') return '#E11D48';
  if (suit === 'sapphire') return '#0284C7';
  if (suit === 'emerald') return '#059669';
  if (suit === 'amber') return '#D97706';
  return '#7657FF';
}

function label(c: PrismCard): string {
  if (c.kind === 'number') return String(c.value ?? 0);
  if (c.kind === 'prism_wild') return 'WILD';
  if (c.kind === 'prism_draw4') return '+4';
  if (c.kind === 'draw2') return '+2';
  return c.kind.toUpperCase();
}

function runBots(start: PrismCardsState): PrismCardsState {
  let curr = start;
  let guard = 0;
  while (curr.phase === 'playing' && curr.players[curr.currentPlayerIndex].isBot && guard < 12) {
    guard += 1;
    const actor = curr.players[curr.currentPlayerIndex];
    const act = pickPrismBotAction(curr);
    curr =
      act.type === 'draw'
        ? drawPrismCardAndPass(curr, actor.id)
        : playPrismCard(curr, actor.id, act.cardId, act.chosenSuit);
  }
  return curr;
}

export function PrismCardsScreen() {
  const [state, setState] = useState(() => createPrismGameState());
  const [wildSuit, setWildSuit] = useState<PrismSuit>('sapphire');
  const me = state.players[0];
  const top = state.discardPile[state.discardPile.length - 1];
  const myTurn = state.phase === 'playing' && state.currentPlayerIndex === 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.topCard}>
        <Text style={styles.message}>{state.statusMessage}</Text>
        <Text style={styles.meta}>
          Active Suit: {state.activeSuit.toUpperCase()} · Draw Pile: {state.drawPile.length}
        </Text>
      </SurfaceCard>

      <View style={styles.tableRow}>
        <View style={[styles.card, { backgroundColor: suitColor(top.suit) }]}>
          <Text style={styles.cardText}>{label(top)}</Text>
          <Text style={styles.cardSuit}>{top.suit}</Text>
        </View>
        <View style={styles.opponents}>
          {state.players.slice(1).map((p) => (
            <Text key={p.id} style={styles.meta}>
              {p.name}: {p.hand.length} cards
            </Text>
          ))}
        </View>
      </View>

      <View style={styles.suitRow}>
        {(['crimson', 'sapphire', 'emerald', 'amber'] as PrismSuit[]).map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => setWildSuit(s)}
            style={[styles.suitBtn, wildSuit === s && { backgroundColor: suitColor(s) }]}
          >
            <Text style={styles.suitBtnText}>{s.slice(0, 3).toUpperCase()}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Your Hand ({me.hand.length})</Text>
      <View style={styles.hand}>
        {me.hand.map((c) => {
          const ok = myTurn && canPlayPrismCard(c, top, state.activeSuit);
          return (
            <TouchableOpacity
              key={c.id}
              disabled={!ok}
              onPress={() =>
                setState((prev) =>
                  runBots(
                    playPrismCard(prev, me.id, c.id, c.suit === 'wild' ? wildSuit : undefined),
                  ),
                )
              }
              style={[
                styles.card,
                { backgroundColor: suitColor(c.suit) },
                !ok && styles.disabledCard,
              ]}
            >
              <Text style={styles.cardText}>{label(c)}</Text>
              <Text style={styles.cardSuit}>{c.suit}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.actions}>
        {myTurn && (
          <View style={styles.flexOne}>
            <PrimaryButton
              label="Draw Card"
              onPress={() => setState((prev) => runBots(drawPrismCardAndPass(prev, me.id)))}
            />
          </View>
        )}
        <View style={styles.flexOne}>
          <PrimaryButton label="New Match" onPress={() => setState(createPrismGameState())} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxxl },
  topCard: { gap: 4 },
  message: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.semibold },
  meta: { color: colors.muted, fontSize: typography.size.xs },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  opponents: { gap: 4 },
  suitRow: { flexDirection: 'row', gap: 6 },
  suitBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  suitBtnText: { color: colors.text, fontSize: typography.size.xs, fontWeight: typography.weight.bold },
  sectionTitle: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  hand: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: {
    width: 68,
    height: 92,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  disabledCard: { opacity: 0.42 },
  cardText: { color: '#FFFFFF', fontSize: typography.size.md, fontWeight: typography.weight.bold },
  cardSuit: { color: '#F5F7FF', fontSize: 9, textTransform: 'uppercase', marginTop: 4 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flexOne: { flex: 1 },
});
