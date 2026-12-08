/**
 * 场景驱动桥：让 store 与具体 Three.js 实例解耦。
 *
 * React 组件在挂载时注册场景实例，store 通过它播放动画与同步状态。
 * 这样 store 不需要 import three，也不会在测试环境中依赖 WebGL。
 */
import type { CubeState, Move } from '../cube-engine/types';
import type { ViewPreset } from './CubeScene';

export interface SceneDriver {
  /** 播放一步转动动画（结束后调用方提交状态） */
  playMove(move: Move, state: CubeState, durationMs: number): Promise<void>;
  /** 把模型对齐到逻辑状态 */
  sync(state: CubeState): void;
  /** 更换规格时重建模型 */
  rebuild(state: CubeState): void;
  setView(preset: ViewPreset): void;
  resetView(): void;
  /** 立即结束当前动画 */
  finishAnimation(): void;
  isAnimating(): boolean;
}

let driver: SceneDriver | null = null;

export function registerSceneDriver(next: SceneDriver | null): void {
  driver = next;
}

export function getSceneDriver(): SceneDriver | null {
  return driver;
}
