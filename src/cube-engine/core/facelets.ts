/**
 * Facelet（贴纸面）表示。
 *
 * facelet 字符串按 U R F D L B 顺序排列，每个面按行主序展开，
 * 与 Kociemba / cubejs 的 54 字符串格式完全一致（2×2 时为 24 字符串）。
 *
 * 面的读取方向（已与 cubejs 的 cornerFacelet / edgeFacelet 表逐项核对）：
 *   U：行 = 后→前（z 递增），列 = 左→右（x 递增）
 *   R：行 = 上→下（y 递减），列 = 前→后（z 递减）
 *   F：行 = 上→下，列 = 左→右
 *   D：行 = 前→后（z 递减），列 = 左→右
 *   L：行 = 上→下，列 = 后→前（z 递增）
 *   B：行 = 上→下，列 = 右→左（x 递减）
 */
import type { CubeState, Face, Vec3i } from '../types';
import { FACE_SPECS, FACES, faceFromNormal } from './faces';
import { mulVec } from './math';
import { t } from '../../i18n/core';

/** 单个 cubie 在还原姿态下的贴纸定义 */
export interface HomeSticker {
  /** 局部法线（home 姿态下的外法线） */
  readonly localNormal: Vec3i;
  /** 该贴纸的颜色所属面 */
  readonly face: Face;
}

/** 由 cubie 的 home 坐标推出它有哪些贴纸 */
export function homeStickers(home: Vec3i, n: number): HomeSticker[] {
  const stickers: HomeSticker[] = [];
  for (let axis = 0; axis < 3; axis++) {
    const v = home[axis];
    if (v !== 0 && v !== n - 1) continue;
    const normal: [number, number, number] = [0, 0, 0];
    normal[axis] = v === n - 1 ? 1 : -1;
    const face = faceFromNormal(normal as Vec3i);
    if (!face) throw new Error(t('engine.facelets.cannotDerive'));
    stickers.push({ localNormal: normal as Vec3i, face });
  }
  return stickers;
}

/** 面内 (行, 列) → 该面所在层的网格坐标 */
export function faceCellToGrid(face: Face, row: number, col: number, n: number): Vec3i {
  const last = n - 1;
  switch (face) {
    case 'U':
      return [col, last, row];
    case 'R':
      return [last, last - row, last - col];
    case 'F':
      return [col, last - row, last];
    case 'D':
      return [col, 0, last - row];
    case 'L':
      return [0, last - row, col];
    case 'B':
      return [last - col, last - row, 0];
  }
}

/** 网格坐标 → 所在面的 (行, 列) */
export function gridToFaceCell(face: Face, pos: Vec3i, n: number): [number, number] {
  const last = n - 1;
  switch (face) {
    case 'U':
      return [pos[2], pos[0]];
    case 'R':
      return [last - pos[1], last - pos[2]];
    case 'F':
      return [last - pos[1], pos[0]];
    case 'D':
      return [last - pos[2], pos[0]];
    case 'L':
      return [last - pos[1], pos[2]];
    case 'B':
      return [last - pos[1], last - pos[0]];
  }
}

/** 网格坐标在 facelet 字符串中的下标 */
export function faceletIndex(face: Face, pos: Vec3i, n: number): number {
  const faceIdx = FACES.indexOf(face);
  const [row, col] = gridToFaceCell(face, pos, n);
  return faceIdx * n * n + row * n + col;
}

/**
 * 由状态导出 facelet 字符串。
 * 对每个 cubie，把它的每张贴纸的局部法线用 rot 旋转到世界坐标，
 * 即可知道这张贴纸现在朝向哪个面。
 */
export function toFaceletString(state: CubeState): string {
  const n = state.size;
  const result = new Array<Face | undefined>(6 * n * n).fill(undefined);

  for (const cubie of state.cubies) {
    for (const sticker of homeStickers(cubie.home, n)) {
      const worldNormal = mulVec(cubie.rot, sticker.localNormal);
      const face = faceFromNormal(worldNormal);
      if (!face) throw new Error(t('engine.facelets.badNormal'));

      // 结构性校验：贴纸法线必须指向 cubie 所在位置的外侧，
      // 否则说明 cubie 的 pos 与 rot 不自洽（状态已损坏）。
      for (let axis = 0; axis < 3; axis++) {
        const dir = worldNormal[axis];
        if (dir === 0) continue;
        const expected = dir > 0 ? n - 1 : 0;
        if (cubie.pos[axis] !== expected) {
          throw new Error(t('engine.facelets.inconsistent', { id: cubie.id }));
        }
      }

      const idx = faceletIndex(face, cubie.pos, n);
      if (result[idx] !== undefined) throw new Error(t('engine.facelets.duplicate'));
      result[idx] = sticker.face;
    }
  }

  if (result.some((v) => v === undefined)) throw new Error(t('engine.facelets.incomplete'));
  return result.join('');
}

/** 由状态导出每个面的二维颜色网格（供 2D 展开图使用） */
export function toFaceletGrid(state: CubeState): Record<Face, Face[][]> {
  const n = state.size;
  const str = toFaceletString(state);
  const grid = {} as Record<Face, Face[][]>;
  FACES.forEach((face, faceIdx) => {
    const rows: Face[][] = [];
    for (let r = 0; r < n; r++) {
      const row: Face[] = [];
      for (let c = 0; c < n; c++) {
        row.push(str[faceIdx * n * n + r * n + c] as Face);
      }
      rows.push(row);
    }
    grid[face] = rows;
  });
  return grid;
}

/**
 * 判断是否已还原：每个面的所有贴纸颜色一致。
 *
 * 对 2×2 尤其重要 —— 2×2 没有中心块，存在「整体旋转后依然还原」的状态，
 * 用「是否等于单位状态」判断会漏判。
 */
export function isFaceletSolved(facelets: string, n: number): boolean {
  const perFace = n * n;
  for (let f = 0; f < 6; f++) {
    const first = facelets[f * perFace];
    for (let i = 1; i < perFace; i++) {
      if (facelets[f * perFace + i] !== first) return false;
    }
  }
  return true;
}

/** 面的外法线（供外部使用） */
export function faceNormal(face: Face): Vec3i {
  return FACE_SPECS[face].normal;
}
