import { Cpu, History, ListOrdered, Settings2, type LucideIcon } from 'lucide-react';
import type { MessageKey } from '../../i18n';

export type MobileTab = 'solve' | 'formula' | 'history' | 'settings';

export const MOBILE_TABS: readonly {
  readonly key: MobileTab;
  readonly labelKey: MessageKey;
  readonly Icon: LucideIcon;
}[] = [
  { key: 'solve', labelKey: 'mobile.tab.solve', Icon: Cpu },
  { key: 'formula', labelKey: 'mobile.tab.formula', Icon: ListOrdered },
  { key: 'history', labelKey: 'mobile.tab.history', Icon: History },
  { key: 'settings', labelKey: 'mobile.tab.settings', Icon: Settings2 },
];
