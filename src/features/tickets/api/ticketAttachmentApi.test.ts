import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../tests/mocks/server';
import { ticketA } from '../../../../tests/fixtures';
import { ticketAttachmentApi } from './ticketAttachmentApi';

it('accepts both presigned upload shapes and rejects malformed policy fields', async () => {
  const presign = { uploadUrl: 'https://storage.example.com/servicedesk', storageKey: `uploads/pending/${ticketA.id}/1`, expirySeconds: 3600 };
  let formData: unknown;
  server.use(http.post(`http://localhost/api/tickets/${ticketA.id}/attachments/upload-url`, () => HttpResponse.json({ ...presign, formData })));
  const payload = { fileName: 'log.txt', fileSizeBytes: 5, contentType: 'text/plain' };

  expect(await ticketAttachmentApi.generateAttachmentUploadUrl(ticketA.id, payload)).toEqual(presign);
  formData = null;
  expect((await ticketAttachmentApi.generateAttachmentUploadUrl(ticketA.id, payload)).formData).toBeNull();
  formData = { key: presign.storageKey, policy: 'signed' };
  expect((await ticketAttachmentApi.generateAttachmentUploadUrl(ticketA.id, payload)).formData).toEqual(formData);
  formData = { key: presign.storageKey, size: 5 };
  await expect(ticketAttachmentApi.generateAttachmentUploadUrl(ticketA.id, payload)).rejects.toMatchObject({ kind: 'invalid-response' });
});
it('confirms an upload with its metadata and reads the stored attachment list', async () => {
  const attachment = {
    id: '30000000-0000-0000-0000-000000000001', ticketId: ticketA.id, fileName: 'log.txt', fileSizeBytes: 5,
    contentType: 'text/plain', storageKey: `tickets/${ticketA.id}/attachments/1`, uploadedBy: 'user-guid', createdAt: '2026-11-03T08:00:00Z',
  };
  const confirmed: unknown[] = [];
  server.use(
    http.post(`http://localhost/api/tickets/${ticketA.id}/attachments/confirm`, async ({ request }) => {
      confirmed.push(await request.json());
      return HttpResponse.json(attachment, { status: 201 });
    }),
    http.get(`http://localhost/api/tickets/${ticketA.id}/attachments`, () => HttpResponse.json([attachment, { ...attachment, storageKey: 7 }])),
  );
  const payload = { fileName: 'log.txt', fileSizeBytes: 5, contentType: 'text/plain', storageKey: `uploads/pending/${ticketA.id}/1` };
  expect(await ticketAttachmentApi.confirmAttachmentUpload(ticketA.id, payload)).toEqual(attachment);
  expect(confirmed).toEqual([payload]);
  await expect(ticketAttachmentApi.getTicketAttachments(ticketA.id)).rejects.toMatchObject({ kind: 'invalid-response' });
});
