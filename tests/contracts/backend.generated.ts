// Generated from backend-openapi.json by tools/backend-contract.mjs. Do not edit.

export type AddCommentRequest = {
  "content"?: string | null;
};

export type AddInternalNoteRequest = {
  "content"?: string | null;
};

export type AddTeamMemberRequest = {
  "userId"?: string;
  "isLead"?: boolean;
};

export type AdminCreateUserRequest = {
  "email"?: string | null;
  "fullName"?: string | null;
  "phoneNumber"?: string | null;
  "departmentId"?: string | null;
  "roles"?: Array<string> | null;
  "initialPassword"?: string | null;
  "sendInvite"?: boolean;
};

export type AdminCreateUserResponse = {
  "userId"?: string | null;
  "email"?: string | null;
  "fullName"?: string | null;
  "roles"?: Array<string> | null;
  "departmentId"?: string | null;
  "inviteQueued"?: boolean;
};

export type AdminUserPage = {
  "items"?: Array<AdminUserRow> | null;
  "page"?: number;
  "pageSize"?: number;
  "totalCount"?: number;
};

export type AdminUserRow = {
  "userId"?: string | null;
  "fullName"?: string | null;
  "roles"?: Array<string> | null;
  "version"?: string | null;
  "email"?: string | null;
  "isActive"?: boolean;
  "isLockedOut"?: boolean;
  "departmentId"?: string | null;
  "departmentName"?: string | null;
  "avatarUrl"?: string | null;
  "emailConfirmed"?: boolean | null;
  "mfaEnabled"?: boolean | null;
  "mustChangePassword"?: boolean | null;
};

export type AgentTriageView = {
  "outcome": (TriageOutcome);
  "suggestedCategory"?: (TicketCategory) | null;
  "suggestedImpact"?: (Impact) | null;
  "suggestedUrgency"?: (Urgency) | null;
  "categoryScore"?: number | null;
  "impactScore"?: number | null;
  "urgencyScore"?: number | null;
  "categoryConfidence"?: (ConfidenceBand) | null;
  "impactConfidence"?: (ConfidenceBand) | null;
  "urgencyConfidence"?: (ConfidenceBand) | null;
  "requiresManualTriage"?: boolean;
  "failureReason"?: string | null;
  "validationErrors"?: Array<string> | null;
  "analysisId"?: string | null;
  "analyzedTicketRevision"?: number | null;
  "isStale"?: boolean;
  "decisionStatus"?: string | null;
};

export type AgentWorkloadDto = {
  "agentId"?: string;
  "agentName"?: string | null;
  "activeTicketCount"?: number;
  "resolvedTicketCount"?: number;
};

export type AiConfidenceBandMetricDto = {
  "band"?: string | null;
  "total"?: number;
  "accepted"?: number;
  "overridden"?: number;
  "rejected"?: number;
  "pending"?: number;
};

export type AiPerformanceReportDto = {
  "totalAnalyses"?: number;
  "succeededAnalyses"?: number;
  "failedAnalyses"?: number;
  "acceptedCount"?: number;
  "overriddenCount"?: number;
  "rejectedCount"?: number;
  "pendingCount"?: number;
  "acceptanceRate"?: number;
  "byConfidenceBand"?: Array<AiConfidenceBandMetricDto> | null;
};

export type ApiInfoResponse = {
  "service": string;
  "version": string;
  "status": string;
};

export type ArchiveArticleRequest = {
  "expectedRevision"?: number | null;
};

export type ArticleDto = {
  "id"?: string;
  "title"?: string | null;
  "content"?: string | null;
  "status"?: (ArticleStatus);
  "authorId"?: string;
  "version"?: number;
  "revision"?: number;
  "tags"?: Array<string> | null;
  "createdAt"?: string;
  "updatedAt"?: string;
  "publishedAt"?: string | null;
  "archivedAt"?: string | null;
  "visibility"?: (ArticleVisibility);
  "helpfulCount"?: number;
  "notHelpfulCount"?: number;
  "myVote"?: boolean | null;
};

export type ArticleStatus = 0 | 1 | 2;

export type ArticleVersionDto = {
  "id"?: string;
  "articleId"?: string;
  "versionNumber"?: number;
  "title"?: string | null;
  "content"?: string | null;
  "publishedById"?: string;
  "publishedAt"?: string;
};

export type ArticleVisibility = 0 | 1;

export type ArticleVoteRequest = {
  "isHelpful"?: boolean;
};

export type ArticleVoteSummaryDto = {
  "helpfulCount"?: number;
  "notHelpfulCount"?: number;
  "myVote"?: boolean | null;
};

export type AssignRolesRequest = {
  "roles"?: Array<string> | null;
  "expectedVersion"?: string | null;
};

export type AssignTicketRequest = {
  "agentId"?: string;
  "expectedRevision"?: number | null;
};

export type AuthSessionResponse = {
  "token"?: string | null;
  "refreshToken"?: string | null;
  "user"?: (UserInfo) | null;
  "requiresEmailVerification"?: boolean | null;
  "requiresMfa"?: boolean | null;
  "mfaChallengeToken"?: string | null;
  "mfaChallengeExpiresInSeconds"?: number | null;
};

export type AvatarConfirmRequest = {
  "storageKey"?: string | null;
  "contentType"?: string | null;
  "sizeBytes"?: number;
};

export type AvatarUploadRequest = {
  "fileName"?: string | null;
  "contentType"?: string | null;
  "sizeBytes"?: number;
};

export type AvatarUploadUrlResponse = {
  "uploadUrl"?: string | null;
  "storageKey"?: string | null;
  "expirySeconds"?: number;
  "requiredHeaders"?: Record<string, string> | null;
};

export type CategoryRoutingRuleDto = {
  "categoryId"?: string | null;
  "supportTeamId"?: string;
  "supportTeamName"?: string | null;
  "supportTeamCode"?: string | null;
  "isActive"?: boolean;
  "updatedAt"?: string;
  "revision"?: number;
};

export type ChangePasswordRequest = {
  "currentPassword"?: string | null;
  "newPassword"?: string | null;
};

export type ClassifyDraftRequest = {
  "title": string;
  "description": string;
};

export type ConfidenceBand = 0 | 1 | 2;

export type ConfirmAttachmentUploadRequest = {
  "fileName"?: string | null;
  "fileSizeBytes"?: number;
  "contentType"?: string | null;
  "storageKey"?: string | null;
};

export type CreateDepartmentRequest = {
  "code"?: string | null;
  "name"?: string | null;
  "description"?: string | null;
};

export type CreateDraftArticleRequest = {
  "title"?: string | null;
  "content"?: string | null;
  "tags"?: Array<string> | null;
  "visibility"?: (ArticleVisibility) | null;
};

export type CreateSupportTeamRequest = {
  "code"?: string | null;
  "name"?: string | null;
};

export type CreateTicketCommand = {
  "title"?: string | null;
  "description"?: string | null;
  "categoryId"?: string | null;
};

export type DepartmentDto = {
  "id"?: string;
  "code"?: string | null;
  "name"?: string | null;
  "description"?: string | null;
};

export type DiagnosticResponse = {
  "message": string;
};

export type DownloadUrlResult = {
  "downloadUrl"?: string | null;
};

export type ForgotPasswordRequest = {
  "email"?: string | null;
};

export type GenerateUploadUrlRequest = {
  "fileName"?: string | null;
  "fileSizeBytes"?: number;
  "contentType"?: string | null;
};

export type IdentityMessageResponse = {
  "message": string;
};

export type Impact = 0 | 1 | 2;

export type LoginRequest = {
  "email": string | null;
  "password": string | null;
};

export type MarkAllReadResponse = {
  "updatedCount"?: number;
};

export type MarkNotificationReadResponse = {
  "id"?: string;
  "isRead"?: boolean;
};

export type MfaCodeRequest = {
  "code"?: string | null;
};

export type MfaDisableRequest = {
  "currentPassword"?: string | null;
  "code"?: string | null;
  "useRecoveryCode"?: boolean;
};

export type MfaLoginRequest = {
  "mfaChallengeToken"?: string | null;
  "code"?: string | null;
  "useRecoveryCode"?: boolean;
};

export type MfaSetupResponse = {
  "secret"?: string | null;
  "otpAuthUri"?: string | null;
};

export type NotificationDto = {
  "id"?: string;
  "eventType"?: string | null;
  "title"?: string | null;
  "body"?: string | null;
  "entityType"?: string | null;
  "entityId"?: string | null;
  "isRead"?: boolean;
  "readAt"?: string | null;
  "createdAt"?: string;
};

export type PagedArticleResult = {
  "items"?: Array<ArticleDto> | null;
  "page"?: number;
  "pageSize"?: number;
  "totalCount"?: number;
  "totalPages"?: number;
};

export type PagedNotificationsResult = {
  "items"?: Array<NotificationDto> | null;
  "page"?: number;
  "pageSize"?: number;
  "totalCount"?: number;
  "unreadCount"?: number;
};

export type PagedTicketResult = {
  "items"?: Array<TicketDto> | null;
  "page"?: number;
  "pageSize"?: number;
  "totalCount"?: number;
};

export type PendingTicketRequest = {
  "status"?: (TicketStatus);
  "expectedRevision"?: number | null;
};

export type ProblemDetails = {
  "type"?: string | null;
  "title"?: string | null;
  "status"?: number | null;
  "detail"?: string | null;
  "instance"?: string | null;
};

export type PublishArticleRequest = {
  "expectedRevision"?: number | null;
};

export type RagCitationDto = {
  "articleId"?: string;
  "title"?: string | null;
  "section"?: string | null;
  "snippet"?: string | null;
  "score"?: number | null;
  "version"?: number | null;
  "publishedAt"?: string | null;
};

export type RagSuggestionView = {
  "outcome"?: string | null;
  "answer"?: string | null;
  "citations"?: Array<RagCitationDto> | null;
  "model"?: string | null;
  "confidence"?: (ConfidenceBand) | null;
  "score"?: number | null;
  "generatedAt"?: string | null;
};

export type RecoveryCodesResponse = {
  "recoveryCodes"?: Array<string> | null;
};

export type RefreshAuthRequest = {
  "refreshToken"?: string | null;
  "ipAddress"?: string | null;
  "deviceInfo"?: string | null;
};

export type RegisterRequest = {
  "email": string | null;
  "password": string | null;
  "fullName"?: string | null;
  "role"?: string | null;
};

export type RepublishArticleRequest = {
  "title"?: string | null;
  "content"?: string | null;
  "tags"?: Array<string> | null;
  "expectedRevision"?: number | null;
  "visibility"?: (ArticleVisibility) | null;
};

export type RequesterTriageView = {
  "outcome": (TriageOutcome);
  "suggestedCategory"?: (TicketCategory) | null;
  "categoryConfidence"?: (ConfidenceBand) | null;
  "requiresManualTriage"?: boolean;
  "failureReason"?: string | null;
};

export type ResendVerificationRequest = {
  "email"?: string | null;
};

export type ResetPasswordRequest = {
  "email"?: string | null;
  "otpCode"?: string | null;
  "newPassword"?: string | null;
};

export type ResolveTicketRequest = {
  "resolutionNote"?: string | null;
  "expectedRevision"?: number | null;
};

export type RevokeTokenRequest = {
  "refreshToken"?: string | null;
};

export type SecurityAuditLogPage = {
  "items"?: Array<SecurityAuditLogRow> | null;
  "page"?: number;
  "pageSize"?: number;
  "totalCount"?: number;
};

export type SecurityAuditLogRow = {
  "id"?: string;
  "eventType"?: string | null;
  "actorUserId"?: string | null;
  "targetUserId"?: string | null;
  "outcome"?: string | null;
  "ipAddress"?: string | null;
  "userAgent"?: string | null;
  "detailCode"?: string | null;
  "createdAt"?: string;
};

export type SessionInfo = {
  "sessionId"?: string;
  "ipAddress"?: string | null;
  "deviceInfo"?: string | null;
  "createdAt"?: string;
  "lastUsedAt"?: string;
  "expiresAt"?: string;
  "isCurrent"?: boolean;
};

export type SessionRevokeResponse = {
  "revoked"?: number;
};

export type SlaClockSummaryDto = {
  "targetMinutes"?: number | null;
  "elapsedMinutes"?: number | null;
  "remainingMinutes"?: number | null;
  "deadline"?: string | null;
  "isBreached"?: boolean;
  "state"?: string | null;
};

export type SlaPerformanceReportDto = {
  "totalTickets"?: number;
  "resolvedTickets"?: number;
  "firstResponseBreachedCount"?: number;
  "firstResponseComplianceRate"?: number;
  "resolutionBreachedCount"?: number;
  "resolutionComplianceRate"?: number;
  "averageMttaMinutes"?: number;
  "averageMttrMinutes"?: number;
};

export type SlaPolicyDto = {
  "priority"?: string | null;
  "firstResponseMinutes"?: number;
  "resolutionMinutes"?: number;
};

export type SlaSummaryDto = {
  "isApplicable"?: boolean;
  "evaluatedAt"?: string;
  "overallStatus"?: string | null;
  "firstResponse"?: (SlaClockSummaryDto) | null;
  "resolution"?: (SlaClockSummaryDto) | null;
};

export type SupportTeamDto = {
  "id"?: string;
  "code"?: string | null;
  "name"?: string | null;
  "isTriageQueue"?: boolean;
  "isActive"?: boolean;
  "members"?: Array<SupportTeamMemberDto> | null;
  "revision"?: number;
};

export type SupportTeamMemberDto = {
  "userId"?: string;
  "displayName"?: string | null;
  "isLead"?: boolean;
};

export type TagSummaryDto = {
  "name"?: string | null;
  "articleCount"?: number;
};

export type TicketAllowedActionsDto = {
  "claim"?: boolean;
  "resolve"?: boolean;
  "pend"?: boolean;
  "resume"?: boolean;
  "assign"?: boolean;
  "unassign"?: boolean;
  "transfer"?: boolean;
  "update"?: boolean;
  "reopen"?: boolean;
  "close"?: boolean;
  "cancel"?: boolean;
};

export type TicketAttachmentDto = {
  "id"?: string;
  "ticketId"?: string;
  "fileName"?: string | null;
  "fileSizeBytes"?: number;
  "contentType"?: string | null;
  "storageKey"?: string | null;
  "uploadedBy"?: string;
  "createdAt"?: string;
};

export type TicketCategory = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type TicketCategoryMetadataDto = {
  "code"?: string | null;
  "name"?: string | null;
  "description"?: string | null;
  "defaultPriority"?: string | null;
};

export type TicketDistributionReportDto = {
  "byStatus"?: Record<string, number> | null;
  "byPriority"?: Record<string, number> | null;
  "byCategory"?: Record<string, number> | null;
  "byAssignee"?: Array<AgentWorkloadDto> | null;
};

export type TicketDto = {
  "id"?: string;
  "ticketNumber"?: string | null;
  "title"?: string | null;
  "description"?: string | null;
  "categoryId"?: string | null;
  "status"?: number;
  "createdAt"?: string;
  "requesterDepartmentId"?: string | null;
  "requesterId"?: string;
  "assignedToId"?: string | null;
  "assignedAt"?: string | null;
  "updatedAt"?: string | null;
  "revision"?: number;
  "priority"?: string | null;
  "impact"?: string | null;
  "urgency"?: string | null;
  "sla"?: (SlaSummaryDto) | null;
  "supportTeamId"?: string | null;
  "allowedActions"?: (TicketAllowedActionsDto) | null;
};

export type TicketStatus = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export type TimelineItemDto = {
  "id"?: string;
  "ticketId"?: string;
  "authorId"?: string;
  "authorName"?: string | null;
  "authorRole"?: string | null;
  "content"?: string | null;
  "isInternal"?: boolean;
  "createdAt"?: string;
};

export type TransferTicketRequest = {
  "targetTeamId"?: string;
  "reason"?: string | null;
  "expectedRevision"?: number | null;
};

export type TriageDecisionRequest = {
  "decision"?: (TriageDecisionType);
  "impact"?: (Impact) | null;
  "urgency"?: (Urgency) | null;
  "categoryId"?: string | null;
  "reason"?: string | null;
  "expectedRevision"?: number | null;
  "analysisId"?: string | null;
};

export type TriageDecisionResultDto = {
  "ticketId"?: string;
  "decision"?: (TriageDecisionType);
  "appliedToTicket"?: boolean;
  "message"?: string | null;
};

export type TriageDecisionType = 1 | 2 | 3;

export type TriageOutcome = 0 | 1 | 2 | 3 | 4;

export type TriageTicketRequest = {
  "impact"?: (Impact);
  "urgency"?: (Urgency);
  "expectedRevision"?: number | null;
};

export type UnarchiveArticleRequest = {
  "expectedRevision"?: number | null;
};

export type UnreadCountResponse = {
  "count"?: number;
};

export type UpdateCurrentUserProfileRequest = {
  "fullName"?: string | null;
  "phoneNumber"?: string | null;
  "avatarUrl"?: string | null;
  "clearAvatar"?: boolean;
};

export type UpdateDepartmentRequest = {
  "name"?: string | null;
  "description"?: string | null;
};

export type UpdateDraftArticleRequest = {
  "title"?: string | null;
  "content"?: string | null;
  "tags"?: Array<string> | null;
  "expectedRevision"?: number | null;
  "visibility"?: (ArticleVisibility) | null;
};

export type UpdateSupportTeamRequest = {
  "name"?: string | null;
  "isActive"?: boolean;
  "expectedRevision"?: number | null;
};

export type UpdateTicketRequest = {
  "title"?: string | null;
  "description"?: string | null;
  "categoryId"?: string | null;
  "expectedRevision"?: number | null;
};

export type UpdateUserDepartmentRequest = {
  "departmentId"?: string | null;
};

export type UpdateUserStatusRequest = {
  "isActive": boolean;
  "reason"?: string | null;
};

export type UploadUrlResult = {
  "uploadUrl"?: string | null;
  "storageKey"?: string | null;
  "expirySeconds"?: number;
  "formData"?: Record<string, string> | null;
  "requiredHeaders"?: Record<string, string> | null;
};

export type UpsertCategoryRoutingRuleRequest = {
  "supportTeamId"?: string;
  "isActive"?: boolean;
  "expectedRevision"?: number | null;
};

export type Urgency = 0 | 1 | 2;

export type UserInfo = {
  "userId": string | null;
  "email": string | null;
  "fullName"?: string | null;
  "phoneNumber"?: string | null;
  "roles"?: Array<string> | null;
  "departmentId"?: string | null;
  "departmentName"?: string | null;
  "avatarUrl"?: string | null;
  "emailConfirmed"?: boolean | null;
  "mfaEnabled"?: boolean | null;
  "mustChangePassword"?: boolean | null;
};

export type UserSummaryResponse = {
  "userId": string;
  "fullName"?: string | null;
};

export type VerifyEmailRequest = {
  "email"?: string | null;
  "code"?: string | null;
};
