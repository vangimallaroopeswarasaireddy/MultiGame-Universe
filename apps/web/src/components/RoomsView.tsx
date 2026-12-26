import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy, Check, LogOut, Send, Plus, ArrowRight, Users, Link2, Play } from 'lucide-react';
import type {
  GameDto,
  GameRoomDto,
  OnlineMatchDto,
  PlayerProfileDto,
  RoomMessageDto,
} from '@multigame/shared';
import {
  isOnlineMultiplayerSupported,
  ONLINE_SUPPORTED_SLUGS,
  type TicTacToeState,
} from '@multigame/game-engines';
import { api } from '../lib/api';
import { connectSocket } from '../lib/socket';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  SurfaceCard,
} from './ui/DesignSystem';
import { TicTacToeBoard } from './TicTacToeBoard';
import { OnlineMatchBoard } from './OnlineMatchBoard';

function createActionId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

interface RoomsViewProps {
  games: GameDto[];
  user: PlayerProfileDto | null;
  guestMode?: boolean;
  guestName?: string;
  initialGameSlug?: string | null;
  initialJoinCode?: string | null;
  onClearJoinCode?: () => void;
  onRequireAuth: () => void;
  onBrowseGames?: () => void;
}

type ConnectionState = 'connected' | 'reconnecting' | 'offline';

export function RoomsView({
  games,
  user,
  guestMode = false,
  guestName = '',
  initialGameSlug,
  initialJoinCode,
  onClearJoinCode,
  onRequireAuth,
  onBrowseGames,
}: RoomsViewProps) {
  const [rooms, setRooms] = useState<GameRoomDto[]>([]);
  const [onlinePlayers, setOnlinePlayers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [joinCode, setJoinCode] = useState(initialJoinCode ?? '');
  const [gameSlug, setGameSlug] = useState(initialGameSlug ?? games[0]?.slug ?? 'tic-tac-toe');
  const [roomName, setRoomName] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(2);
  const [creating, setCreating] = useState(false);

  const [activeRoom, setActiveRoom] = useState<GameRoomDto | null>(null);
  const [activeMatch, setActiveMatch] = useState<OnlineMatchDto | null>(null);
  const [messages, setMessages] = useState<RoomMessageDto[]>([]);
  const [draftMessage, setDraftMessage] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [connectionState, setConnectionState] = useState<ConnectionState>('offline');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialGameSlug) {
      setGameSlug(initialGameSlug);
      const found = games.find((g) => g.slug === initialGameSlug);
      if (found) setMaxPlayers(Math.max(2, found.minPlayers));
    }
  }, [initialGameSlug, games]);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode.toUpperCase());
      onClearJoinCode?.();
    }
  }, [initialJoinCode, onClearJoinCode]);

  const loadRooms = useCallback(async () => {
    try {
      setError(null);
      const data = await api.getRooms();
      setRooms(data.rooms);
      setOnlinePlayers(data.onlinePlayers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load rooms.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRooms();
  }, [loadRooms]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeRoomId = activeRoom?.id ?? null;
  const userId = user?.id ?? null;

  useEffect(() => {
    if (!activeRoomId || !userId) {
      setConnectionState('offline');
      return;
    }

    const socket = connectSocket();
    if (!socket) {
      setConnectionState('offline');
      return;
    }

    setConnectionState('reconnecting');

    const onConnect = () => {
      setConnectionState('connected');
      socket.emit('room:join', { roomId: activeRoomId });
      socket.emit('match:sync', { roomId: activeRoomId });
    };
    const onDisconnect = () => setConnectionState('offline');
    const onReconnectAttempt = () => setConnectionState('reconnecting');
    const onRoomUpdated = (updated: GameRoomDto) => {
      if (updated.id === activeRoomId) setActiveRoom(updated);
    };
    const onMatchState = (match: OnlineMatchDto) => {
      if (match.roomId === activeRoomId) setActiveMatch(match);
    };
    const onChatReceived = (msg: RoomMessageDto) => {
      if (msg.roomId !== activeRoomId) return;
      setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
    };
    const onRoomError = (payload: { error?: string }) => {
      if (payload?.error) setError(payload.error);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.io.on('reconnect_attempt', onReconnectAttempt);
    socket.on('room:updated', onRoomUpdated);
    socket.on('match:state', onMatchState);
    socket.on('chat:received', onChatReceived);
    socket.on('room:error', onRoomError);

    if (socket.connected) onConnect();

    return () => {
      socket.emit('room:leave', { roomId: activeRoomId });
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.io.off('reconnect_attempt', onReconnectAttempt);
      socket.off('room:updated', onRoomUpdated);
      socket.off('match:state', onMatchState);
      socket.off('chat:received', onChatReceived);
      socket.off('room:error', onRoomError);
    };
  }, [activeRoomId, userId]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    const selected = games.find((g) => g.slug === gameSlug);
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      const room = await api.createRoom({
        gameSlug,
        name: roomName.trim() || `${selected?.name ?? 'Game'} Lobby`,
        modeCode: isPrivate
          ? 'private_room'
          : (selected?.modes.find((m) => m.isOnline)?.code ?? 'private_room'),
        isPrivate,
        maxPlayers,
      });
      setRoomName('');
      const detail = await api.getRoom(room.id);
      setActiveRoom(detail.room);
      setActiveMatch(null);
      setMessages(detail.messages);
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create room.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoin = async (idOrCode: string) => {
    if (!user) {
      onRequireAuth();
      return;
    }
    const trimmed = idOrCode.trim();
    if (!trimmed) return;
    setError(null);
    setNotice(null);
    try {
      await api.joinRoom(trimmed);
      const detail = await api.getRoom(trimmed);
      const existingMatch = await api.getRoomMatch(detail.room.id).catch(() => null);
      setActiveRoom(detail.room);
      setActiveMatch(existingMatch);
      setMessages(detail.messages);
      setJoinCode('');
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to join room.');
    }
  };

  const handleConfirmLeave = async () => {
    setLeaveConfirmOpen(false);
    if (!activeRoom) return;
    setError(null);
    setNotice(null);
    try {
      await api.leaveRoom(activeRoom.id);
      setActiveRoom(null);
      setActiveMatch(null);
      setMessages([]);
      await loadRooms();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to leave room.');
    }
  };

  const handleToggleReady = async () => {
    if (!activeRoom) return;
    try {
      const updated = await api.toggleRoomReady(activeRoom.id);
      setActiveRoom(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update ready state.');
    }
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !draftMessage.trim()) return;
    const body = draftMessage.trim();
    const socket = connectSocket();
    if (socket && socket.connected) {
      setDraftMessage('');
      socket.emit('chat:send', { roomId: activeRoom.id, body });
    } else {
      setError('Socket connection is not active yet. Please retry in a moment.');
    }
  };

  const handleCopyCode = async () => {
    if (!activeRoom) return;
    await navigator.clipboard.writeText(activeRoom.code).catch(() => undefined);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCopyInvite = async () => {
    if (!activeRoom) return;
    const url = `${window.location.origin}/?room=${activeRoom.code}`;
    await navigator.clipboard.writeText(url).catch(() => undefined);
    setCopiedInvite(true);
    setNotice(`Invite link copied for room ${activeRoom.code}.`);
    setTimeout(() => setCopiedInvite(false), 1800);
  };

  if (activeRoom) {
    const me = activeRoom.players.find((p) => p.userId === user?.id);
    const activeGame = games.find((g) => g.slug === activeRoom.gameSlug);
    const isHost = activeRoom.hostUserId === user?.id;
    const connLabel =
      connectionState === 'connected'
        ? { text: 'Online', color: 'text-[#28C98A]', dot: 'bg-[#28C98A]' }
        : connectionState === 'reconnecting'
          ? { text: 'Reconnecting', color: 'text-[#36D9E8]', dot: 'bg-[#36D9E8]' }
          : { text: 'Offline', color: 'text-[#FF5C72]', dot: 'bg-[#FF5C72]' };

    const seats = Array.from({ length: activeRoom.maxPlayers }, (_, idx) => {
      return activeRoom.players.find((p) => p.seatIndex === idx) ?? null;
    });

    return (
      <section className="mg-page-enter mx-auto max-w-6xl space-y-6 px-6 py-10">
        <div className="flex flex-col gap-4 border-b border-white/8 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7BC]">
              <span className="text-[#36D9E8]">{activeRoom.gameName}</span>
              <span aria-hidden="true">·</span>
              <span>{activeRoom.isPrivate ? 'Private room' : 'Public lobby'}</span>
              <span aria-hidden="true">·</span>
              <span className={`inline-flex items-center gap-1.5 ${connLabel.color}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${connLabel.dot}`} aria-hidden="true" />
                {connLabel.text}
              </span>
            </div>
            <h1 className="mt-1 font-display text-2xl font-semibold text-[#F5F7FF] sm:text-3xl">
              {activeRoom.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" onClick={handleCopyCode} className="font-mono">
              <span>{activeRoom.code}</span>
              {copiedCode ? (
                <Check className="h-3.5 w-3.5 text-[#28C98A]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#9AA7BC]" aria-hidden="true" />
              )}
            </Button>
            <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copiedInvite ? 'Copied link' : 'Invite friends'}</span>
            </Button>
            <Button
              variant={me?.isReady ? 'secondary' : 'primary'}
              size="sm"
              onClick={handleToggleReady}
              className={
                me?.isReady ? 'border-[#28C98A]/40 bg-[#28C98A]/15 text-[#28C98A]' : ''
              }
            >
              {me?.isReady ? 'Ready' : 'Mark ready'}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setLeaveConfirmOpen(true)}>
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Leave</span>
            </Button>
          </div>
        </div>

        {error && <ErrorBanner message={error} />}

      {!user && guestMode && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#36D9E8]/30 bg-[#36D9E8]/10 px-4 py-3 text-xs leading-relaxed text-[#D8E0F0] sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold text-[#36D9E8]">
              Guest mode active{guestName && guestName !== 'Guest' ? ` (${guestName})` : ''}
            </span>{' '}
            — all 14 games are playable locally or vs AI right now. Creating or joining online
            multiplayer rooms requires verified Google Sign-In.
          </p>
          {onBrowseGames && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onBrowseGames}
              className="shrink-0"
            >
              Browse 14 games
            </Button>
          )}
        </div>
      )}
        {notice && (
          <div className="rounded-xl border border-[#258BFF]/35 bg-[#258BFF]/10 px-4 py-3 text-sm text-[#D7E9FF]">
            {notice}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <SurfaceCard className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
                  Player slots
                </h2>
                <span className="font-mono text-xs text-[#9AA7BC] tabular-nums">
                  {activeRoom.playerCount} / {activeRoom.maxPlayers}
                </span>
              </div>

              <div className="space-y-2.5">
                {seats.map((player, seatIdx) =>
                  player ? (
                    <div
                      key={player.userId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-[#101626] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/12 bg-[#7657FF]/20 font-display text-sm font-semibold text-[#F5F7FF]">
                          {player.displayName.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#F5F7FF]">
                            {player.displayName}
                          </p>
                          <p className="text-xs text-[#9AA7BC]">
                            Seat {seatIdx + 1} · {player.role === 'host' ? 'Host' : 'Player'}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 text-xs font-medium ${
                          player.isReady ? 'text-[#28C98A]' : 'text-[#9AA7BC]'
                        }`}
                      >
                        {player.isReady ? 'Ready' : 'Waiting'}
                      </span>
                    </div>
                  ) : (
                    <div
                      key={`empty-${seatIdx}`}
                      className="flex items-center justify-between rounded-xl border border-dashed border-white/12 bg-[#101626]/50 px-4 py-3.5 text-xs text-[#9AA7BC]"
                    >
                      <span>Seat {seatIdx + 1}</span>
                      <span>Open for invite</span>
                    </div>
                  ),
                )}
              </div>

              {isHost && (
                <Button
                  variant={
                    isOnlineMultiplayerSupported(activeRoom.gameSlug) &&
                    activeRoom.players.length >= Math.max(2, activeGame?.minPlayers ?? 2) &&
                    activeRoom.players.every((p) => p.isReady)
                      ? 'primary'
                      : 'secondary'
                  }
                  className="mt-5 w-full"
                  onClick={() => {
                    if (!isOnlineMultiplayerSupported(activeRoom.gameSlug)) {
                      setNotice(
                        `${activeRoom.gameName} online engine is not enabled yet. Pre-game lobby & chat work live now.`,
                      );
                      return;
                    }
                    const socket = connectSocket();
                    if (!socket || !socket.connected) {
                      setError('Socket connection is not active yet. Please retry.');
                      return;
                    }
                    setError(null);
                    setNotice(null);
                    socket.emit('match:start', { roomId: activeRoom.id });
                  }}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isOnlineMultiplayerSupported(activeRoom.gameSlug)
                      ? activeMatch?.status === 'finished'
                        ? 'Start rematch'
                        : `Start ${activeRoom.gameName} match`
                      : `Online engine coming soon`}
                  </span>
                </Button>
              )}
            </SurfaceCard>
          </div>

          {activeMatch && activeMatch.gameSlug === 'tic-tac-toe' && (
            <SurfaceCard className="p-6 lg:col-span-12">
              {(() => {
                const ttt = activeMatch.state as TicTacToeState;
                const mySeat = ttt.players.find((p) => p.playerId === user?.id);
                const isMyTurn =
                  activeMatch.status === 'active' &&
                  mySeat !== undefined &&
                  mySeat.mark === ttt.currentMark;
                const currentP = ttt.players.find((p) => p.mark === ttt.currentMark);
                const winnerP = ttt.players.find((p) => p.mark === ttt.winnerMark);
                const statusText =
                  ttt.phase === 'finished'
                    ? ttt.isDraw
                      ? 'Match ended in a draw — ratings and XP updated'
                      : `${winnerP?.displayName ?? ttt.winnerMark} (${ttt.winnerMark}) wins — ratings and XP updated!`
                    : isMyTurn
                      ? `Your turn (${mySeat.mark})`
                      : `Waiting for ${currentP?.displayName ?? ttt.currentMark} (${ttt.currentMark})...`;

                return (
                  <TicTacToeBoard
                    state={ttt}
                    interactive={isMyTurn}
                    statusText={statusText}
                    subText="Server-authoritative online 1v1 match (persisted in PostgreSQL)."
                    onCellClick={(cellIndex) => {
                      const socket = connectSocket();
                      if (!socket || !socket.connected) {
                        setError('Socket connection lost — reconnecting...');
                        return;
                      }
                      socket.emit('match:move', {
                        roomId: activeRoom.id,
                        matchId: activeMatch.matchId,
                        cellIndex,
                        actionId: createActionId(),
                      });
                    }}
                    onRematch={
                      isHost && ttt.phase === 'finished'
                        ? () => {
                            const socket = connectSocket();
                            socket?.emit('match:start', { roomId: activeRoom.id });
                          }
                        : undefined
                    }
                    rematchLabel="Start rematch"
                  />
                );
              })()}
            </SurfaceCard>
          )}

          {activeMatch &&
            user &&
            activeMatch.gameSlug !== 'tic-tac-toe' &&
            isOnlineMultiplayerSupported(activeMatch.gameSlug) && (
              <SurfaceCard className="p-6 lg:col-span-12">
                <OnlineMatchBoard
                  match={activeMatch}
                  userId={user.id}
                  isHost={isHost}
                  onAction={(action) => {
                    const socket = connectSocket();
                    if (!socket || !socket.connected) {
                      setError('Socket connection lost — reconnecting...');
                      return;
                    }
                    socket.emit('match:move', {
                      roomId: activeRoom.id,
                      matchId: activeMatch.matchId,
                      action,
                      actionId: createActionId(),
                    });
                  }}
                  onRematch={() => {
                    const socket = connectSocket();
                    socket?.emit('match:start', { roomId: activeRoom.id });
                  }}
                />
              </SurfaceCard>
            )}

          <SurfaceCard className="flex h-[480px] flex-col lg:col-span-7">
            <div className="flex items-center justify-between border-b border-white/8 px-5 py-4">
              <h2 className="font-display text-base font-semibold text-[#F5F7FF]">Room chat</h2>
              <span className="font-mono text-xs text-[#9AA7BC] tabular-nums">
                {messages.length} messages
              </span>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
              {messages.length === 0 ? (
                <p className="text-sm text-[#9AA7BC]">
                  No messages yet. Share a greeting before the match module ships.
                </p>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-medium text-[#36D9E8]">{m.senderName}</span>
                      <span className="font-mono text-[11px] text-[#9AA7BC]/70 tabular-nums">
                        {new Date(m.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-[#F5F7FF]">{m.body}</p>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-2 border-t border-white/8 p-4"
            >
              <input
                type="text"
                value={draftMessage}
                onChange={(e) => setDraftMessage(e.target.value)}
                placeholder="Write a message..."
                maxLength={500}
                className="h-10 flex-1 rounded-lg border border-white/12 bg-[#080B14] px-3.5 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none"
              />
              <Button type="submit" disabled={!draftMessage.trim()} aria-label="Send message">
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Send</span>
              </Button>
            </form>
          </SurfaceCard>
        </div>

        <ConfirmDialog
          open={leaveConfirmOpen}
          title="Leave room lobby?"
          description="You will be removed from this player seat. If you are the host, ownership transfers or closes the room."
          confirmLabel="Leave room"
          cancelLabel="Stay"
          onConfirm={handleConfirmLeave}
          onCancel={() => setLeaveConfirmOpen(false)}
        />
      </section>
    );
  }

  return (
    <section className="mg-page-enter mx-auto max-w-6xl space-y-10 px-6 py-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F5F7FF]">
            Multiplayer lobby
          </h1>
          <p className="mt-1.5 text-sm text-[#9AA7BC]">
            Create public or private rooms, share invite links, and chat in real time over
            Socket.IO backed by PostgreSQL.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-[#9AA7BC] tabular-nums">
          <Users className="h-4 w-4 text-[#36D9E8]" aria-hidden="true" />
          <span>{onlinePlayers} connected now</span>
        </div>
      </div>

      {error && <ErrorBanner message={error} />}

      {!user && guestMode && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#36D9E8]/30 bg-[#36D9E8]/10 px-4 py-3 text-xs leading-relaxed text-[#D8E0F0] sm:flex-row sm:items-center sm:justify-between">
          <p>
            <span className="font-semibold text-[#36D9E8]">
              Guest mode active{guestName && guestName !== 'Guest' ? ` (${guestName})` : ''}
            </span>{' '}
            — all 14 games are playable locally or vs AI right now. Creating or joining online
            multiplayer rooms requires verified Google Sign-In.
          </p>
          {onBrowseGames && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onBrowseGames}
              className="shrink-0"
            >
              Browse 14 games
            </Button>
          )}
        </div>
      )}

      <SurfaceCard className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
              Quick match (public matchmaking)
            </h2>
            <p className="text-xs text-[#9AA7BC]">
              Joins an open public room automatically or opens a fresh lobby for one of{' '}
              {ONLINE_SUPPORTED_SLUGS.length} online-authoritative games.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {ONLINE_SUPPORTED_SLUGS.map((slug) => {
              const fallbackLabel = slug
                .split('-')
                .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
                .join(' ');
              const label = games.find((g) => g.slug === slug)?.name ?? fallbackLabel;
              return (
                <Button
                  key={slug}
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    if (!user) {
                      onRequireAuth();
                      return;
                    }
                    setError(null);
                    try {
                      const res = await api.matchmake(slug);
                      const detail = await api.getRoom(res.room.id);
                      setActiveRoom(detail.room);
                      setMessages(detail.messages);
                      const latest = await api.getRoomMatch(res.room.id).catch(() => null);
                      setActiveMatch(latest);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Matchmaking failed.');
                    }
                  }}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        </div>
      </SurfaceCard>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <SurfaceCard className="p-6">
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Create a room</h2>

              <div className="space-y-1.5">
                <label htmlFor="room-game" className="block text-xs font-medium text-[#9AA7BC]">
                  Game
                </label>
                <select
                  id="room-game"
                  value={gameSlug}
                  onChange={(e) => {
                    setGameSlug(e.target.value);
                    const found = games.find((g) => g.slug === e.target.value);
                    if (found) setMaxPlayers(Math.max(2, found.maxPlayers));
                  }}
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] focus:border-[#7657FF] focus:outline-none"
                >
                  {games.map((g) => (
                    <option key={g.id} value={g.slug}>
                      {g.name} ({g.milestone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="room-name" className="block text-xs font-medium text-[#9AA7BC]">
                  Lobby name
                </label>
                <input
                  id="room-name"
                  type="text"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  maxLength={60}
                  placeholder="Evening casual lobby"
                  className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 text-sm text-[#F5F7FF] placeholder-[#9AA7BC]/60 focus:border-[#7657FF] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="room-seats" className="block text-xs font-medium text-[#9AA7BC]">
                    Max seats
                  </label>
                  <input
                    id="room-seats"
                    type="number"
                    min={2}
                    max={8}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(Number(e.target.value) || 2)}
                    className="h-10 w-full rounded-lg border border-white/12 bg-[#080B14] px-3 font-mono text-sm text-[#F5F7FF] tabular-nums focus:border-[#7657FF] focus:outline-none"
                  />
                </div>

                <div className="flex items-end">
                  <label className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg border border-white/12 bg-[#080B14] px-3 text-xs text-[#F5F7FF]">
                    <input
                      type="checkbox"
                      checked={isPrivate}
                      onChange={(e) => setIsPrivate(e.target.checked)}
                      className="h-4 w-4 accent-[#7657FF]"
                    />
                    <span>Private room</span>
                  </label>
                </div>
              </div>

              <Button type="submit" disabled={creating} className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>
                  {user ? (creating ? 'Creating...' : 'Create room') : 'Sign in to create room'}
                </span>
              </Button>
            </form>
          </SurfaceCard>

          <SurfaceCard className="p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleJoin(joinCode);
              }}
              className="space-y-3"
            >
              <h2 className="font-display text-base font-semibold text-[#F5F7FF]">
                Join by room code
              </h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  placeholder="ABC123"
                  className="h-10 flex-1 rounded-lg border border-white/12 bg-[#080B14] px-3 font-mono text-sm tracking-widest text-[#F5F7FF] uppercase placeholder-[#9AA7BC]/50 focus:border-[#7657FF] focus:outline-none"
                />
                <Button type="submit" variant="secondary" disabled={joinCode.trim().length < 4}>
                  Join
                </Button>
              </div>
            </form>
          </SurfaceCard>
        </div>

        <div className="lg:col-span-7">
          <SurfaceCard>
            <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
              <h2 className="font-display text-lg font-semibold text-[#F5F7FF]">Public lobbies</h2>
              <button
                type="button"
                onClick={loadRooms}
                className="text-xs font-medium text-[#9AA7BC] transition-colors hover:text-[#F5F7FF]"
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <div className="p-8 text-sm text-[#9AA7BC]">Loading active rooms...</div>
            ) : rooms.length === 0 ? (
              <EmptyState
                title="No open public rooms yet"
                description="Create a room on the left to open a real Socket.IO lobby with player seats, invite links, and room chat."
              />
            ) : (
              <div className="divide-y divide-white/8">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#9AA7BC]">
                        <span className="text-[#36D9E8]">{room.gameName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{room.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {room.playerCount}/{room.maxPlayers} players
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-medium text-[#F5F7FF]">
                        {room.name}
                      </p>
                      <p className="text-xs text-[#9AA7BC]">Hosted by {room.hostName}</p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => handleJoin(room.id)}>
                      <span>Enter lobby</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>
    </section>
  );
}
