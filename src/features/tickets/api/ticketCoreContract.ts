import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import { TicketCategory, TicketPriority, TicketStatus, TriageLevel } from '../model/ticket.types';
import type {
  PagedTicketResult,
  SlaClockDto,
  SlaPolicyDto,
  SlaSummaryDto,
  TicketAllowedActions,
  TicketDto,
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
    && typeof value.createdAt === 'string' && Number.isFinite(Date.parse(value.createdAt))
    && Object.values(TicketCategory).some((category) => category === value.categoryId)
    && Object.values(TicketStatus).some((status) => typeof status === 'number' && status === value.status)
    && (value.requesterDepartmentId === undefined || value.requesterDepartmentId === null || typeof value.requesterDepartmentId === 'string')
    && (value.supportTeamId === undefined || value.supportTeamId === null || typeof value.supportTeamId === 'string')
    && typeof value.requesterId === 'string'
    && (value.assignedToId === null || typeof value.assignedToId === 'string')
    && typeof value.revision === 'number' && Number.isInteger(value.revision) && value.revision >= 0
    && (value.priority === undefined || value.priority === null
      || Object.values(TicketPriority).some((priority) => priority === value.priority))
    && (value.impact === undefined || value.impact === null
      || Object.values(TriageLevel).some((level) => level === value.impact))
    && (value.urgency === undefined || value.urgency === null
      || Object.values(TriageLevel).some((level) => level === value.urgency))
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

export function readTicketList(value: unknown): TicketDto[] {
  if (!Array.isArray(value) || !value.every(isTicket)) {
    throw new AppError('Phản hồi danh sách ticket tương tự không hợp lệ.', 'invalid-response');
  }
  return value.map(normalizeTicket);
}

function isSlaPolicy(value: unknown): value is SlaPolicyDto {
  return isRecord(value)
    && Object.values(TicketPriority).some((priority) => priority === value.priority)
    && typeof value.firstResponseMinutes === 'number' && Number.isInteger(value.firstResponseMinutes) && value.firstResponseMinutes > 0
    && typeof value.resolutionMinutes === 'number' && Number.isInteger(value.resolutionMinutes) && value.resolutionMinutes > 0;
}

export function readSlaPolicies(value: unknown): SlaPolicyDto[] {
  if (!Array.isArray(value) || !value.every(isSlaPolicy)) {
    throw new AppError('Phản hồi chính sách SLA không hợp lệ.', 'invalid-response');
  }
  return value;
}
