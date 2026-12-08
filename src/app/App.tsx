import { useEffect, useState } from 'react';
import { TopNav } from '../components/TopNav';
import { BottomBar } from '../components/BottomBar';
import { CubeViewport } from '../components/cube/CubeViewport';
import { CubeControlCard } from '../components/controls/CubeControlCard';
import { ScrambleCard } from '../components/controls/ScrambleCard';
import { SolveCard } from '../components/controls/SolveCard';
import { FormulaCard } from '../components/controls/FormulaCard';
import { TimerCard } from '../components/timer/TimerCard';
import { HistoryCard } from '../components/history/HistoryCard';
import { SettingsModal } from '../components/SettingsModal';
import { MobileChrome, MobileSidePanel } from '../components/mobile/MobileChrome';
import { MobileTopBar } from '../components/mobile/MobileTopBar';
import type { MobileTab } from '../components/mobile/tabs';
import { clsx } from '../components/common/clsx';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useViewportInfo } from '../hooks/useViewportInfo';
import { useHistoryStore } from '../store/historyStore';
import { useSettingsStore } from '../store/settingsStore';

/**
 * 应用外壳。
 *
 * CubeViewport 在三种布局里都位于 `main > section` 的同一位置，
 * 因此窗口尺寸变化导致布局切换时，3D 场景不会被卸载重建
 * （相机角度、正在播放的动画都不会丢）。
 */
export function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileTab | null>(null);
  const { mode, landscapePhone } = useViewportInfo();
  const loadHistory = useHistoryStore((s) => s.load);
  const locale = useSettingsStore((s) => s.locale);

  const isMobile = mode === 'mobile';

  useKeyboardShortcuts();

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  // 让浏览器与读屏软件知道当前语言
  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
  }, [locale]);

  // Esc 关闭设置弹窗
  useEffect(() => {
    if (!settingsOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [settingsOpen]);

  const selectTab = (tab: MobileTab) => setMobileTab((prev) => (prev === tab ? null : tab));

  return (
    <div
      // h-screen 作为兜底；支持 dvh 的浏览器用动态视口高度，避免移动端地址栏遮挡
      style={{ height: '100dvh' }}
      className="flex h-screen w-full flex-col overflow-hidden bg-[#0b0d10] text-slate-100"
    >
      {isMobile ? (
        <MobileTopBar onOpenSettings={() => setMobileTab('settings')} />
      ) : (
        <TopNav onOpenSettings={() => setSettingsOpen(true)} />
      )}

      <main className="flex min-h-0 flex-1">
        <section
          className={clsx(
            'relative min-w-0 flex-1',
            !isMobile && 'border-r border-[#171c23]',
          )}
        >
          <CubeViewport compact={isMobile} />
        </section>

        {mode === 'desktop' ? (
          <aside className="w-[400px] shrink-0 overflow-y-auto bg-[#0c0f13] xl:w-[420px]">
            <div className="space-y-3 p-4">
              <CubeControlCard />
              <ScrambleCard />
              <SolveCard />
              <FormulaCard />
              <TimerCard />
              <HistoryCard />
            </div>
          </aside>
        ) : null}

        {mode === 'tablet' ? (
          <aside className="w-[340px] shrink-0 overflow-y-auto bg-[#0c0f13]">
            <div className="space-y-3 p-3">
              <CubeControlCard />
              <ScrambleCard />
              <SolveCard />
              <FormulaCard />
              <TimerCard />
              <HistoryCard />
            </div>
          </aside>
        ) : null}

        {isMobile && landscapePhone ? (
          <MobileSidePanel active={mobileTab} onSelect={selectTab} />
        ) : null}
      </main>

      {mode === 'desktop' ? <BottomBar /> : null}

      {isMobile && !landscapePhone ? (
        <MobileChrome
          active={mobileTab}
          onSelect={selectTab}
          onClose={() => setMobileTab(null)}
        />
      ) : null}

      {settingsOpen ? <SettingsModal onClose={() => setSettingsOpen(false)} /> : null}
    </div>
  );
}
