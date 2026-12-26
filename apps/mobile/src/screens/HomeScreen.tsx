import React from 'react';
import {
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import { GameCard, PrimaryButton, SurfaceCard } from '../components/UiPrimitives';
import type { MainTabParamList, RootStackParamList } from '../navigation/types';

export function HomeScreen() {
  const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const tabNav = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { games, gamesLoading, gamesError, health, user, refreshCatalog, refreshHealth } =
    useAppContext();

  const featured = games.filter((g) => g.isFeatured);
  const totalModes = games.reduce((sum, g) => sum + g.modes.length, 0);

  const onRefresh = async () => {
    await Promise.all([refreshCatalog(), refreshHealth()]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={gamesLoading}
          onRefresh={onRefresh}
          tintColor={colors.highlight}
          colors={[colors.primary]}
        />
      }
    >
      <View style={styles.heroCard}>
        <Text style={styles.eyebrow}>Android companion · Milestone 1</Text>
        <Text style={styles.heroTitle}>Play Together. Compete Everywhere.</Text>
        <Text style={styles.heroBody}>
          {user
            ? `Welcome back, ${user.displayName}. Browse the live game catalog synced from PostgreSQL.`
            : 'Explore all ten planned games as a guest or sign in with Google when OAuth is configured.'}
        </Text>
        <View style={styles.heroActions}>
          <PrimaryButton
            label="Explore Catalog"
            onPress={() => tabNav.navigate('Games')}
          />
          {!user && (
            <PrimaryButton
              label="Sign in with Google"
              variant="secondary"
              onPress={() => rootNav.navigate('Auth')}
            />
          )}
        </View>
      </View>

      <View style={styles.metricsRow}>
        <SurfaceCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>Games</Text>
          <Text style={styles.metricValue}>{gamesLoading ? '–' : games.length}</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>Modes</Text>
          <Text style={styles.metricValue}>{gamesLoading ? '–' : totalModes}</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.metricCard}>
          <Text style={styles.metricLabel}>Backend</Text>
          <Text
            style={[
              styles.metricStatus,
              {
                color:
                  health?.database === 'connected'
                    ? colors.success
                    : health
                      ? colors.warning
                      : colors.error,
              },
            ]}
          >
            {health?.database === 'connected'
              ? 'Online'
              : health
                ? 'DB Down'
                : 'Offline'}
          </Text>
        </SurfaceCard>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Featured games</Text>
        <Text style={styles.sectionLink} onPress={() => tabNav.navigate('Games')}>
          See all
        </Text>
      </View>

      {gamesError ? (
        <SurfaceCard style={styles.errorCard}>
          <Text style={styles.errorTitle}>Catalog unavailable</Text>
          <Text style={styles.errorBody}>{gamesError}</Text>
        </SurfaceCard>
      ) : (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={featured}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <GameCard
              game={item}
              compact
              onPress={() => rootNav.navigate('GameDetail', { game: item })}
            />
          )}
        />
      )}

      <SurfaceCard style={styles.infoCard}>
        <Text style={styles.infoTitle}>Honest Milestone 1 status</Text>
        <Text style={styles.infoBody}>
          All ten titles display their real development status. Tic Tac Toe is in
          development for Milestone 2; no unfinished game is marked playable.
        </Text>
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
    gap: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: spacing.xl,
    gap: spacing.md,
  },
  eyebrow: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  heroTitle: {
    color: colors.text,
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
    lineHeight: 34,
  },
  heroBody: {
    color: colors.muted,
    fontSize: typography.size.sm,
    lineHeight: 21,
  },
  heroActions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  metricCard: {
    flex: 1,
    padding: spacing.md,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  metricValue: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    marginTop: 4,
  },
  metricStatus: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold,
    marginTop: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.lg,
    fontWeight: typography.weight.semibold,
  },
  sectionLink: {
    color: colors.highlight,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium,
  },
  errorCard: {
    borderColor: 'rgba(255, 92, 114, 0.4)',
    backgroundColor: colors.errorSoft,
  },
  errorTitle: {
    color: colors.error,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  errorBody: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    marginTop: 4,
  },
  infoCard: {
    gap: spacing.xs,
  },
  infoTitle: {
    color: colors.text,
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  infoBody: {
    color: colors.muted,
    fontSize: typography.size.xs,
    lineHeight: 19,
  },
});
