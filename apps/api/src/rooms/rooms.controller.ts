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
import { RoomsService } from './rooms.service';
import { MatchesService } from './matches.service';
import { CreateRoomDto, MatchmakeDto } from './rooms.dto';
import { SessionAuthGuard } from '../auth/auth.guards';
import { CurrentUser, type AuthenticatedUserContext } from '../auth/auth.decorators';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@ApiTags('rooms')
@Controller('rooms')
export class RoomsController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly matchesService: MatchesService,
    private readonly realtime: RealtimeGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List active public multiplayer rooms (guest accessible)' })
  async listPublicRooms(@Query('gameSlug') gameSlug?: string) {
    const rooms = await this.roomsService.listPublicRooms(gameSlug);
    return { rooms, onlinePlayers: this.realtime.getOnlineCount() };
  }

  @Post()
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Create a public or private room lobby' })
  async createRoom(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: CreateRoomDto,
  ) {
    const room = await this.roomsService.createRoom(user.userId, dto);
    return { room };
  }

  @Post('matchmake')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Public matchmaking: join an open room or create one' })
  async matchmake(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: MatchmakeDto,
  ) {
    const result = await this.roomsService.findOrCreatePublicMatch(
      user.userId,
      dto.gameSlug,
    );
    if (result.matched) {
      this.realtime.emitRoomUpdated(result.room);
    }
    return result;
  }

  @Get(':idOrCode')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Get room details and recent chat by UUID or 6-char code' })
  async getRoom(
    @Param('idOrCode') idOrCode: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    return this.roomsService.getRoomDetail(idOrCode, user.userId);
  }

  @Post(':idOrCode/join')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Join a room by UUID or invite code' })
  async joinRoom(
    @Param('idOrCode') idOrCode: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    const room = await this.roomsService.joinRoom(idOrCode, user.userId);
    this.realtime.emitRoomUpdated(room);
    return { room };
  }

  @Post(':idOrCode/leave')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Leave a room lobby' })
  async leaveRoom(
    @Param('idOrCode') idOrCode: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    const room = await this.roomsService.leaveRoom(idOrCode, user.userId);
    if (room) this.realtime.emitRoomUpdated(room);
    return { room };
  }

  @Post(':idOrCode/ready')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Toggle ready status inside a room lobby' })
  async toggleReady(
    @Param('idOrCode') idOrCode: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    const room = await this.roomsService.toggleReady(idOrCode, user.userId);
    this.realtime.emitRoomUpdated(room);
    return { room };
  }

  @Get(':idOrCode/match')
  @ApiBearerAuth()
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'Fetch the active or most recent match state for a room' })
  async getRoomMatch(
    @Param('idOrCode') idOrCode: string,
    @CurrentUser() user: AuthenticatedUserContext,
  ) {
    const room = await this.roomsService.findRoomOrNull(idOrCode);
    if (!room) return { match: null };
    return {
      match: await this.matchesService.getLatestMatchForRoom(room.id, user.userId),
    };
  }
}
