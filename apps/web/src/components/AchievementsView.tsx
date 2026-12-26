import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Flame, Medal, Puzzle, Sparkles, Swords, Trophy, Zap } from 'lucide-react';
import type { AchievementDto } from '@multigame/shared';
import { api } from '../lib/api';
import { ErrorBanner, SkeletonCard, SurfaceCard } from './ui/DesignSystem';

function renderIcon(icon: string, unlocked: boolean) {
  const cls = `h-5 w-5 ${unlocked ? 'text-[#F5B841]' : 'text-[#6B7A94]'}`;
  if (icon === 'swords') return <Swords className={cls} />;
  if (icon === 'trophy') return <Trophy className={cls} />;
  if (icon === 'puzzle') return <Puzzle className={cls} />;
  if (icon === 'sparkles') return <Sparkles className={cls} />;
  if (icon === 'medal') return <Medal className={cls} />;
  if (icon === 'flame') return <Flame className={cls} />;
  if (icon === 'zap') return <Zap className={cls} />;
  return <Award className={cls} />;
}

export function AchievementsView() {
  const [items, setItems] = useState<AchievementDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getAchievements()
      .then(setItems)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Unable to load achievements.'),
      )
      .finally(() => setLoading(false));
  }, []);

  const unlockedCount = items.filter((a) => a.unlocked).length;

  return (
    <section className="mg-page-enter mx-auto max-w-5xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F5F7FF]">Achievements</h1>
          <p className="mt-1 text-sm text-[#9AA7BC]">
            Earn XP badges across verified online matches, puzzle ladders, and streaks.
          </p>
        </div>
        <span className="font-mono text-xs text-[#F5B841] tabular-nums">
          {unlockedCount} / {items.length} unlocked
        </span>
      </div>

      {error && <ErrorBanner message={error} />}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((ach) => (
            <SurfaceCard
              key={ach.id}
              className={`flex flex-col justify-between gap-3 p-5 ${
                ach.unlocked ? 'border-[#F5B841]/45 bg-[#F5B841]/8' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#0C1220]">
                  {renderIcon(ach.icon, ach.unlocked)}
                </div>
                <span className="rounded-full border border-[#36D9E8]/35 bg-[#36D9E8]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#36D9E8]">
                  +{ach.xpReward} XP
                </span>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
                    {ach.title}
                  </h2>
                  {ach.unlocked && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#28C98A]" />
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#9AA7BC]">{ach.description}</p>
              </div>
              <p className="font-mono text-[10px] tracking-wider text-[#6B7A94] uppercase">
                {ach.category}
              </p>
            </SurfaceCard>
          ))}
        </div>
      )}
    </section>
  );
}
