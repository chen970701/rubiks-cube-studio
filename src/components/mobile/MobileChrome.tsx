import { useT } from '../../i18n';
import { clsx } from '../common/clsx';
import { MobileActions } from './MobileActions';
import { MobileBottomSheet } from './MobileBottomSheet';
import { MobileFormulaPanel } from './MobileFormulaPanel';
import { MobileHistoryPanel } from './MobileHistoryPanel';
import { MobileSettingsPanel } from './MobileSettingsPanel';
import { MobileSolvePanel } from './MobileSolvePanel';
import { MobileTabBar } from './MobileTabBar';
import { MobileTimer } from './MobileTimer';
import { MOBILE_TABS, type MobileTab } from './tabs';

interface MobileChromeProps {
  readonly active: MobileTab | null;
  readonly onSelect: (tab: MobileTab) => void;
  readonly onClose: () => void;
}

/** 面板内容（竖屏抽屉与横屏侧栏共用） */
export function MobilePanelContent({ active }: { readonly active: MobileTab | null }) {
  switch (active) {
    case 'solve':
      return <MobileSolvePanel />;
    case 'formula':
      return <MobileFormulaPanel />;
    case 'history':
      return <MobileHistoryPanel />;
    case 'settings':
      return <MobileSettingsPanel />;
    default:
      return null;
  }
}

/** 竖屏移动端：计时器 + 常用操作 + 底部导航 + 可拖动高度的底部抽屉 */
export function MobileChrome({ active, onSelect, onClose }: MobileChromeProps) {
  const t = useT();
  const title = active ? t(MOBILE_TABS.find((item) => item.key === active)!.labelKey) : '';

  return (
    <>
      <MobileTimer />
      <MobileActions />
      <div className="relative shrink-0">
        <MobileBottomSheet open={active !== null} title={title} onClose={onClose}>
          <MobilePanelContent active={active} />
        </MobileBottomSheet>
        <MobileTabBar active={active} onSelect={onSelect} />
      </div>
    </>
  );
}

/** 横屏手机：右侧栏承载计时器、操作与功能面板（内容整体可滚动） */
export function MobileSidePanel({ active, onSelect }: Omit<MobileChromeProps, 'onClose'>) {
  const t = useT();

  return (
    <aside className="flex w-[320px] shrink-0 flex-col border-l border-[#171c23] bg-[#0c0f13]">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MobileTimer />
        <MobileActions />
        <div
          role="tablist"
          aria-label={t('mobile.landscape.panel')}
          className="sticky top-0 z-10 flex border-y border-[#171c23] bg-[#0e1116]"
        >
          {MOBILE_TABS.map(({ key, labelKey, Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active === key}
              onClick={() => onSelect(key)}
              className={clsx(
                'touch-press flex h-11 flex-1 items-center justify-center gap-1 text-[12px]',
                active === key ? 'text-sky-300' : 'text-slate-500',
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{t(labelKey)}</span>
            </button>
          ))}
        </div>
        <div className="px-3 py-3">
          <MobilePanelContent active={active} />
        </div>
      </div>
    </aside>
  );
}
