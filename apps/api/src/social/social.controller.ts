import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUserContext } from '../auth/auth.decorators';
import { OptionalSessionAuthGuard, SessionAuthGuard } from '../auth/auth.guards';
import { SocialService } from './social.service';
import {
  BlockUserDto,
  FriendRequestDto,
  ReportPlayerDto,
  RespondFriendDto,
  SyncLevelProgressDto,
} from './social.dto';

@ApiTags('social')
@Controller()
export class SocialController {
  constructor(private readonly social: SocialService) {}

  @Get('players/search')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Search players by username or display name' })
  async searchPlayers(@CurrentUser() user: AuthenticatedUserContext, @Query('q') q = '') {
    return { players: await this.social.searchPlayers(user.userId, q) };
  }

  @Get('friends')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List accepted friends and pending requests' })
  async listFriends(@CurrentUser() user: AuthenticatedUserContext) {
    return { friends: await this.social.listFriends(user.userId) };
  }

  @Post('friends/request')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send a friend request' })
  async requestFriend(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: FriendRequestDto,
  ) {
    return { friendship: await this.social.sendFriendRequest(user.userId, dto.addresseeUserId) };
  }

  @Post('friends/:id/respond')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Accept or decline an incoming friend request' })
  async respondFriend(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @Body() dto: RespondFriendDto,
  ) {
    return { friendship: await this.social.respondToFriendRequest(user.userId, id, dto.action) };
  }

  @Delete('friends/:id')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Remove a friend or cancel a request' })
  async removeFriend(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
  ) {
    await this.social.removeFriend(user.userId, id);
    return { removed: true };
  }

  @Post('users/block')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Block another player' })
  async blockUser(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: BlockUserDto,
  ) {
    return this.social.blockUser(user.userId, dto.blockedUserId);
  }

  @Post('reports')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Report a player for moderation review' })
  async reportPlayer(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: ReportPlayerDto,
  ) {
    return this.social.reportPlayer(user.userId, dto.reportedUserId, dto.reason, dto.details);
  }

  @Get('achievements')
  @UseGuards(OptionalSessionAuthGuard)
  @ApiOperation({ summary: 'List all achievements (includes unlocked status when signed in)' })
  async listAchievements(@CurrentUser() user?: AuthenticatedUserContext) {
    return { achievements: await this.social.listAchievements(user?.userId) };
  }

  @Get('matches/me')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List recent online match history for the signed-in player' })
  async listMyMatches(@CurrentUser() user: AuthenticatedUserContext) {
    return { matches: await this.social.listMyMatchHistory(user.userId) };
  }

  @Get('progress')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fetch synced 270-level campaign progress from PostgreSQL' })
  async listProgress(@CurrentUser() user: AuthenticatedUserContext) {
    return { progress: await this.social.listLevelProgress(user.userId) };
  }

  @Put('progress/:gameSlug')
  @UseGuards(SessionAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Merge and persist 270-level campaign progress to PostgreSQL' })
  async syncProgress(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('gameSlug') gameSlug: string,
    @Body() dto: SyncLevelProgressDto,
  ) {
    return {
      progress: await this.social.upsertLevelProgress(
        user.userId,
        gameSlug,
        dto.unlockedLevel,
        dto.lastLevel,
        dto.completedLevels,
      ),
    };
  }
}
