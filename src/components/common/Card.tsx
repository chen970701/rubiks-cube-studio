import type { ReactNode } from 'react';
import { clsx } from './clsx';

interface CardProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: ReactNode;
  readonly actions?: ReactNode;
  readonly children: ReactNode;
  readonly className?: string;
  readonly bodyClassName?: string;
}

export function Card({
  title,
  subtitle,
  icon,
  actions,
  children,
  className,
  bodyClassName,
}: CardProps) {
  return (
    <section
      className={clsx(
        'rounded-xl border border-[#1c222b] bg-[#11141a]/90 shadow-[0_1px_0_0_rgba(255,255,255,0.03)_inset,0_8px_24px_-12px_rgba(0,0,0,0.8)]',
        className,
      )}
    >
      <header className="flex items-center gap-2.5 border-b border-[#1a2029] px-4 py-3">
        {icon ? <span className="text-sky-400/90">{icon}</span> : null}
        <div className="min-w-0 flex-1">
          <h2 className="text-[13px] font-semibold tracking-wide text-slate-100">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        {actions}
      </header>
      <div className={clsx('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}
