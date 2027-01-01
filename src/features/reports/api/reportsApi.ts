import { apiClient } from '@/shared/api/apiClient';
import { localizeDistributionCsvBlob } from '../lib/localizeDistributionCsv';
import type {
  AiPerformanceReportDto,
  ReportExportType,
  ReportFilters,
  SlaPerformanceReportDto,
  TicketDistributionReportDto,
} from '../model/report.types';

function toQueryParams(filters: ReportFilters, includeTeam = true) {
  return {
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    ...(includeTeam && filters.teamId ? { teamId: filters.teamId } : {}),
  };
}

function parseFileName(disposition: string | undefined, fallback: string): string {
  if (!disposition) return fallback;
  const utf8Match = /filename\*=UTF-8''([^;\s]+)/i.exec(disposition);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]);
    } catch {
      return utf8Match[1];
    }
  }
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition);
  return plainMatch?.[1]?.trim() || fallback;
}

export const reportsApi = {
  async getTicketDistribution(filters: ReportFilters = {}, signal?: AbortSignal) {
    const response = await apiClient.get<TicketDistributionReportDto>('/reports/ticket-distribution', {
      params: toQueryParams(filters, true),
      signal,
    });
    return response.data;
  },

  async getSlaPerformance(filters: ReportFilters = {}, signal?: AbortSignal) {
    const response = await apiClient.get<SlaPerformanceReportDto>('/reports/sla-performance', {
      params: toQueryParams(filters, true),
      signal,
    });
    return response.data;
  },

  async getAiPerformance(filters: ReportFilters = {}, signal?: AbortSignal) {
    const response = await apiClient.get<AiPerformanceReportDto>('/reports/ai-performance', {
      params: toQueryParams(filters, false),
      signal,
    });
    return response.data;
  },

  async exportReport(type: ReportExportType = 'sla', filters: ReportFilters = {}) {
    const response = await apiClient.get<Blob>('/reports/export', {
      params: { type, ...toQueryParams(filters, true) },
      responseType: 'blob',
    });
    const contentDisposition = response.headers?.['content-disposition'] as string | undefined;
    const fileName = parseFileName(contentDisposition, `supportflow-report-${type}.csv`);
    const blob = type === 'distribution'
      ? await localizeDistributionCsvBlob(response.data)
      : response.data;
    return { blob, fileName };
  },
};
