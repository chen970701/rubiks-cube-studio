import { Hand, ChevronUp } from 'lucide-react';
import { useState } from 'react';
import { HINT_AUTO_HIDE_TURNS, useUiStore } from '../../store/uiStore';
import { useT } from '../../i18n';

/**
 * 移动端手势提示。
 *
 * 默认只占一行，点击展开完整说明；用户完成几次触摸转面后自动隐藏，
 * 也可以点「知道了」永久关闭（设置面板里可以重新打开）。
 */
export function MobileGestureHint() {
  const t = useT();
  const dismissed = useUiStore((s) => s.hintDismissed);
  const turns = useUiStore((s) => s.touchTurns);
  const dismiss = useUiStore((s) => s.dismissHint);
  const [expanded, setExpanded] = useState(false);

  if (dismissed || turns >= HINT_AUTO_HIDE_TURNS) return null;

  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-20 flex justify-center">
      <div className="pointer-events-auto max-w-full rounded-xl border border-[#1c222b] bg-[#11141a]/90 px-3 py-2 backdrop-blur-md">
        {expanded ? (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-3">
              <span className="text-[12px] font-medium text-slate-200">
                {t('mobile.hint.title')}
              </span>
              <button
                type="button"
                onClick={dismiss}
                className="touch-press h-8 shrink-0 rounded-lg px-2 text-[12px] text-sky-300"
              >
                {t('mobile.hint.dismiss')}
              </button>
            </div>
            <ul className="space-y-1 text-[11.5px] leading-snug text-slate-400">
              <li>· {t('mobile.hint.turn')}</li>
              <li>· {t('mobile.hint.orbit')}</li>
              <li>· {t('mobile.hint.pinch')}</li>
              <li>· {t('mobile.hint.pan')}</li>
              <li>· {t('mobile.hint.reset')}</li>
            </ul>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setExpanded(true)}
            className="touch-press flex max-w-full items-center gap-2 text-[11.5px] text-slate-400"
          >
            <Hand className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            <span className="truncate">{t('mobile.hint.turn')}</span>
            <ChevronUp className="h-3.5 w-3.5 shrink-0" />
          </button>
        )}
      </div>
    </div>
  );
}
