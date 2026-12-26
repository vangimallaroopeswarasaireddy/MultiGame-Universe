import crypto from 'node:crypto';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RoomStatus as PrismaRoomStatus } from '@multigame/database';
import { isUuid, type GameRoomDto, type RoomMessageDto } from '@multigame/shared';
import { PrismaService } from '../prisma/prisma.service';
import { fromPrismaRoomStatus } from '../common/mappers';
import type { CreateRoomDto } from './rooms.dto';

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[bytes[i] % alphabet.length];
  }
  return code;
}

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly roomInclude = {
    game: { select: { slug: true, name: true } },
    host: { select: { profile: { select: { displayName: true } } } },
    players: {
      orderBy: { seatIndex: 'asc' as const },
      include: {
        user: {
          select: {
            profile: {
              select: { username: true, displayName: true, avatarUrl: true },
            },
          },
        },
      },
    },
  };

  private mapRoom(room: {
    id: string;
    code: string;
    gameId: string;
    hostUserId: string;
    name: string;
    modeCode: string;
    isPrivate: boolean;
    status: PrismaRoomStatus;
    maxPlayers: number;
    createdAt: Date;
    updatedAt: Date;
    game: { slug: string; name: string };
    host: { profile: { displayName: string } | null };
    players: Array<{
      userId: string;
      seatIndex: number;
      isReady: boolean;
      role: string;
      joinedAt: Date;
      user: {
        profile: {
          username: string;
          displayName: string;
          avatarUrl: string | null;
        } | null;
      };
    }>;
  }): GameRoomDto {
    return {
      id: room.id,
      code: room.code,
      gameId: room.gameId,
      gameSlug: room.game.slug,
      gameName: room.game.name,
      hostUserId: room.hostUserId,
      hostName: room.host.profile?.displayName ?? 'Host',
      name: room.name,
      modeCode: room.modeCode,
      isPrivate: room.isPrivate,
      status: fromPrismaRoomStatus(room.status),
      maxPlayers: room.maxPlayers,
      playerCount: room.players.length,
      players: room.players.map((p) => ({
        userId: p.userId,
        username: p.user.profile?.username ?? 'player',
        displayName: p.user.profile?.displayName ?? 'Player',
        avatarUrl: p.user.profile?.avatarUrl ?? null,
        seatIndex: p.seatIndex,
        isReady: p.isReady,
        role: p.role,
        joinedAt: p.joinedAt.toISOString(),
      })),
      createdAt: room.createdAt.toISOString(),
      updatedAt: room.updatedAt.toISOString(),
    };
  }

  async listPublicRooms(gameSlug?: string): Promise<GameRoomDto[]> {
    const rooms = await this.prisma.gameRoom.findMany({
      where: {
        isPrivate: false,
        status: { not: PrismaRoomStatus.CLOSED },
        ...(gameSlug ? { game: { slug: gameSlug } } : {}),
      },
      include: this.roomInclude,
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    return rooms.map((r) => this.mapRoom(r));
  }

  async findRoomOrNull(idOrCode: string): Promise<GameRoomDto | null> {
    const room = await this.prisma.gameRoom.findFirst({
      where: isUuid(idOrCode)
        ? { id: idOrCode }
        : { code: idOrCode.trim().toUpperCase() },
      include: this.roomInclude,
    });
    return room ? this.mapRoom(room) : null;
  }

  async getRoomDetail(
    idOrCode: string,
    requesterUserId: string,
  ): Promise<{ room: GameRoomDto; messages: RoomMessageDto[] }> {
    const room = await this.findRoomOrNull(idOrCode);
    if (!room) throw new NotFoundException('Room not found.');

    const isMember = room.players.some((p) => p.userId === requesterUserId);
    if (
      room.isPrivate &&
      !isMember &&
      idOrCode.trim().toUpperCase() !== room.code
    ) {
      throw new ForbiddenException('Private room requires a valid invite code.');
    }

    const messages = await this.listMessages(room.id);
    return { room, messages };
  }

  async findOrCreatePublicMatch(
    userId: string,
    gameSlug: string,
  ): Promise<{ room: GameRoomDto; matched: boolean }> {
    const game = await this.prisma.game.findUnique({ where: { slug: gameSlug } });
    if (!game) {
      throw new NotFoundException('Selected game does not exist.');
    }

    const candidates = await this.prisma.gameRoom.findMany({
      where: {
        gameId: game.id,
        isPrivate: false,
        status: PrismaRoomStatus.WAITING,
      },
      include: this.roomInclude,
      orderBy: { createdAt: 'asc' },
      take: 15,
    });

    for (const candidate of candidates) {
      if (candidate.players.some((p) => p.userId === userId)) {
        return { room: this.mapRoom(candidate), matched: true };
      }
      if (candidate.players.length < candidate.maxPlayers) {
        const joined = await this.joinRoom(candidate.id, userId);
        return { room: joined, matched: true };
      }
    }

    const maxPlayers =
      game.slug === 'chess' ||
      game.slug === 'tic-tac-toe' ||
      game.slug === 'carrom' ||
      game.slug === 'pool'
        ? 2
        : Math.max(2, Math.min(game.maxPlayers, 4));

    const created = await this.createRoom(userId, {
      gameSlug: game.slug,
      name: `Quick ${game.name} Match`,
      modeCode: 'quick_match',
      isPrivate: false,
      maxPlayers,
    });
    return { room: created, matched: false };
  }

  async createRoom(hostUserId: string, dto: CreateRoomDto): Promise<GameRoomDto> {
    const game = await this.prisma.game.findUnique({
      where: { slug: dto.gameSlug },
    });
    if (!game) {
      throw new NotFoundException('Selected game does not exist.');
    }

    const clampedMax = Math.max(
      2,
      Math.min(game.maxPlayers > 1 ? game.maxPlayers : 2, dto.maxPlayers ?? 2),
    );
    const code = generateRoomCode();

    const created = await this.prisma.gameRoom.create({
      data: {
        code,
        gameId: game.id,
        hostUserId,
        name: dto.name.trim() || `${game.name} Lobby`,
        modeCode: dto.modeCode ?? 'private_room',
        isPrivate: dto.isPrivate ?? false,
        status: PrismaRoomStatus.WAITING,
        maxPlayers: clampedMax,
        players: {
          create: {
            userId: hostUserId,
            seatIndex: 0,
            isReady: true,
            role: 'host',
          },
        },
      },
      include: this.roomInclude,
    });

    await this.prisma.auditLog.create({
      data: {
        actorUserId: hostUserId,
        action: 'room.created',
        targetType: 'game_room',
        targetId: created.id,
        metadata: { gameSlug: game.slug, code: created.code, isPrivate: created.isPrivate },
      },
    });

    return this.mapRoom(created);
  }

  async joinRoom(idOrCode: string, userId: string): Promise<GameRoomDto> {
    const existing = await this.findRoomOrNull(idOrCode);
    if (!existing) throw new NotFoundException('Room not found.');
    if (existing.status === 'closed') {
      throw new ConflictException('This room has closed.');
    }
    if (existing.players.some((p) => p.userId === userId)) {
      return existing;
    }
    if (existing.playerCount >= existing.maxPlayers) {
      throw new ConflictException('This room is full.');
    }

    const usedSeats = new Set(existing.players.map((p) => p.seatIndex));
    let nextSeat = 0;
    while (usedSeats.has(nextSeat)) nextSeat += 1;

    await this.prisma.roomPlayer.upsert({
      where: {
        roomId_userId: { roomId: existing.id, userId },
      },
      create: {
        roomId: existing.id,
        userId,
        seatIndex: nextSeat,
        isReady: false,
        role: 'player',
      },
      update: {},
    });

    const updated = await this.findRoomOrNull(existing.id);
    if (!updated) throw new NotFoundException('Room not found.');
    return updated;
  }

  async leaveRoom(idOrCode: string, userId: string): Promise<GameRoomDto | null> {
    const existing = await this.findRoomOrNull(idOrCode);
    if (!existing) return null;

    await this.prisma.roomPlayer.deleteMany({
      where: { roomId: existing.id, userId },
    });

    const remaining = await this.prisma.roomPlayer.findMany({
      where: { roomId: existing.id },
      orderBy: { joinedAt: 'asc' },
    });

    if (remaining.length === 0) {
      await this.prisma.gameRoom.update({
        where: { id: existing.id },
        data: { status: PrismaRoomStatus.CLOSED },
      });
    } else if (existing.hostUserId === userId) {
      const nextHost = remaining[0];
      await this.prisma.gameRoom.update({
        where: { id: existing.id },
        data: { hostUserId: nextHost.userId },
      });
      await this.prisma.roomPlayer.update({
        where: { id: nextHost.id },
        data: { role: 'host' },
      });
    }

    return this.findRoomOrNull(existing.id);
  }

  async toggleReady(idOrCode: string, userId: string): Promise<GameRoomDto> {
    const existing = await this.findRoomOrNull(idOrCode);
    if (!existing) throw new NotFoundException('Room not found.');
    const member = existing.players.find((p) => p.userId === userId);
    if (!member) throw new NotFoundException('Room membership not found.');

    await this.prisma.roomPlayer.update({
      where: { roomId_userId: { roomId: existing.id, userId } },
      data: { isReady: !member.isReady },
    });

    const updated = await this.findRoomOrNull(existing.id);
    if (!updated) throw new NotFoundException('Room not found.');
    return updated;
  }

  async listMessages(roomId: string): Promise<RoomMessageDto[]> {
    const rows = await this.prisma.roomMessage.findMany({
      where: { roomId },
      orderBy: { createdAt: 'asc' },
      take: 100,
      include: {
        sender: { select: { profile: { select: { displayName: true } } } },
      },
    });
    return rows.map((m) => ({
      id: m.id,
      roomId: m.roomId,
      senderUserId: m.senderUserId,
      senderName: m.sender.profile?.displayName ?? 'Player',
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    }));
  }

  async saveMessage(
    roomId: string,
    senderUserId: string,
    body: string,
  ): Promise<RoomMessageDto> {
    const created = await this.prisma.roomMessage.create({
      data: {
        roomId,
        senderUserId,
        body: body.trim().slice(0, 500),
      },
      include: {
        sender: { select: { profile: { select: { displayName: true } } } },
      },
    });
    return {
      id: created.id,
      roomId: created.roomId,
      senderUserId: created.senderUserId,
      senderName: created.sender.profile?.displayName ?? 'Player',
      body: created.body,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
