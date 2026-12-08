import { Shuffle } from 'lucide-react';
import { movesToString } from '../../cube-engine';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

/** 打乱控制面板 */
export function ScrambleCard() {
  const scramble = useCubeStore((s) => s.scramble);
  const runScramble = useCubeStore((s) => s.runScramble);
  const status = useCubeStore((s) => s.status);
  const size = useCubeStore((s) => s.size);
  const range = useSettingsStore((s) => (size === 2 ? s.scramble2 : s.scramble3));

  const busy = status === 'SCRAMBLING' || status === 'SOLVING' || status === 'PLAYING';
  const text = movesToString(scramble);

  return (
    <Card
      title="打乱控制"
      subtitle={`随机步数 ${range.min} ~ ${range.max}`}
      icon={<Shuffle className="h-4 w-4" />}
    >
      <Button variant="primary" block onClick={runScramble} disabled={busy} icon={<Shuffle className="h-4 w-4" />}>
        {status === 'SCRAMBLING' ? '打乱中…' : '随机打乱'}
      </Button>

      <div className="mt-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
          <span>本次打乱公式</span>
          <span>{scramble.length} 步</span>
        </div>
        <div className="min-h-[52px] rounded-lg border border-[#1c222b] bg-[#0d1015] p-2.5 font-mono text-[12px] leading-relaxed text-slate-300">
          {text || <span className="text-slate-600">尚未打乱</span>}
        </div>
      </div>
    </Card>
  );
}
