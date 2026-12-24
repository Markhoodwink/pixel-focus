import type { DailyWrapUp, DailyWrapUpUpsertPayload } from './dailyWrapUp.js';
import type {
  BreakContext,
  CheckFormat,
  FatigueLevel,
  OlympiadMeta,
  PhysicsSubkind,
  ResolveQueueItem,
  SessionProblemEntry,
  SessionReviewPayload,
  WorkType,
} from './olympiad.js';

export const APP_VERSION = '1.7.0';

export type ThemeId = 'new-year' | 'tropical-forest' | 'midnight-aurora';
export type ColorScheme = 'light' | 'dark';
export type BuiltInAmbientSoundId = 'off' | 'fireplace' | 'rain' | 'wind' | 'brown_noise';
export type CustomAmbientSoundId = `custom:${string}`;
export type AmbientSoundId = BuiltInAmbientSoundId | CustomAmbientSoundId;

export interface CustomSoundTrack {
  id: string;
  name: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
}

export type FocusIconId =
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

export type StudyProtocolId =
  | 'pomodoro_25_5'
  | 'deep_50_10'
  | 'ultradian_90_20'
  | 'flowmodoro'
  | 'custom_cycle'
  | 'stopwatch';

export type SessionPhase =
  | 'focus'
  | 'awaiting_break'
  | 'break'
  | 'awaiting_next_focus';

export type FocusQuality = 1 | 2 | 3;

export interface CustomCycleConfig {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  roundsBeforeLongBreak: number;
}

export interface FocusMode {
  id: string;
  name: string;
  icon: FocusIconId;
  defaultTimerKind: TimerKind;
  defaultDurationMinutes: number;
  defaultProtocol?: StudyProtocolId;
  customCycle?: CustomCycleConfig;
  workType?: WorkType;
  physicsSubkind?: PhysicsSubkind | null;
  perProblemEnabled?: boolean;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type ActiveSessionStatus = 'running' | 'paused';

export interface ActiveSession {
  id: string;
  modeId: string;
  modeName: string;
  modeIcon: FocusIconId;
  timerKind: TimerKind;
  targetDurationSec: number | null;
  status: ActiveSessionStatus;
  startedAt: string;
  lastResumedAt: string | null;
  accumulatedElapsedSec: number;
  resistedDistractions: number;
  snoozedDistractions: number;
  protocol?: StudyProtocolId;
  customCycle?: CustomCycleConfig;
  phase?: SessionPhase;
  roundIndex?: number;
  totalRounds?: number;
  phaseTargetSec?: number | null;
  phaseStartedAt?: string | null;
  phaseAccumulatedSec?: number;
  cycleGoal?: string;
  completedFocusRounds?: number;
  overtimeAddedSec?: number;
  lastSavedRoundSessionId?: string | null;
  isStandaloneBreak?: boolean;
  workType?: WorkType;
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
  modeIcon: FocusIconId;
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
  protocol?: StudyProtocolId;
  cycleGoal?: string;
  focusQuality?: FocusQuality;
  workType?: WorkType;
  isDraft?: boolean;
  topic?: string;
  olympiadMeta?: OlympiadMeta | null;
  checkFormat?: CheckFormat | null;
  fatigueAfter?: FatigueLevel | null;
  breakContext?: BreakContext | null;
  nextStep?: string;
  problems?: SessionProblemEntry[];
}

export type DistractionMatchTarget = 'process' | 'title' | 'both';

export interface DistractionRule {
  id: string;
  label: string;
  pattern: string;
  matchTarget: DistractionMatchTarget;
  enabled: boolean;
}

export type DistractionAction = 'resisted' | 'snoozed' | 'broken' | 'false_positive_music';

export type DistractionClassification = 'real' | 'false_positive_music';

export interface DistractionEvent {
  id: string;
  sessionId: string;
  ruleId: string;
  ruleLabel: string;
  processName: string;
  windowTitle: string;
  action: DistractionAction;
  classification?: DistractionClassification;
  occurredAt: string;
}

export interface SyncedSettings {
  themeId: ThemeId;
  colorScheme: ColorScheme;
  dailyGoalMinutes: number;
  weekdayGoalMin?: number;
  weekendGoalMin?: number;
  dailyFatigueMinutes: number;
  ambientSound: AmbientSoundId;
  ambientVolume: number;
  antiDistractionEnabled: boolean;
  snoozeMinutes: number;
  minimizeOnReturn: boolean;
  shieldStartGraceSec?: number;
  musicWhitelistPatterns?: string[];
  messengerSnoozeLimitPerBlock?: number;
  distractionRules: DistractionRule[];
  customBreakIdeas: string[];
  dailyWrapUpEnabled?: boolean;
  dailyWrapUpTime?: string;
  updatedAt: string;
}

export type AppSettings = SyncedSettings;

export interface LocalDesktopConfig {
  serverUrl: string;
  syncToken: string;
  autostart: boolean;
  popoverPinned: boolean;
  winterDecorEnabled?: boolean;
}

export interface MobileScreenTimeAppItem {
  packageName: string;
  appName: string;
  durationSec: number;
  launchCount: number;
  isDistracting: boolean;
}

export interface MobileScreenTimeDayTotal {
  dateKey: string;
  totalSec: number;
  distractingSec: number;
}

export interface MobileScreenTimeSnapshot {
  updatedAt: string;
  dateKey: string;
  todayTotalSec: number;
  todayDistractingSec: number;
  yesterdayTotalSec: number;
  dailyTotals: MobileScreenTimeDayTotal[];
  topApps: MobileScreenTimeAppItem[];
}

export interface PublicSyncState {
  activeSession: ActiveSession | null;
  modes: FocusMode[];
  sessions: FocusSession[];
  distractionEvents: DistractionEvent[];
  customSounds: CustomSoundTrack[];
  settings: SyncedSettings;
  mobileScreenTime?: MobileScreenTimeSnapshot | null;
  resolveQueue?: ResolveQueueItem[];
  dailyWrapUps?: Record<string, DailyWrapUp>;
  lastAuditExportAt?: string | null;
  lastNotebookExportAt?: string | null;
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
        icon: FocusIconId;
        defaultTimerKind: TimerKind;
        defaultDurationMinutes: number;
        defaultProtocol?: StudyProtocolId;
        customCycle?: CustomCycleConfig;
        workType?: WorkType;
        physicsSubkind?: PhysicsSubkind | null;
        perProblemEnabled?: boolean;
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
        focusQuality?: FocusQuality;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:focusComplete';
      payload: {
        sessionId: string;
        endedAt: string;
        elapsedSec: number;
        startBreakImmediately?: boolean;
        breakDurationSec?: number;
        note?: string;
        focusQuality?: FocusQuality;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:extendFocus';
      payload: {
        sessionId: string;
        extraSec?: number;
        extendedAt: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:finishFocusToBreak';
      payload: {
        sessionId: string;
        endedAt: string;
        elapsedSec: number;
        breakDurationSec?: number;
        note?: string;
        focusQuality?: FocusQuality;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:startBreak';
      payload: {
        sessionId: string;
        startedAt: string;
        breakDurationSec?: number;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:breakComplete';
      payload: {
        sessionId: string;
        endedAt: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:extendBreak';
      payload: {
        sessionId: string;
        extraSec?: number;
        extendedAt: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:startNextRound';
      payload: {
        sessionId: string;
        startedAt: string;
        cycleGoal?: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:startStandaloneBreak';
      payload: {
        sessionId?: string;
        durationSec: number;
        modeId?: string | null;
        startedAt?: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:skipBreak';
      payload: {
        sessionId: string;
        endedAt?: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:updateNote';
      payload: {
        sessionId: string;
        note: string;
        focusQuality?: FocusQuality;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'session:updateReview';
      payload: SessionReviewPayload;
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'resolveQueue:add';
      payload: { item: ResolveQueueItem };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'resolveQueue:attempt';
      payload: {
        itemId: string;
        result: 'solved_self' | 'failed';
        nextDelayDays?: 7 | 14;
        note?: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'resolveQueue:delete';
      payload: { itemId: string };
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
      type: 'sound:add';
      payload: { sound: CustomSoundTrack };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'sound:rename';
      payload: { id: string; name: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'sound:delete';
      payload: { id: string };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'screenTime:sync';
      payload: { snapshot: MobileScreenTimeSnapshot };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'export:markTimestamp';
      payload: {
        kind: 'audit' | 'notebook';
        exportedAt: string;
      };
    }
  | {
      id: string;
      timestamp: string;
      clientId: string;
      type: 'dailyWrapUp:upsert';
      payload: DailyWrapUpUpsertPayload;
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
