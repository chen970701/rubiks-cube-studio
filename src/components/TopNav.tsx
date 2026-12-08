import { Boxes, Settings2 } from 'lucide-react';
import type { CubeSize } from '../cube-engine/types';
import { useCubeStore } from '../store/cubeStore';
import { clsx } from './common/clsx';

const STATUS_TEXT: Record<string, { label: string; dot: string }> = {
  IDLE: { label: '空闲', dot: 'bg-slate-500' },
  SCRAMBLING: { label: '打乱中', dot: 'bg-amber-400 animate-pulse' },
  SCRAMBLED: { label: '已打乱', dot: 'bg-amber-400' },
  SOLVING: { label: '求解中', dot: 'bg-sky-400 animate-pulse' },
  PLAYING: { label: '播放中', dot: 'bg-sky-400 animate-pulse' },
  PAUSED: { label: '已暂停', dot: 'bg-sky-400/70' },
  MANUAL: { label: '手动操作', dot: 'bg-emerald-400' },
  SOLVED: { label: '已还原', dot: 'bg-emerald-400' },
  ERROR: { label: '错误', dot: 'bg-rose-400' },
};

interface TopNavProps {
  readonly onOpenSettings: () => void;
}

/** 顶部导航：Logo、规格切换、状态、设置 */
export function TopNav({ onOpenSettings }: TopNavProps) {
  const size = useCubeStore((s) => s.size);
  const setSize = useCubeStore((s) => s.setSize);
  const status = useCubeStore((s) => s.status);
  const busy = useCubeStore((s) => s.busy);

  const info = STATUS_TEXT[status] ?? STATUS_TEXT.IDLE;

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-[#171c23] bg-[#0e1116]/95 px-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232b36] bg-[#141921]">
          <Boxes className="h-4 w-4 text-sky-400" />
        </div>
        <div>
          <div className="text-[14px] font-semibold tracking-tight text-slate-100">
            Rubik&apos;s Cube Studio
          </div>
          <div className="text-[10.5px] text-slate-500">3D 魔方模拟器 · 练习 · 自动求解</div>
        </div>
      </div>

      <div className="mx-auto flex items-center gap-1 rounded-lg border border-[#1c222b] bg-[#0d1015] p-1">
        {([2, 3] as CubeSize[]).map((item) => (
          <button
            key={item}
            type="button"
            disabled={busy}
            onClick={() => setSize(item)}
            className={clsx(
              'h-7 min-w-[56px] rounded-md px-3 text-[12.5px] font-medium transition-colors',
              size === item
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-500 hover:bg-[#161b23] hover:text-slate-200',
              busy && 'cursor-not-allowed opacity-50',
            )}
          >
            {item}×{item}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-[#1c222b] bg-[#0d1015] px-2.5 py-1.5">
          <span className={clsx('h-1.5 w-1.5 rounded-full', info.dot)} />
          <span className="text-[11.5px] text-slate-300">{info.label}</span>
        </div>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#1c222b] bg-[#0d1015] px-2.5 text-[12px] text-slate-300 transition-colors hover:border-[#2a3340] hover:text-slate-100"
        >
          <Settings2 className="h-3.5 w-3.5" />
          设置
        </button>
      </div>
    </header>
  );
}
