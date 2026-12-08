/**
 * 中心块归一化。
 *
 * 中间层转动（M / E / S）会带动中心块，而 Kociemba 求解器与 facelet 推导
 * 都假定中心块固定在原位。因此在求解 3×3 之前，需要先找一个整体旋转 G，
 * 把中心块全部转回原位（状态变为 normalized = G·state），
 * 求解之后再用 conjugateMove 把解法换算回用户看到的坐标系。
 *
 * 合法状态的中心块必然构成一个刚性的整体旋转，因此 24 种整体旋转中
 * 恰好有一个能让全部中心块归位。
 */
import { IDENTITY, mulMat, mulVec, rotMat } from './math';
import { rotateWholeCube } from './state';
import type { CubeState, Mat3i, Vec3i } from '../types';
import { t } from '../../i18n/core';

const ROTATIONS: Mat3i[] = buildRotations();

/** 生成全部 24 种整体旋转（由三个 90° 基本旋转做 BFS 得到） */
function buildRotations(): Mat3i[] {
  const seen = new Map<string, Mat3i>();
  const queue: Mat3i[] = [IDENTITY];
  seen.set(IDENTITY.join(','), IDENTITY);
  const generators = [rotMat(0, 1), rotMat(1, 1), rotMat(2, 1)];

  while (queue.length > 0) {
    const current = queue.shift() as Mat3i;
    for (const g of generators) {
      const next = mulMat(g, current);
      const key = next.join(',');
      if (!seen.has(key)) {
        seen.set(key, next);
        queue.push(next);
      }
    }
  }
  return [...seen.values()];
}

/** 全部 24 种整体旋转（只读） */
export function allCubeRotations(): readonly Mat3i[] {
  return ROTATIONS;
}

function sameVec(a: Vec3i, b: Vec3i): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/** 中心块在还原姿态下的外法线（由 home 坐标推出） */
function homeNormal(home: Vec3i, n: number): Vec3i {
  const v: [number, number, number] = [0, 0, 0];
  for (let axis = 0; axis < 3; axis++) {
    if (home[axis] === 0) {
      v[axis] = -1;
      return v;
    }
    if (home[axis] === n - 1) {
      v[axis] = 1;
      return v;
    }
  }
  throw new Error(t('engine.orientation.notCenter'));
}

/**
 * 中心块是否全部归位。
 *
 * 注意：不能要求 rot 为单位矩阵 —— 外层转动会让中心块原地自转
 * （例如 U 转动会带着 U 面中心块绕 Y 轴自转），位置与贴纸朝向都不变。
 * 因此判据是「位置回到 home，且贴纸外法线仍指向 home 方向」。
 * 2×2 没有中心块，恒为 true。
 */
export function centersAtHome(state: CubeState): boolean {
  const n = state.size;
  for (const cubie of state.cubies) {
    if (cubie.kind !== 'center') continue;
    if (!sameVec(cubie.pos, cubie.home)) return false;
    const normal = homeNormal(cubie.home, n);
    if (!sameVec(mulVec(cubie.rot, normal), normal)) return false;
  }
  return true;
}

/**
 * 找到让中心块全部归位的整体旋转 G。
 * 返回 null 表示中心块不构成刚性整体旋转（状态非法）。
 */
export function findCenterNormalization(state: CubeState): Mat3i | null {
  if (centersAtHome(state)) return IDENTITY;
  for (const g of ROTATIONS) {
    if (centersAtHome(rotateWholeCube(state, g))) return g;
  }
  return null;
}

/** 便捷方法：返回中心块归位后的状态与所用旋转 */
export function normalizeCenters(state: CubeState): { state: CubeState; rotation: Mat3i } {
  const g = findCenterNormalization(state);
  if (!g) throw new Error(t('engine.orientation.notRigid'));
  return { state: rotateWholeCube(state, g), rotation: g };
}
