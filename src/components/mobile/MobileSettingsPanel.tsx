import { useSettingsStore } from '../../store/settingsStore';
import { useUiStore } from '../../store/uiStore';
import { useT } from '../../i18n';
import { Button } from '../common/Button';
import { SettingsFields } from '../settings/SettingsFields';

/** 移动端设置面板：与桌面端共用同一份设置项，隐藏键盘快捷键相关内容 */
export function MobileSettingsPanel() {
  const t = useT();
  const reset = useSettingsStore((s) => s.reset);
  const restoreHint = useUiStore((s) => s.restoreHint);

  return (
    <div className="space-y-4">
      <SettingsFields touch />
      <div className="flex flex-col gap-2">
        <Button size="lg" block variant="ghost" onClick={restoreHint} className="border border-[#1c222b]">
          {t('mobile.hint.restore')}
        </Button>
        <Button size="lg" block variant="ghost" onClick={reset} className="border border-[#1c222b]">
          {t('settings.reset')}
        </Button>
      </div>
    </div>
  );
}
