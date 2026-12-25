import { Button, Input, Select, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ReloadOutlined } from '@ant-design/icons';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
import {
  EVENT_FILTER_OPTIONS,
  formatDateTime,
  formatSecurityEventType,
  formatSecurityOutcome,
  OUTCOME_FILTER_OPTIONS,
} from '../lib/securityLabels';
import type { SecurityAuditLogPage, SecurityAuditLogRow, SecurityAuditQuery } from '../model/account.types';

interface SecurityEventsTableProps {
  data?: SecurityAuditLogPage;
  loading: boolean;
  fetching: boolean;
  error: unknown;
  query: SecurityAuditQuery;
  showActors?: boolean;
  emptyText?: string;
  onQueryChange: (next: SecurityAuditQuery) => void;
  onRetry: () => void;
}

export function SecurityEventsTable({
  data,
  loading,
  fetching,
  error,
  query,
  showActors = false,
  emptyText = 'Chưa có sự kiện bảo mật nào.',
  onQueryChange,
  onRetry,
}: SecurityEventsTableProps) {
  const columns: ColumnsType<SecurityAuditLogRow> = [
    {
      title: 'Thời gian',
      dataIndex: 'createdAt',
      key: 'createdAt',
      render: (value: string) => formatDateTime(value),
    },
    {
      title: 'Sự kiện',
      dataIndex: 'eventType',
      key: 'eventType',
      render: (value: string | null) => formatSecurityEventType(value),
    },
    {
      title: 'Kết quả',
      dataIndex: 'outcome',
      key: 'outcome',
      render: (value: string | null) => {
        const mapped = formatSecurityOutcome(value);
        return <StatusTag tone={mapped.tone} label={mapped.label} />;
      },
    },
    ...(showActors
      ? [
        {
          title: 'Người thực hiện',
          dataIndex: 'actorUserId',
          key: 'actorUserId',
          render: (value: string | null) => (
            value ? <Typography.Text code>{value.slice(0, 8)}…</Typography.Text> : '—'
          ),
        },
        {
          title: 'Đối tượng',
          dataIndex: 'targetUserId',
          key: 'targetUserId',
          render: (value: string | null) => (
            value ? <Typography.Text code>{value.slice(0, 8)}…</Typography.Text> : '—'
          ),
        },
      ]
      : []),
    {
      title: 'Địa chỉ IP',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      render: (value: string | null) => value ?? '—',
    },
    {
      title: 'Chi tiết',
      dataIndex: 'detailCode',
      key: 'detailCode',
      render: (value: string | null) => value ?? '—',
    },
  ];

  if (error) {
    return <ErrorState error={error} onRetry={onRetry} />;
  }

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div className="sf-account-filters">
        <Select
          allowClear
          aria-label="Lọc theo loại sự kiện"
          placeholder="Loại sự kiện"
          value={query.eventType}
          options={EVENT_FILTER_OPTIONS}
          className="sf-account-filter-item"
          onChange={(value) => onQueryChange({ ...query, eventType: value, page: 1 })}
        />
        <Select
          allowClear
          aria-label="Lọc theo kết quả"
          placeholder="Kết quả"
          value={query.outcome}
          options={OUTCOME_FILTER_OPTIONS}
          className="sf-account-filter-item"
          onChange={(value) => onQueryChange({ ...query, outcome: value, page: 1 })}
        />
        {showActors && (
          <Input
            allowClear
            aria-label="Lọc theo mã người dùng"
            placeholder="User ID"
            value={query.userId ?? ''}
            className="sf-account-filter-item"
            onChange={(event) => onQueryChange({ ...query, userId: event.target.value.trim() || undefined, page: 1 })}
          />
        )}
        <Button icon={<ReloadOutlined />} loading={fetching} onClick={onRetry}>
          Làm mới
        </Button>
      </div>
      <Table<SecurityAuditLogRow>
        rowKey="id"
        loading={loading}
        dataSource={data?.items ?? []}
        columns={columns}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText }}
        pagination={{
          current: data?.page ?? query.page ?? 1,
          pageSize: data?.pageSize ?? query.pageSize ?? 20,
          total: data?.totalCount ?? 0,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          onChange: (nextPage, nextPageSize) =>
            onQueryChange({ ...query, page: nextPage, pageSize: nextPageSize }),
        }}
      />
    </Space>
  );
}
