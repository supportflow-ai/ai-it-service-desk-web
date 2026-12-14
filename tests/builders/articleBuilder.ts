import type { ArticleDto } from '@/features/knowledge';
import { buildUser } from './userBuilder';

export function buildArticle(overrides: Partial<ArticleDto> = {}): ArticleDto {
  return {
    id: '40000000-0000-0000-0000-000000000001', title: 'Kết nối VPN khi làm việc từ xa',
    content: '## Bước 1\n\nMở ứng dụng VPN và đăng nhập bằng tài khoản công ty.', status: 0, authorId: buildUser().userId,
    version: 1, revision: 21, tags: ['vpn'], createdAt: '2026-11-04T08:00:00Z', updatedAt: '2026-11-04T09:00:00Z',
    publishedAt: null, archivedAt: null,
    ...overrides,
  };
}
