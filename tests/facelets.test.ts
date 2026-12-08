/**
 * 与 cubejs 的交叉验证：确保本引擎的 facelet 表示、转动方向、
 * 角块/棱块编号与 Kociemba 标准约定逐位一致。
 *
 * 这是整个项目最关键的一致性测试 —— 只要它通过，
 * 3D 渲染（由同一份几何状态派生）与求解器输入就必然对齐。
 */
import { beforeAll, describe, expect, it } from 'vitest';
import {
  ALL_MOVES,
  applyMoves,
  createSolvedState,
  deriveCoordinates,
  generateScramble,
  movesToString,
  parseAlgorithm,
  toFaceletString,
} from '../src/cube-engine';
import { loadCubejs } from '../src/cube-engine/solver/vendor/cubejs-vendor';

const Cube = loadCubejs();

beforeAll(() => {
  Cube.initSolver();
});

describe('facelet 表示与 cubejs 一致', () => {
  it('还原状态的 facelet 字符串一致', () => {
    expect(toFaceletString(createSolvedState(3))).toBe(new Cube().asString());
    expect(toFaceletString(createSolvedState(3))).toBe(
      'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB',
    );
  });

  it('全部 18 种基础转动后 facelet 一致', () => {
    for (const move of ALL_MOVES) {
      const mine = applyMoves(createSolvedState(3), [move]);
      const theirs = new Cube().move(movesToString([move]));
      expect(toFaceletString(mine)).toBe(theirs.asString());
    }
  });

  it('随机公式 200 组后 facelet 一致', () => {
    let seed = 12345;
    const rng = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 200; i++) {
      const moves = generateScramble(3, { random: rng, length: 20 });
      const mine = applyMoves(createSolvedState(3), moves);
      const theirs = new Cube().move(movesToString(moves));
      expect(toFaceletString(mine)).toBe(theirs.asString());
    }
  });

  it('长公式（30 步）后 facelet 一致', () => {
    const algo = "R U R' U' F2 D L' B2 U R2 D' F L2 U' B D2 R F' U2 L D' B2 R' U F2 D L2 B' U' R2";
    const mine = applyMoves(createSolvedState(3), parseAlgorithm(algo));
    const theirs = new Cube().move(algo);
    expect(toFaceletString(mine)).toBe(theirs.asString());
  });
});

describe('角块 / 棱块坐标与 cubejs 一致', () => {
  it('还原状态坐标为单位', () => {
    const coords = deriveCoordinates(toFaceletString(createSolvedState(3)), 3);
    expect(coords.cp).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(coords.co).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
    expect(coords.ep).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(coords.eo).toEqual(new Array(12).fill(0));
  });

  it('随机状态下 cp / co / ep / eo 全部一致', () => {
    let seed = 777;
    const rng = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 100; i++) {
      const moves = generateScramble(3, { random: rng, length: 22 });
      const mine = applyMoves(createSolvedState(3), moves);
      const theirs = new Cube().move(movesToString(moves)) as unknown as {
        cp: number[];
        co: number[];
        ep: number[];
        eo: number[];
      };
      const coords = deriveCoordinates(toFaceletString(mine), 3);
      expect(coords.cp).toEqual(theirs.cp);
      expect(coords.co).toEqual(theirs.co);
      expect(coords.ep).toEqual(theirs.ep);
      expect(coords.eo).toEqual(theirs.eo);
    }
  });
});

describe('2×2 facelet 表示', () => {
  it('还原状态的 24 字符串符合预期', () => {
    expect(toFaceletString(createSolvedState(2))).toBe('UUUURRRRFFFFDDDDLLLLBBBB');
  });

  it('转动后每个面仍然恰好 4 张贴纸', () => {
    const state = applyMoves(createSolvedState(2), parseAlgorithm("R U F' D2 L B'"));
    const str = toFaceletString(state);
    expect(str.length).toBe(24);
    for (const face of 'URFDLB') {
      expect(str.split('').filter((c) => c === face).length).toBe(4);
    }
  });
});
