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
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';
import { useHistoryStore } from '../store/historyStore';
import { useSettingsStore } from '../store/settingsStore';

export function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const loadHistory = useHistoryStore((s) => s.load);
  const locale = useSettingsStore((s) => s.locale);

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

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#0b0d10] text-slate-100">
      <TopNav onOpenSettings={() => setSettingsOpen(true)} />

      <main className="flex min-h-0 flex-1">
        <section className="relative min-w-0 flex-1 border-r border-[#171c23]">
          <CubeViewport />
        </section>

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
      </main>

      <BottomBar />

      {settingsOpen ? <SettingsModal onClose={() => setSettingsOpen(false)} /> : null}
    </div>
  );
}
