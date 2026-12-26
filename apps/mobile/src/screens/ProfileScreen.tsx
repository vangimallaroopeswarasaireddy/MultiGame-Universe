import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import { mobileApi } from '../lib/api';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';
import type { RootStackParamList } from '../navigation/types';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, updateUserProfile, signOut } = useAppContext();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <View style={styles.guestContainer}>
        <SurfaceCard style={styles.guestCard}>
          <Text style={styles.title}>Guest mode active</Text>
          <Text style={styles.body}>
            You can browse the full ten-game catalog without signing in. Sign in with
            Google to sync your profile, XP, and rooms across Web and Android.
          </Text>
          <PrimaryButton
            label="Sign in with Google"
            onPress={() => navigation.navigate('Auth')}
          />
          <PrimaryButton
            label="Settings & API Status"
            variant="secondary"
            onPress={() => navigation.navigate('Settings')}
          />
        </SurfaceCard>
      </View>
    );
  }

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await mobileApi.updateMe({ displayName, bio });
      updateUserProfile(updated);
      Alert.alert('Saved', 'Your profile was updated.');
    } catch (error) {
      Alert.alert(
        'Update failed',
        error instanceof Error ? error.message : 'Unable to save profile.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.headerCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user.displayName.slice(0, 1).toUpperCase()}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{user.displayName}</Text>
          <Text style={styles.meta}>
            @{user.username} · {user.email}
          </Text>
        </View>
      </SurfaceCard>

      <View style={styles.statsRow}>
        <SurfaceCard style={styles.statCard}>
          <Text style={styles.statLabel}>Level</Text>
          <Text style={styles.statValue}>{user.level}</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.statCard}>
          <Text style={styles.statLabel}>XP</Text>
          <Text style={styles.statValue}>{user.xp}</Text>
        </SurfaceCard>
        <SurfaceCard style={styles.statCard}>
          <Text style={styles.statLabel}>Matches</Text>
          <Text style={styles.statValue}>{user.totalMatches}</Text>
        </SurfaceCard>
      </View>

      <SurfaceCard style={styles.formCard}>
        <Text style={styles.sectionTitle}>Edit profile</Text>
        <Text style={styles.inputLabel}>Display name</Text>
        <TextInput
          value={displayName}
          onChangeText={setDisplayName}
          style={styles.input}
          placeholderTextColor={colors.mutedDim}
        />
        <Text style={styles.inputLabel}>Bio</Text>
        <TextInput
          value={bio}
          onChangeText={setBio}
          style={[styles.input, { height: 84, textAlignVertical: 'top', paddingTop: 10 }]}
          multiline
          placeholder="Favorite games or time zone"
          placeholderTextColor={colors.mutedDim}
        />
        <PrimaryButton
          label={saving ? 'Saving...' : 'Save changes'}
          onPress={handleSave}
          disabled={saving}
        />
      </SurfaceCard>

      <PrimaryButton
        label="Settings & API Status"
        variant="secondary"
        onPress={() => navigation.navigate('Settings')}
      />
      <PrimaryButton label="Sign out" variant="danger" onPress={signOut} />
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
  guestContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  guestCard: {
    gap: spacing.md,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
  },
  body: {
    color: colors.muted,
    fontSize: typography.size.sm,
    lineHeight: 20,
  },
  meta: {
    color: colors.muted,
    fontSize: typography.size.xs,
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
  },
  statLabel: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  statValue: {
    color: colors.highlight,
    fontSize: typography.size.xl,
    fontWeight: typography.weight.bold,
    marginTop: 4,
  },
  formCard: {
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
  },
  inputLabel: {
    color: colors.muted,
    fontSize: typography.size.xs,
    marginTop: 4,
  },
  input: {
    height: 44,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontSize: typography.size.sm,
  },
});
