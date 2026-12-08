/**
 * 公式解析器。
 *
 * 支持标准 Singmaster 记号：
 *   R L U D F B        顺时针 90°
 *   R' L' U' D' F' B'  逆时针 90°
 *   R2 L2 U2 D2 F2 B2  180°
 *   R2' 等价于 R2（容错）
 *   M E S 及其逆 / 180°（中间层，仅 3×3 可执行）
 *
 * 允许使用空格、换行分隔，也允许紧凑写法（如 "RUR'U'"）。
 * 遇到无法识别的记号会抛出带位置信息的错误。
 */
import type { Move, MoveFace } from '../types';
import { t } from '../../i18n/core';

const TOKEN_RE = /([URFDLBMES])(2'|'|2)?/g;

/** 解析单步转动 */
export function parseMove(token: string): Move {
  const trimmed = token.trim();
  const match = /^([URFDLBMES])(2'|'|2)?$/.exec(trimmed);
  if (!match) throw new Error(t('engine.parse.badToken', { token }));
  const face = match[1] as MoveFace;
  const suffix = match[2];
  if (!suffix || suffix === '') return { face, turns: 1 };
  if (suffix === '2' || suffix === "2'") return { face, turns: 2 };
  return { face, turns: 3 };
}

/** 解析公式，返回转动序列 */
export function parseAlgorithm(text: string): Move[] {
  const moves: Move[] = [];
  let cursor = 0;
  TOKEN_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TOKEN_RE.exec(text)) !== null) {
    // 两次匹配之间只允许出现空白
    const gap = text.slice(cursor, match.index);
    if (gap.trim() !== '') {
      throw new Error(t('engine.parse.badContent', { text: gap.trim(), pos: cursor }));
    }
    moves.push(parseMove(match[0]));
    cursor = match.index + match[0].length;
  }

  const tail = text.slice(cursor);
  if (tail.trim() !== '') {
    throw new Error(t('engine.parse.badContent', { text: tail.trim(), pos: cursor }));
  }

  return moves;
}

/** 判断字符串是否是合法公式（不抛错版本） */
export function isValidAlgorithm(text: string): boolean {
  try {
    parseAlgorithm(text);
    return true;
  } catch {
    return false;
  }
}
