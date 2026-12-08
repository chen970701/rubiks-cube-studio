/**
 * 角块 / 棱块的排列与朝向推导，以及状态合法性验证。
 *
 * 槽位与颜色顺序采用 Kociemba 约定，与 cubejs 完全一致：
 *   角块：URF, UFL, ULB, UBR, DFR, DLF, DBL, DRB
 *   棱块：UR, UF, UL, UB, DR, DF, DL, DB, FR, FL, BL, BR
 *
 * 角块的三个贴纸按「从外部看该角为顺时针」的顺序排列，
 * 这样扭转量 co 在转动下满足可加性（co' = (co + delta) mod 3）。
 */
import type { Axis, CubeSize, CubieCoordinates, Face, ValidationResult, Vec3i } from '../types';
import { faceFromAxisSign } from './faces';
import { faceletIndex } from './facelets';
import { permutationParity } from './math';
import { t } from '../../i18n/core';

/** 角块槽位顺序（Kociemba） */
export const CORNER_NAMES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'] as const;
/** 棱块槽位顺序（Kociemba） */
export const EDGE_NAMES = [
  'UR', 'UF', 'UL', 'UB',
  'DR', 'DF', 'DL', 'DB',
  'FR', 'FL', 'BL', 'BR',
] as const;

/** 角块槽位的方向符号：[x, y, z]，+1 表示高坐标侧 */
const CORNER_SIGNS: readonly (readonly [1 | -1, 1 | -1, 1 | -1])[] = [
  [1, 1, 1], // URF
  [-1, 1, 1], // UFL
  [-1, 1, -1], // ULB
  [1, 1, -1], // UBR
  [1, -1, 1], // DFR
  [-1, -1, 1], // DLF
  [-1, -1, -1], // DBL
  [1, -1, -1], // DRB
];

/** 棱块槽位的方向符号 */
const EDGE_SIGNS: readonly (readonly [1 | -1 | 0, 1 | -1 | 0, 1 | -1 | 0])[] = [
  [1, 1, 0], // UR
  [0, 1, 1], // UF
  [-1, 1, 0], // UL
  [0, 1, -1], // UB
  [1, -1, 0], // DR
  [0, -1, 1], // DF
  [-1, -1, 0], // DL
  [0, -1, -1], // DB
  [1, 0, 1], // FR
  [-1, 0, 1], // FL
  [-1, 0, -1], // BL
  [1, 0, -1], // BR
];

function signedVector(axis: Axis, sign: 1 | -1 | 0): Vec3i {
  const v: [number, number, number] = [0, 0, 0];
  v[axis] = sign;
  return v;
}

function positionFromSigns(signs: readonly (1 | -1 | 0)[], n: number): Vec3i {
  const mid = (n - 1) / 2;
  return [
    signs[0] > 0 ? n - 1 : signs[0] < 0 ? 0 : mid,
    signs[1] > 0 ? n - 1 : signs[1] < 0 ? 0 : mid,
    signs[2] > 0 ? n - 1 : signs[2] < 0 ? 0 : mid,
  ];
}

/**
 * 角块三个贴纸的朝向顺序。
 * 统一取「从外部观察为顺时针」的手性（行列式恒为 -1）：
 *   sx*sy*sz > 0 → [Y, X, Z]
 *   sx*sy*sz < 0 → [Y, Z, X]
 * 第一项始终是 U/D 方向，这是扭转量 co 的参考贴纸。
 */
export function cornerDirectionOrder(
  signs: readonly [1 | -1, 1 | -1, 1 | -1],
): [Vec3i, Vec3i, Vec3i] {
  const [sx, sy, sz] = signs;
  const y = signedVector(1, sy);
  const x = signedVector(0, sx);
  const z = signedVector(2, sz);
  return sx * sy * sz > 0 ? [y, x, z] : [y, z, x];
}

/** 棱块两个贴纸的朝向顺序：U/D 棱为 [Y, 另一方向]，F/B 棱为 [Z, X] */
export function edgeDirectionOrder(
  signs: readonly [1 | -1 | 0, 1 | -1 | 0, 1 | -1 | 0],
): [Vec3i, Vec3i] {
  const [sx, sy, sz] = signs;
  if (sy !== 0) {
    const other = sx !== 0 ? signedVector(0, sx) : signedVector(2, sz);
    return [signedVector(1, sy), other];
  }
  return [signedVector(2, sz), signedVector(0, sx)];
}

/** 角块槽位位置 */
export function cornerSlotPosition(index: number, n: number): Vec3i {
  return positionFromSigns(CORNER_SIGNS[index], n);
}

/** 棱块槽位位置 */
export function edgeSlotPosition(index: number, n: number): Vec3i {
  return positionFromSigns(EDGE_SIGNS[index], n);
}

/** 角块槽位 i 的三个 facelet 下标（顺序与 cornerDirectionOrder 一致） */
export function cornerFaceletIndices(i: number, n: number): [number, number, number] {
  const pos = cornerSlotPosition(i, n);
  const dirs = cornerDirectionOrder(CORNER_SIGNS[i]);
  return dirs.map((d) => {
    const face = faceFromAxisSign(d[0] !== 0 ? 0 : d[1] !== 0 ? 1 : 2, (d[0] || d[1] || d[2]) as 1 | -1);
    return faceletIndex(face, pos, n);
  }) as [number, number, number];
}

/** 棱块槽位 i 的两个 facelet 下标 */
export function edgeFaceletIndices(i: number, n: number): [number, number] {
  const pos = edgeSlotPosition(i, n);
  const dirs = edgeDirectionOrder(EDGE_SIGNS[i]);
  return dirs.map((d) => {
    const face = faceFromAxisSign(d[0] !== 0 ? 0 : d[1] !== 0 ? 1 : 2, (d[0] || d[1] || d[2]) as 1 | -1);
    return faceletIndex(face, pos, n);
  }) as [number, number];
}

/** 角块编号 → 颜色序列（还原状态下） */
export const CORNER_COLORS: readonly (readonly [Face, Face, Face])[] = CORNER_NAMES.map((name) => [
  name[0] as Face,
  name[1] as Face,
  name[2] as Face,
]);

/** 棱块编号 → 颜色序列 */
export const EDGE_COLORS: readonly (readonly [Face, Face])[] = EDGE_NAMES.map((name) => [
  name[0] as Face,
  name[1] as Face,
]);

/**
 * 由 facelet 字符串推导角块/棱块坐标。
 * 若某个槽位无法识别（颜色组合不存在），对应位置保持 -1，由调用方判定非法。
 */
export function deriveCoordinates(facelets: string, n: CubeSize): CubieCoordinates {
  const cp = new Array<number>(8).fill(-1);
  const co = new Array<number>(8).fill(-1);

  for (let i = 0; i < 8; i++) {
    const idx = cornerFaceletIndices(i, n);
    let ori = -1;
    for (let k = 0; k < 3; k++) {
      const c = facelets[idx[k]];
      if (c === 'U' || c === 'D') {
        ori = k;
        break;
      }
    }
    if (ori < 0) continue;
    const col1 = facelets[idx[(ori + 1) % 3]];
    const col2 = facelets[idx[(ori + 2) % 3]];
    for (let j = 0; j < 8; j++) {
      if (CORNER_COLORS[j][1] === col1 && CORNER_COLORS[j][2] === col2) {
        cp[i] = j;
        co[i] = ori;
        break;
      }
    }
  }

  if (n === 2) {
    return { cp, co, ep: [], eo: [] };
  }

  const ep = new Array<number>(12).fill(-1);
  const eo = new Array<number>(12).fill(-1);
  for (let i = 0; i < 12; i++) {
    const idx = edgeFaceletIndices(i, n);
    const a = facelets[idx[0]];
    const b = facelets[idx[1]];
    for (let j = 0; j < 12; j++) {
      if (EDGE_COLORS[j][0] === a && EDGE_COLORS[j][1] === b) {
        ep[i] = j;
        eo[i] = 0;
        break;
      }
      if (EDGE_COLORS[j][0] === b && EDGE_COLORS[j][1] === a) {
        ep[i] = j;
        eo[i] = 1;
        break;
      }
    }
  }

  return { cp, co, ep, eo };
}

/**
 * 验证 facelet 字符串是否代表一个合法（可还原）的魔方状态。
 *
 * 检查项：
 *  1. 颜色数量正确（每种颜色 n² 个）
 *  2. 角块 / 棱块排列是合法排列
 *  3. 角块扭转量之和 ≡ 0 (mod 3)
 *  4. 棱块翻转量之和 ≡ 0 (mod 2)（3×3）
 *  5. 角块排列与棱块排列的奇偶性一致（3×3）
 */
export function validateFacelets(facelets: string, n: CubeSize): ValidationResult {
  const perFace = n * n;
  if (facelets.length !== 6 * perFace) {
    return { valid: false, reason: t('engine.analysis.badLength', { expected: 6 * perFace, actual: facelets.length }) };
  }

  const counts: Record<string, number> = {};
  for (const ch of facelets) {
    if (!'URFDLB'.includes(ch)) {
      return { valid: false, reason: t('engine.analysis.badChar', { ch }) };
    }
    counts[ch] = (counts[ch] ?? 0) + 1;
  }
  for (const face of 'URFDLB') {
    if ((counts[face] ?? 0) !== perFace) {
      return {
        valid: false,
        reason: t('engine.analysis.badCount', { face, count: counts[face] ?? 0, expected: perFace }),
      };
    }
  }

  const { cp, co, ep, eo } = deriveCoordinates(facelets, n);

  if (cp.some((v) => v < 0)) return { valid: false, reason: t('engine.analysis.unknownCorner') };
  if (new Set(cp).size !== 8) return { valid: false, reason: t('engine.analysis.cornerDup') };
  const twist = co.reduce((a, b) => a + b, 0);
  if (twist % 3 !== 0) {
    return { valid: false, reason: t('engine.analysis.cornerTwist', { twist }) };
  }

  if (n === 3) {
    if (ep.some((v) => v < 0)) return { valid: false, reason: t('engine.analysis.unknownEdge') };
    if (new Set(ep).size !== 12) return { valid: false, reason: t('engine.analysis.edgeDup') };
    const flip = eo.reduce((a, b) => a + b, 0);
    if (flip % 2 !== 0) {
      return { valid: false, reason: t('engine.analysis.edgeFlip', { flip }) };
    }
    if (permutationParity(cp) !== permutationParity(ep)) {
      return { valid: false, reason: t('engine.analysis.parity') };
    }
  }

  return { valid: true };
}
