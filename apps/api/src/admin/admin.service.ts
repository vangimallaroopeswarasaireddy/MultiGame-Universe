import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ReportStatus as PrismaReportStatus,
  RoomStatus as PrismaRoomStatus,
  UserRole as PrismaUserRole,
} from '@multigame/database';
import { QUIZ_QUESTION_BANK } from '@multigame/game-engines';
import { PrismaService } from '../prisma/prisma.service';
import {
  fromPrismaRole,
  mapGameToDto,
  toPrismaGameStatus,
} from '../common/mappers';
import type {
  AdminUpdateGameDto,
  AdminUpdateReportDto,
  AdminUpdateUserDto,
} from './admin.dto';

function toPrismaReportStatus(
  status: AdminUpdateReportDto['status'],
): PrismaReportStatus {
  if (status === 'reviewed') return PrismaReportStatus.REVIEWED;
  if (status === 'dismissed') return PrismaReportStatus.DISMISSED;
  if (status === 'actioned') return PrismaReportStatus.ACTIONED;
  return PrismaReportStatus.OPEN;
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      usersCount,
      gamesCount,
      activeRoomsCount,
      tournamentsCount,
      openReportsCount,
      users,
      logs,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.game.count(),
      this.prisma.gameRoom.count({
        where: { status: { not: PrismaRoomStatus.CLOSED } },
      }),
      this.prisma.tournament.count(),
      this.prisma.playerReport.count({
        where: { status: PrismaReportStatus.OPEN },
      }),
      this.prisma.user.findMany({
        take: 40,
        orderBy: { createdAt: 'desc' },
        include: { profile: { select: { displayName: true, username: true } } },
      }),
      this.prisma.auditLog.findMany({
        take: 60,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { email: true } } },
      }),
    ]);

    return {
      stats: {
        users: usersCount,
        games: gamesCount,
        activeRooms: activeRoomsCount,
        tournaments: tournamentsCount,
        openReports: openReportsCount,
      },
      users: users.map((u) => ({
        id: u.id,
        email: u.email,
        role: fromPrismaRole(u.role),
        isActive: u.isActive,
        displayName: u.profile?.displayName ?? null,
        username: u.profile?.username ?? null,
        createdAt: u.createdAt.toISOString(),
      })),
      auditLogs: logs.map((l) => ({
        id: l.id,
        actorEmail: l.actor?.email ?? null,
        action: l.action,
        targetType: l.targetType,
        targetId: l.targetId,
        metadata: (l.metadata ?? {}) as Record<string, unknown>,
        createdAt: l.createdAt.toISOString(),
      })),
    };
  }

  async updateGame(actorUserId: string, slug: string, dto: AdminUpdateGameDto) {
    const existing = await this.prisma.game.findUnique({ where: { slug } });
    if (!existing) throw new NotFoundException(`Game "${slug}" not found.`);

    const updated = await this.prisma.game.update({
      where: { slug },
      data: {
        ...(dto.status !== undefined ? { status: toPrismaGameStatus(dto.status) } : {}),
        ...(dto.isAvailable !== undefined ? { isAvailable: dto.isAvailable } : {}),
        ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
      },
      include: { modes: { orderBy: { code: 'asc' } } },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'game.updated',
        targetType: 'game',
        targetId: slug,
        metadata: dto as unknown as Record<string, string | boolean>,
      },
    });

    return mapGameToDto(updated);
  }

  async listReports(status?: string) {
    const filter =
      status && ['open', 'reviewed', 'dismissed', 'actioned'].includes(status)
        ? { status: toPrismaReportStatus(status as AdminUpdateReportDto['status']) }
        : undefined;

    const rows = await this.prisma.playerReport.findMany({
      where: filter,
      orderBy: { createdAt: 'desc' },
      take: 60,
      include: {
        reporter: {
          select: {
            email: true,
            profile: { select: { displayName: true, username: true } },
          },
        },
        reported: {
          select: {
            email: true,
            isActive: true,
            profile: { select: { displayName: true, username: true } },
          },
        },
      },
    });

    return rows.map((r) => ({
      id: r.id,
      reason: r.reason,
      details: r.details,
      status: r.status.toLowerCase() as 'open' | 'reviewed' | 'dismissed' | 'actioned',
      reporterName: r.reporter.profile?.displayName ?? r.reporter.email,
      reportedUserId: r.reportedUserId,
      reportedName: r.reported.profile?.displayName ?? r.reported.email,
      reportedIsActive: r.reported.isActive,
      createdAt: r.createdAt.toISOString(),
    }));
  }

  async updateReport(
    actorUserId: string,
    reportId: string,
    dto: AdminUpdateReportDto,
  ) {
    const existing = await this.prisma.playerReport.findUnique({
      where: { id: reportId },
    });
    if (!existing) throw new NotFoundException('Player report not found.');

    const updated = await this.prisma.playerReport.update({
      where: { id: reportId },
      data: { status: toPrismaReportStatus(dto.status) },
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'report.moderated',
        targetType: 'player_report',
        targetId: reportId,
        metadata: {
          previousStatus: existing.status.toLowerCase(),
          nextStatus: dto.status,
          note: (dto.note ?? '').trim(),
        },
      },
    });

    return {
      id: updated.id,
      status: updated.status.toLowerCase() as 'open' | 'reviewed' | 'dismissed' | 'actioned',
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async updateUser(
    actorUserId: string,
    targetUserId: string,
    dto: AdminUpdateUserDto,
  ) {
    if (actorUserId === targetUserId) {
      if (dto.isActive === false) {
        throw new BadRequestException('Administrators cannot suspend their own account.');
      }
      if (dto.role === 'player') {
        throw new BadRequestException('Administrators cannot demote their own role.');
      }
    }

    const existing = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      include: { profile: { select: { displayName: true, username: true } } },
    });
    if (!existing) throw new NotFoundException('User not found.');

    const updated = await this.prisma.user.update({
      where: { id: targetUserId },
      data: {
        ...(dto.role !== undefined
          ? { role: dto.role === 'admin' ? PrismaUserRole.ADMIN : PrismaUserRole.PLAYER }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
      include: { profile: { select: { displayName: true, username: true } } },
    });

    if (dto.isActive === false) {
      await this.prisma.session.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorUserId,
        action: 'user.updated',
        targetType: 'user',
        targetId: targetUserId,
        metadata: {
          role: dto.role ?? fromPrismaRole(existing.role),
          isActive: dto.isActive ?? existing.isActive,
        },
      },
    });

    return {
      id: updated.id,
      email: updated.email,
      role: fromPrismaRole(updated.role),
      isActive: updated.isActive,
      displayName: updated.profile?.displayName ?? null,
      username: updated.profile?.username ?? null,
      createdAt: updated.createdAt.toISOString(),
    };
  }

  getQuizBankSummary() {
    const byCategory: Record<string, number> = {};
    const byDifficulty: Record<string, number> = {};
    for (const q of QUIZ_QUESTION_BANK) {
      byCategory[q.category] = (byCategory[q.category] ?? 0) + 1;
      byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] ?? 0) + 1;
    }

    return {
      total: QUIZ_QUESTION_BANK.length,
      byCategory,
      byDifficulty,
      questions: QUIZ_QUESTION_BANK.map((q) => ({
        id: q.id,
        category: q.category,
        difficulty: q.difficulty,
        prompt: q.prompt,
        options: q.options,
        correctIndex: q.correctIndex,
      })),
    };
  }
}
