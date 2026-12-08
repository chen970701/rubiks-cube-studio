/**
 * 视口信息：决定使用哪一套布局。
 *
 * 断点：
 *  - 手机：宽度 < 768px；或「触摸设备且高度很小」的横屏手机
 *  - 平板：768px ~ 1023px
 *  - 桌面：≥ 1024px（保留原有双栏布局）
 */
import { useEffect, useState } from 'react';

export type ViewportMode = 'mobile' | 'tablet' | 'desktop';

export interface ViewportInfo {
  readonly mode: ViewportMode;
  readonly width: number;
  readonly height: number;
  /** 触摸设备（手机 / 平板） */
  readonly coarse: boolean;
  /** 横屏手机：使用移动端布局，但把功能面板放到右侧 */
  readonly landscapePhone: boolean;
}

function compute(): ViewportInfo {
  if (typeof window === 'undefined') {
    return { mode: 'desktop', width: 1280, height: 800, coarse: false, landscapePhone: false };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const landscapePhone = coarse && width > height && height < 520;
  const mode: ViewportMode =
    width < 768 || landscapePhone ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
  return { mode, width, height, coarse, landscapePhone };
}

export function useViewportInfo(): ViewportInfo {
  const [info, setInfo] = useState<ViewportInfo>(compute);

  useEffect(() => {
    const update = () => setInfo(compute());
    const mq = window.matchMedia?.('(pointer: coarse)');
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    mq?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      mq?.removeEventListener?.('change', update);
    };
  }, []);

  return info;
}
