import {
  DistractionRule,
  LocalDesktopConfig,
  PixelIconId,
  SyncState,
} from './types.js';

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
      antiDistractionEnabled: true,
      snoozeMinutes: 5,
      minimizeOnReturn: false,
      distractionRules: DEFAULT_DISTRACTION_RULES.map((rule) => ({ ...rule })),
      updatedAt: nowIso,
    },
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
