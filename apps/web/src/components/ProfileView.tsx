import { useEffect, useState } from 'react';
import { LogOut, Check, Shield } from 'lucide-react';
import type { NotificationDto, PlayerProfileDto } from '@multigame/shared';
import { api } from '../lib/api';
import { Button, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

interface ProfileViewProps {
  user: PlayerProfileDto;
  onUserUpdated: (profile: PlayerProfileDto) => void;
  onSignOut: () => void;
  onOpenAdmin: () => void;
}

export function ProfileView({
  user,
  onUserUpdated,
  onSignOut,
  onOpenAdmin,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [showPresence, setShowPresence] = useState(user.privacySettings.showPresence);
  const [allowInvites, setAllowInvites] = useState(user.privacySettings.allowInvites);
  const [showMatchHistory, setShowMatchHistory] = useState(user.privacySettings.showMatchHistory);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<NotificationDto[]>([]);

  useEffect(() => {
    setDisplayName(user.displayName);
    setUsername(user.username);
    setBio(user.bio);
    setShowPresence(user.privacySettings.showPresence);
    setAllowInvites(user.privacySettings.allowInvites);
    setShowMatchHistory(user.privacySettings.showMatchHistory);
  }, [user]);

  useEffect(() => {
    api
      .getNotifications()
      .then(setNotifications)
      .catch(() => setNotifications([]));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await api.updateMe({
        displayName,
        username,
        bio,
        privacySettings: { showPresence, allowInvites, showMatchHistory },
      });
      onUserUpdated(updated);
      setNotice('Profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRead = async (id: string) => {
    await api.markNotificationRead(id).catch(() => undefined);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    );
  };

  const winRate =
    user.totalMatches > 0 ? Math.round((user.wins / user.totalMatches) * 100) : 0;

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div className="flex flex-col gap-4 border-b border-white/8 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full border border-white/15 object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-[#7657FF]/25 font-display text-xl font-semibold text-[#F5F7FF]">
              {user.displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#F5F7FF]">
              {user.displayName}
            </h1>
            <p className="text-xs text-[#9AA7BC]">
              @{user.username} · {user.email} · {user.role === 'admin' ? 'Administrator' : 'Player'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user.role === 'admin' && (
            <Button
              variant="secondary"
              onClick={onOpenAdmin}
              className="border-[#7657FF]/40 bg-[#7657FF]/15 text-[#F5F7FF]"
            >
              <Shield className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
              <span>Admin console</span>
            </Button>
          )}
          <Button variant="secondary" onClick={onSignOut}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: 'Level', value: String(user.level), accent: 'text-[#36D9E8]' },
          { label: 'XP', value: String(user.xp), accent: 'text-[#F5F7FF]' },
          { label: 'Matches', value: String(user.totalMatches), accent: 'text-[#F5F7FF]' },
          { label: 'Win rate', value: `${winRate}%`, accent: 'text-[#28C98A]' },
        ].map((stat) => (
          <SurfaceCard key={stat.label} className="p-5">
            <p className="text-xs text-[#9AA7BC]">{stat.label}</p>
            <p className={`mt-1 font-display text-2xl font-semibold tabular-nums ${stat.accent}`}>
              {stat.value}
            </p>
          </SurfaceCard>
        ))}
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <SurfaceCard className="p-6 lg:col-span-7">
          <form onSubmit={handleSave} className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">
              Profile &amp; privacy
            </h2>

            {error && <ErrorBanner message={error} />}
            {notice && (
              <div className="flex items-center gap-2 rounded-lg border border-[#28C98A]/35 bg-[#28C98A]/10 p-3 text-xs text-[#28C98A]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{notice}</span>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="prof-name" className="block text-xs font-medium text-[#9AA7BC]">
                  Display name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  minLength={2}
                  maxLength={40}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="prof-user" className="block text-xs font-medium text-[#9AA7BC]">
                  Username
                </label>
                <input
                  id="prof-user"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={24}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 font-mono text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="prof-bio" className="block text-xs font-medium text-[#9AA7BC]">
                Bio
              </label>
              <textarea
                id="prof-bio"
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Favorite games, time zone, or casual/ranked preference."
                className="w-full rounded-lg border border-white/12 bg-[#080B14] p-3 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none"
              />
            </div>

            <div className="space-y-3 border-t border-white/8 pt-4 text-sm text-[#D8E0F0]">
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>Show online presence to other players</span>
                <input
                  type="checkbox"
                  checked={showPresence}
                  onChange={(e) => setShowPresence(e.target.checked)}
                  className="h-4 w-4 accent-[#7657FF]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>Allow room invitations</span>
                <input
                  type="checkbox"
                  checked={allowInvites}
                  onChange={(e) => setAllowInvites(e.target.checked)}
                  className="h-4 w-4 accent-[#7657FF]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-4">
                <span>Show match history on public profile</span>
                <input
                  type="checkbox"
                  checked={showMatchHistory}
                  onChange={(e) => setShowMatchHistory(e.target.checked)}
                  className="h-4 w-4 accent-[#7657FF]"
                />
              </label>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
          </form>
        </SurfaceCard>

        <div className="space-y-6 lg:col-span-5">
          <SurfaceCard className="p-6">
            <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Notifications</h2>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-sm text-[#9AA7BC]">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-4 ${
                      n.isRead
                        ? 'border-white/8 bg-[#101626]'
                        : 'border-[#7657FF]/40 bg-[#7657FF]/12'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#F5F7FF]">{n.title}</p>
                      {!n.isRead && (
                        <button
                          type="button"
                          onClick={() => handleRead(n.id)}
                          className="shrink-0 text-xs font-medium text-[#36D9E8] hover:underline"
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9AA7BC]">{n.body}</p>
                  </div>
                ))
              )}
            </div>
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
