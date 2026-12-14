import type { HTMLAttributes, ReactNode } from 'react';

export type RetroCardVariant = 'default' | 'accent' | 'gold' | 'dark';

export interface RetroCardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  variant?: RetroCardVariant;
  rounded?: boolean;
  children: ReactNode;
}

export default function RetroCard({
  title,
  variant = 'default',
  rounded = false,
  className = '',
  children,
  ...rest
}: RetroCardProps) {
  const variantClasses: Record<RetroCardVariant, string> = {
    default: '',
    accent: 'cq-retro-card--accent',
    gold: 'cq-retro-card--gold',
    dark: 'is-dark',
  };

  const classes = [
    'nes-container',
    'cq-retro-card',
    title ? 'with-title' : '',
    rounded ? 'is-rounded' : '',
    variantClasses[variant],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} {...rest}>
      {title ? <p className="title">{title}</p> : null}
      {children}
    </div>
  );
}
