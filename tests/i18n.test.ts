/**
 * 国际化测试。
 *
 * 重点保证三件事：
 *  1. 中英词典键集合完全一致、占位符一致（漏译会在界面上变成原始 key）。
 *  2. 默认语言是中文，且中文文案与改造前逐字一致（其他测试的断言依赖它）。
 *  3. 切换语言后，引擎抛出的报错也会跟着变语言（引擎不依赖 React）。
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  allMessageKeys,
  dictionaryOf,
  getLocale,
  setLocale,
  subscribeLocale,
  t,
} from '../src/i18n/core';
import { useSettingsStore } from '../src/store/settingsStore';
import { layerIndexOf } from '../src/cube-engine/core/layers';
import { parseAlgorithm, parseMove } from '../src/cube-engine/parser';
import { validateFacelets } from '../src/cube-engine/core/analysis';

const PLACEHOLDER_RE = /\{(\w+)\}/g;

function placeholders(text: string): string[] {
  return [...text.matchAll(PLACEHOLDER_RE)].map((m) => m[1]).sort();
}

afterEach(() => {
  // 其他测试依赖默认中文，这里务必还原
  setLocale('zh');
  useSettingsStore.getState().setLocale('zh');
});

describe('词典完整性', () => {
  it('中英词典的键集合完全一致', () => {
    const zh = Object.keys(dictionaryOf('zh')).sort();
    const en = Object.keys(dictionaryOf('en')).sort();
    expect(en).toEqual(zh);
    expect(zh.length).toBe(allMessageKeys().length);
  });

  it('没有任何空文案', () => {
    for (const locale of ['zh', 'en'] as const) {
      const dict = dictionaryOf(locale);
      for (const key of allMessageKeys()) {
        expect(dict[key].trim(), `${locale}.${key}`).not.toBe('');
      }
    }
  });

  it('中英文案的占位符一致', () => {
    const zh = dictionaryOf('zh');
    const en = dictionaryOf('en');
    for (const key of allMessageKeys()) {
      expect(placeholders(en[key]), key).toEqual(placeholders(zh[key]));
    }
  });

  it('两种语言的文案确实不同（避免「假翻译」）', () => {
    const zh = dictionaryOf('zh');
    const en = dictionaryOf('en');
    const same = allMessageKeys().filter((key) => zh[key] === en[key]);
    // 允许少量本身即中英通用的技术名词
    expect(same.length).toBeLessThan(5);
  });
});

describe('t() 与语言切换', () => {
  it('默认语言是中文', () => {
    expect(getLocale()).toBe('zh');
    expect(t('nav.settings')).toBe('设置');
  });

  it('插值替换 {name} 占位符', () => {
    expect(t('engine.layers.noMiddle', { n: 2, face: 'M' })).toBe(
      '2×2 魔方没有中间层，无法执行 M 转动',
    );
    setLocale('en');
    expect(t('engine.layers.noMiddle', { n: 2, face: 'M' })).toBe(
      'A 2×2 cube has no middle layer — cannot apply the M turn',
    );
  });

  it('同一 key 的所有占位符都会被替换', () => {
    setLocale('en');
    const text = t('engine.analysis.badCount', { face: 'U', count: 8, expected: 9 });
    expect(text).not.toContain('{');
    expect(text).toContain('U');
    expect(text).toContain('8');
    expect(text).toContain('9');
  });

  it('切换语言会通知订阅者', () => {
    const seen: string[] = [];
    const unsubscribe = subscribeLocale((locale) => seen.push(locale));
    setLocale('en');
    setLocale('zh');
    unsubscribe();
    setLocale('en');
    expect(seen).toEqual(['en', 'zh']);
  });

  it('settingsStore 的语言会同步到 i18n 核心', () => {
    useSettingsStore.getState().setLocale('en');
    expect(getLocale()).toBe('en');
    expect(useSettingsStore.getState().locale).toBe('en');
    expect(t('nav.settings')).toBe('Settings');
  });

  it('「恢复默认」不会改动界面语言', () => {
    useSettingsStore.getState().setLocale('en');
    useSettingsStore.getState().setAnimationMs(500);
    useSettingsStore.getState().reset();
    expect(useSettingsStore.getState().locale).toBe('en');
    expect(useSettingsStore.getState().animationMs).toBe(200);
  });
});

describe('引擎报错跟随语言', () => {
  it('中文（默认）', () => {
    expect(() => parseMove('X')).toThrow(/无法识别的转动记号/);
    expect(() => parseAlgorithm('R X')).toThrow(/公式中存在无法识别的内容/);
    expect(() => layerIndexOf('M', 2)).toThrow(/没有中间层/);
    const result = validateFacelets('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBX', 3);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/非法颜色字符/);
  });

  it('英文', () => {
    setLocale('en');
    expect(() => parseMove('X')).toThrow(/Unrecognized move token/);
    expect(() => parseAlgorithm('R X')).toThrow(/Unrecognized content/);
    expect(() => layerIndexOf('M', 2)).toThrow(/no middle layer/);
    const result = validateFacelets('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBX', 3);
    expect(result.valid).toBe(false);
    expect(result.reason).toMatch(/Illegal color character/);
  });
});
