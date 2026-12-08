import { useMemo } from 'react';
import { FACE_COLORS } from '../../cube-engine';
import { toFaceletGrid } from '../../cube-engine/core/facelets';
import { FACES } from '../../cube-engine/core/faces';
import type { Face } from '../../cube-engine/types';
import { useCubeStore } from '../../store/cubeStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useT } from '../../i18n';

/** 2D 展开图：实时反映逻辑状态，便于核对 3D 展示 */
export function NetView() {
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
  const cell = n === 2 ? 18 : 13;
  const gap = 2;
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

  return (
    <div className="pointer-events-none absolute bottom-10 left-4 z-10 rounded-lg border border-[#1c222b] bg-[#11141a]/85 p-3 backdrop-blur-md">
      <div className="mb-2 text-[10.5px] font-medium tracking-wide text-slate-500">{t('net.title')}</div>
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
    </div>
  );
}

export { FACES };
