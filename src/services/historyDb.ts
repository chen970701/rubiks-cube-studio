/**
 * IndexedDB 封装：保存练习历史记录。
 *
 * 只暴露业务需要的 5 个操作，屏蔽事务细节。
 * 数据库不可用时（隐私模式等）退化为内存存储，并在返回值中标记。
 */
import type { CubeSize } from '../cube-engine/types';

export interface HistoryRecord {
  /** 唯一 ID */
  readonly id: string;
  /** 完成时间戳（毫秒） */
  readonly timestamp: number;
  readonly size: CubeSize;
  /** 打乱公式 */
  readonly scramble: string;
  /** 求解公式（用户手动还原时为空） */
  readonly solution: string;
  /** 求解步骤数 */
  readonly solutionSteps: number;
  /** 完成用时（毫秒），未完成时为 null */
  readonly timeMs: number | null;
  /** 是否完成 */
  readonly completed: boolean;
  /** 练习模式 */
  readonly mode: 'speed' | 'practice' | 'auto';
  /** 完成时的魔方状态（序列化） */
  readonly cubeState: string;
  /** 用户手动操作步数 */
  readonly moveCount: number;
}

const DB_NAME = 'rubiks-cube-studio';
const DB_VERSION = 1;
const STORE_NAME = 'history';

let dbPromise: Promise<IDBDatabase> | null = null;
let memoryFallback: HistoryRecord[] | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB 不可用'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('size', 'size', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('打开数据库失败'));
  });
  return dbPromise;
}

function useMemoryFallback(): HistoryRecord[] {
  if (!memoryFallback) memoryFallback = [];
  return memoryFallback;
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDatabase().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const store = transaction.objectStore(STORE_NAME);
        const request = run(store);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error ?? new Error('数据库操作失败'));
      }),
  );
}

/** 读取全部记录（按时间倒序） */
export async function listRecords(): Promise<HistoryRecord[]> {
  try {
    const all = await tx<HistoryRecord[]>('readonly', (store) => store.getAll());
    return [...all].sort((a, b) => b.timestamp - a.timestamp);
  } catch {
    return [...useMemoryFallback()].sort((a, b) => b.timestamp - a.timestamp);
  }
}

/** 保存一条记录 */
export async function putRecord(record: HistoryRecord): Promise<void> {
  try {
    await tx('readwrite', (store) => store.put(record));
  } catch {
    const list = useMemoryFallback();
    const idx = list.findIndex((r) => r.id === record.id);
    if (idx >= 0) list[idx] = record;
    else list.push(record);
  }
}

/** 删除一条记录 */
export async function deleteRecord(id: string): Promise<void> {
  try {
    await tx('readwrite', (store) => store.delete(id));
  } catch {
    const list = useMemoryFallback();
    const idx = list.findIndex((r) => r.id === id);
    if (idx >= 0) list.splice(idx, 1);
  }
}

/** 清空全部记录 */
export async function clearRecords(): Promise<void> {
  try {
    await tx('readwrite', (store) => store.clear());
  } catch {
    memoryFallback = [];
  }
}

/** 当前是否使用了内存降级 */
export function isUsingMemoryFallback(): boolean {
  return memoryFallback !== null && dbPromise === null;
}
