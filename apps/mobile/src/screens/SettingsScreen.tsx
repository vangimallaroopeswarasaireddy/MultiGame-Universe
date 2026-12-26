import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import type { AuthProviderInfo } from '@multigame/shared';
import { colors, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import {
  API_BASE_URL,
  GOOGLE_ANDROID_CLIENT_ID,
  mobileApi,
} from '../lib/api';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';

export function SettingsScreen() {
  const { health, refreshHealth } = useAppContext();
  const [provider, setProvider] = useState<AuthProviderInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  useEffect(() => {
    mobileApi
      .getAuthProviders()
      .then((list) => setProvider(list.find((p) => p.id === 'google') ?? null))
      .catch(() => setProvider(null));
  }, []);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await refreshHealth();
    } finally {
      setChecking(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.card}>
        <Text style={styles.title}>Platform</Text>
        <Text style={styles.rowText}>Target: Android only (no iOS build)</Text>
        <Text style={styles.rowText}>Version: 0.1.0 (Milestone 1)</Text>
        <Text style={styles.rowText}>Auth provider: Google OAuth 2.0</Text>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={styles.title}>Backend connection</Text>
        <Text style={styles.mono}>{API_BASE_URL}</Text>
        <Text
          style={[
            styles.rowText,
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
          Status:{' '}
          {health
            ? `API ${health.status} · Database ${health.database}`
            : 'API unreachable'}
        </Text>
        <PrimaryButton
          label={checking ? 'Checking...' : 'Check API Health'}
          variant="secondary"
          onPress={handleCheck}
          disabled={checking}
        />
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <Text style={styles.title}>Google OAuth status</Text>
        <Text style={styles.rowText}>
          Backend configured: {provider?.configured ? 'Yes' : 'No'}
        </Text>
        <Text style={styles.rowText}>
          Android Client ID env:{' '}
          {GOOGLE_ANDROID_CLIENT_ID ? 'Configured' : 'Missing'}
        </Text>
      </SurfaceCard>

      <SurfaceCard style={styles.card}>
        <View style={styles.switchRow}>
          <Text style={styles.rowText}>Local touch feedback preference</Text>
          <Switch
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            trackColor={{ false: colors.surface, true: colors.primary }}
            thumbColor={colors.text}
          />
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
  card: {
    gap: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.md,
    fontWeight: typography.weight.semibold,
  },
  rowText: {
    color: colors.textSecondary,
    fontSize: typography.size.sm,
  },
  mono: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    fontFamily: 'monospace',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
