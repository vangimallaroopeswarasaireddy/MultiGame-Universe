import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthProviderInfo } from '@multigame/shared';
import { colors, radii, spacing, typography } from '@multigame/design-system';
import { useAppContext } from '../context/AppContext';
import {
  GOOGLE_ANDROID_CLIENT_ID,
  GOOGLE_WEB_CLIENT_ID,
  mobileApi,
} from '../lib/api';
import { PrimaryButton, SurfaceCard } from '../components/UiPrimitives';
import type { RootStackParamList } from '../navigation/types';

WebBrowser.maybeCompleteAuthSession();

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export function AuthScreen({ navigation }: Props) {
  const { setSignedInUser } = useAppContext();
  const [provider, setProvider] = useState<AuthProviderInfo | null>(null);
  const [loadingProvider, setLoadingProvider] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clientIdsConfigured = Boolean(GOOGLE_ANDROID_CLIENT_ID);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    androidClientId: GOOGLE_ANDROID_CLIENT_ID || 'unconfigured.apps.googleusercontent.com',
    webClientId: GOOGLE_WEB_CLIENT_ID || undefined,
  });

  useEffect(() => {
    mobileApi
      .getAuthProviders()
      .then((list) => setProvider(list.find((p) => p.id === 'google') ?? null))
      .catch((err) =>
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to reach auth configuration endpoint.',
        ),
      )
      .finally(() => setLoadingProvider(false));
  }, []);

  useEffect(() => {
    if (!response || response.type !== 'success') return;
    const idToken = response.params?.id_token;
    if (!idToken) {
      setError('Google did not return an ID token.');
      return;
    }

    setBusy(true);
    setError(null);
    mobileApi
      .signInWithGoogle(idToken, 'android')
      .then(async (session) => {
        await setSignedInUser(session.token, session.user);
        navigation.goBack();
      })
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Server verification of Google ID token failed.',
        );
      })
      .finally(() => setBusy(false));
  }, [response, setSignedInUser, navigation]);

  const readyToSignIn =
    clientIdsConfigured && Boolean(provider?.configured) && Boolean(request);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SurfaceCard style={styles.card}>
        <Text style={styles.eyebrow}>Google OAuth 2.0 · Android</Text>
        <Text style={styles.title}>Sign in to MultiGame Universe</Text>
        <Text style={styles.body}>
          Google ID tokens are verified cryptographically on the NestJS backend before
          issuing a revocable PostgreSQL session. No login is simulated.
        </Text>

        {loadingProvider ? (
          <Text style={styles.muted}>Checking server OAuth configuration...</Text>
        ) : readyToSignIn ? (
          <PrimaryButton
            label={busy ? 'Verifying token...' : 'Continue with Google'}
            onPress={() => {
              setError(null);
              void promptAsync();
            }}
            disabled={busy}
          />
        ) : (
          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>Google Sign-In not configured</Text>
            <Text style={styles.warningBody}>
              Set these variables before signing in on Android (see docs/AUTHENTICATION.md):
            </Text>
            <Text style={styles.codeLine}>
              • Server: GOOGLE_ANDROID_CLIENT_ID (
              {provider?.androidClientIdConfigured ? 'set' : 'missing'})
            </Text>
            <Text style={styles.codeLine}>
              • Mobile: EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID (
              {clientIdsConfigured ? 'set' : 'missing'})
            </Text>
          </View>
        )}

        {error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <PrimaryButton
          label="Continue as Guest"
          variant="secondary"
          onPress={() => navigation.goBack()}
        />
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
    justifyContent: 'center',
    flexGrow: 1,
  },
  card: {
    gap: spacing.md,
    padding: spacing.xl,
  },
  eyebrow: {
    color: colors.highlight,
    fontSize: typography.size.xs,
    fontWeight: typography.weight.semibold,
  },
  title: {
    color: colors.text,
    fontSize: typography.size.xxl,
    fontWeight: typography.weight.bold,
  },
  body: {
    color: colors.muted,
    fontSize: typography.size.sm,
    lineHeight: 21,
  },
  muted: {
    color: colors.muted,
    fontSize: typography.size.xs,
  },
  warningBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    padding: spacing.md,
    gap: 6,
  },
  warningTitle: {
    color: '#FDE68A',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold,
  },
  warningBody: {
    color: colors.textSecondary,
    fontSize: typography.size.xs,
    lineHeight: 18,
  },
  codeLine: {
    color: colors.textSecondary,
    fontSize: 11,
    fontFamily: 'monospace',
  },
  errorBox: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 92, 114, 0.4)',
    backgroundColor: colors.errorSoft,
    padding: spacing.md,
  },
  errorText: {
    color: '#FFC2CA',
    fontSize: typography.size.xs,
  },
});
