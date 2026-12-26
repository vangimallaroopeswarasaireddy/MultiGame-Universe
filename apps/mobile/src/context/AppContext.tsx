import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { ApiHealthResponse, GameDto, PlayerProfileDto } from '@multigame/shared';
import {
  getStoredSessionToken,
  mobileApi,
  setStoredSessionToken,
} from '../lib/api';

interface AppContextValue {
  games: GameDto[];
  gamesLoading: boolean;
  gamesError: string | null;
  health: ApiHealthResponse | null;
  user: PlayerProfileDto | null;
  authLoading: boolean;
  refreshCatalog: () => Promise<void>;
  refreshHealth: () => Promise<ApiHealthResponse | null>;
  setSignedInUser: (token: string, profile: PlayerProfileDto) => Promise<void>;
  updateUserProfile: (profile: PlayerProfileDto) => void;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [games, setGames] = useState<GameDto[]>([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [gamesError, setGamesError] = useState<string | null>(null);
  const [health, setHealth] = useState<ApiHealthResponse | null>(null);
  const [user, setUser] = useState<PlayerProfileDto | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const refreshCatalog = useCallback(async () => {
    setGamesLoading(true);
    setGamesError(null);
    try {
      const list = await mobileApi.getGames();
      setGames(list);
    } catch (error) {
      setGames([]);
      setGamesError(
        error instanceof Error
          ? error.message
          : 'Unable to reach the game catalog API.',
      );
    } finally {
      setGamesLoading(false);
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const result = await mobileApi.health();
      setHealth(result);
      return result;
    } catch {
      setHealth(null);
      return null;
    }
  }, []);

  const restoreSession = useCallback(async () => {
    setAuthLoading(true);
    try {
      const token = await getStoredSessionToken();
      if (!token) {
        setUser(null);
        return;
      }
      const profile = await mobileApi.getMe();
      setUser(profile);
    } catch {
      await setStoredSessionToken(null);
      setUser(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
    void refreshHealth();
    void restoreSession();
  }, [refreshCatalog, refreshHealth, restoreSession]);

  const setSignedInUser = useCallback(
    async (token: string, profile: PlayerProfileDto) => {
      await setStoredSessionToken(token);
      setUser(profile);
    },
    [],
  );

  const signOut = useCallback(async () => {
    await mobileApi.logout().catch(() => undefined);
    await setStoredSessionToken(null);
    setUser(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        games,
        gamesLoading,
        gamesError,
        health,
        user,
        authLoading,
        refreshCatalog,
        refreshHealth,
        setSignedInUser,
        updateUserProfile: setUser,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useAppContext must be used inside AppProvider.');
  }
  return ctx;
}
