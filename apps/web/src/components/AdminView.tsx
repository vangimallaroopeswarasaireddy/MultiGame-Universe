import { useCallback, useEffect, useState } from 'react';
import type { AdminQuizBankResponse, AdminReportDto } from '@multigame/api-client';
import type { AuditLogDto, GameDto } from '@multigame/shared';
import { api } from '../lib/api';
import { Button, ErrorBanner, SurfaceCard } from './ui/DesignSystem';

type AdminTab = 'catalog' | 'reports' | 'users' | 'quiz' | 'audit';

interface AdminViewProps {
  games: GameDto[];
  onGamesChanged: () => void;
}

export function AdminView({ games, onGamesChanged }: AdminViewProps) {
  const [tab, setTab] = useState<AdminTab>('catalog');
  const [stats, setStats] = useState({
    users: 0,
    games: 0,
    activeRooms: 0,
    tournaments: 0,
    openReports: 0,
  });
  const [users, setUsers] = useState<
    Array<{
      id: string;
      email: string;
      role: string;
      isActive?: boolean;
      displayName: string | null;
      username: string | null;
      createdAt: string;
    }>
  >([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDto[]>([]);
  const [reports, setReports] = useState<AdminReportDto[]>([]);
  const [quizBank, setQuizBank] = useState<AdminQuizBankResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overview, repList, quiz] = await Promise.all([
        api.getAdminOverview(),
        api.adminGetReports().catch(() => [] as AdminReportDto[]),
        api.adminGetQuizBank().catch(() => null),
      ]);
      setStats({
        users: overview.stats.users,
        games: overview.stats.games,
        activeRooms: overview.stats.activeRooms,
        tournaments: overview.stats.tournaments,
        openReports: overview.stats.openReports ?? repList.filter((r) => r.status === 'open').length,
      });
      setUsers(overview.users);
      setAuditLogs(overview.auditLogs);
      setReports(repList);
      setQuizBank(quiz);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStatusChange = async (
    slug: string,
    status: 'planned' | 'in_development' | 'playable',
  ) => {
    setNotice(null);
    setError(null);
    try {
      await api.adminUpdateGame(slug, { status });
      setNotice(`Updated ${slug} to ${status.replace('_', ' ')}.`);
      onGamesChanged();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update game.');
    }
  };

  const handleReportStatus = async (reportId: string, status: AdminReportDto['status']) => {
    setNotice(null);
    setError(null);
    try {
      await api.adminUpdateReport(reportId, status);
      setNotice(`Marked report as ${status}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update report.');
    }
  };

  const handleToggleUserActive = async (userId: string, currentlyActive: boolean) => {
    setNotice(null);
    setError(null);
    try {
      await api.adminUpdateUser(userId, { isActive: !currentlyActive });
      setNotice(currentlyActive ? 'Account suspended and sessions revoked.' : 'Account reactivated.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  };

  const handleToggleUserRole = async (userId: string, currentRole: string) => {
    setNotice(null);
    setError(null);
    const nextRole = currentRole === 'admin' ? 'player' : 'admin';
    try {
      await api.adminUpdateUser(userId, { role: nextRole });
      setNotice(`Updated account role to ${nextRole}.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'catalog', label: 'Catalog' },
    { id: 'reports', label: `Reports (${stats.openReports})` },
    { id: 'users', label: `Users (${stats.users})` },
    { id: 'quiz', label: 'Quiz Bank' },
    { id: 'audit', label: 'Audit Log' },
  ];

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F7FF]">
            Admin console
          </h1>
          <p className="mt-1 text-sm text-[#9AA7BC]">
            Role-protected moderation, account controls, Quiz bank inspection, and audit logs.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={load}>
          Refresh data
        </Button>
      </div>

      {error && <ErrorBanner message={error} />}
      {notice && (
        <div className="rounded-xl border border-[#28C98A]/35 bg-[#28C98A]/10 p-4 text-sm text-[#28C98A]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: 'Users', value: stats.users },
          { label: 'Games', value: stats.games },
          { label: 'Open rooms', value: stats.activeRooms },
          { label: 'Tournaments', value: stats.tournaments },
          { label: 'Open reports', value: stats.openReports },
        ].map((item) => (
          <SurfaceCard key={item.label} className="p-4">
            <p className="text-xs text-[#9AA7BC]">{item.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold text-[#F5F7FF] tabular-nums">
              {loading ? '–' : item.value}
            </p>
          </SurfaceCard>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/8 bg-[#101626] p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              tab === t.id
                ? 'bg-[#7657FF] text-[#F5F7FF]'
                : 'text-[#9AA7BC] hover:text-[#F5F7FF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'catalog' && (
        <SurfaceCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/8 text-xs text-[#9AA7BC]">
                <tr>
                  <th className="px-6 py-3">Game</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Milestone</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {games.map((g) => (
                  <tr key={g.id}>
                    <td className="px-6 py-3.5 font-medium text-[#F5F7FF]">{g.name}</td>
                    <td className="px-6 py-3.5 text-[#9AA7BC]">{g.category}</td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#D8E0F0]">{g.milestone}</td>
                    <td className="px-6 py-3.5">
                      <select
                        aria-label={`Status for ${g.name}`}
                        value={g.status}
                        onChange={(e) =>
                          handleStatusChange(
                            g.slug,
                            e.target.value as 'planned' | 'in_development' | 'playable',
                          )
                        }
                        className="h-9 rounded-lg border border-white/12 bg-[#080B14] px-2.5 text-xs text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                      >
                        <option value="planned">Planned</option>
                        <option value="in_development">In development</option>
                        <option value="playable">Playable</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      {tab === 'reports' && (
        <SurfaceCard className="overflow-hidden">
          {reports.length === 0 ? (
            <p className="p-6 text-sm text-[#9AA7BC]">No player reports submitted yet.</p>
          ) : (
            <div className="divide-y divide-white/6">
              {reports.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#F5F7FF]">{r.reportedName}</span>
                      <span className="rounded bg-[#F5B841]/15 px-2 py-0.5 font-mono text-[10px] uppercase text-[#F5B841]">
                        {r.status}
                      </span>
                      <span className="text-xs text-[#9AA7BC]">by {r.reporterName}</span>
                    </div>
                    <p className="text-xs text-[#D8E0F0]">
                      Reason: {r.reason}
                      {r.details ? ` — ${r.details}` : ''}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleReportStatus(r.id, 'reviewed')}
                    >
                      Mark reviewed
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleReportStatus(r.id, 'dismissed')}
                    >
                      Dismiss
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleReportStatus(r.id, 'actioned')}
                    >
                      Actioned
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      )}

      {tab === 'users' && (
        <SurfaceCard className="overflow-hidden">
          <div className="divide-y divide-white/6">
            {users.map((u) => {
              const active = u.isActive !== false;
              return (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 px-6 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#F5F7FF]">
                      {u.displayName ?? u.email}{' '}
                      {!active && (
                        <span className="ml-1.5 rounded bg-[#FF5C72]/20 px-1.5 py-0.5 text-[10px] font-mono uppercase text-[#FF5C72]">
                          suspended
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs text-[#9AA7BC]">
                      {u.email} · role: <span className="font-mono text-[#36D9E8]">{u.role}</span>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleToggleUserRole(u.id, u.role)}
                    >
                      {u.role === 'admin' ? 'Demote to player' : 'Promote to admin'}
                    </Button>
                    <Button
                      size="sm"
                      variant={active ? 'danger' : 'secondary'}
                      onClick={() => handleToggleUserActive(u.id, active)}
                    >
                      {active ? 'Suspend' : 'Reactivate'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </SurfaceCard>
      )}

      {tab === 'quiz' && (
        <SurfaceCard className="space-y-4 p-6">
          {!quizBank ? (
            <p className="text-sm text-[#9AA7BC]">Quiz bank summary unavailable.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-3 text-xs text-[#9AA7BC]">
                <span className="font-semibold text-[#F5F7FF]">
                  {quizBank.total} original questions
                </span>
                {Object.entries(quizBank.byCategory).map(([cat, count]) => (
                  <span
                    key={cat}
                    className="rounded-md border border-white/10 bg-[#080B14] px-2.5 py-1"
                  >
                    {cat}: {count}
                  </span>
                ))}
              </div>
              <div className="max-h-96 divide-y divide-white/6 overflow-y-auto border-t border-white/8">
                {quizBank.questions.map((q) => (
                  <div key={q.id} className="py-3 text-xs">
                    <p className="font-medium text-[#F5F7FF]">
                      [{q.category} · {q.difficulty}] {q.prompt}
                    </p>
                    <p className="mt-1 text-[#28C98A]">
                      Answer: {q.options[q.correctIndex]}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}
        </SurfaceCard>
      )}

      {tab === 'audit' && (
        <SurfaceCard className="overflow-hidden">
          <div className="max-h-[460px] divide-y divide-white/6 overflow-y-auto">
            {auditLogs.length === 0 ? (
              <p className="p-6 text-sm text-[#9AA7BC]">No audit entries recorded yet.</p>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="px-6 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[#36D9E8]">{log.action}</span>
                    <span className="font-mono text-[#9AA7BC]/75 tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[#9AA7BC]">
                    {log.actorEmail ?? 'system'} · {log.targetType}
                    {log.targetId ? ` (${log.targetId})` : ''}
                  </p>
                </div>
              ))
            )}
          </div>
        </SurfaceCard>
      )}
    </section>
  );
}
