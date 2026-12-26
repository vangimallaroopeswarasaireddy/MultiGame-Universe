import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import {
  AI_BOT_NAMES,
  CARROM_BOARD_SIZE,
  createCarromState,
  getCarromPockets,
  launchCarromShot,
  pickCarromBotShot,
  positionCarromStriker,
  stepCarromPhysics,
  type CarromDiscKind,
} from '@multigame/game-engines';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

const BOARD_PX = 320;
const SCALE = BOARD_PX / CARROM_BOARD_SIZE;

export function CarromScreen() {
  const [state, setState] = useState(() => createCarromState());
  const [angleDeg, setAngleDeg] = useState(-90);
  const [power, setPower] = useState(0.75);
  const pocketedRef = useRef<CarromDiscKind[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;
  const botName = AI_BOT_NAMES[0]; // Rohan

  useEffect(() => {
    if (state.phase !== 'moving') return;
    const id = setInterval(() => {
      const next = stepCarromPhysics(stateRef.current, 0.024, pocketedRef.current);
      if (next.phase !== 'moving') pocketedRef.current = [];
      setState(next);
    }, 24);
    return () => clearInterval(id);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== 'aiming' || state.turn !== 1) return;
    const t = setTimeout(() => {
      const shot = pickCarromBotShot(stateRef.current);
      const positioned = positionCarromStriker(stateRef.current, shot.strikerX);
      pocketedRef.current = [];
      setState(launchCarromShot(positioned, shot.angleRad, shot.power));
    }, 650);
    return () => clearTimeout(t);
  }, [state.phase, state.turn]);

  const pockets = getCarromPockets();
  const striker = state.discs.find((d) => d.kind === 'striker');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.topCard}>
        <Text style={styles.title}>
          You (White) {state.scores[0]} — {state.scores[1]} {botName} (Black)
        </Text>
        <Text style={styles.meta}>{state.lastMessage}</Text>
      </SurfaceCard>

      <View style={[styles.board, { width: BOARD_PX, height: BOARD_PX }]}>
        {pockets.map((p, idx) => (
          <View
            key={idx}
            style={{
              position: 'absolute',
              left: (p.x - 24) * SCALE,
              top: (p.y - 24) * SCALE,
              width: 48 * SCALE,
              height: 48 * SCALE,
              borderRadius: 24 * SCALE,
              backgroundColor: '#05070D',
            }}
          />
        ))}
        {state.discs
          .filter((d) => !d.pocketed)
          .map((d) => {
            const bg =
              d.kind === 'white'
                ? '#F5F7FF'
                : d.kind === 'black'
                  ? '#1E293B'
                  : d.kind === 'queen'
                    ? '#EF4444'
                    : '#36D9E8';
            return (
              <View
                key={d.id}
                style={{
                  position: 'absolute',
                  left: (d.x - d.radius) * SCALE,
                  top: (d.y - d.radius) * SCALE,
                  width: d.radius * 2 * SCALE,
                  height: d.radius * 2 * SCALE,
                  borderRadius: d.radius * SCALE,
                  backgroundColor: bg,
                  borderWidth: 1,
                  borderColor: 'rgba(255,255,255,0.45)',
                }}
              />
            );
          })}
        {state.phase === 'aiming' && state.turn === 0 && striker && (
          <View
            style={{
              position: 'absolute',
              left:
                (striker.x + Math.cos((angleDeg * Math.PI) / 180) * 68) * SCALE - 4,
              top:
                (striker.y + Math.sin((angleDeg * Math.PI) / 180) * 68) * SCALE - 4,
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: '#F5B841',
            }}
          />
        )}
      </View>

      <View style={styles.row}>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Slide ◄"
            onPress={() =>
              setState((prev) => positionCarromStriker(prev, prev.strikerX - 24))
            }
          />
        </View>
        <View style={styles.flexOne}>
          <PrimaryButton
            label="Slide ►"
            onPress={() =>
              setState((prev) => positionCarromStriker(prev, prev.strikerX + 24))
            }
          />
        </View>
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
              pocketedRef.current = [];
              setState((prev) =>
                launchCarromShot(prev, (angleDeg * Math.PI) / 180, power),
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
          <PrimaryButton label="New" onPress={() => setState(createCarromState())} />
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
  board: {
    position: 'relative',
    backgroundColor: '#C59A62',
    borderRadius: radii.md,
    borderWidth: 8,
    borderColor: '#3B2314',
    overflow: 'hidden',
  },
  row: { width: '100%', flexDirection: 'row', gap: spacing.xs },
  flexOne: { flex: 1 },
});
