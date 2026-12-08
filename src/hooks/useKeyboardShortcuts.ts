import { useEffect } from 'react';
import type { Move, MoveFace } from '../cube-engine/types';
import { useCubeStore } from '../store/cubeStore';
import { useSettingsStore } from '../store/settingsStore';
import { useTimerStore } from '../store/timerStore';

const MOVE_KEYS = new Set(['U', 'R', 'F', 'D', 'L', 'B', 'M', 'E', 'S']);

/** 空格键：开始 / 暂停 / 继续计时 */
export function toggleTimerFromKeyboard(): void {
  const timer = useTimerStore.getState();
  if (timer.status === 'running') timer.pause();
  else if (timer.status === 'paused') timer.resume();
  else timer.start();
}

/**
 * 全局键盘快捷键。
 *
 *  - R L U D F B：对应面顺时针；Shift + 按键：逆时针
 *  - M E S：中间层顺时针；Shift + 按键：逆时针（仅 3×3，2×2 会给出提示）
 *  - Space：计时器开始 / 暂停 / 继续
 *  - Z / Y：撤销 / 重做
 *  - Esc：取消当前交互
 *
 * 输入框聚焦时不拦截任何按键；带 Ctrl / Meta / Alt 的组合键交给浏览器。
 */
export function useKeyboardShortcuts(): void {
  const enabled = useSettingsStore((s) => s.keyboardEnabled);

  useEffect(() => {
    if (!enabled) return;

    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const upper = event.key.toUpperCase();

      if (event.key.length === 1 && MOVE_KEYS.has(upper)) {
        event.preventDefault();
        const move: Move = { face: upper as MoveFace, turns: event.shiftKey ? 3 : 1 };
        useCubeStore.getState().rotate(move);
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        toggleTimerFromKeyboard();
        return;
      }

      if (upper === 'Z') {
        event.preventDefault();
        useCubeStore.getState().undo();
        return;
      }

      if (upper === 'Y') {
        event.preventDefault();
        useCubeStore.getState().redo();
        return;
      }

      if (event.key === 'Escape') {
        useCubeStore.getState().cancel();
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled]);
}
