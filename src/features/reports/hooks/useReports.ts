import { useMutation, useQuery } from '@tanstack/react-query';
import { sessionStore, useAuth } from '@/features/auth';
import { AppError } from '@/shared/api/httpError';
import { reportsApi } from '../api/reportsApi';
import type { ReportExportType, ReportFilters } from '../model/report.types';

const reportKeys = {
  sla: (version: number, filters: ReportFilters) => ['reports', version, 'sla', filters] as const,
  distribution: (version: number, filters: ReportFilters) => ['reports', version, 'distribution', filters] as const,
  ai: (version: number, filters: ReportFilters) => ['reports', version, 'ai', filters.from ?? null, filters.to ?? null] as const,
};

export function useSlaPerformanceReport(filters: ReportFilters) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: reportKeys.sla(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getSlaPerformance(filters, signal),
    enabled: status === 'authenticated',
  });
}

export function useTicketDistributionReport(filters: ReportFilters) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: reportKeys.distribution(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getTicketDistribution(filters, signal),
    enabled: status === 'authenticated',
  });
}

export function useAiPerformanceReport(filters: ReportFilters) {
  const { sessionVersion, status } = useAuth();
  return useQuery({
    queryKey: reportKeys.ai(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getAiPerformance(filters, signal),
    enabled: status === 'authenticated',
  });
}

export function useExportReport() {
  const { sessionVersion } = useAuth();
  return useMutation({
    mutationFn: async ({ type, filters }: { type: ReportExportType; filters: ReportFilters }) => {
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      const result = await reportsApi.exportReport(type, filters);
      if (sessionStore.getSnapshot().version !== sessionVersion) {
        throw new AppError('Đã hủy yêu cầu của phiên cũ.', 'canceled');
      }
      return result;
    },
    retry: false,
  });
}
