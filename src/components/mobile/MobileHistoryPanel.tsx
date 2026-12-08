import { useMemo, useState } from 'react';
import { Trash2, Upload, X } from 'lucide-react';
import type { HistoryRecord } from '../../services/historyDb';
import { useCubeStore } from '../../store/cubeStore';
import { formatTime } from '../../store/timerStore';
import {
  selectAverageTime,
  selectBestTime,
  selectBySize,
  useHistoryStore,
} from '../../store/historyStore';
import { useT, type MessageKey } from '../../i18n';
import { formatDateTime } from '../../utils/format';
import { Button } from '../common/Button';
import { clsx } from '../common/clsx';

const MODE_LABEL_KEY: Record<HistoryRecord['mode'], MessageKey> = {
  speed: 'history.mode.speed',
  practice: 'history.mode.practice',
  auto: 'history.mode.auto',
};

/** 移动端历史记录：卡片列表 + 详情弹层；存储仍然使用现有的 IndexedDB */
export function MobileHistoryPanel() {
  const t = useT();
  const records = useHistoryStore((s) => s.records);
  const loading = useHistoryStore((s) => s.loading);
  const remove = useHistoryStore((s) => s.remove);
  const clear = useHistoryStore((s) => s.clear);
  const loadState = useCubeStore((s) => s.loadState);
  const size = useCubeStore((s) => s.size);

  const [detail, setDetail] = useState<HistoryRecord | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const list = useMemo(() => selectBySize(records, size), [records, size]);
  const best = selectBestTime(records, size);
  const average = selectAverageTime(records, size);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-[#1c222b] bg-[#0d1015] px-3 py-2">
          <div className="text-[11px] text-slate-500">{t('history.best')}</div>
          <div className="mt-0.5 font-mono text-[15px] text-sky-300">
            {best === null ? '—' : formatTime(best)}
          </div>
        </div>
        <div className="rounded-xl border border-[#1c222b] bg-[#0d1015] px-3 py-2">
          <div className="text-[11px] text-slate-500">{t('history.average')}</div>
          <div className="mt-0.5 font-mono text-[15px] text-slate-300">
            {average === null ? '—' : formatTime(average)}
          </div>
        </div>
      </div>

      {list.length > 0 ? (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-slate-500">
            {t('history.subtitle', { size, n: list.length })}
          </span>
          {confirmClear ? (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="danger"
                onClick={() => {
                  void clear();
                  setConfirmClear(false);
                }}
              >
                {t('history.confirmClear')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirmClear(false)}>
                {t('history.cancel')}
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirmClear(true)}>
              {t('history.clear')}
            </Button>
          )}
        </div>
      ) : null}

      {loading ? (
        <div className="py-8 text-center text-[12.5px] text-slate-600">{t('history.loading')}</div>
      ) : list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#1c222b] py-8 text-center">
          <p className="text-[13px] text-slate-500">{t('history.empty')}</p>
          <p className="mt-1 text-[11.5px] text-slate-600">{t('history.emptyHint')}</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {list.map((record) => {
            const isBest =
              record.completed && record.timeMs !== null && best !== null && record.timeMs === best;
            return (
              <li
                key={record.id}
                className={clsx(
                  'rounded-xl border bg-[#0d1015] p-3',
                  isBest ? 'border-sky-500/40' : 'border-[#1c222b]',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={clsx(
                          'rounded px-1.5 py-0.5 text-[10.5px]',
                          record.completed
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-700/40 text-slate-400',
                        )}
                      >
                        {record.completed
                          ? t(MODE_LABEL_KEY[record.mode])
                          : t('history.incomplete')}
                      </span>
                      {isBest ? (
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10.5px] text-sky-300">
                          {t('history.best')}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-slate-500">
                      {formatDateTime(record.timestamp)} · {record.size}×{record.size} ·{' '}
                      {t('history.moves', { n: record.moveCount })}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[17px] font-semibold text-slate-100">
                    {record.timeMs === null ? '—' : formatTime(record.timeMs)}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                  <Button size="lg" className="px-1" onClick={() => setDetail(record)}>
                    {t('mobile.history.detail')}
                  </Button>
                  <Button
                    size="lg"
                    className="px-1"
                    variant="primary"
                    icon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() =>
                      loadState({
                        size: record.size,
                        cubeState: record.cubeState,
                        scramble: record.scramble,
                      })
                    }
                  >
                    {t('mobile.history.practiceAgain')}
                  </Button>
                  <Button
                    size="lg"
                    className="px-1"
                    variant="danger"
                    icon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => void remove(record.id)}
                  >
                    {t('history.delete')}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {detail ? (
        <MobileHistoryDetail record={detail} onClose={() => setDetail(null)} />
      ) : null}
    </div>
  );
}

function MobileHistoryDetail({
  record,
  onClose,
}: {
  readonly record: HistoryRecord;
  readonly onClose: () => void;
}) {
  const t = useT();
  const loadState = useCubeStore((s) => s.loadState);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={t('history.detailTitle')}
        className="safe-bottom flex max-h-[86%] w-full flex-col overflow-hidden rounded-t-2xl border-t border-[#232b36] bg-[#11141a]"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1a2029] px-4 py-3">
          <div className="min-w-0">
            <h3 className="text-[14px] font-semibold text-slate-100">{t('history.detailTitle')}</h3>
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {formatDateTime(record.timestamp)} · {record.size}×{record.size} ·{' '}
              {record.completed ? t(MODE_LABEL_KEY[record.mode]) : t('history.incomplete')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('history.close')}
            className="touch-press flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-[#1c222b] bg-[#0d1015] px-3 py-2">
              <div className="text-[11px] text-slate-500">{t('history.fieldTime')}</div>
              <div className="mt-0.5 font-mono text-[14px] text-slate-200">
                {record.timeMs === null ? '—' : formatTime(record.timeMs)}
              </div>
            </div>
            <div className="rounded-xl border border-[#1c222b] bg-[#0d1015] px-3 py-2">
              <div className="text-[11px] text-slate-500">{t('history.fieldMoves')}</div>
              <div className="mt-0.5 font-mono text-[14px] text-slate-200">{record.moveCount}</div>
            </div>
          </div>

          <div>
            <div className="mb-1 text-[11.5px] text-slate-500">{t('history.fieldScramble')}</div>
            <code className="block break-words rounded-xl border border-[#1c222b] bg-[#0d1015] p-2.5 font-mono text-[12px] leading-relaxed text-slate-300">
              {record.scramble || '—'}
            </code>
          </div>

          <div>
            <div className="mb-1 text-[11.5px] text-slate-500">
              {t('history.fieldSolution', { n: record.solutionSteps })}
            </div>
            <code className="block break-words rounded-xl border border-[#1c222b] bg-[#0d1015] p-2.5 font-mono text-[12px] leading-relaxed text-slate-300">
              {record.solution || '—'}
            </code>
          </div>
        </div>

        <footer className="flex shrink-0 gap-2 border-t border-[#1a2029] px-4 py-3">
          <Button size="lg" variant="ghost" block onClick={onClose}>
            {t('history.close')}
          </Button>
          <Button
            size="lg"
            variant="primary"
            block
            icon={<Upload className="h-4 w-4" />}
            onClick={() => {
              loadState({
                size: record.size,
                cubeState: record.cubeState,
                scramble: record.scramble,
              });
              onClose();
            }}
          >
            {t('mobile.history.practiceAgain')}
          </Button>
        </footer>
      </div>
    </div>
  );
}
