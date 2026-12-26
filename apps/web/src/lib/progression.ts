import { MAX_CAMPAIGN_LEVEL, clampCampaignLevel } from '@multigame/game-engines';
import { api, getStoredSessionToken } from './api';

export type CampaignGameSlug =
  | 'arrow-puzzle'
  | 'bubble-shooter'
  | 'sudoku';

export interface GameCampaignProgress {
  unlockedLevel: number;
  lastLevel: number;
  completedLevels: number[];
}

const STORAGE_KEY = 'mg_campaign_progress_v1';
const CAMPAIGN_SLUGS: CampaignGameSlug[] = [
  'arrow-puzzle',
  'bubble-shooter',
  'sudoku',
];
const PROGRESS_EVENT = 'mg:campaign-progress-updated';

const DEFAULT_PROGRESS: GameCampaignProgress = {
  unlockedLevel: 1,
  lastLevel: 1,
  completedLevels: [],
};

function isCampaignSlug(value: string): value is CampaignGameSlug {
  return CAMPAIGN_SLUGS.includes(value as CampaignGameSlug);
}

function readAll(): Partial<Record<CampaignGameSlug, GameCampaignProgress>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<GameCampaignProgress>>;
    const safe: Partial<Record<CampaignGameSlug, GameCampaignProgress>> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (!val || typeof val !== 'object' || !isCampaignSlug(key)) continue;
      const completed = Array.isArray(val.completedLevels)
        ? val.completedLevels
            .filter((n): n is number => typeof n === 'number' && Number.isInteger(n))
            .map(clampCampaignLevel)
        : [];
      const unlocked = clampCampaignLevel(
        typeof val.unlockedLevel === 'number' ? val.unlockedLevel : 1,
      );
      const last = clampCampaignLevel(
        typeof val.lastLevel === 'number' ? val.lastLevel : unlocked,
      );
      safe[key] = {
        unlockedLevel: unlocked,
        lastLevel: Math.min(last, unlocked),
        completedLevels: Array.from(new Set(completed)).sort((a, b) => a - b),
      };
    }
    return safe;
  } catch {
    return {};
  }
}

function writeAll(data: Partial<Record<CampaignGameSlug, GameCampaignProgress>>): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // localStorage may be unavailable in restricted contexts
  }
}

function notifyProgressUpdated(slug: CampaignGameSlug): void {
  try {
    window.dispatchEvent(new CustomEvent(PROGRESS_EVENT, { detail: { slug } }));
  } catch {
    // ignore environments without CustomEvent
  }
}

export function mergeCampaignProgress(
  local: GameCampaignProgress,
  remote: GameCampaignProgress,
): GameCampaignProgress {
  const completedLevels = Array.from(
    new Set([...local.completedLevels, ...remote.completedLevels].map(clampCampaignLevel)),
  ).sort((a, b) => a - b);
  const unlockedLevel = Math.min(
    MAX_CAMPAIGN_LEVEL,
    Math.max(clampCampaignLevel(local.unlockedLevel), clampCampaignLevel(remote.unlockedLevel)),
  );
  const lastLevel = Math.min(
    unlockedLevel,
    Math.max(clampCampaignLevel(local.lastLevel), clampCampaignLevel(remote.lastLevel)),
  );
  return { unlockedLevel, lastLevel, completedLevels };
}

function pushProgressToServer(slug: CampaignGameSlug, next: GameCampaignProgress): void {
  if (!getStoredSessionToken()) return;
  api
    .syncLevelProgress(slug, next)
    .then((saved) => {
      const all = readAll();
      const current = all[slug] ?? next;
      const merged = mergeCampaignProgress(current, {
        unlockedLevel: saved.unlockedLevel,
        lastLevel: saved.lastLevel,
        completedLevels: saved.completedLevels,
      });
      all[slug] = merged;
      writeAll(all);
    })
    .catch(() => {
      // Keep local progress intact when offline or API is temporarily unavailable
    });
}

export async function hydrateCampaignProgressFromServer(): Promise<void> {
  if (!getStoredSessionToken()) return;
  try {
    const serverRows = await api.getLevelProgress();
    const serverMap = new Map(serverRows.map((r) => [r.gameSlug, r]));
    const all = readAll();
    const pushTasks: Promise<unknown>[] = [];

    for (const slug of CAMPAIGN_SLUGS) {
      const local = all[slug] ?? { ...DEFAULT_PROGRESS, completedLevels: [] };
      const remoteRow = serverMap.get(slug);
      const remote: GameCampaignProgress = remoteRow
        ? {
            unlockedLevel: remoteRow.unlockedLevel,
            lastLevel: remoteRow.lastLevel,
            completedLevels: remoteRow.completedLevels,
          }
        : { ...DEFAULT_PROGRESS, completedLevels: [] };

      const merged = mergeCampaignProgress(local, remote);
      const localChanged =
        merged.unlockedLevel !== local.unlockedLevel ||
        merged.lastLevel !== local.lastLevel ||
        merged.completedLevels.length !== local.completedLevels.length;
      const serverNeedsPush =
        merged.unlockedLevel > remote.unlockedLevel ||
        merged.completedLevels.length > remote.completedLevels.length;

      if (localChanged) {
        all[slug] = merged;
        notifyProgressUpdated(slug);
      }
      if (serverNeedsPush) {
        pushTasks.push(api.syncLevelProgress(slug, merged).catch(() => undefined));
      }
    }

    writeAll(all);
    if (pushTasks.length > 0) {
      await Promise.allSettled(pushTasks);
    }
  } catch {
    // Non-fatal: continue with localStorage progress
  }
}

export function subscribeCampaignProgress(
  slug: CampaignGameSlug,
  listener: (progress: GameCampaignProgress) => void,
): () => void {
  const onUpdate = (event: Event) => {
    const detail = (event as CustomEvent<{ slug?: string }>).detail;
    if (!detail?.slug || detail.slug === slug) {
      listener(getCampaignProgress(slug));
    }
  };
  window.addEventListener(PROGRESS_EVENT, onUpdate);
  return () => window.removeEventListener(PROGRESS_EVENT, onUpdate);
}

export function getCampaignProgress(slug: CampaignGameSlug): GameCampaignProgress {
  const all = readAll();
  return all[slug] ? { ...all[slug]! } : { ...DEFAULT_PROGRESS, completedLevels: [] };
}

export function saveCampaignLastLevel(
  slug: CampaignGameSlug,
  level: number,
): GameCampaignProgress {
  const all = readAll();
  const current = all[slug] ?? { ...DEFAULT_PROGRESS, completedLevels: [] };
  const clamped = Math.min(clampCampaignLevel(level), current.unlockedLevel);
  const next: GameCampaignProgress = {
    ...current,
    lastLevel: clamped,
  };
  all[slug] = next;
  writeAll(all);
  pushProgressToServer(slug, next);
  return next;
}

export function markCampaignLevelComplete(
  slug: CampaignGameSlug,
  level: number,
): GameCampaignProgress {
  const all = readAll();
  const current = all[slug] ?? { ...DEFAULT_PROGRESS, completedLevels: [] };
  const safe = clampCampaignLevel(level);
  const completedSet = new Set(current.completedLevels);
  completedSet.add(safe);
  const unlockedLevel = Math.min(
    MAX_CAMPAIGN_LEVEL,
    Math.max(current.unlockedLevel, safe + 1),
  );
  const next: GameCampaignProgress = {
    unlockedLevel,
    lastLevel: Math.min(MAX_CAMPAIGN_LEVEL, safe + 1),
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
  };
  all[slug] = next;
  writeAll(all);
  pushProgressToServer(slug, next);
  return next;
}
