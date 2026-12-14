import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type RetroButtonVariant = 'default' | 'primary' | 'success' | 'warning' | 'error';
export type RetroButtonSize = 'sm' | 'md';

export interface RetroButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: RetroButtonVariant;
  size?: RetroButtonSize;
  fullWidth?: boolean;
  children: ReactNode;
}

const VARIANT_MAP: Record<RetroButtonVariant, string> = {
  default: '',
  primary: 'is-primary',
  success: 'is-success',
  warning: 'is-warning',
  error: 'is-error',
};

export default function RetroButton({
  variant = 'default',
  size = 'md',
  fullWidth = false,
  disabled = false,
  type = 'button',
  className = '',
  children,
  ...rest
}: RetroButtonProps) {
  const classes = [
    'nes-btn',
    'cq-retro-btn',
    size === 'sm' ? 'cq-retro-btn--sm' : 'cq-retro-btn--md',
    disabled ? 'is-disabled' : VARIANT_MAP[variant],
    fullWidth ? 'w-full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button type={type} disabled={disabled} className={classes} {...rest}>
      {children}
    </button>
  );
}
