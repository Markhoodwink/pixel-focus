import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { useInterfaceStyle } from '../theme/interfaceStyleContext';
import { SunMoonIcon } from './PixelIcons';

type ButtonVariant = 'primary' | 'secondary' | 'neutral' | 'danger';
type ButtonSize = 'xs' | 'sm' | 'md';

interface PixelButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const PixelButton: React.FC<PixelButtonProps> = ({
  variant = 'neutral',
  size = 'md',
  className = '',
  style,
  children,
  ...rest
}) => {
  const interfaceStyle = useInterfaceStyle();

  if (interfaceStyle === 'glass') {
    const glassSizeClass: Record<ButtonSize, string> = {
      xs: 'px-2.5 py-1 text-[12px] font-semibold leading-snug',
      sm: 'px-3.5 py-1.5 text-[13px] font-semibold leading-snug',
      md: 'px-4 py-2.5 text-[14px] font-semibold leading-snug',
    };
    const glassVariantClass: Record<ButtonVariant, string> = {
      primary: 'pf-glass-btn-primary',
      secondary: 'pf-glass-btn-secondary',
      neutral: 'pf-glass-btn-neutral',
      danger: 'pf-glass-btn-danger',
    };
    return (
      <button
        type="button"
        className={`pf-glass-btn inline-flex items-center justify-center gap-1.5 ${glassVariantClass[variant]} ${glassSizeClass[size]} ${className}`}
        style={style}
        {...rest}
      >
        {children}
      </button>
    );
  }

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
      backgroundColor: 'var(--pf-surface)',
      color: 'var(--pf-text)',
    },
    danger: {
      backgroundColor: 'var(--pf-danger)',
      color: '#ffffff',
    },
  };

  const sizeClass: Record<ButtonSize, string> = {
    xs: 'px-2 py-1 text-[13px] font-bold leading-snug',
    sm: 'px-3 py-1.5 text-[14px] font-bold leading-snug',
    md: 'px-4 py-2 text-[15px] font-bold leading-snug',
  };

  return (
    <button
      type="button"
      className={`pixel-btn inline-flex items-center justify-center gap-1.5 ${sizeClass[size]} ${className}`}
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
  active?: boolean;
}

export const PixelCard: React.FC<PixelCardProps> = ({
  children,
  className = '',
  alt = false,
  active = false,
}) => {
  const interfaceStyle = useInterfaceStyle();
  if (interfaceStyle === 'glass') {
    return (
      <div
        className={`bento-card ${active ? 'glass-panel-active' : 'glass-panel'} ${className}`}
      >
        {children}
      </div>
    );
  }
  return (
    <div className={`${alt ? 'pixel-panel-alt' : 'pixel-panel'} ${className}`}>
      {children}
    </div>
  );
};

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
  const interfaceStyle = useInterfaceStyle();

  if (interfaceStyle === 'glass') {
    const glassToneStyle: Record<
      NonNullable<PixelBadgeProps['tone']>,
      React.CSSProperties
    > = {
      accent: {
        backgroundColor: 'rgba(255, 158, 0, 0.16)',
        borderColor: 'rgba(255, 158, 0, 0.36)',
        color: '#fff2cc',
      },
      secondary: {
        backgroundColor: 'rgba(148, 163, 184, 0.16)',
        borderColor: 'rgba(255, 255, 255, 0.14)',
        color: '#e2e8f0',
      },
      success: {
        backgroundColor: 'rgba(0, 240, 255, 0.14)',
        borderColor: 'rgba(0, 240, 255, 0.34)',
        color: '#a5f3fc',
      },
      warning: {
        backgroundColor: 'rgba(255, 107, 0, 0.18)',
        borderColor: 'rgba(255, 158, 0, 0.36)',
        color: '#fed7aa',
      },
      neutral: {
        backgroundColor: 'rgba(255, 255, 255, 0.08)',
        borderColor: 'rgba(255, 255, 255, 0.12)',
        color: '#cbd5e1',
      },
    };

    return (
      <span
        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-semibold leading-snug ${className}`}
        style={glassToneStyle[tone]}
      >
        {children}
      </span>
    );
  }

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
      className={`inline-flex items-center gap-1 whitespace-nowrap border-2 px-2.5 py-0.5 text-[13px] font-bold leading-snug ${className}`}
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
}) => {
  const interfaceStyle = useInterfaceStyle();

  if (interfaceStyle === 'glass') {
    return (
      <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <div className="text-[14px] font-semibold leading-snug">{label}</div>
          {description ? (
            <div className="text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
              {description}
            </div>
          ) : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          onClick={() => onChange(!checked)}
          className="relative h-6 w-11 shrink-0 rounded-full border p-0.5 transition-all duration-150"
          style={{
            borderColor: checked ? 'rgba(255, 158, 0, 0.55)' : 'rgba(255, 255, 255, 0.14)',
            background: checked
              ? 'linear-gradient(135deg, #ff9e00 0%, #ff6b00 100%)'
              : 'rgba(255, 255, 255, 0.08)',
            boxShadow: checked ? '0 0 14px rgba(255, 158, 0, 0.34)' : 'none',
          }}
        >
          <span
            className="block h-4 w-4 rounded-full bg-white shadow transition-transform duration-150"
            style={{
              transform: checked ? 'translateX(20px)' : 'translateX(1px)',
            }}
          />
        </button>
      </label>
    );
  }

  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 py-1">
      <div className="min-w-0">
        <div className="text-[15px] font-bold leading-snug">{label}</div>
        {description ? (
          <div className="text-[14px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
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
            backgroundColor: 'var(--pf-surface)',
            transform: checked ? 'translateX(22px)' : 'translateX(0px)',
            transition: 'transform 90ms steps(2)',
          }}
        />
      </button>
    </label>
  );
};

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
      <SunMoonIcon isDark={isDark} size={15} />
      {!compact ? <span className="hidden min-[420px]:inline">{isDark ? 'Тёмная' : 'Светлая'}</span> : null}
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
  const interfaceStyle = useInterfaceStyle();
  if (!open) return null;

  if (interfaceStyle === 'glass') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
        style={{
          backgroundColor: 'rgba(6, 10, 24, 0.72)',
          backdropFilter: 'blur(10px)',
        }}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div
          className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto"
          style={{ backgroundColor: 'rgba(18, 25, 52, 0.88)' }}
        >
          <div className="pixel-card-header flex items-center justify-between gap-2 px-5 py-3.5">
            <h3 className="text-[17px] font-semibold leading-snug">{title}</h3>
            <PixelButton size="sm" onClick={onClose} aria-label="Закрыть">
              ✕
            </PixelButton>
          </div>
          <div className="p-5">{children}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{ backgroundColor: 'rgba(12, 20, 32, 0.65)' }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="pixel-panel max-h-[90vh] w-full max-w-md overflow-y-auto"
        style={{ backgroundColor: 'var(--pf-surface)' }}
      >
        <div className="pixel-card-header flex items-center justify-between gap-2 px-4 py-3">
          <h3 className="text-[19px] font-bold leading-snug">{title}</h3>
          <PixelButton size="sm" onClick={onClose} aria-label="Закрыть">
            ✕
          </PixelButton>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
};
