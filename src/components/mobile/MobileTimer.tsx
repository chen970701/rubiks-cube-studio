import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Square } from 'lucide-react';
import { selectBestTime, useHistoryStore } from '../../store/historyStore';
import { formatTime, readElapsedMs, useTimerStore } from '../../store/timerStore';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';

/** 移动端计时器：大号等宽数字，点击数字即可开始 / 暂停 / 继续 */
export function MobileTimer() {
  const t = useT();
  const mode = useTimerStore((s) => s.mode);
  const status = useTimerStore((s) => s.status);
  const setMode = useTimerStore((s) => s.setMode);
  const start = useTimerStore((s) => s.start);
  const pause = useTimerStore((s) => s.pause);
  const resume = useTimerStore((s) => s.resume);
  const stop = useTimerStore((s) => s.stop);
  const reset = useTimerStore((s) => s.reset);
  const lastResultMs = useTimerStore((s) => s.lastResultMs);

  const size = useCubeStore((s) => s.size);
  const records = useHistoryStore((s) => s.records);
  const best = selectBestTime(records, size);

  const [display, setDisplay] = useState('00:00.00');
  const rafRef = useRef(0);

  useEffect(() => {
    const tick = () => {
      setDisplay(formatTime(readElapsedMs(useTimerStore.getState())));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const running = status === 'running';
  const toggle = () => (running ? pause() : status === 'paused' ? resume() : start());

  const statusText = running
    ? t('timer.running')
    : status === 'paused'
      ? t('timer.paused')
      : status === 'stopped'
        ? t('timer.stopped')
        : t('mobile.timer.tap');

  return (
    <section
      aria-label={t('timer.title')}
      className="shrink-0 border-t border-[#171c23] bg-[#0c0f13] px-3 py-2"
    >
      <div className="flex items-stretch gap-2">
        <button
          type="button"
          onClick={toggle}
          className="touch-press flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-[#1c222b] bg-[#0d1015] px-3 py-2 text-left"
        >
          <span className="font-mono text-[28px] font-semibold leading-none tracking-wider text-slate-100 tabular-nums">
            {display}
          </span>
          <span
            className={clsx(
              'mt-1 truncate text-[11px]',
              running ? 'text-sky-300' : 'text-slate-500',
            )}
          >
            {statusText}
          </span>
        </button>

        <button
          type="button"
          onClick={() => stop()}
          disabled={status === 'idle'}
          aria-label={t('timer.stop')}
          title={t('timer.stop')}
          className="touch-press flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-xl border border-[#252d38] bg-[#171c24] text-slate-300 disabled:opacity-40"
        >
          <Square className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={reset}
          aria-label={t('timer.reset')}
          title={t('timer.reset')}
          className="touch-press flex h-11 w-11 shrink-0 items-center justify-center self-center rounded-xl border border-[#252d38] bg-[#171c24] text-slate-300"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 flex items-stretch gap-2">
        <div
          role="group"
          aria-label="timer mode"
          className="flex h-11 shrink-0 items-center rounded-xl border border-[#1c222b] bg-[#0d1015] p-0.5"
        >
          {(['simple', 'speed'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={clsx(
                'touch-press h-full rounded-lg px-3 text-[12.5px] transition-colors',
                mode === item ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500',
              )}
            >
              {item === 'simple' ? t('timer.modeSimple') : t('timer.modeSpeed')}
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-[#1c222b] bg-[#0d1015] px-2.5">
          <span className="truncate text-[10px] text-slate-500">{t('timer.this')}</span>
          <span className="font-mono text-[13px] text-slate-300">
            {lastResultMs === null ? '—' : formatTime(lastResultMs)}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-xl border border-[#1c222b] bg-[#0d1015] px-2.5">
          <span className="truncate text-[10px] text-slate-500">
            {t('mobile.timer.best', { size })}
          </span>
          <span className="font-mono text-[13px] text-sky-300">
            {best === null ? '—' : formatTime(best)}
          </span>
        </div>
      </div>
    </section>
  );
}
