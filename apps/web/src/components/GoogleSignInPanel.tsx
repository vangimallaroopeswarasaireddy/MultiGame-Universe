import { useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { AuthProviderInfo, PlayerProfileDto } from '@multigame/shared';
import { GOOGLE_WEB_CLIENT_ID, api, setStoredSessionToken } from '../lib/api';
import { ErrorBanner } from './ui/DesignSystem';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              width?: number;
              text?: 'signin_with' | 'continue_with';
              shape?: 'rectangular' | 'pill';
            },
          ) => void;
        };
      };
    };
  }
}

interface GoogleSignInPanelProps {
  onSignedIn: (profile: PlayerProfileDto) => void;
  onContinueAsGuest?: (guestName: string) => void;
  guestLabel?: string;
  initialGuestName?: string;
}

export function GoogleSignInPanel({
  onSignedIn,
  onContinueAsGuest,
  guestLabel = 'Continue as Guest',
  initialGuestName = '',
}: GoogleSignInPanelProps) {
  const [provider, setProvider] = useState<AuthProviderInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [guestNameInput, setGuestNameInput] = useState(initialGuestName);
  const gsiContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    api
      .getAuthProviders()
      .then((list) => {
        if (!mounted) return;
        setProvider(list.find((p) => p.id === 'google') ?? null);
      })
      .catch((err) => {
        if (!mounted) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to check authentication configuration from the API.',
        );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const canLaunchGoogle =
    Boolean(GOOGLE_WEB_CLIENT_ID) &&
    Boolean(provider?.configured) &&
    Boolean(provider?.webClientIdConfigured);

  useEffect(() => {
    if (!canLaunchGoogle || !gsiContainerRef.current) return;

    const initButton = () => {
      if (!window.google?.accounts?.id || !gsiContainerRef.current) return;
      gsiContainerRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: GOOGLE_WEB_CLIENT_ID,
        callback: async (response) => {
          const idToken = response.credential;
          if (!idToken) {
            setErrorMessage('Google did not return an ID token.');
            return;
          }
          setBusy(true);
          setErrorMessage(null);
          try {
            const session = await api.signInWithGoogle(idToken, 'web');
            setStoredSessionToken(session.token);
            onSignedIn(session.user);
          } catch (err) {
            setStoredSessionToken(null);
            setErrorMessage(
              err instanceof Error
                ? err.message
                : 'Backend Google token verification failed.',
            );
          } finally {
            setBusy(false);
          }
        },
      });
      window.google.accounts.id.renderButton(gsiContainerRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: 320,
        text: 'continue_with',
        shape: 'rectangular',
      });
    };

    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-mg-gsi="true"]',
    );
    if (existing) {
      if (window.google?.accounts?.id) initButton();
      else existing.addEventListener('load', initButton, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset['mgGsi'] = 'true';
    script.onload = initButton;
    script.onerror = () => {
      setErrorMessage('Could not load Google Identity Services script.');
    };
    document.head.appendChild(script);
  }, [canLaunchGoogle, onSignedIn]);

  return (
    <div className="space-y-4">
      {/* Google OAuth 2.0 */}
      {loading ? (
        <div className="rounded-xl border border-white/8 bg-[#101626] p-3 text-center text-xs text-[#9AA7BC]">
          Checking server OAuth configuration...
        </div>
      ) : canLaunchGoogle ? (
        <div className="space-y-2">
          <div
            ref={gsiContainerRef}
            className="flex min-h-[44px] items-center justify-center rounded-lg bg-[#080B14] p-2"
          />
          {busy && (
            <p className="text-center text-xs text-[#36D9E8]">
              Verifying credentials with backend...
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2 rounded-xl border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs leading-relaxed text-[#FDE68A]">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Google Sign-In is not configured yet</span>
          </div>
          <p className="text-[#F5F7FF]/80">
            To enable Google OAuth on Web and Android, set{' '}
            <code className="font-mono">GOOGLE_WEB_CLIENT_ID</code> and{' '}
            <code className="font-mono">VITE_GOOGLE_WEB_CLIENT_ID</code>.
          </p>
        </div>
      )}

      {errorMessage && <ErrorBanner message={errorMessage} />}

      {onContinueAsGuest && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cleanName = guestNameInput.trim().slice(0, 24);
            if (!cleanName) {
              setErrorMessage('Please enter your name before continuing as Guest.');
              return;
            }
            setErrorMessage(null);
            onContinueAsGuest(cleanName);
          }}
          className="space-y-2 border-t border-white/8 pt-3"
        >
          <div className="space-y-1">
            <label
              htmlFor="guest-name-input"
              className="block text-[11px] font-medium text-[#9AA7BC]"
            >
              Guest display name <span className="text-[#FF5C72]">*</span>
            </label>
            <input
              id="guest-name-input"
              type="text"
              value={guestNameInput}
              onChange={(e) => {
                setGuestNameInput(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              required
              maxLength={24}
              placeholder="Enter your name"
              autoComplete="nickname"
              className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#36D9E8] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!guestNameInput.trim()}
            className="flex h-10 w-full items-center justify-center rounded-lg border border-white/12 bg-[#101626] text-xs font-medium text-[#D8E0F0] transition-colors hover:border-white/25 hover:text-[#F5F7FF] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-white/12 disabled:hover:text-[#D8E0F0]"
          >
            {guestLabel}
          </button>
        </form>
      )}
    </div>
  );
}
