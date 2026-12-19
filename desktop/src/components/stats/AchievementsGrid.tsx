import React, { useMemo, useState } from 'react';
import { AchievementBadge, AchievementCategory } from '@pixel-focus/shared';
import { FocusIcon } from '../Icons';
import { PixelCard } from '../PixelUI';

interface AchievementsGridProps {
  achievements: AchievementBadge[];
}

type StatusFilter = 'all' | 'unlocked' | 'in_progress';
type CategoryFilter = 'all' | AchievementCategory;

const STATUS_TABS: ReadonlyArray<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'unlocked', label: 'Открытые' },
  { id: 'in_progress', label: 'В процессе' },
];

const CATEGORY_TABS: ReadonlyArray<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'focus', label: 'Фокус' },
  { id: 'consistency', label: 'Серии' },
  { id: 'discipline', label: 'Дисциплина' },
  { id: 'rhythm', label: 'Ритм' },
];

export const AchievementsGrid: React.FC<AchievementsGridProps> = ({ achievements }) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');

  const unlockedCount = useMemo(
    () => achievements.filter((b) => b.unlocked).length,
    [achievements],
  );

  const visible = useMemo(() => {
    const filtered = achievements.filter((badge) => {
      if (statusFilter === 'unlocked' && !badge.unlocked) return false;
      if (statusFilter === 'in_progress' && badge.unlocked) return false;
      if (categoryFilter !== 'all' && badge.category !== categoryFilter) return false;
      return true;
    });

    return filtered.slice().sort((a, b) => {
      if (a.unlocked !== b.unlocked) {
        return a.unlocked ? -1 : 1;
      }
      if (!a.unlocked && !b.unlocked) {
        const aRatio = a.progressCurrent / Math.max(1, a.progressTarget);
        const bRatio = b.progressCurrent / Math.max(1, b.progressTarget);
        return bRatio - aRatio;
      }
      return 0;
    });
  }, [achievements, statusFilter, categoryFilter]);

  return (
    <PixelCard alt className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h3 className="text-[16px] font-medium leading-snug">Достижения</h3>
          <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
            {unlockedCount} из {achievements.length}
          </span>
        </div>

        <div
          className="inline-flex rounded-[8px] border p-0.5"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)' }}
          role="group"
          aria-label="Фильтр статуса достижений"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className="rounded-[6px] px-2.5 py-1 text-[12px] font-medium transition-colors"
                style={{
                  backgroundColor: active ? 'var(--pf-surface-raised)' : 'transparent',
                  color: active ? 'var(--pf-text)' : 'var(--pf-text-muted)',
                  border: active ? '1px solid var(--pf-hairline-strong)' : '1px solid transparent',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-1.5">
        {CATEGORY_TABS.map((cat) => {
          const active = categoryFilter === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className="rounded-[7px] border px-2.5 py-1 text-[11px] font-medium transition-colors"
              style={{
                borderColor: active ? 'var(--pf-glass-chip-active-border)' : 'var(--pf-hairline)',
                backgroundColor: active ? 'var(--pf-glass-chip-active-bg)' : 'var(--pf-bg)',
                color: active ? 'var(--pf-accent)' : 'var(--pf-text-muted)',
              }}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {visible.length === 0 ? (
        <div
          className="rounded-[10px] border p-4 text-[13px]"
          style={{ borderColor: 'var(--pf-hairline)', backgroundColor: 'var(--pf-bg)', color: 'var(--pf-text-muted)' }}
        >
          {statusFilter === 'unlocked'
            ? 'Открытых достижений в этой категории пока нет.'
            : 'Все достижения в этой категории уже открыты.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 min-[540px]:grid-cols-2 min-[960px]:grid-cols-3">
          {visible.map((badge) => {
            const pct = Math.min(
              100,
              Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100),
            );
            return (
              <div
                key={badge.id}
                className="flex flex-col justify-between gap-2.5 rounded-[10px] border p-3.5 transition-colors"
                style={{
                  borderColor: badge.unlocked
                    ? 'var(--pf-glass-chip-active-border)'
                    : 'var(--pf-hairline)',
                  backgroundColor: badge.unlocked ? 'var(--pf-surface-raised)' : 'var(--pf-bg)',
                  opacity: badge.unlocked ? 1 : 0.88,
                }}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border"
                    style={{
                      borderColor: badge.unlocked ? 'var(--pf-accent)' : 'var(--pf-hairline)',
                      backgroundColor: 'var(--pf-surface)',
                      color: badge.unlocked ? 'var(--pf-accent)' : 'var(--pf-text-muted)',
                    }}
                  >
                    <FocusIcon id={badge.icon} size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-medium leading-snug">
                      {badge.title}
                    </div>
                    <div
                      className="mt-0.5 text-[12px] leading-snug"
                      style={{ color: 'var(--pf-text-muted)' }}
                    >
                      {badge.description}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div
                    className="h-1 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--pf-glass-ring-track)' }}
                  >
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: badge.unlocked ? 'var(--pf-accent)' : 'var(--pf-text-muted)',
                      }}
                    />
                  </div>
                  <div
                    className="font-mono-meta flex items-center justify-between text-[11px]"
                    style={{ color: 'var(--pf-text-muted)' }}
                  >
                    <span style={{ color: badge.unlocked ? 'var(--pf-success)' : 'var(--pf-text-muted)' }}>
                      {badge.unlocked ? 'Открыто' : 'Прогресс'}
                    </span>
                    <span>
                      {badge.progressCurrent}/{badge.progressTarget}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PixelCard>
  );
};
