import * as SecureStore from 'expo-secure-store';
import { createApiClient } from '@multigame/api-client';

const SESSION_KEY = 'mg_universe_session_token';

/**
 * Default emulator host alias for Android reaching host machine localhost:3000.
 * Override with EXPO_PUBLIC_API_URL for physical Android devices or production.
 */
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'http://10.0.2.2:3000/api/v1';

export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ?? 'http://10.0.2.2:3000';

export const GOOGLE_ANDROID_CLIENT_ID = (
  process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID ?? ''
).trim();

export const GOOGLE_WEB_CLIENT_ID = (
  process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? ''
).trim();

export async function getStoredSessionToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(SESSION_KEY);
  } catch {
    return null;
  }
}

export async function setStoredSessionToken(token: string | null): Promise<void> {
  try {
    if (token) {
      await SecureStore.setItemAsync(SESSION_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(SESSION_KEY);
    }
  } catch {
    // Ignore secure store errors on unsupported environments
  }
}

export const mobileApi = createApiClient({
  baseUrl: API_BASE_URL,
  getToken: getStoredSessionToken,
});
