import { useEffect, useState } from 'react';
import type { GameDto, PlayerProfileDto, TournamentDto } from '@multigame/shared';
import { api } from '../lib/api';
import { Button, EmptyState, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

interface TournamentsViewProps {
  games: GameDto[];
  user: PlayerProfileDto | null;
}

export function TournamentsView({ games, user }: TournamentsViewProps) {
  const [tournaments, setTournaments] = useState<TournamentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [gameSlug, setGameSlug] = useState(games[0]?.slug ?? 'tic-tac-toe');
  const [format, setFormat] = useState<'single_elimination' | 'round_robin'>('single_elimination');
  const [maxParticipants, setMaxParticipants] = useState(16);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  const loadTournaments = () => {
    setLoading(true);
    api
      .getTournaments()
      .then(setTournaments)
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load tournaments.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadTournaments();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError(null);
    try {
      await api.createTournament({
        gameSlug,
        title: title.trim(),
        description: description.trim(),
        format,
        maxParticipants,
      });
      setTitle('');
      setDescription('');
      loadTournaments();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create tournament.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F7FF]">
          Tournaments
        </h1>
        <p className="mt-1.5 text-sm text-[#9AA7BC]">
          Scheduled single-elimination and round-robin events verified on the server. Bracket
          progression launches in Milestone 8.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {user?.role === 'admin' && (
        <SurfaceCard className="p-6">
          <form onSubmit={handleCreate} className="space-y-4">
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Schedule tournament draft (admin)
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tournament title"
                required
                minLength={3}
                className="h-10 rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none sm:col-span-2"
              />
              <select
                value={gameSlug}
                onChange={(e) => setGameSlug(e.target.value)}
                className="h-10 rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.slug}>
                    {g.name}
                  </option>
                ))}
              </select>
              <select
                value={format}
                onChange={(e) =>
                  setFormat(e.target.value as 'single_elimination' | 'round_robin')
                }
                className="h-10 rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
              >
                <option value="single_elimination">Single elimination</option>
                <option value="round_robin">Round robin</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short format note or schedule"
                className="h-10 rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none sm:col-span-2"
              />
              <input
                type="number"
                min={2}
                max={128}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value) || 16)}
                aria-label="Maximum participants"
                className="h-10 rounded-lg border border-white/12 bg-[#080B14] px-3 font-mono text-sm text-[#F5F7FF] tabular-nums focus:border-[#7657FF] focus:outline-none"
              />
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Create draft'}
              </Button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <SurfaceCard>
        {loading ? (
          <div className="p-8 text-sm text-[#9AA7BC]">Loading tournaments...</div>
        ) : tournaments.length === 0 ? (
          <EmptyState
            title="No tournaments scheduled"
            description="Official brackets open once multiplayer match engines are complete and verified."
          />
        ) : (
          <div className="divide-y divide-white/8">
            {tournaments.map((t) => (
              <div
                key={t.id}
                className="flex flex-col gap-2 px-6 py-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7BC]">
                    <span className="text-[#36D9E8]">{t.gameName}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {t.format === 'single_elimination' ? 'Single elimination' : 'Round robin'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{t.status}</span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-semibold text-[#F5F7FF]">
                    {t.title}
                  </h3>
                  {t.description && (
                    <p className="mt-0.5 text-sm text-[#9AA7BC]">{t.description}</p>
                  )}
                </div>
                <span className="shrink-0 font-mono text-xs text-[#9AA7BC] tabular-nums">
                  Cap {t.maxParticipants} players
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </section>
  );
}
