import { Compass, Eye, RotateCcw } from 'lucide-react';
import { getSceneDriver } from '../../three/sceneBridge';
import type { ViewPreset } from '../../three/CubeScene';

const PRESETS: { readonly key: ViewPreset; readonly label: string }[] = [
  { key: 'default', label: '默认' },
  { key: 'front', label: '正面' },
  { key: 'top', label: '顶部' },
  { key: 'right', label: '右侧' },
];

/** 快捷视角切换 */
export function ViewControls() {
  return (
    <div className="absolute right-4 top-4 z-20 flex items-center gap-1 rounded-lg border border-[#1c222b] bg-[#11141a]/85 p-1 backdrop-blur-md">
      <span className="flex items-center gap-1 px-1.5 text-[11px] text-slate-500">
        <Eye className="h-3 w-3" />
        视角
      </span>
      {PRESETS.map((preset) => (
        <button
          key={preset.key}
          type="button"
          onClick={() => getSceneDriver()?.setView(preset.key)}
          className="h-7 rounded-md px-2 text-[12px] text-slate-300 transition-colors hover:bg-[#1b222c] hover:text-slate-100"
        >
          {preset.label}
        </button>
      ))}
      <button
        type="button"
        onClick={() => getSceneDriver()?.resetView()}
        title="重置视角"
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
