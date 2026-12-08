/**
 * 用户偏好设置（LocalStorage 持久化）。
 */
import { create } from 'zustand';

export type PlaybackSpeed = 'slow' | 'normal' | 'fast';

export interface SettingsState {
  /** 手动转动的动画时长（毫秒） */
  animationMs: number;
  /** 2×2 打乱步数区间 */
  scramble2: { min: number; max: number };
  /** 3×3 打乱步数区间 */
  scramble3: { min: number; max: number };
  /** 还原播放速度 */
  playbackSpeed: PlaybackSpeed;
  /** 是否显示 2D 展开图 */
  showNet: boolean;
  /** 是否启用键盘快捷键 */
  keyboardEnabled: boolean;
  setAnimationMs: (ms: number) => void;
  setScrambleRange: (size: 2 | 3, min: number, max: number) => void;
  setPlaybackSpeed: (speed: PlaybackSpeed) => void;
  setShowNet: (show: boolean) => void;
  setKeyboardEnabled: (enabled: boolean) => void;
  reset: () => void;
}

const STORAGE_KEY = 'rcs.settings.v1';

/** 各播放速度对应的单步时长（毫秒） */
export const PLAYBACK_DURATION: Record<PlaybackSpeed, number> = {
  slow: 460,
  normal: 240,
  fast: 120,
};

const DEFAULTS = {
  animationMs: 200,
  scramble2: { min: 11, max: 20 },
  scramble3: { min: 20, max: 25 },
  playbackSpeed: 'normal' as PlaybackSpeed,
  showNet: true,
  keyboardEnabled: true,
};

function load(): typeof DEFAULTS {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<typeof DEFAULTS>;
    return {
      animationMs: clamp(parsed.animationMs ?? DEFAULTS.animationMs, 0, 1000),
      scramble2: {
        min: clamp(parsed.scramble2?.min ?? DEFAULTS.scramble2.min, 1, 60),
        max: clamp(parsed.scramble2?.max ?? DEFAULTS.scramble2.max, 1, 60),
      },
      scramble3: {
        min: clamp(parsed.scramble3?.min ?? DEFAULTS.scramble3.min, 1, 60),
        max: clamp(parsed.scramble3?.max ?? DEFAULTS.scramble3.max, 1, 60),
      },
      playbackSpeed: isSpeed(parsed.playbackSpeed) ? parsed.playbackSpeed : DEFAULTS.playbackSpeed,
      showNet: parsed.showNet ?? DEFAULTS.showNet,
      keyboardEnabled: parsed.keyboardEnabled ?? DEFAULTS.keyboardEnabled,
    };
  } catch {
    return { ...DEFAULTS };
  }
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, Math.round(v)));
}

function isSpeed(v: unknown): v is PlaybackSpeed {
  return v === 'slow' || v === 'normal' || v === 'fast';
}

function save(state: typeof DEFAULTS): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // 存储不可用时静默忽略
  }
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  ...load(),

  setAnimationMs: (ms) => {
    set({ animationMs: clamp(ms, 0, 1000) });
    persist(get);
  },

  setScrambleRange: (size, min, max) => {
    const lo = clamp(Math.min(min, max), 1, 60);
    const hi = clamp(Math.max(min, max), 1, 60);
    set(size === 2 ? { scramble2: { min: lo, max: hi } } : { scramble3: { min: lo, max: hi } });
    persist(get);
  },

  setPlaybackSpeed: (speed) => {
    set({ playbackSpeed: speed });
    persist(get);
  },

  setShowNet: (show) => {
    set({ showNet: show });
    persist(get);
  },

  setKeyboardEnabled: (enabled) => {
    set({ keyboardEnabled: enabled });
    persist(get);
  },

  reset: () => {
    set({ ...DEFAULTS });
    persist(get);
  },
}));

function persist(get: () => SettingsState): void {
  const s = get();
  save({
    animationMs: s.animationMs,
    scramble2: s.scramble2,
    scramble3: s.scramble3,
    playbackSpeed: s.playbackSpeed,
    showNet: s.showNet,
    keyboardEnabled: s.keyboardEnabled,
  });
}
