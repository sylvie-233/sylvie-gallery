import { describe, expect, it } from 'vitest';

import { parseDownloadFilename } from '@/utils/filename';

describe('parseDownloadFilename', () => {
  const fallback = 'album.zip';

  it('returns fallback for missing header', () => {
    expect(parseDownloadFilename(null, fallback)).toBe(fallback);
    expect(parseDownloadFilename('', fallback)).toBe(fallback);
    expect(parseDownloadFilename('attachment', fallback)).toBe(fallback);
  });

  it('prefers RFC 5987 UTF-8 filename', () => {
    const name = '2026.11.14 白裙与午后的窗 - 白露.zip';
    const header = `attachment; filename=album.zip; filename*=UTF-8''${encodeURIComponent(name)}`;
    expect(parseDownloadFilename(header, fallback)).toBe(name);
  });

  it('handles lowercase charset and plus signs', () => {
    const header = `attachment; filename*=utf-8''a%20b+c.zip`;
    expect(parseDownloadFilename(header, fallback)).toBe('a b+c.zip');
  });

  it('falls back to plain filename', () => {
    expect(parseDownloadFilename('attachment; filename="report.zip"', fallback)).toBe('report.zip');
    expect(parseDownloadFilename('attachment; filename=plain.zip', fallback)).toBe('plain.zip');
  });

  it('falls back when UTF-8 value is malformed', () => {
    const header = `attachment; filename*=UTF-8''%E0%A4%A; filename="ok.zip"`;
    expect(parseDownloadFilename(header, fallback)).toBe('ok.zip');
  });
});
