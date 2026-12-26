import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { buildGameCardViewModel } from '@multigame/game-ui';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';
import type { RootStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'GameDetail'>;

export function GameDetailScreen({ route, navigation }: Props) {
  const { game } = route.params;
  const vm = buildGameCardViewModel(game);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.headerCard}>
        <View style={styles.headerTop}>
          <View
            style={[
              styles.glyphBox,
              {
                backgroundColor: `${vm.categoryAccent}22`,
                borderColor: `${vm.categoryAccent}55`,
              },
            ]}
          >
            <Text style={[styles.glyphText, { color: vm.categoryAccent }]}>{vm.glyph}</Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: vm.statusBg, borderColor: vm.statusBorder },
            ]}
          >
            <Text style={[styles.statusText, { color: vm.statusColor }]}>
              {vm.statusLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.category}>
          {game.category} · Milestone {game.milestone}
        </Text>
        <Text style={styles.title}>{game.name}</Text>
        <Text style={styles.description}>{game.description}</Text>

        <View style={styles.metaRow}>
          <Text style={styles.metaItem}>{vm.playersLabel}</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaItem}>Avg {game.avgDurationMin} min</Text>
        </View>
      </SurfaceCard>

      {game.slug === 'tic-tac-toe' ? (
        <PrimaryButton
          label="Play Tic Tac Toe (vs AI / Local 1v1)"
          onPress={() => navigation.navigate('TicTacToe')}
        />
      ) : game.slug === '2048' ? (
        <PrimaryButton
          label="Play 2048"
          onPress={() => navigation.navigate('Game2048')}
        />
      ) : game.slug === 'snake' ? (
        <PrimaryButton
          label="Play Snake"
          onPress={() => navigation.navigate('Snake')}
        />
      ) : game.slug === 'quiz' ? (
        <PrimaryButton
          label="Play Quiz"
          onPress={() => navigation.navigate('Quiz')}
        />
      ) : game.slug === 'arrow-puzzle' ? (
        <PrimaryButton
          label="Play Arrow Puzzle (270 Levels)"
          onPress={() => navigation.navigate('ArrowPuzzle')}
        />
      ) : game.slug === 'sudoku' ? (
        <PrimaryButton
          label="Play Sudoku (270 Levels)"
          onPress={() => navigation.navigate('Sudoku')}
        />
      ) : game.slug === 'merge-block' ? (
        <PrimaryButton
          label="Play Merge Block (4×4 – 8×8)"
          onPress={() => navigation.navigate('MergeBlock')}
        />
      ) : game.slug === 'chess' ? (
        <PrimaryButton
          label="Play Chess (vs Navadeep)"
          onPress={() => navigation.navigate('Chess')}
        />
      ) : game.slug === 'ludo' ? (
        <PrimaryButton
          label="Play Ludo (vs AI)"
          onPress={() => navigation.navigate('Ludo')}
        />
      ) : game.slug === 'prism-cards' ? (
        <PrimaryButton
          label="Play Prism Cards (vs AI)"
          onPress={() => navigation.navigate('PrismCards')}
        />
      ) : game.slug === 'block-blaster' ? (
        <PrimaryButton
          label="Play Block Blaster"
          onPress={() => navigation.navigate('BlockBlaster')}
        />
      ) : game.slug === 'bubble-shooter' ? (
        <PrimaryButton
          label="Play Bubble Shooter HD 3 (270 Levels)"
          onPress={() => navigation.navigate('BubbleShooter')}
        />
      ) : game.slug === 'carrom' ? (
        <PrimaryButton
          label="Play Carrom (vs Rohan)"
          onPress={() => navigation.navigate('Carrom')}
        />
      ) : game.slug === 'pool' ? (
        <PrimaryButton
          label="Play Pool / Billiards (vs Sai)"
          onPress={() => navigation.navigate('Pool')}
        />
      ) : null}

      <SurfaceCard>
        <Text style={styles.sectionTitle}>Game modes</Text>
        <View style={styles.listGap}>
          {game.modes.map((mode) => (
            <View key={mode.id} style={styles.modeItem}>
              <View style={styles.modeTop}>
                <Text style={styles.modeLabel}>{mode.label}</Text>
                <Text style={styles.modeMeta}>
                  {mode.isOnline ? 'Online' : 'Local'}
                  {mode.isRanked ? ' · Ranked' : ''}
                </Text>
              </View>
              <Text style={styles.modeDesc}>{mode.description}</Text>
            </View>
          ))}
        </View>
      </SurfaceCard>

      <SurfaceCard>
        <Text style={styles.sectionTitle}>Rules summary</Text>
        <View style={styles.listGap}>
          {game.rulesSummary.map((rule, idx) => (
            <Text key={idx} style={styles.ruleText}>
              0{idx + 1}. {rule}
            </Text>
          ))}
        </View>
      </SurfaceCard>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  headerCard: {
    gap: spacing.sm,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  glyphBox: {
    width: 56,
    height: 56,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontSize: 22,
    fontWeight: typography.weight.bold,
  },
  statusPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  statusText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  category: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
  },
  description: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  metaItem: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  metaDot: {
    color: colors.mutedDim,
  },
  honestyBanner: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(54, 217, 232, 0.35)',
    backgroundColor: colors.highlightSoft,
    padding: spacing.md,
    gap: 4,
  },
  honestyTitle: {
    color: colors.highlight,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  honestyBody: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    lineHeight: 18,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
    marginBottom: spacing.md,
  },
  listGap: {
    gap: spacing.sm,
  },
  modeItem: {
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 3,
  },
  modeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modeLabel: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  modeMeta: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  modeDesc: {
    color: colors.muted,
    fontSize: typography.size.xs,
    lineHeight: 18,
  },
  ruleText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },
});
