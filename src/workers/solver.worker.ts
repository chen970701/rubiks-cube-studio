/**
 * 求解 Worker：在独立线程中执行 2×2 / 3×3 求解，避免阻塞 UI。
 */
/// <reference lib="webworker" />
import { deserializeState } from '../cube-engine/core/state';
import { solveSync, warmUpSolvers } from '../cube-engine/solver';
import type { Move } from '../cube-engine/types';
import { setLocale, type Locale } from '../i18n/core';

export type SolverRequest =
  | { readonly id: number; readonly type: 'warmup' }
  | { readonly id: number; readonly type: 'solve'; readonly state: string }
  /** 主线程同步界面语言：Worker 有独立的模块实例，需要单独通知 */
  | { readonly id: number; readonly type: 'locale'; readonly locale: Locale };

export type SolverResponse =
  | {
      readonly id: number;
      readonly ok: true;
      readonly moves: Move[];
      readonly elapsedMs: number;
      readonly algorithm: string;
    }
  | { readonly id: number; readonly ok: false; readonly error: string };

const ctx: DedicatedWorkerGlobalScope = self as unknown as DedicatedWorkerGlobalScope;

ctx.onmessage = (event: MessageEvent<SolverRequest>) => {
  const msg = event.data;
  try {
    if (msg.type === 'locale') {
      setLocale(msg.locale);
      return;
    }
    if (msg.type === 'warmup') {
      warmUpSolvers();
      ctx.postMessage({ id: msg.id, ok: true, moves: [], elapsedMs: 0, algorithm: 'warmup' });
      return;
    }
    const state = deserializeState(msg.state);
    const result = solveSync(state);
    const response: SolverResponse = {
      id: msg.id,
      ok: true,
      moves: result.moves,
      elapsedMs: result.elapsedMs,
      algorithm: result.algorithm,
    };
    ctx.postMessage(response);
  } catch (err) {
    const response: SolverResponse = {
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    ctx.postMessage(response);
  }
};
