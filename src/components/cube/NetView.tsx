import { useMemo } from 'react';
import { FACE_COLORS } from '../../cube-engine';
import { toFaceletGrid } from '../../cube-engine/core/facelets';
import { FACES } from '../../cube-engine/core/faces';
import type { Face } from '../../cube-engine/types';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';

interface NetViewProps {
  /** 移动端：缩小尺寸 */
  readonly compact?: boolean;
  /** 以普通块级元素渲染（不浮在 3D 视口上），用于放进移动端面板 */
  readonly inline?: boolean;
}

/** 2D 展开图：实时反映逻辑状态，便于核对 3D 展示 */
export function NetView({ compact = false, inline = false }: NetViewProps) {
  const t = useT();
  const state = useCubeStore((s) => s.state);
  const show = useSettingsStore((s) => s.showNet);

  const grid = useMemo(() => {
    try {
      return toFaceletGrid(state);
    } catch {
      return null;
    }
  }, [state]);

  if (!show || !grid) return null;

  const n = state.size;
  const cell = compact ? (n === 2 ? 12 : 8) : n === 2 ? 18 : 13;
  const gap = compact ? 1 : 2;
  const faceSize = n * cell + (n - 1) * gap;

  const renderFace = (face: Face) => (
    <div
      key={face}
      className="grid"
      style={{
        gridTemplateColumns: `repeat(${n}, ${cell}px)`,
        gap: `${gap}px`,
      }}
    >
      {grid[face].flat().map((color, idx) => (
        <span
          key={idx}
          className="rounded-[2px]"
          style={{
            width: cell,
            height: cell,
            backgroundColor: FACE_COLORS[color],
          }}
        />
      ))}
    </div>
  );

  const netGrid = (
    <div
      className="grid gap-1.5"
      style={{
        gridTemplateColumns: `repeat(4, ${faceSize}px)`,
        gridTemplateRows: `repeat(3, ${faceSize}px)`,
      }}
    >
      <div />
      {renderFace('U')}
      <div />
      <div />

      {renderFace('L')}
      {renderFace('F')}
      {renderFace('R')}
      {renderFace('B')}

      <div />
      {renderFace('D')}
      <div />
      <div />
    </div>
  );

  if (inline) {
    return (
      <section className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3">
        <header className="mb-2 text-[12px] text-slate-400">{t('net.title')}</header>
        <div className="flex justify-center">{netGrid}</div>
      </section>
    );
  }

  return (
    <div
      className={clsx(
        'pointer-events-none absolute z-10 rounded-lg border border-[#1c222b] bg-[#11141a]/85 backdrop-blur-md',
        compact ? 'left-2 top-2 p-2' : 'bottom-10 left-4 p-3',
      )}
    >
      {compact ? null : (
        <div className="mb-2 text-[10.5px] font-medium tracking-wide text-slate-500">
          {t('net.title')}
        </div>
      )}
      {netGrid}
    </div>
  );
}

export { FACES };
