import { AppError } from '@/shared/api/httpError';
import { isRecord } from '@/shared/lib/guards';
import type {
  CategoryRoutingRuleDto,
  SupportTeamDto,
  SupportTeamMemberDto,
  TicketCategoryMetadataDto,
} from '../model/team.types';

type RawSupportTeamMember = Omit<SupportTeamMemberDto, 'displayName'> & { displayName?: string | null };
type RawSupportTeam = Omit<SupportTeamDto, 'code' | 'members'> & { code?: string | null; members?: RawSupportTeamMember[] | null };

function isSupportTeamMember(value: unknown): value is RawSupportTeamMember {
  return isRecord(value)
    && typeof value.userId === 'string' && value.userId.length > 0
    && (value.displayName === undefined || value.displayName === null || typeof value.displayName === 'string')
    && typeof value.isLead === 'boolean';
}

const optionalRevision = (value: unknown) => value === undefined || (typeof value === 'number' && Number.isInteger(value) && value >= 0);

function isSupportTeam(value: unknown): value is RawSupportTeam {
  return isRecord(value)
    && typeof value.id === 'string' && value.id.length > 0
    && typeof value.name === 'string'
    && (value.code === undefined || value.code === null || typeof value.code === 'string')
    && typeof value.isTriageQueue === 'boolean'
    && typeof value.isActive === 'boolean'
    && (value.members === undefined || value.members === null || (Array.isArray(value.members) && value.members.every(isSupportTeamMember)))
    && optionalRevision(value.revision);
}

function normalizeMember({ userId, displayName, isLead }: RawSupportTeamMember): SupportTeamMemberDto {
  return { userId, displayName: displayName?.trim() || null, isLead };
}

/** A missing code reads as empty and missing members as none. */
function normalizeSupportTeam({ id, code, name, isTriageQueue, isActive, members, revision }: RawSupportTeam): SupportTeamDto {
  return {
    id,
    code: code ?? '',
    name,
    isTriageQueue,
    isActive,
    members: (members ?? []).map(normalizeMember),
    ...(typeof revision === 'number' ? { revision } : {}),
  };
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

const optionalStringOrNull = (value: unknown) => value === undefined || value === null || typeof value === 'string';

function isCategoryRoutingRule(value: unknown): value is CategoryRoutingRuleDto {
  return isRecord(value)
    && typeof value.categoryId === 'string' && value.categoryId.length > 0
    && typeof value.supportTeamId === 'string' && value.supportTeamId.length > 0
    && optionalStringOrNull(value.supportTeamName)
    && optionalStringOrNull(value.supportTeamCode)
    && typeof value.isActive === 'boolean'
    && typeof value.updatedAt === 'string' && value.updatedAt.length > 0
    && optionalRevision(value.revision);
}

function normalizeRoutingRule(raw: CategoryRoutingRuleDto): CategoryRoutingRuleDto {
  return {
    categoryId: raw.categoryId,
    supportTeamId: raw.supportTeamId,
    supportTeamName: raw.supportTeamName ?? null,
    supportTeamCode: raw.supportTeamCode ?? null,
    isActive: raw.isActive,
    updatedAt: raw.updatedAt,
    ...(typeof raw.revision === 'number' ? { revision: raw.revision } : {}),
  };
}

export function readCategoryRoutingRules(value: unknown): CategoryRoutingRuleDto[] {
  if (!Array.isArray(value) || !value.every(isCategoryRoutingRule)) {
    throw new AppError('Phản hồi danh sách quy tắc định tuyến không hợp lệ.', 'invalid-response');
  }
  return value.map(normalizeRoutingRule);
}

export function readCategoryRoutingRule(value: unknown): CategoryRoutingRuleDto {
  if (!isCategoryRoutingRule(value)) {
    throw new AppError('Phản hồi quy tắc định tuyến không hợp lệ.', 'invalid-response');
  }
  return normalizeRoutingRule(value);
}

function isTicketCategory(value: unknown): value is TicketCategoryMetadataDto {
  return isRecord(value)
    && typeof value.code === 'string' && value.code.length > 0
    && optionalStringOrNull(value.name)
    && optionalStringOrNull(value.description)
    && optionalStringOrNull(value.defaultPriority);
}

export function readTicketCategories(value: unknown): TicketCategoryMetadataDto[] {
  if (!Array.isArray(value) || !value.every(isTicketCategory)) {
    throw new AppError('Phản hồi danh sách danh mục sự cố không hợp lệ.', 'invalid-response');
  }
  return value.map((item) => ({
    code: item.code,
    name: item.name?.trim() || item.code,
    description: item.description ?? null,
    defaultPriority: item.defaultPriority ?? null,
  }));
}
