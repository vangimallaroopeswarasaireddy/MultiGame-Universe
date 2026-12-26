import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import type { MatchHistoryItemDto, PlayerProfileDto } from '@multigame/shared';
import { api } from '../lib/api';
import { Button, EmptyState, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

export function MatchHistoryView({
  user,
  onRequireAuth,
}: {
  user: PlayerProfileDto | null;
  onRequireAuth: () => void;
}) {
  const [matches, setMatches] = useState<MatchHistoryItemDto[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .getMyMatchHistory()
      .then(setMatches)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load match history.'),
      )
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-6 py-20 text-center">
        <History className="mx-auto h-10 w-10 text-[#36D9E8]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#F5F7FF]">
          Sign in to view match history
        </h1>
        <p className="mt-2 text-sm text-[#9AA7BC]">
          Completed online matches recorded by PostgreSQL appear here automatically.
        </p>
        <Button className="mt-6" onClick={onRequireAuth}>
          Sign in or create account
        </Button>
      </section>
    );
  }

  return (
    <section className="mg-page-enter mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#F5F7FF]">Match History</h1>
        <p className="mt-1 text-sm text-[#9AA7BC]">
          Verified server-recorded multiplayer matches linked to your account.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <SurfaceCard className="p-5">
        {loading ? (
          <p className="text-xs text-[#9AA7BC]">Loading matches...</p>
        ) : matches.length === 0 ? (
          <EmptyState
            title="No online matches yet"
            description="Complete a real-time multiplayer Tic Tac Toe room match to record history here."
          />
        ) : (
          <div className="divide-y divide-white/6">
            {matches.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#F5F7FF]">{m.gameName}</p>
                  <p className="font-mono text-xs text-[#9AA7BC]">
                    {m.modeCode} · {new Date(m.startedAt).toLocaleString()}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase ${
                    m.outcome === 'win'
                      ? 'bg-[#28C98A]/15 text-[#28C98A]'
                      : m.outcome === 'loss'
                        ? 'bg-[#FF5C72]/15 text-[#FF5C72]'
                        : m.outcome === 'draw'
                          ? 'bg-[#F5B841]/15 text-[#F5B841]'
                          : 'bg-[#36D9E8]/15 text-[#36D9E8]'
                  }`}
                >
                  {m.outcome}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </section>
  );
}
