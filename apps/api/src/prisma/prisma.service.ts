import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@multigame/database';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    super({
      log: process.env['NODE_ENV'] === 'development' ? ['warn', 'error'] : ['error'],
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect().catch(() => undefined);
  }

  async checkDatabaseConnection(): Promise<{
    connected: boolean;
    error?: string;
  }> {
    if (!process.env['DATABASE_URL']) {
      return {
        connected: false,
        error: 'DATABASE_URL environment variable is not set.',
      };
    }
    try {
      await this.$queryRaw`SELECT 1`;
      return { connected: true };
    } catch (error) {
      return {
        connected: false,
        error:
          error instanceof Error
            ? error.message.split('\n').slice(-1)[0] || error.message
            : 'Database connection failed.',
      };
    }
  }
}
