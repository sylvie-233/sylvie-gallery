/**
 * API 客户端：拼接可配置的 API 地址、附带 Bearer JWT、解包 `{ code, message, data }`。
 * 与 Web 端 apps/web/src/lib/api.ts 的语义保持一致，并额外处理移动端网络错误与超时。
 */
import { useAuthStore } from '@/stores/auth';
import { useServerConfigStore } from '@/stores/server-config';

const DEFAULT_TIMEOUT_MS = 20_000;

export class ApiError extends Error {
  readonly status: number;
  /** 业务错误码（通常与 HTTP 状态码一致）。 */
  readonly code: number;

  constructor(status: number, message: string, code?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? status;
  }
}

export type QueryValue = string | number | boolean | undefined | null;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Record<string, QueryValue>;
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

interface Envelope<T> {
  code?: number;
  message?: string;
  data?: T;
}

/** 当前 API 源地址（scheme + host + port，不含 `/api`）。 */
export function getApiOrigin(): string {
  return useServerConfigStore.getState().apiBaseUrl.replace(/\/+$/, '');
}

/** 当前登录令牌（供下载等非 JSON 请求使用）。 */
export function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}

/**
 * 把后端返回的相对资源地址（如 `/api/files/avatars/1/a.jpg`）解析为完整 URL。
 * 外链（http(s)）与本地 URI 原样返回。
 */
export function resolveAssetUrl(url: string | null | undefined): string {
  if (!url) {
    return '';
  }
  if (/^(https?:|data:|file:|content:|blob:)/i.test(url)) {
    return url;
  }
  if (url.startsWith('//')) {
    return `https:${url}`;
  }
  const origin = getApiOrigin();
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** 编码查询参数：省略空字符串 / null / undefined，避免服务端校验失败。 */
export function buildQueryString(query?: Record<string, QueryValue>): string {
  if (!query) {
    return '';
  }
  const parts: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) {
      continue;
    }
    if (typeof value === 'string' && value.trim() === '') {
      continue;
    }
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  }
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

/** 构造完整 API URL（含 `/api` 前缀），用于下载地址等场景。 */
export function buildApiUrl(path: string, query?: Record<string, QueryValue>): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getApiOrigin()}/api${normalized}${buildQueryString(query)}`;
}

/**
 * 统一 JSON 请求：自动附带 JWT，解包 `{ code, message, data }`。
 * - 网络异常 / 超时转换为 `ApiError(0, 友好提示)`；
 * - 非 2xx 或 `code >= 400` 抛出 `ApiError`；
 * - 401 自动清理本地登录态（登录 / 注册接口除外）。
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const origin = getApiOrigin();
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const url = `${origin}/api${normalized}${buildQueryString(options.query)}`;

  const headers: Record<string, string> = { Accept: 'application/json', ...(options.headers ?? {}) };
  const token = useAuthStore.getState().token;
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body,
      signal: controller.signal,
    });
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;
    if (name === 'AbortError') {
      throw new ApiError(0, '请求超时，请检查网络或服务器地址');
    }
    throw new ApiError(0, `无法连接到服务器，请检查网络或服务器地址（${origin}）`);
  } finally {
    clearTimeout(timer);
  }

  const text = await response.text();
  let payload: unknown = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new ApiError(response.status, '服务返回了无法解析的数据');
    }
  }

  const envelope = payload as Envelope<T> | null;
  const ok = response.ok && envelope && typeof envelope.code === 'number' && envelope.code < 400;
  if (!ok) {
    const status = envelope?.code ?? response.status;
    const message = envelope?.message ?? `请求失败（${response.status}）`;
    if (response.status === 401 && !normalized.startsWith('/auth/login') && !normalized.startsWith('/auth/register')) {
      void useAuthStore.getState().clear();
    }
    throw new ApiError(response.status, message, status);
  }
  return envelope.data as T;
}

export interface HealthResult {
  ok: boolean;
  message: string;
  latencyMs: number;
  detail?: string;
}

/** 探测服务器健康状态（`GET /health`），供「服务器设置」测试连接使用。 */
export async function checkServerHealth(origin?: string): Promise<HealthResult> {
  const base = (origin ?? getApiOrigin()).replace(/\/+$/, '');
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(`${base}/health`, { signal: controller.signal });
    const latencyMs = Date.now() - startedAt;
    const text = await response.text();
    let detail = '';
    try {
      const payload = JSON.parse(text) as { data?: { status?: string; db?: string; storage?: string } };
      detail = payload.data
        ? `db ${payload.data.db ?? '?'} · storage ${payload.data.storage ?? '?'}`
        : '';
    } catch {
      detail = '';
    }
    if (response.ok) {
      return { ok: true, message: '连接成功', latencyMs, detail };
    }
    return { ok: false, message: `服务器返回 ${response.status}`, latencyMs, detail };
  } catch (error) {
    const name = (error as { name?: string } | null)?.name;
    return {
      ok: false,
      message: name === 'AbortError' ? '连接超时' : '无法连接到该地址',
      latencyMs: Date.now() - startedAt,
    };
  } finally {
    clearTimeout(timer);
  }
}
