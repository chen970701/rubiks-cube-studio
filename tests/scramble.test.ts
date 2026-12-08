import { describe, expect, it } from 'vitest';
import {
  applyMoves,
  createSolvedState,
  deserializeState,
  generateScramble,
  isSolved,
  isValidScramble,
  parseAlgorithm,
  serializeState,
  toFaceletString,
  validateFacelets,
  validateState,
} from '../src/cube-engine';
import type { CubeSize } from '../src/cube-engine';

const SIZES: CubeSize[] = [2, 3];

describe('随机打乱', () => {
  for (const size of SIZES) {
    it(`${size}×${size}：生成的序列满足约束且状态合法`, () => {
      for (let i = 0; i < 40; i++) {
        const moves = generateScramble(size);
        expect(isValidScramble(moves)).toBe(true);
        const state = applyMoves(createSolvedState(size), moves);
        expect(validateState(state).valid).toBe(true);
        expect(isSolved(state)).toBe(false);
      }
    });

    it(`${size}×${size}：步数落在默认区间内`, () => {
      for (let i = 0; i < 40; i++) {
        const moves = generateScramble(size);
        if (size === 2) {
          expect(moves.length).toBeGreaterThanOrEqual(11);
          expect(moves.length).toBeLessThanOrEqual(20);
        } else {
          expect(moves.length).toBeGreaterThanOrEqual(20);
          expect(moves.length).toBeLessThanOrEqual(25);
        }
      }
    });

    it(`${size}×${size}：可指定步数`, () => {
      const moves = generateScramble(size, { length: 7 });
      expect(moves.length).toBe(7);
      expect(isValidScramble(moves)).toBe(true);
    });

    it(`${size}×${size}：可复现（注入随机源）`, () => {
      let seed = 42;
      const rng = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      const a = generateScramble(size, { random: rng, length: 15 });
      seed = 42;
      const b = generateScramble(size, { random: rng, length: 15 });
      expect(a).toEqual(b);
    });

    it(`${size}×${size}：连续生成的打乱互不相同`, () => {
      const seen = new Set<string>();
      for (let i = 0; i < 20; i++) {
        seen.add(
          generateScramble(size)
            .map((m) => `${m.face}${m.turns}`)
            .join(' '),
        );
      }
      expect(seen.size).toBeGreaterThan(15);
    });
  }
});

describe('状态合法性验证', () => {
  it('还原状态合法', () => {
    for (const size of SIZES) {
      expect(validateState(createSolvedState(size)).valid).toBe(true);
    }
  });

  it('拒绝颜色数量不对的 facelet', () => {
    const bad = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'.replace('B', 'U');
    expect(validateState(createSolvedState(3)).valid).toBe(true);
    expect(validateFacelets(bad, 3).valid).toBe(false);
  });

  it('拒绝非法字符', () => {
    const bad = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'.replace('B', 'X');
    expect(validateFacelets(bad, 3).valid).toBe(false);
  });

  it('拒绝单棱翻转（翻转量之和为奇数）', () => {
    // 交换 UR 棱块的两张贴纸（U6 与 R2），得到一个不可能存在的状态
    const good = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
    const arr = good.split('');
    const tmp = arr[5]; // U6
    arr[5] = arr[10]; // R2
    arr[10] = tmp;
    expect(validateFacelets(arr.join(''), 3).valid).toBe(false);
  });
});

describe('序列化', () => {
  for (const size of SIZES) {
    it(`${size}×${size}：序列化 / 反序列化往返一致`, () => {
      const moves = parseAlgorithm("R U2 F' D L2 B U' R'");
      const state = applyMoves(createSolvedState(size), moves);
      const raw = serializeState(state);
      const restored = deserializeState(raw);
      expect(toFaceletString(restored)).toBe(toFaceletString(state));
      expect(serializeState(restored)).toBe(raw);
    });

    it(`${size}×${size}：反序列化后可继续转动`, () => {
      const state = applyMoves(createSolvedState(size), parseAlgorithm('R U'));
      const restored = deserializeState(serializeState(state));
      const next = applyMoves(restored, parseAlgorithm("U' R'"));
      expect(isSolved(next)).toBe(true);
    });
  }

  it('拒绝损坏的序列化数据', () => {
    expect(() => deserializeState('not json')).toThrow();
    expect(() => deserializeState('{"v":2,"size":3,"cubies":[]}')).toThrow();
    expect(() => deserializeState('{"v":1,"size":5,"cubies":[]}')).toThrow();
  });
});
