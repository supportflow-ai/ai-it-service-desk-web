import { renderHook, waitFor } from '@testing-library/react';
import { expect, it } from 'vitest';
import { createTestWrapper } from '../../../../tests/render';
import { useRequesterDraftTriage } from './useRequesterDraftTriage';

it.each([
  ['thiếu mô tả', 'Không kết nối được VPN', '   '],
  ['thiếu tiêu đề', '   ', 'Không kết nối được VPN'],
  ['tiêu đề vượt giới hạn', 'a'.repeat(201), 'Không kết nối được VPN'],
  ['mô tả vượt giới hạn', 'Không kết nối được VPN', 'a'.repeat(10_001)],
])('giữ truy vấn ở trạng thái idle khi %s', (_reason, title, description) => {
  const { Wrapper } = createTestWrapper();
  const { result } = renderHook(() => useRequesterDraftTriage({ title, description }), { wrapper: Wrapper });

  expect(result.current.fetchStatus).toBe('idle');
});

it('scopes draft keys to the session, omits raw text and releases inactive entries', async () => {
  const { Wrapper, queryClient } = createTestWrapper();
  const hook = renderHook((sessionVersion: number) => useRequesterDraftTriage({
    title: 'private title', description: 'confidential description', enabled: false, sessionVersion,
  }), { wrapper: Wrapper, initialProps: 1 });
  const keys = () => queryClient.getQueryCache().getAll().map(q => q.queryKey).filter(k => k[1] === 'draft');
  const first = keys()[0];
  expect(first?.[2]).toBe(1);
  expect(JSON.stringify(first)).not.toMatch(/private|confidential/);
  hook.rerender(2);
  await waitFor(() => expect(keys().map(key => key[2])).toEqual([2]));
  hook.unmount();
  await waitFor(() => expect(keys()).toHaveLength(0));
});
