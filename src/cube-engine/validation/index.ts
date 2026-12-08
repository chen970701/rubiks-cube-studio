/**
 * 状态合法性验证入口。
 */
import type { CubeSize, CubeState, ValidationResult } from '../types';
import { t } from '../../i18n/core';
import { validateFacelets } from '../core/analysis';
import { toFaceletString } from '../core/facelets';
import { normalizeCenters } from '../core/orientation';

export { validateFacelets, deriveCoordinates } from '../core/analysis';

/**
 * 验证一个状态是否是合法（可还原）的魔方。
 *
 * 中间层转动（M / E / S）会移动中心块，此时角块 / 棱块的奇偶性在
 * 「固定中心」坐标系下必然不一致（M = L' R x'，含一次整体旋转），
 * 因此必须先把中心块转正再验证，否则会把完全可达的状态误判为非法。
 * 中心块本身不构成刚性整体旋转时，视为状态损坏。
 */
export function validateState(state: CubeState): ValidationResult {
  try {
    const { state: normalized } = normalizeCenters(state);
    return validateFacelets(toFaceletString(normalized), state.size);
  } catch (err) {
    return {
      valid: false,
      reason: err instanceof Error ? err.message : t('engine.common.unknownError'),
    };
  }
}

/** 便捷方法：直接验证 facelet 字符串 */
export function validateFaceletString(facelets: string, size: CubeSize): ValidationResult {
  return validateFacelets(facelets, size);
}
