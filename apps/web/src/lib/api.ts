import { createApiClient } from '@multigame/api-client';

const SESSION_KEY = 'mg_universe_session_token';

export function getStoredSessionToken(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setStoredSessionToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(SESSION_KEY, token);
    } else {
      window.sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // Ignore storage restriction errors (e.g. private browsing)
  }
}

export const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api/v1';
export const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined) ?? '';
export const GOOGLE_WEB_CLIENT_ID = (
  (import.meta.env.VITE_GOOGLE_WEB_CLIENT_ID as string | undefined) ?? ''
).trim();

export const api = createApiClient({
  baseUrl: API_BASE_URL,
  getToken: () => getStoredSessionToken(),
});
