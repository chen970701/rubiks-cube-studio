import { useMemo, useState } from 'react';
import { History, Trash2, Upload, Eye, X } from 'lucide-react';
import type { HistoryRecord } from '../../services/historyDb';
import { useCubeStore } from '../../store/cubeStore';
import { formatTime } from '../../store/timerStore';
import { selectAverageTime, selectBestTime, selectBySize, useHistoryStore } from '../../store/historyStore';
import { useT, type MessageKey } from '../../i18n';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { clsx } from '../common/clsx';

const MODE_LABEL_KEY: Record<HistoryRecord['mode'], MessageKey> = {
  speed: 'history.mode.speed',
  practice: 'history.mode.practice',
  auto: 'history.mode.auto',
};

function formatDate(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 历史记录面板 */
export function HistoryCard() {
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
    <>
      <Card
        title={t('history.title')}
        subtitle={t('history.subtitle', { size, n: list.length })}
        icon={<History className="h-4 w-4" />}
        actions={
          list.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-1">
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
            )
          ) : null
        }
      >
        <div className="mb-3 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-[#1c222b] bg-[#0d1015] px-3 py-2">
            <div className="text-[10.5px] text-slate-500">{t('history.best')}</div>
            <div className="mt-0.5 font-mono text-[14px] text-sky-300">
              {best === null ? '—' : formatTime(best)}
            </div>
          </div>
          <div className="rounded-lg border border-[#1c222b] bg-[#0d1015] px-3 py-2">
            <div className="text-[10.5px] text-slate-500">{t('history.average')}</div>
            <div className="mt-0.5 font-mono text-[14px] text-slate-300">
              {average === null ? '—' : formatTime(average)}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-6 text-center text-[12px] text-slate-600">{t('history.loading')}</div>
        ) : list.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#1c222b] py-6 text-center">
            <p className="text-[12px] text-slate-500">{t('history.empty')}</p>
            <p className="mt-1 text-[11px] text-slate-600">{t('history.emptyHint')}</p>
          </div>
        ) : (
          <ul className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {list.map((record) => (
              <li
                key={record.id}
                className="group flex items-center gap-2 rounded-lg border border-[#1c222b] bg-[#0d1015] px-2.5 py-2 transition-colors hover:border-[#252d38]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={clsx(
                        'rounded px-1.5 py-0.5 text-[10px]',
                        record.completed
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-slate-700/40 text-slate-400',
                      )}
                    >
                      {record.completed ? t(MODE_LABEL_KEY[record.mode]) : t('history.incomplete')}
                    </span>
                    <span className="font-mono text-[12.5px] text-slate-200">
                      {record.timeMs === null ? '—' : formatTime(record.timeMs)}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[10.5px] text-slate-600">
                    {formatDate(record.timestamp)} · {t('history.moves', { n: record.moveCount })}
                  </div>
                </div>
                <button
                  type="button"
                  title={t('history.viewDetail')}
                  onClick={() => setDetail(record)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-[#171c24] hover:text-slate-200"
                >
                  <Eye className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t('history.loadState')}
                  onClick={() =>
                    loadState({
                      size: record.size,
                      cubeState: record.cubeState,
                      scramble: record.scramble,
                    })
                  }
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-[#171c24] hover:text-sky-300"
                >
                  <Upload className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  title={t('history.delete')}
                  onClick={() => void remove(record.id)}
                  className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {detail ? <HistoryDetailModal record={detail} onClose={() => setDetail(null)} /> : null}
    </>
  );
}

function HistoryDetailModal({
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#1c222b] bg-[#11141a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#1a2029] px-5 py-3.5">
          <div>
            <h3 className="text-[14px] font-semibold text-slate-100">{t('history.detailTitle')}</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {formatDate(record.timestamp)} · {record.size}×{record.size} ·{' '}
              {record.completed ? t(MODE_LABEL_KEY[record.mode]) : t('history.incomplete')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-[#171c24] hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="space-y-3 px-5 py-4">
          <Field label={t('history.fieldTime')}>
            <span className="font-mono text-slate-200">
              {record.timeMs === null ? '—' : formatTime(record.timeMs)}
            </span>
          </Field>
          <Field label={t('history.fieldMoves')}>
            <span className="font-mono text-slate-200">{record.moveCount}</span>
          </Field>
          <Field label={t('history.fieldScramble')}>
            <code className="block max-h-24 overflow-y-auto rounded border border-[#1c222b] bg-[#0d1015] p-2 font-mono text-[11.5px] leading-relaxed text-slate-300">
              {record.scramble || '—'}
            </code>
          </Field>
          <Field label={t('history.fieldSolution', { n: record.solutionSteps })}>
            <code className="block max-h-24 overflow-y-auto rounded border border-[#1c222b] bg-[#0d1015] p-2 font-mono text-[11.5px] leading-relaxed text-slate-300">
              {record.solution || '—'}
            </code>
          </Field>
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#1a2029] px-5 py-3">
          <Button variant="ghost" onClick={onClose}>
            {t('history.close')}
          </Button>
          <Button
            variant="primary"
            icon={<Upload className="h-3.5 w-3.5" />}
            onClick={() => {
              loadState({
                size: record.size,
                cubeState: record.cubeState,
                scramble: record.scramble,
              });
              onClose();
            }}
          >
            {t('history.loadAndPractice')}
          </Button>
        </footer>
      </div>
    </div>
  );
}

function Field({ label, children }: { readonly label: string; readonly children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1 text-[11px] text-slate-500">{label}</div>
      {children}
    </div>
  );
}
