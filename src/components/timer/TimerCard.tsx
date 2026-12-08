import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Square, Timer as TimerIcon } from 'lucide-react';
import { selectBestTime, useHistoryStore } from '../../store/historyStore';
import { formatTime, readElapsedMs, useTimerStore } from '../../store/timerStore';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

/** 计时器面板：简单计时 + 竞速计时 */
export function TimerCard() {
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
      const state = useTimerStore.getState();
      setDisplay(formatTime(readElapsedMs(state)));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const running = status === 'running';

  return (
    <Card
      title={t('timer.title')}
      subtitle={`${size}×${size} · ${mode === 'speed' ? t('timer.subtitleSpeed') : t('timer.subtitleSimple')}`}
      icon={<TimerIcon className="h-4 w-4" />}
      actions={
        <div className="flex rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5">
          {(['simple', 'speed'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setMode(item)}
              className={`h-6 rounded-md px-2 text-[11.5px] transition-colors ${
                mode === item ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {item === 'simple' ? t('timer.modeSimple') : t('timer.modeSpeed')}
            </button>
          ))}
        </div>
      }
    >
      <div className="rounded-lg border border-[#1c222b] bg-[#0d1015] py-4 text-center">
        <div className="font-mono text-[30px] font-semibold tracking-wider text-slate-100 tabular-nums">
          {display}
        </div>
        <div className="mt-1 text-[11px] text-slate-500">
          {running
            ? t('timer.running')
            : status === 'paused'
              ? t('timer.paused')
              : status === 'stopped'
                ? t('timer.stopped')
                : t('timer.idle')}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1.5">
        <Button
          size="sm"
          variant="primary"
          onClick={() => (running ? pause() : status === 'paused' ? resume() : start())}
          icon={running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        >
          {running ? t('timer.pause') : status === 'paused' ? t('timer.resume') : t('timer.start')}
        </Button>
        <Button size="sm" onClick={() => stop()} disabled={status === 'idle'} icon={<Square className="h-3.5 w-3.5" />}>
          {t('timer.stop')}
        </Button>
        <Button size="sm" onClick={reset} icon={<RotateCcw className="h-3.5 w-3.5" />}>
          {t('timer.reset')}
        </Button>
        <div className="flex flex-col justify-center rounded-lg border border-[#1c222b] bg-[#0d1015] px-2 text-center">
          <span className="text-[10px] text-slate-500">{t('timer.this')}</span>
          <span className="font-mono text-[12px] text-slate-300">
            {lastResultMs === null ? '—' : formatTime(lastResultMs)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between rounded-lg border border-[#1c222b] bg-[#0d1015] px-3 py-2">
        <span className="text-[11.5px] text-slate-500">{t('timer.best', { size })}</span>
        <span className="font-mono text-[13px] text-sky-300">
          {best === null ? '—' : formatTime(best)}
        </span>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">{t('timer.hint')}</p>
    </Card>
  );
}
