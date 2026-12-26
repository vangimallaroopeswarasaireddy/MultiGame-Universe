import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole as PrismaUserRole } from '@multigame/database';
import { GamesService } from './games.service';
import { CreateTournamentDto, GamesQueryDto } from './games.dto';
import { RolesGuard, SessionAuthGuard } from '../auth/auth.guards';
import {
  CurrentUser,
  Roles,
  type AuthenticatedUserContext,
} from '../auth/auth.decorators';

@ApiTags('games')
@Controller()
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Get('games')
  @ApiOperation({
    summary: 'List all seeded games from PostgreSQL with optional category, status, and search filters',
  })
  async listGames(@Query() query: GamesQueryDto) {
    const games = await this.gamesService.listGames(query);
    return { games, total: games.length };
  }

  @Get('games/:slug')
  @ApiOperation({ summary: 'Get game details, modes, rules, and milestone status' })
  async getGame(@Param('slug') slug: string) {
    return { game: await this.gamesService.getGameBySlug(slug) };
  }

  @Get('games/:slug/modes')
  @ApiOperation({ summary: 'List modes configured for a game' })
  async getGameModes(@Param('slug') slug: string) {
    return { modes: await this.gamesService.getGameModes(slug) };
  }

  @Get('leaderboards')
  @ApiOperation({ summary: 'Global leaderboard entries from verified match stats' })
  async listLeaderboards() {
    return { entries: await this.gamesService.listLeaderboards() };
  }

  @Get('leaderboards/:gameSlug')
  @ApiOperation({ summary: 'Game-specific leaderboard entries' })
  async listGameLeaderboard(@Param('gameSlug') gameSlug: string) {
    return { entries: await this.gamesService.listLeaderboards(gameSlug) };
  }

  @Get('tournaments')
  @ApiOperation({ summary: 'List scheduled tournaments' })
  async listTournaments() {
    return { tournaments: await this.gamesService.listTournaments() };
  }

  @Post('tournaments')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard, RolesGuard)
  @Roles(PrismaUserRole.ADMIN)
  @ApiOperation({ summary: 'Create a tournament draft (Admin only)' })
  async createTournament(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: CreateTournamentDto,
  ) {
    return { tournament: await this.gamesService.createTournament(user.userId, dto) };
  }
}
