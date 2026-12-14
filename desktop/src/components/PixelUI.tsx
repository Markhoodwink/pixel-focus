import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { SunMoonIcon } from './PixelIcons';

type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'danger';

interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

export const PixelButton: React.FC<PixelButtonProps> = ({
  variant = 'neutral',
  size = 'md',
  className = '',
  style,
  children,
  ...rest
}) => {
  const palette: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      backgroundColor: 'var(--pf-accent)',
      color: 'var(--pf-accent-text)',
    },
    secondary: {
      backgroundColor: 'var(--pf-secondary)',
      color: 'var(--pf-secondary-text)',
    },
    neutral: {
      backgroundColor: 'var(--pf-bg)',
      color: 'var(--pf-text)',
    },
    danger: {
      backgroundColor: 'var(--pf-danger)',
      color: '#ffffff',
    },
  };

  const sizeClass =
    size === 'sm' ? 'px-2.5 py-1 text-xs font-bold' : 'px-3.5 py-1.5 text-sm font-bold';

  return (
    <button
      type="button"
      className={`pixel-btn inline-flex items-center justify-center gap-1.5 ${sizeClass} ${className}`}
      style={{ ...palette[variant], ...style }}
      {...rest}
    >
      {children}
    </button>
  );
};

interface PixelCardProps {
  children: React.ReactNode;
  className?: string;
  alt?: boolean;
}

export const PixelCard: React.FC<PixelCardProps> = ({
  children,
  className = '',
  alt = false,
}) => (
  <div className={`${alt ? 'pixel-panel-alt' : 'pixel-panel'} ${className}`}>
    {children}
  </div>
);

interface PixelBadgeProps {
  children: React.ReactNode;
  tone?: 'accent' | 'secondary' | 'success' | 'warning' | 'neutral';
  className?: string;
}

export const PixelBadge: React.FC<PixelBadgeProps> = ({
  children,
  tone = 'neutral',
  className = '',
}) => {
  const toneStyle: Record<NonNullable<PixelBadgeProps['tone']>, React.CSSProperties> = {
    accent: { backgroundColor: 'var(--pf-accent)', color: 'var(--pf-accent-text)' },
    secondary: {
      backgroundColor: 'var(--pf-secondary)',
      color: 'var(--pf-secondary-text)',
    },
    success: { backgroundColor: 'var(--pf-success)', color: '#ffffff' },
    warning: { backgroundColor: 'var(--pf-warning)', color: '#ffffff' },
    neutral: { backgroundColor: 'var(--pf-bg-alt)', color: 'var(--pf-text)' },
  };

  return (
    <span
      className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 text-xs font-bold ${className}`}
      style={{ borderColor: 'var(--pf-border)', ...toneStyle[tone] }}
    >
      {children}
    </span>
  );
};

interface PixelToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}

export const PixelToggle: React.FC<PixelToggleProps> = ({
  checked,
  onChange,
  label,
  description,
}) => (
  <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
    <div>
      <div className="text-sm font-bold">{label}</div>
      {description ? (
        <div className="text-xs" style={{ color: 'var(--pf-text-muted)' }}>
          {description}
        </div>
      ) : null}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="pixel-btn relative h-6 w-12 shrink-0 p-0.5"
      style={{
        backgroundColor: checked ? 'var(--pf-accent)' : 'var(--pf-bg-alt)',
      }}
    >
      <span
        className="block h-4 w-4 border"
        style={{
          borderColor: 'var(--pf-border)',
          backgroundColor: 'var(--pf-bg)',
          transform: checked ? 'translateX(22px)' : 'translateX(0px)',
          transition: 'transform 90ms steps(2)',
        }}
      />
    </button>
  </label>
);

export const SchemeToggleButton: React.FC<{
  colorScheme: ColorScheme;
  onToggle: () => void;
  compact?: boolean;
}> = ({ colorScheme, onToggle, compact = false }) => {
  const isDark = colorScheme === 'dark';
  return (
    <PixelButton
      size="sm"
      variant="neutral"
      onClick={onToggle}
      title={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
    >
      <SunMoonIcon isDark={isDark} size={14} />
      {!compact ? <span>{isDark ? 'Тёмная' : 'Светлая'}</span> : null}
    </PixelButton>
  );
};

interface PixelModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const PixelModal: React.FC<PixelModalProps> = ({
  open,
  title,
  onClose,
  children,
}) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(12, 20, 32, 0.65)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="pixel-panel w-full max-w-md p-4"
        style={{ backgroundColor: 'var(--pf-bg)' }}
      >
        <div
          className="mb-3 flex items-center justify-between border-b-2 pb-2"
          style={{ borderColor: 'var(--pf-border)' }}
        >
          <h3 className="text-base font-bold">{title}</h3>
          <PixelButton size="sm" onClick={onClose} aria-label="Закрыть">
            ✕
          </PixelButton>
        </div>
        {children}
      </div>
    </div>
  );
};
