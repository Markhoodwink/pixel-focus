import { computeFocusStats, FocusStatsSummary, isCountableSession } from './stats.js';
import {
  ActiveSession,
  DistractionEvent,
  FocusSession,
  MascotAccessory,
  MascotFlameColor,
  MascotHeatTierId,
  MascotStageId,
  MascotState,
  PublicSyncState,
} from './types.js';

export interface MascotStageInfo {
  id: MascotStageId;
  label: string;
  minHours: number;
  description: string;
}

export const MASCOT_STAGES: ReadonlyArray<MascotStageInfo> = [
  {
    id: 'spark',
    label: 'Искра',
    minHours: 0,
    description: 'Маленький дерзкий огонёк, только разгорается.',
  },
  {
    id: 'ember',
    label: 'Огонёк',
    minHours: 1,
    description: 'Уверенный живой уголёк — уже пережил первый час.',
  },
  {
    id: 'torch',
    label: 'Факел',
    minHours: 5,
    description: 'Ровный факел фокуса, которому лень нипочём.',
  },
  {
    id: 'campfire',
    label: 'Костерок',
    minHours: 15,
    description: 'Уютный костёр, греющий даже в дедлайн.',
  },
  {
    id: 'keeper',
    label: 'Хранитель пламени',
    minHours: 40,
    description: 'Закалённый дух дисциплины со стабильным ядром.',
  },
  {
    id: 'solar_spirit',
    label: 'Солнечный дух',
    minHours: 100,
    description: 'Легендарное белое пламя сточасового мастера.',
  },
];

export interface MascotHeatTierInfo {
  id: MascotHeatTierId;
  label: string;
  minMinutes: number;
  description: string;
}

export const MASCOT_HEAT_TIERS: ReadonlyArray<MascotHeatTierInfo> = [
  {
    id: 'warmup',
    label: 'Разогрев',
    minMinutes: 0,
    description: 'Компактное живое пламя на старте сессии (0–15 мин).',
  },
  {
    id: 'steady',
    label: 'Ровное пламя',
    minMinutes: 15,
    description: 'Уверенный огонь, сосредоточенный взгляд и тёплые искры (15–45 мин).',
  },
  {
    id: 'hyperfocus',
    label: 'Гиперфокус',
    minMinutes: 45,
    description: 'Бело-золотое ядро, пиксельная аура и поток искр (45+ мин).',
  },
];

export interface MascotFlameColorMeta {
  id: MascotFlameColor;
  label: string;
  requirement: string;
  swatches: [string, string, string];
}

export const MASCOT_FLAME_COLORS: ReadonlyArray<MascotFlameColorMeta> = [
  {
    id: 'classic',
    label: 'Классический огонь',
    requirement: 'Открыт с самого начала',
    swatches: ['#e63946', '#ff9f43', '#fefae0'],
  },
  {
    id: 'ice',
    label: 'Ледяное пламя',
    requirement: 'Завершите 3 фокус-сессии (от 1 мин)',
    swatches: ['#2b6cb0', '#63b3ed', '#e6fffa'],
  },
  {
    id: 'emerald',
    label: 'Изумрудное пламя',
    requirement: 'Наберите 5 часов общего фокуса',
    swatches: ['#1d6b4c', '#38b27b', '#e6ffed'],
  },
  {
    id: 'neon',
    label: 'Неоновый разряд',
    requirement: 'Сделайте серию из 3 дней подряд',
    swatches: ['#7b2cbf', '#e040fb', '#fce4ff'],
  },
  {
    id: 'solar',
    label: 'Белое ядро',
    requirement: 'Сессия на 60+ минут или 20 часов общего фокуса',
    swatches: ['#d97706', '#fde047', '#ffffff'],
  },
];

export interface MascotAccessoryMeta {
  id: MascotAccessory;
  label: string;
  requirement: string;
}

export const MASCOT_ACCESSORIES: ReadonlyArray<MascotAccessoryMeta> = [
  {
    id: 'none',
    label: 'Без аксессуара',
    requirement: 'Доступно по умолчанию',
  },
  {
    id: 'scarf',
    label: 'Зимний шарф',
    requirement: 'Завершите сессию от 15 минут',
  },
  {
    id: 'glasses',
    label: 'Умные очки',
    requirement: 'Завершите сессию от 45 минут',
  },
  {
    id: 'headphones',
    label: 'Наушники',
    requirement: 'Наберите 5 часов общего фокуса',
  },
  {
    id: 'helmet',
    label: 'Шлем дисциплины',
    requirement: 'Отбейте 15 отвлечений в анти-деградации',
  },
  {
    id: 'crown',
    label: 'Корона серии',
    requirement: 'Держите лучшую серию 7 дней подряд',
  },
];

export interface MascotUnlocks {
  colors: Record<MascotFlameColor, boolean>;
  accessories: Record<MascotAccessory, boolean>;
}

export interface MascotProgressSummary {
  stage: MascotStageInfo;
  stageIndex: number;
  nextStage: MascotStageInfo | null;
  focusHours: number;
  nextStageHours: number | null;
  stageProgressPercent: number;
  effectiveXp: number;
  unlocks: MascotUnlocks;
  heatTier: MascotHeatTierInfo;
}

export function computeMascotHeatTier(elapsedSec: number): MascotHeatTierInfo {
  const safe = Math.max(0, Math.floor(elapsedSec));
  if (safe >= 45 * 60) {
    return MASCOT_HEAT_TIERS[2];
  }
  if (safe >= 15 * 60) {
    return MASCOT_HEAT_TIERS[1];
  }
  return MASCOT_HEAT_TIERS[0];
}

export function computeMascotStage(allTimeSec: number): {
  stage: MascotStageInfo;
  stageIndex: number;
  nextStage: MascotStageInfo | null;
  focusHours: number;
  nextStageHours: number | null;
  stageProgressPercent: number;
} {
  const focusHours = Math.max(0, allTimeSec / 3600);
  let stageIndex = 0;
  for (let i = 0; i < MASCOT_STAGES.length; i += 1) {
    if (focusHours >= MASCOT_STAGES[i].minHours) {
      stageIndex = i;
    }
  }

  const stage = MASCOT_STAGES[stageIndex];
  const nextStage = stageIndex + 1 < MASCOT_STAGES.length ? MASCOT_STAGES[stageIndex + 1] : null;
  const nextStageHours = nextStage ? nextStage.minHours : null;

  let stageProgressPercent = 100;
  if (nextStage) {
    const span = Math.max(0.01, nextStage.minHours - stage.minHours);
    stageProgressPercent = Math.max(
      0,
      Math.min(100, Math.round(((focusHours - stage.minHours) / span) * 100)),
    );
  }

  return {
    stage,
    stageIndex,
    nextStage,
    focusHours,
    nextStageHours,
    stageProgressPercent,
  };
}

export function computeMascotUnlocks(
  sessions: FocusSession[],
  distractionEvents: DistractionEvent[],
  precomputedStats?: FocusStatsSummary,
): MascotUnlocks {
  const stats = precomputedStats ?? computeFocusStats(sessions, distractionEvents, []);
  const countable = sessions.filter(isCountableSession);
  const has15MinSession = countable.some((s) => s.elapsedSec >= 15 * 60);
  const has45MinSession = countable.some((s) => s.elapsedSec >= 45 * 60);
  const has60MinSession = countable.some((s) => s.elapsedSec >= 60 * 60);
  const totalHours = stats.allTimeSec / 3600;

  return {
    colors: {
      classic: true,
      ice: stats.totalCompletedSessions >= 3,
      emerald: totalHours >= 5,
      neon: stats.bestStreakDays >= 3,
      solar: has60MinSession || totalHours >= 20,
    },
    accessories: {
      none: true,
      scarf: has15MinSession,
      glasses: has45MinSession,
      headphones: totalHours >= 5,
      helmet: stats.discipline.resistedCount >= 15,
      crown: stats.bestStreakDays >= 7,
    },
  };
}

export function isFlameColorUnlocked(
  color: MascotFlameColor,
  unlocks: MascotUnlocks,
): boolean {
  return Boolean(unlocks.colors[color]);
}

export function isAccessoryUnlocked(
  accessory: MascotAccessory,
  unlocks: MascotUnlocks,
): boolean {
  return Boolean(unlocks.accessories[accessory]);
}

export function computeMascotProgress(
  state: Pick<PublicSyncState, 'activeSession' | 'sessions' | 'distractionEvents' | 'modes' | 'mascot'>,
  nowMs = Date.now(),
): MascotProgressSummary {
  const stats = computeFocusStats(
    state.sessions,
    state.distractionEvents,
    state.modes,
    new Date(nowMs),
  );
  const stageMeta = computeMascotStage(stats.allTimeSec);
  const unlocks = computeMascotUnlocks(state.sessions, state.distractionEvents, stats);

  const mascot: MascotState = state.mascot ?? {
    name: 'Искорка',
    flameColor: 'classic',
    accessory: 'none',
    treats: 0,
    totalFeeds: 0,
    lastFedAt: null,
    totalXp: 0,
  };

  const derivedHistoryXp =
    Math.floor(stats.allTimeSec / 60) * 2 +
    stats.bestStreakDays * 25 +
    stats.discipline.resistedCount * 5 +
    mascot.totalFeeds * 15;
  const effectiveXp = Math.max(mascot.totalXp, derivedHistoryXp);

  const activeSession: ActiveSession | null = state.activeSession;
  let elapsed = 0;
  if (activeSession) {
    if (activeSession.status !== 'running' || !activeSession.lastResumedAt) {
      elapsed = Math.max(0, Math.floor(activeSession.accumulatedElapsedSec));
    } else {
      const resumedMs = Date.parse(activeSession.lastResumedAt);
      const deltaSec = Number.isNaN(resumedMs)
        ? 0
        : Math.max(0, Math.floor((nowMs - resumedMs) / 1000));
      elapsed = Math.max(0, Math.floor(activeSession.accumulatedElapsedSec) + deltaSec);
    }
  }
  const heatTier = computeMascotHeatTier(elapsed);

  return {
    ...stageMeta,
    effectiveXp,
    unlocks,
    heatTier,
  };
}
