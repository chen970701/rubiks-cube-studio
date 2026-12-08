/** 极简 className 合并工具（避免为此引入 clsx 依赖） */
export function clsx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}
