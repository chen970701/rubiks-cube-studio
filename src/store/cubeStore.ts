/**
 * 魔方应用状态机与操作队列。
 *
 * 状态机（任务书第 12 节）：
 *   IDLE      空闲（已还原）
 *   SCRAMBLING 打乱动画播放中
 *   SCRAMBLED  已打乱，等待用户操作
 *   SOLVING   计算解法中
 *   PLAYING   自动还原播放中
 *   PAUSED    还原播放暂停（可单步 / 继续 / 重置）
 *   MANUAL    用户手动操作中
 *   SOLVED    刚完成还原
 *   ERROR     发生错误
 *
 * 所有会改变魔方的操作都进入同一条 FIFO 队列顺序执行，
 * 动画、计时器与求解请求之间不会互相抢占。
 */
import { create } from 'zustand';
import {
  applyMove,
  createSolvedState,
  deserializeState,
  generateScramble,
  invertMove,
  isSliceMove,
  isSolved,
  movesToString,
  parseAlgorithm,
  serializeState,
  simplifyMoves,
  validateState,
  verifySolution,
} from '../cube-engine';
import type { CubeSize, CubeState, Move } from '../cube-engine/types';
import { t, type MessageKey, type Params } from '../i18n/core';
import { solverClient } from '../services/solverClient';
import { getSceneDriver } from '../three/sceneBridge';
import { useHistoryStore } from './historyStore';
import { PLAYBACK_DURATION, useSettingsStore } from './settingsStore';
import { useTimerStore } from './timerStore';

export type CubeStatus =
  | 'IDLE'
  | 'SCRAMBLING'
  | 'SCRAMBLED'
  | 'SOLVING'
  | 'PLAYING'
  | 'PAUSED'
  | 'MANUAL'
  | 'SOLVED'
  | 'ERROR';

export type SessionMode = 'practice' | 'speed' | 'auto';

/** 一段可本地化的文字：要么给 key（切换语言时即时重译），要么给已经本地化的原文 */
export interface LocalizedText {
  readonly key?: MessageKey;
  readonly params?: Params;
  readonly text?: string;
}

export interface ToastMessage extends LocalizedText {
  readonly tone: 'info' | 'success' | 'warning' | 'error';
  readonly at: number;
}

export interface CubeStoreState {
  size: CubeSize;
  state: CubeState;
  status: CubeStatus;
  error: LocalizedText | null;
  message: ToastMessage | null;

  /** 当前打乱公式 */
  scramble: Move[];
  /** 求解器给出的还原序列 */
  solution: Move[];
  /** 已执行的解法步数 */
  solutionIndex: number;
  solutionAlgorithm: string;
  solutionElapsedMs: number;
  /** 进入还原播放前的状态快照（序列化），用于「重置进度」 */
  playbackBase: string | null;

  undoStack: Move[];
  redoStack: Move[];
  /** 本次练习中用户手动转动的步数 */
  moveCount: number;
  /** 本次练习模式 */
  sessionMode: SessionMode;

  /** 队列中待执行的任务数 */
  pending: number;
  /** 是否正在执行队列 */
  busy: boolean;

  // ---- actions ----
  setSize: (size: CubeSize) => void;
  resetCube: () => void;
  /** 从历史记录载入一个魔方状态 */
  loadState: (payload: { size: CubeSize; cubeState: string; scramble: string }) => void;
  rotate: (move: Move) => void;
  rotateFromText: (text: string) => void;
  undo: () => void;
  redo: () => void;
  runScramble: () => void;
  solve: () => Promise<void>;
  play: () => void;
  pause: () => void;
  resume: () => void;
  stepForward: () => void;
  stepBackward: () => void;
  resetPlayback: () => void;
  exitPlayback: () => void;
  cancel: () => void;
  clearError: () => void;
  notify: (text: string | LocalizedText, tone?: ToastMessage['tone']) => void;
  notifyKey: (key: MessageKey, params?: Params, tone?: ToastMessage['tone']) => void;
}

type Task = () => Promise<void>;

const SCRAMBLE_STEP_MS = 70;

export const useCubeStore = create<CubeStoreState>()((set, get) => {
  // -------------------------------------------------------------------------
  // 操作队列
  // -------------------------------------------------------------------------
  const queue: Task[] = [];
  let draining = false;
  let playbackRunning = false;

  function enqueue(task: Task): void {
    queue.push(task);
    set({ pending: queue.length });
    void drain();
  }

  async function drain(): Promise<void> {
    if (draining) return;
    draining = true;
    set({ busy: true });
    try {
      while (queue.length > 0) {
        const task = queue.shift();
        set({ pending: queue.length });
        if (!task) continue;
        try {
          await task();
        } catch (err) {
          playbackRunning = false;
          set({
            status: 'ERROR',
            error: { text: err instanceof Error ? err.message : String(err) },
          });
        }
      }
    } finally {
      draining = false;
      set({ busy: false, pending: 0 });
      finalizeStatus();
    }
  }

  /** 队列清空后，根据实际魔方状态收敛状态机 */
  function finalizeStatus(): void {
    const { status, solution, solutionIndex, state } = get();
    if (status === 'ERROR' || status === 'SOLVING' || status === 'SCRAMBLING') return;

    const solved = isSolved(state);
    if (solution.length > 0 && solutionIndex < solution.length) {
      if (status !== 'PLAYING') set({ status: 'PAUSED' });
      return;
    }
    if (solved) {
      set({ status: status === 'SOLVED' ? 'SOLVED' : 'IDLE' });
      return;
    }
    set({ status: get().scramble.length > 0 ? 'SCRAMBLED' : 'MANUAL' });
  }

  // -------------------------------------------------------------------------
  // 内部工具
  // -------------------------------------------------------------------------

  /** 执行一步转动：动画 → 写入逻辑状态 → 重新同步 3D */
  async function performMove(move: Move, durationMs: number): Promise<CubeState> {
    const before = get().state;
    const driver = getSceneDriver();
    if (driver && durationMs > 0) {
      await driver.playMove(move, before, durationMs);
    }
    const after = applyMove(before, move);
    set({ state: after });
    driver?.sync(after);
    return after;
  }

  function notify(text: string | LocalizedText, tone: ToastMessage['tone'] = 'info'): void {
    const payload: LocalizedText = typeof text === 'string' ? { text } : text;
    set({ message: { ...payload, tone, at: Date.now() } });
  }

  function notifyKey(
    key: MessageKey,
    params?: Params,
    tone: ToastMessage['tone'] = 'info',
  ): void {
    set({ message: { key, params, tone, at: Date.now() } });
  }

  /** 是否允许用户手动转动魔方 */
  function canOperateManually(): boolean {
    const { status } = get();
    return status === 'IDLE' || status === 'SCRAMBLED' || status === 'MANUAL' || status === 'SOLVED';
  }

  function animationMs(): number {
    return useSettingsStore.getState().animationMs;
  }

  function playbackMs(): number {
    return PLAYBACK_DURATION[useSettingsStore.getState().playbackSpeed];
  }

  /** 魔方被还原时调用：处理计时与成绩保存 */
  function handleSolved(mode: SessionMode): void {
    const timer = useTimerStore.getState();
    const wasRunning = timer.status === 'running';
    const timeMs = wasRunning ? timer.stop() : null;

    const { size, state, scramble, solution, moveCount } = get();
    if (mode === 'auto') {
      void useHistoryStore.getState().add({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        size,
        scramble: movesToString(scramble),
        solution: movesToString(solution),
        solutionSteps: solution.length,
        timeMs,
        completed: true,
        mode: 'auto',
        cubeState: serializeState(state),
        moveCount,
      });
      notifyKey('toast.autoSolveDone', undefined, 'success');
      return;
    }

    if (wasRunning && timeMs !== null) {
      void useHistoryStore.getState().add({
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        size,
        scramble: movesToString(scramble),
        solution: '',
        solutionSteps: 0,
        timeMs,
        completed: true,
        mode: timer.mode === 'speed' ? 'speed' : 'practice',
        cubeState: serializeState(state),
        moveCount,
      });
      notifyKey('toast.solvedWithTime', { seconds: (timeMs / 1000).toFixed(2) }, 'success');
    } else {
      notifyKey('toast.solved', undefined, 'success');
    }
  }

  /** 保存一次未完成的练习（放弃时） */
  function saveAbandonedSession(): void {
    const { size, state, scramble, moveCount, sessionMode } = get();
    if (scramble.length === 0 || isSolved(state)) return;
    void useHistoryStore.getState().add({
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      size,
      scramble: movesToString(scramble),
      solution: '',
      solutionSteps: 0,
      timeMs: null,
      completed: false,
      mode: sessionMode === 'auto' ? 'practice' : sessionMode,
      cubeState: serializeState(state),
      moveCount,
    });
  }

  // -------------------------------------------------------------------------
  // 对外 actions
  // -------------------------------------------------------------------------
  return {
    size: 3,
    state: createSolvedState(3),
    status: 'IDLE',
    error: null,
    message: null,
    scramble: [],
    solution: [],
    solutionIndex: 0,
    solutionAlgorithm: '',
    solutionElapsedMs: 0,
    playbackBase: null,
    undoStack: [],
    redoStack: [],
    moveCount: 0,
    sessionMode: 'practice',
    pending: 0,
    busy: false,

    setSize: (size) => {
      const current = get();
      if (current.size === size) return;
      if (current.busy) {
        notifyKey('toast.waitBusySwitch', undefined, 'warning');
        return;
      }
      if (current.scramble.length > 0 && !isSolved(current.state)) saveAbandonedSession();

      queue.length = 0;
      playbackRunning = false;
      const next = createSolvedState(size);
      set({
        size,
        state: next,
        status: 'IDLE',
        error: null,
        scramble: [],
        solution: [],
        solutionIndex: 0,
        solutionAlgorithm: '',
        solutionElapsedMs: 0,
        playbackBase: null,
        undoStack: [],
        redoStack: [],
        moveCount: 0,
        sessionMode: 'practice',
        pending: 0,
      });
      getSceneDriver()?.rebuild(next);
      useTimerStore.getState().reset();
      notifyKey('toast.switched', { size }, 'info');
    },

    resetCube: () => {
      if (get().busy) {
        notifyKey('toast.waitBusy', undefined, 'warning');
        return;
      }
      queue.length = 0;
      playbackRunning = false;
      const next = createSolvedState(get().size);
      set({
        state: next,
        status: 'IDLE',
        error: null,
        scramble: [],
        solution: [],
        solutionIndex: 0,
        playbackBase: null,
        undoStack: [],
        redoStack: [],
        moveCount: 0,
        sessionMode: 'practice',
        pending: 0,
      });
      getSceneDriver()?.sync(next);
      useTimerStore.getState().reset();
    },

    loadState: ({ size, cubeState, scramble }) => {
      if (get().busy) {
        notifyKey('toast.waitBusy', undefined, 'warning');
        return;
      }
      let next: CubeState;
      try {
        next = deserializeState(cubeState);
      } catch (err) {
        notify(err instanceof Error ? { text: err.message } : { key: 'toast.stateCorrupted' }, 'error');
        return;
      }
      if (next.size !== size) {
        notifyKey('toast.sizeMismatch', undefined, 'error');
        return;
      }
      queue.length = 0;
      playbackRunning = false;
      let scrambleMoves: Move[] = [];
      try {
        scrambleMoves = scramble ? parseAlgorithm(scramble) : [];
      } catch {
        scrambleMoves = [];
      }
      set({
        size,
        state: next,
        status: isSolved(next) ? 'IDLE' : 'SCRAMBLED',
        error: null,
        scramble: scrambleMoves,
        solution: [],
        solutionIndex: 0,
        playbackBase: null,
        undoStack: [],
        redoStack: [],
        moveCount: 0,
        sessionMode: 'practice',
        pending: 0,
      });
      getSceneDriver()?.rebuild(next);
      useTimerStore.getState().reset();
      notifyKey('toast.loaded', undefined, 'success');
    },

    rotate: (move) => {
      if (!canOperateManually()) {
        if (get().status === 'PAUSED') {
          notifyKey('toast.manualBlockedPlayback', undefined, 'warning');
        } else if (get().status !== 'SOLVING') {
          notifyKey('toast.manualBlocked', undefined, 'warning');
        }
        return;
      }
      if (isSliceMove(move) && get().size === 2) {
        notifyKey('toast.noSliceOn2x2', { move: movesToString([move]) }, 'warning');
        return;
      }
      enqueue(async () => {
        const before = get().state;
        const after = await performMove(move, animationMs());
        set({
          undoStack: [...get().undoStack, move],
          redoStack: [],
          moveCount: get().moveCount + 1,
          status: 'MANUAL',
        });
        if (!isSolved(before) && isSolved(after)) {
          set({ status: 'SOLVED' });
          handleSolved(get().sessionMode);
        }
      });
    },

    rotateFromText: (text) => {
      let moves: Move[];
      try {
        moves = simplifyMoves(parseAlgorithm(text));
      } catch (err) {
        notify(err instanceof Error ? { text: err.message } : { key: 'toast.parseFailed' }, 'error');
        return;
      }
      if (moves.length === 0) return;
      for (const move of moves) get().rotate(move);
    },

    undo: () => {
      if (!canOperateManually()) return;
      const stack = get().undoStack;
      if (stack.length === 0) {
        notifyKey('toast.nothingToUndo', undefined, 'info');
        return;
      }
      const move = stack[stack.length - 1];
      enqueue(async () => {
        const before = get().state;
        const after = await performMove(invertMove(move), animationMs());
        set({
          undoStack: get().undoStack.slice(0, -1),
          redoStack: [...get().redoStack, move],
          status: 'MANUAL',
        });
        if (!isSolved(before) && isSolved(after)) set({ status: 'SOLVED' });
      });
    },

    redo: () => {
      if (!canOperateManually()) return;
      const stack = get().redoStack;
      if (stack.length === 0) {
        notifyKey('toast.nothingToRedo', undefined, 'info');
        return;
      }
      const move = stack[stack.length - 1];
      enqueue(async () => {
        const before = get().state;
        const after = await performMove(move, animationMs());
        set({
          redoStack: get().redoStack.slice(0, -1),
          undoStack: [...get().undoStack, move],
          status: 'MANUAL',
        });
        if (!isSolved(before) && isSolved(after)) set({ status: 'SOLVED' });
      });
    },

    runScramble: () => {
      const current = get();
      if (current.busy) {
        notifyKey('toast.waitBusy', undefined, 'warning');
        return;
      }
      if (current.solution.length > 0) {
        notifyKey('toast.exitPlaybackFirst', undefined, 'warning');
        return;
      }
      if (current.scramble.length > 0 && !isSolved(current.state)) saveAbandonedSession();

      const settings = useSettingsStore.getState();
      const range = current.size === 2 ? settings.scramble2 : settings.scramble3;
      const moves = generateScramble(current.size, {
        minLength: range.min,
        maxLength: range.max,
      });

      // 打乱必须从已还原状态开始
      queue.length = 0;
      const solved = createSolvedState(current.size);
      set({
        state: solved,
        status: 'SCRAMBLING',
        error: null,
        scramble: moves,
        solution: [],
        solutionIndex: 0,
        playbackBase: null,
        undoStack: [],
        redoStack: [],
        moveCount: 0,
        sessionMode: useTimerStore.getState().mode === 'speed' ? 'speed' : 'practice',
        pending: 0,
      });
      getSceneDriver()?.sync(solved);
      useTimerStore.getState().reset();

      enqueue(async () => {
        for (const move of moves) {
          await performMove(move, SCRAMBLE_STEP_MS);
        }
        const validation = validateState(get().state);
        if (!validation.valid) {
          set({
            status: 'ERROR',
            error: { key: 'toast.scrambleInvalid', params: { reason: validation.reason ?? '' } },
          });
          return;
        }
        set({ status: 'SCRAMBLED' });
        notifyKey('toast.scrambleDone', undefined, 'success');
      });
    },

    solve: async () => {
      const current = get();
      if (current.busy) {
        notifyKey('toast.waitBusy', undefined, 'warning');
        return;
      }
      if (isSolved(current.state)) {
        notifyKey('toast.alreadySolved', undefined, 'info');
        return;
      }
      if (current.solution.length > 0 && current.solutionIndex < current.solution.length) {
        notifyKey('toast.solutionExists', undefined, 'info');
        return;
      }

      const snapshot = current.state;
      set({ status: 'SOLVING', error: null });

      try {
        const outcome = await solverClient.solve(snapshot);
        // 二次验证：即使 Worker 已验证，这里再确认一次
        if (!verifySolution(snapshot, outcome.moves)) {
          throw new Error(t('toast.verifyFailed'));
        }
        set({
          solution: outcome.moves,
          solutionIndex: 0,
          solutionAlgorithm: outcome.algorithm,
          solutionElapsedMs: outcome.elapsedMs,
          playbackBase: serializeState(snapshot),
          sessionMode: 'auto',
          status: 'PAUSED',
        });
        notifyKey('toast.solutionReady', { n: outcome.moves.length }, 'success');
      } catch (err) {
        set({
          status: 'ERROR',
          error: err instanceof Error ? { text: err.message } : { key: 'toast.solveFailed' },
        });
      }
    },

    play: () => {
      const { solution, solutionIndex, status } = get();
      if (solution.length === 0) {
        notifyKey('toast.needSolveFirst', undefined, 'info');
        return;
      }
      if (status === 'PLAYING') return;
      if (solutionIndex >= solution.length) {
        notifyKey('toast.playbackFinished', undefined, 'info');
        return;
      }
      playbackRunning = true;
      set({ status: 'PLAYING' });
      enqueue(async () => {
        while (playbackRunning && get().solutionIndex < get().solution.length) {
          const index = get().solutionIndex;
          const move = get().solution[index];
          await performMove(move, playbackMs());
          set({ solutionIndex: index + 1 });
        }
        if (get().solutionIndex >= get().solution.length) {
          playbackRunning = false;
          set({ status: 'SOLVED' });
          if (isSolved(get().state)) {
            handleSolved('auto');
          } else {
            set({ status: 'ERROR', error: { key: 'toast.playbackNotSolved' } });
          }
        } else {
          set({ status: 'PAUSED' });
        }
      });
    },

    pause: () => {
      if (get().status !== 'PLAYING') return;
      playbackRunning = false;
      set({ status: 'PAUSED' });
    },

    resume: () => {
      get().play();
    },

    stepForward: () => {
      const { solution, solutionIndex, status } = get();
      if (solution.length === 0) return;
      if (status === 'PLAYING') {
        notifyKey('toast.pauseFirstStep', undefined, 'warning');
        return;
      }
      if (solutionIndex >= solution.length) {
        notifyKey('toast.atLastStep', undefined, 'info');
        return;
      }
      enqueue(async () => {
        const index = get().solutionIndex;
        const move = get().solution[index];
        await performMove(move, playbackMs());
        set({ solutionIndex: index + 1, status: 'PAUSED' });
        if (index + 1 >= get().solution.length && isSolved(get().state)) {
          set({ status: 'SOLVED' });
          handleSolved('auto');
        }
      });
    },

    stepBackward: () => {
      const { solution, solutionIndex, status } = get();
      if (solution.length === 0) return;
      if (status === 'PLAYING') {
        notifyKey('toast.pauseFirstStep', undefined, 'warning');
        return;
      }
      if (solutionIndex <= 0) {
        notifyKey('toast.atFirstStep', undefined, 'info');
        return;
      }
      enqueue(async () => {
        const index = get().solutionIndex - 1;
        const move = invertMove(get().solution[index]);
        await performMove(move, playbackMs());
        set({ solutionIndex: index, status: 'PAUSED' });
      });
    },

    resetPlayback: () => {
      const { playbackBase, solution } = get();
      if (!playbackBase || solution.length === 0) return;
      if (get().status === 'PLAYING') {
        notifyKey('toast.pauseFirstReset', undefined, 'warning');
        return;
      }
      enqueue(async () => {
        playbackRunning = false;
        const restored = deserializeState(playbackBase);
        set({ state: restored, solutionIndex: 0, status: 'PAUSED' });
        getSceneDriver()?.sync(restored);
      });
    },

    exitPlayback: () => {
      const { solution } = get();
      if (solution.length === 0) return;
      playbackRunning = false;
      const state = get().state;
      set({
        solution: [],
        solutionIndex: 0,
        playbackBase: null,
        sessionMode: 'practice',
        status: isSolved(state) ? 'IDLE' : 'MANUAL',
      });
      notifyKey('toast.exitedPlayback', undefined, 'info');
    },

    cancel: () => {
      // Esc：取消排队中的操作并结束当前动画
      queue.length = 0;
      playbackRunning = false;
      set({ pending: 0 });
      getSceneDriver()?.finishAnimation();
      const { status, solution, solutionIndex } = get();
      if (status === 'PLAYING') set({ status: 'PAUSED' });
      else if (solution.length > 0 && solutionIndex < solution.length) set({ status: 'PAUSED' });
      else if (status === 'SCRAMBLING') set({ status: isSolved(get().state) ? 'IDLE' : 'SCRAMBLED' });
      notifyKey('toast.cancelled', undefined, 'info');
    },

    clearError: () => {
      const { status } = get();
      set({ error: null, status: status === 'ERROR' ? (isSolved(get().state) ? 'IDLE' : 'MANUAL') : status });
    },

    notify,
    notifyKey,
  };
});
