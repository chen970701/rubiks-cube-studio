import { Cpu, Pause, Play, SkipBack, SkipForward, LogOut, RotateCcw, Loader2 } from 'lucide-react';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore, type PlaybackSpeed } from '../../store/settingsStore';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

const SPEEDS: { readonly key: PlaybackSpeed; readonly label: string }[] = [
  { key: 'slow', label: '慢速' },
  { key: 'normal', label: '正常' },
  { key: 'fast', label: '快速' },
];

/** 还原控制面板：一键求解 + 分步播放 */
export function SolveCard() {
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
      title="还原控制"
      subtitle={hasSolution ? `${algorithm} · 耗时 ${elapsedMs.toFixed(0)}ms` : 'Kociemba / IDA* 自动求解'}
      icon={<Cpu className="h-4 w-4" />}
    >
      <Button
        variant="primary"
        block
        onClick={() => void solve()}
        disabled={isSolving || status === 'SCRAMBLING' || isPlaying}
        icon={isSolving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Cpu className="h-4 w-4" />}
      >
        {isSolving ? '计算解法中…' : hasSolution ? '重新求解' : '自动还原'}
      </Button>

      {hasSolution ? (
        <>
          <div className="mt-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span>
                进度 {index} / {solution.length}
              </span>
              <span>剩余 {remaining} 步</span>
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
              title="上一步"
            >
              上一步
            </Button>
            <Button
              size="sm"
              variant={isPlaying ? 'secondary' : 'primary'}
              onClick={isPlaying ? pause : play}
              disabled={!isPlaying && index >= solution.length}
              icon={isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            >
              {isPlaying ? '暂停' : index > 0 && index < solution.length ? '继续' : '播放'}
            </Button>
            <Button
              size="sm"
              onClick={stepForward}
              disabled={isPlaying || index >= solution.length}
              icon={<SkipForward className="h-3.5 w-3.5" />}
              title="下一步"
            >
              下一步
            </Button>
            <Button
              size="sm"
              onClick={resetPlayback}
              disabled={isPlaying || index === 0}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              title="重置进度"
            >
              重置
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
                  {item.label}
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" onClick={exitPlayback} icon={<LogOut className="h-3.5 w-3.5" />}>
              退出播放
            </Button>
          </div>
        </>
      ) : (
        <p className="mt-3 text-[11.5px] leading-relaxed text-slate-500">
          点击「自动还原」后，求解器会在后台线程计算还原步骤并验证结果，随后可播放或逐步查看。
        </p>
      )}
    </Card>
  );
}
