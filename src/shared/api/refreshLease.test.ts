import { expect, it, vi } from 'vitest';
import { withRefreshLease } from './refreshLease';

it('stops waiting for IndexedDB and closes a late connection without refreshing', async () => {
  vi.useFakeTimers();
  const close = vi.fn();
  const request = { result: { close }, onsuccess: () => {} };
  vi.stubGlobal('indexedDB', { open: () => request });
  const task = vi.fn(async () => 1);
  try {
    const failure = expect(withRefreshLease(task)).rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(22000);
    await failure;
    request.onsuccess();
    await vi.advanceTimersByTimeAsync(1);
    expect(close).toHaveBeenCalledOnce();
    expect(task).not.toHaveBeenCalled();
  } finally { vi.useRealTimers(); vi.unstubAllGlobals(); }
});
