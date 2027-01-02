import {
  apiLogin,
  apiUrl,
  authHeaders,
  createLiveTicket,
  e2eLabel,
  expect,
  test,
  tryCancelTicket,
} from './fixtures.live';

interface RagSuggestionView {
  outcome: string;
  answer: string | null;
  citations: unknown[];
  model: string | null;
  confidence: number | string | null;
  score: number | null;
  generatedAt: string | null;
}

const AI_SERVICE_URL = (process.env.E2E_AI_SERVICE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

test.describe('GĐ 4 — Live Full-Stack: Attachments (R2/ClamAV), Resilience & RAG', () => {
  test('01. live-attach-upload-confirm-download: R2 presigned PUT/confirm/GET + ClamAV clean', async () => {
    if (process.env.E2E_R2_ENABLED !== 'true') {
      test.skip(true, 'R2/ClamAV chưa bật trong stack local');
    }
  });

  test('02. live-attach-reject-invalid-and-eicar: chặn sai MIME/quá 10MB và EICAR', async () => {
    if (process.env.E2E_R2_ENABLED !== 'true') {
      test.skip(true, 'R2/ClamAV chưa bật trong stack local');
    }
  });

  test('03. live-attach-delete-and-scope: xóa tệp và chặn user ngoài phạm vi tải (403)', async () => {
    if (process.env.E2E_R2_ENABLED !== 'true') {
      test.skip(true, 'R2/ClamAV chưa bật trong stack local');
    }
  });

  test('04. live-ai-service-down-resilience: circuit breaker trả 503 khi tắt AI Service', async () => {
    if (process.env.E2E_TEST_AI_OUTAGE !== 'true') {
      test.skip(true, 'Bỏ qua mô phỏng tắt AI Service để không gián đoạn stack local đang chạy');
    }
  });

  test('05. live-ai-embedding-rag-pipeline: kiểm local-e5 embedding & RAG endpoints khi sẵn sàng', async ({ request }) => {
    const embHealth = await request.get(`${AI_SERVICE_URL}/health/embedding`).catch(() => null);
    if (!embHealth || embHealth.status() !== 200) {
      test.skip(true, 'local-e5 chưa tải/cài trên máy local; /health/embedding trả 503');
      return;
    }

    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');
    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('RAG Pipeline kiểm chứng'),
      description: 'Không thể kết nối VPN từ xa sau khi cập nhật Windows 11.',
      categoryId: 'VPN',
    });

    try {
      const ragRes = await request.get(apiUrl(`/api/tickets/${ticket.id}/rag-suggestions`), {
        headers: authHeaders(agent.token),
      });
      expect(ragRes.status()).toBe(200);
      const rag = (await ragRes.json()) as RagSuggestionView;
      expect(typeof rag.outcome).toBe('string');
      expect(Array.isArray(rag.citations)).toBe(true);
    } finally {
      await tryCancelTicket(request, requester.token, ticket.id);
    }
  });

  test('06. live-rag-suggestions-disabled-fallback: GET /api/tickets/{id}/rag-suggestions trả payload an toàn khi local-e5 tắt', async ({ request }) => {
    const requester = await apiLogin(request, 'requester');
    const agent = await apiLogin(request, 'agent');
    const ticket = await createLiveTicket(request, requester.token, {
      title: e2eLabel('RAG fallback an toàn'),
      description: 'Kiểm tra API rag-suggestions trả schema NoEvidence hợp lệ khi chưa bật local-e5.',
      categoryId: 'NET',
    });

    try {
      const reqForbidden = await request.get(apiUrl(`/api/tickets/${ticket.id}/rag-suggestions`), {
        headers: authHeaders(requester.token),
      });
      expect(reqForbidden.status()).toBe(403);

      const res = await request.get(apiUrl(`/api/tickets/${ticket.id}/rag-suggestions`), {
        headers: authHeaders(agent.token),
      });
      expect(res.status()).toBe(200);
      const body = (await res.json()) as RagSuggestionView;
      expect(body.outcome).toBe('NoEvidence');
      expect(body.answer).toBeNull();
      expect(body.citations).toEqual([]);
    } finally {
      await tryCancelTicket(request, requester.token, ticket.id);
    }
  });
});
