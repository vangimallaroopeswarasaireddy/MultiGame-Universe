import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  AI_BOT_NAMES,
  createPoolState,
  getPoolPockets,
  pickPoolBotShot,
  placeCueBall,
  POOL_HEIGHT,
  POOL_WIDTH,
  shootPoolCue,
  stepPoolPhysics,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const TABLE_W = 336;
const SCALE = TABLE_W / POOL_WIDTH;
const TABLE_H = POOL_HEIGHT * SCALE;

function ballColor(n: number): string {
  if (n === 0) return '#FFFFFF';
  if (n === 8) return '#111827';
  const palette = ['#F59E0B', '#2563EB', '#DC2626', '#7C3AED', '#EA580C', '#059669', '#991B1B'];
  return palette[(n - 1) % palette.length];
}

export function PoolScreen() {
  const [state, setState] = useState(() => createPoolState());
  const [angleDeg, setAngleDeg] = useState(0);
  const [power, setPower] = useState(0.78);
  const trackerRef = useRef<{ pocketed: number[]; firstHit: number | null }>({
    pocketed: [],
    firstHit: null,
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const botName = AI_BOT_NAMES[1]; // Sai

  useEffect(() => {
    if (state.phase !== 'moving') return;
    const id = setInterval(() => {
      const next = stepPoolPhysics(stateRef.current, 0.024, trackerRef.current);
      if (next.phase !== 'moving') {
        trackerRef.current = { pocketed: [], firstHit: null };
      }
      setState(next);
    }, 24);
    return () => clearInterval(id);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== 'aiming' || state.turn !== 1) return;
    const t = setTimeout(() => {
      const shot = pickPoolBotShot(stateRef.current);
      const ready = shot.cuePlace
        ? placeCueBall(stateRef.current, shot.cuePlace.x, shot.cuePlace.y)
        : stateRef.current;
      trackerRef.current = { pocketed: [], firstHit: null };
      setState(shootPoolCue(ready, shot.angleRad, shot.power));
    }, 650);
    return () => clearTimeout(t);
  }, [state.phase, state.turn]);

  const pockets = getPoolPockets();
  const cue = state.balls.find((b) => b.number === 0 && !b.pocketed);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.topCard}>
        <Text style={styles.title}>
          You vs {botName} · Turn: {state.turn === 0 ? 'You' : botName}
        </Text>
        <Text style={styles.meta}>{state.lastMessage}</Text>
      </SurfaceCard>

      <View style={[styles.table, { width: TABLE_W, height: TABLE_H }]}>
        {pockets.map((p, idx) => (
          <View
            key={idx}
            style={{
              position: 'absolute',
              left: (p.x - 18) * SCALE,
              top: (p.y - 18) * SCALE,
              width: 36 * SCALE,
              height: 36 * SCALE,
              borderRadius: 18 * SCALE,
              backgroundColor: '#05070D',
            }}
          />
        ))}
        {state.balls
          .filter((b) => !b.pocketed)
          .map((b) => (
            <View
              key={b.number}
              style={{
                position: 'absolute',
                left: (b.x - b.radius) * SCALE,
                top: (b.y - b.radius) * SCALE,
                width: b.radius * 2 * SCALE,
                height: b.radius * 2 * SCALE,
                borderRadius: b.radius * SCALE,
                backgroundColor: ballColor(b.number),
                borderWidth: b.number >= 9 ? 2 : 0.6,
                borderColor: b.number >= 9 ? '#FFFFFF' : 'rgba(255,255,255,0.4)',
              }}
            />
          ))}
        {state.phase === 'aiming' && state.turn === 0 && cue && (
          <View
            style={{
              position: 'absolute',
              left: (cue.x + Math.cos((angleDeg * Math.PI) / 180) * 68) * SCALE - 3.5,
              top: (cue.y + Math.sin((angleDeg * Math.PI) / 180) * 68) * SCALE - 3.5,
              width: 7,
              height: 7,
              borderRadius: 4,
              backgroundColor: '#36D9E8',
            }}
          />
        )}
      </View>

      <View style={styles.row}>
        <View style={styles.flexOne}>
          <PrimaryButton label="Aim ◄" onPress={() => setAngleDeg((a) => a - 8)} />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label={`Shoot (${Math.round(power * 100)}%)`}
            onPress={() => {
              if (state.phase !== 'aiming' || state.turn !== 0) return;
              trackerRef.current = { pocketed: [], firstHit: null };
              setState((prev) =>
                shootPoolCue(prev, (angleDeg * Math.PI) / 180, power),
              );
            }}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton label="Aim ►" onPress={() => setAngleDeg((a) => a + 8)} />
        </View>
      </View>

      <View style={styles.row}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Power -"
            onPress={() => setPower((p) => Math.max(0.3, +(p - 0.1).toFixed(2)))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Power +"
            onPress={() => setPower((p) => Math.min(1, +(p + 0.1).toFixed(2)))}
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton label="New Rack" onPress={() => setState(createPoolState())} />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.sm, alignItems: 'center', paddingBottom: spacing.xxxl },
  topCard: { width: '100%', gap: 4 },
  title: { color: colors.text, fontSize: typography.size.sm, fontWeight: typography.weight.bold },
  meta: { color: colors.highlight, fontSize: typography.size.xs },
  table: {
    position: 'relative',
    backgroundColor: '#0F6B4B',
    borderRadius: radii.md,
    borderWidth: 8,
    borderColor: '#3B2314',
    overflow: 'hidden',
  },
  row: { width: '100%', flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
