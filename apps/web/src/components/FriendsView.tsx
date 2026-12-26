import { useCallback, useEffect, useState } from 'react';
import { Ban, Check, Flag, Search, UserMinus, UserPlus, Users, X } from 'lucide-react';
import type {
  FriendshipDto,
  PlayerProfileDto,
  PlayerSummaryDto,
} from '@multigame/shared';
import { api } from '../lib/api';
import { Button, EmptyState, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

interface FriendsViewProps {
  user: PlayerProfileDto | null;
  onRequireAuth: () => void;
}

export function FriendsView({ user, onRequireAuth }: FriendsViewProps) {
  const [friends, setFriends] = useState<FriendshipDto[]>([]);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlayerSummaryDto[]>([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      setFriends(await api.getFriends());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load friends.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || query.trim().length < 2) return;
    setError(null);
    try {
      setSearchResults(await api.searchPlayers(query.trim()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed.');
    }
  };

  const runAction = async (fn: () => Promise<void>, successMessage?: string) => {
    setError(null);
    setNotice(null);
    try {
      await fn();
      if (successMessage) setNotice(successMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed. Please try again.');
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-xl px-6 py-20 text-center">
        <Users className="mx-auto h-10 w-10 text-[#36D9E8]" aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#F5F7FF]">
          Sign in to manage friends
        </h1>
        <p className="mt-2 text-sm text-[#9AA7BC]">
          Search players, send friend requests, see presence status, and block or report accounts.
        </p>
        <Button className="mt-6" onClick={onRequireAuth}>
          Sign in or create account
        </Button>
      </section>
    );
  }

  const incoming = friends.filter((f) => f.status === 'pending' && f.direction === 'incoming');
  const accepted = friends.filter((f) => f.status === 'accepted');
  const outgoing = friends.filter((f) => f.status === 'pending' && f.direction === 'outgoing');

  return (
    <section className="mg-page-enter mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#F5F7FF]">Friends &amp; Social</h1>
        <p className="mt-1 text-sm text-[#9AA7BC]">
          Connect with players, accept invitations, and manage moderation controls.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="rounded-xl border border-[#28C98A]/35 bg-[#28C98A]/10 px-4 py-2.5 text-xs text-[#D5F5E7]">
          {notice}
        </div>
      )}

      <SurfaceCard className="p-5">
        <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#9AA7BC]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search username or display name (min 2 chars)..."
              className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] pr-3 pl-9 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={query.trim().length < 2}>
            Search players
          </Button>
        </form>

        {searchResults.length > 0 && (
          <div className="mt-4 divide-y divide-white/6 border-t border-white/8 pt-2">
            {searchResults.map((p) => (
              <div key={p.userId} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-[#F5F7FF]">{p.displayName}</p>
                  <p className="font-mono text-xs text-[#9AA7BC]">
                    @{p.username} · Level {p.level}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    try {
                      await api.sendFriendRequest(p.userId);
                      setNotice(`Friend request sent to ${p.displayName}.`);
                      await loadFriends();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Request failed.');
                    }
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </Button>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {incoming.length > 0 && (
        <SurfaceCard className="p-5">
          <h2 className="mb-3 font-display text-base font-semibold text-[#F5B841]">
            Incoming requests ({incoming.length})
          </h2>
          <div className="divide-y divide-white/6">
            {incoming.map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <div>
                  <p className="font-semibold text-[#F5F7FF]">{f.peer.displayName}</p>
                  <p className="font-mono text-xs text-[#9AA7BC]">@{f.peer.username}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() =>
                      runAction(async () => {
                        await api.respondFriendRequest(f.id, 'accept');
                        await loadFriends();
                      }, `Accepted friend request from ${f.peer.displayName}.`)
                    }
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Accept</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      runAction(async () => {
                        await api.respondFriendRequest(f.id, 'decline');
                        await loadFriends();
                      }, `Declined friend request from ${f.peer.displayName}.`)
                    }
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Decline</span>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}

      <SurfaceCard className="p-5">
        <h2 className="mb-3 font-display text-base font-semibold text-[#F5F7FF]">
          Friends ({accepted.length})
        </h2>
        {loading ? (
          <p className="text-xs text-[#9AA7BC]">Loading friends...</p>
        ) : accepted.length === 0 ? (
          <EmptyState
            title="No friends yet"
            description="Search for players above to send your first friend request."
          />
        ) : (
          <div className="divide-y divide-white/6">
            {accepted.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-semibold text-[#F5F7FF]">{f.peer.displayName}</p>
                  <p className="font-mono text-xs text-[#9AA7BC]">
                    @{f.peer.username} · Level {f.peer.level} ·{' '}
                    <span className={f.peer.onlineStatus === 'online' ? 'text-[#28C98A]' : ''}>
                      {f.peer.onlineStatus}
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      runAction(async () => {
                        await api.removeFriend(f.id);
                        await loadFriends();
                      }, `Removed ${f.peer.displayName} from friends.`)
                    }
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      runAction(
                        () => api.reportPlayer(f.peer.userId, 'inappropriate_behavior'),
                        `Report submitted for ${f.peer.displayName}.`,
                      )
                    }
                    aria-label={`Report ${f.peer.displayName}`}
                  >
                    <Flag className="h-3.5 w-3.5 text-[#F5B841]" />
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      runAction(async () => {
                        await api.blockUser(f.peer.userId);
                        await loadFriends();
                      }, `Blocked ${f.peer.displayName}.`)
                    }
                    aria-label={`Block ${f.peer.displayName}`}
                  >
                    <Ban className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      {outgoing.length > 0 && (
        <SurfaceCard className="p-5">
          <h2 className="mb-2 font-display text-sm font-semibold text-[#9AA7BC]">
            Sent requests ({outgoing.length})
          </h2>
          <div className="space-y-1.5 text-xs text-[#9AA7BC]">
            {outgoing.map((f) => (
              <div key={f.id} className="flex items-center justify-between py-1">
                <span>
                  {f.peer.displayName} (@{f.peer.username})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    runAction(async () => {
                      await api.removeFriend(f.id);
                      await loadFriends();
                    }, `Cancelled request to ${f.peer.displayName}.`)
                  }
                  className="text-[#FF5C72] hover:underline"
                >
                  Cancel
                </button>
              </div>
            ))}
          </div>
        </SurfaceCard>
      )}
    </section>
  );
}
