/**
 * 由逻辑状态推导 3D 渲染数据（纯函数，无 Three.js 依赖，可在 Node 中测试）。
 *
 * 渲染层不允许自己维护魔方状态：所有 cubie 的位置与朝向都必须从这里
 * 由 CubeState 推导出来，从而保证「3D 展示 == 底层逻辑」。
 */
import { homeStickers } from '../cube-engine/core/facelets';
import { MOVE_SPECS } from '../cube-engine/core/faces';
import { layerIndexOf } from '../cube-engine/core/layers';
import type {
  Axis,
  CubeSize,
  CubeState,
  CubieKind,
  Face,
  Mat3i,
  Move,
  Vec3i,
} from '../cube-engine/types';

/** 相邻小立方体中心之间的距离 */
export const CUBIE_SPACING = 1;

export interface CubieRenderData {
  readonly id: number;
  readonly kind: CubieKind;
  /** 世界坐标（未做整体缩放） */
  readonly position: readonly [number, number, number];
  /** 整数旋转矩阵（行主序） */
  readonly rotation: Mat3i;
  /** 该 cubie 的贴纸（局部法线 + 颜色所属面） */
  readonly stickers: readonly { readonly localNormal: Vec3i; readonly face: Face }[];
}

/** 由状态推导每个 cubie 的渲染数据 */
export function layoutFromState(
  state: CubeState,
  spacing: number = CUBIE_SPACING,
): CubieRenderData[] {
  const n = state.size;
  const c = (n - 1) / 2;
  return state.cubies.map((cubie) => ({
    id: cubie.id,
    kind: cubie.kind,
    position: [
      (cubie.pos[0] - c) * spacing,
      (cubie.pos[1] - c) * spacing,
      (cubie.pos[2] - c) * spacing,
    ],
    rotation: cubie.rot,
    stickers: homeStickers(cubie.home, n).map((s) => ({
      localNormal: s.localNormal,
      face: s.face,
    })),
  }));
}

/**
 * 一步转动对应的动画：绕哪个轴、转多少个 90°。
 *
 * turns = 3（逆时针）时取 -1 而不是 3，让动画走最短路径。
 * 例如 R' = 绕 +X 轴 +90°，R = 绕 +X 轴 -90°。
 */
export function moveRotation(move: Move): { axis: Axis; quarterTurns: number } {
  const spec = MOVE_SPECS[move.face];
  const q = move.turns === 3 ? -1 : move.turns;
  return { axis: spec.axis, quarterTurns: spec.baseDir * q };
}

/** 该步转动会影响到哪些 cubie（按 id 返回） */
export function layerCubieIds(state: CubeState, move: Move): number[] {
  const axis = MOVE_SPECS[move.face].axis;
  const layerValue = layerIndexOf(move.face, state.size);
  return state.cubies.filter((c) => c.pos[axis] === layerValue).map((c) => c.id);
}

/** 魔方整体在世界中的尺寸（用于相机取景） */
export function cubeExtent(size: CubeSize, spacing: number = CUBIE_SPACING): number {
  return size * spacing;
}
