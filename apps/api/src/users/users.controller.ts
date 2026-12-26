import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './users.dto';
import { SessionAuthGuard } from '../auth/auth.guards';
import { CurrentUser, type AuthenticatedUserContext } from '../auth/auth.decorators';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(SessionAuthGuard)
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users/me')
  @ApiOperation({ summary: 'Get authenticated player profile' })
  async getMe(@CurrentUser() user: AuthenticatedUserContext) {
    return { user: await this.usersService.getProfileByUserId(user.userId) };
  }

  @Patch('users/me')
  @ApiOperation({ summary: 'Update profile fields and privacy preferences' })
  async updateMe(
    @CurrentUser() user: AuthenticatedUserContext,
    @Body() dto: UpdateProfileDto,
  ) {
    return { user: await this.usersService.updateProfile(user.userId, dto) };
  }

  @Get('notifications')
  @ApiOperation({ summary: 'List notifications for authenticated player' })
  async listNotifications(@CurrentUser() user: AuthenticatedUserContext) {
    return { notifications: await this.usersService.listNotifications(user.userId) };
  }

  @Post('notifications/:id/read')
  @ApiOperation({ summary: 'Mark a notification as read' })
  async markRead(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
  ) {
    return { updated: await this.usersService.markNotificationRead(user.userId, id) };
  }
}
