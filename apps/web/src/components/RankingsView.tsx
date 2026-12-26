import { useEffect, useState } from 'react';
import type { GameDto, LeaderboardEntryDto } from '@multigame/shared';
import { api } from '../lib/api';
import { EmptyState, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

interface RankingsViewProps {
  games: GameDto[];
}

export function RankingsView({ games }: RankingsViewProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [entries, setEntries] = useState<LeaderboardEntryDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    api
      .getLeaderboards(selectedSlug)
      .then(setEntries)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load rankings.'))
      .finally(() => setLoading(false));
  }, [selectedSlug]);

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F7FF]">
            Rankings
          </h1>
          <p className="mt-1.5 text-sm text-[#9AA7BC]">
            Global and game-specific ratings derived strictly from server-verified match results.
          </p>
        </div>

        <select
          aria-label="Filter leaderboard by game"
          value={selectedSlug}
          onChange={(e) => setSelectedSlug(e.target.value)}
          className="h-10 rounded-lg border border-white/12 bg-[#151E30] px-3 text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
        >
          <option value="all">All games</option>
          {games.map((g) => (
            <option key={g.id} value={g.slug}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {error && <ErrorBanner message={error} />}

      <SurfaceCard className="overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-[#9AA7BC]">Loading verified leaderboard...</div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="No ranked matches recorded yet"
            description="Leaderboards populate automatically from server-verified results once competitive matches launch in Milestone 2."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/8 text-xs font-medium text-[#9AA7BC]">
                <tr>
                  <th className="px-6 py-3.5">Rank</th>
                  <th className="px-6 py-3.5">Player</th>
                  <th className="px-6 py-3.5">Game</th>
                  <th className="px-6 py-3.5 text-right">Rating</th>
                  <th className="px-6 py-3.5 text-right">Matches</th>
                  <th className="px-6 py-3.5 text-right">Win rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 tabular-nums">
                {entries.map((entry) => (
                  <tr key={`${entry.userId}-${entry.gameSlug}`} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-4 font-mono text-[#9AA7BC]">#{entry.rank}</td>
                    <td className="px-6 py-4">
                      <p className="font-medium text-[#F5F7FF]">{entry.displayName}</p>
                      <p className="text-xs text-[#9AA7BC]">@{entry.username}</p>
                    </td>
                    <td className="px-6 py-4 text-[#D8E0F0]">{entry.gameName}</td>
                    <td className="px-6 py-4 text-right font-mono font-medium text-[#36D9E8]">
                      {entry.rating}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-[#D8E0F0]">
                      {entry.matchesPlayed}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-[#28C98A]">
                      {entry.winRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </section>
  );
}
