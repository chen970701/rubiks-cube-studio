import { Boxes, Settings2 } from 'lucide-react';
import type { CubeSize } from '../../cube-engine/types';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';

interface MobileTopBarProps {
  readonly onOpenSettings: () => void;
}

/** 移动端顶部栏：Logo、规格切换、设置入口（尽量矮，不放任何快捷键说明） */
export function MobileTopBar({ onOpenSettings }: MobileTopBarProps) {
  const t = useT();
  const size = useCubeStore((s) => s.size);
  const setSize = useCubeStore((s) => s.setSize);
  const busy = useCubeStore((s) => s.busy);

  return (
    <header className="safe-top flex h-12 shrink-0 items-center gap-2 border-b border-[#171c23] bg-[#0e1116]/95 px-3">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#232b36] bg-[#141921]">
          <Boxes className="h-4 w-4 text-sky-400" />
        </div>
        <span className="truncate text-[13px] font-semibold tracking-tight text-slate-100">
          Rubik&apos;s Cube Studio
        </span>
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div
          role="group"
          aria-label="cube size"
          className="flex items-center rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5"
        >
          {([2, 3] as CubeSize[]).map((item) => (
            <button
              key={item}
              type="button"
              disabled={busy}
              onClick={() => setSize(item)}
              className={clsx(
                'touch-press h-9 min-w-[46px] rounded-md px-2 text-[13px] font-medium transition-colors',
                size === item ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500',
                busy && 'cursor-not-allowed opacity-50',
              )}
            >
              {item}×{item}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={t('nav.settings')}
          title={t('nav.settings')}
          className="touch-press flex h-10 w-10 items-center justify-center rounded-lg border border-[#1c222b] bg-[#0d1015] text-slate-300"
        >
          <Settings2 className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
