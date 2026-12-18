import React from 'react';
import { AchievementBadge } from '@pixel-focus/shared';
import { FocusIcon } from '../Icons';
import { PixelCard } from '../PixelUI';

interface AchievementsGridProps {
  achievements: AchievementBadge[];
}

export const AchievementsGrid: React.FC<AchievementsGridProps> = ({ achievements }) => {
  const unlockedCount = achievements.filter((b) => b.unlocked).length;

  return (
    <PixelCard alt className="p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[16px] font-medium leading-snug">Достижения</h3>
        <span className="font-mono-meta text-[12px]" style={{ color: 'var(--pf-text-muted)' }}>
          {unlockedCount} из {achievements.length}
        </span>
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
              className="flex flex-col justify-between gap-2.5 rounded-[10px] border p-3.5 transition-colors"
              style={{
                borderColor: badge.unlocked
                  ? 'var(--pf-glass-chip-active-border)'
                  : 'var(--pf-hairline)',
                backgroundColor: badge.unlocked ? 'var(--pf-surface-raised)' : 'var(--pf-bg)',
                opacity: badge.unlocked ? 1 : 0.85,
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
