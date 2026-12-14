import type { Server as HttpServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import {
  ActiveSession,
  PublicSyncState,
  WsClientMessage,
  WsServerMessage,
} from '@pixel-focus/shared';
import { AuthConfig, extractWsToken, isAuthorizedToken } from './auth.js';

interface ClientSession {
  ws: WebSocket;
  authenticated: boolean;
  authTimer: NodeJS.Timeout | null;
}

export class WsBroadcastHub {
  private readonly wss: WebSocketServer;
  private readonly clients = new Set<ClientSession>();
  private readonly authConfig: AuthConfig;

  constructor(server: HttpServer, authConfig: AuthConfig) {
    this.authConfig = authConfig;
    this.wss = new WebSocketServer({ server, path: '/ws' });
    this.wss.on('connection', (ws, req) => this.handleConnection(ws, req.url));
  }

  private handleConnection(ws: WebSocket, requestUrl: string | undefined): void {
    const queryToken = extractWsToken(requestUrl);
    const initiallyAuthorized = isAuthorizedToken(queryToken, this.authConfig);

    const client: ClientSession = {
      ws,
      authenticated: initiallyAuthorized,
      authTimer: null,
    };

    if (queryToken && !initiallyAuthorized) {
      this.sendMessage(ws, {
        type: 'auth:error',
        message: 'Неверный токен синхронизации.',
      });
      ws.close(4001, 'Unauthorized');
      return;
    }

    this.clients.add(client);

    if (initiallyAuthorized) {
      this.sendMessage(ws, { type: 'auth:ok' });
    } else {
      client.authTimer = setTimeout(() => {
        if (!client.authenticated && ws.readyState === WebSocket.OPEN) {
          this.sendMessage(ws, {
            type: 'auth:error',
            message: 'Истекло время ожидания авторизации WebSocket.',
          });
          ws.close(4001, 'Auth timeout');
        }
      }, 5000);
    }

    ws.on('message', (raw) => {
      let msg: WsClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as WsClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'auth') {
        if (isAuthorizedToken(msg.token, this.authConfig)) {
          client.authenticated = true;
          if (client.authTimer) {
            clearTimeout(client.authTimer);
            client.authTimer = null;
          }
          this.sendMessage(ws, { type: 'auth:ok' });
        } else {
          this.sendMessage(ws, {
            type: 'auth:error',
            message: 'Неверный токен синхронизации.',
          });
          ws.close(4001, 'Unauthorized');
        }
        return;
      }

      if (msg.type === 'ping') {
        this.sendMessage(ws, { type: 'pong', ts: msg.ts });
      }
    });

    ws.on('close', () => {
      if (client.authTimer) {
        clearTimeout(client.authTimer);
      }
      this.clients.delete(client);
    });
  }

  getConnectedClientCount(): number {
    let count = 0;
    for (const client of this.clients) {
      if (client.authenticated && client.ws.readyState === WebSocket.OPEN) {
        count += 1;
      }
    }
    return count;
  }

  broadcastStatePatch(state: PublicSyncState, appliedIds: string[]): void {
    this.broadcast({
      type: 'state:patch',
      state,
      appliedIds,
    });
  }

  broadcastSessionUpdated(activeSession: ActiveSession | null, updatedAt: string): void {
    this.broadcast({
      type: 'session:updated',
      activeSession,
      updatedAt,
    });
  }

  private broadcast(message: WsServerMessage): void {
    const serialized = JSON.stringify(message);
    for (const client of this.clients) {
      if (client.authenticated && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(serialized);
      }
    }
  }

  private sendMessage(ws: WebSocket, message: WsServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  close(): Promise<void> {
    for (const client of this.clients) {
      if (client.authTimer) {
        clearTimeout(client.authTimer);
      }
      client.ws.close();
    }
    this.clients.clear();
    return new Promise((resolve) => {
      this.wss.close(() => resolve());
    });
  }
}
