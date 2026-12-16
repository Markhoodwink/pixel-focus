import React from 'react';
import { AchievementBadge } from '@pixel-focus/shared';
import { PixelIcon } from '../PixelIcons';
import { PixelBadge, PixelCard } from '../PixelUI';

interface AchievementsGridProps {
  achievements: AchievementBadge[];
  isGlass: boolean;
}

export const AchievementsGrid: React.FC<AchievementsGridProps> = ({
  achievements,
  isGlass,
}) => {
  const unlockedCount = achievements.filter((b) => b.unlocked).length;

  return (
    <PixelCard alt className="p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className={isGlass ? 'text-[17px] font-bold leading-snug' : 'text-[19px] font-bold leading-snug'}>
          Достижения
        </h3>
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
              className={`flex flex-col justify-between gap-2 p-3 transition-colors ${
                isGlass ? 'rounded-2xl border' : 'border-2'
              }`}
              style={{
                borderColor: badge.unlocked
                  ? isGlass
                    ? 'var(--pf-glass-chip-active-border)'
                    : 'var(--pf-accent)'
                  : isGlass
                    ? 'var(--pf-glass-border)'
                    : 'var(--pf-border)',
                background: badge.unlocked
                  ? isGlass
                    ? 'var(--pf-glass-chip-active-bg)'
                    : 'var(--pf-header-bg)'
                  : isGlass
                    ? 'var(--pf-glass-inset-bg)'
                    : 'var(--pf-surface)',
                opacity: badge.unlocked ? 1 : 0.86,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center border ${
                      isGlass ? 'rounded-xl' : ''
                    }`}
                    style={{
                      borderColor: badge.unlocked
                        ? 'var(--pf-accent)'
                        : isGlass
                          ? 'var(--pf-glass-border)'
                          : 'var(--pf-border)',
                      backgroundColor: isGlass ? 'var(--pf-glass-inset-bg)' : 'var(--pf-bg-alt)',
                      color: badge.unlocked ? 'var(--pf-accent)' : 'var(--pf-text-muted)',
                    }}
                  >
                    <PixelIcon id={badge.icon} size={16} />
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
                  className={`h-1.5 w-full overflow-hidden border ${isGlass ? 'rounded-full' : ''}`}
                  style={{
                    borderColor: isGlass ? 'var(--pf-glass-border)' : 'var(--pf-border)',
                    backgroundColor: isGlass ? 'var(--pf-glass-ring-track)' : 'var(--pf-bg-alt)',
                  }}
                >
                  <div
                    className={`h-full transition-all duration-300 ${isGlass ? 'rounded-full' : ''}`}
                    style={{
                      width: `${pct}%`,
                      background: isGlass
                        ? 'linear-gradient(90deg, var(--pf-ring-start, #fbbf24), var(--pf-ring-end, #ff6b00))'
                        : undefined,
                      backgroundColor: isGlass ? undefined : 'var(--pf-accent)',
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
