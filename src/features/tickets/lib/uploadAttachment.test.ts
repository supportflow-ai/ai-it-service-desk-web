import { afterEach, expect, it, vi } from 'vitest';
import { ticketAttachmentApi } from '../api/ticketAttachmentApi';
import { uploadAttachment, confirmUploadedAttachment } from './uploadAttachment';

afterEach(() => vi.restoreAllMocks());

const file = new File(['log'], 'sample.txt', { type: 'text/plain' });
const grant = { uploadUrl: 'https://storage.example.invalid/file', storageKey: 'pending/file', expirySeconds: 60 };

it('stops before sending bytes if the session changes after presigning', async () => {
  vi.spyOn(ticketAttachmentApi, 'generateAttachmentUploadUrl').mockResolvedValue(grant);
  const send = vi.spyOn(ticketAttachmentApi, 'uploadFileToPresignedUrl').mockResolvedValue();
  await expect(uploadAttachment('ticket', file, { checkpoint: () => { throw new Error('changed'); } })).rejects.toThrow('changed');
  expect(send).not.toHaveBeenCalled();
});

it('retains the storage key for a retry without uploading the file twice', async () => {
  vi.spyOn(ticketAttachmentApi, 'generateAttachmentUploadUrl').mockResolvedValue(grant);
  const send = vi.spyOn(ticketAttachmentApi, 'uploadFileToPresignedUrl').mockResolvedValue();
  const confirm = vi.spyOn(ticketAttachmentApi, 'confirmAttachmentUpload').mockRejectedValue(new Error('offline'));
  const metadata = { fileName: file.name, contentType: file.type, fileSizeBytes: file.size };
  const uploaded = { storageKey: grant.storageKey, metadata };
  const onUploaded = vi.fn();
  await expect(uploadAttachment('ticket', file, { onUploaded })).rejects.toThrow('offline');
  expect(onUploaded).toHaveBeenCalledWith(uploaded);
  await expect(confirmUploadedAttachment('ticket', uploaded)).rejects.toThrow('offline');
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(confirm).toHaveBeenLastCalledWith('ticket', { ...metadata, storageKey: grant.storageKey });
  expect(send).toHaveBeenCalledTimes(1);
});
