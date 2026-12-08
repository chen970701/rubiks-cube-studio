/**
 * 中间层（切片）转动 M / E / S 的测试。
 *
 * 覆盖：基础代数性质、中心块移动、中心块归一化、共轭换算，
 * 以及「打乱 + 随机切片 → 求解 → 必须真正还原」的随机测试。
 */
import { describe, expect, it } from 'vitest';
import {
  SLICE_MOVES,
  applyMove,
  applyMoves,
  centersAtHome,
  conjugateMove,
  createSolvedState,
  findCenterNormalization,
  generateScramble,
  invertMoves,
  isSolved,
  layerIndexOf,
  layerMoveToMove,
  moveToLayerMove,
  movesToString,
  normalizeCenters,
  parseAlgorithm,
  simplifyMoves,
  solveSync,
  toFaceletString,
  validateState,
  verifySolution,
} from '../src/cube-engine';
import type { CubeState, Move } from '../src/cube-engine/types';
import { rotateWholeCube } from '../src/cube-engine/core/state';
import { rotMat, transpose } from '../src/cube-engine/core/math';

const SLICES = parseAlgorithm('M E S');

/** 可复现的伪随机数 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sameState(a: CubeState, b: CubeState): boolean {
  return a.cubies.every((c, i) => {
    const o = b.cubies[i];
    return (
      c.pos[0] === o.pos[0] &&
      c.pos[1] === o.pos[1] &&
      c.pos[2] === o.pos[2] &&
      c.rot.join(',') === o.rot.join(',')
    );
  });
}

describe('切片转动基础性质', () => {
  it('中间层在 3×3 上位于坐标 1', () => {
    expect(layerIndexOf('M', 3)).toBe(1);
    expect(layerIndexOf('E', 3)).toBe(1);
    expect(layerIndexOf('S', 3)).toBe(1);
    expect(layerIndexOf('R', 3)).toBe(2);
    expect(layerIndexOf('L', 3)).toBe(0);
  });

  it('2×2 没有中间层', () => {
    expect(() => layerIndexOf('M', 2)).toThrow(/没有中间层/);
    expect(() => applyMove(createSolvedState(2), { face: 'M', turns: 1 })).toThrow(/没有中间层/);
  });

  for (const move of SLICE_MOVES) {
    const name = movesToString([move]);

    it(`${name}：执行四次回到原状态`, () => {
      const solved = createSolvedState(3);
      let state = solved;
      for (let i = 0; i < 4; i++) state = applyMove(state, move);
      expect(sameState(state, solved)).toBe(true);
      expect(toFaceletString(state)).toBe(toFaceletString(solved));
    });

    it(`${name}：转动 + 逆转动 = 原状态`, () => {
      const solved = createSolvedState(3);
      const inverse = invertMoves([move]);
      const state = applyMoves(applyMove(solved, move), inverse);
      expect(sameState(state, solved)).toBe(true);
    });
  }

  it('两次 90° 等于 180°', () => {
    const solved = createSolvedState(3);
    for (const face of ['M', 'E', 'S'] as const) {
      const quarter = applyMoves(solved, [
        { face, turns: 1 },
        { face, turns: 1 },
      ]);
      const half = applyMove(solved, { face, turns: 2 });
      expect(sameState(quarter, half)).toBe(true);
    }
  });

  it('公式与其逆公式连续执行回到原状态', () => {
    const solved = createSolvedState(3);
    const alg = parseAlgorithm("M E' S2 M' E S'");
    const state = applyMoves(solved, [...alg, ...invertMoves(alg)]);
    expect(sameState(state, solved)).toBe(true);
  });

  it('同轴转动可交换，简化结果正确', () => {
    // M 与 R、L 同轴，可交换；同面转数相加
    expect(movesToString(simplifyMoves(parseAlgorithm('M M')))).toBe('M2');
    expect(movesToString(simplifyMoves(parseAlgorithm("M M'")))).toBe('');
    expect(movesToString(simplifyMoves(parseAlgorithm("R M R'")))).toBe('M');
  });

  it('层转动与 Singmaster 转动可无损互转', () => {
    for (const move of [...SLICE_MOVES, ...parseAlgorithm('R U F D L B')]) {
      const lm = moveToLayerMove(move, 3);
      expect(layerMoveToMove(lm, 3)).toEqual(move);
    }
  });
});

describe('切片与中心块', () => {
  it('切片会移动中心块', () => {
    const solved = createSolvedState(3);
    expect(centersAtHome(solved)).toBe(true);
    for (const move of SLICES) {
      const after = applyMove(solved, move);
      expect(centersAtHome(after)).toBe(false);
      // 状态本身仍然合法
      expect(validateState(after).valid).toBe(true);
    }
  });

  it('外层转动不会移动中心块', () => {
    const solved = createSolvedState(3);
    const after = applyMoves(solved, parseAlgorithm("R U R' U' F2 D L' B2"));
    expect(centersAtHome(after)).toBe(true);
  });

  it('归一化能把中心块转回原位，且旋转可逆', () => {
    const solved = createSolvedState(3);
    const scrambled = applyMoves(solved, parseAlgorithm("M E S M' U R E' F2"));
    const { state: normalized, rotation } = normalizeCenters(scrambled);
    expect(centersAtHome(normalized)).toBe(true);
    // 用逆旋转（转置）可以回到原状态
    const back = rotateWholeCube(normalized, transpose(rotation));
    expect(sameState(back, scrambled)).toBe(true);
  });

  it('非法状态（中心块不构成整体旋转）归一化失败', () => {
    const solved = createSolvedState(3);
    // 手工把一个中心块挪到别处，破坏刚性
    const cubies = solved.cubies.map((c) => ({ ...c, pos: [...c.pos] as [number, number, number] }));
    const center = cubies.find((c) => c.kind === 'center')!;
    const other = cubies.find((c) => c.kind === 'center' && c.id !== center.id)!;
    const tmp = center.pos;
    center.pos = other.pos;
    other.pos = tmp;
    expect(findCenterNormalization({ size: 3, cubies })).toBeNull();
  });

  it('整体旋转后的状态仍然算「已还原」', () => {
    const solved = createSolvedState(3);
    const rotated = rotateWholeCube(solved, rotMat(1, 1));
    expect(centersAtHome(rotated)).toBe(false);
    expect(isSolved(rotated)).toBe(true);
  });
});

describe('共轭换算', () => {
  it('单位旋转下转动保持不变', () => {
    for (const move of [...SLICE_MOVES, ...parseAlgorithm('R U F D L B')]) {
      expect(conjugateMove(move, [1, 0, 0, 0, 1, 0, 0, 0, 1], 3)).toEqual(move);
    }
  });

  it('共轭后的转动在真实坐标系中等价于原转动', () => {
    // 真实状态 S，规范化状态 N = G·S
    const random = mulberry32(7);
    const solved = createSolvedState(3);
    const g = rotMat(1, 1);
    const s = applyMoves(solved, parseAlgorithm("R U M E' F2 S D'"));

    const randomMoves: Move[] = [];
    const faces = ['M', 'E', 'S', 'R', 'U', 'F'] as const;
    for (let i = 0; i < 12; i++) {
      randomMoves.push({
        face: faces[Math.floor(random() * faces.length)],
        turns: (1 + Math.floor(random() * 3)) as 1 | 2 | 3,
      });
    }

    for (const move of randomMoves) {
      // 规范化坐标系下执行 m
      const n = rotateWholeCube(s, g);
      const nAfter = applyMove(n, move);
      // 真实坐标系下执行共轭转动
      const sAfter = applyMove(s, conjugateMove(move, g, 3));
      expect(sameState(rotateWholeCube(sAfter, g), nAfter)).toBe(true);
    }
  });
});

describe('切片 + 求解（随机测试）', () => {
  it('仅由切片构成的乱序可以被求解', () => {
    const solved = createSolvedState(3);
    const state = applyMoves(solved, parseAlgorithm("M E S M' E' S' M2 E2 S2"));
    const result = solveSync(state);
    expect(verifySolution(state, result.moves)).toBe(true);
    expect(isSolved(applyMoves(state, result.moves))).toBe(true);
  });

  it('打乱 + 随机切片：30 组求解后必须真正还原', () => {
    const random = mulberry32(20261207);
    const faces = ['M', 'E', 'S', 'R', 'U', 'F', 'D', 'L', 'B'] as const;

    for (let round = 0; round < 30; round++) {
      let state = applyMoves(createSolvedState(3), generateScramble(3, { length: 20, random }));
      // 追加若干切片，让中心块离开原位
      for (let i = 0; i < 6; i++) {
        state = applyMove(state, {
          face: faces[Math.floor(random() * faces.length)],
          turns: (1 + Math.floor(random() * 3)) as 1 | 2 | 3,
        });
      }

      expect(validateState(state).valid).toBe(true);

      const result = solveSync(state);
      expect(verifySolution(state, result.moves)).toBe(true);
      const after = applyMoves(state, result.moves);
      expect(isSolved(after)).toBe(true);
      // 解法直接在用户当前的坐标系里播放，不需要额外的整体旋转：
      // 每个面都是纯色（面朝哪个方向由中心块决定）
      const facelets = toFaceletString(after);
      for (let f = 0; f < 6; f++) {
        const block = facelets.slice(f * 9, f * 9 + 9);
        expect(new Set(block.split('')).size).toBe(1);
      }
    }
  });
});
