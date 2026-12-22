import { describe, expect, it } from 'vitest';
import {
  applyMutation,
  createInitialSyncState,
  getMissingPhysicsTemplates,
  getResolveOverdueState,
  inferWorkType,
  toPublicSyncState,
} from '../index.js';

describe('Olympiad taxonomy, session review drafts, and resolve queue', () => {
  it('infers workType from explicit field, physicsSubkind, and Russian mode names', () => {
    expect(inferWorkType({ name: 'Любой режим', workType: 'passive' })).toBe('passive');
    expect(inferWorkType({ name: 'физика', physicsSubkind: 'review' })).toBe('review');
    expect(inferWorkType({ name: 'физика', physicsSubkind: 'lecture' })).toBe('passive');
    expect(inferWorkType({ name: 'физика — разбор/ошибки' })).toBe('review');
    expect(inferWorkType({ name: 'Веб по оптике' })).toBe('passive');
    expect(inferWorkType({ name: 'Матан' })).toBe('active');
    expect(inferWorkType(null)).toBe('active');
  });

  it('returns only missing physics templates without duplicates', () => {
    const first = getMissingPhysicsTemplates([]);
    expect(first).toHaveLength(4);
    const partial = getMissingPhysicsTemplates([
      { name: 'физика — вариант', physicsSubkind: 'variant' },
      { name: 'Физика — задачи' },
    ]);
    expect(partial.map((t) => t.physicsSubkind)).toEqual(['review', 'lecture']);
  });

  it('marks finished sessions >=60s as drafts, clears draft via session:updateReview, and deduplicates resolveQueue entries', () => {
    let state = createInitialSyncState('2026-12-22T10:00:00.000Z');
    state = applyMutation(state, {
      id: 'm-mode',
      timestamp: '2026-12-22T10:00:00.000Z',
      clientId: 'pc',
      type: 'mode:create',
      payload: {
        mode: {
          id: 'mode-phys-var',
          name: 'физика — вариант',
          icon: 'target',
          defaultTimerKind: 'timer',
          defaultDurationMinutes: 90,
          workType: 'active',
          physicsSubkind: 'variant',
          perProblemEnabled: true,
          order: 0,
          createdAt: '2026-12-22T10:00:00.000Z',
          updatedAt: '2026-12-22T10:00:00.000Z',
        },
      },
    }).state;

    state = applyMutation(state, {
      id: 'm-start',
      timestamp: '2026-12-22T10:01:00.000Z',
      clientId: 'pc',
      type: 'session:start',
      payload: {
        session: {
          id: 'sess-phys-1',
          modeId: 'mode-phys-var',
          modeName: 'физика — вариант',
          modeIcon: 'target',
          timerKind: 'timer',
          targetDurationSec: 5400,
          status: 'running',
          startedAt: '2026-12-22T10:01:00.000Z',
          lastResumedAt: '2026-12-22T10:01:00.000Z',
          accumulatedElapsedSec: 0,
          resistedDistractions: 0,
          snoozedDistractions: 0,
          workType: 'active',
        },
      },
    }).state;

    state = applyMutation(state, {
      id: 'm-finish',
      timestamp: '2026-12-22T11:31:00.000Z',
      clientId: 'pc',
      type: 'session:finish',
      payload: {
        sessionId: 'sess-phys-1',
        endedAt: '2026-12-22T11:31:00.000Z',
        elapsedSec: 5400,
        status: 'completed',
      },
    }).state;

    expect(state.sessions[0]?.isDraft).toBe(true);
    expect(state.sessions[0]?.workType).toBe('active');

    const reviewPayload = {
      sessionId: 'sess-phys-1',
      olympiadMeta: { olympiad: 'Физтех' as const, yearStage: '2025 закл', variant: 'В2' },
      checkFormat: 'criteria' as const,
      focusQuality: 3 as const,
      fatigueAfter: 2 as const,
      breakContext: 'light_move' as const,
      nextStep: 'Повторить момент инерции',
      problems: [
        {
          id: 'p1',
          number: '1',
          status: 'solved_clean' as const,
          errorTags: [],
          check30sPassed: true,
          addToResolveQueue: false,
        },
        {
          id: 'p2',
          number: '2',
          status: 'unsolved' as const,
          score: 3,
          maxScore: 10,
          errorTags: ['sign_transfer' as const],
          check30sPassed: false,
          addToResolveQueue: true,
          resolveDelayDays: 7 as const,
          note: 'Потерял минус',
        },
        {
          id: 'p3',
          number: '3',
          status: 'self_fixed' as const,
          errorTags: ['arithmetic_x2' as const],
          check30sPassed: true,
          addToResolveQueue: true,
          resolveDelayDays: 14 as const,
        },
      ],
      isDraft: false,
    };

    state = applyMutation(state, {
      id: 'm-review-1',
      timestamp: '2026-12-22T11:32:00.000Z',
      clientId: 'pc',
      type: 'session:updateReview',
      payload: reviewPayload,
    }).state;

    expect(state.sessions[0]?.isDraft).toBe(false);
    expect(state.sessions[0]?.olympiadMeta?.olympiad).toBe('Физтех');
    expect(state.resolveQueue).toHaveLength(2);

    // Re-saving same review updates existing items without creating duplicates
    state = applyMutation(state, {
      id: 'm-review-2',
      timestamp: '2026-12-22T11:35:00.000Z',
      clientId: 'pc',
      type: 'session:updateReview',
      payload: reviewPayload,
    }).state;

    expect(state.resolveQueue).toHaveLength(2);
    const p2Item = state.resolveQueue!.find((q) => q.problemNumber === '2')!;
    expect(p2Item.olympiadLabel).toBe('Физтех 2025 закл · В2');

    // Failed retry keeps pending and bumps dueAt by +7 days
    state = applyMutation(state, {
      id: 'm-att-fail',
      timestamp: '2026-12-29T12:00:00.000Z',
      clientId: 'pc',
      type: 'resolveQueue:attempt',
      payload: { itemId: p2Item.id, result: 'failed', nextDelayDays: 7 },
    }).state;
    const afterFail = state.resolveQueue!.find((q) => q.id === p2Item.id)!;
    expect(afterFail.status).toBe('pending');
    expect(afterFail.attempts).toHaveLength(1);
    expect(afterFail.dueAt.slice(0, 10)).toBe('2027-01-05');

    // Self-solved marks resolved
    state = applyMutation(state, {
      id: 'm-att-ok',
      timestamp: '2027-01-05T12:00:00.000Z',
      clientId: 'pc',
      type: 'resolveQueue:attempt',
      payload: { itemId: p2Item.id, result: 'solved_self' },
    }).state;
    const afterOk = state.resolveQueue!.find((q) => q.id === p2Item.id)!;
    expect(afterOk.status).toBe('resolved');
    expect(afterOk.attempts).toHaveLength(2);
  });

  it('handles overdue >14d detection and backward-compatible legacy state without resolveQueue', () => {
    const overdue = getResolveOverdueState(
      {
        createdAt: '2026-12-01T10:00:00.000Z',
        dueAt: '2026-12-08T10:00:00.000Z',
        status: 'pending',
      },
      Date.parse('2026-12-22T12:00:00.000Z'),
    );
    expect(overdue.isOverdue).toBe(true);
    expect(overdue.isOver14Days).toBe(true);

    const legacy = createInitialSyncState('2026-12-01T10:00:00.000Z');
    delete (legacy as Partial<typeof legacy>).resolveQueue;
    const pub = toPublicSyncState(legacy);
    expect(pub.resolveQueue).toEqual([]);
  });
});
