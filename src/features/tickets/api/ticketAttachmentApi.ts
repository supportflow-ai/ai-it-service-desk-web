import { apiClient } from '@/shared/api/apiClient';
import { uploadToPresignedUrl } from '@/shared/api/uploadClient';
import type { PresignedUploadOptions } from '@/shared/api/uploadClient';
import { resolveAttachmentContentType } from '../validation/attachmentRules';
import type { GenerateUploadUrlPayload, ConfirmAttachmentPayload } from '../model/ticket.types';
import { readAttachment, readAttachments, readDownloadUrlResult, readUploadUrlResult } from './ticketAttachmentContract';

export const ticketAttachmentApi = {
  async generateAttachmentUploadUrl(ticketId: string, payload: GenerateUploadUrlPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/attachments/upload-url`, payload);
    return readUploadUrlResult(response.data);
  },
  async getAttachmentDownloadUrl(ticketId: string, storageKey: string) {
    const response = await apiClient.get<unknown>(
      `/tickets/${encodeURIComponent(ticketId)}/attachments/download-url`,
      { params: { storageKey } },
    );
    return readDownloadUrlResult(response.data);
  },
  async confirmAttachmentUpload(ticketId: string, payload: ConfirmAttachmentPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/attachments/confirm`, payload);
    return readAttachment(response.data);
  },
  async getTicketAttachments(ticketId: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(ticketId)}/attachments`, { signal });
    return readAttachments(response.data);
  },
  async deleteTicketAttachment(ticketId: string, attachmentId: string) {
    await apiClient.delete(`/tickets/${encodeURIComponent(ticketId)}/attachments/${encodeURIComponent(attachmentId)}`);
  },
  async uploadFileToPresignedUrl(uploadUrl: string, file: File, options: Omit<PresignedUploadOptions, 'contentType'> = {}) {
    await uploadToPresignedUrl(uploadUrl, file, { ...options, contentType: resolveAttachmentContentType(file) });
  },
};
