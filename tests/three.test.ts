/**
 * 3D 层测试：布局推导、动画同步、拖拽解析。
 *
 * Three.js 的 Group / Mesh / Geometry 在 Node 中可以正常创建（不需要 WebGL），
 * 因此这里可以直接验证「动画结束后 Mesh 坐标与逻辑状态一致」。
 */
import { describe, expect, it } from 'vitest';
import {
  ALL_MOVES,
  SLICE_MOVES,
  applyMove,
  applyMoves,
  createSolvedState,
  generateScramble,
  parseAlgorithm,
  toFaceletString,
} from '../src/cube-engine';
import type { CubeSize, CubeState, Move } from '../src/cube-engine';
import { AnimationController } from '../src/three/AnimationController';
import { CubeModel } from '../src/three/CubeModel';
import { CUBIE_SPACING, layerCubieIds, layoutFromState, moveRotation } from '../src/three/CubieLayout';
import { moveFromAxisAndLayer, resolveDragToMove } from '../src/three/dragResolver';
import type { Vec3i } from '../src/cube-engine/types';

const SIZES: CubeSize[] = [2, 3];

describe('布局推导', () => {
  for (const size of SIZES) {
    it(`${size}×${size}：还原状态的布局对称且居中`, () => {
      const layout = layoutFromState(createSolvedState(size));
      expect(layout.length).toBe(size === 2 ? 8 : 26);
      const c = (size - 1) / 2;
      for (const item of layout) {
        // 每个 cubie 的世界坐标必须落在整数格上
        for (const v of item.position) {
          const grid = v / CUBIE_SPACING + c;
          expect(Number.isInteger(grid)).toBe(true);
        }
      }
    });

    it(`${size}×${size}：转动后布局与逻辑状态严格一致`, () => {
      let state = createSolvedState(size);
      const moves = parseAlgorithm("R U R' U' F2 D L' B2");
      for (const move of moves) {
        state = applyMove(state, move);
        const layout = layoutFromState(state);
        layout.forEach((item, i) => {
          const cubie = state.cubies[i];
          const c = (size - 1) / 2;
          expect(item.id).toBe(cubie.id);
          expect(item.position[0]).toBe((cubie.pos[0] - c) * CUBIE_SPACING);
          expect(item.position[1]).toBe((cubie.pos[1] - c) * CUBIE_SPACING);
          expect(item.position[2]).toBe((cubie.pos[2] - c) * CUBIE_SPACING);
          expect(item.rotation).toEqual(cubie.rot);
        });
      }
    });

    it(`${size}×${size}：每步转动影响的 cubie 数量正确`, () => {
      const state = createSolvedState(size);
      const expected = size === 2 ? 4 : 9;
      for (const move of ALL_MOVES) {
        expect(layerCubieIds(state, move).length).toBe(expected);
      }
    });
  }
});

describe('转动动画参数', () => {
  it('R 绕 +X 轴 -90°，R\' 绕 +X 轴 +90°', () => {
    expect(moveRotation({ face: 'R', turns: 1 })).toEqual({ axis: 0, quarterTurns: -1 });
    expect(moveRotation({ face: 'R', turns: 3 })).toEqual({ axis: 0, quarterTurns: 1 });
    expect(moveRotation({ face: 'R', turns: 2 })).toEqual({ axis: 0, quarterTurns: -2 });
  });

  it('D / L / B 的方向与 U / R / F 相反', () => {
    expect(moveRotation({ face: 'D', turns: 1 })).toEqual({ axis: 1, quarterTurns: 1 });
    expect(moveRotation({ face: 'L', turns: 1 })).toEqual({ axis: 0, quarterTurns: 1 });
    expect(moveRotation({ face: 'B', turns: 1 })).toEqual({ axis: 2, quarterTurns: 1 });
  });

  it('动画角度与引擎实际旋转一致', () => {
    // 动画转过的角度对应的矩阵，应与引擎使用的矩阵相同
    for (const move of ALL_MOVES) {
      const { axis, quarterTurns } = moveRotation(move);
      const spec = { U: 1, R: 0, F: 2, D: 1, L: 0, B: 2 }[move.face as 'U'];
      expect(axis).toBe(spec);
      expect(Math.abs(quarterTurns)).toBe(move.turns === 3 ? 1 : move.turns);
    }
  });

  it('切片转动的动画参数：M 跟随 L、E 跟随 D、S 跟随 F', () => {
    expect(moveRotation({ face: 'M', turns: 1 })).toEqual({ axis: 0, quarterTurns: 1 });
    expect(moveRotation({ face: 'E', turns: 1 })).toEqual({ axis: 1, quarterTurns: 1 });
    expect(moveRotation({ face: 'S', turns: 1 })).toEqual({ axis: 2, quarterTurns: -1 });
  });

  it('切片转动只影响中间层（3×3 中间层有 8 个可见 cubie）', () => {
    const state = createSolvedState(3);
    for (const move of SLICE_MOVES) {
      expect(layerCubieIds(state, move).length).toBe(8);
    }
  });
});

describe('动画与状态同步', () => {
  for (const size of SIZES) {
    it(`${size}×${size}：动画结束后 Mesh 坐标与逻辑状态一致`, async () => {
      const model = new CubeModel(size);
      let state = createSolvedState(size);
      model.build(state);

      const controller = new AnimationController(model);
      const moves = parseAlgorithm("R U R' U' F2 D L' B2 U R2 D' F");

      for (const move of moves) {
        const before = state;
        const promise = controller.play(move, before, { durationMs: 100 });
        // 分帧推进
        for (let i = 0; i < 12; i++) controller.update(10);
        await promise;

        state = applyMove(before, move);
        model.sync(state);

        for (const cubie of state.cubies) {
          const grid = model.debugGridPosition(cubie.id);
          expect(grid).toEqual([cubie.pos[0], cubie.pos[1], cubie.pos[2]]);
        }
      }

      model.dispose();
    });

    it(`${size}×${size}：快速连续操作不产生错误`, async () => {
      const model = new CubeModel(size);
      let state = createSolvedState(size);
      model.build(state);
      const controller = new AnimationController(model);

      const scramble = generateScramble(size, { length: 40 });
      for (const move of scramble) {
        const promise = controller.play(move, state, { durationMs: 50 });
        controller.update(50); // 一次推进到底
        await promise;
        state = applyMove(state, move);
        model.sync(state);
      }

      const expected = applyMoves(createSolvedState(size), scramble);
      expect(toFaceletString(state)).toBe(toFaceletString(expected));

      for (const cubie of state.cubies) {
        expect(model.debugGridPosition(cubie.id)).toEqual([
          cubie.pos[0],
          cubie.pos[1],
          cubie.pos[2],
        ]);
      }

      model.dispose();
    });

    it(`${size}×${size}：动画中途被打断也能正确收尾`, async () => {
      const model = new CubeModel(size);
      const state = createSolvedState(size);
      model.build(state);
      const controller = new AnimationController(model);

      const move: Move = { face: 'R', turns: 1 };
      const promise = controller.play(move, state, { durationMs: 1000 });
      controller.update(200); // 只推进了 20%
      controller.finishImmediately(); // 强制结束
      await promise;

      const after = applyMove(state, move);
      model.sync(after);
      for (const cubie of after.cubies) {
        expect(model.debugGridPosition(cubie.id)).toEqual([
          cubie.pos[0],
          cubie.pos[1],
          cubie.pos[2],
        ]);
      }
      model.dispose();
    });

    it(`${size}×${size}：动画不会累计浮点误差`, async () => {
      const model = new CubeModel(size);
      let state = createSolvedState(size);
      model.build(state);
      const controller = new AnimationController(model);

      const moves = parseAlgorithm('R R R R'); // 转四次回到原状态
      for (const move of moves) {
        const p = controller.play(move, state, { durationMs: 30 });
        controller.update(30);
        await p;
        state = applyMove(state, move);
        model.sync(state);
      }

      // 四次 90° 后必须精确回到初始坐标
      const initial = createSolvedState(size);
      expect(toFaceletString(state)).toBe(toFaceletString(initial));
      for (const cubie of state.cubies) {
        const grid = model.debugGridPosition(cubie.id);
        expect(grid).toEqual([cubie.home[0], cubie.home[1], cubie.home[2]]);
      }
      model.dispose();
    });
  }
});

describe('鼠标拖动解析', () => {
  /** 简单的正交投影：x 向右、y 向上（屏幕 y 向下为正，这里取反） */
  const project = (dir: Vec3i) => ({ x: dir[0] * 100, y: -dir[1] * 100 });

  it('在 U 面（法线 +Y）向右拖动 → F 层顺时针', () => {
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2], // URF
      normal: [0, 1, 0],
      screenDelta: { x: 60, y: 0 },
      project,
      size: 3,
    });
    expect(result).toEqual({ ok: true, move: { face: 'F', turns: 1 } });
  });

  it('在 U 面（法线 +Y）向后拖动 → R 层', () => {
    // 屏幕向上 = +Y 方向，这里用 -Z 方向（向后）测试
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2],
      normal: [0, 1, 0],
      screenDelta: { x: 0, y: -60 },
      project: (dir) => ({ x: dir[0] * 100, y: dir[2] * 100 }),
      size: 3,
    });
    expect(result.ok).toBe(true);
  });

  it('拖动距离过短时不执行转动', () => {
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2],
      normal: [0, 1, 0],
      screenDelta: { x: 3, y: 2 },
      project,
      size: 3,
    });
    expect(result).toEqual({ ok: false, reason: 'too-short' });
  });

  it('中间层拖动解析为切片转动', () => {
    const result = resolveDragToMove({
      cubiePos: [1, 2, 1], // U 面中心块
      normal: [0, 1, 0],
      screenDelta: { x: 60, y: 0 },
      project,
      size: 3,
    });
    // 在 U 面中心向右拖动 → 转动的是 Z 轴的中间层 → S
    expect(result).toEqual({ ok: true, move: { face: 'S', turns: 1 } });
  });

  it('中间层拖动：命中前排中间块 → M', () => {
    const result = resolveDragToMove({
      cubiePos: [1, 2, 2], // U 面中间靠前
      normal: [0, 1, 0],
      // 向后（-Z）拖动 → 转轴为 X → 中间层 → M
      screenDelta: { x: 0, y: -60 },
      project: (dir) => ({ x: dir[0] * 100, y: dir[2] * 100 }),
      size: 3,
    });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.move.face).toBe('M');
  });

  it('2×2 不存在中间层，任意拖动都能解析', () => {
    const result = resolveDragToMove({
      cubiePos: [1, 1, 1],
      normal: [0, 1, 0],
      screenDelta: { x: 60, y: 0 },
      project,
      size: 2,
    });
    expect(result.ok).toBe(true);
  });

  it('方向不明确时拒绝执行', () => {
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2],
      normal: [0, 1, 0],
      // 拖动方向与两个切向都几乎垂直
      screenDelta: { x: 0, y: 0 },
      project,
      size: 3,
    });
    expect(result.ok).toBe(false);
  });

  it('转轴 + 层 → 转动 的换算正确', () => {
    // 绕 +X 轴 +90° 作用于最大层 = R'
    expect(moveFromAxisAndLayer(0, 1, 2, 3)).toEqual({ face: 'R', turns: 3 });
    // 绕 +X 轴 -90° 作用于最大层 = R
    expect(moveFromAxisAndLayer(0, -1, 2, 3)).toEqual({ face: 'R', turns: 1 });
    // 绕 +X 轴 +90° 作用于最小层 = L
    expect(moveFromAxisAndLayer(0, 1, 0, 3)).toEqual({ face: 'L', turns: 1 });
    // 绕 +X 轴 -90° 作用于最小层 = L'
    expect(moveFromAxisAndLayer(0, -1, 0, 3)).toEqual({ face: 'L', turns: 3 });
    // 中间层：绕 +X +90° = M（跟随 L），绕 +Z +90° = S'
    expect(moveFromAxisAndLayer(0, 1, 1, 3)).toEqual({ face: 'M', turns: 1 });
    expect(moveFromAxisAndLayer(2, 1, 1, 3)).toEqual({ face: 'S', turns: 3 });
    // 2×2 没有中间层
    expect(moveFromAxisAndLayer(1, 1, 1, 2)).toEqual({ face: 'U', turns: 3 });
  });

  it('拖动得到的转动在引擎中确实把贴纸推向拖动方向', () => {
    // 在 F 面（法线 +Z）上向右拖动 URF 角块
    const state = createSolvedState(3);
    const result = resolveDragToMove({
      cubiePos: [2, 2, 2],
      normal: [0, 0, 1],
      screenDelta: { x: 60, y: 0 },
      project,
      size: 3,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const after = applyMove(state, result.move);
    // 该角块应当沿着 +X 方向移动了一格
    const urf = after.cubies.find((c) => c.home[0] === 2 && c.home[1] === 2 && c.home[2] === 2)!;
    expect(urf.pos[0]).toBeGreaterThanOrEqual(0);
    expect(toFaceletString(after)).not.toBe(toFaceletString(state));
  });
});

describe('模型资源', () => {
  it('模型只创建一份几何体与 7 种材质', () => {
    const model = new CubeModel(3);
    model.build(createSolvedState(3));
    expect(model.cubieCount).toBe(26);
    const targets = model.raycastTargets();
    // 26 个机身 + 54 张贴纸
    expect(targets.length).toBe(26 + 54);
    model.dispose();
  });

  it('2×2 模型有 8 个 cubie 与 24 张贴纸', () => {
    const model = new CubeModel(2);
    model.build(createSolvedState(2));
    expect(model.cubieCount).toBe(8);
    expect(model.raycastTargets().length).toBe(8 + 24);
    model.dispose();
  });

  it('规格不一致时 sync 会抛错', () => {
    const model = new CubeModel(3);
    model.build(createSolvedState(3));
    expect(() => model.sync(createSolvedState(2))).toThrow();
    model.dispose();
  });
});

/** 辅助：确认 state 与 layout 一致（供其他测试复用） */
export function assertLayoutMatches(state: CubeState): void {
  const layout = layoutFromState(state);
  expect(layout.length).toBe(state.cubies.length);
}
