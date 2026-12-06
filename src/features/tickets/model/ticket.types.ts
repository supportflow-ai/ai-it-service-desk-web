export const TicketCategory = {
  ACC: 'ACC',
  NET: 'NET',
  VPN: 'VPN',
  MAIL: 'MAIL',
  SW: 'SW',
  HW: 'HW',
  PRINT: 'PRINT',
  ACCESS: 'ACCESS',
  EQUIP: 'EQUIP',
  SEC: 'SEC',
  OTHER: 'OTHER',
} as const;
export type TicketCategory = (typeof TicketCategory)[keyof typeof TicketCategory];

export enum TicketStatus {
  Draft = 0,
  Submitted = 1,
  InProgress = 2,
  PendingUser = 3,
  Resolved = 4,
  Closed = 5,
  Cancelled = 6,
  Triaged = 7,
  Assigned = 8,
  PendingExternal = 9,
}

/** Computed by the backend from impact × urgency (ITIL); the client never sets it. */
export const TicketPriority = {
  P1: 'P1',
  P2: 'P2',
  P3: 'P3',
  P4: 'P4',
} as const;
export type TicketPriority = (typeof TicketPriority)[keyof typeof TicketPriority];

/**
 * SLA as the backend evaluates it (SlaSummaryDto, backend branch feat/ticketing-hoan-thien-backend).
 * The client only renders it; it never computes deadlines, remaining time or the state itself.
 */
export interface SlaClockDto {
  targetMinutes: number | null;
  elapsedMinutes: number | null;
  /** Negative once the target has been passed. */
  remainingMinutes: number | null;
  /** UTC ISO time; null while the clock is paused or finished. */
  deadline: string | null;
  isBreached: boolean;
  /** E.g. RunningAtRisk, PausedOnTrack, ResolvedBreached; see slaClockStateLabels. */
  state: string;
}

export interface SlaSummaryDto {
  /** False for a ticket the backend does not put under an SLA. */
  isApplicable: boolean;
  evaluatedAt: string;
  /** OnTrack, AtRisk, Breached, Completed or NotApplicable; read leniently so a new value does not break the page. */
  overallStatus: string;
  /** Absent when the backend sends no such clock (a null on the wire is read as absent). */
  firstResponse?: SlaClockDto;
  resolution?: SlaClockDto;
}

/** The values GET /tickets/queue accepts as slaStatus (besides All, which is sent as no filter). */
export const SlaQueueStatus = {
  OnTrack: 'OnTrack',
  AtRisk: 'AtRisk',
  Breached: 'Breached',
} as const;
export type SlaQueueStatus = (typeof SlaQueueStatus)[keyof typeof SlaQueueStatus];

export interface CreateTicketPayload {
  title: string;
  categoryId: TicketCategory;
  description: string;
}

/** POST /tickets/{id}/update takes the same three fields, plus the revision on screen. */
export type UpdateTicketPayload = CreateTicketPayload;

/**
 * What the signed-in caller may do with a ticket right now, evaluated by the backend from the
 * caller's role, team lead status and the ticket status (TicketPermissions.EvaluateAllowedActionsAsync).
 * The UI offers a command only when its flag is true; the server still authorizes each request.
 */
export interface TicketAllowedActions {
  claim: boolean;
  resolve: boolean;
  pend: boolean;
  resume: boolean;
  assign: boolean;
  unassign: boolean;
  transfer: boolean;
  update: boolean;
  reopen: boolean;
  close: boolean;
  cancel: boolean;
}

/** The two states the backend accepts when a ticket is paused: waiting for the requester or for a third party. */
export type PendingTicketStatus = TicketStatus.PendingUser | TicketStatus.PendingExternal;

/** The pinned backend TicketDto; the UI never adds fields the server does not send. */
export interface TicketDto {
  id: string;
  ticketNumber: string;
  title: string;
  description: string;
  categoryId: TicketCategory;
  status: TicketStatus;
  createdAt: string;
  requesterDepartmentId?: string | null;
  /** Support Team assigned to handle the ticket (ADR-016). Null/absent means default triage queue. The backend sends the id only: names come from GET /support-teams. */
  supportTeamId?: string | null;
  /** The owner: close, reopen and cancel are allowed to them and to Admin. */
  requesterId: string;
  /** Null while nobody is assigned. The backend sends no assignee name. */
  assignedToId: string | null;
  /** Sent back as expectedRevision, so a write based on an outdated copy is rejected with 409. */
  revision: number;
  /** Null (or absent) while the backend has not set one. */
  priority?: TicketPriority | null;
  /** Absent while the backend does not send SLA data (a null on the wire is read as absent); never filled in by the client. */
  sla?: SlaSummaryDto;
  /**
   * Sent by GET /tickets/{id} and POST /tickets only; absent on lists (a null on the wire is read as absent).
   * Without it the UI offers no command, rather than guessing from the role.
   */
  allowedActions?: TicketAllowedActions;
}

export interface PagedTicketResult {
  items: TicketDto[];
  page: number;
  pageSize: number;
  totalCount: number;
}

/** `all` is sent as no scope; the backend only knows `unassigned` and `my`. */
export type AgentQueueScope = 'unassigned' | 'my' | 'all';

export interface AgentQueueFilters {
  scope: AgentQueueScope;
  status: TicketStatus | null;
  category: TicketCategory | null;
  priority: TicketPriority | null;
  /** Null shows every ticket; otherwise the backend filters on its own SLA evaluation. */
  slaStatus: SlaQueueStatus | null;
  /** Highest priority first (P1 → P4), then newest; otherwise newest first. */
  sortByPriority: boolean;
  page: number;
  pageSize: number;
}

/** GET /api/users?role=Agent (or Admin) returns only the id and the name, never the email. */
export interface AgentDirectoryEntry {
  userId: string;
  fullName: string | null;
}

export interface TimelineItemDto {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  content: string;
  isInternal: boolean;
  createdAt: string;
}

export interface AddCommentPayload {
  ticketId: string;
  content: string;
}

export interface AddInternalNotePayload {
  ticketId: string;
  content: string;
}

/** A member of a support team. The name is null when the backend's directory has none. */
export interface SupportTeamMemberDto {
  userId: string;
  displayName: string | null;
  isLead: boolean;
}

/** A team of GET /support-teams (active teams only, with members). Team ids are generated by the backend. */
export interface SupportTeamDto {
  id: string;
  code: string;
  name: string;
  isTriageQueue: boolean;
  isActive: boolean;
  members: SupportTeamMemberDto[];
}

/** POST /support-teams (Admin). The code cannot be changed afterwards; a code already in use gives 409. */
export interface CreateSupportTeamPayload {
  code: string;
  name: string;
}

/** PUT /support-teams/{id} (Admin): the name and whether the team is active. */
export interface UpdateSupportTeamPayload {
  name: string;
  isActive: boolean;
}

/** POST /support-teams/{id}/members (Admin or the team's lead): the user must be an Agent or Admin. */
export interface AddTeamMemberPayload {
  userId: string;
  isLead: boolean;
}

/** POST /tickets/{id}/transfer. The backend takes no new assignee: it drops the current one when they are not in the target team. */
export interface TransferTicketTeamPayload {
  targetTeamId: string;
  reason: string;
  expectedRevision: number;
}

export interface GenerateUploadUrlPayload {
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
}

export interface UploadUrlResult {
  uploadUrl: string;
  storageKey: string;
  expirySeconds: number;
  /** Fields of a presigned POST policy; absent or null means a raw PUT to uploadUrl. */
  formData?: Record<string, string> | null;
  /** Headers the signed PUT URL requires; sent verbatim with a raw PUT. Absent or null means none. */
  requiredHeaders?: Record<string, string> | null;
}

export interface ConfirmAttachmentPayload extends GenerateUploadUrlPayload {
  storageKey: string;
}

export interface TicketAttachmentDto {
  id: string;
  ticketId: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
  storageKey: string;
  uploadedBy: string;
  createdAt: string;
}

export interface DownloadUrlResult {
  downloadUrl: string;
}
