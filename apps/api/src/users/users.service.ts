import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { NotificationDto, PlayerProfileDto } from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';
import { mapUserToProfileDto } from '../common/mappers';
import type { UpdateProfileDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfileByUserId(userId: string): Promise<PlayerProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) {
      throw new NotFoundException('User account not found.');
    }
    return mapUserToProfileDto(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<PlayerProfileDto> {
    if (dto.username) {
      const normalized = dto.username.trim().toLowerCase();
      const conflict = await this.prisma.profile.findFirst({
        where: {
          username: normalized,
          NOT: { userId },
        },
      });
      if (conflict) {
        throw new ConflictException('That username is already taken.');
      }
    }

    await this.prisma.profile.update({
      where: { userId },
      data: {
        ...(dto.displayName !== undefined ? { displayName: dto.displayName.trim() } : {}),
        ...(dto.username !== undefined ? { username: dto.username.trim().toLowerCase() } : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() } : {}),
        ...(dto.privacySettings !== undefined
          ? {
              showPresence: dto.privacySettings.showPresence,
              allowInvites: dto.privacySettings.allowInvites,
              showMatchHistory: dto.privacySettings.showMatchHistory,
            }
          : {}),
      },
    });

    return this.getProfileByUserId(userId);
  }

  async listNotifications(userId: string): Promise<NotificationDto[]> {
    const items = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      payload: (n.payload ?? {}) as Record<string, unknown>,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    }));
  }

  async markNotificationRead(userId: string, id: string): Promise<boolean> {
    const res = await this.prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true },
    });
    return res.count > 0;
  }
}
