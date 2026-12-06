import { renderHook } from '@testing-library/react';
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
