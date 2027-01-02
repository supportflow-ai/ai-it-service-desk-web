export interface ReportFilters {
  from?: string;
  to?: string;
  teamId?: string;
}

export type ReportExportType = 'sla' | 'distribution';

export interface SlaPerformanceReportDto {
  totalTickets: number;
  resolvedTickets: number;
  firstResponseBreachedCount: number;
  firstResponseComplianceRate: number;
  resolutionBreachedCount: number;
  resolutionComplianceRate: number;
  averageMttaMinutes: number;
  averageMttrMinutes: number;
}

export interface AgentWorkloadDto {
  agentId: string;
  agentName: string | null;
  activeTicketCount: number;
  resolvedTicketCount: number;
}

export interface TicketDistributionReportDto {
  byStatus: Record<string, number>;
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  byAssignee: AgentWorkloadDto[];
}

export interface AiConfidenceBandMetricDto {
  band: string;
  total: number;
  accepted: number;
  overridden: number;
  rejected: number;
  pending: number;
}

export interface AiPerformanceReportDto {
  totalAnalyses: number;
  succeededAnalyses: number;
  failedAnalyses: number;
  acceptedCount: number;
  overriddenCount: number;
  rejectedCount: number;
  pendingCount: number;
  acceptanceRate: number;
  byConfidenceBand: AiConfidenceBandMetricDto[];
}
