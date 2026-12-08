/**
 * React 侧的国际化入口。
 *
 * 组件用 useT() 取文案：它订阅 settingsStore 中的 locale，
 * 因此切换语言时所有使用它的组件都会重新渲染。
 *
 * 纯逻辑层（cube-engine）请直接 import '../i18n/core'，不要经过本文件，
 * 以免把 React / zustand 引入引擎的依赖图。
 */
import { useCallback } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { t, type Locale, type MessageKey, type Params } from './core';

export * from './core';

/** 取当前语言 */
export function useLocale(): Locale {
  return useSettingsStore((s) => s.locale);
}

/** 翻译函数；语言变化时返回新的函数引用，触发重渲染 */
export function useT(): (key: MessageKey, params?: Params) => string {
  const locale = useSettingsStore((s) => s.locale);
  return useCallback((key: MessageKey, params?: Params) => t(key, params), [locale]);
}
