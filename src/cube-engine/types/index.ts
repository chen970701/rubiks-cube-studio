/**
 * 魔方引擎公共类型定义。
 *
 * 坐标系约定（逻辑坐标系，与相机视角无关）：
 *   +X = R（右）   -X = L（左）
 *   +Y = U（上）   -Y = D（下）
 *   +Z = F（前）   -Z = B（后）
 *
 * 网格坐标 g ∈ [0, n-1]，中心点 c = (n-1)/2，世界坐标 = (g - c) * 间距。
 * 该表示同时适用于 2×2（c = 0.5）与 3×3（c = 1），并可自然扩展到 4×4 / 5×5。
 */

/** 支持的魔方规格（架构上可扩展到 4/5，第一版仅实现 2 与 3） */
export type CubeSize = 2 | 3;

/** 逻辑面 */
export type Face = 'U' | 'R' | 'F' | 'D' | 'L' | 'B';

/**
 * 中间层（切片）转动。
 * 约定与 Singmaster 一致：M 跟随 L，E 跟随 D，S 跟随 F。
 * 切片会带动中心块，因此只存在于奇数阶魔方（3×3）。
 */
export type SliceFace = 'M' | 'E' | 'S';

/** 一步转动可以作用的面：六个外层 + 三个中间层 */
export type MoveFace = Face | SliceFace;

/** 坐标轴索引：0 = X, 1 = Y, 2 = Z */
export type Axis = 0 | 1 | 2;

/** 整数三维向量 */
export type Vec3i = readonly [number, number, number];

/** 整数 3×3 旋转矩阵，行主序，长度 9 */
export type Mat3i = readonly [
  number, number, number,
  number, number, number,
  number, number, number,
];

/**
 * 一步转动。
 * turns = 1 → 顺时针 90°（如 R）
 * turns = 2 → 180°（如 R2）
 * turns = 3 → 逆时针 90°（如 R'，等价于顺时针转 3 次）
 */
export interface Move {
  readonly face: MoveFace;
  readonly turns: 1 | 2 | 3;
}

/** 小立方体类型 */
export type CubieKind = 'corner' | 'edge' | 'center';

/**
 * 单个小立方体。
 * - home：还原状态下的网格坐标（不可变，决定它有哪些贴纸）
 * - pos ：当前网格坐标
 * - rot ：当前朝向（整数旋转矩阵，作用在以 home 姿态定义的局部坐标上）
 */
export interface Cubie {
  readonly id: number;
  readonly kind: CubieKind;
  readonly home: Vec3i;
  readonly pos: Vec3i;
  readonly rot: Mat3i;
}

/** 魔方逻辑状态（唯一真源，3D 展示必须由它派生） */
export interface CubeState {
  readonly size: CubeSize;
  readonly cubies: readonly Cubie[];
}

/** 角块/棱块的排列与朝向（Kociemba 约定，用于合法性验证） */
export interface CubieCoordinates {
  /** cp[i] = 位于槽位 i 的角块编号 */
  readonly cp: readonly number[];
  /** co[i] = 位于槽位 i 的角块扭转量 0..2 */
  readonly co: readonly number[];
  /** ep[i] = 位于槽位 i 的棱块编号（2×2 时为空） */
  readonly ep: readonly number[];
  /** eo[i] = 位于槽位 i 的棱块翻转量 0..1（2×2 时为空） */
  readonly eo: readonly number[];
}

/** 状态合法性检查结果 */
export interface ValidationResult {
  readonly valid: boolean;
  /** 非法时的原因说明 */
  readonly reason?: string;
}

/** 求解结果 */
export interface SolveResult {
  readonly moves: Move[];
  /** 求解耗时（毫秒） */
  readonly elapsedMs: number;
  /** 使用的算法名称 */
  readonly algorithm: string;
}

/** 统一的魔方引擎接口 */
export interface CubeEngine {
  initialize(size: CubeSize): CubeState;
  rotate(state: CubeState, move: Move): CubeState;
  applyMoves(state: CubeState, moves: readonly Move[]): CubeState;
  scramble(size: CubeSize, options?: ScrambleOptions): Move[];
  solve(state: CubeState): Promise<SolveResult>;
  isSolved(state: CubeState): boolean;
  validate(state: CubeState): ValidationResult;
  serialize(state: CubeState): string;
  deserialize(raw: string): CubeState;
}

/** 打乱参数 */
export interface ScrambleOptions {
  /** 步数；不传则在 [minLength, maxLength] 内随机 */
  readonly length?: number;
  readonly minLength?: number;
  readonly maxLength?: number;
  /** 随机数发生器，便于测试可复现 */
  readonly random?: () => number;
}
