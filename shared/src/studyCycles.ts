import {
  ActiveSession,
  CustomCycleConfig,
  FocusMode,
  FocusQuality,
  FocusSession,
  SessionPhase,
  StudyProtocolId,
  TimerKind,
} from './types.js';

export interface StudyProtocolPreset {
  id: StudyProtocolId;
  shortLabel: string;
  name: string;
  hint: string;
  timerKind: TimerKind;
  config: CustomCycleConfig | null;
}

export const DEFAULT_CUSTOM_CYCLE: CustomCycleConfig = {
  focusMin: 40,
  shortBreakMin: 8,
  longBreakMin: 20,
  roundsBeforeLongBreak: 3,
};

export const MIN_STANDALONE_BREAK_SEC = 60;
export const MAX_STANDALONE_BREAK_SEC = 7200;

export function clampStandaloneBreakSec(durationSec: number): number {
  if (typeof durationSec !== 'number' || !Number.isFinite(durationSec)) {
    return 600;
  }
  return Math.max(MIN_STANDALONE_BREAK_SEC, Math.min(MAX_STANDALONE_BREAK_SEC, Math.round(durationSec)));
}

export function isStandaloneBreakSession(session?: ActiveSession | null): boolean {
  return Boolean(session?.isStandaloneBreak) && resolveSessionPhase(session) === 'break';
}

export const STUDY_PROTOCOL_PRESETS: ReadonlyArray<StudyProtocolPreset> = [
  {
    id: 'pomodoro_25_5',
    shortLabel: '25/5',
    name: 'Классический 25/5',
    hint: 'Классический Помодоро: 25 мин фокус · 5 мин отдых · длинный 15 мин после 4 раундов.',
    timerKind: 'timer',
    config: { focusMin: 25, shortBreakMin: 5, longBreakMin: 15, roundsBeforeLongBreak: 4 },
  },
  {
    id: 'deep_50_10',
    shortLabel: '50/10',
    name: 'Глубокий 50/10',
    hint: 'Глубокий блок: 50 мин фокус · 10 мин отдых · длинный 20 мин после 3 раундов.',
    timerKind: 'timer',
    config: { focusMin: 50, shortBreakMin: 10, longBreakMin: 20, roundsBeforeLongBreak: 3 },
  },
  {
    id: 'ultradian_90_20',
    shortLabel: '90/20',
    name: 'Ультрадианный 90/20',
    hint: 'Ультрадианный ритм: 90 мин глубокой работы · 20 мин отдых · длинный 30 мин после 2 раундов.',
    timerKind: 'timer',
    config: { focusMin: 90, shortBreakMin: 20, longBreakMin: 30, roundsBeforeLongBreak: 2 },
  },
  {
    id: 'flowmodoro',
    shortLabel: 'Поток ÷5',
    name: 'Flowmodoro (÷5)',
    hint: 'Отсчёт вверх без обрыва потока: отдых равен 1/5 от времени фокуса (от 2 до 45 мин).',
    timerKind: 'stopwatch',
    config: null,
  },
  {
    id: 'custom_cycle',
    shortLabel: 'Свой',
    name: 'Свой цикл',
    hint: 'Собственный ритм фокуса, коротких и длинных перерывов.',
    timerKind: 'timer',
    config: DEFAULT_CUSTOM_CYCLE,
  },
  {
    id: 'stopwatch',
    shortLabel: 'Секундомер',
    name: 'Секундомер',
    hint: 'Свободный секундомер без перерывов и ограничений по времени.',
    timerKind: 'stopwatch',
    config: null,
  },
];

const PRESET_BY_ID = new Map<StudyProtocolId, StudyProtocolPreset>(
  STUDY_PROTOCOL_PRESETS.map((preset) => [preset.id, preset]),
);

const VALID_PROTOCOLS = new Set<StudyProtocolId>(
  STUDY_PROTOCOL_PRESETS.map((preset) => preset.id),
);

export function isValidStudyProtocolId(value: unknown): value is StudyProtocolId {
  return typeof value === 'string' && VALID_PROTOCOLS.has(value as StudyProtocolId);
}

export function normalizeStudyProtocolId(
  value?: unknown,
  fallbackTimerKind: TimerKind = 'timer',
): StudyProtocolId {
  if (isValidStudyProtocolId(value)) {
    return value;
  }
  return fallbackTimerKind === 'stopwatch' ? 'stopwatch' : 'pomodoro_25_5';
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function normalizeCustomCycleConfig(
  raw?: Partial<CustomCycleConfig> | null,
): CustomCycleConfig {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_CUSTOM_CYCLE };
  }
  return {
    focusMin: clampInt(raw.focusMin, 1, 240, DEFAULT_CUSTOM_CYCLE.focusMin),
    shortBreakMin: clampInt(raw.shortBreakMin, 1, 60, DEFAULT_CUSTOM_CYCLE.shortBreakMin),
    longBreakMin: clampInt(raw.longBreakMin, 1, 90, DEFAULT_CUSTOM_CYCLE.longBreakMin),
    roundsBeforeLongBreak: clampInt(
      raw.roundsBeforeLongBreak,
      1,
      12,
      DEFAULT_CUSTOM_CYCLE.roundsBeforeLongBreak,
    ),
  };
}

export function getStudyProtocolPreset(protocol: StudyProtocolId): StudyProtocolPreset {
  return PRESET_BY_ID.get(protocol) ?? STUDY_PROTOCOL_PRESETS[0];
}

export function resolveCycleConfig(
  protocol: StudyProtocolId,
  customCycle?: Partial<CustomCycleConfig> | null,
): CustomCycleConfig | null {
  if (protocol === 'flowmodoro' || protocol === 'stopwatch') {
    return null;
  }
  if (protocol === 'custom_cycle') {
    return normalizeCustomCycleConfig(customCycle);
  }
  return PRESET_BY_ID.get(protocol)?.config ?? STUDY_PROTOCOL_PRESETS[0].config;
}

export function computeFlowmodoroBreakMinutes(focusedSec: number): number {
  const safeSec = Math.max(0, Math.floor(focusedSec));
  const rawMinutes = Math.round(safeSec / 5 / 60);
  return Math.max(2, Math.min(45, rawMinutes));
}

export function computeBreakDurationSec(
  protocol: StudyProtocolId,
  roundIndex: number,
  focusedSec: number,
  customCycle?: Partial<CustomCycleConfig> | null,
): { durationSec: number; isLongBreak: boolean } {
  if (protocol === 'flowmodoro') {
    const mins = computeFlowmodoroBreakMinutes(focusedSec);
    return { durationSec: mins * 60, isLongBreak: false };
  }
  if (protocol === 'stopwatch') {
    return { durationSec: 5 * 60, isLongBreak: false };
  }
  const cfg = resolveCycleConfig(protocol, customCycle) ?? DEFAULT_CUSTOM_CYCLE;
  const safeRound = Math.max(1, Math.floor(roundIndex));
  const isLongBreak = safeRound % cfg.roundsBeforeLongBreak === 0;
  const mins = isLongBreak ? cfg.longBreakMin : cfg.shortBreakMin;
  return { durationSec: mins * 60, isLongBreak };
}

export function resolveSessionPhase(session?: ActiveSession | null): SessionPhase {
  const phase = session?.phase;
  if (
    phase === 'focus' ||
    phase === 'awaiting_break' ||
    phase === 'break' ||
    phase === 'awaiting_next_focus'
  ) {
    return phase;
  }
  return 'focus';
}

export function resolveSessionProtocol(session: ActiveSession): StudyProtocolId {
  if (isValidStudyProtocolId(session.protocol)) {
    return session.protocol;
  }
  return session.timerKind === 'stopwatch' ? 'stopwatch' : 'pomodoro_25_5';
}

export function isFocusShieldActive(session?: ActiveSession | null): boolean {
  return Boolean(session) && session?.status === 'running' && resolveSessionPhase(session) === 'focus';
}

export function isTimedStudyCycle(protocol: StudyProtocolId): boolean {
  return (
    protocol === 'pomodoro_25_5' ||
    protocol === 'deep_50_10' ||
    protocol === 'ultradian_90_20' ||
    protocol === 'custom_cycle'
  );
}

export function isFocusOvertime(session?: ActiveSession | null): boolean {
  return (
    Boolean(session) &&
    resolveSessionPhase(session) === 'focus' &&
    (session?.overtimeAddedSec ?? 0) > 0
  );
}

export function resolveProtocolFromMode(mode: FocusMode): {
  protocol: StudyProtocolId;
  customCycle: CustomCycleConfig;
  durationMinutes: number;
} {
  const custom = normalizeCustomCycleConfig(mode.customCycle);
  if (isValidStudyProtocolId(mode.defaultProtocol)) {
    const cfg = resolveCycleConfig(mode.defaultProtocol, custom);
    return {
      protocol: mode.defaultProtocol,
      customCycle: custom,
      durationMinutes: cfg ? cfg.focusMin : mode.defaultDurationMinutes,
    };
  }
  if (mode.defaultTimerKind === 'stopwatch') {
    return { protocol: 'stopwatch', customCycle: custom, durationMinutes: mode.defaultDurationMinutes };
  }
  if (mode.defaultDurationMinutes === 25) {
    return { protocol: 'pomodoro_25_5', customCycle: custom, durationMinutes: 25 };
  }
  if (mode.defaultDurationMinutes === 50) {
    return { protocol: 'deep_50_10', customCycle: custom, durationMinutes: 50 };
  }
  if (mode.defaultDurationMinutes === 90) {
    return { protocol: 'ultradian_90_20', customCycle: custom, durationMinutes: 90 };
  }
  const adjustedCustom = normalizeCustomCycleConfig({
    ...custom,
    focusMin: mode.defaultDurationMinutes,
  });
  return {
    protocol: 'custom_cycle',
    customCycle: adjustedCustom,
    durationMinutes: adjustedCustom.focusMin,
  };
}

export function formatProtocolShortLabel(protocol?: StudyProtocolId): string {
  if (!protocol) return '25/5';
  return PRESET_BY_ID.get(protocol)?.shortLabel ?? '25/5';
}

export function formatProtocolFullLabel(protocol?: StudyProtocolId): string {
  if (!protocol) return 'Классический 25/5';
  return PRESET_BY_ID.get(protocol)?.name ?? 'Классический 25/5';
}

export function formatFocusQualityLabel(quality?: FocusQuality): string {
  switch (quality) {
    case 1:
      return 'Рассеянно';
    case 2:
      return 'Норм';
    case 3:
      return 'Глубокий поток';
    default:
      return '—';
  }
}

export function inferLegacySessionProtocol(
  session: Pick<FocusSession, 'protocol' | 'timerKind' | 'targetDurationSec'>,
): StudyProtocolId {
  if (isValidStudyProtocolId(session.protocol)) {
    return session.protocol;
  }
  if (session.timerKind === 'stopwatch') {
    return 'stopwatch';
  }
  const mins = session.targetDurationSec ? Math.round(session.targetDurationSec / 60) : 25;
  if (mins === 25) return 'pomodoro_25_5';
  if (mins === 50) return 'deep_50_10';
  if (mins === 90) return 'ultradian_90_20';
  return 'custom_cycle';
}
