import { AlertCircle, Layers, Loader2 } from 'lucide-react';
import { useCubeStore } from '../store/cubeStore';
import { useT } from '../i18n';
import { clsx } from './common/clsx';

/** 底部操作栏：队列状态、错误信息与操作提示 */
export function BottomBar() {
  const t = useT();
  const status = useCubeStore((s) => s.status);
  const pending = useCubeStore((s) => s.pending);
  const busy = useCubeStore((s) => s.busy);
  const error = useCubeStore((s) => s.error);
  const clearError = useCubeStore((s) => s.clearError);
  const size = useCubeStore((s) => s.size);

  const errorText = error ? (error.key ? t(error.key, error.params) : (error.text ?? '')) : null;

  return (
    <footer className="flex h-9 shrink-0 items-center gap-4 border-t border-[#171c23] bg-[#0e1116]/95 px-5 text-[11.5px] text-slate-500">
      <div className="flex items-center gap-1.5">
        <Layers className="h-3.5 w-3.5 text-slate-600" />
        <span>{t('bottom.cube', { size })}</span>
      </div>

      <div className="h-3 w-px bg-[#1c222b]" />

      <div className="flex items-center gap-1.5">
        {busy ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
            <span className="text-slate-300">
              {t('bottom.busy')}
              {pending > 0 ? ` · ${t('bottom.queue', { n: pending })}` : ''}
            </span>
          </>
        ) : (
          <span>{t('bottom.ready')}</span>
        )}
      </div>

      <div className="h-3 w-px bg-[#1c222b]" />

      <span className="hidden text-slate-600 md:inline">
        {t('bottom.stateMachine', { status })}
      </span>

      {errorText ? (
        <div className="ml-auto flex items-center gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-200">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span className="max-w-md truncate">{errorText}</span>
          <button
            type="button"
            onClick={clearError}
            className={clsx('text-[11px] text-rose-300 underline-offset-2 hover:underline')}
          >
            {t('bottom.close')}
          </button>
        </div>
      ) : (
        <div className="ml-auto hidden text-slate-600 lg:block">
          {t('bottom.hint')}
          {size === 3 ? ` · ${t('bottom.hintSlice')}` : ''}
        </div>
      )}
    </footer>
  );
}
