import { useMemo, useState } from 'react';
import { App, Button, Card, DatePicker, Dropdown, Select, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { useSupportTeams } from '@/features/support-teams';
import { normalizeError } from '@/shared/api/httpError';
import { AiPerformanceCard, SlaPerformanceCard, TicketDistributionCard } from '../components/ReportSections';
import {
  useAiPerformanceReport,
  useExportReport,
  useSlaPerformanceReport,
  useTicketDistributionReport,
} from '../hooks/useReports';
import type { ReportExportType, ReportFilters } from '../model/report.types';

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Bảng điều khiển báo cáo SLA, phân bổ phiếu và hiệu quả AI HITL. */
export function ReportsPage() {
  const { message } = App.useApp();
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);
  const [teamId, setTeamId] = useState<string | undefined>(undefined);

  const teamsQuery = useSupportTeams();
  const exportMutation = useExportReport();

  const filters = useMemo<ReportFilters>(() => ({
    from: dateRange?.[0]?.startOf('day').toISOString(),
    to: dateRange?.[1]?.endOf('day').toISOString(),
    teamId,
  }), [dateRange, teamId]);

  const slaQuery = useSlaPerformanceReport(filters);
  const distQuery = useTicketDistributionReport(filters);
  const aiQuery = useAiPerformanceReport(filters);

  const handleRefreshAll = () => {
    void slaQuery.refetch();
    void distQuery.refetch();
    void aiQuery.refetch();
  };

  const handleExport = (type: ReportExportType) => {
    exportMutation.mutate(
      { type, filters },
      {
        onSuccess: ({ blob, fileName }) => {
          downloadBlob(blob, fileName);
          message.success(`Đã xuất tệp ${fileName}`);
        },
        onError: (error) => {
          message.error(normalizeError(error).message);
        },
      },
    );
  };

  const exportMenuItems: MenuProps['items'] = [
    { key: 'sla', label: 'Báo cáo SLA (.csv)', onClick: () => handleExport('sla') },
    { key: 'distribution', label: 'Phân bổ phiếu (.csv)', onClick: () => handleExport('distribution') },
  ];

  return (
    <div style={{ maxWidth: 1300, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <Typography.Title level={2} style={{ margin: 0, fontWeight: 700 }}>
          Báo cáo &amp; Thống kê
        </Typography.Title>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={handleRefreshAll}>
            Làm mới
          </Button>
          <Dropdown menu={{ items: exportMenuItems }} placement="bottomRight">
            <Button type="primary" icon={<DownloadOutlined />} loading={exportMutation.isPending}>
              Xuất CSV
            </Button>
          </Dropdown>
        </Space>
      </div>

      <Card size="small" style={{ marginBottom: 16, borderRadius: 8, borderColor: 'var(--bd)' }}>
        <Space wrap size={12}>
          <DatePicker.RangePicker
            value={dateRange}
            onChange={(values) => setDateRange(values)}
            format="DD/MM/YYYY"
            placeholder={['Từ ngày', 'Đến ngày']}
          />
          <Select
            allowClear
            placeholder="Tất cả đội hỗ trợ"
            style={{ minWidth: 220 }}
            value={teamId}
            loading={teamsQuery.isPending}
            onChange={(val) => setTeamId(val)}
            options={(teamsQuery.data ?? []).map((team) => ({ value: team.id, label: team.name }))}
          />
          {(dateRange || teamId) && (
            <Button onClick={() => { setDateRange(null); setTeamId(undefined); }}>
              Xóa bộ lọc
            </Button>
          )}
        </Space>
      </Card>

      <SlaPerformanceCard
        data={slaQuery.data}
        loading={slaQuery.isPending}
        error={slaQuery.error}
        onRetry={() => { void slaQuery.refetch(); }}
      />
      <TicketDistributionCard
        data={distQuery.data}
        loading={distQuery.isPending}
        error={distQuery.error}
        onRetry={() => { void distQuery.refetch(); }}
      />
      <AiPerformanceCard
        data={aiQuery.data}
        loading={aiQuery.isPending}
        error={aiQuery.error}
        onRetry={() => { void aiQuery.refetch(); }}
        teamFilterActive={Boolean(teamId)}
      />
    </div>
  );
}
