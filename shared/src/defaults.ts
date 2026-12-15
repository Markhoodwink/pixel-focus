import {
  DistractionRule,
  InterfaceStyle,
  LocalDesktopConfig,
  MascotAccessory,
  MascotFlameColor,
  MascotState,
  PixelIconId,
  SyncState,
} from './types.js';

export function normalizeInterfaceStyle(value?: unknown): InterfaceStyle {
  return value === 'pixel' ? 'pixel' : 'glass';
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

export function createInitialSyncState(nowIso = new Date().toISOString()): SyncState {
  return {
    activeSession: null,
    modes: [],
    sessions: [],
    distractionEvents: [],
    settings: {
      themeId: 'new-year',
      colorScheme: 'light',
      interfaceStyle: 'glass',
      antiDistractionEnabled: true,
      snoozeMinutes: 5,
      minimizeOnReturn: true,
      distractionRules: DEFAULT_DISTRACTION_RULES.map((rule) => ({ ...rule })),
      updatedAt: nowIso,
    },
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
