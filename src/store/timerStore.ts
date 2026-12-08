/**
 * 计时器。
 *
 * 计时依据是 performance.now()（单调时钟）与「累计时长 + 本次起点」，
 * 不使用 setInterval 计数，因此暂停 / 继续不会产生误差。
 */
import { create } from 'zustand';

export type TimerMode = 'simple' | 'speed';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'stopped';

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  /** 已累计的时长（暂停 / 停止时写入） */
  accumulatedMs: number;
  /** 本次开始计时的 performance.now()，未运行时为 null */
  startedAt: number | null;
  /** 最近一次停止时的最终成绩 */
  lastResultMs: number | null;

  setMode: (mode: TimerMode) => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => number;
  reset: () => void;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  mode: 'simple',
  status: 'idle',
  accumulatedMs: 0,
  startedAt: null,
  lastResultMs: null,

  setMode: (mode) => {
    if (get().mode === mode) return;
    set({ mode, status: 'idle', accumulatedMs: 0, startedAt: null, lastResultMs: null });
  },

  start: () => {
    const { status } = get();
    if (status === 'running') return;
    set({ status: 'running', accumulatedMs: 0, startedAt: performance.now(), lastResultMs: null });
  },

  pause: () => {
    const { status, startedAt, accumulatedMs } = get();
    if (status !== 'running' || startedAt === null) return;
    set({
      status: 'paused',
      accumulatedMs: accumulatedMs + (performance.now() - startedAt),
      startedAt: null,
    });
  },

  resume: () => {
    const { status, accumulatedMs } = get();
    if (status !== 'paused') return;
    set({ status: 'running', accumulatedMs, startedAt: performance.now() });
  },

  stop: () => {
    const { status, startedAt, accumulatedMs } = get();
    if (status === 'idle') return 0;
    const total =
      status === 'running' && startedAt !== null
        ? accumulatedMs + (performance.now() - startedAt)
        : accumulatedMs;
    set({ status: 'stopped', accumulatedMs: total, startedAt: null, lastResultMs: total });
    return total;
  },

  reset: () => {
    set({ status: 'idle', accumulatedMs: 0, startedAt: null, lastResultMs: null });
  },
}));

/** 读取当前已过去的毫秒数（供渲染循环高频读取，不触发 store 更新） */
export function readElapsedMs(state: TimerState, now: number = performance.now()): number {
  if (state.status === 'running' && state.startedAt !== null) {
    return state.accumulatedMs + (now - state.startedAt);
  }
  return state.accumulatedMs;
}

/** 格式化为 mm:ss.cc */
export function formatTime(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalCentis = Math.floor(clamped / 10);
  const centis = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}
