import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyToClipboard } from './copyToClipboard.ts';

describe('copyToClipboard', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns true when clipboard.writeText succeeds', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    const ok = await copyToClipboard('U74999MH2020PTC123456');
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('U74999MH2020PTC123456');
  });

  it('returns false when clipboard.writeText rejects', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('Permission denied'));
    vi.stubGlobal('navigator', { clipboard: { writeText } });

    const ok = await copyToClipboard('U74999MH2020PTC123456');
    expect(ok).toBe(false);
  });

  it('returns false when clipboard API is unavailable', async () => {
    vi.stubGlobal('navigator', {});

    const ok = await copyToClipboard('U74999MH2020PTC123456');
    expect(ok).toBe(false);
  });
});
