import { useEffect, useRef, useState } from 'react';
import { Copy, Send } from 'lucide-react';
import { moveToString, movesToString } from '../../cube-engine';
import { useCubeStore } from '../../store/cubeStore';
import { useT } from '../../i18n';
import { copyToClipboard } from '../../utils/clipboard';
import { Button } from '../common/Button';
import { clsx } from '../common/clsx';
import { NetView } from '../cube/NetView';

/** 移动端公式面板：打乱公式、求解公式（当前步骤高亮）、复制、公式输入 */
export function MobileFormulaPanel() {
  const t = useT();
  const scramble = useCubeStore((s) => s.scramble);
  const solution = useCubeStore((s) => s.solution);
  const index = useCubeStore((s) => s.solutionIndex);
  const status = useCubeStore((s) => s.status);
  const size = useCubeStore((s) => s.size);
  const rotateFromText = useCubeStore((s) => s.rotateFromText);
  const notifyKey = useCubeStore((s) => s.notifyKey);

  const [input, setInput] = useState('');
  const currentRef = useRef<HTMLLIElement>(null);

  const scrambleText = movesToString(scramble);
  const solutionText = movesToString(solution);
  const disabled = status === 'PLAYING' || status === 'SCRAMBLING' || status === 'SOLVING';

  // 当前步骤变化时把它滚进可视区域
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [index, solution.length]);

  const copy = async (text: string) => {
    const ok = await copyToClipboard(text);
    notifyKey(ok ? 'mobile.formula.copied' : 'mobile.formula.copyFailed', undefined, ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3">
        <header className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[12px] text-slate-400">{t('formula.scramble')}</span>
          <button
            type="button"
            onClick={() => void copy(scrambleText)}
            disabled={!scrambleText}
            className="touch-press flex h-9 items-center gap-1 rounded-lg border border-[#252d38] bg-[#171c24] px-2.5 text-[12px] text-slate-300 disabled:opacity-40"
          >
            <Copy className="h-3.5 w-3.5" />
            {t('mobile.formula.copy')}
          </button>
        </header>
        <p className="break-words font-mono text-[13px] leading-relaxed text-slate-300">
          {scrambleText || <span className="text-slate-600">{t('scramble.empty')}</span>}
        </p>
      </section>

      <section className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3">
        <header className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[12px] text-slate-400">
            {t('formula.steps')}
            {solution.length > 0 ? ` · ${index} / ${solution.length}` : ''}
          </span>
          <button
            type="button"
            onClick={() => void copy(solutionText)}
            disabled={!solutionText}
            className="touch-press flex h-9 items-center gap-1 rounded-lg border border-[#252d38] bg-[#171c24] px-2.5 text-[12px] text-slate-300 disabled:opacity-40"
          >
            <Copy className="h-3.5 w-3.5" />
            {t('mobile.formula.copy')}
          </button>
        </header>

        {solution.length === 0 ? (
          <p className="text-[12.5px] text-slate-600">{t('formula.empty')}</p>
        ) : (
          <ol className="flex flex-wrap gap-1.5">
            {solution.map((move, i) => {
              const isCurrent = i === index && status !== 'SOLVED';
              const isDone = i < index;
              return (
                <li
                  key={i}
                  ref={isCurrent ? currentRef : null}
                  className={clsx(
                    'flex h-9 min-w-[38px] items-center justify-center rounded-lg border px-2 font-mono text-[13px]',
                    isCurrent && 'border-sky-500/50 bg-sky-500/20 font-semibold text-sky-200',
                    isDone && 'border-[#1a2029] bg-[#0b0e13] text-slate-600',
                    !isCurrent && !isDone && 'border-[#1c222b] bg-[#12161c] text-slate-300',
                  )}
                >
                  {moveToString(move)}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <form
        className="rounded-xl border border-[#1c222b] bg-[#0d1015] p-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (!input.trim()) return;
          rotateFromText(input);
          setInput('');
        }}
      >        <label htmlFor="mobile-formula-input" className="mb-2 block text-[12px] text-slate-400">
          {t('mobile.formula.input')}
        </label>
        <div className="flex gap-2">
          <input
            id="mobile-formula-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={size === 3 ? t('cube.placeholder3') : t('cube.placeholder2')}
            spellCheck={false}
            autoCapitalize="characters"
            autoCorrect="off"
            className="h-11 min-w-0 flex-1 rounded-xl border border-[#252d38] bg-[#0b0e13] px-3 font-mono text-[14px] text-slate-200 placeholder:text-slate-600 focus:border-sky-500/60 focus:outline-none"
          />
          <Button
            size="lg"
            type="submit"
            variant="primary"
            disabled={disabled}
            icon={<Send className="h-4 w-4" />}
            className="shrink-0"
          >
            {t('cube.run')}
          </Button>
        </div>
      </form>

      {/* 2D 展开图：移动端放在面板里，不占用魔方区域 */}
      <NetView inline compact />
    </div>
  );
}
