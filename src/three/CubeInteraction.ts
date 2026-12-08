/**
 * 指针交互层：把鼠标与触摸手势翻译成「转动魔方」或「操作相机」。
 *
 * 手势规则（移动端的核心设计）
 * ----------------------------
 *  1. 单指 / 鼠标左键按在**魔方表面** → 这是一次「转面」手势：
 *     滑动超过阈值后，根据命中面、命中 cubie、当前相机姿态解析出要转的层，
 *     手指抬起前只解析一次。方向不明确时宁可不转，也不乱转。
 *  2. 单指按在**空白处** → 「旋转视角」。手指中途滑到魔方上也不会变成转面，
 *     手势类型在按下那一刻就确定了。
 *  3. 出现**第二根手指** → 立刻进入「双指相机手势」（捏合缩放 + 平移），
 *     尚未解析的转面手势直接作废，保证双指操作绝不转动魔方。
 *  4. 双指结束后如果还剩一根手指，只允许继续旋转视角，不允许转面。
 *  5. 双击 / 双点画面 → 恢复默认视角。
 *  6. 动画进行中按下的转面手势不会丢失：先记录按下位置，等当前动画结束、
 *     模型与逻辑状态重新对齐后，再按那一刻的几何重新做一次命中检测并解析。
 *
 * 触摸指针完全由本类接管（pointerdown 阻止继续传播，OrbitControls 看不到它们）；
 * 鼠标的空白处拖动、滚轮、中键 / 右键仍然交给 OrbitControls，桌面体验不变。
 */
import type * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeSize, Move, Vec3i } from '../cube-engine/types';
import { resolveDragToMove } from './dragResolver';
import {
  isDoubleTap,
  isTap,
  minScoreFor,
  pinchScale,
  twoFingerMetrics,
  turnThresholdFor,
  type TapRecord,
  type TwoFingerMetrics,
} from './gesture';
import { TouchCameraRig } from './TouchCameraRig';

export interface PickResult {
  /** 命中点的世界坐标 */
  readonly point: THREE.Vector3;
  /** 命中面的外法线（逻辑坐标轴） */
  readonly normal: Vec3i;
  /** 命中 cubie 当前的网格坐标 */
  readonly cubiePos: Vec3i;
}

export interface InteractionHost {
  readonly domElement: HTMLElement;
  readonly camera: THREE.PerspectiveCamera;
  getControls(): OrbitControls;
  /** 屏幕坐标 → 命中信息；没点中魔方返回 null */
  pick(clientX: number, clientY: number): PickResult | null;
  /** 把「从命中点沿某个逻辑方向走一小步」投影到屏幕空间（像素） */
  projectFromHit(hitPoint: THREE.Vector3, dir: Vec3i): { x: number; y: number };
  getSize(): CubeSize;
  isAnimating(): boolean;
  onTurn(move: Move): void;
  /** 一次成功的触摸转面（用于移动端手势提示的熟练度统计） */
  onTouchTurn(): void;
  onReject(reason: 'too-short' | 'ambiguous'): void;
  onResetView(): void;
}

type Mode = 'idle' | 'turn' | 'orbit' | 'multi';

interface TurnSession {
  readonly pointerId: number;
  readonly pointerType: string;
  readonly startX: number;
  readonly startY: number;
  readonly startTime: number;
  hit: PickResult | null;
  lastX: number;
  lastY: number;
  maxDistance: number;
  /** 已越过阈值，但当时动画未结束，需要等动画结束后重新命中 */
  waiting: boolean;
  resolved: boolean;
  /** 被第二根手指打断 */
  canceled: boolean;
}

export class CubeInteraction {
  private readonly host: InteractionHost;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private rig: TouchCameraRig | null = null;
  private mode: Mode = 'idle';
  private turn: TurnSession | null = null;
  private multiPrev: TwoFingerMetrics | null = null;
  private lastTap: TapRecord | null = null;
  private disposed = false;

  constructor(host: InteractionHost) {
    this.host = host;
    const dom = host.domElement;
    // 必须在 OrbitControls 之前注册：命中魔方时要用 stopImmediatePropagation 抢下这次手势
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerCancel);
    // iOS Safari：阻止画布上的系统级捏合缩放（页面其余部分不受影响）
    dom.addEventListener('gesturestart', this.onGesture as EventListener);
    dom.addEventListener('gesturechange', this.onGesture as EventListener);
  }

  /** 每帧调用：处理「等动画结束后再解析」的转面手势 */
  tick(): void {
    const session = this.turn;
    if (this.mode !== 'turn' || !session || !session.waiting || session.resolved || session.canceled) {
      return;
    }
    if (this.host.isAnimating()) return;
    this.resolveTurn(session, session.lastX - session.startX, session.lastY - session.startY, true);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const dom = this.host.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerCancel);
    dom.removeEventListener('gesturestart', this.onGesture as EventListener);
    dom.removeEventListener('gesturechange', this.onGesture as EventListener);
    this.pointers.clear();
    this.turn = null;
    this.multiPrev = null;
    this.mode = 'idle';
    this.host.getControls().enabled = true;
  }

  // -------------------------------------------------------------------------
  // 事件处理
  // -------------------------------------------------------------------------

  private onGesture = (event: Event): void => {
    event.preventDefault();
  };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.pointerType !== 'touch') {
      // 鼠标：只有左键参与转面，中键 / 右键交给 OrbitControls（平移）
      if (event.button !== 0) return;
      const hit = this.host.pick(event.clientX, event.clientY);
      if (!hit) return; // 空白处 → OrbitControls 旋转视角
      event.stopImmediatePropagation();
      this.host.getControls().enabled = false;
      this.capture(event.pointerId);
      this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      this.mode = 'turn';
      this.turn = this.createTurnSession(event, hit);
      return;
    }

    // 触摸：整段手势都由这里接管，OrbitControls 不会看到任何触摸指针
    event.stopImmediatePropagation();
    this.capture(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointers.size >= 2) {
      // 第二根手指落下：作废未解析的转面手势，切到双指相机手势
      this.cancelTurn();
      this.mode = 'multi';
      this.multiPrev = this.measureTwoFingers();
      return;
    }

    const hit = this.host.pick(event.clientX, event.clientY);
    if (hit) {
      this.mode = 'turn';
      this.turn = this.createTurnSession(event, hit);
    } else {
      this.mode = 'orbit';
      this.turn = null;
    }
  };

  private onPointerMove = (event: PointerEvent): void => {
    const tracked = this.pointers.get(event.pointerId);
    if (!tracked) return;
    const prevX = tracked.x;
    const prevY = tracked.y;
    tracked.x = event.clientX;
    tracked.y = event.clientY;

    switch (this.mode) {
      case 'turn':
        this.updateTurn(event);
        break;
      case 'orbit':
        this.getRig().orbit(event.clientX - prevX, event.clientY - prevY, this.viewportHeight());
        break;
      case 'multi': {
        const next = this.measureTwoFingers();
        const prev = this.multiPrev;
        if (next && prev) {
          const rig = this.getRig();
          const scale = pinchScale(prev.distance, next.distance);
          if (scale !== 1) rig.zoom(scale);
          const dx = next.center.x - prev.center.x;
          const dy = next.center.y - prev.center.y;
          if (dx !== 0 || dy !== 0) rig.pan(dx, dy, this.viewportHeight());
        }
        if (next) this.multiPrev = next;
        break;
      }
      default:
        break;
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    this.finishPointer(event, event.type === 'pointerup');
  };

  private onPointerCancel = (event: PointerEvent): void => {
    this.finishPointer(event, false);
  };

  private finishPointer(event: PointerEvent, isUp: boolean): void {
    const tracked = this.pointers.delete(event.pointerId);
    this.release(event.pointerId);
    if (!tracked) return;

    const session = this.turn;
    if (session && session.pointerId === event.pointerId) {
      // 只有「按下后没有滑动」的抬起才可能是点击 / 双点
      if (
        isUp &&
        this.mode === 'turn' &&
        !session.resolved &&
        !session.canceled &&
        isTap(session.maxDistance, performance.now() - session.startTime, turnThresholdFor(session.pointerType))
      ) {
        const tap: TapRecord = {
          time: performance.now(),
          x: session.startX,
          y: session.startY,
        };
        if (isDoubleTap(this.lastTap, tap)) {
          this.lastTap = null;
          this.host.onResetView();
        } else {
          this.lastTap = tap;
        }
      }
      this.turn = null;
      if (this.mode === 'turn') this.mode = 'idle';
    }

    if (this.mode === 'multi') {
      if (this.pointers.size >= 2) {
        this.multiPrev = this.measureTwoFingers();
      } else if (this.pointers.size === 1) {
        // 只剩一根手指：继续旋转视角，绝不转面
        this.mode = 'orbit';
        this.multiPrev = null;
      } else {
        this.mode = 'idle';
        this.multiPrev = null;
      }
    } else if (this.mode === 'orbit' && this.pointers.size === 0) {
      this.mode = 'idle';
    }

    if (this.pointers.size === 0) {
      this.mode = 'idle';
      this.turn = null;
      this.multiPrev = null;
      this.host.getControls().enabled = true;
    }
  };

  // -------------------------------------------------------------------------
  // 转面手势
  // -------------------------------------------------------------------------

  private createTurnSession(event: PointerEvent, hit: PickResult): TurnSession {
    return {
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      startX: event.clientX,
      startY: event.clientY,
      startTime: performance.now(),
      hit,
      lastX: event.clientX,
      lastY: event.clientY,
      maxDistance: 0,
      waiting: false,
      resolved: false,
      canceled: false,
    };
  }

  private updateTurn(event: PointerEvent): void {
    const session = this.turn;
    if (!session || session.pointerId !== event.pointerId) return;
    if (session.resolved || session.canceled) return;

    session.lastX = event.clientX;
    session.lastY = event.clientY;
    const dx = session.lastX - session.startX;
    const dy = session.lastY - session.startY;
    const distance = Math.hypot(dx, dy);
    if (distance > session.maxDistance) session.maxDistance = distance;

    if (distance < turnThresholdFor(session.pointerType)) return;

    if (this.host.isAnimating()) {
      // 动画还没结束：此时命中检测不可靠，等动画收尾后再解析
      session.waiting = true;
      return;
    }
    this.resolveTurn(session, dx, dy, false);
  }

  private resolveTurn(session: TurnSession, dx: number, dy: number, rePick: boolean): void {
    // 动画结束后几何已经变化，必须按按下位置重新命中一次
    const hit = rePick ? this.host.pick(session.startX, session.startY) : session.hit;
    session.waiting = false;
    session.resolved = true;
    if (!hit) return; // 那个位置现在已经不是魔方了：宁可不转

    const result = resolveDragToMove({
      cubiePos: hit.cubiePos,
      normal: hit.normal,
      screenDelta: { x: dx, y: dy },
      project: (dir) => this.host.projectFromHit(hit.point, dir),
      size: this.host.getSize(),
      thresholdPx: turnThresholdFor(session.pointerType),
      minScore: minScoreFor(session.pointerType),
    });

    if (result.ok) {
      this.host.onTurn(result.move);
      if (session.pointerType === 'touch') this.host.onTouchTurn();
    } else {
      this.host.onReject(result.reason);
    }
  }

  private cancelTurn(): void {
    const session = this.turn;
    if (session && !session.resolved) session.canceled = true;
    this.turn = null;
  }

  // -------------------------------------------------------------------------
  // 工具
  // -------------------------------------------------------------------------

  private getRig(): TouchCameraRig {
    if (!this.rig) this.rig = new TouchCameraRig(this.host.camera, this.host.getControls());
    return this.rig;
  }

  private measureTwoFingers(): TwoFingerMetrics | null {
    const list = [...this.pointers.values()];
    if (list.length < 2) return null;
    return twoFingerMetrics(list[0], list[1]);
  }

  private viewportHeight(): number {
    return this.host.domElement.clientHeight || 1;
  }

  private capture(pointerId: number): void {
    try {
      this.host.domElement.setPointerCapture(pointerId);
    } catch {
      // 指针已经失效（例如被系统手势打断），忽略即可
    }
  }

  private release(pointerId: number): void {
    try {
      if (this.host.domElement.hasPointerCapture(pointerId)) {
        this.host.domElement.releasePointerCapture(pointerId);
      }
    } catch {
      // 同上
    }
  }
}
