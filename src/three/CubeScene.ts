/**
 * 3D 场景：渲染器、相机、灯光、相机控制与指针交互。
 *
 * 职责边界：
 *  - 只负责「把逻辑状态画出来」与「把用户手势翻译成转动请求」
 *  - 不持有魔方状态，也不决定某个转动是否允许（由 store 的状态机决定）
 *
 * 交互分工：
 *  - 鼠标：空白处拖动 / 滚轮 / 中键右键 → OrbitControls；
 *          按在魔方上拖动 → CubeInteraction 解析成转动
 *  - 触摸：全部由 CubeInteraction 接管（转面 / 旋转视角 / 双指缩放平移 / 双点复位）
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { CubeSize, CubeState, Move, Vec3i } from '../cube-engine/types';
import { AnimationController } from './AnimationController';
import { CUBIE_SPACING, cubeExtent } from './CubieLayout';
import { CubeInteraction, type InteractionHost, type PickResult } from './CubeInteraction';
import { CubeModel } from './CubeModel';

export type ViewPreset = 'default' | 'front' | 'top' | 'right';

export interface CubeSceneHooks {
  /** 用户在魔方表面拖动，请求执行一步转动 */
  onDragMove?: (move: Move) => void;
  /** 拖动无法解析为转动时给出提示 */
  onDragReject?: (reason: 'too-short' | 'ambiguous') => void;
  /** 一次成功的触摸转面 */
  onTouchTurn?: () => void;
  /** 动画开始 / 结束 */
  onAnimationStart?: (move: Move) => void;
  onAnimationEnd?: (move: Move) => void;
}

export class CubeScene {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly interaction: CubeInteraction;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly timer = new THREE.Timer();

  private model: CubeModel;
  private animation: AnimationController;
  private size: CubeSize;
  private hooks: CubeSceneHooks;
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
    const dom = this.renderer.domElement;
    // 只在画布上禁用浏览器默认手势；页面其余部分保留原生滚动与缩放
    dom.classList.add('cube-canvas');
    container.appendChild(dom);

    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);

    // 交互层必须在 OrbitControls 之前注册监听：
    // 按在魔方上时要用 stopImmediatePropagation 抢下这次手势，避免相机跟着转。
    this.interaction = new CubeInteraction(this.createInteractionHost(dom));

    this.controls = new OrbitControls(this.camera, dom);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.PAN,
    };
    this.applyCameraLimits();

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
    this.model = new CubeModel(this.size);
    this.model.build(state);
    this.scene.add(this.model.root);
    this.animation = new AnimationController(this.model, {
      onStart: (m) => this.hooks.onAnimationStart?.(m),
      onFinish: (m) => this.hooks.onAnimationEnd?.(m),
    });
    this.applyCameraLimits();
  }

  /** 把模型对齐到逻辑状态 */
  sync(state: CubeState): void {
    if (state.size !== this.size) {
      this.rebuild(state);
      return;
    }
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
    dom.removeEventListener('dblclick', this.onDoubleClick);
    this.interaction.dispose();
    this.controls.dispose();
    this.timer.dispose();
    this.model.dispose();
    this.renderer.dispose();
    dom.remove();
  }

  // -------------------------------------------------------------------------
  // 内部实现
  // -------------------------------------------------------------------------

  private createInteractionHost(dom: HTMLCanvasElement): InteractionHost {
    return {
      domElement: dom,
      camera: this.camera,
      getControls: () => this.controls,
      pick: (clientX, clientY) => this.pick(clientX, clientY),
      projectFromHit: (hitPoint, dir) => this.projectFromHit(hitPoint, dir),
      getSize: () => this.size,
      isAnimating: () => this.animation.isAnimating,
      onTurn: (move) => this.hooks.onDragMove?.(move),
      onTouchTurn: () => this.hooks.onTouchTurn?.(),
      onReject: (reason) => this.hooks.onDragReject?.(reason),
      onResetView: () => this.resetView(),
    };
  }

  /** 屏幕坐标 → 命中信息（没点中魔方返回 null） */
  private pick(clientX: number, clientY: number): PickResult | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    // 命中检测依赖世界矩阵：手势事件发生在两帧之间，这里主动刷新一次
    this.scene.updateMatrixWorld();
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.model.raycastTargets(), false);
    if (hits.length === 0) return null;

    const hit = hits[0];
    const cubieId = hit.object.userData.cubieId as number | undefined;
    if (cubieId === undefined || !hit.face) return null;

    // 命中 cubie 的网格坐标直接取自渲染模型（所见即所得），
    // 这样即使逻辑状态与画面短暂不同步，解析出的层也是用户看到的那一层。
    const cubiePos = this.model.debugGridPosition(cubieId);
    if (!cubiePos) return null;

    // 世界法线 → 逻辑法线（魔方本身不旋转，因此二者相同；这里仍做取整以防万一）
    const worldNormal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
    const normal = this.snapToAxis(worldNormal);
    if (!normal) return null;

    return { point: hit.point.clone(), normal, cubiePos };
  }

  /** 把「从命中点沿某个逻辑方向走一小步」投影到屏幕空间（像素） */
  private projectFromHit(hitPoint: THREE.Vector3, dir: Vec3i): { x: number; y: number } {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const p0 = hitPoint.clone().project(this.camera);
    const p1 = hitPoint
      .clone()
      .add(new THREE.Vector3(dir[0], dir[1], dir[2]).multiplyScalar(0.4))
      .project(this.camera);
    return {
      x: (p1.x - p0.x) * 0.5 * rect.width,
      y: -(p1.y - p0.y) * 0.5 * rect.height,
    };
  }

  private viewDistance(): number {
    const extent = cubeExtent(this.size, CUBIE_SPACING);
    return Math.max(7.2, extent * 3.1);
  }

  /**
   * 相机距离与平移范围。
   *
   * 最近距离必须大于魔方外接球半径，否则相机会钻进魔方内部；
   * 目标点偏移也做限制，避免双指平移把魔方整个拖出画面。
   */
  private applyCameraLimits(): void {
    const extent = cubeExtent(this.size, CUBIE_SPACING);
    this.controls.minDistance = Math.max(3, extent * 1.3);
    this.controls.maxDistance = Math.max(12, extent * 7);
    this.controls.minTargetRadius = 0;
    this.controls.maxTargetRadius = extent * 1.2;
    this.controls.update();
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
      // 交互层先于动画更新：动画在本帧结束时，逻辑状态要等到 promise 的微任务
      // 才会回写并 sync，所以「等动画结束再解析」的手势必须推迟到下一帧，
      // 否则会用到转动前的几何，解析出错误的层。
      this.interaction.tick();
      this.animation.update(delta);
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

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
