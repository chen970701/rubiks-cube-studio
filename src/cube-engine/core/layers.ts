/**
 * 「层转动」规范表示：绕某条轴、作用于某一层、转几个 90°。
 *
 * 所有转动（六个外层 + 三个中间层）都可以统一表示成
 *   { axis, layer, quarterTurns }
 * 其中 quarterTurns 表示绕 +轴 的旋转次数（1 = 逆时针 90°）。
 *
 * 这一层同时提供「规范化坐标系 ↔ 真实坐标系」之间的转动换算（共轭），
 * 求解器在把中心块转正之后，需要用它把解法映射回用户看到的坐标系。
 */
import { MOVE_SPECS, faceFromAxisSign } from './faces';
import { mulVec, transpose, unit } from './math';
import type { Axis, Mat3i, Move, MoveFace } from '../types';
import { t } from '../../i18n/core';

/** 层的规范表示 */
export interface LayerMove {
  readonly axis: Axis;
  /** 该层在网格坐标中的取值（0 … n-1） */
  readonly layer: number;
  /** 绕 +轴 转几个 90°（1 = 逆时针 90°） */
  readonly quarterTurns: 1 | 2 | 3;
}

/** 转动面 → 它在 n 阶魔方中对应的层坐标 */
export function layerIndexOf(face: MoveFace, n: number): number {
  const kind = MOVE_SPECS[face].layer;
  if (kind === 'max') return n - 1;
  if (kind === 'min') return 0;
  const mid = (n - 1) / 2;
  if (!Number.isInteger(mid)) {
    throw new Error(t('engine.layers.noMiddle', { n, face }));
  }
  return mid;
}

/** 轴 + 层坐标 → 转动面 */
export function moveFaceFromAxisLayer(axis: Axis, layer: number, n: number): MoveFace {
  if (layer === n - 1) return faceFromAxisSign(axis, 1);
  if (layer === 0) return faceFromAxisSign(axis, -1);
  const mid = (n - 1) / 2;
  if (Number.isInteger(mid) && layer === mid) {
    return axis === 0 ? 'M' : axis === 1 ? 'E' : 'S';
  }
  throw new Error(t('engine.layers.illegalLayer', { axis, layer, n }));
}

/** Singmaster 转动 → 层转动 */
export function moveToLayerMove(move: Move, n: number): LayerMove {
  const spec = MOVE_SPECS[move.face];
  const q = (((spec.baseDir * move.turns) % 4) + 4) % 4;
  if (q === 0) throw new Error(t('engine.layers.turns'));
  return {
    axis: spec.axis,
    layer: layerIndexOf(move.face, n),
    quarterTurns: q as 1 | 2 | 3,
  };
}

/** 层转动 → Singmaster 转动 */
export function layerMoveToMove(layerMove: LayerMove, n: number): Move {
  const face = moveFaceFromAxisLayer(layerMove.axis, layerMove.layer, n);
  const baseDir = MOVE_SPECS[face].baseDir;
  const turns = (((layerMove.quarterTurns * baseDir) % 4) + 4) % 4;
  if (turns === 0) throw new Error(t('engine.layers.turns'));
  return { face, turns: turns as 1 | 2 | 3 };
}

/**
 * 把「规范化坐标系」下的一步转动换算回真实坐标系。
 *
 * 设 G 为把真实状态变到规范化坐标系的整体旋转（normalized = G·state），
 * 规范化坐标系下的转动 m 在真实坐标系中对应 G⁻¹·m·G：
 *  - 转轴 a 变为 G⁻¹·a（整体旋转把外层映到外层、中间层映到中间层）；
 *  - 层平面 {u·a = k} 变为 {u·(G⁻¹a) = k}，即层坐标在反向时取镜像；
 *  - G 是纯旋转（det = +1），手性不变，因此转角方向只随轴的符号翻转。
 */
export function conjugateMove(move: Move, g: Mat3i, n: number): Move {
  const lm = moveToLayerMove(move, n);
  const b = mulVec(transpose(g), unit(lm.axis, 1));

  let axis: Axis = 0;
  let sign: 1 | -1 = 1;
  for (let i = 0; i < 3; i++) {
    if (b[i] !== 0) {
      axis = i as Axis;
      sign = b[i] > 0 ? 1 : -1;
    }
  }

  const layer = sign > 0 ? lm.layer : n - 1 - lm.layer;
  const quarterTurns =
    sign > 0 ? lm.quarterTurns : (((4 - lm.quarterTurns) % 4) as 1 | 2 | 3);

  return layerMoveToMove({ axis, layer, quarterTurns }, n);
}
