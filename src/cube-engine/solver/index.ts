/**
 * 求解器统一入口。
 *
 * 流程：校验状态 → 选择算法 → 求解 → **在副本上执行解法并验证确实还原** → 返回。
 * 验证不通过的结果一律不返回给调用方，从根本上杜绝「假解」。
 */
import { isFaceletSolved, toFaceletString } from '../core/facelets';
import { applyMoves, cloneState } from '../core/state';
import { validateState } from '../validation';
import type { CubeState, Move, SolveResult } from '../types';
import { t } from '../../i18n/core';
import { solve2x2, solver2x2Name, warmUp2x2Solver } from './solver2x2';
import { init3x3Solver, solve3x3, solver3x3Name } from './solver3x3';

export { solver2x2Name, solver3x3Name };

/** 预热两种求解器（建议在 Worker 启动时调用） */
export function warmUpSolvers(): void {
  warmUp2x2Solver();
  init3x3Solver();
}

/**
 * 验证解法：把解法应用到状态的副本上，检查是否六面颜色全部正确。
 */
export function verifySolution(state: CubeState, moves: readonly Move[]): boolean {
  const copy = cloneState(state);
  const result = applyMoves(copy, moves);
  return isFaceletSolved(toFaceletString(result), result.size);
}

/** 同步求解（会阻塞调用线程，请只在 Worker 中使用） */
export function solveSync(state: CubeState): SolveResult {
  const started = performance.now();

  const validation = validateState(state);
  if (!validation.valid) {
    throw new Error(
      t('engine.solver.invalidState', { reason: validation.reason ?? t('engine.common.unknown') }),
    );
  }

  let moves: Move[];
  let algorithm: string;

  if (state.size === 2) {
    moves = solve2x2(state);
    algorithm = solver2x2Name();
  } else {
    moves = solve3x3(state);
    algorithm = solver3x3Name();
  }

  if (!verifySolution(state, moves)) {
    throw new Error(t('engine.solver.verifyFailed'));
  }

  return {
    moves,
    elapsedMs: performance.now() - started,
    algorithm,
  };
}

/** 异步求解（对外接口） */
export async function solve(state: CubeState): Promise<SolveResult> {
  return solveSync(state);
}
