import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES,
  BASE_FACES,
  applyMove,
  applyMoves,
  createSolvedState,
  invertMove,
  invertMoves,
  isSolved,
  moveToString,
  movesToString,
  parseAlgorithm,
  simplifyMoves,
  toFaceletString,
} from '../src/cube-engine';
import type { CubeSize, Move } from '../src/cube-engine';

const SIZES: CubeSize[] = [2, 3];

function sameFacelets(a: string, b: string): boolean {
  return a === b;
}

describe('基础转动', () => {
  for (const size of SIZES) {
    describe(`${size}×${size}`, () => {
      it('还原状态是合法的且判定为已还原', () => {
        const state = createSolvedState(size);
        expect(isSolved(state)).toBe(true);
        expect(state.cubies.length).toBe(size === 2 ? 8 : 26);
      });

      for (const face of BASE_FACES) {
        const cw: Move = { face, turns: 1 };
        const ccw: Move = { face, turns: 3 };
        const half: Move = { face, turns: 2 };

        it(`${face}：转四次回到原状态`, () => {
          const start = createSolvedState(size);
          const base = toFaceletString(start);
          let state = start;
          for (let i = 0; i < 4; i++) state = applyMove(state, cw);
          expect(sameFacelets(toFaceletString(state), base)).toBe(true);
        });

        it(`${face}：转动一次再执行逆操作回到原状态`, () => {
          const start = createSolvedState(size);
          const base = toFaceletString(start);
          const state = applyMove(applyMove(start, cw), invertMove(cw));
          expect(sameFacelets(toFaceletString(state), base)).toBe(true);
        });

        it(`${face}：两次 90° 等于 180°`, () => {
          const start = createSolvedState(size);
          const twice = applyMove(applyMove(start, cw), cw);
          const once = applyMove(start, half);
          expect(sameFacelets(toFaceletString(twice), toFaceletString(once))).toBe(true);
        });

        it(`${face}：180° 两次回到原状态`, () => {
          const start = createSolvedState(size);
          const base = toFaceletString(start);
          const state = applyMove(applyMove(start, half), half);
          expect(sameFacelets(toFaceletString(state), base)).toBe(true);
        });

        it(`${face}：顺时针 + 逆时针 = 恒等`, () => {
          const start = createSolvedState(size);
          const base = toFaceletString(start);
          const state = applyMoves(start, [cw, ccw]);
          expect(sameFacelets(toFaceletString(state), base)).toBe(true);
        });
      }

      it('单步转动不会改变 cubie 数量与坐标范围', () => {
        let state = createSolvedState(size);
        for (const move of ALL_MOVES) {
          state = applyMove(state, move);
          expect(state.cubies.length).toBe(size === 2 ? 8 : 26);
          for (const cubie of state.cubies) {
            for (const v of cubie.pos) {
              expect(v).toBeGreaterThanOrEqual(0);
              expect(v).toBeLessThanOrEqual(size - 1);
            }
          }
        }
      });

      it('转动保持旋转矩阵为纯旋转（行列式为 1）', () => {
        let state = createSolvedState(size);
        const moves = parseAlgorithm("R U R' U' F2 D L' B2");
        state = applyMoves(state, moves);
        for (const cubie of state.cubies) {
          const m = cubie.rot;
          const det =
            m[0] * (m[4] * m[8] - m[5] * m[7]) -
            m[1] * (m[3] * m[8] - m[5] * m[6]) +
            m[2] * (m[3] * m[7] - m[4] * m[6]);
          expect(det).toBe(1);
        }
      });
    });
  }

  it('「六面各转四次」之后状态还原', () => {
    for (const size of SIZES) {
      const moves = BASE_FACES.flatMap((face) => [
        { face, turns: 1 } as Move,
        { face, turns: 1 } as Move,
        { face, turns: 1 } as Move,
        { face, turns: 1 } as Move,
      ]);
      const state = applyMoves(createSolvedState(size), moves);
      expect(isSolved(state)).toBe(true);
    }
  });
});

describe('公式与逆公式', () => {
  const algos = [
    "R U R' U'",
    "F2 D L' B2 U R2 D' F",
    "R U R' U R U2 R'",
    "L' U' L U L' U2 L",
    "D R2 U' F B' L2 D' R U2",
  ];

  for (const size of SIZES) {
    for (const algo of algos) {
      it(`${size}×${size}：${algo} 执行后再执行逆公式回到原状态`, () => {
        const start = createSolvedState(size);
        const base = toFaceletString(start);
        const moves = parseAlgorithm(algo);
        const forward = applyMoves(start, moves);
        const back = applyMoves(forward, invertMoves(moves));
        expect(sameFacelets(toFaceletString(back), base)).toBe(true);
      });
    }
  }

  it('常见公式具有预期阶数', () => {
    // (R U R' U') 的阶是 6
    const moves = parseAlgorithm("R U R' U'");
    let state = createSolvedState(3);
    const base = toFaceletString(createSolvedState(3));
    let steps = 0;
    do {
      state = applyMoves(state, moves);
      steps++;
    } while (toFaceletString(state) !== base && steps < 20);
    expect(steps).toBe(6);
  });

  it('超级翻转序列回到原状态且阶不超过 1260', () => {
    const moves = parseAlgorithm("R U2 D' B D'");
    const base = toFaceletString(createSolvedState(3));
    let state = createSolvedState(3);
    let steps = 0;
    do {
      state = applyMoves(state, moves);
      steps++;
    } while (toFaceletString(state) !== base && steps < 2000);
    expect(toFaceletString(state)).toBe(base);
    expect(steps).toBeLessThanOrEqual(1260);
  });
});

describe('记号与简化', () => {
  it('moveToString / parseAlgorithm 往返一致', () => {
    for (const move of ALL_MOVES) {
      const token = moveToString(move);
      const parsed = parseAlgorithm(token);
      expect(parsed).toEqual([move]);
    }
  });

  it('解析器支持紧凑写法', () => {
    expect(parseAlgorithm("RUR'U'")).toEqual(parseAlgorithm("R U R' U'"));
  });

  it('解析器拒绝非法记号', () => {
    expect(() => parseAlgorithm('R X')).toThrow();
    expect(() => parseAlgorithm('R3')).toThrow();
    expect(() => parseAlgorithm('hello')).toThrow();
  });

  it('R2\' 等价于 R2', () => {
    expect(parseAlgorithm("R2'")).toEqual(parseAlgorithm('R2'));
  });

  it('简化：R R\' → 空', () => {
    expect(simplifyMoves(parseAlgorithm("R R'"))).toEqual([]);
  });

  it('简化：R R → R2', () => {
    expect(movesToString(simplifyMoves(parseAlgorithm('R R')))).toBe('R2');
  });

  it('简化：R R R → R\'', () => {
    expect(movesToString(simplifyMoves(parseAlgorithm('R R R')))).toBe("R'");
  });

  it('简化：R L R\' → L（同轴可交换）', () => {
    expect(movesToString(simplifyMoves(parseAlgorithm("R L R'")))).toBe('L');
  });

  it('简化：U D U2 → U\' D（同轴可交换，顺序无关）', () => {
    const simplified = simplifyMoves(parseAlgorithm('U D U2'));
    expect(movesToString(simplified)).toBe("U' D");
    // 与原公式等价
    const a = applyMoves(createSolvedState(3), parseAlgorithm('U D U2'));
    const b = applyMoves(createSolvedState(3), simplified);
    expect(toFaceletString(a)).toBe(toFaceletString(b));
  });

  it('简化后与原公式等价', () => {
    const algo = "R R' U U2 D' D F F F L' L R2 R2";
    const moves = parseAlgorithm(algo);
    const simplified = simplifyMoves(moves);
    const a = applyMoves(createSolvedState(3), moves);
    const b = applyMoves(createSolvedState(3), simplified);
    expect(toFaceletString(a)).toBe(toFaceletString(b));
    expect(simplified.length).toBeLessThan(moves.length);
  });

  it('逆公式长度不变且二次求逆回到自身', () => {
    const moves = parseAlgorithm("R U2 F' D L2 B");
    expect(invertMoves(invertMoves(moves))).toEqual(moves);
  });
});
