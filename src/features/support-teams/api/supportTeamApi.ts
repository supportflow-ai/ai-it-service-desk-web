import { apiClient } from '@/shared/api/apiClient';
import type {
  AddTeamMemberPayload,
  CreateSupportTeamPayload,
  UpdateSupportTeamPayload,
  UpsertCategoryRoutingRulePayload,
} from '../model/team.types';
import {
  readCategoryRoutingRule,
  readCategoryRoutingRules,
  readSupportTeam,
  readSupportTeamMember,
  readSupportTeams,
  readTicketCategories,
} from './supportTeamContract';

export const supportTeamApi = {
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
  async getRoutingRules(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/support-teams/routing-rules', { signal });
    return readCategoryRoutingRules(response.data);
  },
  async upsertRoutingRule(categoryId: string, payload: UpsertCategoryRoutingRulePayload) {
    const response = await apiClient.put<unknown>(`/support-teams/routing-rules/${encodeURIComponent(categoryId)}`, payload);
    return readCategoryRoutingRule(response.data);
  },
  async deleteRoutingRule(categoryId: string) {
    await apiClient.delete(`/support-teams/routing-rules/${encodeURIComponent(categoryId)}`);
  },
  async getTicketCategories(signal?: AbortSignal) {
    const response = await apiClient.get<unknown>('/categories', { signal });
    return readTicketCategories(response.data);
  },
};
