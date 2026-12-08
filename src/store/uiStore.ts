/**
 * 界面辅助状态：移动端手势提示的显示策略。
 *
 * 提示会随用户熟练度逐步弱化：完成几次触摸转面后自动收起，
 * 用户也可以主动点「知道了」永久关闭（写入 LocalStorage）。
 */
import { create } from 'zustand';

const STORAGE_KEY = 'rcs.ui.v1';

/** 完成这么多次触摸转面后，手势提示自动收起 */
export const HINT_AUTO_HIDE_TURNS = 3;

interface Persisted {
  hintDismissed: boolean;
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { hintDismissed: false };
    const parsed = JSON.parse(raw) as Partial<Persisted>;
    return { hintDismissed: parsed.hintDismissed === true };
  } catch {
    return { hintDismissed: false };
  }
}

function save(state: Persisted): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 存储不可用时静默忽略
  }
}

export interface UiState {
  /** 用户用触摸完成转面的次数（不持久化） */
  touchTurns: number;
  /** 用户是否已主动关闭手势提示（持久化） */
  hintDismissed: boolean;
  /** 记录一次触摸转面 */
  recordTouchTurn: () => void;
  dismissHint: () => void;
  restoreHint: () => void;
}

const initial = load();

export const useUiStore = create<UiState>((set, get) => ({
  touchTurns: 0,
  hintDismissed: initial.hintDismissed,

  recordTouchTurn: () => set({ touchTurns: get().touchTurns + 1 }),

  dismissHint: () => {
    set({ hintDismissed: true });
    save({ hintDismissed: true });
  },

  restoreHint: () => {
    set({ hintDismissed: false, touchTurns: 0 });
    save({ hintDismissed: false });
  },
}));
