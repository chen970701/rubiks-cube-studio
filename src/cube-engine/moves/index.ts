/**
 * Singmaster 记号：转动与字符串之间的互转、求逆、简化。
 */
import type { Face, Move, MoveFace } from '../types';
import { MOVE_SPECS, SLICE_FACES, isSliceFace } from '../core/faces';

/** 六个基础面 */
export const BASE_FACES: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];

/** 全部 18 种基础转动（顺序固定，便于生成移动表） */
export const ALL_MOVES: readonly Move[] = BASE_FACES.flatMap((face) => [
  { face, turns: 1 } as Move,
  { face, turns: 2 } as Move,
  { face, turns: 3 } as Move,
]);

/** 全部 9 种切片转动（M E S × 顺 / 逆 / 180°），仅 3×3 可用 */
export const SLICE_MOVES: readonly Move[] = SLICE_FACES.flatMap((face) => [
  { face, turns: 1 } as Move,
  { face, turns: 2 } as Move,
  { face, turns: 3 } as Move,
]);

/** 是否为中间层转动 */
export function isSliceMove(move: Move): boolean {
  return isSliceFace(move.face);
}

export function moveToString(move: Move): string {
  if (move.turns === 1) return move.face;
  if (move.turns === 2) return `${move.face}2`;
  return `${move.face}'`;
}

export function movesToString(moves: readonly Move[]): string {
  return moves.map(moveToString).join(' ');
}

/** 单步转动的逆 */
export function invertMove(move: Move): Move {
  const turns = ((4 - move.turns) % 4) as 1 | 2 | 3;
  return { face: move.face, turns };
}

/** 公式的逆（逆序 + 逐步取逆） */
export function invertMoves(moves: readonly Move[]): Move[] {
  return [...moves].reverse().map(invertMove);
}

/** 两步转动是否作用于同一面 */
export function sameFace(a: Move, b: Move): boolean {
  return a.face === b.face;
}

/** 两步转动是否作用于同一条轴（相同面、相对面或同轴的中间层） */
export function sameAxis(a: Move, b: Move): boolean {
  return MOVE_SPECS[a.face].axis === MOVE_SPECS[b.face].axis;
}

/** 规范化 turns 到 0..3 */
function normTurns(t: number): 0 | 1 | 2 | 3 {
  return (((t % 4) + 4) % 4) as 0 | 1 | 2 | 3;
}

/**
 * 公式简化。
 *
 * 规则：同一条轴上的转动互相可交换（相同面或相对面），因此
 * 把极大同轴区间内的转动按面合并（转数相加 mod 4），转数为 0 的消去。
 * 反复执行直到稳定。
 *
 * 例：R R' → 空；R R → R2；R L R' → L；U D U2 → D U'
 */
export function simplifyMoves(moves: readonly Move[]): Move[] {
  let current = [...moves];
  let changed = true;

  while (changed) {
    changed = false;
    const out: Move[] = [];
    let i = 0;
    while (i < current.length) {
      // 找出从 i 开始、全部位于同一条轴上的极大区间
      const axis = MOVE_SPECS[current[i].face].axis;
      let j = i;
      while (j < current.length && MOVE_SPECS[current[j].face].axis === axis) j++;

      const run = current.slice(i, j);
      const order: MoveFace[] = [];
      const sums = new Map<MoveFace, number>();
      for (const m of run) {
        if (!sums.has(m.face)) order.push(m.face);
        sums.set(m.face, (sums.get(m.face) ?? 0) + m.turns);
      }
      const collapsed: Move[] = [];
      for (const face of order) {
        const t = normTurns(sums.get(face) ?? 0);
        if (t !== 0) collapsed.push({ face, turns: t });
      }

      if (collapsed.length !== run.length) changed = true;
      out.push(...collapsed);
      i = j;
    }
    current = out;
  }

  return current;
}

/** 统计公式步数 */
export function countMoves(moves: readonly Move[]): number {
  return moves.length;
}
