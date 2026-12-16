import {
  AmbientSoundId,
  ColorScheme,
  DistractionRule,
  InterfaceStyle,
  LocalDesktopConfig,
  MascotAccessory,
  MascotFlameColor,
  MascotState,
  PixelIconId,
  SyncedSettings,
  SyncState,
  ThemeId,
} from './types.js';

export const DEFAULT_DAILY_GOAL_MINUTES = 120;
export const MIN_DAILY_GOAL_MINUTES = 15;
export const MAX_DAILY_GOAL_MINUTES = 720;
export const DEFAULT_AMBIENT_SOUND: AmbientSoundId = 'off';
export const DEFAULT_AMBIENT_VOLUME = 0.35;
export const MAX_SESSION_NOTE_LENGTH = 200;

const VALID_THEMES = new Set<ThemeId>(['new-year', 'tropical-forest', 'midnight-aurora']);
const VALID_AMBIENT_SOUNDS = new Set<AmbientSoundId>([
  'off',
  'fireplace',
  'rain',
  'wind',
  'brown_noise',
]);

export function normalizeInterfaceStyle(value?: unknown): InterfaceStyle {
  return value === 'pixel' ? 'pixel' : 'glass';
}

export function normalizeThemeId(value?: unknown): ThemeId {
  return typeof value === 'string' && VALID_THEMES.has(value as ThemeId)
    ? (value as ThemeId)
    : 'new-year';
}

export function normalizeColorScheme(value?: unknown): ColorScheme {
  return value === 'dark' ? 'dark' : 'light';
}

export function normalizeDailyGoalMinutes(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_DAILY_GOAL_MINUTES;
  }
  return Math.max(
    MIN_DAILY_GOAL_MINUTES,
    Math.min(MAX_DAILY_GOAL_MINUTES, Math.round(value)),
  );
}

export function normalizeAmbientSound(value?: unknown): AmbientSoundId {
  return typeof value === 'string' && VALID_AMBIENT_SOUNDS.has(value as AmbientSoundId)
    ? (value as AmbientSoundId)
    : DEFAULT_AMBIENT_SOUND;
}

export function normalizeAmbientVolume(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_AMBIENT_VOLUME;
  }
  const clamped = Math.max(0, Math.min(1, value));
  return Math.round(clamped * 100) / 100;
}

export function normalizeSessionNote(value?: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim().slice(0, MAX_SESSION_NOTE_LENGTH);
  return trimmed.length > 0 ? trimmed : undefined;
}

export const DEFAULT_MASCOT_NAME = 'Искорка';

const VALID_FLAME_COLORS = new Set<MascotFlameColor>([
  'classic',
  'ice',
  'emerald',
  'neon',
  'solar',
]);

const VALID_ACCESSORIES = new Set<MascotAccessory>([
  'none',
  'glasses',
  'headphones',
  'scarf',
  'crown',
  'helmet',
]);

export function createDefaultMascotState(): MascotState {
  return {
    name: DEFAULT_MASCOT_NAME,
    flameColor: 'classic',
    accessory: 'none',
    treats: 0,
    totalFeeds: 0,
    lastFedAt: null,
    totalXp: 0,
  };
}

function toNonNegativeInt(value: unknown, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.max(0, Math.floor(value));
}

export function normalizeMascotState(raw?: Partial<MascotState> | null): MascotState {
  const defaults = createDefaultMascotState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const trimmedName = typeof raw.name === 'string' ? raw.name.trim().slice(0, 24) : '';
  const flameColor =
    typeof raw.flameColor === 'string' &&
    VALID_FLAME_COLORS.has(raw.flameColor as MascotFlameColor)
      ? (raw.flameColor as MascotFlameColor)
      : defaults.flameColor;
  const accessory =
    typeof raw.accessory === 'string' &&
    VALID_ACCESSORIES.has(raw.accessory as MascotAccessory)
      ? (raw.accessory as MascotAccessory)
      : defaults.accessory;

  return {
    name: trimmedName.length > 0 ? trimmedName : defaults.name,
    flameColor,
    accessory,
    treats: toNonNegativeInt(raw.treats, defaults.treats),
    totalFeeds: toNonNegativeInt(raw.totalFeeds, defaults.totalFeeds),
    lastFedAt:
      typeof raw.lastFedAt === 'string' && raw.lastFedAt.length > 0 ? raw.lastFedAt : null,
    totalXp: toNonNegativeInt(raw.totalXp, defaults.totalXp),
  };
}

export const DEFAULT_SERVER_URL = 'https://focus.mark-kun.ru';

export const PIXEL_ICON_CATALOG: ReadonlyArray<{ id: PixelIconId; label: string }> = [
  { id: 'book', label: 'Книга' },
  { id: 'code', label: 'Код' },
  { id: 'lightning', label: 'Рывок' },
  { id: 'flame', label: 'Огонь' },
  { id: 'gamepad-off', label: 'Без игр' },
  { id: 'music', label: 'Музыка' },
  { id: 'chess-knight', label: 'Логика' },
  { id: 'star', label: 'Звезда' },
  { id: 'flask', label: 'Наука' },
  { id: 'pencil', label: 'Заметки' },
  { id: 'clock', label: 'Тайминг' },
  { id: 'target', label: 'Цель' },
];

export const DEFAULT_DISTRACTION_RULES: DistractionRule[] = [
  { id: 'rule-telegram', label: 'Telegram', pattern: 'telegram', matchTarget: 'process', enabled: true },
  { id: 'rule-discord', label: 'Discord', pattern: 'discord', matchTarget: 'process', enabled: true },
  { id: 'rule-steam', label: 'Steam', pattern: 'steam', matchTarget: 'process', enabled: true },
  { id: 'rule-youtube', label: 'YouTube', pattern: 'youtube', matchTarget: 'title', enabled: true },
  { id: 'rule-vk', label: 'ВКонтакте', pattern: 'vk', matchTarget: 'title', enabled: true },
  { id: 'rule-tiktok', label: 'TikTok', pattern: 'tiktok', matchTarget: 'title', enabled: true },
  { id: 'rule-twitch', label: 'Twitch', pattern: 'twitch', matchTarget: 'title', enabled: true },
];

export function createDefaultSettings(nowIso = new Date().toISOString()): SyncedSettings {
  return {
    themeId: 'new-year',
    colorScheme: 'light',
    interfaceStyle: 'glass',
    dailyGoalMinutes: DEFAULT_DAILY_GOAL_MINUTES,
    ambientSound: DEFAULT_AMBIENT_SOUND,
    ambientVolume: DEFAULT_AMBIENT_VOLUME,
    antiDistractionEnabled: true,
    snoozeMinutes: 5,
    minimizeOnReturn: true,
    distractionRules: DEFAULT_DISTRACTION_RULES.map((rule) => ({ ...rule })),
    updatedAt: nowIso,
  };
}

export function normalizeSyncedSettings(
  raw?: Partial<SyncedSettings> | null,
  fallbackUpdatedAt = new Date().toISOString(),
): SyncedSettings {
  const defaults = createDefaultSettings(fallbackUpdatedAt);
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  return {
    themeId: normalizeThemeId(raw.themeId),
    colorScheme: normalizeColorScheme(raw.colorScheme),
    interfaceStyle: normalizeInterfaceStyle(raw.interfaceStyle),
    dailyGoalMinutes: normalizeDailyGoalMinutes(raw.dailyGoalMinutes),
    ambientSound: normalizeAmbientSound(raw.ambientSound),
    ambientVolume: normalizeAmbientVolume(raw.ambientVolume),
    antiDistractionEnabled:
      typeof raw.antiDistractionEnabled === 'boolean'
        ? raw.antiDistractionEnabled
        : defaults.antiDistractionEnabled,
    snoozeMinutes:
      typeof raw.snoozeMinutes === 'number' && Number.isFinite(raw.snoozeMinutes)
        ? Math.max(1, Math.min(60, Math.round(raw.snoozeMinutes)))
        : defaults.snoozeMinutes,
    minimizeOnReturn:
      typeof raw.minimizeOnReturn === 'boolean'
        ? raw.minimizeOnReturn
        : defaults.minimizeOnReturn,
    distractionRules: Array.isArray(raw.distractionRules)
      ? raw.distractionRules.map((rule) => ({ ...rule }))
      : defaults.distractionRules,
    updatedAt:
      typeof raw.updatedAt === 'string' && raw.updatedAt.length > 0
        ? raw.updatedAt
        : fallbackUpdatedAt,
  };
}

export function createInitialSyncState(nowIso = new Date().toISOString()): SyncState {
  return {
    activeSession: null,
    modes: [],
    sessions: [],
    distractionEvents: [],
    settings: createDefaultSettings(nowIso),
    mascot: createDefaultMascotState(),
    updatedAt: nowIso,
    appliedMutationIds: [],
  };
}

export function createDefaultLocalConfig(): LocalDesktopConfig {
  return {
    serverUrl: DEFAULT_SERVER_URL,
    syncToken: '',
    autostart: false,
    popoverPinned: false,
  };
}
