import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { buildGameCardViewModel } from '@multigame/game-ui';
import type { GameDto } from '@multigame/shared';

export function SurfaceCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[styles.surfaceCard, style]}>{children}</View>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = 'primary',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}) {
  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.errorSoft
        : colors.card;
  const borderColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? 'rgba(255, 92, 114, 0.4)'
        : colors.borderStrong;
  const textColor = variant === 'danger' ? colors.error : colors.text;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      android_ripple={{ color: 'rgba(255,255,255,0.12)' }}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          opacity: disabled ? 0.5 : pressed ? 0.88 : 1,
        },
      ]}
    >
      <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
    </Pressable>
  );
}

export function GameCard({
  game,
  onPress,
  compact = false,
}: {
  game: GameDto;
  onPress: () => void;
  compact?: boolean;
}) {
  const vm = buildGameCardViewModel(game);

  return (
    <Pressable
      onPress={onPress}
      android_ripple={{ color: 'rgba(118, 87, 255, 0.16)' }}
      style={({ pressed }) => [
        styles.gameCard,
        compact && styles.gameCardCompact,
        pressed && { borderColor: colors.primary },
      ]}
    >
      <View
        style={[
          styles.artworkBand,
          { borderBottomColor: colors.border, backgroundColor: colors.surface },
        ]}
      >
        <View
          style={[
            styles.glyphBadge,
            { backgroundColor: `${vm.categoryAccent}22`, borderColor: `${vm.categoryAccent}55` },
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
          <Text style={[styles.statusPillText, { color: vm.statusColor }]}>
            {vm.statusLabel}
          </Text>
        </View>
      </View>

      <View style={styles.gameBody}>
        <Text style={styles.gameCategory}>{vm.category}</Text>
        <Text style={styles.gameTitle} numberOfLines={1}>
          {vm.name}
        </Text>
        <Text style={styles.gameTagline} numberOfLines={2}>
          {vm.tagline}
        </Text>
        <View style={styles.gameFooter}>
          <Text style={styles.gameMeta}>
            {vm.playersLabel} · {vm.durationLabel} · {vm.milestoneLabel}
          </Text>
          <Text style={styles.gameCta}>{vm.ctaLabel}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surfaceCard: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  button: {
    minHeight: 46,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  buttonText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  gameCard: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  gameCardCompact: {
    width: 240,
    marginRight: spacing.md,
    marginBottom: 0,
  },
  artworkBand: {
    height: 82,
    borderBottomWidth: 1,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  glyphBadge: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontSize: 18,
    fontWeight: typography.weight.bold,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: typography.weight.semibold,
  },
  gameBody: {
    padding: spacing.lg,
    gap: 4,
  },
  gameCategory: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  gameTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
  },
  gameTagline: {
    color: colors.muted,
    fontSize: typography.size.sm,
    lineHeight: 20,
    marginTop: 2,
  },
  gameFooter: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gameMeta: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  gameCta: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
});
