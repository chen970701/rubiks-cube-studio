/**
 * 历史记录 store：与 IndexedDB 同步。
 */
import { create } from 'zustand';
import {
  clearRecords,
  deleteRecord,
  listRecords,
  putRecord,
  type HistoryRecord,
} from '../services/historyDb';
import type { CubeSize } from '../cube-engine/types';

export interface HistoryState {
  records: HistoryRecord[];
  loading: boolean;
  /** 是否使用了内存降级（IndexedDB 不可用） */
  degraded: boolean;
  load: () => Promise<void>;
  add: (record: HistoryRecord) => Promise<void>;
  remove: (id: string) => Promise<void>;
  clear: () => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  records: [],
  loading: false,
  degraded: false,

  load: async () => {
    set({ loading: true });
    try {
      const records = await listRecords();
      set({ records, loading: false });
    } catch {
      set({ records: [], loading: false, degraded: true });
    }
  },

  add: async (record) => {
    await putRecord(record);
    const records = await listRecords();
    set({ records });
  },

  remove: async (id) => {
    await deleteRecord(id);
    set({ records: get().records.filter((r) => r.id !== id) });
  },

  clear: async () => {
    await clearRecords();
    set({ records: [] });
  },
}));

/** 按规格筛选记录 */
export function selectBySize(records: readonly HistoryRecord[], size: CubeSize): HistoryRecord[] {
  return records.filter((r) => r.size === size);
}

/** 某个规格的最好成绩（仅统计已完成且有成绩的记录） */
export function selectBestTime(records: readonly HistoryRecord[], size: CubeSize): number | null {
  let best: number | null = null;
  for (const r of records) {
    if (r.size !== size || !r.completed || r.timeMs === null) continue;
    if (best === null || r.timeMs < best) best = r.timeMs;
  }
  return best;
}

/** 某个规格的平均成绩 */
export function selectAverageTime(
  records: readonly HistoryRecord[],
  size: CubeSize,
): number | null {
  const times = records
    .filter((r) => r.size === size && r.completed && r.timeMs !== null)
    .map((r) => r.timeMs as number);
  if (times.length === 0) return null;
  return times.reduce((a, b) => a + b, 0) / times.length;
}
