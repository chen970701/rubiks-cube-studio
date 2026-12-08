/**
 * 转动动画控制器。
 *
 * 动画流程（任务书推荐的做法）：
 *  1. 选中该层所有 cubie，挂到 pivot Group
 *  2. 对 pivot 执行旋转动画
 *  3. 动画结束后把 pivot 角度归零、cubie 挂回根节点
 *  4. 调用方把这一步转动写入逻辑状态，并重新 sync 全部 cubie
 *
 * 第 4 步保证最终位置永远来自整数状态，而不是动画插值的结果。
 */
import type { Axis, CubeState, Move } from '../cube-engine/types';
import { layerCubieIds, moveRotation } from './CubieLayout';
import type { CubeModel } from './CubeModel';

export type EasingFn = (t: number) => number;

/** 缓入缓出，视觉上最自然 */
export const easeInOutCubic: EasingFn = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const AXIS_KEYS = ['x', 'y', 'z'] as const;

export interface AnimationOptions {
  /** 动画时长（毫秒）。传 0 表示立即完成 */
  readonly durationMs: number;
  readonly easing?: EasingFn;
}

interface ActiveAnimation {
  readonly move: Move;
  readonly axis: Axis;
  readonly targetAngle: number;
  readonly durationMs: number;
  readonly easing: EasingFn;
  readonly resolve: () => void;
  elapsed: number;
  readonly ids: number[];
}

export class AnimationController {
  private active: ActiveAnimation | null = null;
  private readonly model: CubeModel;
  private readonly onStart?: (move: Move) => void;
  private readonly onFinish?: (move: Move) => void;

  constructor(
    model: CubeModel,
    hooks: { onStart?: (move: Move) => void; onFinish?: (move: Move) => void } = {},
  ) {
    this.model = model;
    this.onStart = hooks.onStart;
    this.onFinish = hooks.onFinish;
  }

  get isAnimating(): boolean {
    return this.active !== null;
  }

  /**
   * 播放一步转动动画。
   * 返回的 Promise 在动画结束（且 cubie 已挂回根节点）后 resolve。
   */
  play(move: Move, state: CubeState, options: AnimationOptions): Promise<void> {
    if (this.active) {
      return Promise.reject(new Error('动画控制器正忙，同一时刻只允许一个动画'));
    }

    const { axis, quarterTurns } = moveRotation(move);
    const ids = layerCubieIds(state, move);

    if (options.durationMs <= 0) {
      this.onStart?.(move);
      this.onFinish?.(move);
      return Promise.resolve();
    }

    return new Promise<void>((resolve) => {
      this.model.attachToPivot(ids);
      this.active = {
        move,
        axis,
        targetAngle: (quarterTurns * Math.PI) / 2,
        durationMs: options.durationMs,
        easing: options.easing ?? easeInOutCubic,
        resolve,
        elapsed: 0,
        ids,
      };
      this.onStart?.(move);
    });
  }

  /** 每帧调用，推进动画 */
  update(deltaMs: number): void {
    const anim = this.active;
    if (!anim) return;

    anim.elapsed += deltaMs;
    const t = Math.min(1, anim.elapsed / anim.durationMs);
    const eased = anim.easing(t);
    this.model.pivot.rotation[AXIS_KEYS[anim.axis]] = anim.targetAngle * eased;

    if (t >= 1) this.finish();
  }

  /** 立即结束当前动画（跳到终点），用于取消交互 */
  finishImmediately(): void {
    if (!this.active) return;
    const anim = this.active;
    this.model.pivot.rotation[AXIS_KEYS[anim.axis]] = anim.targetAngle;
    this.finish();
  }

  private finish(): void {
    const anim = this.active;
    if (!anim) return;
    this.active = null;
    // 角度归零，cubie 挂回根节点；精确坐标由调用方 sync() 写入
    this.model.pivot.rotation.set(0, 0, 0);
    this.model.detachAllFromPivot();
    this.onFinish?.(anim.move);
    anim.resolve();
  }
}
