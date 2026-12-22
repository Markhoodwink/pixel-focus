import React from 'react';
import { ColorScheme } from '@pixel-focus/shared';
import { CloseIcon, SunMoonIcon } from './Icons';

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
  const sizeClass: Record<ButtonSize, string> = {
    xs: 'h-7 px-2.5 text-[12px] leading-none',
    sm: 'h-8 px-3 text-[13px] leading-none',
    md: 'h-10 px-4 text-[14px] leading-none',
  };
  const variantClass: Record<ButtonVariant, string> = {
    primary: 'pf-glass-btn-primary',
    secondary: 'pf-glass-btn-secondary',
    neutral: 'pf-glass-btn-neutral',
    danger: 'pf-glass-btn-danger',
  };

  return (
    <button
      type="button"
      className={`pf-glass-btn inline-flex items-center justify-center gap-1.5 ${variantClass[variant]} ${sizeClass[size]} ${className}`}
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
  style?: React.CSSProperties;
}

export const PixelCard: React.FC<PixelCardProps> = ({
  children,
  className = '',
  active = false,
  style,
}) => {
  return (
    <div
      className={`bento-card ${active ? 'glass-panel-active' : 'glass-panel'} ${className}`}
      style={style}
    >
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
      className={`pf-glass-badge-${tone} inline-flex items-center gap-1.5 whitespace-nowrap rounded-[6px] border px-2 py-0.5 text-[12px] font-medium leading-4 ${className}`}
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
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1">
      <div className="min-w-0">
        <div className="text-[14px] font-medium leading-snug">{label}</div>
        {description ? (
          <div className="mt-0.5 text-[13px] leading-relaxed" style={{ color: 'var(--pf-text-muted)' }}>
            {description}
          </div>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative h-6 w-11 shrink-0 rounded-full border p-0.5 transition-[background-color,border-color] duration-150"
        style={{
          borderColor: checked ? 'var(--pf-accent)' : 'var(--pf-hairline-strong)',
          backgroundColor: checked ? 'var(--pf-accent)' : 'var(--pf-surface-raised)',
        }}
      >
        <span
          className="block h-4 w-4 rounded-full shadow-sm transition-transform duration-150"
          style={{
            backgroundColor: checked ? 'var(--pf-btn-primary-text)' : '#ffffff',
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
      <SunMoonIcon isDark={isDark} size={16} />
      {!compact ? <span className="hidden min-[420px]:inline">{isDark ? 'Тёмная' : 'Светлая'}</span> : null}
    </PixelButton>
  );
};

interface PixelModalProps {
  open: boolean;
  title: string;
  size?: 'md' | 'lg';
  onClose: () => void;
  children: React.ReactNode;
}

export const PixelModal: React.FC<PixelModalProps> = ({
  open,
  title,
  size = 'md',
  onClose,
  children,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        backgroundColor: 'var(--pf-glass-overlay-bg)',
        backdropFilter: 'blur(6px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`max-h-[90vh] w-full ${size === 'lg' ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-[14px] border`}
        style={{
          backgroundColor: 'var(--pf-surface)',
          borderColor: 'var(--pf-hairline-strong)',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.24)',
        }}
      >
        <div className="glass-card-header flex items-center justify-between gap-2 px-5 py-3.5">
          <h3 className="text-[16px] font-medium leading-snug">{title}</h3>
          <PixelButton size="xs" variant="neutral" onClick={onClose} aria-label="Закрыть" className="w-7 shrink-0 !p-0">
            <CloseIcon size={15} />
          </PixelButton>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};
