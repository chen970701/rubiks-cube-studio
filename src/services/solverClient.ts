/**
 * 求解服务：把求解请求转发到 Web Worker。
 *
 * - 同一时刻只允许一个进行中的求解请求（新的请求会取消旧的等待）
 * - Worker 不可用时回退到主线程同步求解，并明确告知调用方
 */
import { serializeState } from '../cube-engine/core/state';
import { solveSync } from '../cube-engine/solver';
import type { CubeState, Move } from '../cube-engine/types';
import { getLocale, subscribeLocale, type Locale } from '../i18n/core';
import type { SolverRequest, SolverResponse } from '../workers/solver.worker';

export interface SolveOutcome {
  readonly moves: Move[];
  readonly elapsedMs: number;
  readonly algorithm: string;
  /** 是否在 Worker 中执行（false 表示回退到主线程） */
  readonly inWorker: boolean;
}

class SolverClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, (res: SolverResponse) => void>();
  private workerFailed = false;
  private warmupPromise: Promise<void> | null = null;

  private ensureWorker(): Worker | null {
    if (this.workerFailed) return null;
    if (this.worker) return this.worker;
    if (typeof Worker === 'undefined') {
      this.workerFailed = true;
      return null;
    }
    try {
      const worker = new Worker(new URL('../workers/solver.worker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (event: MessageEvent<SolverResponse>) => {
        const handler = this.pending.get(event.data.id);
        if (handler) {
          this.pending.delete(event.data.id);
          handler(event.data);
        }
      };
      worker.onerror = () => {
        this.workerFailed = true;
        this.rejectAll('求解 Worker 发生错误');
        this.worker?.terminate();
        this.worker = null;
      };
      this.worker = worker;
      // Worker 是独立的模块实例：创建后立即同步一次界面语言
      this.syncLocale(getLocale());
      return worker;
    } catch {
      this.workerFailed = true;
      return null;
    }
  }

  /** 把界面语言同步给 Worker（影响求解器报错的语言） */
  syncLocale(locale: Locale): void {
    const message: SolverRequest = { id: 0, type: 'locale', locale };
    this.worker?.postMessage(message);
  }

  private rejectAll(reason: string): void {
    for (const [id, handler] of this.pending) {
      handler({ id, ok: false, error: reason });
    }
    this.pending.clear();
  }

  private request(msg: SolverRequest): Promise<SolverResponse> {
    const worker = this.ensureWorker();
    if (!worker) return Promise.reject(new Error('Worker 不可用'));
    return new Promise((resolve) => {
      this.pending.set(msg.id, resolve);
      worker.postMessage(msg);
    });
  }

  /** 预热求解表（Worker 中执行，不阻塞 UI） */
  warmUp(): Promise<void> {
    if (!this.warmupPromise) {
      this.warmupPromise = this.request({ id: this.nextId++, type: 'warmup' })
        .then(() => undefined)
        .catch(() => undefined);
    }
    return this.warmupPromise;
  }

  /** 求解当前状态 */
  async solve(state: CubeState): Promise<SolveOutcome> {
    const id = this.nextId++;
    try {
      const response = await this.request({ id, type: 'solve', state: serializeState(state) });
      if (!response.ok) throw new Error(response.error);
      return {
        moves: response.moves,
        elapsedMs: response.elapsedMs,
        algorithm: response.algorithm,
        inWorker: true,
      };
    } catch (err) {
      // Worker 不可用时回退到主线程（会短暂阻塞，但保证功能可用）
      if (this.workerFailed) {
        const result = solveSync(state);
        return { ...result, inWorker: false };
      }
      throw err instanceof Error ? err : new Error(String(err));
    }
  }

  /** 终止 Worker（组件卸载时调用） */
  dispose(): void {
    this.rejectAll('求解已取消');
    this.worker?.terminate();
    this.worker = null;
    this.warmupPromise = null;
  }
}

export const solverClient = new SolverClient();

// 语言切换时同步给 Worker
subscribeLocale((locale) => solverClient.syncLocale(locale));
