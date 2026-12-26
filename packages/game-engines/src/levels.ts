export const MAX_CAMPAIGN_LEVEL = 270;

export type CampaignTierId = 'easy' | 'medium' | 'hard' | 'very_hard';

export interface CampaignTierMeta {
  id: CampaignTierId;
  label: string;
  minLevel: number;
  maxLevel: number;
  color: string;
  badgeClass: string;
}

export const CAMPAIGN_TIERS: readonly CampaignTierMeta[] = [
  {
    id: 'easy',
    label: 'Easy',
    minLevel: 1,
    maxLevel: 60,
    color: '#28C98A',
    badgeClass: 'border-[#28C98A]/45 bg-[#28C98A]/15 text-[#28C98A]',
  },
  {
    id: 'medium',
    label: 'Medium',
    minLevel: 61,
    maxLevel: 130,
    color: '#36D9E8',
    badgeClass: 'border-[#36D9E8]/45 bg-[#36D9E8]/15 text-[#36D9E8]',
  },
  {
    id: 'hard',
    label: 'Hard',
    minLevel: 131,
    maxLevel: 200,
    color: '#F5B841',
    badgeClass: 'border-[#F5B841]/45 bg-[#F5B841]/15 text-[#F5B841]',
  },
  {
    id: 'very_hard',
    label: 'Very Hard',
    minLevel: 201,
    maxLevel: 270,
    color: '#FF5C72',
    badgeClass: 'border-[#FF5C72]/45 bg-[#FF5C72]/15 text-[#FF5C72]',
  },
];

export function clampCampaignLevel(level: number): number {
  if (!Number.isFinite(level)) return 1;
  return Math.max(1, Math.min(MAX_CAMPAIGN_LEVEL, Math.floor(level)));
}

export function getCampaignTier(level: number): CampaignTierMeta {
  const safe = clampCampaignLevel(level);
  return (
    CAMPAIGN_TIERS.find((t) => safe >= t.minLevel && safe <= t.maxLevel) ??
    CAMPAIGN_TIERS[0]
  );
}

/** Deterministic PRNG seeded by game + level so every level 1..270 is repeatable */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ArrowLevelConfig {
  level: number;
  tier: CampaignTierMeta;
  size: number;
  targetArrows: number;
}

export function getArrowLevelConfig(level: number): ArrowLevelConfig {
  const safe = clampCampaignLevel(level);
  const tier = getCampaignTier(safe);
  let size = 4;
  if (safe > 235) size = 8;
  else if (safe > 165) size = 7;
  else if (safe > 95) size = 6;
  else if (safe > 30) size = 5;

  const cap = size * size - 2;
  const densityRatio = 0.58 + ((safe - 1) / MAX_CAMPAIGN_LEVEL) * 0.34;
  const targetArrows = Math.max(8, Math.min(cap, Math.round(size * size * densityRatio)));
  return { level: safe, tier, size, targetArrows };
}

export interface BubbleLevelConfig {
  level: number;
  tier: CampaignTierMeta;
  colors: number;
  initialRows: number;
  dropEvery: number;
}

export function getBubbleLevelConfig(level: number): BubbleLevelConfig {
  const safe = clampCampaignLevel(level);
  const tier = getCampaignTier(safe);
  if (tier.id === 'easy') {
    return {
      level: safe,
      tier,
      colors: 4,
      initialRows: safe <= 30 ? 4 : 5,
      dropEvery: 7,
    };
  }
  if (tier.id === 'medium') {
    return {
      level: safe,
      tier,
      colors: 5,
      initialRows: safe <= 95 ? 5 : 6,
      dropEvery: 6,
    };
  }
  if (tier.id === 'hard') {
    return {
      level: safe,
      tier,
      colors: safe <= 165 ? 5 : 6,
      initialRows: safe <= 165 ? 6 : 7,
      dropEvery: 5,
    };
  }
  return {
    level: safe,
    tier,
    colors: 6,
    initialRows: safe <= 235 ? 7 : 8,
    dropEvery: 4,
  };
}

export interface SudokuLevelConfig {
  level: number;
  tier: CampaignTierMeta;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  seed: number;
}

export function getSudokuLevelConfig(level: number): SudokuLevelConfig {
  const safe = clampCampaignLevel(level);
  const tier = getCampaignTier(safe);
  const difficulty =
    tier.id === 'easy'
      ? 'easy'
      : tier.id === 'medium'
        ? 'medium'
        : tier.id === 'hard'
          ? 'hard'
          : 'expert';
  return { level: safe, tier, difficulty, seed: safe * 7919 + 421 };
}

export interface BlockBlasterLevelConfig {
  level: number;
  tier: CampaignTierMeta;
  targetScore: number;
  targetLines: number;
}

export function getBlockBlasterLevelConfig(level: number): BlockBlasterLevelConfig {
  const safe = clampCampaignLevel(level);
  const tier = getCampaignTier(safe);
  const targetScore = Math.round(45 + (safe - 1) * 6.8 + Math.floor((safe - 1) / 30) * 18);
  const targetLines = Math.min(34, 2 + Math.floor((safe - 1) / 9));
  return { level: safe, tier, targetScore, targetLines };
}

export interface MergeBlockLevelConfig {
  level: number;
  tier: CampaignTierMeta;
  targetTile: number;
  targetScore: number;
}

export function getMergeBlockLevelConfig(level: number): MergeBlockLevelConfig {
  const safe = clampCampaignLevel(level);
  const tier = getCampaignTier(safe);
  let targetTile = 32;
  if (safe > 235) targetTile = 1024;
  else if (safe > 160) targetTile = 512;
  else if (safe > 90) targetTile = 256;
  else if (safe > 40) targetTile = 128;
  else if (safe > 20) targetTile = 64;

  const targetScore = Math.round(targetTile * 2.5 + ((safe - 1) % 30) * 12);
  return { level: safe, tier, targetTile, targetScore };
}
