import { Cpu, Pause, Play, SkipBack, SkipForward, LogOut, RotateCcw, Loader2 } from 'lucide-react';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore, type PlaybackSpeed } from '../../store/settingsStore';
import { useT, type MessageKey } from '../../i18n';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

const SPEEDS: { readonly key: PlaybackSpeed; readonly labelKey: MessageKey }[] = [
  { key: 'slow', labelKey: 'settings.speed.slow' },
  { key: 'normal', labelKey: 'settings.speed.normal' },
  { key: 'fast', labelKey: 'settings.speed.fast' },
];

/** 还原控制面板：一键求解 + 分步播放 */
export function SolveCard() {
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

  return (
    <Card
      title={t('solve.title')}
      subtitle={
        hasSolution
          ? t('solve.subtitle', { algorithm, ms: elapsedMs.toFixed(0) })
          : t('solve.subtitleIdle')
      }
      icon={<Cpu className="h-4 w-4" />}
    >
      <Button
        variant="primary"
        block
        onClick={() => void solve()}
        disabled={isSolving || status === 'SCRAMBLING' || isPlaying}
        icon={isSolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cpu className="h-4 w-4" />}
      >
        {isSolving ? t('solve.solving') : hasSolution ? t('solve.resolve') : t('solve.button')}
      </Button>

      {hasSolution ? (
        <>
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>{t('solve.progress', { index, total: solution.length })}</span>
              <span>{t('solve.remaining', { n: remaining })}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1a2029]">
              <div
                className="h-full rounded-full bg-sky-500 transition-[width] duration-200"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1.5">
            <Button
              size="sm"
              onClick={stepBackward}
              disabled={isPlaying || index <= 0}
              icon={<SkipBack className="h-3.5 w-3.5" />}
              title={t('solve.prev')}
            >
              {t('solve.prev')}
            </Button>
            <Button
              size="sm"
              variant={isPlaying ? 'secondary' : 'primary'}
              onClick={isPlaying ? pause : play}
              disabled={!isPlaying && index >= solution.length}
              icon={isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            >
              {isPlaying
                ? t('solve.pause')
                : index > 0 && index < solution.length
                  ? t('solve.resume')
                  : t('solve.play')}
            </Button>
            <Button
              size="sm"
              onClick={stepForward}
              disabled={isPlaying || index >= solution.length}
              icon={<SkipForward className="h-3.5 w-3.5" />}
              title={t('solve.next')}
            >
              {t('solve.next')}
            </Button>
            <Button
              size="sm"
              onClick={resetPlayback}
              disabled={isPlaying || index === 0}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              title={t('solve.resetTitle')}
            >
              {t('solve.reset')}
            </Button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5">
              {SPEEDS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSpeed(item.key)}
                  className={`h-6 rounded-md px-2 text-[11.5px] transition-colors ${
                    speed === item.key
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" onClick={exitPlayback} icon={<LogOut className="h-3.5 w-3.5" />}>
              {t('solve.exit')}
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">{t('solve.emptyHint')}</p>
      )}
    </Card>
  );
}
