import { Compass, Eye, RotateCcw } from 'lucide-react';
import { getSceneDriver } from '../../three/sceneBridge';
import type { ViewPreset } from '../../three/CubeScene';
import { useT, type MessageKey } from '../../i18n';

const PRESETS: { readonly key: ViewPreset; readonly labelKey: MessageKey }[] = [
  { key: 'default', labelKey: 'view.default' },
  { key: 'front', labelKey: 'view.front' },
  { key: 'top', labelKey: 'view.top' },
  { key: 'right', labelKey: 'view.right' },
];

/** 快捷视角切换 */
export function ViewControls() {
  const t = useT();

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
          className="h-7 rounded-md px-2 text-[12px] text-slate-300 transition-colors hover:bg-[#1b222c] hover:text-slate-100"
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

/** 视角说明图标（供其他面板引用） */
export function ViewIcon() {
  return <Compass className="h-4 w-4" />;
}
