import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { SunMoonIcon } from './Icons';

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
  active = false,
}) => {
  return (
    <div className={`bento-card ${active ? 'glass-panel-active' : 'glass-panel'} ${className}`}>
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
  return (
    <span
      className={`pf-glass-badge-${tone} inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[12px] font-semibold leading-snug ${className}`}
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
          borderColor: checked ? 'rgba(255, 158, 0, 0.55)' : 'var(--pf-border)',
          background: checked
            ? 'linear-gradient(135deg, #ff9e00 0%, #ff6b00 100%)'
            : 'var(--pf-glass-inset-bg)',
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
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      style={{
        backgroundColor: 'var(--pf-glass-overlay-bg)',
        backdropFilter: 'blur(12px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto"
        style={{ background: 'var(--pf-glass-modal-bg)' }}
      >
        <div className="glass-card-header flex items-center justify-between gap-2 px-5 py-3.5">
          <h3 className="text-[17px] font-semibold leading-snug">{title}</h3>
          <PixelButton size="sm" onClick={onClose} aria-label="Закрыть">
            ✕
          </PixelButton>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};
