import { useSettingsStore, type PlaybackSpeed } from '../../store/settingsStore';
import { useT, type Locale, type MessageKey } from '../../i18n';
import { clsx } from '../common/clsx';

const SPEEDS: { readonly key: PlaybackSpeed; readonly labelKey: MessageKey }[] = [
  { key: 'slow', labelKey: 'settings.speed.slow' },
  { key: 'normal', labelKey: 'settings.speed.normal' },
  { key: 'fast', labelKey: 'settings.speed.fast' },
];

const LOCALES: { readonly key: Locale; readonly label: string }[] = [
  { key: 'zh', label: '中文' },
  { key: 'en', label: 'English' },
];

interface SettingsFieldsProps {
  /** 触摸布局：控件放大到 44px，并隐藏键盘相关设置 */
  readonly touch?: boolean;
}

/** 设置项（桌面弹窗与移动端面板共用） */
export function SettingsFields({ touch = false }: SettingsFieldsProps) {
  const t = useT();
  const settings = useSettingsStore();
  const controlHeight = touch ? 'h-11' : 'h-7';
  const segmentedHeight = touch ? 'h-11' : 'h-7';

  return (
    <div className="space-y-5">
      <Row label={t('settings.language')} hint={t('settings.languageHint')} touch={touch}>
        <div className="flex rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5">
          {LOCALES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => settings.setLocale(item.key)}
              className={clsx(
                'touch-press rounded-md px-3 text-[12px] transition-colors',
                segmentedHeight,
                settings.locale === item.key ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </Row>

      <Row label={t('settings.animLabel')} hint={`${settings.animationMs} ms`} touch={touch}>
        <input
          type="range"
          min={0}
          max={600}
          step={10}
          value={settings.animationMs}
          onChange={(e) => settings.setAnimationMs(Number(e.target.value))}
          className={clsx('accent-sky-500', touch ? 'h-11 w-full min-w-[140px]' : 'w-52')}
        />
      </Row>

      <Row label={t('settings.playbackLabel')} hint={t('settings.playbackHint')} touch={touch}>
        <div className="flex rounded-lg border border-[#1c222b] bg-[#0d1015] p-0.5">
          {SPEEDS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => settings.setPlaybackSpeed(item.key)}
              className={clsx(
                'touch-press rounded-md px-3 text-[12px] transition-colors',
                segmentedHeight,
                settings.playbackSpeed === item.key ? 'bg-sky-500/20 text-sky-300' : 'text-slate-500',
              )}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>
      </Row>

      <Row
        label={t('settings.scramble2')}
        hint={`${settings.scramble2.min} ~ ${settings.scramble2.max}`}
        touch={touch}
      >
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={60}
            value={settings.scramble2.min}
            onChange={(e) =>
              settings.setScrambleRange(2, Number(e.target.value), settings.scramble2.max)
            }
            className={clsx(
              'w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none',
              controlHeight,
            )}
          />
          <span className="text-slate-600">~</span>
          <input
            type="number"
            min={1}
            max={60}
            value={settings.scramble2.max}
            onChange={(e) =>
              settings.setScrambleRange(2, settings.scramble2.min, Number(e.target.value))
            }
            className={clsx(
              'w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none',
              controlHeight,
            )}
          />
        </div>
      </Row>

      <Row
        label={t('settings.scramble3')}
        hint={`${settings.scramble3.min} ~ ${settings.scramble3.max}`}
        touch={touch}
      >
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            max={60}
            value={settings.scramble3.min}
            onChange={(e) =>
              settings.setScrambleRange(3, Number(e.target.value), settings.scramble3.max)
            }
            className={clsx(
              'w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none',
              controlHeight,
            )}
          />
          <span className="text-slate-600">~</span>
          <input
            type="number"
            min={1}
            max={60}
            value={settings.scramble3.max}
            onChange={(e) =>
              settings.setScrambleRange(3, settings.scramble3.min, Number(e.target.value))
            }
            className={clsx(
              'w-16 rounded-lg border border-[#252d38] bg-[#0d1015] px-2 text-center font-mono text-[12px] text-slate-200 focus:border-sky-500/60 focus:outline-none',
              controlHeight,
            )}
          />
        </div>
      </Row>

      <Row label={t('settings.netLabel')} hint={t('settings.netHint')} touch={touch}>
        <Toggle checked={settings.showNet} onChange={settings.setShowNet} touch={touch} />
      </Row>

      {touch ? null : (
        <Row label={t('settings.kbdLabel')} hint={t('settings.kbdHint')} touch={touch}>
          <Toggle checked={settings.keyboardEnabled} onChange={settings.setKeyboardEnabled} />
        </Row>
      )}

      <p className="rounded-lg border border-[#1c222b] bg-[#0d1015] p-3 text-[11.5px] leading-relaxed text-slate-500">
        {t('settings.note')}
      </p>

      {touch ? (
        <p className="rounded-lg border border-[#1c222b] bg-[#0d1015] p-3 text-[11.5px] leading-relaxed text-slate-500">
          {t('mobile.settings.noShortcuts')}
        </p>
      ) : null}
    </div>
  );
}

export function Row({
  label,
  hint,
  children,
  touch = false,
}: {
  readonly label: string;
  readonly hint?: string;
  readonly children: React.ReactNode;
  readonly touch?: boolean;
}) {
  return (
    <div
      className={clsx(
        'flex gap-4',
        touch ? 'flex-col items-stretch gap-2' : 'items-center justify-between',
      )}
    >
      <div>
        <div className="text-[12.5px] text-slate-200">{label}</div>
        {hint ? <div className="mt-0.5 text-[11px] text-slate-500">{hint}</div> : null}
      </div>
      {children}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  touch = false,
}: {
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
  readonly touch?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={clsx(
        'relative shrink-0 rounded-full transition-colors',
        touch ? 'h-7 w-12' : 'h-5 w-9',
        checked ? 'bg-sky-500/80' : 'bg-[#232a33]',
      )}
    >
      <span
        className={clsx(
          'absolute top-0.5 rounded-full bg-white transition-transform',
          touch ? 'h-6 w-6' : 'h-4 w-4',
          checked ? (touch ? 'left-[22px]' : 'left-[18px]') : 'left-0.5',
        )}
      />
    </button>
  );
}
