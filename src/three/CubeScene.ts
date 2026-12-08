/**
 * 3D 场景：渲染器、相机、灯光、相机控制与鼠标交互。
 *
 * 职责边界：
 *  - 只负责「把逻辑状态画出来」与「把用户手势翻译成转动请求」
 *  - 不持有魔方状态，也不决定某个转动是否允许（由 store 的状态机决定）
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeSize, CubeState, Move, Vec3i } from '../cube-engine/types';
import { AnimationController } from './AnimationController';
import { CUBIE_SPACING, cubeExtent } from './CubieLayout';
import { CubeModel } from './CubeModel';
import { DRAG_THRESHOLD_PX, resolveDragToMove } from './dragResolver';

export type ViewPreset = 'default' | 'front' | 'top' | 'right';

export interface CubeSceneHooks {
  /** 用户在魔方表面拖动，请求执行一步转动 */
  onDragMove?: (move: Move) => void;
  /** 拖动无法解析为转动时给出提示 */
  onDragReject?: (reason: 'too-short' | 'ambiguous') => void;
  /** 动画开始 / 结束 */
  onAnimationStart?: (move: Move) => void;
  onAnimationEnd?: (move: Move) => void;
}

interface DragSession {
  readonly pointerId: number;
  readonly startX: number;
  readonly startY: number;
  readonly hitPoint: THREE.Vector3;
  readonly normal: Vec3i;
  readonly cubiePos: Vec3i;
  resolved: boolean;
}

export class CubeScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly timer = new THREE.Timer();

  private model: CubeModel;
  private animation: AnimationController;
  private size: CubeSize;
  private lastState: CubeState;
  private hooks: CubeSceneHooks;
  private drag: DragSession | null = null;
  private rafId = 0;
  private resizeObserver: ResizeObserver;
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialState: CubeState,
    hooks: CubeSceneHooks = {},
  ) {
    this.container = container;
    this.hooks = hooks;
    this.size = initialState.size;
    this.lastState = initialState;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.setClearColor(0x000000, 0);
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 24;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.PAN,
    };

    this.setupLights();

    this.model = new CubeModel(this.size);
    this.model.build(initialState);
    this.scene.add(this.model.root);

    this.animation = new AnimationController(this.model, {
      onStart: (m) => this.hooks.onAnimationStart?.(m),
      onFinish: (m) => this.hooks.onAnimationEnd?.(m),
    });

    this.setView('default');

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('dblclick', this.onDoubleClick);

    this.startLoop();
  }

  // -------------------------------------------------------------------------
  // 公共 API
  // -------------------------------------------------------------------------

  /** 替换魔方规格（会重建模型） */
  rebuild(state: CubeState): void {
    if (this.animation.isAnimating) this.animation.finishImmediately();
    this.scene.remove(this.model.root);
    this.model.dispose();
    this.size = state.size;
    this.lastState = state;
    this.model = new CubeModel(this.size);
    this.model.build(state);
    this.scene.add(this.model.root);
    this.animation = new AnimationController(this.model, {
      onStart: (m) => this.hooks.onAnimationStart?.(m),
      onFinish: (m) => this.hooks.onAnimationEnd?.(m),
    });
  }

  /** 把模型对齐到逻辑状态 */
  sync(state: CubeState): void {
    if (state.size !== this.size) {
      this.rebuild(state);
      return;
    }
    this.lastState = state;
    this.model.sync(state);
  }

  /** 播放一步转动动画；动画结束后由调用方提交状态并 sync */
  playMove(move: Move, state: CubeState, durationMs: number): Promise<void> {
    return this.animation.play(move, state, { durationMs });
  }

  get isAnimating(): boolean {
    return this.animation.isAnimating;
  }

  /** 立即结束当前动画 */
  finishAnimation(): void {
    this.animation.finishImmediately();
  }

  setView(preset: ViewPreset): void {
    const d = this.viewDistance();
    const target = new THREE.Vector3(0, 0, 0);
    switch (preset) {
      case 'front':
        this.camera.position.set(0, 0, d);
        break;
      case 'top':
        this.camera.position.set(0, d, 0.001);
        break;
      case 'right':
        this.camera.position.set(d, 0, 0);
        break;
      case 'default':
      default:
        this.camera.position.set(d * 0.62, d * 0.52, d * 0.72);
        break;
    }
    this.controls.target.copy(target);
    this.controls.update();
  }

  resetView(): void {
    this.setView('default');
  }

  /** 更新交互回调 */
  setHooks(hooks: CubeSceneHooks): void {
    this.hooks = hooks;
  }

  /** 模型当前的整数网格坐标（调试 / 测试用） */
  debugCubiePosition(id: number): Vec3i | null {
    return this.model.debugGridPosition(id);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('dblclick', this.onDoubleClick);
    this.controls.dispose();
    this.timer.dispose();
    this.model.dispose();
    this.renderer.dispose();
    dom.remove();
  }

  // -------------------------------------------------------------------------
  // 内部实现
  // -------------------------------------------------------------------------

  private viewDistance(): number {
    const extent = cubeExtent(this.size, CUBIE_SPACING);
    return Math.max(7.2, extent * 3.1);
  }

  private setupLights(): void {
    const ambient = new THREE.AmbientLight(0xffffff, 0.55);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b0d10, 0.55);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(6, 9, 7);
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.35);
    fill.position.set(-7, -4, -6);
    this.scene.add(fill);
  }

  private handleResize(): void {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private startLoop(): void {
    // 接入 Page Visibility API：切到后台再回来时不会累积出巨大的时间差，
    // 否则正在播放的转动动画会在回到页面的那一帧瞬间跳到终点。
    if (typeof document !== 'undefined') this.timer.connect(document);
    // 把计时基准对齐到当前时刻，避免第一帧拿到「自创建以来」的长 delta
    this.timer.reset();

    const tick = (timestamp: number) => {
      if (this.disposed) return;
      this.rafId = requestAnimationFrame(tick);
      this.timer.update(timestamp);
      // getDelta() 返回秒；rAF 时间戳可能略早于 reset() 时刻，这里兜底避免负值
      const delta = Math.max(0, this.timer.getDelta() * 1000);
      this.animation.update(delta);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private updatePointer(event: PointerEvent): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return; // 只处理左键
    if (this.animation.isAnimating) return; // 动画进行中不响应

    this.updatePointer(event);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.model.raycastTargets(), false);
    if (hits.length === 0) return; // 没点中魔方 → 交给 OrbitControls

    const hit = hits[0];
    const cubieId = hit.object.userData.cubieId as number | undefined;
    if (cubieId === undefined) return;
    const cubie = this.lastState.cubies.find((c) => c.id === cubieId);
    if (!cubie) return;

    // 世界法线 → 逻辑法线（魔方本身不旋转，因此二者相同；这里仍做取整以防万一）
    const worldNormal = hit.face
      ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld)
      : new THREE.Vector3(0, 0, 1);
    const normal = this.snapToAxis(worldNormal);
    if (!normal) return;

    // 命中点所在的 cubie 坐标：若点在了 cubie 之间的缝隙，取最近的整数格
    const cubiePos: Vec3i = [cubie.pos[0], cubie.pos[1], cubie.pos[2]];

    this.drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      hitPoint: hit.point.clone(),
      normal,
      cubiePos,
      resolved: false,
    };

    // 命中魔方 → 本次手势不交给相机控制
    this.controls.enabled = false;
    this.renderer.domElement.setPointerCapture(event.pointerId);
  };

  private onPointerMove = (event: PointerEvent): void => {
    const drag = this.drag;
    if (!drag || drag.pointerId !== event.pointerId || drag.resolved) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const project = (dir: Vec3i) => {
      const p0 = drag.hitPoint.clone().project(this.camera);
      const p1 = drag.hitPoint
        .clone()
        .add(new THREE.Vector3(dir[0], dir[1], dir[2]).multiplyScalar(0.4))
        .project(this.camera);
      return {
        x: ((p1.x - p0.x) * 0.5) * rect.width,
        y: (-(p1.y - p0.y) * 0.5) * rect.height,
      };
    };

    const result = resolveDragToMove({
      cubiePos: drag.cubiePos,
      normal: drag.normal,
      screenDelta: { x: dx, y: dy },
      project,
      size: this.size,
    });

    drag.resolved = true;
    if (result.ok) {
      this.hooks.onDragMove?.(result.move);
    } else {
      this.hooks.onDragReject?.(result.reason);
    }
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.drag || this.drag.pointerId !== event.pointerId) return;
    this.drag = null;
    this.controls.enabled = true;
    if (this.renderer.domElement.hasPointerCapture(event.pointerId)) {
      this.renderer.domElement.releasePointerCapture(event.pointerId);
    }
  };

  private onDoubleClick = (): void => {
    this.resetView();
  };

  private snapToAxis(v: THREE.Vector3): Vec3i | null {
    const ax = Math.abs(v.x);
    const ay = Math.abs(v.y);
    const az = Math.abs(v.z);
    if (ax > ay && ax > az) return [Math.sign(v.x) || 1, 0, 0];
    if (ay > ax && ay > az) return [0, Math.sign(v.y) || 1, 0];
    if (az > ax && az > ay) return [0, 0, Math.sign(v.z) || 1];
    return null;
  }
}
