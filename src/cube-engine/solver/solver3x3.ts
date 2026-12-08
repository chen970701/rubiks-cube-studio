/**
 * 3×3 求解器：Kociemba Two-Phase Algorithm。
 *
 * 实现来源：cubejs@1.3.2（MIT），已 vendor 到 ./vendor/cubejs-vendor.ts。
 * 该实现包含完整的 Phase 1（进入 G1 子群）与 Phase 2（从 G1 还原）搜索，
 * 并使用移动表 + 剪枝表加速。
 *
 * 输入必须是合法状态：这里先做独立的合法性验证，再交给求解器，
 * 避免把非法状态交给一个不做校验的库。
 *
 * 中间层转动（M / E / S）会移动中心块，而 Kociemba 假定中心块固定，
 * 因此求解前先把中心块整体转正（normalizeCenters），
 * 求得解法后再用 conjugateMove 把每一步换算回用户看到的坐标系，
 * 这样播放时画面不会突然整体跳一下。
 */
import { validateFacelets } from '../core/analysis';
import { toFaceletString } from '../core/facelets';
import { conjugateMove } from '../core/layers';
import { normalizeCenters } from '../core/orientation';
import { parseAlgorithm } from '../parser';
import type { CubeState, Move } from '../types';
import { t } from '../../i18n/core';
import { loadCubejs } from './vendor/cubejs-vendor';

let initialized = false;

/** 初始化求解表（移动表 + 剪枝表）。耗时约 1~2 秒，应在 Worker 中执行。 */
export function init3x3Solver(): void {
  if (initialized) return;
  loadCubejs().initSolver();
  initialized = true;
}

/** 是否已完成初始化 */
export function is3x3SolverReady(): boolean {
  return initialized;
}

/** 求解 3×3 状态，返回还原序列 */
export function solve3x3(state: CubeState): Move[] {
  if (state.size !== 3) throw new Error(t('engine.solver3.only3'));

  // 中心块归位（外层转动不会改变中心块，此时旋转为单位矩阵）
  const { state: normalized, rotation } = normalizeCenters(state);

  const facelets = toFaceletString(normalized);
  const validation = validateFacelets(facelets, 3);
  if (!validation.valid) {
    throw new Error(
      t('engine.solver.invalidState', { reason: validation.reason ?? t('engine.common.unknown') }),
    );
  }

  init3x3Solver();
  const Cube = loadCubejs();
  const cube = Cube.fromString(facelets);

  if (cube.isSolved()) return [];

  const solution = cube.solve();
  if (typeof solution !== 'string' || solution.trim() === '') {
    throw new Error(t('engine.solver3.noSolution'));
  }

  // 解法位于「中心块归位」的坐标系中，换算回用户当前的坐标系
  return parseAlgorithm(solution).map((move) => conjugateMove(move, rotation, 3));
}

/** 求解器名称 */
/** 求解器名称（随界面语言变化） */
export function solver3x3Name(): string {
  return t('engine.solver.name3x3');
}
