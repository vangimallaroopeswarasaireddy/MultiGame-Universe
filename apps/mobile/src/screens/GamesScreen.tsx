import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { GAME_CATEGORIES, type GameCategory } from '@multigame/shared';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import { GameCard, PrimaryButton, SurfaceCard } from '../components/UiPrimitives';
import type { RootStackParamList } from '../navigation/types';

const CATEGORIES: Array<'All' | GameCategory> = ['All', ...GAME_CATEGORIES];

export function GamesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { games, gamesLoading, gamesError, refreshCatalog } = useAppContext();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'All' | GameCategory>('All');

  const filtered = useMemo(() => {
    return games.filter((g) => {
      if (category !== 'All' && g.category !== category) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          g.name.toLowerCase().includes(q) ||
          g.shortTagline.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [games, category, search]);

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search all 10 games..."
          placeholderTextColor={colors.mutedDim}
          style={styles.searchInput}
          accessibilityLabel="Search games"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <Pressable
                key={cat}
                onPress={() => setCategory(cat)}
                android_ripple={{ color: 'rgba(255,255,255,0.12)' }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {cat}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={gamesLoading}
            onRefresh={refreshCatalog}
            tintColor={colors.highlight}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => (
          <GameCard
            game={item}
            onPress={() => navigation.navigate('GameDetail', { game: item })}
          />
        )}
        ListEmptyComponent={
          gamesLoading ? (
            <SurfaceCard>
              <Text style={styles.emptyTitle}>Loading live catalog...</Text>
            </SurfaceCard>
          ) : gamesError ? (
            <SurfaceCard style={styles.errorCard}>
              <Text style={styles.errorTitle}>Could not load catalog</Text>
              <Text style={styles.emptyBody}>{gamesError}</Text>
              <View style={{ marginTop: spacing.md }}>
                <PrimaryButton label="Retry" onPress={refreshCatalog} />
              </View>
            </SurfaceCard>
          ) : (
            <SurfaceCard>
              <Text style={styles.emptyTitle}>No matching games</Text>
              <Text style={styles.emptyBody}>
                Clear your search or choose a different category filter.
              </Text>
            </SurfaceCard>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  controls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  searchInput: {
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: typography.size.sm,
  },
  chipsRow: {
    gap: spacing.xs,
    paddingVertical: 4,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipText: {
    color: colors.muted,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.medium,
  },
  chipTextActive: {
    color: colors.text,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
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
  emptyTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
  },
  emptyBody: {
    color: colors.muted,
    fontSize: typography.size.sm,
    marginTop: 4,
    lineHeight: 20,
  },
});
