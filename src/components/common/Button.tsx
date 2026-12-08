import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { clsx } from './clsx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant;
  readonly size?: Size;
  readonly icon?: ReactNode;
  readonly block?: boolean;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-sky-500/90 text-slate-950 hover:bg-sky-400 active:bg-sky-500 disabled:bg-sky-500/40 disabled:text-slate-900/60',
  secondary:
    'bg-[#1a2029] text-slate-200 border border-[#252d38] hover:bg-[#212934] hover:border-[#2f3946] active:bg-[#1a2029]',
  ghost: 'bg-transparent text-slate-300 hover:bg-[#171c24] hover:text-slate-100',
  danger:
    'bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 hover:border-rose-500/45',
};

const SIZES: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-[12px] gap-1.5 rounded-lg',
  md: 'h-9 px-3.5 text-[13px] gap-2 rounded-lg',
  // 触摸目标：高度 44px（移动端主要操作）
  lg: 'h-11 px-4 text-[14px] gap-2 rounded-xl',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  icon,
  block,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={clsx(
        'touch-press inline-flex items-center justify-center font-medium transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/50',
        'disabled:cursor-not-allowed disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        block && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
