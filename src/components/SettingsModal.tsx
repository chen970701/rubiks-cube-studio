import { useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useSettingsStore, type PlaybackSpeed } from '../store/settingsStore';
import { Button } from './common/Button';
import { clsx } from './common/clsx';

const SHORTCUTS: { readonly keys: string; readonly desc: string }[] = [
  { keys: 'R L U D F B', desc: '对应面顺时针转动' },
  { keys: 'M E S', desc: '中间层顺时针转动（仅 3×3）' },
  { keys: 'Shift + 上述按键', desc: '对应层逆时针转动' },
  { keys: '空格', desc: '计时器开始 / 暂停 / 继续' },
  { keys: 'Z', desc: '撤销上一步' },
  { keys: 'Y', desc: '重做' },
  { keys: 'Esc', desc: '取消当前交互 / 关闭弹窗' },
  { keys: '鼠标左键拖动魔方', desc: '转动对应层（外层或中间层）' },
  { keys: '鼠标左键拖动空白处', desc: '旋转观察视角' },
  { keys: '滚轮 / 中键拖动', desc: '缩放 / 平移' },
  { keys: '双击空白处', desc: '恢复默认视角' },
];

const SPEEDS: { readonly key: PlaybackSpeed; readonly label: string }[] = [
  { key: 'slow', label: '慢速' },
  { key: 'normal', label: '正常' },
  { key: 'fast', label: '快速' },
];

interface SettingsModalProps {
  readonly onClose: () => void;
}

/** 设置弹窗：动画速度、打乱步数、快捷键说明 */
export function SettingsModal({ onClose }: SettingsModalProps) {
  const settings = useSettingsStore();
  const [tab, setTab] = useState<'general' | 'shortcuts'>('general');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#1c222b] bg-[#11141a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#1a2029] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('general')}
              className={clsx(
                'h-7 rounded-md px-3 text-[12.5px] transition-colors',
                tab === 'general' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500 hover:text-slate-300',
              )}
            >
              通用设置
            </button>
            <button
              type="button"
              onClick={() => setTab('shortcuts')}
              className={clsx(
                'flex h-7 items-center gap-1.5 rounded-md px-3 text-[12.5px] transition-colors',
                tab === 'shortcuts' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500 hover:text-slate-300',
              )}
            >
              <Keyboard className="h-3.5 w-3.5" />
              快捷键
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-[#171c24] hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          {tab === 'general' ? (
            <div className="space-y-5">
              <Row label="手动转动动画时长" hint={`${settings.animationMs} ms`}>
                <input
                  type="range"
                  min={0}
                  max={600}
                  step={10}
                  value={settings.animationMs}
                  onChange={(e) => settings.setAnimationMs(Number(e.target.value))}
                  className="w-52 accent-sky-500"
                />
              </Row>

              <Row label="还原播放速度" hint="影响分步还原与自动播放">
                <div className="flex rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5">
                  {SPEEDS.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => settings.setPlaybackSpeed(item.key)}
                      className={clsx(
                        'h-7 rounded-md px-3 text-[12px] transition-colors',
                        settings.playbackSpeed === item.key
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'text-slate-500 hover:text-slate-300',
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </Row>

              <Row label="2×2 打乱步数" hint={`${settings.scramble2.min} ~ ${settings.scramble2.max}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.scramble2.min}
                    onChange={(e) =>
                      settings.setScrambleRange(2, Number(e.target.value), settings.scramble2.max)
                    }
                    className="h-8 w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none"
                  />
                  <span className="text-slate-600">~</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.scramble2.max}
                    onChange={(e) =>
                      settings.setScrambleRange(2, settings.scramble2.min, Number(e.target.value))
                    }
                    className="h-8 w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none"
                  />
                </div>
              </Row>

              <Row label="3×3 打乱步数" hint={`${settings.scramble3.min} ~ ${settings.scramble3.max}`}>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.scramble3.min}
                    onChange={(e) =>
                      settings.setScrambleRange(3, Number(e.target.value), settings.scramble3.max)
                    }
                    className="h-8 w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none"
                  />
                  <span className="text-slate-600">~</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={settings.scramble3.max}
                    onChange={(e) =>
                      settings.setScrambleRange(3, settings.scramble3.min, Number(e.target.value))
                    }
                    className="h-8 w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none"
                  />
                </div>
              </Row>

              <Row label="显示 2D 展开图" hint="用于核对 3D 展示与逻辑状态">
                <Toggle checked={settings.showNet} onChange={settings.setShowNet} />
              </Row>

              <Row label="启用键盘快捷键" hint="关闭后按键不会转动魔方">
                <Toggle checked={settings.keyboardEnabled} onChange={settings.setKeyboardEnabled} />
              </Row>

              <p className="rounded-lg border border-[#1c222b] bg-[#0d1015] p-3 text-[11.5px] leading-relaxed text-slate-500">
                说明：当前打乱使用「随机合法转动序列」，并不保证数学意义上的均匀随机状态。
                求解采用 2×2 专用 IDA* 与 3×3 Kociemba 两阶段算法，并在播放前验证结果。
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between rounded-lg border border-[#1c222b] bg-[#0d1015] px-3 py-2"
                >
                  <span className="text-[12px] text-slate-400">{item.desc}</span>
                  <kbd className="rounded border border-[#252d38] bg-[#141921] px-2 py-0.5 font-mono text-[11px] text-slate-200">
                    {item.keys}
                  </kbd>
                </div>
              ))}
              <p className="pt-2 text-[11px] leading-relaxed text-slate-600">
                Ctrl + 按键的双层转动未启用：引擎只支持外层转动，保持中心块方向固定，
                这样求解器与 3D 展示的坐标约定才能始终一致。
              </p>
            </div>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#1a2029] px-5 py-3">
          <Button variant="ghost" onClick={() => settings.reset()}>
            恢复默认
          </Button>
          <Button variant="primary" onClick={onClose}>
            完成
          </Button>
        </footer>
      </div>
    </div>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <div className="text-[12.5px] text-slate-200">{label}</div>
        {hint ? <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div> : null}
      </div>
      {children}
    </div>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative h-5 w-9 rounded-full transition-colors',
        checked ? 'bg-sky-500/80' : 'bg-[#232a33]',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform',
          checked ? 'left-[18px]' : 'left-0.5',
        )}
      />
    </button>
  );
}
