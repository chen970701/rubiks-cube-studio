import { AlertCircle, Layers, Loader2 } from 'lucide-react';
import { useCubeStore } from '../store/cubeStore';
import { clsx } from './common/clsx';

/** 底部操作栏：队列状态、错误信息与操作提示 */
export function BottomBar() {
  const status = useCubeStore((s) => s.status);
  const pending = useCubeStore((s) => s.pending);
  const busy = useCubeStore((s) => s.busy);
  const error = useCubeStore((s) => s.error);
  const clearError = useCubeStore((s) => s.clearError);
  const size = useCubeStore((s) => s.size);

  return (
    <footer className="flex h-9 shrink-0 items-center gap-4 border-t border-[#171c23] bg-[#0e1116]/95 px-5 text-[11.5px] text-slate-500">
      <div className="flex items-center gap-1.5">
        <Layers className="h-3.5 w-3.5 text-slate-600" />
        <span>
          {size}×{size} 魔方
        </span>
      </div>

      <div className="h-3 w-px bg-[#1c222b]" />

      <div className="flex items-center gap-1.5">
        {busy ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            <span className="text-slate-300">执行中{pending > 0 ? ` · 队列 ${pending}` : ''}</span>
          </>
        ) : (
          <span>就绪</span>
        )}
      </div>

      <div className="h-3 w-px bg-[#1c222b]" />

      <span className="hidden text-slate-600 md:inline">
        状态机：{status}
      </span>

      {error ? (
        <div className="ml-auto flex items-center gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-200">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="max-w-md truncate">{error}</span>
          <button
            type="button"
            onClick={clearError}
            className={clsx('text-[11px] text-rose-300 underline-offset-2 hover:underline')}
          >
            关闭
          </button>
        </div>
      ) : (
        <div className="ml-auto hidden text-slate-600 lg:block">
          键盘：R L U D F B 转动 · Shift 逆时针 · {size === 3 ? 'M E S 中间层 · ' : ''}空格计时 · Z/Y 撤销重做
        </div>
      )}
    </footer>
  );
}
