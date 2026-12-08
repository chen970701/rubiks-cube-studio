import { Eye, RotateCcw } from 'lucide-react';
import { getSceneDriver } from '../../three/sceneBridge';
import type { ViewPreset } from '../../three/CubeScene';
import { useT, type MessageKey } from '../../i18n';
import { clsx } from '../common/clsx';

const PRESETS: { readonly key: ViewPreset; readonly labelKey: MessageKey }[] = [
  { key: 'default', labelKey: 'view.default' },
  { key: 'front', labelKey: 'view.front' },
  { key: 'top', labelKey: 'view.top' },
  { key: 'right', labelKey: 'view.right' },
];

interface ViewControlsProps {
  /** 移动端：只保留「重置视角」一个按钮，避免遮挡魔方 */
  readonly compact?: boolean;
}

/** 快捷视角切换 */
export function ViewControls({ compact = false }: ViewControlsProps) {
  const t = useT();

  if (compact) {
    return (
      <div className="absolute right-2 top-2 z-20">
        <button
          type="button"
          onClick={() => getSceneDriver()?.resetView()}
          aria-label={t('view.reset')}
          title={t('view.reset')}
          className="touch-press flex h-10 w-10 items-center justify-center rounded-xl border border-[#1c222b] bg-[#11141a]/85 text-slate-300 backdrop-blur-md"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="absolute right-4 top-4 z-20 flex items-center gap-1 rounded-lg border border-[#1c222b] bg-[#11141a]/85 p-1 backdrop-blur-md">
      <span className="flex items-center gap-1 px-1.5 text-[11px] text-slate-500">
        <Eye className="h-3 w-3" />
        {t('view.label')}
      </span>
      {PRESETS.map((preset) => (
        <button
          key={preset.key}
          type="button"
          onClick={() => getSceneDriver()?.setView(preset.key)}
          className={clsx(
            'h-7 rounded-md px-2 text-[12px] text-slate-300 transition-colors hover:bg-[#1b222c] hover:text-slate-100',
          )}
        >
          {t(preset.labelKey)}
        </button>
      ))}
      <button
        type="button"
        onClick={() => getSceneDriver()?.resetView()}
        title={t('view.reset')}
        className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-[#1b222c] hover:text-slate-100"
      >
        <RotateCcw className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
