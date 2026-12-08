/**
 * 持久化测试：使用 fake-indexeddb 模拟浏览器 IndexedDB，
 * 验证「保存 → 重新读取」后公式、时间与魔方状态完全一致。
 */
import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  applyMoves,
  createSolvedState,
  deserializeState,
  generateScramble,
  movesToString,
  serializeState,
  toFaceletString,
} from '../src/cube-engine';
import type { CubeSize } from '../src/cube-engine';
import {
  clearRecords,
  deleteRecord,
  listRecords,
  putRecord,
  type HistoryRecord,
} from '../src/services/historyDb';

function makeRecord(size: CubeSize, seed: number): HistoryRecord {
  const scramble = generateScramble(size, { length: 15 });
  const state = applyMoves(createSolvedState(size), scramble);
  const completed = seed % 2 === 0;
  return {
    id: `rec-${size}-${seed}`,
    timestamp: 1700000000000 + seed * 1000,
    size,
    scramble: movesToString(scramble),
    solution: completed ? "R U R' U'" : '',
    solutionSteps: completed ? 4 : 0,
    // 未完成的记录没有成绩
    timeMs: completed ? 12345 + seed : null,
    completed,
    mode: completed ? 'speed' : 'practice',
    cubeState: serializeState(state),
    moveCount: 20 + seed,
  };
}

beforeEach(async () => {
  await clearRecords();
});

describe('IndexedDB 历史记录', () => {
  it('保存后可以读取，且字段完整', async () => {
    const record = makeRecord(3, 1);
    await putRecord(record);
    const all = await listRecords();
    expect(all.length).toBe(1);
    expect(all[0]).toEqual(record);
  });

  it('「刷新页面」后记录仍然存在且魔方状态一致', async () => {
    const record = makeRecord(3, 2);
    await putRecord(record);

    // 模拟重新读取（应用启动时会调用 listRecords）
    const reloaded = await listRecords();
    expect(reloaded.length).toBe(1);

    const restored = deserializeState(reloaded[0].cubeState);
    const original = deserializeState(record.cubeState);
    expect(toFaceletString(restored)).toBe(toFaceletString(original));
    expect(reloaded[0].scramble).toBe(record.scramble);
    expect(reloaded[0].timeMs).toBe(record.timeMs);
  });

  it('2×2 与 3×3 的记录互不混淆', async () => {
    await putRecord(makeRecord(2, 1));
    await putRecord(makeRecord(2, 2));
    await putRecord(makeRecord(3, 3));

    const all = await listRecords();
    expect(all.filter((r) => r.size === 2).length).toBe(2);
    expect(all.filter((r) => r.size === 3).length).toBe(1);
  });

  it('按时间倒序返回', async () => {
    await putRecord(makeRecord(3, 1));
    await putRecord(makeRecord(3, 5));
    await putRecord(makeRecord(3, 3));
    const all = await listRecords();
    expect(all.map((r) => r.timestamp)).toEqual([...all.map((r) => r.timestamp)].sort((a, b) => b - a));
  });

  it('可以删除单条记录', async () => {
    const a = makeRecord(3, 1);
    const b = makeRecord(3, 2);
    await putRecord(a);
    await putRecord(b);
    await deleteRecord(a.id);
    const all = await listRecords();
    expect(all.length).toBe(1);
    expect(all[0].id).toBe(b.id);
  });

  it('可以清空全部记录', async () => {
    await putRecord(makeRecord(3, 1));
    await putRecord(makeRecord(2, 2));
    await clearRecords();
    expect((await listRecords()).length).toBe(0);
  });

  it('未完成的记录不会被标记为已完成', async () => {
    const record = makeRecord(3, 3); // seed 为奇数 → completed = false
    expect(record.completed).toBe(false);
    await putRecord(record);
    const [loaded] = await listRecords();
    expect(loaded.completed).toBe(false);
    expect(loaded.timeMs).toBeNull();
  });

  it('覆盖写入同 ID 的记录', async () => {
    const record = makeRecord(3, 1);
    await putRecord(record);
    await putRecord({ ...record, timeMs: 999 });
    const all = await listRecords();
    expect(all.length).toBe(1);
    expect(all[0].timeMs).toBe(999);
  });
});
