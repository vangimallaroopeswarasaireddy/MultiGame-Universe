import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import type { ApiHealthResponse } from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @ApiOperation({ summary: 'Service liveness and PostgreSQL connectivity status' })
  @ApiOkResponse({ description: 'Current API and database health summary.' })
  async getHealth(): Promise<ApiHealthResponse> {
    const db = await this.prisma.checkDatabaseConnection();
    return {
      status: db.connected ? 'ok' : 'degraded',
      service: 'multigame-universe-api',
      milestone: '14-game-web-v1',
      version: '0.2.0',
      uptimeSeconds: Math.floor(process.uptime()),
      database: db.connected ? 'connected' : 'disconnected',
      ...(db.connected ? {} : { databaseError: db.error }),
      platforms: ['web', 'android'],
      timestamp: new Date().toISOString(),
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe — returns 503 if PostgreSQL is unreachable' })
  @ApiOkResponse({ description: 'API and PostgreSQL are ready to serve traffic.' })
  @ApiServiceUnavailableResponse({ description: 'PostgreSQL is unreachable.' })
  async getReadiness(): Promise<ApiHealthResponse> {
    const result = await this.getHealth();
    if (result.database !== 'connected') {
      throw new ServiceUnavailableException(result);
    }
    return result;
  }
}
