/** 解析 Content-Disposition：优先 RFC 5987 的 `filename*=UTF-8''...`，其次普通 filename。 */
export function parseDownloadFilename(disposition: string | null, fallback: string): string {
  if (!disposition) {
    return fallback;
  }
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  if (utf8Match?.[1]) {
    try {
      const decoded = decodeURIComponent(utf8Match[1].trim());
      if (decoded) {
        return decoded;
      }
    } catch {
      // 解码失败时回退到普通 filename 或 fallback。
    }
  }
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition);
  if (plainMatch?.[1]) {
    return plainMatch[1].trim() || fallback;
  }
  return fallback;
}
