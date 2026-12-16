import React from 'react';
import { AchievementBadge } from '@pixel-focus/shared';
import { FocusIcon } from '../Icons';
import { PixelBadge, PixelCard } from '../PixelUI';

interface AchievementsGridProps {
  achievements: AchievementBadge[];
}

export const AchievementsGrid: React.FC<AchievementsGridProps> = ({ achievements }) => {
  const unlockedCount = achievements.filter((b) => b.unlocked).length;

  return (
    <PixelCard alt className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[17px] font-bold leading-snug">Достижения</h3>
        <PixelBadge tone={unlockedCount > 0 ? 'accent' : 'neutral'}>
          {unlockedCount} из {achievements.length}
        </PixelBadge>
      </div>

      <div className="grid grid-cols-1 gap-2.5 min-[540px]:grid-cols-2 min-[960px]:grid-cols-3">
        {achievements.map((badge) => {
          const pct = Math.min(
            100,
            Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100),
          );
          return (
            <div
              key={badge.id}
              className="flex flex-col justify-between gap-2 rounded-2xl border p-3 transition-colors"
              style={{
                borderColor: badge.unlocked
                  ? 'var(--pf-glass-chip-active-border)'
                  : 'var(--pf-glass-border)',
                background: badge.unlocked
                  ? 'var(--pf-glass-chip-active-bg)'
                  : 'var(--pf-glass-inset-bg)',
                opacity: badge.unlocked ? 1 : 0.86,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                    style={{
                      borderColor: badge.unlocked
                        ? 'var(--pf-accent)'
                        : 'var(--pf-glass-border)',
                      backgroundColor: 'var(--pf-glass-inset-bg)',
                      color: badge.unlocked ? 'var(--pf-accent)' : 'var(--pf-text-muted)',
                    }}
                  >
                    <FocusIcon id={badge.icon} size={16} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[14px] font-bold leading-snug">
                      {badge.title}
                    </div>
                    <div
                      className="text-[12px] leading-snug"
                      style={{ color: 'var(--pf-text-muted)' }}
                    >
                      {badge.description}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full border"
                  style={{
                    borderColor: 'var(--pf-glass-border)',
                    backgroundColor: 'var(--pf-glass-ring-track)',
                  }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      background:
                        'linear-gradient(90deg, var(--pf-ring-start, #fbbf24), var(--pf-ring-end, #ff6b00))',
                    }}
                  />
                </div>
                <div
                  className="flex items-center justify-between text-[11px] font-semibold tabular-nums"
                  style={{ color: 'var(--pf-text-muted)' }}
                >
                  <span>{badge.unlocked ? 'Открыто' : 'Прогресс'}</span>
                  <span>
                    {badge.progressCurrent}/{badge.progressTarget}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </PixelCard>
  );
};
