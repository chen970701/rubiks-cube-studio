import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { clsx } from './clsx';

const TONE_STYLES = {
  info: 'border-sky-500/30 bg-sky-500/10 text-sky-200',
  success: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  error: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
} as const;

const TONE_ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
} as const;

/** 顶部轻量提示条，3 秒后自动消失 */
export function Toast() {
  const t = useT();
  const message = useCubeStore((s) => s.message);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!message) return;
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 3200);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message || !visible) return null;
  const Icon = TONE_ICONS[message.tone];
  // 有 key 时按当前语言翻译，切换语言后已显示的提示也会跟着变
  const text = message.key ? t(message.key, message.params) : (message.text ?? '');

  return (
    <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2">
      <div
        key={message.at}
        className={clsx(
          'animate-fade-in-up flex items-center gap-2 rounded-lg border px-3.5 py-2 text-[12.5px] shadow-lg backdrop-blur-md',
          TONE_STYLES[message.tone],
        )}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{text}</span>
      </div>
    </div>
  );
}
