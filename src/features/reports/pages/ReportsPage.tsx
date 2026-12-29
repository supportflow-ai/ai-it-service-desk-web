import { useMemo, useState } from 'react';
import { App as AntApp, Button, DatePicker, Dropdown, Select, Space, Typography } from 'antd';
import type { MenuProps } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import { useSupportTeams } from '@/features/support-teams';
import { normalizeError, visibleData } from '@/shared/api/httpError';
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
  const { message } = AntApp.useApp();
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
    <div className="rp-page">
      <div className="rp-hero">
        <div className="rp-hero-top">
          <div className="rp-hero-title-wrap">
            <Typography.Title level={2} className="rp-hero-title">
              Báo cáo &amp; Thống kê
            </Typography.Title>
          </div>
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
        <Typography.Paragraph type="secondary" className="rp-hero-desc">
          Theo dõi hiệu suất SLA, phân bổ khối lượng phiếu hỗ trợ và kết quả AI hỗ trợ kỹ thuật viên.
        </Typography.Paragraph>
      </div>

      <div className="rp-filter-bar" role="region" aria-label="Bộ lọc báo cáo">
        <DatePicker.RangePicker
          value={dateRange}
          onChange={(values) => setDateRange(values)}
          format="DD/MM/YYYY"
          placeholder={['Từ ngày', 'Đến ngày']}
          className="rp-filter-range"
        />
        <Select
          allowClear
          placeholder="Tất cả đội hỗ trợ"
          className="rp-filter-team"
          value={teamId}
          loading={teamsQuery.isPending}
          onChange={(val) => setTeamId(val)}
          options={(visibleData(teamsQuery.data, teamsQuery.error) ?? []).map((team) => ({ value: team.id, label: team.name }))}
        />
        {(dateRange || teamId) && (
          <Button onClick={() => { setDateRange(null); setTeamId(undefined); }}>
            Xóa bộ lọc
          </Button>
        )}
      </div>

      <SlaPerformanceCard
        data={visibleData(slaQuery.data, slaQuery.error)}
        loading={slaQuery.isPending}
        error={slaQuery.error}
        onRetry={() => { void slaQuery.refetch(); }}
      />
      <TicketDistributionCard
        data={visibleData(distQuery.data, distQuery.error)}
        loading={distQuery.isPending}
        error={distQuery.error}
        onRetry={() => { void distQuery.refetch(); }}
      />
      <AiPerformanceCard
        data={visibleData(aiQuery.data, aiQuery.error)}
        loading={aiQuery.isPending}
        error={aiQuery.error}
        onRetry={() => { void aiQuery.refetch(); }}
        teamFilterActive={Boolean(teamId)}
      />
    </div>
  );
}
