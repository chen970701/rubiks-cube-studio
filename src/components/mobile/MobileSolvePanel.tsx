import { Cpu, Loader2, LogOut } from 'lucide-react';
import { moveToString } from '../../cube-engine';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore, type PlaybackSpeed } from '../../store/settingsStore';
import { useT, type MessageKey } from '../../i18n';
import { Button } from '../common/Button';
import { clsx } from '../common/clsx';

const SPEEDS: { readonly key: PlaybackSpeed; readonly labelKey: MessageKey }[] = [
  { key: 'slow', labelKey: 'settings.speed.slow' },
  { key: 'normal', labelKey: 'settings.speed.normal' },
  { key: 'fast', labelKey: 'settings.speed.fast' },
];

/** 移动端求解面板：一键求解、分步播放、当前步骤、播放速度 */
export function MobileSolvePanel() {
  const t = useT();
  const status = useCubeStore((s) => s.status);
  const solution = useCubeStore((s) => s.solution);
  const index = useCubeStore((s) => s.solutionIndex);
  const algorithm = useCubeStore((s) => s.solutionAlgorithm);
  const elapsedMs = useCubeStore((s) => s.solutionElapsedMs);
  const solve = useCubeStore((s) => s.solve);
  const play = useCubeStore((s) => s.play);
  const pause = useCubeStore((s) => s.pause);
  const stepForward = useCubeStore((s) => s.stepForward);
  const stepBackward = useCubeStore((s) => s.stepBackward);
  const resetPlayback = useCubeStore((s) => s.resetPlayback);
  const exitPlayback = useCubeStore((s) => s.exitPlayback);
  const speed = useSettingsStore((s) => s.playbackSpeed);
  const setSpeed = useSettingsStore((s) => s.setPlaybackSpeed);

  const hasSolution = solution.length > 0;
  const isPlaying = status === 'PLAYING';
  const isSolving = status === 'SOLVING';
  const remaining = Math.max(0, solution.length - index);
  const progress = solution.length > 0 ? (index / solution.length) * 100 : 0;
  const currentMove =
    hasSolution && index < solution.length ? moveToString(solution[index]) : null;

  return (
    <div className="space-y-3">
      <Button
        variant="primary"
        size="lg"
        block
        onClick={() => void solve()}
        disabled={isSolving || status === 'SCRAMBLING' || isPlaying}
        icon={isSolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cpu className="h-4 w-4" />}
      >
        {isSolving ? t('solve.solving') : hasSolution ? t('solve.resolve') : t('solve.button')}
      </Button>

      {hasSolution ? (
        <>
          <div className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3">
            <div className="flex items-center justify-between text-[11.5px] text-slate-500">
              <span>{t('solve.progress', { index, total: solution.length })}</span>
              <span>{t('solve.remaining', { n: remaining })}</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1a2029]">
              <div
                className="h-full rounded-full bg-sky-500 transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[11.5px] text-slate-500">{t('formula.current')}</span>
              <span className="font-mono text-[20px] font-semibold text-sky-300">
                {currentMove ?? '—'}
              </span>
            </div>
            <p className="mt-2 truncate text-[11px] text-slate-600">
              {t('solve.subtitle', { algorithm, ms: elapsedMs.toFixed(0) })}
            </p>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <Button size="lg" className="px-1" onClick={stepBackward} disabled={isPlaying || index <= 0}>
              {t('solve.prev')}
            </Button>
            <Button
              size="lg"
              className="px-1"
              variant={isPlaying ? 'secondary' : 'primary'}
              onClick={isPlaying ? pause : play}
              disabled={!isPlaying && index >= solution.length}
            >
              {isPlaying
                ? t('solve.pause')
                : index > 0 && index < solution.length
                  ? t('solve.resume')
                  : t('solve.play')}
            </Button>
            <Button
              size="lg"
              className="px-1"
              onClick={stepForward}
              disabled={isPlaying || index >= solution.length}
            >
              {t('solve.next')}
            </Button>
            <Button
              size="lg"
              className="px-1"
              onClick={resetPlayback}
              disabled={isPlaying || index === 0}
            >
              {t('solve.reset')}
            </Button>
          </div>

          <div className="flex items-stretch gap-2">
            <div
              role="group"
              aria-label={t('settings.playbackLabel')}
              className="flex h-11 min-w-0 flex-1 items-center rounded-xl border border-[#1c222b] bg-[#0d1015] p-0.5"
            >
              {SPEEDS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSpeed(item.key)}
                  className={clsx(
                    'touch-press h-full min-w-0 flex-1 truncate rounded-lg text-[12.5px] transition-colors',
                    speed === item.key ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500',
                  )}
                >
                  {t(item.labelKey)}
                </button>
              ))}
            </div>
            <Button
              size="lg"
              variant="ghost"
              onClick={exitPlayback}
              icon={<LogOut className="h-4 w-4" />}
              className="shrink-0 border border-[#1c222b]"
            >
              {t('solve.exit')}
            </Button>
          </div>
        </>
      ) : (
        <p className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3 text-[12px] leading-relaxed text-slate-500">
          {t('solve.emptyHint')}
        </p>
      )}
    </div>
  );
}
