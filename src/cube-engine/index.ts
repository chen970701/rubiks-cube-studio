/**
 * Cube Engine —— 魔方逻辑层统一入口。
 *
 * 这一层完全不依赖 Three.js / React，可以在 Node 中直接运行与测试。
 * 3D 展示层只允许「读取状态」和「请求转动」，不允许自己维护魔方状态。
 */
import { isFaceletSolved, toFaceletString } from './core/facelets';
import {
  applyMove,
  applyMoves,
  cloneState,
  createSolvedState,
  deserializeState,
  rotateWholeCube,
  serializeState,
} from './core/state';
import { generateScramble } from './scramble';
import { solve, solveSync, verifySolution, warmUpSolvers } from './solver';
import type { CubeEngine, CubeSize, CubeState, Move, ScrambleOptions, SolveResult, ValidationResult } from './types';
import { validateState } from './validation';

export const cubeEngine: CubeEngine = {
  initialize(size: CubeSize): CubeState {
    return createSolvedState(size);
  },

  rotate(state: CubeState, move: Move): CubeState {
    return applyMove(state, move);
  },

  applyMoves(state: CubeState, moves: readonly Move[]): CubeState {
    return applyMoves(state, moves);
  },

  scramble(size: CubeSize, options?: ScrambleOptions): Move[] {
    return generateScramble(size, options);
  },

  solve(state: CubeState): Promise<SolveResult> {
    return solve(state);
  },

  isSolved(state: CubeState): boolean {
    return isFaceletSolved(toFaceletString(state), state.size);
  },

  validate(state: CubeState): ValidationResult {
    return validateState(state);
  },

  serialize(state: CubeState): string {
    return serializeState(state);
  },

  deserialize(raw: string): CubeState {
    return deserializeState(raw);
  },
};

// ---- 具名导出，便于按需引入 ----
export { createSolvedState, applyMove, applyMoves, cloneState, rotateWholeCube, serializeState, deserializeState };
export { generateScramble, isValidScramble, DEFAULT_SCRAMBLE_RANGE } from './scramble';
export { toFaceletString, toFaceletGrid, isFaceletSolved, homeStickers } from './core/facelets';
export {
  MOVE_SPECS,
  SLICE_FACES,
  isSliceFace,
  type MoveSpec,
  type LayerKind,
} from './core/faces';
export {
  layerIndexOf,
  moveFaceFromAxisLayer,
  moveToLayerMove,
  layerMoveToMove,
  conjugateMove,
  type LayerMove,
} from './core/layers';
export {
  allCubeRotations,
  centersAtHome,
  findCenterNormalization,
  normalizeCenters,
} from './core/orientation';

/** 判断状态是否已还原（每个面的贴纸颜色一致） */
export function isSolved(state: CubeState): boolean {
  return isFaceletSolved(toFaceletString(state), state.size);
}
export { deriveCoordinates, validateFacelets, validateState } from './validation';
export {
  FACES,
  FACE_SPECS,
  FACE_COLORS,
  FACE_LABELS,
  faceFromNormal,
  faceFromAxisSign,
  areOpposite,
} from './core/faces';
export {
  ALL_MOVES,
  BASE_FACES,
  SLICE_MOVES,
  isSliceMove,
  moveToString,
  movesToString,
  invertMove,
  invertMoves,
  simplifyMoves,
} from './moves';
export { parseAlgorithm, parseMove, isValidAlgorithm } from './parser';
export { solve, solveSync, verifySolution, warmUpSolvers };
export * from './types';
