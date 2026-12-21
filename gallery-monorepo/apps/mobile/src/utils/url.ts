/**
 * API 地址归一化：补协议、去掉尾部斜杠与误填的 `/api`。
 * 默认值优先读取 `EXPO_PUBLIC_API_BASE_URL`，否则使用雷电模拟器访问宿主机的本地地址。
 */
export const DEFAULT_API_BASE_URL =
  (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').trim() || 'http://172.16.1.2:3100';

export function normalizeBaseUrl(input: string, fallback: string = DEFAULT_API_BASE_URL): string {
  let value = input.trim();
  if (!value) {
    return fallback;
  }
  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value}`;
  }
  value = value.replace(/\/+$/, '');
  value = value.replace(/\/api$/i, '');
  return value;
}
