import { CornerUpLeft, CornerUpRight, RotateCcw } from 'lucide-react';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';

/** 移动端常用操作：打乱 / 自动还原（高视觉层级）+ 撤销 / 重做 / 重置 */
export function MobileActions() {
  const t = useT();
  const status = useCubeStore((s) => s.status);
  const runScramble = useCubeStore((s) => s.runScramble);
  const solve = useCubeStore((s) => s.solve);
  const undo = useCubeStore((s) => s.undo);
  const redo = useCubeStore((s) => s.redo);
  const resetCube = useCubeStore((s) => s.resetCube);
  const canUndo = useCubeStore((s) => s.undoStack.length > 0);
  const canRedo = useCubeStore((s) => s.redoStack.length > 0);

  const busy = status === 'SCRAMBLING' || status === 'SOLVING' || status === 'PLAYING';

  /** 自动还原 = 求解 + 立即播放；解法不可用时只保留求解结果提示 */
  const handleAutoSolve = async () => {
    await solve();
    const next = useCubeStore.getState();
    if (
      next.status === 'PAUSED' &&
      next.solution.length > 0 &&
      next.solutionIndex < next.solution.length
    ) {
      next.play();
    }
  };

  const iconButton =
    'touch-press flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#252d38] bg-[#171c24] text-slate-300 disabled:opacity-40';

  return (
    <section className="shrink-0 border-t border-[#171c23] bg-[#0c0f13] px-3 py-2">
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          onClick={runScramble}
          disabled={busy}
          className="touch-press h-12 min-w-0 flex-1 truncate rounded-xl border border-sky-500/40 bg-sky-500/15 px-1.5 text-[12.5px] font-semibold text-sky-200 disabled:opacity-40"
        >
          {status === 'SCRAMBLING' ? t('scramble.busy') : t('mobile.action.scramble')}
        </button>

        <button
          type="button"
          onClick={() => void handleAutoSolve()}
          disabled={busy}
          className="touch-press h-12 min-w-0 flex-1 truncate rounded-xl bg-sky-500/90 px-1.5 text-[12.5px] font-semibold text-slate-950 disabled:bg-sky-500/40 disabled:text-slate-900/60"
        >
          {status === 'SOLVING' ? t('solve.solving') : t('mobile.action.solve')}
        </button>

        <button
          type="button"
          onClick={undo}
          disabled={busy || !canUndo}
          aria-label={t('mobile.action.undo')}
          title={t('mobile.action.undo')}
          className={clsx(iconButton)}
        >
          <CornerUpLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={busy || !canRedo}
          aria-label={t('mobile.action.redo')}
          title={t('mobile.action.redo')}
          className={clsx(iconButton)}
        >
          <CornerUpRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetCube}
          disabled={busy}
          aria-label={t('mobile.action.reset')}
          title={t('mobile.action.reset')}
          className={clsx(iconButton)}
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
