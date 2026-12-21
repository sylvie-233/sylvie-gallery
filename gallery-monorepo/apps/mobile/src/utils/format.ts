/**
 * 移动端补充格式化工具：分页序列、标签字号分级、文件大小与响应式网格列数。
 * 通用日期 / 计数 / 价格格式化直接复用 `@sylvie/utils`。
 */

export type PageItem = number | 'ellipsis';

/**
 * 页码序列：总页数 ≤ 7 全部展示；否则固定首尾页、当前页 ±1，省略部分用 `ellipsis`。
 * 靠近首尾时多展示一页，避免只有 4 个页码显得过空。
 */
export function buildPageItems(current: number, totalPages: number): PageItem[] {
  if (totalPages <= 1) {
    return totalPages === 1 ? [1] : [];
  }
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  const currentPage = Math.min(Math.max(current, 1), totalPages);
  let start = Math.max(2, currentPage - 1);
  let end = Math.min(totalPages - 1, currentPage + 1);
  if (currentPage <= 2) {
    start = 2;
    end = Math.min(totalPages - 1, 4);
  } else if (currentPage >= totalPages - 1) {
    start = Math.max(2, totalPages - 3);
    end = totalPages - 1;
  }
  const items: PageItem[] = [1];
  if (start > 2) {
    items.push('ellipsis');
  }
  for (let page = start; page <= end; page += 1) {
    items.push(page);
  }
  if (end < totalPages - 1) {
    items.push('ellipsis');
  }
  items.push(totalPages);
  return items;
}

/** 标签云 5 档字号等级：按收录套数占最大值的比例向上取整。 */
export function tagFontLevel(useCount: number, maxCount: number): 1 | 2 | 3 | 4 | 5 {
  const safeMax = Math.max(1, maxCount);
  const level = Math.ceil((Math.max(0, useCount) / safeMax) * 5);
  return Math.min(5, Math.max(1, level)) as 1 | 2 | 3 | 4 | 5;
}

/** 压缩包体积：`300` → `300 MB`，`397.37` → `397.37 MB`（去掉多余尾零）。 */
export function formatPackageSize(size: number | null | undefined): string {
  const value = typeof size === 'number' && Number.isFinite(size) ? size : 0;
  return `${Number(value.toFixed(2))} MB`;
}

/** 字节数 → 可读文本（下载进度用）。 */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** 取扩展名（不含点，小写）；无扩展名返回空字符串。 */
export function fileExtension(name: string): string {
  const clean = name.split(/[?#]/)[0] ?? name;
  const match = /\.([a-zA-Z0-9]+)$/.exec(clean);
  return match?.[1]?.toLowerCase() ?? '';
}

/** 依据文件名推断图片 MIME。 */
export function imageMimeType(fileName: string): string {
  switch (fileExtension(fileName)) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    default:
      return 'image/jpeg';
  }
}

/** 去掉文件名中的非法字符，避免写入本地文件失败。 */
export function sanitizeFileName(name: string): string {
  const cleaned = name.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
  return cleaned || 'sylvie-file';
}

/** 当前错误对象 → 可展示文案。 */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/** 路由查询参数可能为 string | string[]，统一取首个字符串。 */
export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

/** 把一维列表按列数切成行，供 FlashList 渲染等宽网格（避免不同版本 numColumns 差异）。 */
export function chunkRows<T>(items: readonly T[], columns: number): T[][] {
  const size = Math.max(1, Math.floor(columns));
  const rows: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    rows.push(items.slice(index, index + size));
  }
  return rows;
}
