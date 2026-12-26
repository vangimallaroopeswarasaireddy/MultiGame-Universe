import type { PlayerProfileDto } from '@multigame/shared';
import { BrandMark, SurfaceCard } from './ui/DesignSystem';
import { GoogleSignInPanel } from './GoogleSignInPanel';

interface LoginViewProps {
  onSignedIn: (profile: PlayerProfileDto) => void;
  onContinueAsGuest: (guestName: string) => void;
  initialGuestName?: string;
  pendingGameName?: string;
}

export function LoginView({
  onSignedIn,
  onContinueAsGuest,
  initialGuestName,
  pendingGameName,
}: LoginViewProps) {
  return (
    <section className="mg-page-enter mx-auto flex min-h-[70vh] max-w-5xl items-center justify-center px-6 py-12">
      <div className="grid w-full items-stretch gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#101626] p-8 lg:col-span-6">
          <div className="space-y-4">
            <BrandMark className="h-9 w-9" />
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F5F7FF]">
              Play Together. Compete Everywhere.
            </h1>
            <p className="text-sm leading-relaxed text-[#9AA7BC]">
              Sign in with Google to create rooms, track your XP and ratings, sync your
              profile between Web and Android, and chat inside live lobbies.
            </p>
          </div>
          <div className="mt-8 space-y-2 border-t border-white/8 pt-5 text-xs text-[#9AA7BC]">
            <p className="font-medium text-[#D8E0F0]">Guest access remains available</p>
            <p>
              Explore all fourteen game cards, rules summaries, public room listings, and
              leaderboards without signing in.
            </p>
          </div>
        </div>

        <SurfaceCard className="flex flex-col justify-center p-8 lg:col-span-6">
          <h2 className="font-display text-xl font-semibold text-[#F5F7FF]">
            Sign in to MultiGame Universe
          </h2>
          {pendingGameName && (
            <p className="mt-1.5 text-sm text-[#9AA7BC]">
              Sign in with Google or continue as Guest to play {pendingGameName}.
            </p>
          )}
          <div className="mt-6">
            <GoogleSignInPanel
              onSignedIn={onSignedIn}
              onContinueAsGuest={onContinueAsGuest}
              guestLabel={
                pendingGameName
                  ? `Continue as Guest · Play ${pendingGameName}`
                  : 'Continue as Guest'
              }
              initialGuestName={initialGuestName}
            />
          </div>
        </SurfaceCard>
      </div>
    </section>
  );
}
