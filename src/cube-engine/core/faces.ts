/**
 * 逻辑面定义与配色。
 *
 * 这里是颜色与方向的唯一管理点：3D 渲染、2D 展开图、facelet 字符串
 * 全部从这里取色，避免各处硬编码。
 */
import type { Axis, Face, MoveFace, SliceFace, Vec3i } from '../types';

/** 面的标准顺序（与 Kociemba / cubejs 的 facelet 顺序一致） */
export const FACES: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

export interface FaceSpec {
  readonly face: Face;
  /** 旋转轴 */
  readonly axis: Axis;
  /** 该面所在层：max = 坐标 n-1，min = 坐标 0 */
  readonly layer: 'max' | 'min';
  /** 顺时针 90° 对应绕 +轴 的旋转方向（右手定则） */
  readonly baseDir: 1 | -1;
  /** 外法线 */
  readonly normal: Vec3i;
}

/**
 * Singmaster 约定：某面「顺时针」是指正对该面、从外往里看时的顺时针。
 * 右手定则下，绕外法线 n 逆时针为 +90°，因此顺时针 = 绕 +轴 转 -90°。
 * 负面（D/L/B）的外法线是 -轴，绕 -轴 顺时针 = 绕 +轴 转 +90°。
 */
export const FACE_SPECS: Record<Face, FaceSpec> = {
  U: { face: 'U', axis: 1, layer: 'max', baseDir: -1, normal: [0, 1, 0] },
  R: { face: 'R', axis: 0, layer: 'max', baseDir: -1, normal: [1, 0, 0] },
  F: { face: 'F', axis: 2, layer: 'max', baseDir: -1, normal: [0, 0, 1] },
  D: { face: 'D', axis: 1, layer: 'min', baseDir: 1, normal: [0, -1, 0] },
  L: { face: 'L', axis: 0, layer: 'min', baseDir: 1, normal: [-1, 0, 0] },
  B: { face: 'B', axis: 2, layer: 'min', baseDir: 1, normal: [0, 0, -1] },
};

/** 由外法线反查面 */
export function faceFromNormal(v: Vec3i): Face | null {
  for (const face of FACES) {
    const n = FACE_SPECS[face].normal;
    if (n[0] === v[0] && n[1] === v[1] && n[2] === v[2]) return face;
  }
  return null;
}

/** 层的位置：max = 坐标 n-1，min = 坐标 0，mid = 正中间（仅奇数阶） */
export type LayerKind = 'max' | 'min' | 'mid';

/** 一步转动所作用的层（外层或中间层） */
export interface MoveSpec {
  readonly face: MoveFace;
  readonly axis: Axis;
  readonly layer: LayerKind;
  /** 顺时针 90°（turns = 1）对应绕 +轴 的旋转方向（右手定则） */
  readonly baseDir: 1 | -1;
  /** 外法线；中间层没有外法线，为 null */
  readonly normal: Vec3i | null;
}

/** 三个中间层 */
export const SLICE_FACES: readonly SliceFace[] = ['M', 'E', 'S'];

/**
 * 全部九种转动面的定义。
 *
 * 切片约定（Singmaster）：M 跟随 L、E 跟随 D、S 跟随 F，
 * 因此 M / E 的 baseDir 与 min 层相同（+1），S 与 max 层相同（-1）。
 */
export const MOVE_SPECS: Record<MoveFace, MoveSpec> = {
  U: { face: 'U', axis: 1, layer: 'max', baseDir: -1, normal: [0, 1, 0] },
  R: { face: 'R', axis: 0, layer: 'max', baseDir: -1, normal: [1, 0, 0] },
  F: { face: 'F', axis: 2, layer: 'max', baseDir: -1, normal: [0, 0, 1] },
  D: { face: 'D', axis: 1, layer: 'min', baseDir: 1, normal: [0, -1, 0] },
  L: { face: 'L', axis: 0, layer: 'min', baseDir: 1, normal: [-1, 0, 0] },
  B: { face: 'B', axis: 2, layer: 'min', baseDir: 1, normal: [0, 0, -1] },
  M: { face: 'M', axis: 0, layer: 'mid', baseDir: 1, normal: null },
  E: { face: 'E', axis: 1, layer: 'mid', baseDir: 1, normal: null },
  S: { face: 'S', axis: 2, layer: 'mid', baseDir: -1, normal: null },
};

/** 是否为中间层转动 */
export function isSliceFace(face: MoveFace): face is SliceFace {
  return face === 'M' || face === 'E' || face === 'S';
}

/** 轴 + 方向 → 面 */
export function faceFromAxisSign(axis: Axis, sign: 1 | -1): Face {
  if (axis === 0) return sign === 1 ? 'R' : 'L';
  if (axis === 1) return sign === 1 ? 'U' : 'D';
  return sign === 1 ? 'F' : 'B';
}

/** 两个转动面是否在同一条轴上但不是同一个面（相对面，或同轴的中间层） */
export function areOpposite(a: MoveFace, b: MoveFace): boolean {
  return MOVE_SPECS[a].axis === MOVE_SPECS[b].axis && a !== b;
}

/** 面的中文名，用于 UI 提示 */
export const FACE_LABELS: Record<Face, string> = {
  U: '上',
  R: '右',
  F: '前',
  D: '下',
  L: '左',
  B: '后',
};

/** 标准配色（十六进制）。UI 与 3D 材质共用。 */
export const FACE_COLORS: Record<Face, string> = {
  U: '#f5f7fa', // 白
  D: '#ffd500', // 黄
  F: '#00a651', // 绿
  B: '#0051ba', // 蓝
  R: '#c41e3a', // 红
  L: '#ff5800', // 橙
};

/** 贴纸在深色背景下的描边色 */
export const STICKER_BORDER_COLOR = '#0a0b0e';
