import { Card, Col, Row, Space, Statistic, Table, Tag, Typography } from 'antd';
import { ErrorState } from '@/shared/ui/ErrorState';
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

function toBreakdownRows(record: Record<string, number> | undefined): BreakdownRow[] {
  if (!record) return [];
  return Object.entries(record)
    .map(([label, count]) => ({ key: label, label, count }))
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

const BAND_LABELS: Record<string, { label: string; color: string }> = {
  High: { label: 'Cao (High)', color: 'green' },
  Medium: { label: 'Trung bình (Medium)', color: 'gold' },
  Low: { label: 'Thấp (Low)', color: 'red' },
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
    render: (name: string | null, row: AgentWorkloadDto) => name || row.agentId,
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
      const meta = BAND_LABELS[band];
      return meta ? <Tag color={meta.color}>{meta.label}</Tag> : <Tag>{band}</Tag>;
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
  return (
    <Card title="Hiệu suất SLA" loading={loading} style={{ marginBottom: 16, borderRadius: 8, borderColor: 'var(--bd)' }}>
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={8} lg={6}><Statistic title="Tổng số phiếu" value={sla?.totalTickets ?? 0} /></Col>
          <Col xs={12} sm={8} lg={6}><Statistic title="Đã giải quyết" value={sla?.resolvedTickets ?? 0} /></Col>
          <Col xs={12} sm={8} lg={6}><Statistic title="Tuân thủ phản hồi đầu" value={formatPercent(sla?.firstResponseComplianceRate)} /></Col>
          <Col xs={12} sm={8} lg={6}><Statistic title="Tuân thủ giải quyết" value={formatPercent(sla?.resolutionComplianceRate)} /></Col>
          <Col xs={12} sm={8} lg={6}><Statistic title="MTTA trung bình" value={formatMinutes(sla?.averageMttaMinutes)} /></Col>
          <Col xs={12} sm={8} lg={6}><Statistic title="MTTR trung bình" value={formatMinutes(sla?.averageMttrMinutes)} /></Col>
          <Col xs={12} sm={8} lg={6}>
            <Statistic
              title="Vi phạm phản hồi đầu"
              value={sla?.firstResponseBreachedCount ?? 0}
              valueStyle={(sla?.firstResponseBreachedCount ?? 0) > 0 ? { color: '#cf1322' } : undefined}
            />
          </Col>
          <Col xs={12} sm={8} lg={6}>
            <Statistic
              title="Vi phạm giải quyết"
              value={sla?.resolutionBreachedCount ?? 0}
              valueStyle={(sla?.resolutionBreachedCount ?? 0) > 0 ? { color: '#cf1322' } : undefined}
            />
          </Col>
        </Row>
      )}
    </Card>
  );
}

export function TicketDistributionCard({ data: dist, loading, error, onRetry }: SectionProps<TicketDistributionReportDto>) {
  return (
    <Card title="Phân bổ phiếu" loading={loading} style={{ marginBottom: 16, borderRadius: 8, borderColor: 'var(--bd)' }}>
      {error ? (
        <ErrorState error={error} onRetry={onRetry} />
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Theo trạng thái</Typography.Text>
            <Table size="small" pagination={false} dataSource={toBreakdownRows(dist?.byStatus)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Theo mức ưu tiên</Typography.Text>
            <Table size="small" pagination={false} dataSource={toBreakdownRows(dist?.byPriority)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
          </Col>
          <Col xs={24} md={8}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Theo danh mục</Typography.Text>
            <Table size="small" pagination={false} dataSource={toBreakdownRows(dist?.byCategory)} columns={breakdownColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
          </Col>
          <Col xs={24}>
            <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>Theo kỹ thuật viên</Typography.Text>
            <Table<AgentWorkloadDto> size="small" rowKey="agentId" pagination={false} dataSource={dist?.byAssignee ?? []} columns={assigneeColumns} locale={{ emptyText: 'Không có dữ liệu' }} />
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
    <Card title="Hiệu quả AI (HITL)" loading={loading} style={{ borderRadius: 8, borderColor: 'var(--bd)' }}>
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
          <Row gutter={[16, 16]}>
            <Col xs={12} sm={8} lg={4}><Statistic title="Tổng phân tích" value={ai?.totalAnalyses ?? 0} /></Col>
            <Col xs={12} sm={8} lg={4}><Statistic title="Thành công" value={ai?.succeededAnalyses ?? 0} /></Col>
            <Col xs={12} sm={8} lg={4}><Statistic title="Chấp nhận" value={ai?.acceptedCount ?? 0} /></Col>
            <Col xs={12} sm={8} lg={4}><Statistic title="Ghi đè" value={ai?.overriddenCount ?? 0} /></Col>
            <Col xs={12} sm={8} lg={4}><Statistic title="Từ chối" value={ai?.rejectedCount ?? 0} /></Col>
            <Col xs={12} sm={8} lg={4}><Statistic title="Tỷ lệ chấp nhận" value={formatPercent(ai?.acceptanceRate)} /></Col>
          </Row>
          <Table<AiConfidenceBandMetricDto>
            size="small"
            rowKey="band"
            pagination={false}
            dataSource={ai?.byConfidenceBand ?? []}
            columns={aiBandColumns}
            locale={{ emptyText: 'Chưa có dữ liệu đánh giá theo mức độ tin cậy' }}
          />
        </Space>
      )}
    </Card>
  );
}
