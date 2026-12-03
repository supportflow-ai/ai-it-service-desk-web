import { apiClient } from '@/shared/api/apiClient';
import { uploadToPresignedUrl } from '@/shared/api/uploadClient';
import type { PresignedUploadOptions } from '@/shared/api/uploadClient';
import { resolveAttachmentContentType } from '../validation/attachmentRules';
import type {
  AddCommentPayload,
  AddInternalNotePayload,
  AgentQueueFilters,
  ConfirmAttachmentPayload,
  CreateTicketPayload,
  GenerateUploadUrlPayload,
  PendingTicketStatus,
  AddTeamMemberPayload,
  CreateSupportTeamPayload,
  TransferTicketTeamPayload,
  UpdateSupportTeamPayload,
  UpdateTicketPayload,
} from '../model/ticket.types';
import {
  readAgentDirectory,
  readAttachment,
  readAttachments,
  readDownloadUrlResult,
  readSupportTeam,
  readSupportTeamMember,
  readSupportTeams,
  readTicket,
  readTicketPage,
  readTimeline,
  readTimelineItem,
  readUploadUrlResult,
} from './ticketContract';

function agentQueueParams({ scope, status, category, priority, slaStatus, sortByPriority, page, pageSize }: AgentQueueFilters) {
  return {
    page,
    pageSize,
    ...(scope === 'all' ? {} : { scope }),
    ...(status === null ? {} : { status }),
    ...(category === null ? {} : { category }),
    ...(priority === null ? {} : { priority }),
    ...(slaStatus === null ? {} : { slaStatus }),
    ...(sortByPriority ? { sortByPriority: true } : {}),
  };
}

/** Only endpoints implemented at the pinned backend baseline are callable. */
export const ticketApi = {
  async getMyTickets(page = 1, pageSize = 10, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/tickets/me', { params: { page, pageSize }, signal });
    return readTicketPage(response.data);
  },
  async getAgentQueue(filters: AgentQueueFilters, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/tickets/queue', { params: agentQueueParams(filters), signal });
    return readTicketPage(response.data);
  },
  /** Staff only (403 for a requester): the agents a ticket can be assigned to. */
  async getAgentDirectory(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/users', { params: { role: 'Agent' }, signal });
    return readAgentDirectory(response.data);
  },
  /** Staff only: the Admins, who can take a ticket too (claim) and so may be the name behind an assignee. */
  async getAdminDirectory(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/users', { params: { role: 'Admin' }, signal });
    return readAgentDirectory(response.data);
  },
  /** Staff only (403 otherwise): the active support teams a ticket can be transferred to. */
  async getSupportTeams(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/support-teams', { signal });
    return readSupportTeams(response.data);
  },
  /** Staff only: one team by id, including a deactivated one that the list leaves out. */
  async getSupportTeam(teamId: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/support-teams/${encodeURIComponent(teamId)}`, { signal });
    return readSupportTeam(response.data);
  },
  /** Admin only. The code cannot be changed later; a code already in use gives 409. */
  async createSupportTeam(payload: CreateSupportTeamPayload) {
    const response = await apiClient.post<unknown>('/support-teams', payload);
    return readSupportTeam(response.data);
  },
  /** Admin only: the name and whether the team is active. */
  async updateSupportTeam(teamId: string, payload: UpdateSupportTeamPayload) {
    const response = await apiClient.put<unknown>(`/support-teams/${encodeURIComponent(teamId)}`, payload);
    return readSupportTeam(response.data);
  },
  /** Admin or the team's lead. The user must be an Agent or Admin and not yet a member (409). */
  async addTeamMember(teamId: string, payload: AddTeamMemberPayload) {
    const response = await apiClient.post<unknown>(`/support-teams/${encodeURIComponent(teamId)}/members`, payload);
    return readSupportTeamMember(response.data);
  },
  async removeTeamMember(teamId: string, userId: string) {
    await apiClient.delete(`/support-teams/${encodeURIComponent(teamId)}/members/${encodeURIComponent(userId)}`);
  },
  async getTicketById(id: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(id)}`, { signal });
    return readTicket(response.data);
  },
  /** The same key with the same content returns the ticket already created instead of a duplicate. */
  async createTicket(payload: CreateTicketPayload, idempotencyKey: string) {
    const response = await apiClient.post<unknown>('/tickets', payload, { headers: { 'Idempotency-Key': idempotencyKey } });
    return readTicket(response.data);
  },
  /** Owner or Admin, only while Submitted. Sends the revision on screen; outdated → 409. */
  async updateTicket(ticketId: string, payload: UpdateTicketPayload, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/update`, { ...payload, expectedRevision });
    return readTicket(response.data);
  },
  // State commands carry the revision the user acted on; the server answers 409 if it is outdated.
  async assignTicket(ticketId: string, agentId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/assign`, { agentId, expectedRevision });
    return readTicket(response.data);
  },
  async unassignTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/unassign`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  /** Transfer ticket to another support team with mandatory reason and concurrency revision (ADR-016). */
  async transferTeam(ticketId: string, payload: TransferTicketTeamPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/transfer`, payload);
    return readTicket(response.data);
  },
  async claimTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/claim`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async resolveTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/resolve`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  /** InProgress to PendingUser or PendingExternal; the status and revision go in the body. */
  async pendTicket(ticketId: string, status: PendingTicketStatus, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/pending`, { status, expectedRevision });
    return readTicket(response.data);
  },
  /** PendingUser or PendingExternal back to InProgress; the revision is a query parameter. */
  async resumeTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/resume`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async closeTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/close`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async reopenTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/reopen`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async cancelTicket(ticketId: string, expectedRevision: number) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(ticketId)}/cancel`, undefined, { params: { expectedRevision } });
    return readTicket(response.data);
  },
  async getTicketTimeline(ticketId: string, signal?: AbortSignal) {
    const response = await apiClient.get<unknown>(`/tickets/${encodeURIComponent(ticketId)}/timeline`, { signal });
    return readTimeline(response.data);
  },
  async addComment(payload: AddCommentPayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(payload.ticketId)}/comments`, {
      content: payload.content,
    });
    return readTimelineItem(response.data);
  },
  async addInternalNote(payload: AddInternalNotePayload) {
    const response = await apiClient.post<unknown>(`/tickets/${encodeURIComponent(payload.ticketId)}/internal-notes`, {
      content: payload.content,
    });
    return readTimelineItem(response.data);
  },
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
  async uploadFileToPresignedUrl(uploadUrl: string, file: File, options: Omit<PresignedUploadOptions, 'contentType'> = {}) {
    await uploadToPresignedUrl(uploadUrl, file, { ...options, contentType: resolveAttachmentContentType(file) });
  },
};
