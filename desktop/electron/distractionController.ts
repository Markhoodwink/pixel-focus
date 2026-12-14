import crypto from 'node:crypto';
import {
  computeActiveElapsedSec,
  DistractionAction,
  PublicSyncState,
  SyncMutation,
} from '@pixel-focus/shared';
import {
  ForegroundWindowInfo,
  isBrowserTabDistraction,
  isSelfWindow,
  matchDistractionRule,
  WindowBounds,
} from './distractionMatcher.js';
import type { DistractionAlert, DistractionResolveMode } from './ipcChannels.js';

export const TRANSITION_GUARD_MS = 400;

export interface WatcherLike {
  start: () => void;
  stop: () => void;
  minimizeWindow: (hwnd: number) => void;
  closeTab: (hwnd: number) => void;
  resetLastSignature?: () => void;
}

export interface OverlayHostLike {
  showOverlay: (target?: { bounds?: WindowBounds | null; isMaximized?: boolean }) => void;
  hideOverlay: () => void;
  destroyOverlay: () => void;
  getOwnWindowHwnds: () => number[];
}

export interface DistractionControllerDeps {
  watcher: WatcherLike;
  overlayHost: OverlayHostLike;
  ownPid: number;
  getClientId: () => string;
  enqueueMutation: (mutation: SyncMutation) => void;
  onAlertChanged: (alert: DistractionAlert | null) => void;
  onStateBroadcast: () => void;
  onSyncNow: () => void;
}

export class DistractionController {
  private activeAlert: DistractionAlert | null = null;
  private readonly snoozedUntilByRule = new Map<string, number>();
  private transitionGuard: {
    hwnd: number;
    windowTitle: string;
    untilMs: number;
  } | null = null;
  private readonly deps: DistractionControllerDeps;

  constructor(deps: DistractionControllerDeps) {
    this.deps = deps;
  }

  getActiveAlert(): DistractionAlert | null {
    return this.activeAlert;
  }

  syncRuntimeState(state: PublicSyncState): void {
    const active = state.activeSession;
    const shouldWatch =
      Boolean(active) &&
      active?.status === 'running' &&
      state.settings.antiDistractionEnabled;

    if (shouldWatch) {
      this.deps.watcher.start();
    } else {
      this.deps.watcher.stop();
      this.transitionGuard = null;
      if (!this.activeAlert?.isPreview) {
        if (this.activeAlert !== null) {
          this.activeAlert = null;
          this.deps.onAlertChanged(null);
        }
        this.deps.overlayHost.destroyOverlay();
      }
    }
  }

  triggerPreviewOverlay(state: PublicSyncState): void {
    const active = state.activeSession;
    this.activeAlert = {
      sessionId: active?.id ?? 'preview-session',
      modeName: active?.modeName ?? 'Проверка фокуса',
      ruleId: 'preview-rule',
      ruleLabel: 'Тестовая шторка',
      processName: 'PixelFocus',
      windowTitle: 'Так будет выглядеть блокировка Telegram, YouTube и других отвлечений.',
      hwnd: 0,
      bounds: null,
      isMaximized: true,
      snoozeMinutes: state.settings.snoozeMinutes,
      isPreview: true,
    };
    this.deps.onAlertChanged(this.activeAlert);
    this.deps.onStateBroadcast();
    this.deps.overlayHost.showOverlay({ bounds: null, isMaximized: true });
  }

  dismissPreviewOverlay(): void {
    this.transitionGuard = null;
    if (!this.activeAlert?.isPreview) {
      this.deps.overlayHost.destroyOverlay();
      return;
    }
    this.activeAlert = null;
    this.deps.overlayHost.destroyOverlay();
    this.deps.watcher.resetLastSignature?.();
    this.deps.onAlertChanged(null);
    this.deps.onStateBroadcast();
  }

  handleForegroundChange(
    info: ForegroundWindowInfo,
    state: PublicSyncState,
    nowMs = Date.now(),
  ): void {
    if (this.activeAlert?.isPreview) {
      return;
    }

    const active = state.activeSession;
    if (!active || active.status !== 'running' || !state.settings.antiDistractionEnabled) {
      return;
    }

    const selfContext = {
      ownPid: this.deps.ownPid,
      ownHwnds: this.deps.overlayHost.getOwnWindowHwnds(),
    };

    if (isSelfWindow(info, selfContext)) {
      return;
    }

    if (this.transitionGuard) {
      const sameWindow =
        info.hwnd === this.transitionGuard.hwnd &&
        info.windowTitle === this.transitionGuard.windowTitle;
      if (!sameWindow || nowMs >= this.transitionGuard.untilMs) {
        this.transitionGuard = null;
      } else {
        return;
      }
    }

    const matchedRule = matchDistractionRule(
      info,
      state.settings.distractionRules,
      this.snoozedUntilByRule,
      nowMs,
      selfContext,
    );

    if (!matchedRule) {
      if (this.activeAlert !== null) {
        this.activeAlert = null;
        this.deps.overlayHost.hideOverlay();
        this.deps.onAlertChanged(null);
        this.deps.onStateBroadcast();
      }
      return;
    }

    if (
      this.activeAlert &&
      this.activeAlert.ruleId === matchedRule.id &&
      this.activeAlert.hwnd === info.hwnd
    ) {
      const prevBounds = this.activeAlert.bounds;
      const nextBounds = info.bounds ?? null;
      const boundsChanged =
        Boolean(prevBounds) !== Boolean(nextBounds) ||
        (prevBounds &&
          nextBounds &&
          (prevBounds.x !== nextBounds.x ||
            prevBounds.y !== nextBounds.y ||
            prevBounds.width !== nextBounds.width ||
            prevBounds.height !== nextBounds.height)) ||
        Boolean(this.activeAlert.isMaximized) !== Boolean(info.isMaximized);

      if (boundsChanged) {
        this.activeAlert = {
          ...this.activeAlert,
          windowTitle: info.windowTitle,
          bounds: nextBounds,
          isMaximized: info.isMaximized ?? false,
          isBrowserTab: isBrowserTabDistraction(info, matchedRule),
        };
        this.deps.overlayHost.showOverlay({
          bounds: info.bounds,
          isMaximized: info.isMaximized,
        });
      }
      return;
    }

    this.activeAlert = {
      sessionId: active.id,
      modeName: active.modeName,
      ruleId: matchedRule.id,
      ruleLabel: matchedRule.label || matchedRule.pattern,
      processName: info.processName,
      windowTitle: info.windowTitle,
      hwnd: info.hwnd,
      bounds: info.bounds ?? null,
      isMaximized: info.isMaximized ?? false,
      isBrowserTab: isBrowserTabDistraction(info, matchedRule),
      snoozeMinutes: state.settings.snoozeMinutes,
    };

    this.deps.onAlertChanged(this.activeAlert);
    this.deps.onStateBroadcast();
    this.deps.overlayHost.showOverlay({
      bounds: info.bounds,
      isMaximized: info.isMaximized,
    });
  }

  resolveDistraction(
    action: DistractionAction,
    state: PublicSyncState,
    nowMs = Date.now(),
    mode?: DistractionResolveMode,
  ): void {
    const currentAlert = this.activeAlert;
    if (!currentAlert) {
      this.deps.overlayHost.hideOverlay();
      return;
    }

    if (currentAlert.isPreview) {
      this.dismissPreviewOverlay();
      return;
    }

    const active = state.activeSession;
    const nowIso = new Date(nowMs).toISOString();
    const clientId = this.deps.getClientId();

    this.deps.enqueueMutation({
      id: crypto.randomUUID(),
      timestamp: nowIso,
      clientId,
      type: 'distraction:log',
      payload: {
        event: {
          id: crypto.randomUUID(),
          sessionId: currentAlert.sessionId,
          ruleId: currentAlert.ruleId,
          ruleLabel: currentAlert.ruleLabel,
          processName: currentAlert.processName,
          windowTitle: currentAlert.windowTitle,
          action,
          occurredAt: nowIso,
        },
      },
    });

    if (action === 'resisted') {
      this.transitionGuard = {
        hwnd: currentAlert.hwnd,
        windowTitle: currentAlert.windowTitle,
        untilMs: nowMs + TRANSITION_GUARD_MS,
      };
      this.deps.overlayHost.hideOverlay();
      if (currentAlert.hwnd > 0) {
        if (mode === 'close-tab') {
          this.deps.watcher.closeTab(currentAlert.hwnd);
        } else if (mode === 'minimize' || state.settings.minimizeOnReturn) {
          this.deps.watcher.minimizeWindow(currentAlert.hwnd);
        }
      }
      this.deps.watcher.resetLastSignature?.();
    } else if (action === 'snoozed') {
      const snoozeMs = Math.max(1, state.settings.snoozeMinutes) * 60 * 1000;
      this.snoozedUntilByRule.set(currentAlert.ruleId, nowMs + snoozeMs);
      this.deps.watcher.resetLastSignature?.();
    } else if (action === 'broken' && active && active.id === currentAlert.sessionId) {
      const elapsedSec = computeActiveElapsedSec(active, nowMs);
      this.deps.enqueueMutation({
        id: crypto.randomUUID(),
        timestamp: nowIso,
        clientId,
        type: 'session:finish',
        payload: {
          sessionId: active.id,
          endedAt: nowIso,
          elapsedSec,
          status: 'broken',
          hadBrokenDistraction: true,
        },
      });
    }

    this.activeAlert = null;
    this.deps.overlayHost.hideOverlay();
    this.deps.onAlertChanged(null);
    this.deps.onStateBroadcast();
    this.deps.onSyncNow();
  }
}
