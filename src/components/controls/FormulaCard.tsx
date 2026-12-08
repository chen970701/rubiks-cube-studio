import { ListOrdered } from 'lucide-react';
import { moveToString, movesToString } from '../../cube-engine';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';
import { Card } from '../common/Card';

/** 公式展示：打乱公式 + 还原步骤（当前步骤高亮） */
export function FormulaCard() {
  const t = useT();
  const scramble = useCubeStore((s) => s.scramble);
  const solution = useCubeStore((s) => s.solution);
  const index = useCubeStore((s) => s.solutionIndex);
  const status = useCubeStore((s) => s.status);

  const scrambleText = movesToString(scramble);

  return (
    <Card title={t('formula.title')} subtitle={t('formula.subtitle')} icon={<ListOrdered className="h-4 w-4" />}>
      <div className="mb-3">
        <div className="mb-1.5 text-[11px] text-slate-500">{t('formula.scramble')}</div>
        <div className="rounded-lg border border-[#1c222b] bg-[#0d1015] p-2.5 font-mono text-[12px] leading-relaxed text-slate-400">
          {scrambleText || <span className="text-slate-600">—</span>}
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-slate-500">
          <span>{t('formula.steps')}</span>
          <span>
            {solution.length > 0 ? `${index} / ${solution.length}` : '—'}
          </span>
        </div>
        {solution.length === 0 ? (
          <div className="rounded-lg border border-[#1c222b] bg-[#0d1015] p-2.5 text-[12px] text-slate-600">
            {t('formula.empty')}
          </div>
        ) : (
          <ol className="max-h-56 overflow-y-auto rounded-lg border border-[#1c222b] bg-[#0d1015] p-2 font-mono text-[12px]">
            {solution.map((move, i) => {
              const isCurrent = i === index && status !== 'SOLVED';
              const isDone = i < index;
              return (
                <li
                  key={i}
                  className={clsx(
                    'flex items-center gap-2 rounded px-2 py-1 transition-colors',
                    isCurrent && 'bg-sky-500/15 text-sky-300',
                    isDone && 'text-slate-600',
                    !isCurrent && !isDone && 'text-slate-300',
                  )}
                >
                  <span className="w-7 shrink-0 text-right text-[11px] text-slate-600">{i + 1}.</span>
                  <span className={clsx(isCurrent && 'font-semibold')}>{moveToString(move)}</span>
                  {isCurrent ? (
                    <span className="ml-auto rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">
                      {t('formula.current')}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
