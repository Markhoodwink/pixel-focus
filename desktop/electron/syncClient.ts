import { WebSocket } from 'ws';
import {
  PublicSyncState,
  SyncConnectionStatus,
  WsServerMessage,
} from '@pixel-focus/shared';
import { LocalDesktopStore } from './localStore.js';

export interface SyncStatusInfo {
  status: SyncConnectionStatus;
  error: string | null;
}

export class DesktopSyncClient {
  private readonly store: LocalDesktopStore;
  private readonly onStateChanged: () => void;
  private readonly onStatusChanged: (info: SyncStatusInfo) => void;

  private ws: WebSocket | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private pingTimer: NodeJS.Timeout | null = null;
  private reconnectAttempt = 0;
  private syncing = false;
  private stopped = false;
  private statusInfo: SyncStatusInfo = { status: 'disconnected', error: null };

  constructor(
    store: LocalDesktopStore,
    onStateChanged: () => void,
    onStatusChanged: (info: SyncStatusInfo) => void,
  ) {
    this.store = store;
    this.onStateChanged = onStateChanged;
    this.onStatusChanged = onStatusChanged;
  }

  getStatus(): SyncStatusInfo {
    return { ...this.statusInfo };
  }

  start(): void {
    this.stopped = false;
    void this.reconnectAndSync();
  }

  stop(): void {
    this.stopped = true;
    this.clearTimers();
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.setStatus('disconnected', null);
  }

  async reconnectAndSync(): Promise<void> {
    if (this.stopped) return;
    this.clearTimers();
    if (this.ws) {
      this.ws.removeAllListeners();
      this.ws.close();
      this.ws = null;
    }
    this.reconnectAttempt = 0;
    await this.syncNow();
    this.connectWs();
  }

  async syncNow(): Promise<void> {
    if (this.stopped || this.syncing) {
      return;
    }

    const { serverUrl, syncToken } = this.store.getLocalConfig();
    const baseUrl = this.normalizeBaseUrl(serverUrl);
    if (!baseUrl) {
      this.setStatus('disconnected', 'Не указан адрес сервера синхронизации.');
      return;
    }

    this.syncing = true;
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (syncToken.trim()) {
        headers.Authorization = `Bearer ${syncToken.trim()}`;
      }

      const pending = this.store.getPendingMutations();
      if (pending.length > 0) {
        const postRes = await fetch(`${baseUrl}/api/sync/events`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ mutations: pending }),
        });

        if (postRes.status === 401) {
          this.setStatus('auth_error', 'Неверный токен синхронизации (401).');
          return;
        }
        if (!postRes.ok) {
          this.setStatus('error', `Ошибка сервера: HTTP ${postRes.status}`);
          return;
        }

        const payload = (await postRes.json()) as {
          state: PublicSyncState;
          appliedIds: string[];
        };
        this.store.reconcileRemoteState(
          payload.state,
          pending.map((m) => m.id),
        );
        this.onStateChanged();
      } else {
        const getRes = await fetch(`${baseUrl}/api/state`, { headers });
        if (getRes.status === 401) {
          this.setStatus('auth_error', 'Неверный токен синхронизации (401).');
          return;
        }
        if (!getRes.ok) {
          this.setStatus('error', `Ошибка сервера: HTTP ${getRes.status}`);
          return;
        }
        const remoteState = (await getRes.json()) as PublicSyncState;
        this.store.reconcileRemoteState(remoteState);
        this.onStateChanged();
      }

      if (this.ws?.readyState === WebSocket.OPEN) {
        this.setStatus('connected', null);
      }
    } catch {
      this.setStatus('error', 'Нет соединения с сервером — работаем офлайн.');
    } finally {
      this.syncing = false;
    }
  }

  private connectWs(): void {
    if (this.stopped) return;

    const { serverUrl, syncToken } = this.store.getLocalConfig();
    const wsUrl = this.buildWsUrl(serverUrl, syncToken);
    if (!wsUrl) {
      return;
    }

    this.setStatus('connecting', null);

    try {
      const ws = new WebSocket(wsUrl);
      this.ws = ws;

      ws.on('open', () => {
        if (this.ws !== ws) return;
        this.reconnectAttempt = 0;
        if (syncToken.trim()) {
          ws.send(JSON.stringify({ type: 'auth', token: syncToken.trim() }));
        }
        this.startPing(ws);
      });

      ws.on('message', (raw) => {
        if (this.ws !== ws) return;
        let msg: WsServerMessage;
        try {
          msg = JSON.parse(raw.toString()) as WsServerMessage;
        } catch {
          return;
        }

        if (msg.type === 'auth:ok') {
          this.setStatus('connected', null);
          void this.syncNow();
          return;
        }

        if (msg.type === 'auth:error') {
          this.setStatus('auth_error', msg.message || 'Ошибка авторизации WebSocket.');
          ws.close();
          return;
        }

        if (msg.type === 'state:patch') {
          this.store.reconcileRemoteState(msg.state, msg.appliedIds);
          this.onStateChanged();
          return;
        }

        if (msg.type === 'session:updated') {
          const current = this.store.getState();
          this.store.reconcileRemoteState({
            ...current,
            activeSession: msg.activeSession,
            updatedAt: msg.updatedAt,
          });
          this.onStateChanged();
        }
      });

      ws.on('close', () => {
        if (this.ws !== ws) return;
        this.ws = null;
        this.stopPing();
        if (this.statusInfo.status !== 'auth_error') {
          this.setStatus('disconnected', this.statusInfo.error);
          this.scheduleReconnect();
        }
      });

      ws.on('error', () => {
        if (this.ws !== ws) return;
        if (this.statusInfo.status !== 'auth_error') {
          this.setStatus('error', 'Соединение WebSocket прервано.');
        }
      });
    } catch {
      this.setStatus('error', 'Не удалось открыть WebSocket соединение.');
      this.scheduleReconnect();
    }
  }

  private startPing(ws: WebSocket): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping', ts: Date.now() }));
      }
    }, 25000);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer) {
      return;
    }
    const delayMs = Math.min(30000, 1500 * Math.pow(2, this.reconnectAttempt));
    this.reconnectAttempt += 1;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.stopped) {
        this.connectWs();
      }
    }, delayMs);
  }

  private clearTimers(): void {
    this.stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  private setStatus(status: SyncConnectionStatus, error: string | null): void {
    this.statusInfo = { status, error };
    this.onStatusChanged(this.getStatus());
  }

  private normalizeBaseUrl(rawUrl: string): string | null {
    const trimmed = rawUrl.trim().replace(/\/+$/, '');
    if (!trimmed) return null;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return null;
      }
      return parsed.toString().replace(/\/+$/, '');
    } catch {
      return null;
    }
  }

  private buildWsUrl(rawUrl: string, token: string): string | null {
    const base = this.normalizeBaseUrl(rawUrl);
    if (!base) return null;
    const parsed = new URL(base);
    parsed.protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    parsed.pathname = '/ws';
    if (token.trim()) {
      parsed.searchParams.set('token', token.trim());
    }
    return parsed.toString();
  }
}
