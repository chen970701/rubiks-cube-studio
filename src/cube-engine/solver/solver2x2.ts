/**
 * 2×2 专用求解器：IDA* + 剪枝表。
 *
 * 原理
 * ----
 * 2×2 只有 8 个角块，没有中心块，因此「整体旋转后仍然还原」的状态也算还原。
 * 标准做法是：先把 DBL 角块通过一次整体旋转固定到原位（位置与朝向都归位），
 * 剩下的 7 个角块构成 7! × 3^6 = 3,674,160 个状态，且全部可以用
 * U / R / F 三个面（不触碰 DBL）转动到达。
 *
 * 于是搜索空间为：
 *   perm 坐标：7! = 5040
 *   ori  坐标：3^6 = 729
 * 分别用 BFS 预计算到还原状态的最短距离作为剪枝表，
 * IDA* 的启发函数取两者最大值，深度上限 11（2×2 的上帝之数）。
 *
 * 求得解法后，需要把「规范化坐标系」下的转动换算回真实坐标系：
 * 设 G 为把 DBL 角块归位的整体旋转，规范化状态 C' = G·C，
 * 若 M·C' = I，则 (G⁻¹·M·G)·C = G⁻¹（一个整体旋转，视觉上已还原）。
 * 整体旋转把面映射到面且保持手性，因此每步只需换面、不改转数。
 */
import { MOVE_SPECS, faceFromNormal } from '../core/faces';
import { layerIndexOf } from '../core/layers';
import { matPow, mulVec, rotateGridPos, rotMat, transpose } from '../core/math';
import { rotateWholeCube } from '../core/state';
import type { CubeState, Mat3i, Move, Vec3i } from '../types';
import { t as translate } from '../../i18n/core';

const N = 2;
const CENTER = (N - 1) / 2; // 0.5
const MAX_DEPTH = 11;

/** 2×2 求解只使用不触碰 DBL 的三个面 */
const SOLVER_MOVES: readonly Move[] = [
  { face: 'U', turns: 1 }, { face: 'U', turns: 2 }, { face: 'U', turns: 3 },
  { face: 'R', turns: 1 }, { face: 'R', turns: 2 }, { face: 'R', turns: 3 },
  { face: 'F', turns: 1 }, { face: 'F', turns: 2 }, { face: 'F', turns: 3 },
];
const MOVE_COUNT = SOLVER_MOVES.length;

// ---------------------------------------------------------------------------
// 槽位几何
// ---------------------------------------------------------------------------

/** 角块槽位编号：bit0 = x 在高侧，bit1 = y 在高侧，bit2 = z 在高侧。0 号即 DBL */
function slotIndex(pos: Vec3i): number {
  return (pos[0] > CENTER ? 1 : 0) | (pos[1] > CENTER ? 2 : 0) | (pos[2] > CENTER ? 4 : 0);
}

function slotPosition(idx: number): Vec3i {
  return [idx & 1 ? N - 1 : 0, idx & 2 ? N - 1 : 0, idx & 4 ? N - 1 : 0];
}

function slotSigns(idx: number): [1 | -1, 1 | -1, 1 | -1] {
  return [idx & 1 ? 1 : -1, idx & 2 ? 1 : -1, idx & 4 ? 1 : -1];
}

/**
 * 槽位的三个外法线，顺序与 analysis.ts 中的角块顺序一致
 * （从外部看为顺时针，第一项恒为 U/D 方向）。
 */
function slotDirections(idx: number): [Vec3i, Vec3i, Vec3i] {
  const [sx, sy, sz] = slotSigns(idx);
  const y: Vec3i = [0, sy, 0];
  const x: Vec3i = [sx, 0, 0];
  const z: Vec3i = [0, 0, sz];
  return sx * sy * sz > 0 ? [y, x, z] : [y, z, x];
}

function sameVec(a: Vec3i, b: Vec3i): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

/** cubie 的 U/D 参考贴纸当前指向槽位的第几个方向（0..2） */
function orientationOf(rot: Mat3i, homeYSign: 1 | -1, slot: number): number {
  const world = mulVec(rot, [0, homeYSign, 0]);
  const dirs = slotDirections(slot);
  for (let k = 0; k < 3; k++) {
    if (sameVec(dirs[k], world)) return k;
  }
  throw new Error(translate('engine.solver2.orientationMismatch'));
}

// ---------------------------------------------------------------------------
// 坐标编码
// ---------------------------------------------------------------------------

const PERM_SIZE = 5040; // 7!
const ORI_SIZE = 729; // 3^6

/** perm[0..6] 对应槽位 1..7，值为 cubie 编号 1..7 */
function encodePerm(perm: readonly number[]): number {
  let idx = 0;
  for (let i = 0; i < 7; i++) {
    let smaller = 0;
    for (let j = i + 1; j < 7; j++) if (perm[j] < perm[i]) smaller++;
    idx = idx * (7 - i) + smaller;
  }
  return idx;
}

function decodePerm(idx: number, out: number[]): void {
  const available = [1, 2, 3, 4, 5, 6, 7];
  let rest = idx;
  for (let i = 0; i < 7; i++) {
    const base = 7 - i;
    const q = Math.floor(rest / factorial(base - 1));
    rest = rest % factorial(base - 1);
    out[i] = available[q];
    available.splice(q, 1);
  }
}

const FACT = [1, 1, 2, 6, 24, 120, 720, 5040];
function factorial(n: number): number {
  return FACT[n];
}

/** ori[0..6] 对应槽位 1..7；第 7 项由「扭转量之和 ≡ 0 (mod 3)」推出 */
function encodeOri(ori: readonly number[]): number {
  let idx = 0;
  for (let i = 0; i < 6; i++) idx = idx * 3 + ori[i];
  return idx;
}

function decodeOri(idx: number, out: number[]): void {
  let rest = idx;
  let sum = 0;
  for (let i = 5; i >= 0; i--) {
    const v = rest % 3;
    rest = Math.floor(rest / 3);
    out[i] = v;
    sum += v;
  }
  out[6] = (3 - (sum % 3)) % 3;
}

// ---------------------------------------------------------------------------
// 移动表与剪枝表（惰性构建，全局缓存）
// ---------------------------------------------------------------------------

interface Tables {
  /** [move * PERM_SIZE + permIdx] */
  permMove: Uint16Array;
  /** [move * ORI_SIZE + oriIdx] */
  oriMove: Uint16Array;
  prunePerm: Uint8Array;
  pruneOri: Uint8Array;
}

let tables: Tables | null = null;

function moveMatrix(move: Move): Mat3i {
  const spec = MOVE_SPECS[move.face];
  return matPow(rotMat(spec.axis, spec.baseDir), move.turns);
}

function buildTables(): Tables {
  // 槽位映射与朝向映射
  const slotMap: number[][] = [];
  const oriMap: number[][][] = [];

  for (const move of SOLVER_MOVES) {
    const spec = MOVE_SPECS[move.face];
    const m = moveMatrix(move);
    const layerValue = layerIndexOf(move.face, N);
    const sMap: number[] = new Array(8).fill(0);
    const oMap: number[][] = [];
    for (let s = 0; s < 8; s++) {
      const pos = slotPosition(s);
      // 只有位于被转动那一层的槽位才会改变
      const nextSlot =
        pos[spec.axis] === layerValue ? slotIndex(rotateGridPos(pos, m, N)) : s;
      sMap[s] = nextSlot;
      const nextDirs = slotDirections(nextSlot);
      const dirs = slotDirections(s);
      const perOri: number[] = [];
      for (let o = 0; o < 3; o++) {
        const rotated = nextSlot === s ? dirs[o] : mulVec(m, dirs[o]);
        let found = -1;
        for (let k = 0; k < 3; k++) {
          if (sameVec(nextDirs[k], rotated)) {
            found = k;
            break;
          }
        }
        if (found < 0) throw new Error('移动表构建失败：朝向无法映射');
        perOri.push(found);
      }
      oMap.push(perOri);
    }
    slotMap.push(sMap);
    oriMap.push(oMap);
  }

  // perm 移动表
  const permMove = new Uint16Array(MOVE_COUNT * PERM_SIZE);
  const permBuf = new Array<number>(7).fill(0);
  const nextPerm = new Array<number>(7).fill(0);
  for (let p = 0; p < PERM_SIZE; p++) {
    decodePerm(p, permBuf);
    for (let mi = 0; mi < MOVE_COUNT; mi++) {
      nextPerm.fill(0);
      for (let i = 0; i < 7; i++) {
        const fromSlot = i + 1;
        const toSlot = slotMap[mi][fromSlot];
        if (toSlot === 0) throw new Error('移动表构建失败：DBL 被移动');
        nextPerm[toSlot - 1] = permBuf[i];
      }
      permMove[mi * PERM_SIZE + p] = encodePerm(nextPerm);
    }
  }

  // ori 移动表
  const oriMove = new Uint16Array(MOVE_COUNT * ORI_SIZE);
  const oriBuf = new Array<number>(7).fill(0);
  const nextOri = new Array<number>(7).fill(0);
  for (let o = 0; o < ORI_SIZE; o++) {
    decodeOri(o, oriBuf);
    for (let mi = 0; mi < MOVE_COUNT; mi++) {
      nextOri.fill(0);
      for (let i = 0; i < 7; i++) {
        const fromSlot = i + 1;
        const toSlot = slotMap[mi][fromSlot];
        nextOri[toSlot - 1] = oriMap[mi][fromSlot][oriBuf[i]];
      }
      oriMove[mi * ORI_SIZE + o] = encodeOri(nextOri);
    }
  }

  const prunePerm = buildPruningTable(PERM_SIZE, permMove);
  const pruneOri = buildPruningTable(ORI_SIZE, oriMove);

  return { permMove, oriMove, prunePerm, pruneOri };
}

function buildPruningTable(size: number, moveTable: Uint16Array): Uint8Array {
  const dist = new Uint8Array(size).fill(255);
  dist[0] = 0;
  let frontier: number[] = [0];
  let depth = 0;
  while (frontier.length > 0) {
    const next: number[] = [];
    for (const state of frontier) {
      for (let mi = 0; mi < MOVE_COUNT; mi++) {
        const target = moveTable[mi * size + state];
        if (dist[target] === 255) {
          dist[target] = depth + 1;
          next.push(target);
        }
      }
    }
    frontier = next;
    depth++;
  }
  return dist;
}

function getTables(): Tables {
  if (!tables) tables = buildTables();
  return tables;
}

/** 预热：提前构建移动表与剪枝表（建议在 Worker 中调用） */
export function warmUp2x2Solver(): void {
  getTables();
}

// ---------------------------------------------------------------------------
// IDA* 搜索
// ---------------------------------------------------------------------------

function search(
  t: Tables,
  permIdx: number,
  oriIdx: number,
  depth: number,
  lastFace: number,
  path: Move[],
): boolean {
  const h = Math.max(t.prunePerm[permIdx], t.pruneOri[oriIdx]);
  if (h > depth) return false;
  if (depth === 0) return permIdx === 0 && oriIdx === 0;

  for (let mi = 0; mi < MOVE_COUNT; mi++) {
    const face = Math.floor(mi / 3);
    if (face === lastFace) continue; // 不连续转同一面
    path.push(SOLVER_MOVES[mi]);
    if (
      search(
        t,
        t.permMove[mi * PERM_SIZE + permIdx],
        t.oriMove[mi * ORI_SIZE + oriIdx],
        depth - 1,
        face,
        path,
      )
    ) {
      return true;
    }
    path.pop();
  }
  return false;
}

// ---------------------------------------------------------------------------
// 对外接口
// ---------------------------------------------------------------------------

/**
 * 求解 2×2 状态，返回最短还原序列。
 * 若状态本身已还原（任意朝向），返回空数组。
 */
export function solve2x2(state: CubeState): Move[] {
  if (state.size !== 2) throw new Error(translate('engine.solver2.only2'));
  const t = getTables();

  // 1. 找到 DBL 角块（home 位于 (0,0,0)），用它的朝向把整个魔方转正
  const dbl = state.cubies.find(
    (c) => c.home[0] === 0 && c.home[1] === 0 && c.home[2] === 0,
  );
  if (!dbl) throw new Error(translate('engine.solver2.missingDbl'));

  const g = transpose(dbl.rot);
  const normalized = rotateWholeCube(state, g);

  // 2. 推导 perm / ori 坐标
  const perm = new Array<number>(7).fill(0);
  const ori = new Array<number>(7).fill(0);
  for (const cubie of normalized.cubies) {
    const slot = slotIndex(cubie.pos);
    const id = slotIndex(cubie.home);
    if (slot === 0) {
      // DBL 必须已归位
      if (id !== 0) throw new Error(translate('engine.solver2.normNotDbl'));
      continue;
    }
    if (id === 0) throw new Error(translate('engine.solver2.normMoved'));
    const homeYSign: 1 | -1 = cubie.home[1] === N - 1 ? 1 : -1;
    perm[slot - 1] = id;
    ori[slot - 1] = orientationOf(cubie.rot, homeYSign, slot);
  }

  const permIdx = encodePerm(perm);
  const oriIdx = encodeOri(ori);

  // 3. IDA*
  const path: Move[] = [];
  const startDepth = Math.max(t.prunePerm[permIdx], t.pruneOri[oriIdx]);
  let found = false;
  for (let depth = startDepth; depth <= MAX_DEPTH && !found; depth++) {
    if (search(t, permIdx, oriIdx, depth, -1, path)) {
      found = true;
      break;
    }
  }
  if (!found) throw new Error(translate('engine.solver2.depthExceeded'));

  // 4. 把规范化坐标系下的转动换算回真实坐标系
  //    M' = G⁻¹·M·G，其中 G⁻¹ = dbl.rot
  const conjugated = path.map<Move>((move) => {
    const normal = MOVE_SPECS[move.face].normal;
    if (!normal) throw new Error(translate('engine.solver2.unexpectedSlice'));
    const mapped = faceFromNormal(mulVec(dbl.rot, normal));
    if (!mapped) throw new Error(translate('engine.solver2.conjugateFailed'));
    return { face: mapped, turns: move.turns };
  });

  return conjugated;
}

/** 求解器名称 */
/** 求解器名称（随界面语言变化） */
export function solver2x2Name(): string {
  return translate('engine.solver.name2x2');
}
