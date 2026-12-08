/**
 * 随机打乱生成。
 *
 * 第一版使用「随机合法转动序列」，不保证数学意义上的均匀随机状态
 * （真正的随机状态生成需要随机状态 + 求解器，后续可扩展）。
 *
 * 约束：
 *  - 不连续转动同一个面（避免 R R' 这类无意义操作）
 *  - 不出现同一条轴上连续三次转动（避免 R L R 这类可合并序列）
 */
import type { CubeSize, Face, Move, ScrambleOptions } from '../types';
import { areOpposite } from '../core/faces';
import { t } from '../../i18n/core';

export const DEFAULT_SCRAMBLE_RANGE: Record<CubeSize, { min: number; max: number }> = {
  2: { min: 11, max: 20 },
  3: { min: 20, max: 25 },
};

const FACES: readonly Face[] = ['U', 'R', 'F', 'D', 'L', 'B'];
const TURNS: readonly (1 | 2 | 3)[] = [1, 2, 3];

/** 校验生成的序列是否满足打乱约束（测试与运行时共用） */
export function isValidScramble(moves: readonly Move[]): boolean {
  for (let i = 1; i < moves.length; i++) {
    if (moves[i].face === moves[i - 1].face) return false;
  }
  for (let i = 2; i < moves.length; i++) {
    if (
      moves[i].face === moves[i - 2].face &&
      areOpposite(moves[i].face, moves[i - 1].face)
    ) {
      return false;
    }
  }
  return true;
}

/** 生成随机打乱公式 */
export function generateScramble(size: CubeSize, options: ScrambleOptions = {}): Move[] {
  const random = options.random ?? Math.random;
  const range = DEFAULT_SCRAMBLE_RANGE[size];
  const min = options.minLength ?? range.min;
  const max = options.maxLength ?? range.max;

  const length =
    options.length ?? Math.floor(random() * (max - min + 1)) + min;

  const moves: Move[] = [];
  let prev: Move | null = null;
  let prevPrev: Move | null = null;

  let guard = 0;
  while (moves.length < length) {
    if (guard++ > length * 50) {
      throw new Error(t('engine.scramble.tooTight'));
    }
    const face = FACES[Math.floor(random() * FACES.length)];
    const turns = TURNS[Math.floor(random() * TURNS.length)];
    const candidate: Move = { face, turns };

    if (prev && candidate.face === prev.face) continue;
    if (
      prev &&
      prevPrev &&
      candidate.face === prevPrev.face &&
      areOpposite(candidate.face, prev.face)
    ) {
      continue;
    }

    moves.push(candidate);
    prevPrev = prev;
    prev = candidate;
  }

  return moves;
}
