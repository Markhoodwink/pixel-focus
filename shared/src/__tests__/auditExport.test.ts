import { describe, expect, it } from 'vitest';
import { buildAuditMarkdownExport, buildNotebookExport } from '../auditExport.js';
import type { ResolveQueueItem } from '../olympiad.js';
import type { DistractionEvent, FocusMode, FocusSession } from '../types.js';

const MODES: FocusMode[] = [
  {
    id: 'm-var',
    name: 'физика — вариант',
    icon: 'target',
    defaultTimerKind: 'timer',
    defaultDurationMinutes: 90,
    workType: 'active',
    physicsSubkind: 'variant',
    perProblemEnabled: true,
    order: 0,
    createdAt: '2026-12-01T08:00:00.000Z',
    updatedAt: '2026-12-01T08:00:00.000Z',
  },
];

describe('auditExport', () => {
  it('generates strictly factual 6-section Markdown AI-audit with zero algorithmic praise', () => {
    const now = new Date(2026, 11, 22, 18, 0, 0);
    const sessions: FocusSession[] = [
      {
        id: 's1',
        modeId: 'm-var',
        modeName: 'физика — вариант',
        modeIcon: 'target',
        timerKind: 'timer',
        targetDurationSec: 5400,
        elapsedSec: 5400,
        status: 'completed',
        startedAt: new Date(2026, 11, 21, 10, 0).toISOString(),
        endedAt: new Date(2026, 11, 21, 11, 30).toISOString(),
        resistedDistractions: 1,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
        workType: 'active',
        isDraft: false,
        olympiadMeta: { olympiad: 'Физтех', yearStage: '2025 закл', variant: 'В2' },
        checkFormat: 'criteria',
        focusQuality: 3,
        fatigueAfter: 2,
        breakContext: 'light_move',
        nextStep: 'Перерешать №4',
        problems: [
          {
            id: 'p1',
            number: '4',
            status: 'unsolved',
            score: 2,
            maxScore: 10,
            errorTags: ['sign_transfer'],
            check30sPassed: false,
            addToResolveQueue: true,
            note: 'Знак в импульсе',
          },
        ],
      },
    ];
    const events: DistractionEvent[] = [
      {
        id: 'fp',
        sessionId: 's1',
        ruleId: 'rule-yt',
        ruleLabel: 'YouTube',
        processName: 'firefox.exe',
        windowTitle: 'Lofi Music - YouTube',
        action: 'false_positive_music',
        classification: 'false_positive_music',
        occurredAt: new Date(2026, 11, 21, 10, 5).toISOString(),
      },
      {
        id: 'tg',
        sessionId: 's1',
        ruleId: 'rule-tg',
        ruleLabel: 'Telegram',
        processName: 'Telegram.exe',
        windowTitle: 'Telegram',
        action: 'resisted',
        classification: 'real',
        occurredAt: new Date(2026, 11, 21, 10, 30).toISOString(),
      },
    ];
    const queue: ResolveQueueItem[] = [
      {
        id: 'rq-1',
        sourceSessionId: 's1',
        createdAt: new Date(2026, 11, 21, 11, 30).toISOString(),
        updatedAt: new Date(2026, 11, 21, 11, 30).toISOString(),
        olympiadLabel: 'Физтех 2025 закл · В2',
        problemNumber: '4',
        originalStatus: 'unsolved',
        errorTags: ['sign_transfer'],
        note: 'Знак в импульсе',
        dueAt: new Date(2026, 11, 28, 11, 30).toISOString(),
        status: 'pending',
        attempts: [],
      },
    ];

    const md = buildAuditMarkdownExport({
      sessions,
      distractionEvents: events,
      modes: MODES,
      resolveQueue: queue,
      settings: { weekdayGoalMin: 120, weekendGoalMin: 240 },
      period: '7d',
      now,
    });

    expect(md).toContain('## 1. Сводка периода и динамика (Δ к прошлому периоду)');
    expect(md).toContain('## 2. Продуктивность по времени суток и типам перерывов');
    expect(md).toContain('## 3. Отвлечения (без белого списка музыки)');
    expect(md).toContain('## 4. Варианты и задачи за период');
    expect(md).toContain('## 5. Срез ошибок и очередь перерешивания');
    expect(md).toContain('## 6. Сырой журнал сессий');
    expect(md).toContain('## 7. Итоги дня и подходы вне таймера');
    expect(md).toContain('Время вне таймера (по памяти)');
    expect(md).toContain('% дней с заполненными итогами дня');
    expect(md).toContain('Исключено событий фоновой музыки (false_positive_music): 1.');
    expect(md).toContain('Физтех 2025 закл · В2');
    expect(md).toContain('Знак / перенос');

    // ZERO algorithmic praise / fluff
    expect(md).not.toContain('Выводы алгоритма');
    expect(md).not.toContain('Отличный темп');
    expect(md).not.toContain('так держать');
    expect(md).not.toContain('Лучше всего работает');
  });

  it('includes structured Daily Wrap-Up table and separate off-timer memory entries', () => {
    const now = new Date(2026, 11, 24, 22, 0, 0);
    const sessions: FocusSession[] = [
      {
        id: 'st-1',
        modeId: 'm-var',
        modeName: 'физика — вариант',
        modeIcon: 'target',
        timerKind: 'timer',
        targetDurationSec: 3600,
        elapsedSec: 3600,
        status: 'completed',
        startedAt: new Date(2026, 11, 24, 16, 0).toISOString(),
        endedAt: new Date(2026, 11, 24, 17, 0).toISOString(),
        resistedDistractions: 0,
        snoozedDistractions: 0,
        hadBrokenDistraction: false,
        workType: 'active',
      },
    ];
    const md = buildAuditMarkdownExport({
      sessions,
      distractionEvents: [],
      modes: MODES,
      settings: { weekdayGoalMin: 120, weekendGoalMin: 240 },
      period: 'today',
      now,
      dailyWrapUps: {
        '2026-12-24': {
          dateKey: '2026-12-24',
          createdAt: '2026-12-24T21:35:00.000Z',
          updatedAt: '2026-12-24T21:35:00.000Z',
          dayOutcome: 'partial',
          energyEvening: 2,
          blockers: ['phone', 'fatigue'],
          offTimerEntries: [
            {
              id: 'off-1',
              modeId: 'm-var',
              modeName: 'физика — вариант',
              workType: 'review',
              durationMin: 30,
              artifact: 'разобрал 2 задачи ЗФТШ',
            },
          ],
          mainResult: 'Закрыл первую половину варианта',
          nextDayFirstStep: 'Добить №3 и №4',
        },
      },
    });
    expect(md).toContain('| Время вне таймера (по памяти) | 30 мин (акт 0м / разб 30м / пасс 0м) |');
    expect(md).toContain('| Фактический итог (таймер + вне таймера) | 1 ч 30 мин (90 мин) |');
    expect(md).toContain('| % дней с заполненными итогами дня | 100% (1/1) |');
    expect(md).toContain('## 7. Итоги дня и подходы вне таймера');
    expect(md).toContain('| 2026-12-24 | 1 ч | 30 мин | Частично | 2 · Норм | Телефон, Недосып / усталость | Закрыл первую половину варианта | Добить №3 и №4 |');
    expect(md).toContain('### Подходы вне таймера (по памяти)');
    expect(md).toContain('| 2026-12-24 | физика — вариант | разб | 30 | разобрал 2 задачи ЗФТШ |');
  });

  it('builds incremental Notebook export containing ONLY items after lastNotebookExportAt', () => {
    const oldSession: FocusSession = {
      id: 's-old',
      modeId: 'm-var',
      modeName: 'физика — вариант',
      modeIcon: 'target',
      timerKind: 'timer',
      targetDurationSec: 5400,
      elapsedSec: 5400,
      status: 'completed',
      startedAt: '2026-12-10T09:00:00.000Z',
      endedAt: '2026-12-10T10:30:00.000Z',
      resistedDistractions: 0,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
      olympiadMeta: { olympiad: 'Росатом', yearStage: '2024' },
      problems: [
        {
          id: 'p-old',
          number: '1',
          status: 'unsolved',
          errorTags: ['no_proof'],
          check30sPassed: false,
          addToResolveQueue: false,
          note: 'Старая задача',
        },
      ],
    };

    const newSession: FocusSession = {
      id: 's-new',
      modeId: 'm-var',
      modeName: 'физика — вариант',
      modeIcon: 'target',
      timerKind: 'timer',
      targetDurationSec: 5400,
      elapsedSec: 5400,
      status: 'completed',
      startedAt: '2026-12-22T09:00:00.000Z',
      endedAt: '2026-12-22T10:30:00.000Z',
      resistedDistractions: 0,
      snoozedDistractions: 0,
      hadBrokenDistraction: false,
      olympiadMeta: { olympiad: 'Физтех', yearStage: '2025' },
      problems: [
        {
          id: 'p-new',
          number: '3',
          status: 'self_fixed',
          errorTags: ['arithmetic_x2'],
          check30sPassed: true,
          addToResolveQueue: true,
          note: 'Забыл двойку',
        },
      ],
    };

    const res = buildNotebookExport({
      sessions: [oldSession, newSession],
      resolveQueue: [],
      lastNotebookExportAt: '2026-12-15T00:00:00.000Z',
    });

    expect(res.count).toBe(1);
    expect(res.text).toContain('2026-12-22 | Физтех 2025 | №3 | Сам испр. | Ошибки: Арифметика / ×2 | Чек 30с: да | Заметка: Забыл двойку');
    expect(res.text).not.toContain('Старая задача');
  });
});
