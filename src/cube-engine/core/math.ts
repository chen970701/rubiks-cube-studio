/**
 * 整数线性代数工具。
 *
 * 所有旋转都用整数矩阵表示，因此魔方状态在整个生命周期内
 * 不会产生任何浮点误差累积。
 */
import type { Axis, Mat3i, Vec3i } from '../types';

export const IDENTITY: Mat3i = [1, 0, 0, 0, 1, 0, 0, 0, 1];

/** 矩阵 × 矩阵（行主序） */
export function mulMat(a: Mat3i, b: Mat3i): Mat3i {
  return [
    a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
    a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
    a[0] * b[2] + a[1] * b[5] + a[2] * b[8],

    a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
    a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
    a[3] * b[2] + a[4] * b[5] + a[5] * b[8],

    a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
    a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
    a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
  ];
}

/** 矩阵 × 向量 */
export function mulVec(m: Mat3i, v: Vec3i): Vec3i {
  return [
    m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
    m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
}

/** 正交矩阵的逆 = 转置 */
export function transpose(m: Mat3i): Mat3i {
  return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
}

/** 行列式（用于校验矩阵是否为纯旋转） */
export function determinant(m: Mat3i): number {
  return (
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6])
  );
}

/**
 * 绕坐标轴旋转 ±90° 的矩阵（右手定则）。
 * dir = +1 表示绕 +轴 逆时针 90°，dir = -1 表示顺时针 90°。
 */
const ROT_TABLE: Record<Axis, Mat3i> = {
  // Rx(+90): (x, y, z) → (x, -z, y)
  0: [1, 0, 0, 0, 0, -1, 0, 1, 0],
  // Ry(+90): (x, y, z) → (z, y, -x)
  1: [0, 0, 1, 0, 1, 0, -1, 0, 0],
  // Rz(+90): (x, y, z) → (-y, x, z)
  2: [0, -1, 0, 1, 0, 0, 0, 0, 1],
};

export function rotMat(axis: Axis, dir: 1 | -1): Mat3i {
  return dir === 1 ? ROT_TABLE[axis] : transpose(ROT_TABLE[axis]);
}

/** 矩阵的整数次幂（turns ∈ {1,2,3}） */
export function matPow(m: Mat3i, turns: number): Mat3i {
  let result = m;
  for (let i = 1; i < turns; i++) result = mulMat(result, m);
  return result;
}

/**
 * 把旋转矩阵作用到网格坐标上。
 * 先平移到以魔方中心为原点的坐标系，旋转后再平移回去。
 * 对于 n=2（c=0.5）与 n=3（c=1）结果都保持整数。
 */
export function rotateGridPos(pos: Vec3i, m: Mat3i, n: number): Vec3i {
  const c = (n - 1) / 2;
  const centered: Vec3i = [pos[0] - c, pos[1] - c, pos[2] - c];
  const r = mulVec(m, centered);
  return [r[0] + c, r[1] + c, r[2] + c];
}

/** 单位向量 */
export function unit(axis: Axis, sign: 1 | -1): Vec3i {
  const v: [number, number, number] = [0, 0, 0];
  v[axis] = sign;
  return v;
}

/** 向量点积 */
export function dot(a: Vec3i, b: Vec3i): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

/** 向量叉积 */
export function cross(a: Vec3i, b: Vec3i): Vec3i {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

/** 排列的奇偶性：0 = 偶排列，1 = 奇排列 */
export function permutationParity(perm: readonly number[]): number {
  let inversions = 0;
  for (let i = 0; i < perm.length; i++) {
    for (let j = i + 1; j < perm.length; j++) {
      if (perm[i] > perm[j]) inversions++;
    }
  }
  return inversions % 2;
}
