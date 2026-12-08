import { useState } from 'react';
import { CornerUpLeft, CornerUpRight, RotateCcw, Send } from 'lucide-react';
import { BASE_FACES, SLICE_FACES } from '../../cube-engine';
import type { Move, MoveFace } from '../../cube-engine/types';
import { useCubeStore } from '../../store/cubeStore';
import { useT, type MessageKey } from '../../i18n';
import { Button } from '../common/Button';
import { Card } from '../common/Card';

/** 手动转动面板：面按钮、中间层按钮、撤销 / 重做、复位、公式输入 */
export function CubeControlCard() {
  const t = useT();
  const rotate = useCubeStore((s) => s.rotate);
  const rotateFromText = useCubeStore((s) => s.rotateFromText);
  const undo = useCubeStore((s) => s.undo);
  const redo = useCubeStore((s) => s.redo);
  const resetCube = useCubeStore((s) => s.resetCube);
  const status = useCubeStore((s) => s.status);
  const size = useCubeStore((s) => s.size);
  const canUndo = useCubeStore((s) => s.undoStack.length > 0);
  const canRedo = useCubeStore((s) => s.redoStack.length > 0);
  const moveCount = useCubeStore((s) => s.moveCount);

  const [input, setInput] = useState('');

  const disabled = status === 'PLAYING' || status === 'SCRAMBLING' || status === 'SOLVING';

  const fire = (face: MoveFace, turns: 1 | 2 | 3) => {
    const move: Move = { face, turns };
    rotate(move);
  };

  return (
    <Card
      title={t('cube.title')}
      subtitle={t('cube.subtitle', { n: moveCount })}
      icon={<RotateCcw className="h-4 w-4" />}
      actions={
        <Button size="sm" variant="ghost" onClick={resetCube} disabled={disabled}>
          {t('cube.reset')}
        </Button>
      }
    >
      <div className="grid grid-cols-6 gap-1.5">
        {BASE_FACES.map((face) => (
          <div key={face} className="flex flex-col gap-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => fire(face, 1)}
              title={t('cube.faceClockwise', { face, name: t(`face.${face}` as MessageKey) })}
              className="h-8 rounded-md border border-[#252d38] bg-[#171c24] text-[13px] font-semibold text-slate-100 transition-colors hover:border-sky-500/50 hover:bg-[#1d2430] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {face}
            </button>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                disabled={disabled}
                onClick={() => fire(face, 3)}
                title={t('cube.counterClockwise', { face })}
                className="h-6 rounded border border-[#1f2630] bg-[#131820] text-[11px] text-slate-400 transition-colors hover:border-sky-500/40 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {face}&apos;
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => fire(face, 2)}
                title={t('cube.halfTurn', { face })}
                className="h-6 rounded border border-[#1f2630] bg-[#131820] text-[11px] text-slate-400 transition-colors hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {face}2
              </button>
            </div>
          </div>
        ))}
      </div>

      {size === 3 && (
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {SLICE_FACES.map((face) => (
            <div key={face} className="flex flex-col gap-1">
              <button
                type="button"
                disabled={disabled}
                onClick={() => fire(face, 1)}
                title={t('cube.sliceClockwise', { face, name: t(`slice.${face}` as MessageKey) })}
                className="h-7 rounded-md border border-[#252d38] bg-[#141a22] text-[12px] font-semibold text-slate-300 transition-colors hover:border-sky-500/50 hover:bg-[#1a212b] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {face}
              </button>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => fire(face, 3)}
                  title={t('cube.counterClockwise', { face })}
                  className="h-6 rounded border border-[#1f2630] bg-[#131820] text-[11px] text-slate-400 transition-colors hover:border-sky-500/40 hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {face}&apos;
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => fire(face, 2)}
                  title={t('cube.halfTurn', { face })}
                  className="h-6 rounded border border-[#1f2630] bg-[#131820] text-[11px] text-slate-400 transition-colors hover:text-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {face}2
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<CornerUpLeft className="h-3.5 w-3.5" />}
          onClick={undo}
          disabled={disabled || !canUndo}
          block
        >
          {t('cube.undo')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<CornerUpRight className="h-3.5 w-3.5" />}
          onClick={redo}
          disabled={disabled || !canRedo}
          block
        >
          {t('cube.redo')}
        </Button>
      </div>

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          rotateFromText(input);
          setInput('');
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={size === 3 ? t('cube.placeholder3') : t('cube.placeholder2')}
          spellCheck={false}
          className="h-8 min-w-0 flex-1 rounded-lg border border-[#252d38] bg-[#0d1015] px-2.5 font-mono text-[12px] text-slate-200 placeholder:text-slate-600 focus:border-sky-500/60 focus:outline-none"
        />
        <Button size="sm" type="submit" variant="primary" icon={<Send className="h-3.5 w-3.5" />} disabled={disabled}>
          {t('cube.run')}
        </Button>
      </form>
    </Card>
  );
}
