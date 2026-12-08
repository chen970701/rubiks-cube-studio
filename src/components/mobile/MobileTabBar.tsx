import { useT } from '../../i18n';
import { clsx } from '../common/clsx';
import { MOBILE_TABS, type MobileTab } from './tabs';

interface MobileTabBarProps {
  readonly active: MobileTab | null;
  readonly onSelect: (tab: MobileTab) => void;
}

/** 移动端底部导航：求解 / 公式 / 记录 / 设置；再次点击当前项会收起面板 */
export function MobileTabBar({ active, onSelect }: MobileTabBarProps) {
  const t = useT();

  return (
    <nav className="safe-bottom shrink-0 border-t border-[#171c23] bg-[#0e1116]">
      <div className="flex h-12 items-stretch">
        {MOBILE_TABS.map(({ key, labelKey, Icon }) => {
          const isActive = active === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelect(key)}
              className={clsx(
                'touch-press flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors',
                isActive ? 'text-sky-300' : 'text-slate-500',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{t(labelKey)}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
