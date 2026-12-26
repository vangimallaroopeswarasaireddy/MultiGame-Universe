import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Inject, Logger, forwardRef } from '@nestjs/common';
import type { Server, Socket } from 'socket.io';
import type { GameRoomDto, OnlineMatchDto } from '@multigame/shared';
import { AuthService } from '../auth/auth.service';
import { RoomsService } from '../rooms/rooms.service';
import { MatchesService } from '../rooms/matches.service';

const RECONNECT_GRACE_MS = 60_000;

@WebSocketGateway({
  path: '/socket.io',
  cors: {
    origin: true,
    credentials: false,
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);
  private readonly onlineSockets = new Map<string, Set<string>>();
  private readonly disconnectTimers = new Map<string, ReturnType<typeof setTimeout>>();

  @WebSocketServer()
  server?: Server;

  constructor(
    private readonly authService: AuthService,
    @Inject(forwardRef(() => RoomsService))
    private readonly roomsService: RoomsService,
    @Inject(forwardRef(() => MatchesService))
    private readonly matchesService: MatchesService,
  ) {}

  getOnlineCount(): number {
    return this.onlineSockets.size;
  }

  emitRoomUpdated(room: GameRoomDto): void {
    this.server?.to(`room:${room.id}`).emit('room:updated', room);
  }

  /**
   * Projects match state individually per connected socket so hidden state
   * (e.g. Prism Cards hands, unrevealed Quiz answers) is never leaked.
   */
  emitMatchState(match: OnlineMatchDto): void {
    const roomChannel = `room:${match.roomId}`;
    const roomSockets = this.server?.sockets?.adapter?.rooms?.get(roomChannel);
    if (!roomSockets || !this.server) return;

    for (const socketId of roomSockets) {
      const sock = this.server.sockets.sockets.get(socketId);
      if (!sock) continue;
      const viewerId = sock.data['userId'] as string | undefined;
      if (!viewerId) continue;
      sock.emit('match:state', this.matchesService.sanitizeMatchForViewer(match, viewerId));
    }
  }

  async handleConnection(client: Socket): Promise<void> {
    const token =
      typeof client.handshake.auth?.['token'] === 'string'
        ? client.handshake.auth['token']
        : '';

    if (!token) {
      client.emit('room:error', {
        error: 'Authentication token required for real-time connection.',
      });
      client.disconnect(true);
      return;
    }

    try {
      const authUser = await this.authService.verifySessionToken(token);
      client.data['userId'] = authUser.userId;
      client.data['email'] = authUser.email;

      const pendingTimer = this.disconnectTimers.get(authUser.userId);
      if (pendingTimer) {
        clearTimeout(pendingTimer);
        this.disconnectTimers.delete(authUser.userId);
      }

      const userSet = this.onlineSockets.get(authUser.userId) ?? new Set<string>();
      userSet.add(client.id);
      this.onlineSockets.set(authUser.userId, userSet);

      this.server?.emit('player:presence_updated', {
        userId: authUser.userId,
        status: 'online',
        onlineCount: this.onlineSockets.size,
      });
    } catch {
      client.emit('room:error', { error: 'Invalid or expired session token.' });
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const userId = client.data['userId'] as string | undefined;
    if (!userId) return;

    const userSet = this.onlineSockets.get(userId);
    if (!userSet) return;
    userSet.delete(client.id);
    if (userSet.size > 0) return;

    // 60-second reconnect grace window before broadcasting offline status
    this.onlineSockets.delete(userId);
    this.server?.emit('player:presence_updated', {
      userId,
      status: 'reconnecting',
      graceSeconds: RECONNECT_GRACE_MS / 1000,
      onlineCount: this.onlineSockets.size,
    });

    const timer = setTimeout(() => {
      this.disconnectTimers.delete(userId);
      if (!this.onlineSockets.has(userId)) {
        this.server?.emit('player:presence_updated', {
          userId,
          status: 'offline',
          onlineCount: this.onlineSockets.size,
        });
      }
    }, RECONNECT_GRACE_MS);
    this.disconnectTimers.set(userId, timer);
  }

  @SubscribeMessage('room:join')
  async onRoomJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;

    const room = await this.roomsService.findRoomOrNull(payload.roomId);
    if (!room) {
      client.emit('room:error', { error: 'Room not found.' });
      return;
    }
    if (!room.players.some((p) => p.userId === userId)) {
      client.emit('room:error', {
        error: 'Join the room via the lobby endpoint before subscribing.',
      });
      return;
    }

    await client.join(`room:${room.id}`);
    client.emit('room:updated', room);
    client.to(`room:${room.id}`).emit('room:player_joined', {
      roomId: room.id,
      userId,
    });
  }

  @SubscribeMessage('room:leave')
  async onRoomLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;

    await client.leave(`room:${payload.roomId}`);
    client.to(`room:${payload.roomId}`).emit('room:player_left', {
      roomId: payload.roomId,
      userId,
    });
  }

  @SubscribeMessage('room:ready')
  async onRoomReady(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;

    try {
      const updated = await this.roomsService.toggleReady(payload.roomId, userId);
      this.emitRoomUpdated(updated);
    } catch (error) {
      this.logger.warn(`room:ready failed for ${userId}: ${String(error)}`);
      client.emit('room:error', { error: 'Unable to update ready state.' });
    }
  }

  @SubscribeMessage('chat:send')
  async onChatSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string; body?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;

    const trimmed = typeof payload.body === 'string' ? payload.body.trim() : '';
    if (trimmed.length < 1 || trimmed.length > 500) {
      client.emit('room:error', { error: 'Message must be 1–500 characters.' });
      return;
    }

    const room = await this.roomsService.findRoomOrNull(payload.roomId);
    if (!room || !room.players.some((p) => p.userId === userId)) {
      client.emit('room:error', { error: 'You are not a member of this room.' });
      return;
    }

    const saved = await this.roomsService.saveMessage(room.id, userId, trimmed);
    this.server?.to(`room:${room.id}`).emit('chat:received', saved);
  }

  @SubscribeMessage('match:sync')
  async onMatchSync(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;
    try {
      const match = await this.matchesService.getLatestMatchForRoom(payload.roomId, userId);
      if (match) client.emit('match:state', match);
    } catch {
      client.emit('room:error', { error: 'Unable to sync match state.' });
    }
  }

  @SubscribeMessage('match:start')
  async onMatchStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { roomId?: string },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || typeof payload.roomId !== 'string') return;
    try {
      const match = await this.matchesService.startMatch(payload.roomId, userId);
      this.emitMatchState(match);
      const updatedRoom = await this.roomsService.findRoomOrNull(payload.roomId);
      if (updatedRoom) this.emitRoomUpdated(updatedRoom);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to start match.';
      client.emit('room:error', { error: message });
    }
  }

  @SubscribeMessage('match:move')
  async onMatchMove(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      roomId?: string;
      matchId?: string;
      cellIndex?: number;
      action?: Record<string, unknown>;
      actionId?: string;
    },
  ): Promise<void> {
    const userId = client.data['userId'] as string | undefined;
    if (!userId || !payload?.roomId || !payload?.matchId) return;
    if (typeof payload.cellIndex !== 'number' && !payload.action) return;

    try {
      const outcome = await this.matchesService.submitMove({
        roomId: payload.roomId,
        matchId: payload.matchId,
        actorUserId: userId,
        cellIndex: payload.cellIndex,
        action: payload.action,
        actionId: typeof payload.actionId === 'string' ? payload.actionId : undefined,
      });
      if (!outcome.duplicate) {
        this.emitMatchState(outcome.match);
      }
      if (outcome.finished) {
        const updatedRoom = await this.roomsService.findRoomOrNull(payload.roomId);
        if (updatedRoom) this.emitRoomUpdated(updatedRoom);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid move.';
      client.emit('room:error', { error: message });
    }
  }
}
