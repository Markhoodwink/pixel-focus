import {
  DEFAULT_DAILY_WRAPUP_ENABLED,
  DEFAULT_DAILY_WRAPUP_TIME,
  normalizeDailyWrapUpEnabled,
  normalizeDailyWrapUpTime,
} from './dailyWrapUp.js';
import {
  AmbientSoundId,
  BuiltInAmbientSoundId,
  ColorScheme,
  CustomAmbientSoundId,
  CustomSoundTrack,
  DistractionEvent,
  DistractionRule,
  FocusIconId,
  FocusQuality,
  LocalDesktopConfig,
  SyncedSettings,
  SyncState,
  ThemeId,
} from './types.js';

export const DEFAULT_DAILY_GOAL_MINUTES = 120;
export const DEFAULT_WEEKDAY_GOAL_MINUTES = 120;
export const DEFAULT_WEEKEND_GOAL_MINUTES = 240;
export const MIN_DAILY_GOAL_MINUTES = 15;
export const MAX_DAILY_GOAL_MINUTES = 720;
export const DEFAULT_DAILY_FATIGUE_MINUTES = 360;
export const MIN_DAILY_FATIGUE_MINUTES = 180;
export const MAX_DAILY_FATIGUE_MINUTES = 720;
export const DEFAULT_SHIELD_START_GRACE_SEC = 60;
export const MIN_SHIELD_START_GRACE_SEC = 0;
export const MAX_SHIELD_START_GRACE_SEC = 300;
export const DEFAULT_MESSENGER_SNOOZE_LIMIT = 1;
export const MAX_MESSENGER_SNOOZE_LIMIT = 5;
export const MAX_MUSIC_WHITELIST_PATTERNS = 20;
export const MAX_MUSIC_PATTERN_LENGTH = 120;
export const MAX_CUSTOM_BREAK_IDEAS = 10;
export const MAX_BREAK_IDEA_LENGTH = 80;
export const DEFAULT_AMBIENT_SOUND: AmbientSoundId = 'off';
export const DEFAULT_AMBIENT_VOLUME = 0.35;
export const MAX_SESSION_NOTE_LENGTH = 200;
export const MAX_CYCLE_GOAL_LENGTH = 140;
export const MAX_CUSTOM_SOUND_NAME_LENGTH = 60;
export const MAX_CUSTOM_SOUND_BYTES = 60 * 1024 * 1024;
export const SOUND_UPLOAD_CHUNK_SIZE = 384_000;

const VALID_THEMES = new Set<ThemeId>(['new-year', 'tropical-forest', 'midnight-aurora']);
const VALID_BUILTIN_SOUNDS = new Set<BuiltInAmbientSoundId>([
  'off',
  'fireplace',
  'rain',
  'wind',
  'brown_noise',
]);
const CUSTOM_SOUND_ID_RE = /^custom:([a-zA-Z0-9_-]{1,80})$/;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

export function isCustomAmbientSound(value: string): value is CustomAmbientSoundId {
  return CUSTOM_SOUND_ID_RE.test(value);
}

export function extractCustomSoundId(value: string): string | null {
  const match = CUSTOM_SOUND_ID_RE.exec(value);
  return match ? match[1] : null;
}

export function isValidCustomSoundId(id: unknown): id is string {
  return typeof id === 'string' && SAFE_ID_RE.test(id);
}

export function normalizeCustomSoundName(value?: unknown, fallback = 'Свой звук'): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim().slice(0, MAX_CUSTOM_SOUND_NAME_LENGTH);
  return trimmed.length > 0 ? trimmed : fallback;
}

export function normalizeCustomSounds(raw?: unknown): CustomSoundTrack[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: CustomSoundTrack[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (!isValidCustomSoundId(rec.id) || seen.has(rec.id)) continue;
    if (typeof rec.fileName !== 'string' || rec.fileName.trim().length === 0) continue;
    const sizeBytes =
      typeof rec.sizeBytes === 'number' && Number.isFinite(rec.sizeBytes) && rec.sizeBytes > 0
        ? Math.min(MAX_CUSTOM_SOUND_BYTES, Math.round(rec.sizeBytes))
        : 0;
    if (sizeBytes <= 0) continue;
    seen.add(rec.id);
    result.push({
      id: rec.id,
      name: normalizeCustomSoundName(rec.name, rec.fileName.replace(/\.[^.]+$/, '')),
      fileName: rec.fileName.trim().slice(0, 140),
      mimeType:
        typeof rec.mimeType === 'string' && rec.mimeType.trim().length > 0
          ? rec.mimeType.trim().slice(0, 80)
          : 'audio/mpeg',
      sizeBytes,
      createdAt:
        typeof rec.createdAt === 'string' && rec.createdAt.length > 0
          ? rec.createdAt
          : new Date().toISOString(),
    });
  }
  return result;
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

export function normalizeWeekdayGoalMin(value?: unknown, fallbackDailyGoal?: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(
      MIN_DAILY_GOAL_MINUTES,
      Math.min(MAX_DAILY_GOAL_MINUTES, Math.round(value)),
    );
  }
  return normalizeDailyGoalMinutes(fallbackDailyGoal);
}

export function normalizeWeekendGoalMin(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WEEKEND_GOAL_MINUTES;
  }
  return Math.max(
    MIN_DAILY_GOAL_MINUTES,
    Math.min(MAX_DAILY_GOAL_MINUTES, Math.round(value)),
  );
}

export function normalizeShieldStartGraceSec(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_SHIELD_START_GRACE_SEC;
  }
  return Math.max(
    MIN_SHIELD_START_GRACE_SEC,
    Math.min(MAX_SHIELD_START_GRACE_SEC, Math.round(value)),
  );
}

export function normalizeMessengerSnoozeLimit(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_MESSENGER_SNOOZE_LIMIT;
  }
  return Math.max(0, Math.min(MAX_MESSENGER_SNOOZE_LIMIT, Math.round(value)));
}

export function normalizeMusicWhitelistPatterns(raw?: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, MAX_MUSIC_PATTERN_LENGTH).trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase('ru-RU');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= MAX_MUSIC_WHITELIST_PATTERNS) break;
  }
  return result;
}

export function isRealDistractionEvent(
  evt: Pick<DistractionEvent, 'action' | 'classification'>,
): boolean {
  return evt.action !== 'false_positive_music' && evt.classification !== 'false_positive_music';
}

const MESSENGER_KEYWORDS: readonly string[] = [
  'telegram',
  'ayugram',
  'kotatogram',
  'whatsapp',
  'discord',
  'vk messenger',
  'vkmessenger',
  'com.vk.im',
  'org.telegram.messenger',
  'com.whatsapp',
  'com.discord',
  'viber',
  'signal',
];

export function isMessengerTarget(
  processName: string,
  ruleLabel = '',
  rulePattern = '',
): boolean {
  const combined = `${processName} ${ruleLabel} ${rulePattern}`.toLowerCase();
  return MESSENGER_KEYWORDS.some((kw) => combined.includes(kw));
}

export function matchesMusicWhitelist(
  titleOrTarget: string,
  patterns?: readonly string[],
): boolean {
  if (!patterns || patterns.length === 0) return false;
  const hay = titleOrTarget.trim().toLocaleLowerCase('ru-RU');
  if (!hay) return false;
  return patterns.some((raw) => {
    const needle = raw.trim().toLocaleLowerCase('ru-RU');
    return needle.length > 0 && hay.includes(needle);
  });
}

const BROWSER_TITLE_SUFFIX_RE =
  /\s*[-—–|]\s*(?:youtube\s*[-—–|]\s*)?(?:mozilla firefox|google chrome|microsoft edge|yandex(?:\s+browser)?|opera|brave|vivaldi|arc|waterfox|zen browser)\s*$/i;
const YOUTUBE_TAIL_RE = /\s*[-—–|]\s*youtube\s*$/i;

export function extractMusicPatternFromTitle(windowTitle: string): string {
  const raw = windowTitle.trim();
  if (!raw) return '';
  let cleaned = raw.replace(BROWSER_TITLE_SUFFIX_RE, '').trim();
  cleaned = cleaned.replace(YOUTUBE_TAIL_RE, '').trim();
  cleaned = cleaned.replace(/^\(\d+\)\s*/, '').trim();
  return (cleaned || raw).slice(0, 80).trim();
}

export function normalizeDailyFatigueMinutes(value?: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_DAILY_FATIGUE_MINUTES;
  }
  return Math.max(
    MIN_DAILY_FATIGUE_MINUTES,
    Math.min(MAX_DAILY_FATIGUE_MINUTES, Math.round(value)),
  );
}

export function normalizeCustomBreakIdeas(raw?: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, MAX_BREAK_IDEA_LENGTH).trim();
    if (!trimmed) continue;
    const key = trimmed.toLocaleLowerCase('ru-RU');
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= MAX_CUSTOM_BREAK_IDEAS) break;
  }
  return result;
}

export const DEFAULT_BREAK_IDEAS: readonly string[] = [
  'Закрой глаза на 3–5 минут в тишине — мозг сейчас закрепляет выученное',
  'Встань из-за стола и пройдись 2–3 минуты без телефона',
  'Выпей стакан воды и разомни шею и плечи',
  'Посмотри в окно на самую дальнюю точку, чтобы расслабить глаза',
  'Сделай 4–5 циклов физиологического вздоха: двойной вдох носом, длинный выдох',
];

export function getAllBreakIdeas(customBreakIdeas?: readonly string[]): string[] {
  const seen = new Set<string>();
  const combined: string[] = [];
  for (const idea of [...normalizeCustomBreakIdeas(customBreakIdeas), ...DEFAULT_BREAK_IDEAS]) {
    const key = idea.toLocaleLowerCase('ru-RU');
    if (seen.has(key)) continue;
    seen.add(key);
    combined.push(idea);
  }
  return combined;
}

export function normalizeAmbientSound(value?: unknown): AmbientSoundId {
  if (typeof value !== 'string') {
    return DEFAULT_AMBIENT_SOUND;
  }
  if (VALID_BUILTIN_SOUNDS.has(value as BuiltInAmbientSoundId)) {
    return value as BuiltInAmbientSoundId;
  }
  if (isCustomAmbientSound(value)) {
    return value;
  }
  return DEFAULT_AMBIENT_SOUND;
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

export function normalizeCycleGoal(value?: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim().slice(0, MAX_CYCLE_GOAL_LENGTH);
  return trimmed.length > 0 ? trimmed : undefined;
}

export function normalizeFocusQuality(value?: unknown): FocusQuality | undefined {
  if (value === 1 || value === 2 || value === 3) {
    return value;
  }
  return undefined;
}

export const DEFAULT_SERVER_URL = 'https://focus.mark-kun.ru';

export const FOCUS_ICON_CATALOG: ReadonlyArray<{ id: FocusIconId; label: string }> = [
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
    dailyGoalMinutes: DEFAULT_DAILY_GOAL_MINUTES,
    weekdayGoalMin: DEFAULT_WEEKDAY_GOAL_MINUTES,
    weekendGoalMin: DEFAULT_WEEKEND_GOAL_MINUTES,
    dailyFatigueMinutes: DEFAULT_DAILY_FATIGUE_MINUTES,
    ambientSound: DEFAULT_AMBIENT_SOUND,
    ambientVolume: DEFAULT_AMBIENT_VOLUME,
    antiDistractionEnabled: true,
    snoozeMinutes: 5,
    minimizeOnReturn: true,
    shieldStartGraceSec: DEFAULT_SHIELD_START_GRACE_SEC,
    musicWhitelistPatterns: [],
    messengerSnoozeLimitPerBlock: DEFAULT_MESSENGER_SNOOZE_LIMIT,
    distractionRules: DEFAULT_DISTRACTION_RULES.map((rule) => ({ ...rule })),
    customBreakIdeas: [],
    dailyWrapUpEnabled: DEFAULT_DAILY_WRAPUP_ENABLED,
    dailyWrapUpTime: DEFAULT_DAILY_WRAPUP_TIME,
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
  const dailyGoalMinutes = normalizeDailyGoalMinutes(
    raw.dailyGoalMinutes ?? raw.weekdayGoalMin,
  );
  const weekdayGoalMin = normalizeWeekdayGoalMin(raw.weekdayGoalMin, dailyGoalMinutes);
  return {
    themeId: normalizeThemeId(raw.themeId),
    colorScheme: normalizeColorScheme(raw.colorScheme),
    dailyGoalMinutes,
    weekdayGoalMin,
    weekendGoalMin: normalizeWeekendGoalMin(raw.weekendGoalMin),
    dailyFatigueMinutes: normalizeDailyFatigueMinutes(raw.dailyFatigueMinutes),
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
    shieldStartGraceSec: normalizeShieldStartGraceSec(raw.shieldStartGraceSec),
    musicWhitelistPatterns: normalizeMusicWhitelistPatterns(raw.musicWhitelistPatterns),
    messengerSnoozeLimitPerBlock: normalizeMessengerSnoozeLimit(
      raw.messengerSnoozeLimitPerBlock,
    ),
    distractionRules: Array.isArray(raw.distractionRules)
      ? raw.distractionRules.map((rule) => ({ ...rule }))
      : defaults.distractionRules,
    customBreakIdeas: normalizeCustomBreakIdeas(raw.customBreakIdeas),
    dailyWrapUpEnabled: normalizeDailyWrapUpEnabled(raw.dailyWrapUpEnabled),
    dailyWrapUpTime: normalizeDailyWrapUpTime(raw.dailyWrapUpTime),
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
    customSounds: [],
    settings: createDefaultSettings(nowIso),
    resolveQueue: [],
    dailyWrapUps: {},
    lastAuditExportAt: null,
    lastNotebookExportAt: null,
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
    winterDecorEnabled: true,
  };
}
