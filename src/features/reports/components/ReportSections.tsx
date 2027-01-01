import { Card, Col, Row, Space, Statistic, Table, Typography } from 'antd';
import { formatAgentDisplayName } from '@/shared/lib/agentDisplay';
import { formatTicketStatusLabel } from '@/shared/lib/ticketStatusLabels';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
import type { Tone } from '@/shared/ui/StatusTag';
import type {
  AgentWorkloadDto,
  AiConfidenceBandMetricDto,
  AiPerformanceReportDto,
  SlaPerformanceReportDto,
  TicketDistributionReportDto,
} from '../model/report.types';

interface BreakdownRow {
  key: string;
  label: string;
  count: number;
}

function toBreakdownRows(
  record: Record<string, number> | undefined,
  mapLabel?: (rawKey: string) => string,
): BreakdownRow[] {
  if (!record) return [];
  return Object.entries(record)
    .map(([key, count]) => ({ key, label: mapLabel ? mapLabel(key) : key, count }))
    .sort((a, b) => b.count - a.count);
}

function formatPercent(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)}%`;
}

function formatMinutes(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(1)} phút`;
}

const BAND_LABELS: Record<string, { label: string; tone: Tone }> = {
  High: { label: 'Cao (High)', tone: 'success' },
  Medium: { label: 'Trung bình (Medium)', tone: 'warning' },
  Low: { label: 'Thấp (Low)', tone: 'danger' },
};

const breakdownColumns = [
  { title: 'Phân loại', dataIndex: 'label', key: 'label' },
  { title: 'Số lượng', dataIndex: 'count', key: 'count', align: 'right' as const, width: 100 },
];

const assigneeColumns = [
  {
    title: 'Kỹ thuật viên',
    dataIndex: 'agentName',
    key: 'agentName',
    render: (name: string | null, row: AgentWorkloadDto) => formatAgentDisplayName(name, row.agentId),
  },
  { title: 'Đang xử lý', dataIndex: 'activeTicketCount', key: 'activeTicketCount', align: 'right' as const, width: 120 },
  { title: 'Đã giải quyết', dataIndex: 'resolvedTicketCount', key: 'resolvedTicketCount', align: 'right' as const, width: 120 },
];

const aiBandColumns = [
  {
    title: 'Mức độ tin cậy',
    dataIndex: 'band',
    key: 'band',
    render: (band: string) => {
      const meta = Object.prototype.hasOwnProperty.call(BAND_LABELS, band) ? BAND_LABELS[band] : undefined;
      return meta ? <StatusTag tone={meta.tone} label={meta.label} /> : <StatusTag tone="neutral" label={band} />;
    },
  },
  { title: 'Tổng', dataIndex: 'total', key: 'total', align: 'right' as const },
  { title: 'Chấp nhận', dataIndex: 'accepted', key: 'accepted', align: 'right' as const },
  { title: 'Ghi đè', dataIndex: 'overridden', key: 'overridden', align: 'right' as const },
  { title: 'Từ chối', dataIndex: 'rejected', key: 'rejected', align: 'right' as const },
  { title: 'Chờ duyệt', dataIndex: 'pending', key: 'pending', align: 'right' as const },
];

interface SectionProps<T> {
  data: T | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
}

export function SlaPerformanceCard({ data: sla, loading, error, onRetry }: SectionProps<SlaPerformanceReportDto>) {
  const firstBreached = sla?.firstResponseBreachedCount ?? 0;
  const resBreached = sla?.resolutionBreachedCount ?? 0;
  return (
    <Card title="Hiệu suất SLA" loading={loading} className="rp-sla-card">
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <Row gutter={[12, 12]}>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="Tổng số phiếu" value={sla?.totalTickets ?? 0} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="Đã giải quyết" value={sla?.resolvedTickets ?? 0} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="Tuân thủ phản hồi đầu" value={formatPercent(sla?.firstResponseComplianceRate)} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="Tuân thủ giải quyết" value={formatPercent(sla?.resolutionComplianceRate)} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="MTTA trung bình" value={formatMinutes(sla?.averageMttaMinutes)} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}><div className="rp-kpi"><Statistic title="MTTR trung bình" value={formatMinutes(sla?.averageMttrMinutes)} /></div></Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <div className={firstBreached > 0 ? 'rp-kpi rp-kpi--breached' : 'rp-kpi'}>
              <Statistic
                title="Vi phạm phản hồi đầu"
                value={firstBreached}
                valueStyle={firstBreached > 0 ? { color: 'var(--status-danger-text)' } : undefined}
              />
            </div>
          </Col>
          <Col xs={24} sm={12} md={8} lg={6}>
            <div className={resBreached > 0 ? 'rp-kpi rp-kpi--breached' : 'rp-kpi'}>
              <Statistic
                title="Vi phạm giải quyết"
                value={resBreached}
                valueStyle={resBreached > 0 ? { color: 'var(--status-danger-text)' } : undefined}
              />
            </div>
          </Col>
        </Row>
      )}
    </Card>
  );
}

export function TicketDistributionCard({ data: dist, loading, error, onRetry }: SectionProps<TicketDistributionReportDto>) {
  return (
    <Card title="Phân bổ phiếu" loading={loading} className="rp-dist-card">
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <div className="rp-subtable">
              <Typography.Text strong className="rp-subtable-title">Theo trạng thái</Typography.Text>
              <Table size="small" pagination={false} scroll={{ x: 'max-content' }} dataSource={toBreakdownRows(dist?.byStatus, formatTicketStatusLabel)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div className="rp-subtable">
              <Typography.Text strong className="rp-subtable-title">Theo mức ưu tiên</Typography.Text>
              <Table size="small" pagination={false} scroll={{ x: 'max-content' }} dataSource={toBreakdownRows(dist?.byPriority)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div className="rp-subtable">
              <Typography.Text strong className="rp-subtable-title">Theo danh mục</Typography.Text>
              <Table size="small" pagination={false} scroll={{ x: 'max-content' }} dataSource={toBreakdownRows(dist?.byCategory)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
            </div>
          </Col>
          <Col xs={24}>
            <div className="rp-subtable">
              <Typography.Text strong className="rp-subtable-title">Theo kỹ thuật viên</Typography.Text>
              <Table<AgentWorkloadDto> size="small" rowKey="agentId" pagination={false} scroll={{ x: 'max-content' }} dataSource={dist?.byAssignee ?? []} columns={assigneeColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
            </div>
          </Col>
        </Row>
      )}
    </Card>
  );
}

export function AiPerformanceCard({
  data: ai,
  loading,
  error,
  onRetry,
  teamFilterActive = false,
}: SectionProps<AiPerformanceReportDto> & { teamFilterActive?: boolean }) {
  return (
    <Card title="Hiệu quả AI (HITL)" loading={loading} className="rp-ai-card">
      <Typography.Text
        type={teamFilterActive ? 'warning' : 'secondary'}
        style={{ display: 'block', marginBottom: 12 }}
      >
        {teamFilterActive
          ? 'Lưu ý: Số liệu AI tính toàn hệ thống (không lọc theo đội hỗ trợ đang chọn) và mặc định 90 ngày gần nhất khi không chọn khoảng ngày.'
          : 'Phạm vi: Số liệu tính toàn hệ thống (không lọc theo đội hỗ trợ) và mặc định 90 ngày gần nhất khi không chọn khoảng ngày.'}
      </Typography.Text>
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Row gutter={[12, 12]}>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Tổng phân tích" value={ai?.totalAnalyses ?? 0} /></div></Col>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Thành công" value={ai?.succeededAnalyses ?? 0} /></div></Col>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Chấp nhận" value={ai?.acceptedCount ?? 0} /></div></Col>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Ghi đè" value={ai?.overriddenCount ?? 0} /></div></Col>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Từ chối" value={ai?.rejectedCount ?? 0} /></div></Col>
            <Col xs={12} sm={8} lg={4}><div className="rp-kpi"><Statistic title="Tỷ lệ chấp nhận" value={formatPercent(ai?.acceptanceRate)} /></div></Col>
          </Row>
          <Table<AiConfidenceBandMetricDto>
            size="small"
            rowKey="band"
            pagination={false}
            scroll={{ x: 'max-content' }}
            dataSource={ai?.byConfidenceBand ?? []}
            columns={aiBandColumns}
            locale={{ emptyText: 'Chưa có dữ liệu đánh giá theo mức độ tin cậy' }}
          />
        </Space>
      )}
    </Card>
  );
}
