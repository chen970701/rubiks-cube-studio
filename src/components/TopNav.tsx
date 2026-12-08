import { Boxes, Settings2 } from 'lucide-react';
import type { CubeSize } from '../cube-engine/types';
import { useCubeStore, type CubeStatus } from '../store/cubeStore';
import { useSettingsStore } from '../store/settingsStore';
import { useT, type Locale, type MessageKey } from '../i18n';
import { clsx } from './common/clsx';

const STATUS_DOT: Record<CubeStatus, string> = {
  IDLE: 'bg-slate-500',
  SCRAMBLING: 'bg-amber-400 animate-pulse',
  SCRAMBLED: 'bg-amber-400',
  SOLVING: 'bg-sky-400 animate-pulse',
  PLAYING: 'bg-sky-400 animate-pulse',
  PAUSED: 'bg-sky-400/70',
  MANUAL: 'bg-emerald-400',
  SOLVED: 'bg-emerald-400',
  ERROR: 'bg-rose-400',
};

const LOCALES: { readonly key: Locale; readonly label: string }[] = [
  { key: 'zh', label: '中文' },
  { key: 'en', label: 'EN' },
];

interface TopNavProps {
  readonly onOpenSettings: () => void;
}

/** 顶部导航：Logo、规格切换、状态、语言、设置 */
export function TopNav({ onOpenSettings }: TopNavProps) {
  const t = useT();
  const size = useCubeStore((s) => s.size);
  const setSize = useCubeStore((s) => s.setSize);
  const status = useCubeStore((s) => s.status);
  const busy = useCubeStore((s) => s.busy);
  const locale = useSettingsStore((s) => s.locale);
  const setLocale = useSettingsStore((s) => s.setLocale);

  const statusLabel = t(`status.${status}` as MessageKey);

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-[#171c23] bg-[#0e1116]/95 px-5">
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232b36] bg-[#141921]">
          <Boxes className="h-4 w-4 text-sky-400" />
        </div>
        <div>
          <div className="text-[14px] font-semibold tracking-tight text-slate-100">
            Rubik&apos;s Cube Studio
          </div>
          <div className="text-[10.5px] text-slate-500">{t('app.tagline')}</div>
        </div>
      </div>

      <div className="mx-auto flex items-center gap-1 rounded-lg border border-[#1c222b] bg-[#0d1015] p-1">
        {([2, 3] as CubeSize[]).map((item) => (
          <button
            key={item}
            type="button"
            disabled={busy}
            onClick={() => setSize(item)}
            className={clsx(
              'h-7 min-w-[56px] rounded-md px-3 text-[12.5px] font-medium transition-colors',
              size === item
                ? 'bg-sky-500/20 text-sky-300'
                : 'text-slate-500 hover:bg-[#161b23] hover:text-slate-200',
              busy && 'cursor-not-allowed opacity-50',
            )}
          >
            {item}×{item}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 rounded-lg border border-[#1c222b] bg-[#0d1015] px-2.5 py-1.5">
          <span className={clsx('h-1.5 w-1.5 rounded-full', STATUS_DOT[status])} />
          <span className="text-[11.5px] text-slate-300">{statusLabel}</span>
        </div>

        {/* 语言切换：默认中文 */}
        <div
          role="group"
          aria-label={t('nav.language')}
          className="flex items-center rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5"
        >
          {LOCALES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setLocale(item.key)}
              title={item.key === 'zh' ? '切换为中文' : 'Switch to English'}
              className={clsx(
                'h-7 min-w-[40px] rounded-md px-2 text-[12px] transition-colors',
                locale === item.key
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-500 hover:text-slate-300',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenSettings}
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[#1c222b] bg-[#0d1015] px-2.5 text-[12px] text-slate-300 transition-colors hover:border-[#2a3340] hover:text-slate-100"
        >
          <Settings2 className="h-3.5 w-3.5" />
          {t('nav.settings')}
        </button>
      </div>
    </header>
  );
}
