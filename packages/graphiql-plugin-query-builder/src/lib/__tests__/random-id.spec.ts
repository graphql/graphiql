import { afterEach, describe, expect, it, vi } from 'vitest';
import { randomId } from '../random-id';

describe('randomId', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses crypto.randomUUID when it is available', () => {
    vi.stubGlobal('crypto', { randomUUID: () => 'native-uuid' });

    expect(randomId()).toBe('native-uuid');
  });

  it('falls back when crypto.randomUUID is unavailable (non-secure context)', () => {
    vi.stubGlobal('crypto', {});

    const ids = new Set(Array.from({ length: 1000 }, () => randomId()));

    expect(ids.size).toBe(1000);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
    }
  });

  it('falls back when crypto is missing', () => {
    vi.stubGlobal('crypto', null);

    expect(randomId()).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
  });
});
