/**
 * 手势数学（纯函数，无 Three.js / DOM 依赖，可在 Node 中测试）。
 *
 * 这里只负责「把像素位移换算成相机操作量」和「判定一个手势算不算点击」，
 * 不持有任何状态。真正的指针状态机在 CubeInteraction 里。
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** 鼠标拖动触发转动的最小距离（像素） */
export const MOUSE_TURN_THRESHOLD_PX = 8;

/**
 * 触摸滑动触发转动的最小距离（像素）。
 *
 * 手指接触面积大、且容易在按下瞬间产生抖动，因此阈值比鼠标更宽松，
 * 避免「只是想看一眼」却把魔方转了。
 */
export const TOUCH_TURN_THRESHOLD_PX = 14;

/** 触摸手势要求方向匹配度至少达到该值才执行转动（比鼠标更严格） */
export const TOUCH_MIN_SCORE = 0.5;

/** 按下到抬起的最长时长（毫秒），超过则不算点击 */
export const TAP_MAX_DURATION_MS = 300;

/** 两次点击的最大间隔（毫秒） */
export const DOUBLE_TAP_MAX_INTERVAL_MS = 320;

/** 两次点击之间允许的最大位移（像素） */
export const DOUBLE_TAP_MAX_DISTANCE_PX = 32;

/** 按某种指针类型取转动阈值 */
export function turnThresholdFor(pointerType: string): number {
  return pointerType === 'touch' ? TOUCH_TURN_THRESHOLD_PX : MOUSE_TURN_THRESHOLD_PX;
}

/** 按某种指针类型取方向匹配度下限 */
export function minScoreFor(pointerType: string): number {
  return pointerType === 'touch' ? TOUCH_MIN_SCORE : 0.35;
}

/** 两指的中心点与间距 */
export interface TwoFingerMetrics {
  readonly distance: number;
  readonly center: Point;
}

export function twoFingerMetrics(a: Point, b: Point): TwoFingerMetrics {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return {
    distance: Math.hypot(dx, dy),
    center: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
  };
}

/**
 * 捏合缩放系数：下一帧距离 / 上一帧距离。
 *
 * - 手指张开（距离变大）→ 系数 > 1 → 相机拉近
 * - 手指捏合（距离变小）→ 系数 < 1 → 相机拉远
 * - 上一帧距离非法（两指几乎重合）时不做缩放，避免除零放大
 */
export function pinchScale(prevDistance: number, nextDistance: number): number {
  if (!(prevDistance > 1) || !(nextDistance > 1)) return 1;
  const scale = nextDistance / prevDistance;
  // 单帧变化过大时（多指切换、误触）丢弃这一帧
  if (scale < 0.5 || scale > 2) return 1;
  return scale;
}

/** 把相机距离限制在 [min, max] 内 */
export function clampDistance(distance: number, min: number, max: number): number {
  if (!Number.isFinite(distance)) return min;
  return Math.min(max, Math.max(min, distance));
}

/**
 * 单指拖动 → 环绕角度增量（弧度）。
 *
 * 与 OrbitControls 的手感保持一致：旋转量只与视口高度有关，
 * 因此同样的手指位移在任何宽高比下转过的角度都相同。
 */
export function orbitAngles(
  dx: number,
  dy: number,
  viewportHeight: number,
  rotateSpeed = 1,
): { readonly theta: number; readonly phi: number } {
  const h = viewportHeight > 0 ? viewportHeight : 1;
  const k = (2 * Math.PI * rotateSpeed) / h;
  return { theta: -dx * k, phi: -dy * k };
}

/**
 * 屏幕像素位移 → 相机平移量（世界单位，沿相机右 / 上方向）。
 *
 * 推导与 OrbitControls._pan 相同：
 *   targetDistance = |相机 - 目标| * tan(fov / 2)
 *   偏移 = 2 * delta * targetDistance / 视口高度
 */
export function panOffsets(
  dx: number,
  dy: number,
  viewportHeight: number,
  fovDegrees: number,
  cameraDistance: number,
  panSpeed = 1,
): { readonly right: number; readonly up: number } {
  const h = viewportHeight > 0 ? viewportHeight : 1;
  const halfFov = ((fovDegrees / 2) * Math.PI) / 180;
  const targetDistance = Math.max(0, cameraDistance) * Math.tan(halfFov);
  const k = (2 * targetDistance * panSpeed) / h;
  return { right: -dx * k, up: dy * k };
}

/** 一次按下的记录，用于判定点击 / 双击 */
export interface TapRecord {
  readonly time: number;
  readonly x: number;
  readonly y: number;
}

/** 按下期间的最大位移小于阈值、且时长足够短，才算一次点击 */
export function isTap(
  maxDistancePx: number,
  durationMs: number,
  thresholdPx: number = MOUSE_TURN_THRESHOLD_PX,
): boolean {
  return maxDistancePx < thresholdPx && durationMs <= TAP_MAX_DURATION_MS;
}

/** 在上一次点击之后短时间内、且位置相近的再次点击，算双击 */
export function isDoubleTap(previous: TapRecord | null, next: TapRecord): boolean {
  if (!previous) return false;
  if (next.time - previous.time > DOUBLE_TAP_MAX_INTERVAL_MS) return false;
  return Math.hypot(next.x - previous.x, next.y - previous.y) <= DOUBLE_TAP_MAX_DISTANCE_PX;
}
