import { buildUser } from './builders/userBuilder';
import { buildTicket } from './builders/ticketBuilder';
import { buildArticle } from './builders/articleBuilder';

export const user = buildUser();
export const ticketA = buildTicket();
/** GET /api/users?role=Agent: id and name only, never an email. */
export const namedAgent = { userId: '00000000-0000-0000-0000-000000000005', fullName: 'Trần Thị Bình' };
export const agentDirectory = [namedAgent, { userId: '00000000-0000-0000-0000-000000000006', fullName: null }];
export const ticketB = buildTicket({ id: '10000000-0000-0000-0000-000000000002', ticketNumber: 'IT-2026-0002', title: 'Ticket B' });
export const timelineItemA = {
  id: '20000000-0000-0000-0000-000000000001',
  ticketId: ticketA.id,
  authorId: user.userId,
  authorName: 'Nguyễn Văn An',
  authorRole: 'Requester',
  content: 'Nội dung phản hồi mẫu.',
  isInternal: false,
  createdAt: '2026-10-20T10:00:00Z',
};
/** ArticleDto at backend dev 1506a5b: the test user's draft and another author's articles. */
export const ownDraft = buildArticle();
export const othersPublished = {
  ...ownDraft, id: '40000000-0000-0000-0000-000000000002', title: 'Đổi mật khẩu email', status: 1,
  authorId: namedAgent.userId, tags: ['mail', 'password'], publishedAt: '2026-11-03T08:00:00Z',
};
export const othersDraft = { ...ownDraft, id: '40000000-0000-0000-0000-000000000003', title: 'Nháp của tác giả khác', authorId: namedAgent.userId, tags: [] };
export function articlePage(items: object[], totalCount = items.length) {
  return { items, page: 1, pageSize: 10, totalCount, totalPages: Math.ceil(totalCount / 10) };
}
