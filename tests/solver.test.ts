import { beforeAll, describe, expect, it } from 'vitest';
import {
  applyMoves,
  createSolvedState,
  generateScramble,
  invertMoves,
  isSolved,
  movesToString,
  parseAlgorithm,
  rotateWholeCube,
  solveSync,
  toFaceletString,
  validateState,
  verifySolution,
  warmUpSolvers,
} from '../src/cube-engine';
import { rotMat } from '../src/cube-engine/core/math';
import type { CubeSize } from '../src/cube-engine';

beforeAll(() => {
  warmUpSolvers();
});

/** 用固定种子生成可复现的随机数 */
function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

describe('2×2 求解器（IDA* + 剪枝表）', () => {
  it('已还原状态返回空解', () => {
    const result = solveSync(createSolvedState(2));
    expect(result.moves).toEqual([]);
    expect(result.algorithm).toContain('IDA*');
  });

  it('整体旋转后的还原状态同样判定为已还原，且返回空解', () => {
    // 2×2 没有中心块，整体旋转后依然六面同色
    const rotated = rotateWholeCube(createSolvedState(2), rotMat(1, 1));
    expect(isSolved(rotated)).toBe(true);
    expect(solveSync(rotated).moves).toEqual([]);
  });

  it('随机打乱 60 组：求解后必须还原', () => {
    const rng = makeRng(20240607);
    for (let i = 0; i < 60; i++) {
      const scramble = generateScramble(2, { random: rng, length: 18 });
      const state = applyMoves(createSolvedState(2), scramble);
      expect(validateState(state).valid).toBe(true);
      expect(isSolved(state)).toBe(false);

      const result = solveSync(state);
      expect(verifySolution(state, result.moves)).toBe(true);
      expect(isSolved(applyMoves(state, result.moves))).toBe(true);
      // 2×2 的上帝之数是 11
      expect(result.moves.length).toBeLessThanOrEqual(11);
    }
  });

  it('手工构造的最坏情况不超过 11 步', () => {
    const scrambles = [
      "R U R' U' R U R' U' R U R' U'",
      "F R U R' U' F' R U R' U'",
      "R2 U2 R2 U2 R2 U2",
      "U R2 F2 U' R2 F2",
    ];
    for (const algo of scrambles) {
      const state = applyMoves(createSolvedState(2), parseAlgorithm(algo));
      const result = solveSync(state);
      expect(result.moves.length).toBeLessThanOrEqual(11);
      expect(verifySolution(state, result.moves)).toBe(true);
    }
  });

  it('解法在真实状态上执行后六面同色', () => {
    const rng = makeRng(7);
    for (let i = 0; i < 20; i++) {
      const scramble = generateScramble(2, { random: rng });
      const state = applyMoves(createSolvedState(2), scramble);
      const { moves } = solveSync(state);
      const final = applyMoves(state, moves);
      const facelets = toFaceletString(final);
      for (let f = 0; f < 6; f++) {
        const face = facelets.slice(f * 4, f * 4 + 4);
        expect(new Set(face).size).toBe(1);
      }
    }
  });
});

describe('3×3 求解器（Kociemba Two-Phase）', () => {
  it('已还原状态返回空解', () => {
    const result = solveSync(createSolvedState(3));
    expect(result.moves).toEqual([]);
    expect(result.algorithm).toContain('Kociemba');
  });

  it('随机打乱 30 组：求解后必须还原', () => {
    const rng = makeRng(987654321);
    for (let i = 0; i < 30; i++) {
      const scramble = generateScramble(3, { random: rng, length: 25 });
      const state = applyMoves(createSolvedState(3), scramble);
      expect(validateState(state).valid).toBe(true);
      expect(isSolved(state)).toBe(false);

      const result = solveSync(state);
      expect(verifySolution(state, result.moves)).toBe(true);
      expect(isSolved(applyMoves(state, result.moves))).toBe(true);
      // Kociemba 两阶段算法的解长上限
      expect(result.moves.length).toBeLessThanOrEqual(22);
    }
  });

  it('经典打乱可以被还原', () => {
    const algo = "R U2 D' B D' R U2 D' B D'";
    const state = applyMoves(createSolvedState(3), parseAlgorithm(algo));
    const result = solveSync(state);
    expect(verifySolution(state, result.moves)).toBe(true);
  });

  it('打乱后再打乱仍可求解', () => {
    const rng = makeRng(11);
    const first = applyMoves(createSolvedState(3), generateScramble(3, { random: rng }));
    const second = applyMoves(first, generateScramble(3, { random: rng }));
    const result = solveSync(second);
    expect(verifySolution(second, result.moves)).toBe(true);
  });

  it('求解结果只使用基础六面转动', () => {
    const rng = makeRng(3);
    const state = applyMoves(createSolvedState(3), generateScramble(3, { random: rng }));
    const { moves } = solveSync(state);
    for (const m of moves) {
      expect('URFDLB'.includes(m.face)).toBe(true);
      expect([1, 2, 3]).toContain(m.turns);
    }
    expect(movesToString(moves).split(' ').length).toBe(moves.length);
  });
});

describe('求解器健壮性', () => {
  it('非法状态求解时抛出明确错误', () => {
    // 伪造一个不可能的状态：交换 URF 与 UFL 两个角块的位置（破坏奇偶性）
    const solved = createSolvedState(3);
    const cubies = solved.cubies.map((c) => ({
      ...c,
      pos: [...c.pos] as [number, number, number],
    }));
    const urf = cubies.find((c) => c.home[0] === 2 && c.home[1] === 2 && c.home[2] === 2)!;
    const ufl = cubies.find((c) => c.home[0] === 0 && c.home[1] === 2 && c.home[2] === 2)!;
    const tmp = urf.pos;
    urf.pos = ufl.pos;
    ufl.pos = tmp;

    const broken = { size: 3 as CubeSize, cubies };
    expect(validateState(broken).valid).toBe(false);
    expect(() => solveSync(broken)).toThrow(/非法/);
  });
});

describe('解法验证', () => {
  it('错误的解法会被识别出来', () => {
    const moves = parseAlgorithm('R U');
    const state = applyMoves(createSolvedState(3), moves);
    // 正确的逆序是 U' R'
    expect(verifySolution(state, invertMoves(moves))).toBe(true);
    // 顺序写反的「逆公式」并不能还原
    expect(verifySolution(state, parseAlgorithm("R' U'"))).toBe(false);
    // 重复执行原公式更不可能还原
    expect(verifySolution(state, moves)).toBe(false);
  });
});
