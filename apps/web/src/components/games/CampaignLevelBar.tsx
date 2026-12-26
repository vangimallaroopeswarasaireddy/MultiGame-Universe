import { useMemo, useState } from 'react';
import { Check, Grid3X3, Lock, X } from 'lucide-react';
import {
  CAMPAIGN_TIERS,
  MAX_CAMPAIGN_LEVEL,
  getCampaignTier,
  type CampaignTierId,
} from '@multigame/game-engines';
import type { GameCampaignProgress } from '../../lib/progression';

interface CampaignLevelBarProps {
  currentLevel: number;
  progress: GameCampaignProgress;
  goalLabel?: string;
  onSelectLevel: (level: number) => void;
}

export function CampaignLevelBar({
  currentLevel,
  progress,
  goalLabel,
  onSelectLevel,
}: CampaignLevelBarProps) {
  const [open, setOpen] = useState(false);
  const tier = getCampaignTier(currentLevel);
  const [activeTierId, setActiveTierId] = useState<CampaignTierId>(tier.id);

  const completedSet = useMemo(
    () => new Set(progress.completedLevels),
    [progress.completedLevels],
  );
  const completionPct = Math.round(
    (progress.completedLevels.length / MAX_CAMPAIGN_LEVEL) * 100,
  );
  const activeTier =
    CAMPAIGN_TIERS.find((t) => t.id === activeTierId) ?? CAMPAIGN_TIERS[0];

  const tierLevels = useMemo(() => {
    const out: number[] = [];
    for (let l = activeTier.minLevel; l <= activeTier.maxLevel; l += 1) {
      out.push(l);
    }
    return out;
  }, [activeTier]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101626]/90 px-3.5 py-2">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase ${tier.badgeClass}`}
          >
            {tier.label}
          </span>
          <span className="font-mono font-semibold text-[#F5F7FF] tabular-nums">
            Level {currentLevel}
          </span>
          {goalLabel && (
            <span className="hidden text-[#9AA7BC] sm:inline">
              · Goal: <strong className="text-[#D8E0F0]">{goalLabel}</strong>
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 sm:flex">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[#080B14]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#28C98A] via-[#36D9E8] to-[#F5B841] transition-[width] duration-300"
                style={{ width: `${Math.max(2, completionPct)}%` }}
              />
            </div>
            <span className="font-mono text-[10px] text-[#9AA7BC] tabular-nums">
              {progress.completedLevels.length} cleared
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTierId(tier.id);
              setOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#0C1220] px-2.5 py-1 text-[11px] font-semibold text-[#D8E0F0] transition-colors hover:border-[#36D9E8]/50 hover:text-[#F5F7FF]"
          >
            <Grid3X3 className="h-3.5 w-3.5 text-[#36D9E8]" aria-hidden="true" />
            <span>Levels</span>
          </button>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#080B14]/80 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Level selector"
          onClick={() => setOpen(false)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#151E30] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/8 px-6 py-4">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-widest text-[#F5B841] uppercase">
                  Step-by-step ladder · Saved locally
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-[#F5F7FF]">
                  Levels 1 – {MAX_CAMPAIGN_LEVEL}
                </h2>
                <p className="mt-0.5 text-xs text-[#9AA7BC]">
                  Complete each level to unlock the next step · Unlocked up to{' '}
                  <strong className="text-[#28C98A]">Level {progress.unlockedLevel}</strong>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close level selector"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-[#9AA7BC] hover:bg-white/5 hover:text-[#F5F7FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 border-b border-white/8 bg-[#0C1220] px-6 py-3 sm:grid-cols-4">
              {CAMPAIGN_TIERS.map((t) => {
                const selected = t.id === activeTierId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTierId(t.id)}
                    className={`rounded-lg border px-2.5 py-2 text-center transition-colors ${
                      selected
                        ? t.badgeClass
                        : 'border-white/8 bg-[#101626] text-[#9AA7BC] hover:text-[#F5F7FF]'
                    }`}
                  >
                    <p className="font-display text-xs font-semibold">{t.label}</p>
                    <p className="font-mono text-[10px] opacity-80 tabular-nums">
                      Lv {t.minLevel}–{t.maxLevel}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-5 gap-2 overflow-y-auto p-6 sm:grid-cols-10">
              {tierLevels.map((lvl) => {
                const locked = lvl > progress.unlockedLevel;
                const done = completedSet.has(lvl);
                const isCurrent = lvl === currentLevel;
                return (
                  <button
                    key={lvl}
                    type="button"
                    disabled={locked}
                    onClick={() => {
                      onSelectLevel(lvl);
                      setOpen(false);
                    }}
                    aria-label={`Level ${lvl}${locked ? ' locked' : done ? ' completed' : ''}`}
                    className={`relative flex h-10 items-center justify-center rounded-lg border font-mono text-xs font-semibold tabular-nums transition-colors ${
                      locked
                        ? 'cursor-not-allowed border-white/5 bg-[#0C1220] text-[#4E5E7A]'
                        : isCurrent
                          ? 'border-[#7657FF] bg-[#7657FF] text-[#F5F7FF]'
                          : done
                            ? 'border-[#28C98A]/45 bg-[#28C98A]/15 text-[#28C98A] hover:bg-[#28C98A]/25'
                            : 'border-white/15 bg-[#101626] text-[#F5F7FF] hover:border-[#36D9E8]'
                    }`}
                  >
                    {locked ? (
                      <Lock className="h-3 w-3" aria-hidden="true" />
                    ) : done && !isCurrent ? (
                      <span className="flex items-center gap-0.5">
                        {lvl}
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    ) : (
                      lvl
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
