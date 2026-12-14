import { describe, expect, it } from 'vitest';
import { TicketCategory } from '../ticket.types';
import type { SupportTeamDto } from '@/features/support-teams';
import {
  CATEGORY_TEAM_CODE,
  suggestSupportTeamByCategory,
} from './supportTeams';
import {
  findSupportTeam,
  supportTeamLabel,
  TRIAGE_TEAM_NAME,
} from '@/features/support-teams';

const team = (id: string, code: string, name: string, isActive = true): SupportTeamDto => ({ id, code, name, isTriageQueue: code === 'TRIAGE', isActive, members: [] });
const NET = '00000000-0000-0000-0000-0000000000a2';
const teams = [
  team('00000000-0000-0000-0000-0000000000a0', 'TRIAGE', 'Hàng đợi phân loại chung (Triage)'),
  team('00000000-0000-0000-0000-0000000000a1', 'L1', 'IT Helpdesk Cấp 1'),
  team(NET, 'NET', 'Đội Mạng & Hạ tầng'),
];

describe('supportTeams model', () => {
  it('suggests the listed team whose code matches the category, ignoring case', () => {
    expect(suggestSupportTeamByCategory(teams, TicketCategory.NET)?.id).toBe(NET);
    expect(suggestSupportTeamByCategory(teams, TicketCategory.VPN)?.id).toBe(NET);
    expect(suggestSupportTeamByCategory([team(NET, 'net', 'Đội Mạng')], TicketCategory.NET)?.id).toBe(NET);
    expect(suggestSupportTeamByCategory(teams, TicketCategory.OTHER)?.name).toBe('IT Helpdesk Cấp 1');
  });

  it('suggests nothing when no active listed team has the code', () => {
    expect(suggestSupportTeamByCategory(teams, TicketCategory.SEC)).toBeUndefined();
    expect(suggestSupportTeamByCategory([team(NET, 'NET', 'Đội Mạng', false)], TicketCategory.NET)).toBeUndefined();
    expect(suggestSupportTeamByCategory([], TicketCategory.NET)).toBeUndefined();
  });

  it('has a team code for every category', () => {
    for (const category of Object.values(TicketCategory)) expect(CATEGORY_TEAM_CODE[category]).toBeTruthy();
  });

  it('finds a team by id', () => {
    expect(findSupportTeam(teams, NET)?.name).toBe('Đội Mạng & Hạ tầng');
    expect(findSupportTeam(teams, 'missing')).toBeUndefined();
    expect(findSupportTeam(undefined, NET)).toBeUndefined();
    expect(findSupportTeam(teams, null)).toBeUndefined();
  });

  it('labels the team holding a ticket', () => {
    expect(supportTeamLabel(teams, null, false)).toBe(TRIAGE_TEAM_NAME);
    expect(supportTeamLabel(teams, NET, false)).toBe('Đội Mạng & Hạ tầng');
    expect(supportTeamLabel(undefined, NET, true)).toBe('Đang tải…');
    expect(supportTeamLabel(teams, 'missing', false)).toBe('Không xác định');
  });
});
