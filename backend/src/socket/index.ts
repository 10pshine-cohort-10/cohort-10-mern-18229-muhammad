import http from 'http';
import { Server, Socket } from 'socket.io';
import { config } from '../config/env';
import { NoteDto } from '../models/Note';
import { AuthTokenPayload, verifyToken } from '../utils/jwt';
import { logger } from '../utils/logger';

export interface ServerToClientEvents {
  'note:created': (note: NoteDto) => void;
  'note:updated': (note: NoteDto) => void;
  'note:deleted': (payload: { id: number }) => void;
  'notes:imported': (payload: { count: number }) => void;
}

interface SocketData {
  user: AuthTokenPayload;
}

type AppServer = Server<Record<string, never>, ServerToClientEvents, Record<string, never>, SocketData>;
type AppSocket = Socket<Record<string, never>, ServerToClientEvents, Record<string, never>, SocketData>;

let io: AppServer | null = null;

const roomFor = (userId: number): string => `user:${userId}`;

/**
 * Attaches Socket.IO to the HTTP server. Clients authenticate with their JWT
 * (`auth: { token }`) and join a private room, so each user only receives
 * real-time updates for their own notes (e.g. from another tab or device).
 */
export const initSocket = (server: http.Server): AppServer => {
  io = new Server(server, { cors: { origin: config.clientUrl, credentials: true } });

  io.use((socket: AppSocket, next) => {
    try {
      const token: unknown = socket.handshake.auth?.token;
      if (typeof token !== 'string' || token.length === 0) {
        next(new Error('Authentication token missing'));
        return;
      }
      socket.data.user = verifyToken(token);
      next();
    } catch (error) {
      next(error instanceof Error ? error : new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: AppSocket) => {
    const { userId } = socket.data.user;
    void socket.join(roomFor(userId));
    logger.debug({ userId, socketId: socket.id }, 'Socket connected');
    socket.on('disconnect', (reason: string) => {
      logger.debug({ userId, socketId: socket.id, reason }, 'Socket disconnected');
    });
  });

  return io;
};

/** Emits an event to every connected client of a user. No-op if sockets are off. */
export const emitToUser = <E extends keyof ServerToClientEvents>(
  userId: number,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void => {
  if (!io) {
    return;
  }
  io.to(roomFor(userId)).emit(event, ...args);
};

export const closeSocket = async (): Promise<void> => {
  if (io) {
    await io.close();
    io = null;
  }
};
