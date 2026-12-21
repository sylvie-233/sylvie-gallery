import { describe, expect, it } from 'vitest';

import {
  buildPageItems,
  chunkRows,
  fileExtension,
  firstParam,
  formatBytes,
  formatPackageSize,
  imageMimeType,
  sanitizeFileName,
  tagFontLevel,
} from '@/utils/format';

describe('buildPageItems', () => {
  it('returns empty array for zero pages', () => {
    expect(buildPageItems(1, 0)).toEqual([]);
  });

  it('lists every page when total pages is small', () => {
    expect(buildPageItems(1, 1)).toEqual([1]);
    expect(buildPageItems(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('collapses middle pages around the first page', () => {
    expect(buildPageItems(1, 10)).toEqual([1, 2, 3, 4, 'ellipsis', 10]);
    expect(buildPageItems(2, 10)).toEqual([1, 2, 3, 4, 'ellipsis', 10]);
  });

  it('keeps current page neighbours in the middle', () => {
    expect(buildPageItems(5, 10)).toEqual([1, 'ellipsis', 4, 5, 6, 'ellipsis', 10]);
  });

  it('collapses around the last page', () => {
    expect(buildPageItems(10, 10)).toEqual([1, 'ellipsis', 7, 8, 9, 10]);
    expect(buildPageItems(9, 10)).toEqual([1, 'ellipsis', 7, 8, 9, 10]);
  });

  it('clamps out-of-range current page', () => {
    expect(buildPageItems(99, 10)).toEqual(buildPageItems(10, 10));
    expect(buildPageItems(-2, 10)).toEqual(buildPageItems(1, 10));
  });
});

describe('tagFontLevel', () => {
  it('maps counts into five levels', () => {
    expect(tagFontLevel(100, 100)).toBe(5);
    expect(tagFontLevel(80, 100)).toBe(4);
    expect(tagFontLevel(50, 100)).toBe(3);
    expect(tagFontLevel(30, 100)).toBe(2);
    expect(tagFontLevel(1, 100)).toBe(1);
    expect(tagFontLevel(0, 100)).toBe(1);
  });

  it('never divides by zero', () => {
    expect(tagFontLevel(5, 0)).toBe(5);
    expect(tagFontLevel(0, 0)).toBe(1);
  });
});

describe('size and filename helpers', () => {
  it('formats package sizes in MB', () => {
    expect(formatPackageSize(300)).toBe('300 MB');
    expect(formatPackageSize(397.37)).toBe('397.37 MB');
    expect(formatPackageSize(12.5)).toBe('12.5 MB');
    expect(formatPackageSize(12.75)).toBe('12.75 MB');
    expect(formatPackageSize(null)).toBe('0 MB');
  });

  it('formats byte counts', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1024)).toBe('1.0 KB');
    expect(formatBytes(1536)).toBe('1.5 KB');
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB');
  });

  it('extracts lowercase extensions ignoring query strings', () => {
    expect(fileExtension('https://img.test/a/B.JPG?x=1#h')).toBe('jpg');
    expect(fileExtension('archive.tar.gz')).toBe('gz');
    expect(fileExtension('noext')).toBe('');
  });

  it('infers image mime types', () => {
    expect(imageMimeType('a.png')).toBe('image/png');
    expect(imageMimeType('a.webp')).toBe('image/webp');
    expect(imageMimeType('a.gif')).toBe('image/gif');
    expect(imageMimeType('a.jpg')).toBe('image/jpeg');
    expect(imageMimeType('a')).toBe('image/jpeg');
  });

  it('sanitizes filenames and falls back when empty', () => {
    expect(sanitizeFileName('a/b.zip')).toBe('a_b.zip');
    expect(sanitizeFileName('  ')).toBe('sylvie-file');
    expect(sanitizeFileName(`bad\n:*?"<>|`)).toBe('bad________');
  });
});

describe('route param and grid helpers', () => {
  it('normalizes route params', () => {
    expect(firstParam(undefined)).toBe('');
    expect(firstParam('abc')).toBe('abc');
    expect(firstParam(['first', 'second'])).toBe('first');
    expect(firstParam([])).toBe('');
  });

  it('chunks items into rows', () => {
    expect(chunkRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkRows([1, 2, 3], 3)).toEqual([[1, 2, 3]]);
    expect(chunkRows([], 2)).toEqual([]);
    expect(chunkRows([1, 2], 0)).toEqual([[1], [2]]);
  });
});
