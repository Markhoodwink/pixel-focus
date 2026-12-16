export const APP_VERSION = '0.5.0';

export type ThemeId = 'new-year' | 'tropical-forest' | 'midnight-aurora';
export type ColorScheme = 'light' | 'dark';
export type InterfaceStyle = 'glass' | 'pixel';
export type AmbientSoundId = 'off' | 'fireplace' | 'rain' | 'wind' | 'brown_noise';

export type PixelIconId =
  | 'book'
  | 'code'
  | 'lightning'
  | 'flame'
  | 'gamepad-off'
  | 'music'
  | 'chess-knight'
  | 'star'
  | 'flask'
  | 'pencil'
  | 'clock'
  | 'target';

export type TimerKind = 'timer' | 'stopwatch';

export interface FocusMode {
  id: string;
  name: string;
  icon: PixelIconId;
  defaultTimerKind: TimerKind;
  defaultDurationMinutes: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type ActiveSessionStatus = 'running' | 'paused';

export interface ActiveSession {
  id: string;
  modeId: string;
  modeName: string;
  modeIcon: PixelIconId;
  timerKind: TimerKind;
  targetDurationSec: number | null;
  status: ActiveSessionStatus;
  startedAt: string;
  lastResumedAt: string | null;
  accumulatedElapsedSec: number;
  resistedDistractions: number;
  snoozedDistractions: number;
}

export type CompletedSessionStatus =
  | 'completed'
  | 'completed_early'
  | 'cancelled'
  | 'broken';

export interface FocusSession {
  id: string;
  modeId: string;
  modeName: string;
  modeIcon: PixelIconId;
  timerKind: TimerKind;
  targetDurationSec: number | null;
  elapsedSec: number;
  status: CompletedSessionStatus;
  startedAt: string;
  endedAt: string;
  resistedDistractions: number;
  snoozedDistractions: number;
  hadBrokenDistraction: boolean;
  note?: string;
}

export type DistractionMatchTarget = 'process' | 'title' | 'both';

export interface DistractionRule {
  id: string;
  label: string;
  pattern: string;
  matchTarget: DistractionMatchTarget;
  enabled: boolean;
}

export type DistractionAction = 'resisted' | 'snoozed' | 'broken';

export interface DistractionEvent {
  id: string;
  sessionId: string;
  ruleId: string;
  ruleLabel: string;
  processName: string;
  windowTitle: string;
  action: DistractionAction;
  occurredAt: string;
}

export type MascotFlameColor = 'classic' | 'ice' | 'emerald' | 'neon' | 'solar';

export type MascotAccessory =
  | 'none'
  | 'glasses'
  | 'headphones'
  | 'scarf'
  | 'crown'
  | 'helmet';

export type MascotStageId =
  | 'spark'
  | 'ember'
  | 'torch'
  | 'campfire'
  | 'keeper'
  | 'solar_spirit';

export type MascotHeatTierId = 'warmup' | 'steady' | 'hyperfocus';

export interface MascotState {
  name: string;
  flameColor: MascotFlameColor;
  accessory: MascotAccessory;
  treats: number;
  totalFeeds: number;
  lastFedAt: string | null;
  totalXp: number;
}

export interface SyncedSettings {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  interfaceStyle: InterfaceStyle;
  dailyGoalMinutes: number;
  ambientSound: AmbientSoundId;
  ambientVolume: number;
  antiDistractionEnabled: boolean;
  snoozeMinutes: number;
  minimizeOnReturn: boolean;
  distractionRules: DistractionRule[];
  updatedAt: string;
}

export type AppSettings = SyncedSettings;

export interface LocalDesktopConfig {
  serverUrl: string;
  syncToken: string;
  autostart: boolean;
  popoverPinned: boolean;
}

export interface PublicSyncState {
  activeSession: ActiveSession | null;
  modes: FocusMode[];
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  settings: SyncedSettings;
  mascot: MascotState;
  updatedAt: string;
}

export interface SyncState extends PublicSyncState {
  appliedMutationIds: string[];
}

export type SyncMutation =
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mode:create';
      payload: { mode: FocusMode };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mode:update';
      payload: {
        id: string;
        name: string;
        icon: PixelIconId;
        defaultTimerKind: TimerKind;
        defaultDurationMinutes: number;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mode:reorder';
      payload: { orderedIds: string[] };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mode:delete';
      payload: { id: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:start';
      payload: { session: ActiveSession };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:pause';
      payload: { sessionId: string; elapsedSec: number; pausedAt: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:resume';
      payload: { sessionId: string; resumedAt: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:finish';
      payload: {
        sessionId: string;
        endedAt: string;
        elapsedSec: number;
        status: 'completed' | 'completed_early' | 'broken';
        hadBrokenDistraction?: boolean;
        note?: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:cancel';
      payload: { sessionId: string; endedAt: string; elapsedSec: number };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'distraction:log';
      payload: { event: DistractionEvent };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'settings:update';
      payload: Partial<Omit<SyncedSettings, 'updatedAt'>> & { updatedAt: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mascot:rename';
      payload: { name: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mascot:customize';
      payload: { flameColor?: MascotFlameColor; accessory?: MascotAccessory };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'mascot:feed';
      payload: { fedAt: string };
    };

export type WsClientMessage =
  | { type: 'auth'; token: string }
  | { type: 'ping'; ts: number };

export type WsServerMessage =
  | { type: 'auth:ok' }
  | { type: 'auth:error'; message: string }
  | { type: 'pong'; ts: number }
  | { type: 'state:patch'; state: PublicSyncState; appliedIds: string[] }
  | { type: 'session:updated'; activeSession: ActiveSession | null; updatedAt: string };

export type SyncConnectionStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'auth_error'
  | 'error';
