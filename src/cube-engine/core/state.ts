/**
 * 魔方状态：创建、转动、序列化。
 *
 * 状态用「几何 cubie 模型」表示：每个小立方体记录自己的网格坐标 pos
 * 与整数旋转矩阵 rot。贴纸颜色由 home 位置决定，因此 3D 渲染只需读取
 * pos / rot 即可保证与逻辑状态严格一致。
 */
import type { CubeSize, CubeState, Cubie, CubieKind, Mat3i, Move, Vec3i } from '../types';
import { moveToLayerMove } from './layers';
import { IDENTITY, matPow, mulMat, rotateGridPos, rotMat } from './math';
import { t } from '../../i18n/core';

/** 创建还原状态 */
export function createSolvedState(size: CubeSize): CubeState {
  const n = size;
  const cubies: Cubie[] = [];
  let id = 0;
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) {
      for (let z = 0; z < n; z++) {
        const boundaryCount = [x, y, z].filter((v) => v === 0 || v === n - 1).length;
        if (boundaryCount === 0) continue; // 内部中心（仅 3×3 存在），不可见
        const kind: CubieKind =
          boundaryCount === 3 ? 'corner' : boundaryCount === 2 ? 'edge' : 'center';
        cubies.push({
          id: id++,
          kind,
          home: [x, y, z],
          pos: [x, y, z],
          rot: IDENTITY,
        });
      }
    }
  }
  return { size, cubies };
}

/** 深拷贝状态 */
export function cloneState(state: CubeState): CubeState {
  return { size: state.size, cubies: state.cubies.map((c) => ({ ...c })) };
}

/**
 * 执行一步转动，返回新状态（不可变更新）。
 *
 * 做法：选中该层所有 cubie，用整数旋转矩阵同时旋转它们的 pos 与 rot。
 * 外层（R L U D F B）与中间层（M E S）走同一条路径，
 * 中间层在 2×2 上不存在，layerIndexOf 会抛出明确错误。
 */
export function applyMove(state: CubeState, move: Move): CubeState {
  const n = state.size;
  const { axis, layer, quarterTurns } = moveToLayerMove(move, n);
  const m = matPow(rotMat(axis, 1), quarterTurns);

  const cubies = state.cubies.map((cubie) => {
    if (cubie.pos[axis] !== layer) return cubie;
    return {
      ...cubie,
      pos: rotateGridPos(cubie.pos, m, n),
      rot: mulMat(m, cubie.rot),
    };
  });

  return { size: state.size, cubies };
}

/** 依次执行多步转动 */
export function applyMoves(state: CubeState, moves: readonly Move[]): CubeState {
  let current = state;
  for (const move of moves) current = applyMove(current, move);
  return current;
}

/**
 * 把整个魔方状态绕中心做一次整体旋转（不是合法转动，仅用于
 * 2×2 求解前的规范化与内部计算）。
 */
export function rotateWholeCube(state: CubeState, m: Mat3i): CubeState {
  const n = state.size;
  return {
    size: state.size,
    cubies: state.cubies.map((cubie) => ({
      ...cubie,
      pos: rotateGridPos(cubie.pos, m, n),
      rot: mulMat(m, cubie.rot),
    })),
  };
}

/** 查找位于指定网格坐标的 cubie */
export function cubieAt(state: CubeState, pos: Vec3i): Cubie | undefined {
  return state.cubies.find(
    (c) => c.pos[0] === pos[0] && c.pos[1] === pos[1] && c.pos[2] === pos[2],
  );
}

/** 查找指定 id 的 cubie */
export function cubieById(state: CubeState, id: number): Cubie {
  const cubie = state.cubies.find((c) => c.id === id);
  if (!cubie) throw new Error(t('engine.state.missingCubie', { id, size: state.size }));
  return cubie;
}

/** 按网格坐标建立索引，便于批量查询 */
export function buildPositionIndex(state: CubeState): Map<string, Cubie> {
  const map = new Map<string, Cubie>();
  for (const cubie of state.cubies) {
    map.set(`${cubie.pos[0]},${cubie.pos[1]},${cubie.pos[2]}`, cubie);
  }
  return map;
}

/**
 * 序列化为紧凑 JSON 字符串。
 * 格式：{"v":1,"size":3,"cubies":[[id,kind,px,py,pz,r0..r8], ...]}
 */
export function serializeState(state: CubeState): string {
  const kindCode: Record<CubieKind, number> = { corner: 0, edge: 1, center: 2 };
  const payload = {
    v: 1,
    size: state.size,
    cubies: state.cubies.map((c) => [
      c.id,
      kindCode[c.kind],
      c.pos[0], c.pos[1], c.pos[2],
      ...c.rot,
    ]),
  };
  return JSON.stringify(payload);
}

/** 反序列化；结构非法时抛错 */
export function deserializeState(raw: string): CubeState {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(t('engine.state.notJson'));
  }
  if (typeof parsed !== 'object' || parsed === null) throw new Error(t('engine.state.badFormat'));
  const data = parsed as { v?: number; size?: number; cubies?: unknown };
  if (data.v !== 1) throw new Error(t('engine.state.badVersion', { v: String(data.v) }));
  if (data.size !== 2 && data.size !== 3) throw new Error(t('engine.state.badSize', { size: String(data.size) }));
  if (!Array.isArray(data.cubies)) throw new Error(t('engine.state.noCubies'));

  const n = data.size;
  const kinds: CubieKind[] = ['corner', 'edge', 'center'];
  const cubies: Cubie[] = [];

  for (const row of data.cubies as unknown[]) {
    if (!Array.isArray(row) || row.length !== 14) throw new Error(t('engine.state.badCubieLength'));
    const nums = row as number[];
    for (const v of nums) {
      if (!Number.isInteger(v)) throw new Error(t('engine.state.nonInteger'));
    }
    const [id, kindIdx, px, py, pz] = nums;
    const inRange = (v: number) => v >= 0 && v <= n - 1;
    if (!inRange(px) || !inRange(py) || !inRange(pz)) throw new Error(t('engine.state.outOfRange'));
    if (kindIdx < 0 || kindIdx > 2) throw new Error(t('engine.state.badKind'));
    cubies.push({
      id,
      kind: kinds[kindIdx],
      home: [0, 0, 0], // 下面重建
      pos: [px, py, pz],
      rot: nums.slice(5, 14) as unknown as Mat3i,
    });
  }

  // home 由「按 id 排序后的初始布局」重建，保证与 createSolvedState 一致
  const solved = createSolvedState(n);
  if (cubies.length !== solved.cubies.length) throw new Error(t('engine.state.countMismatch'));
  const homeById = new Map(solved.cubies.map((c) => [c.id, c.home]));
  const rebuilt = cubies.map((c) => {
    const home = homeById.get(c.id);
    if (!home) throw new Error(t('engine.state.foreignCubie', { id: c.id, n }));
    return { ...c, home };
  });

  return { size: n, cubies: rebuilt };
}
