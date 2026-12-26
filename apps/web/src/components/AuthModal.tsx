import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { PlayerProfileDto } from '@multigame/shared';
import { BrandMark } from './ui/DesignSystem';
import { GoogleSignInPanel } from './GoogleSignInPanel';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSignedIn: (profile: PlayerProfileDto) => void;
  onContinueAsGuest?: (guestName: string) => void;
  initialGuestName?: string;
}

export function AuthModal({
  open,
  onClose,
  onSignedIn,
  onContinueAsGuest,
  initialGuestName,
}: AuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/12 bg-[#151E30] p-6 shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <BrandMark className="h-7 w-7" />
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-[#F5F7FF]">
              Sign in
            </h2>
            <p className="text-sm text-[#9AA7BC]">
              One verified account across web, multiplayer lobbies, rankings, and Android.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-[#9AA7BC] transition-colors hover:bg-white/5 hover:text-[#F5F7FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6">
          <GoogleSignInPanel
            onSignedIn={(profile) => {
              onSignedIn(profile);
              onClose();
            }}
            onContinueAsGuest={(guestName) => {
              if (onContinueAsGuest) onContinueAsGuest(guestName);
              else onClose();
            }}
            guestLabel="Continue as Guest · Browse games"
            initialGuestName={initialGuestName}
          />
        </div>
      </div>
    </div>
  );
}
