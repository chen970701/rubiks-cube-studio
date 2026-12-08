import { useState } from 'react';
import { Keyboard, X } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import { useT, type MessageKey } from '../i18n';
import { Button } from './common/Button';
import { clsx } from './common/clsx';
import { SettingsFields } from './settings/SettingsFields';

const SHORTCUTS: { readonly keys: string; readonly descKey: MessageKey }[] = [
  { keys: 'R L U D F B', descKey: 'shortcut.faces' },
  { keys: 'M E S', descKey: 'shortcut.slices' },
  { keys: 'Shift + R L U D F B / M E S', descKey: 'shortcut.shift' },
  { keys: 'Space', descKey: 'shortcut.space' },
  { keys: 'Z', descKey: 'shortcut.undo' },
  { keys: 'Y', descKey: 'shortcut.redo' },
  { keys: 'Esc', descKey: 'shortcut.esc' },
  { keys: 'Drag on the cube', descKey: 'shortcut.dragCube' },
  { keys: 'Drag empty space', descKey: 'shortcut.dragEmpty' },
  { keys: 'Wheel / middle-drag', descKey: 'shortcut.wheel' },
  { keys: 'Double-click empty space', descKey: 'shortcut.dblclick' },
];

interface SettingsModalProps {
  readonly onClose: () => void;
}

/** 桌面 / 平板设置弹窗：通用设置（与移动端共用）+ 快捷键说明 */
export function SettingsModal({ onClose }: SettingsModalProps) {
  const t = useT();
  const reset = useSettingsStore((s) => s.reset);
  const [tab, setTab] = useState<'general' | 'shortcuts'>('general');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#1c222b] bg-[#11141a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[#1a2029] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('general')}
              className={clsx(
                'h-7 rounded-md px-3 text-[12.5px] transition-colors',
                tab === 'general' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500 hover:text-slate-300',
              )}
            >
              {t('settings.tabGeneral')}
            </button>
            <button
              type="button"
              onClick={() => setTab('shortcuts')}
              className={clsx(
                'flex h-7 items-center gap-1.5 rounded-md px-3 text-[12.5px] transition-colors',
                tab === 'shortcuts' ? 'bg-sky-500/15 text-sky-300' : 'text-slate-500 hover:text-slate-300',
              )}
            >
              <Keyboard className="h-3.5 w-3.5" />
              {t('settings.tabShortcuts')}
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-[#171c24] hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">
          {tab === 'general' ? (
            <SettingsFields />
          ) : (
            <div className="space-y-1.5">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.keys}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#1c222b] bg-[#0d1015] px-3 py-2"
                >
                  <span className="text-[12px] text-slate-400">{t(item.descKey)}</span>
                  <kbd className="shrink-0 rounded border border-[#252d38] bg-[#141921] px-2 py-0.5 font-mono text-[11px] text-slate-200">
                    {item.keys}
                  </kbd>
                </div>
              ))}
              <p className="pt-2 text-[11px] leading-relaxed text-slate-600">
                {t('settings.shortcutNote')}
              </p>
            </div>
          )}
        </div>

        <footer className="flex justify-end gap-2 border-t border-[#1a2029] px-5 py-3">
          <Button variant="ghost" onClick={reset}>
            {t('settings.reset')}
          </Button>
          <Button variant="primary" onClick={onClose}>
            {t('settings.done')}
          </Button>
        </footer>
      </div>
    </div>
  );
}
