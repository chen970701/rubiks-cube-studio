import { useEffect, useRef } from 'react';
import { CubeScene } from '../../three/CubeScene';
import { registerSceneDriver } from '../../three/sceneBridge';
import { solverClient } from '../../services/solverClient';
import { useCubeStore } from '../../store/cubeStore';
import { useT, type MessageKey } from '../../i18n';
import { ViewControls } from './ViewControls';
import { NetView } from './NetView';
import { Toast } from '../common/Toast';

const REJECT_KEY: Record<'too-short' | 'ambiguous', MessageKey> = {
  'too-short': 'toast.dragTooShort',
  ambiguous: 'toast.dragAmbiguous',
};

/** 3D 魔方展示区：创建场景并把它注册为全局驱动 */
export function CubeViewport() {
  const t = useT();
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CubeScene | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const scene = new CubeScene(el, useCubeStore.getState().state, {
      onDragMove: (move) => useCubeStore.getState().rotate(move),
      onDragReject: (reason) =>
        useCubeStore.getState().notifyKey(REJECT_KEY[reason], undefined, 'warning'),
    });
    sceneRef.current = scene;

    registerSceneDriver({
      playMove: (move, state, durationMs) => scene.playMove(move, state, durationMs),
      sync: (state) => scene.sync(state),
      rebuild: (state) => scene.rebuild(state),
      setView: (preset) => scene.setView(preset),
      resetView: () => scene.resetView(),
      finishAnimation: () => scene.finishAnimation(),
      isAnimating: () => scene.isAnimating,
    });

    // 预热求解表，避免首次点击「求解」时卡顿
    void solverClient.warmUp();

    return () => {
      registerSceneDriver(null);
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={containerRef} className="viewport-surface h-full w-full cursor-grab active:cursor-grabbing" />
      <Toast />
      <ViewControls />
      <NetView />
      <div className="pointer-events-none absolute bottom-3 left-4 text-[11px] text-slate-600">
        {t('viewport.hint')}
      </div>
    </div>
  );
}
