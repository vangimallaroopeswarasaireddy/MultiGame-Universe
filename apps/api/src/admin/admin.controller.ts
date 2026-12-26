import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole as PrismaUserRole } from '@multigame/database';
import { AdminService } from './admin.service';
import {
  AdminUpdateGameDto,
  AdminUpdateReportDto,
  AdminUpdateUserDto,
} from './admin.dto';
import { RolesGuard, SessionAuthGuard } from '../auth/auth.guards';
import {
  CurrentUser,
  Roles,
  type AuthenticatedUserContext,
} from '../auth/auth.decorators';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(SessionAuthGuard, RolesGuard)
@Roles(PrismaUserRole.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  @ApiOperation({ summary: 'Admin dashboard stats, recent accounts, and audit logs' })
  async getOverview() {
    return this.adminService.getOverview();
  }

  @Patch('games/:slug')
  @ApiOperation({ summary: 'Update game catalog status, visibility, or featured flag' })
  async updateGame(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('slug') slug: string,
    @Body() dto: AdminUpdateGameDto,
  ) {
    return { game: await this.adminService.updateGame(user.userId, slug, dto) };
  }

  @Get('reports')
  @ApiOperation({ summary: 'List player moderation reports' })
  async listReports(@Query('status') status?: string) {
    return { reports: await this.adminService.listReports(status) };
  }

  @Patch('reports/:id')
  @ApiOperation({ summary: 'Update moderation status of a player report' })
  async updateReport(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @Body() dto: AdminUpdateReportDto,
  ) {
    return { report: await this.adminService.updateReport(user.userId, id, dto) };
  }

  @Patch('users/:id')
  @ApiOperation({ summary: 'Suspend/reactivate a user or update role (audited)' })
  async updateUser(
    @CurrentUser() user: AuthenticatedUserContext,
    @Param('id') id: string,
    @Body() dto: AdminUpdateUserDto,
  ) {
    return { user: await this.adminService.updateUser(user.userId, id, dto) };
  }

  @Get('quiz-bank')
  @ApiOperation({ summary: 'Review built-in Quiz question bank and distribution' })
  getQuizBank() {
    return this.adminService.getQuizBankSummary();
  }
}
