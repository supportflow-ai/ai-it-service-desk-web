import { useMutation, useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth';
import { reportsApi } from '../api/reportsApi';
import type { ReportExportType, ReportFilters } from '../model/report.types';

const reportKeys = {
  sla: (version: number, filters: ReportFilters) => ['reports', version, 'sla', filters] as const,
  distribution: (version: number, filters: ReportFilters) => ['reports', version, 'distribution', filters] as const,
  ai: (version: number, filters: ReportFilters) => ['reports', version, 'ai', filters.from ?? null, filters.to ?? null] as const,
};

export function useSlaPerformanceReport(filters: ReportFilters) {
  const { sessionVersion } = useAuth();
  return useQuery({
    queryKey: reportKeys.sla(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getSlaPerformance(filters, signal),
  });
}

export function useTicketDistributionReport(filters: ReportFilters) {
  const { sessionVersion } = useAuth();
  return useQuery({
    queryKey: reportKeys.distribution(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getTicketDistribution(filters, signal),
  });
}

export function useAiPerformanceReport(filters: ReportFilters) {
  const { sessionVersion } = useAuth();
  return useQuery({
    queryKey: reportKeys.ai(sessionVersion, filters),
    queryFn: ({ signal }) => reportsApi.getAiPerformance(filters, signal),
  });
}

export function useExportReport() {
  return useMutation({
    mutationFn: ({ type, filters }: { type: ReportExportType; filters: ReportFilters }) =>
      reportsApi.exportReport(type, filters),
    retry: false,
  });
}
