import { io, type Socket } from 'socket.io-client';
import { SOCKET_URL, getStoredSessionToken } from './api';

let socketInstance: Socket | null = null;

export function connectSocket(): Socket | null {
  const token = getStoredSessionToken();
  if (!token) return null;

  if (socketInstance && socketInstance.connected) {
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.disconnect();
  }

  socketInstance = io(SOCKET_URL || undefined, {
    path: '/socket.io',
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1200,
    transports: ['websocket', 'polling'],
  });

  return socketInstance;
}

export function disconnectSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
