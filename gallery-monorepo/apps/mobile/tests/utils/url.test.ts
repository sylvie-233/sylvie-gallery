import { describe, expect, it } from 'vitest';

import { normalizeBaseUrl } from '@/utils/url';

describe('normalizeBaseUrl', () => {
  const fallback = 'http://fallback.local:3100';

  it('trims whitespace and trailing slashes', () => {
    expect(normalizeBaseUrl('  http://172.16.1.2:3100/  ', fallback)).toBe('http://172.16.1.2:3100');
    expect(normalizeBaseUrl('http://host:3000///', fallback)).toBe('http://host:3000');
  });

  it('prepends http scheme when missing', () => {
    expect(normalizeBaseUrl('172.16.1.2:3100', fallback)).toBe('http://172.16.1.2:3100');
    expect(normalizeBaseUrl('192.168.1.8', fallback)).toBe('http://192.168.1.8');
  });

  it('keeps https and strips a trailing /api', () => {
    expect(normalizeBaseUrl('https://api.example.com/api', fallback)).toBe('https://api.example.com');
    expect(normalizeBaseUrl('https://api.example.com/api/', fallback)).toBe('https://api.example.com');
    expect(normalizeBaseUrl('https://api.example.com', fallback)).toBe('https://api.example.com');
  });

  it('returns fallback for empty input', () => {
    expect(normalizeBaseUrl('', fallback)).toBe(fallback);
    expect(normalizeBaseUrl('   ', fallback)).toBe(fallback);
  });
});
