/**
 * 鼠标拖动 → 魔方转动 的解析（纯函数，可在 Node 中测试）。
 *
 * 原理
 * ----
 * 命中面上的贴纸法线为 n，拖动方向（投影到该面切平面）为 t。
 * 让贴纸沿 t 运动的转动，其转轴为 A = n × t（右手定则）。
 * 转动的是「命中 cubie 在 A 所在坐标轴上的那一层」。
 *
 * 例：在 U 面（n = +Y）上向右（t = +X）拖动 → A = -Z，
 *     若命中的是前排 cubie，则转动 F 层。
 *
 * 相机只改变观察角度，不改变魔方的逻辑坐标轴，因此这里全部使用逻辑坐标。
 */
import { MOVE_SPECS } from '../cube-engine/core/faces';
import { moveFaceFromAxisLayer } from '../cube-engine/core/layers';
import { cross } from '../cube-engine/core/math';
import type { Axis, CubeSize, Move, Vec3i } from '../cube-engine/types';

export interface DragInput {
  /** 命中 cubie 的网格坐标 */
  readonly cubiePos: Vec3i;
  /** 命中面的外法线（逻辑坐标） */
  readonly normal: Vec3i;
  /** 拖动向量（屏幕空间，像素） */
  readonly screenDelta: { readonly x: number; readonly y: number };
  /**
   * 把「从命中点沿某个逻辑方向移动一小步」投影到屏幕空间。
   * 返回屏幕空间的方向向量（像素）。
   */
  readonly project: (dir: Vec3i) => { readonly x: number; readonly y: number };
  readonly size: CubeSize;
  /**
   * 最小拖动距离（像素）。缺省用 DRAG_THRESHOLD_PX；
   * 触摸手势会传入更大的阈值，避免误触。
   */
  readonly thresholdPx?: number;
  /**
   * 方向匹配度下限（0 ~ 1）。缺省 0.35；触摸手势更严格。
   */
  readonly minScore?: number;
}

export type DragResult =
  | { readonly ok: true; readonly move: Move }
  | { readonly ok: false; readonly reason: 'too-short' | 'ambiguous' };

/** 拖动距离小于该值（像素）视为误触 */
export const DRAG_THRESHOLD_PX = 8;

/**
 * 由「转轴方向 + 层」换算成 Singmaster 转动。
 *
 * axisSign 表示绕 +轴 旋转的方向（+1 = 逆时针 90°，-1 = 顺时针 90°）。
 * 转动面的 baseDir 把它换算成 Singmaster 的 turns：
 *   baseDir = -1（U/R/F/S）时，绕 +轴逆时针 = 该面逆时针；
 *   baseDir = +1（D/L/B/M/E）时，绕 +轴逆时针 = 该面顺时针。
 * 中间层（layer = 正中间）会得到 M / E / S。
 */
export function moveFromAxisAndLayer(
  axis: Axis,
  axisSign: 1 | -1,
  layer: number,
  size: CubeSize,
): Move {
  const face = moveFaceFromAxisLayer(axis, layer, size);
  const effective = axisSign * MOVE_SPECS[face].baseDir;
  return { face, turns: effective === 1 ? 1 : 3 };
}

/** 解析一次拖动 */
export function resolveDragToMove(input: DragInput): DragResult {
  const { cubiePos, normal, screenDelta, project, size } = input;
  const threshold = input.thresholdPx ?? DRAG_THRESHOLD_PX;
  const minScore = input.minScore ?? 0.35;

  const length = Math.hypot(screenDelta.x, screenDelta.y);
  if (length < threshold) return { ok: false, reason: 'too-short' };

  // 命中面内的两个切向轴
  const tangents: Vec3i[] = [];
  for (let axis = 0; axis < 3; axis++) {
    if (normal[axis] !== 0) continue;
    const v: [number, number, number] = [0, 0, 0];
    v[axis] = 1;
    tangents.push(v);
    const neg: [number, number, number] = [0, 0, 0];
    neg[axis] = -1;
    tangents.push(neg);
  }

  // 选出与屏幕拖动方向最吻合的切向
  const dx = screenDelta.x / length;
  const dy = screenDelta.y / length;
  let bestScore = -Infinity;
  let bestTangent: Vec3i | null = null;
  for (const t of tangents) {
    const s = project(t);
    const sLen = Math.hypot(s.x, s.y);
    if (sLen < 1e-6) continue;
    const score = (s.x / sLen) * dx + (s.y / sLen) * dy;
    if (score > bestScore) {
      bestScore = score;
      bestTangent = t;
    }
  }

  if (!bestTangent || bestScore < minScore) return { ok: false, reason: 'ambiguous' };

  // 转轴 A = n × t
  const a = cross(normal, bestTangent);
  let axis: Axis = 0;
  let axisSign: 1 | -1 = 1;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== 0) {
      axis = i as Axis;
      axisSign = a[i] > 0 ? 1 : -1;
    }
  }

  // 命中 cubie 在该轴上的坐标决定转动哪一层（外层或中间层）
  const coord = cubiePos[axis];
  return { ok: true, move: moveFromAxisAndLayer(axis, axisSign, coord, size) };
}
