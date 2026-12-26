import { PrismaClient, GameStatus as PrismaGameStatus } from '@prisma/client';
import { TEN_GAMES_CATALOG, type GameStatus } from '@multigame/shared';
import { loadRootEnv } from '../scripts/load-root-env.cjs';

loadRootEnv();

function toPrismaStatus(status: GameStatus): PrismaGameStatus {
  if (status === 'playable') return PrismaGameStatus.PLAYABLE;
  if (status === 'in_development') return PrismaGameStatus.IN_DEVELOPMENT;
  return PrismaGameStatus.PLANNED;
}

export async function seedGamesCatalog(
  prisma: PrismaClient,
): Promise<{ gamesCount: number; modesCount: number }> {
  let modesCount = 0;

  for (const def of TEN_GAMES_CATALOG) {
    const game = await prisma.game.upsert({
      where: { slug: def.slug },
      create: {
        slug: def.slug,
        name: def.name,
        shortTagline: def.shortTagline,
        description: def.description,
        category: def.category,
        status: toPrismaStatus(def.status),
        milestone: def.milestone,
        minPlayers: def.minPlayers,
        maxPlayers: def.maxPlayers,
        avgDurationMin: def.avgDurationMin,
        difficultyTiers: def.difficultyTiers,
        rulesSummary: def.rulesSummary,
        features: def.features,
        coverImage: def.coverImage,
        sortOrder: def.sortOrder,
        isFeatured: def.isFeatured,
        isAvailable: true,
      },
      update: {
        name: def.name,
        shortTagline: def.shortTagline,
        description: def.description,
        category: def.category,
        status: toPrismaStatus(def.status),
        milestone: def.milestone,
        minPlayers: def.minPlayers,
        maxPlayers: def.maxPlayers,
        avgDurationMin: def.avgDurationMin,
        difficultyTiers: def.difficultyTiers,
        rulesSummary: def.rulesSummary,
        features: def.features,
        coverImage: def.coverImage,
        sortOrder: def.sortOrder,
        isFeatured: def.isFeatured,
      },
    });

    for (const mode of def.modes) {
      await prisma.gameMode.upsert({
        where: {
          gameId_code: {
            gameId: game.id,
            code: mode.code,
          },
        },
        create: {
          gameId: game.id,
          code: mode.code,
          label: mode.label,
          description: mode.description,
          minPlayers: mode.minPlayers,
          maxPlayers: mode.maxPlayers,
          isOnline: mode.isOnline,
          isRanked: mode.isRanked,
        },
        update: {
          label: mode.label,
          description: mode.description,
          minPlayers: mode.minPlayers,
          maxPlayers: mode.maxPlayers,
          isOnline: mode.isOnline,
          isRanked: mode.isRanked,
        },
      });
      modesCount += 1;
    }

    await prisma.gameMode.deleteMany({
      where: {
        gameId: game.id,
        code: { notIn: def.modes.map((m) => m.code) },
      },
    });
  }

  return { gamesCount: TEN_GAMES_CATALOG.length, modesCount };
}

const DEFAULT_ACHIEVEMENTS = [
  { code: 'first_match', title: 'First Match', description: 'Complete your first verified online match.', category: 'Milestone', xpReward: 50, icon: 'swords' },
  { code: 'first_victory', title: 'First Victory', description: 'Win your first verified online match.', category: 'Milestone', xpReward: 100, icon: 'trophy' },
  { code: 'chess_master', title: 'Chess Master', description: 'Win 10 Chess matches against players or AI.', category: 'Strategy', xpReward: 250, icon: 'crown' },
  { code: 'puzzle_solver', title: 'Puzzle Solver', description: 'Clear 25 levels across Arrow Puzzle, Bubble Shooter, or Sudoku.', category: 'Puzzle', xpReward: 200, icon: 'puzzle' },
  { code: 'quiz_champion', title: 'Quiz Champion', description: 'Score 900+ points in a timed Quiz round.', category: 'Trivia', xpReward: 150, icon: 'sparkles' },
  { code: 'multiplayer_champion', title: 'Multiplayer Champion', description: 'Win 5 ranked online matches.', category: 'Multiplayer', xpReward: 300, icon: 'medal' },
  { code: 'daily_player', title: 'Daily Player', description: 'Play on 3 consecutive days.', category: 'Consistency', xpReward: 100, icon: 'flame' },
  { code: 'consistency_streak', title: 'Unstoppable Streak', description: 'Reach a 5-match winning streak.', category: 'Consistency', xpReward: 250, icon: 'zap' },
];

export async function seedAchievements(prisma: PrismaClient): Promise<number> {
  for (const ach of DEFAULT_ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      create: ach,
      update: {
        title: ach.title,
        description: ach.description,
        category: ach.category,
        xpReward: ach.xpReward,
        icon: ach.icon,
      },
    });
  }
  return DEFAULT_ACHIEVEMENTS.length;
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const result = await seedGamesCatalog(prisma);
    const achCount = await seedAchievements(prisma);
    console.log(
      `Seeded ${result.gamesCount} games, ${result.modesCount} game modes, and ${achCount} achievements into PostgreSQL.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error('Database seed failed:', error);
    process.exit(1);
  });
}
