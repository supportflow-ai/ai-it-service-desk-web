import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import { TicketCategory, TicketPriority, TicketStatus } from '../model/ticket.types';
import type {
  AgentDirectoryEntry,
  DownloadUrlResult,
  PagedTicketResult,
  SlaClockDto,
  SlaSummaryDto,
  SupportTeamDto,
  SupportTeamMemberDto,
  TicketAllowedActions,
  TicketAttachmentDto,
  TicketDto,
  TimelineItemDto,
  UploadUrlResult,
} from '../model/ticket.types';

const isNullableNumber = (value: unknown) => value === undefined || value === null || (typeof value === 'number' && Number.isFinite(value));

function isSlaClock(value: unknown): value is SlaClockDto {
  return isRecord(value)
    && isNullableNumber(value.targetMinutes) && isNullableNumber(value.elapsedMinutes) && isNullableNumber(value.remainingMinutes)
    && (value.deadline === undefined || value.deadline === null || typeof value.deadline === 'string')
    && typeof value.isBreached === 'boolean'
    && typeof value.state === 'string';
}

function isSla(value: unknown): value is SlaSummaryDto {
  return isRecord(value)
    && typeof value.isApplicable === 'boolean'
    && typeof value.evaluatedAt === 'string'
    && typeof value.overallStatus === 'string'
    && (value.firstResponse === undefined || value.firstResponse === null || isSlaClock(value.firstResponse))
    && (value.resolution === undefined || value.resolution === null || isSlaClock(value.resolution));
}

const allowedActionKeys = ['claim', 'resolve', 'pend', 'resume', 'assign', 'unassign', 'transfer', 'update', 'reopen', 'close', 'cancel'] as const;

/** A flag the backend leaves out reads as false, so only a wrong type is rejected. */
function isAllowedActions(value: unknown): value is TicketAllowedActions {
  return isRecord(value) && allowedActionKeys.every((key) => value[key] === undefined || typeof value[key] === 'boolean');
}

function isTicket(value: unknown): value is TicketDto {
  return isRecord(value) && typeof value.id === 'string' && typeof value.ticketNumber === 'string'
    && typeof value.title === 'string' && typeof value.description === 'string'
    && typeof value.createdAt === 'string'
    && Object.values(TicketCategory).some((category) => category === value.categoryId)
    && Object.values(TicketStatus).some((status) => typeof status === 'number' && status === value.status)
    && (value.requesterDepartmentId === undefined || value.requesterDepartmentId === null || typeof value.requesterDepartmentId === 'string')
    && (value.supportTeamId === undefined || value.supportTeamId === null || typeof value.supportTeamId === 'string')
    && typeof value.requesterId === 'string'
    && (value.assignedToId === null || typeof value.assignedToId === 'string')
    && typeof value.revision === 'number' && Number.isInteger(value.revision) && value.revision >= 0
    && (value.priority === undefined || value.priority === null
      || Object.values(TicketPriority).some((priority) => priority === value.priority))
    && (value.sla === undefined || value.sla === null || isSla(value.sla))
    && (value.allowedActions === undefined || value.allowedActions === null || isAllowedActions(value.allowedActions));
}

/** Optional clock numbers and dates arrive as undefined when the backend omits null properties; the model keeps them null. */
function normalizeClock(clock: SlaClockDto | null | undefined): SlaClockDto | undefined {
  if (!clock) return undefined;
  return {
    targetMinutes: clock.targetMinutes ?? null,
    elapsedMinutes: clock.elapsedMinutes ?? null,
    remainingMinutes: clock.remainingMinutes ?? null,
    deadline: clock.deadline ?? null,
    isBreached: clock.isBreached,
    state: clock.state,
  };
}

function normalizeAllowedActions(actions: TicketAllowedActions): TicketAllowedActions {
  return {
    claim: actions.claim === true,
    resolve: actions.resolve === true,
    pend: actions.pend === true,
    resume: actions.resume === true,
    assign: actions.assign === true,
    unassign: actions.unassign === true,
    transfer: actions.transfer === true,
    update: actions.update === true,
    reopen: actions.reopen === true,
    close: actions.close === true,
    cancel: actions.cancel === true,
  };
}

/**
 * Keeps `sla` undefined when the backend sent none, so "no data" and "not applicable" stay different.
 * Likewise `allowedActions` stays undefined when absent (lists never carry it), so the UI offers nothing.
 * A null on the wire means the same as absent.
 */
function normalizeTicket(ticket: TicketDto): TicketDto {
  const { sla, allowedActions, ...rest } = ticket;
  const normalized: TicketDto = { ...rest };
  if (sla) {
    const { isApplicable, evaluatedAt, overallStatus, firstResponse, resolution } = sla;
    normalized.sla = { isApplicable, evaluatedAt, overallStatus, firstResponse: normalizeClock(firstResponse), resolution: normalizeClock(resolution) };
  }
  if (allowedActions) normalized.allowedActions = normalizeAllowedActions(allowedActions);
  return normalized;
}

export function readTicket(value: unknown): TicketDto {
  if (!isTicket(value)) throw new AppError('Phản hồi ticket không hợp lệ.', 'invalid-response');
  return normalizeTicket(value);
}

export function readTicketPage(value: unknown): PagedTicketResult {
  if (!isRecord(value) || !Array.isArray(value.items) || !value.items.every(isTicket)
    || typeof value.page !== 'number' || !Number.isInteger(value.page) || value.page < 1
    || typeof value.pageSize !== 'number' || !Number.isInteger(value.pageSize) || value.pageSize < 1
    || typeof value.totalCount !== 'number' || !Number.isInteger(value.totalCount) || value.totalCount < 0) {
    throw new AppError('Phản hồi danh sách ticket không hợp lệ.', 'invalid-response');
  }
  return { items: value.items.map(normalizeTicket), page: value.page, pageSize: value.pageSize, totalCount: value.totalCount };
}

function isTimelineItem(value: unknown): value is TimelineItemDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.ticketId === 'string'
    && typeof value.authorId === 'string'
    && typeof value.authorName === 'string'
    && typeof value.authorRole === 'string'
    && typeof value.content === 'string'
    && typeof value.isInternal === 'boolean'
    && typeof value.createdAt === 'string';
}

export function readTimelineItem(value: unknown): TimelineItemDto {
  if (!isTimelineItem(value)) throw new AppError('Phản hồi timeline không hợp lệ.', 'invalid-response');
  return value;
}

export function readTimeline(value: unknown): TimelineItemDto[] {
  if (!Array.isArray(value) || !value.every(isTimelineItem)) {
    throw new AppError('Phản hồi danh sách timeline không hợp lệ.', 'invalid-response');
  }
  return value;
}

// Presigned URLs are navigated to or written to directly, so only absolute http(s) URLs are accepted.
function isHttpUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const protocol = new URL(value).protocol;
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

function isUploadUrlResult(value: unknown): value is UploadUrlResult {
  return isRecord(value)
    && isHttpUrl(value.uploadUrl)
    && typeof value.storageKey === 'string' && value.storageKey.length > 0
    && typeof value.expirySeconds === 'number'
    && (value.formData === undefined || value.formData === null
      || (isRecord(value.formData) && Object.values(value.formData).every((field) => typeof field === 'string')))
    && (value.requiredHeaders === undefined || value.requiredHeaders === null
      || (isRecord(value.requiredHeaders) && Object.values(value.requiredHeaders).every((field) => typeof field === 'string')));
}

export function readUploadUrlResult(value: unknown): UploadUrlResult {
  if (!isUploadUrlResult(value)) throw new AppError('Phản hồi upload URL không hợp lệ.', 'invalid-response');
  return value;
}

function isAttachment(value: unknown): value is TicketAttachmentDto {
  return isRecord(value)
    && typeof value.id === 'string'
    && typeof value.ticketId === 'string'
    && typeof value.fileName === 'string'
    && typeof value.fileSizeBytes === 'number'
    && typeof value.contentType === 'string'
    && typeof value.storageKey === 'string' && value.storageKey.length > 0
    && typeof value.uploadedBy === 'string'
    && typeof value.createdAt === 'string';
}

export function readAttachment(value: unknown): TicketAttachmentDto {
  if (!isAttachment(value)) throw new AppError('Phản hồi tệp đính kèm không hợp lệ.', 'invalid-response');
  return value;
}

export function readAttachments(value: unknown): TicketAttachmentDto[] {
  if (!Array.isArray(value) || !value.every(isAttachment)) {
    throw new AppError('Phản hồi danh sách tệp đính kèm không hợp lệ.', 'invalid-response');
  }
  return value;
}

function isDownloadUrlResult(value: unknown): value is DownloadUrlResult {
  return isRecord(value) && isHttpUrl(value.downloadUrl);
}

export function readDownloadUrlResult(value: unknown): DownloadUrlResult {
  if (!isDownloadUrlResult(value)) throw new AppError('Phản hồi download URL không hợp lệ.', 'invalid-response');
  return value;
}

// No email is sent, so the name is the only thing a person can be recognized by.
function isAgentDirectoryEntry(value: unknown): value is AgentDirectoryEntry {
  return isRecord(value)
    && typeof value.userId === 'string' && value.userId.length > 0
    && (value.fullName === undefined || value.fullName === null || typeof value.fullName === 'string');
}

export function readAgentDirectory(value: unknown): AgentDirectoryEntry[] {
  if (!Array.isArray(value) || !value.every(isAgentDirectoryEntry)) {
    throw new AppError('Phản hồi danh sách kỹ thuật viên không hợp lệ.', 'invalid-response');
  }
  return value.map(({ userId, fullName }) => ({ userId, fullName: fullName?.trim() || null }));
}

type RawSupportTeamMember = Omit<SupportTeamMemberDto, 'displayName'> & { displayName?: string | null };
type RawSupportTeam = Omit<SupportTeamDto, 'code' | 'members'> & { code?: string | null; members?: RawSupportTeamMember[] | null };

function isSupportTeamMember(value: unknown): value is RawSupportTeamMember {
  return isRecord(value)
    && typeof value.userId === 'string' && value.userId.length > 0
    && (value.displayName === undefined || value.displayName === null || typeof value.displayName === 'string')
    && typeof value.isLead === 'boolean';
}

function isSupportTeam(value: unknown): value is RawSupportTeam {
  return isRecord(value)
    && typeof value.id === 'string' && value.id.length > 0
    && typeof value.name === 'string'
    && (value.code === undefined || value.code === null || typeof value.code === 'string')
    && typeof value.isTriageQueue === 'boolean'
    && typeof value.isActive === 'boolean'
    && (value.members === undefined || value.members === null || (Array.isArray(value.members) && value.members.every(isSupportTeamMember)));
}

function normalizeMember({ userId, displayName, isLead }: RawSupportTeamMember): SupportTeamMemberDto {
  return { userId, displayName: displayName?.trim() || null, isLead };
}

/** A missing code reads as empty and missing members as none. */
function normalizeSupportTeam({ id, code, name, isTriageQueue, isActive, members }: RawSupportTeam): SupportTeamDto {
  return { id, code: code ?? '', name, isTriageQueue, isActive, members: (members ?? []).map(normalizeMember) };
}

/** GET /support-teams: the active teams with their members. */
export function readSupportTeams(value: unknown): SupportTeamDto[] {
  if (!Array.isArray(value) || !value.every(isSupportTeam)) {
    throw new AppError('Phản hồi danh sách đội hỗ trợ không hợp lệ.', 'invalid-response');
  }
  return value.map(normalizeSupportTeam);
}

/** POST and PUT /support-teams answer with the team. */
export function readSupportTeam(value: unknown): SupportTeamDto {
  if (!isSupportTeam(value)) throw new AppError('Phản hồi đội hỗ trợ không hợp lệ.', 'invalid-response');
  return normalizeSupportTeam(value);
}

export function readSupportTeamMember(value: unknown): SupportTeamMemberDto {
  if (!isSupportTeamMember(value)) throw new AppError('Phản hồi thành viên đội không hợp lệ.', 'invalid-response');
  return normalizeMember(value);
}
