import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  BUBBLE_COLORS,
  BUBBLE_HEIGHT,
  BUBBLE_RADIUS,
  BUBBLE_SHOOTER_X,
  BUBBLE_SHOOTER_Y,
  BUBBLE_WIDTH,
  clampBubbleAngle,
  createBubbleShooterState,
  fireBubbleShot,
  getBubbleCenter,
  MAX_CAMPAIGN_LEVEL,
  stepBubbleShot,
  swapShooterBubble,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const SCALE = 0.68;

export function BubbleShooterScreen() {
  const [state, setState] = useState(() => createBubbleShooterState(1));
  const [aimAngle, setAimAngle] = useState(-Math.PI / 2);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (state.phase !== 'moving') return;
    const id = setInterval(() => {
      const next = stepBubbleShot(stateRef.current, 0.025);
      setState(next);
    }, 25);
    return () => clearInterval(id);
  }, [state.phase]);

  const loadLevel = (lvl: number) => {
    const safe = Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, lvl));
    setState((prev) => createBubbleShooterState(safe, prev.bestScore, 0));
  };

  const w = BUBBLE_WIDTH * SCALE;
  const h = BUBBLE_HEIGHT * SCALE;
  const r = BUBBLE_RADIUS * SCALE;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.statsRow}>
        <Text style={styles.meta}>Level {state.level}</Text>
        <Text style={styles.score}>Score: {state.score}</Text>
        <Text style={styles.meta}>Drop in: {state.shotsUntilDrop}</Text>
      </SurfaceCard>

      <View style={[styles.arena, { width: w, height: h }]}>
        {state.bubbles.map((b) => {
          const p = getBubbleCenter(b.row, b.col, state.ceilingOffsetRows);
          return (
            <View
              key={`${b.row}-${b.col}`}
              style={{
                position: 'absolute',
                left: (p.x - BUBBLE_RADIUS) * SCALE,
                top: (p.y - BUBBLE_RADIUS) * SCALE,
                width: r * 2,
                height: r * 2,
                borderRadius: r,
                backgroundColor: BUBBLE_COLORS[b.color] ?? '#FFFFFF',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.35)',
              }}
            />
          );
        })}

        {state.moving && (
          <View
            style={{
              position: 'absolute',
              left: (state.moving.x - BUBBLE_RADIUS) * SCALE,
              top: (state.moving.y - BUBBLE_RADIUS) * SCALE,
              width: r * 2,
              height: r * 2,
              borderRadius: r,
              backgroundColor: BUBBLE_COLORS[state.moving.color] ?? '#FFFFFF',
            }}
          />
        )}

        <View
          style={{
            position: 'absolute',
            left: (BUBBLE_SHOOTER_X - BUBBLE_RADIUS) * SCALE,
            top: (BUBBLE_SHOOTER_Y - BUBBLE_RADIUS) * SCALE,
            width: r * 2,
            height: r * 2,
            borderRadius: r,
            backgroundColor: BUBBLE_COLORS[state.currentColor] ?? '#FFFFFF',
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }}
        />
        <View
          style={{
            position: 'absolute',
            left: (BUBBLE_SHOOTER_X + Math.cos(aimAngle) * 52) * SCALE - 4,
            top: (BUBBLE_SHOOTER_Y + Math.sin(aimAngle) * 52) * SCALE - 4,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: colors.highlight,
          }}
        />
      </View>

      <View style={styles.row}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="◄ Aim"
            onPress={() => setAimAngle((a) => clampBubbleAngle(a - 0.14))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Shoot"
            onPress={() => setState((prev) => fireBubbleShot(prev, aimAngle))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Aim ►"
            onPress={() => setAimAngle((a) => clampBubbleAngle(a + 0.14))}
          />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Swap Bubble"
            onPress={() => setState((prev) => swapShooterBubble(prev))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label={state.phase === 'won' ? 'Next Level →' : 'Restart'}
            onPress={() => loadLevel(state.phase === 'won' ? state.level + 1 : state.level)}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, alignItems: 'center', paddingBottom: spacing.xxxl },
  statsRow: { width: '100%', flexDirection: 'row', justifyContent: 'space-between' },
  meta: { color: colors.muted, fontSize: typography.size.xs, fontWeight: typography.weight.semibold },
  score: { color: colors.highlight, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  arena: {
    position: 'relative',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { width: '100%', flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
