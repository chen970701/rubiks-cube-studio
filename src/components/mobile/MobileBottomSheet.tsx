import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useT } from '../../i18n';
import { clsx } from '../common/clsx';

interface MobileBottomSheetProps {
  readonly open: boolean;
  readonly title: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

interface DragState {
  readonly pointerId: number;
  readonly startY: number;
  readonly startHeight: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * 移动端底部抽屉。
 *
 * - 通过拖动顶部把手调整高度，松手后吸附到「半屏 / 接近全屏」两档；
 *   向下拖过阈值则收起。
 * - 只是覆盖层：展开 / 收起都不会卸载 3D 场景，也不会打断正在播放的动画。
 * - 内容区自带滚动；把手单独设置 touch-action: none，避免与页面滚动冲突。
 */
export function MobileBottomSheet({ open, title, onClose, children }: MobileBottomSheetProps) {
  const t = useT();
  const [viewportHeight, setViewportHeight] = useState(() =>
    typeof window === 'undefined' ? 800 : window.innerHeight,
  );
  const [height, setHeight] = useState(0);
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<DragState | null>(null);

  useEffect(() => {
    const onResize = () => setViewportHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const halfSnap = Math.round(viewportHeight * 0.42);
  const fullSnap = Math.round(viewportHeight * 0.8);

  useEffect(() => {
    if (open) setHeight(halfSnap);
  }, [open, halfSnap]);

  if (!open) return null;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startHeight: height,
    };
    setDragging(true);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setHeight(clamp(drag.startHeight - (event.clientY - drag.startY), 0, fullSnap));
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (height < halfSnap * 0.55) {
      onClose();
      return;
    }
    setHeight(height > (halfSnap + fullSnap) / 2 ? fullSnap : halfSnap);
  };

  return (
    <div
      role="dialog"
      aria-label={title}
      style={{ height }}
      className={clsx(
        'sheet-panel absolute inset-x-0 bottom-full z-40 flex flex-col overflow-hidden rounded-t-2xl border-t border-[#232b36] bg-[#10141a] shadow-[0_-12px_32px_-12px_rgba(0,0,0,0.9)]',
        dragging && 'sheet-dragging',
      )}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        aria-label={t('mobile.sheet.handle')}
        className="flex shrink-0 cursor-grab touch-none items-center justify-center py-2 active:cursor-grabbing"
      >
        <span className="h-1 w-10 rounded-full bg-[#2f3946]" />
      </div>

      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-[#1a2029] px-4 pb-2">
        <h2 className="truncate text-[14px] font-semibold text-slate-100">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('mobile.sheet.close')}
          title={t('mobile.sheet.close')}
          className="touch-press flex h-9 w-9 items-center justify-center rounded-lg text-slate-400"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-3">{children}</div>
    </div>
  );
}
