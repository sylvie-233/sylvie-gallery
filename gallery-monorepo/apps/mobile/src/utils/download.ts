/**
 * 文件下载与保存：
 * - ZIP 打包下载：携带 Bearer JWT，流式写入缓存文件，解析 `Content-Disposition` 的
 *   `filename*=UTF-8''...`，再通过本地 Expo Module `SylvieFileKit` 保存到系统「下载」；
 * - 图片保存：下载到缓存后写入 `Pictures/SylvieGallery` 相册。
 * 原生落盘逻辑位于 modules/sylvie-file-kit，TypeScript 侧不直接依赖 Android API。
 */
import { fetch as expoFetch } from 'expo/fetch';
import { Directory, File, Paths } from 'expo-file-system';

import SylvieFileKit from '../../modules/sylvie-file-kit';
import { ApiError, getApiOrigin, getAuthToken, resolveAssetUrl } from '@/api/client';
import { parseDownloadFilename } from '@/utils/filename';
import { formatBytes, imageMimeType, sanitizeFileName } from '@/utils/format';

function ensureCacheDir(name: string): Directory {
  const dir = new Directory(Paths.cache, name);
  if (!dir.exists) {
    dir.create({ intermediates: true });
  }
  return dir;
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const text = await response.text();
    const payload = JSON.parse(text) as { message?: string };
    return payload.message || fallback;
  } catch {
    return fallback;
  }
}

export interface AlbumDownloadResult {
  fileName: string;
  savedUri: string;
  bytes: number;
}

/**
 * 下载图集 ZIP 到系统「下载」目录。
 * 失败时抛出 `ApiError`（权限不足 / 限流 / 网络错误等），由调用方提示。
 */
export async function downloadAlbumZip(
  albumId: number,
  fallbackName: string,
  onProgress?: (progress: { received: number; total: number }) => void,
): Promise<AlbumDownloadResult> {
  const token = getAuthToken();
  if (!token) {
    throw new ApiError(401, '请先登录后再下载');
  }
  const response = await expoFetch(`${getApiOrigin()}/api/albums/${albumId}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const message = await readErrorMessage(response, `下载失败（${response.status}）`);
    throw new ApiError(response.status, message);
  }

  const fileName = sanitizeFileName(
    parseDownloadFilename(response.headers.get('content-disposition'), fallbackName),
  );
  const dir = ensureCacheDir('sylvie-downloads');
  const target = new File(dir, `${Date.now()}-${fileName}`);
  if (target.exists) {
    target.delete();
  }
  target.create({ intermediates: true, overwrite: true });

  const total = Number(response.headers.get('content-length') ?? 0) || 0;
  let received = 0;

  try {
    const body = response.body;
    if (!body) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      await target.write(bytes);
      received = bytes.byteLength;
      onProgress?.({ received, total });
    } else {
      const reader = body.getReader();
      const writer = target.writableStream().getWriter();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) {
            break;
          }
          if (value && value.byteLength > 0) {
            await writer.write(value);
            received += value.byteLength;
            onProgress?.({ received, total });
          }
        }
        await writer.close();
      } catch (error) {
        try {
          await writer.abort();
        } catch {
          // 忽略 abort 失败。
        }
        throw error;
      }
    }

    const savedUri = await SylvieFileKit.saveToDownloads(target.uri, fileName, 'application/zip');
    return { fileName, savedUri, bytes: received };
  } finally {
    try {
      if (target.exists) {
        target.delete();
      }
    } catch {
      // 清理缓存失败不影响已保存文件。
    }
  }
}

/**
 * 保存网络图片到相册（Pictures/SylvieGallery），返回 MediaStore URI。
 */
export async function saveRemoteImageToGallery(
  imageUrl: string,
  fileName: string,
): Promise<string> {
  const resolved = resolveAssetUrl(imageUrl);
  if (!resolved) {
    throw new Error('图片地址无效');
  }
  const safeName = sanitizeFileName(fileName);
  const dir = ensureCacheDir('sylvie-images');
  const target = new File(dir, `${Date.now()}-${safeName}`);
  try {
    if (target.exists) {
      target.delete();
    }
    const downloaded = await File.downloadFileAsync(resolved, target, { idempotent: true });
    const savedUri = await SylvieFileKit.saveImageToGallery(
      downloaded.uri,
      safeName,
      imageMimeType(safeName),
    );
    return savedUri;
  } finally {
    try {
      if (target.exists) {
        target.delete();
      }
    } catch {
      // 忽略缓存清理失败。
    }
  }
}

/** 下载进度文案（无 Content-Length 时展示已接收体积）。 */
export function formatDownloadProgress(received: number, total: number): string {
  if (total > 0) {
    return `${Math.min(100, Math.round((received / total) * 100))}%`;
  }
  return formatBytes(received);
}
