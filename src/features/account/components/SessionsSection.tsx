import { App as AntApp, Button, Card, Popconfirm, Space, Table, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { ReloadOutlined } from '@ant-design/icons';
import { normalizeError } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
import { useRevokeOtherSessions, useRevokeSession, useSessions } from '../hooks/useAccount';
import { formatDateTime, formatSessionDevice } from '../lib/securityLabels';
import type { SessionInfo } from '../model/account.types';

export function SessionsSection({ active = true }: { active?: boolean }) {
  const { message } = AntApp.useApp();
  const sessionsQuery = useSessions(active);
  const revokeSession = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();

  const sessions = sessionsQuery.data ?? [];
  const otherSessionsCount = sessions.filter((item) => !item.isCurrent).length;

  const handleRevoke = async (session: SessionInfo) => {
    try {
      await revokeSession.mutateAsync({ sessionId: session.sessionId, isCurrent: session.isCurrent });
      if (!session.isCurrent) {
        message.success('Đã thu hồi phiên đăng nhập.');
      }
    } catch (error) {
      message.error(normalizeError(error).message);
    }
  };

  const handleRevokeOthers = async () => {
    try {
      const result = await revokeOthers.mutateAsync();
      message.success(
        result.revoked > 0
          ? `Đã đăng xuất ${result.revoked} phiên trên thiết bị khác.`
          : 'Không có phiên nào khác để đăng xuất.',
      );
    } catch (error) {
      message.error(normalizeError(error).message);
    }
  };

  const columns: ColumnsType<SessionInfo> = [
    {
      title: 'Thiết bị / Trình duyệt',
      dataIndex: 'deviceInfo',
      key: 'deviceInfo',
      render: (_value, record) => (
        <Space size={6} wrap>
          <Typography.Text>{formatSessionDevice(record.deviceInfo)}</Typography.Text>
          {record.isCurrent && <StatusTag tone="success" label="Phiên hiện tại" />}
        </Space>
      ),
    },
    {
      title: 'Địa chỉ IP',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      render: (value: string | null) => value ?? '—',
    },
    {
      title: 'Hoạt động gần nhất',
      dataIndex: 'lastUsedAt',
      key: 'lastUsedAt',
      render: (value: string) => formatDateTime(value),
    },
    {
      title: 'Hết hạn',
      dataIndex: 'expiresAt',
      key: 'expiresAt',
      render: (value: string) => formatDateTime(value),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_value, record) => (
        <Popconfirm
          title={record.isCurrent ? 'Thu hồi phiên hiện tại?' : 'Thu hồi phiên này?'}
          description={
            record.isCurrent
              ? 'Bạn sẽ được đăng xuất khỏi trình duyệt này ngay lập tức.'
              : 'Thiết bị đó sẽ cần đăng nhập lại.'
          }
          okText="Thu hồi"
          cancelText="Hủy"
          okButtonProps={{ danger: true }}
          onConfirm={() => handleRevoke(record)}
        >
          <Button size="small" danger loading={revokeSession.isPending}>
            Thu hồi
          </Button>
        </Popconfirm>
      ),
    },
  ];

  if (sessionsQuery.isError) {
    return (
      <Card className="sf-account-card" title="Phiên hoạt động">
        <ErrorState error={sessionsQuery.error} onRetry={() => { void sessionsQuery.refetch(); }} />
      </Card>
    );
  }

  return (
    <Card
      className="sf-account-card"
      title="Phiên hoạt động"
      extra={
        <Space wrap size={8}>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => { void sessionsQuery.refetch(); }}
            loading={sessionsQuery.isFetching}
          >
            Làm mới
          </Button>
          <Popconfirm
            title="Đăng xuất tất cả thiết bị khác?"
            description="Chỉ giữ lại phiên trên thiết bị hiện tại."
            okText="Đăng xuất thiết bị khác"
            cancelText="Hủy"
            disabled={otherSessionsCount === 0}
            onConfirm={() => handleRevokeOthers()}
          >
            <Button
              danger
              disabled={otherSessionsCount === 0}
              loading={revokeOthers.isPending}
            >
              Đăng xuất thiết bị khác
            </Button>
          </Popconfirm>
        </Space>
      }
    >
      <Table<SessionInfo>
        rowKey="sessionId"
        loading={sessionsQuery.isLoading}
        dataSource={sessions}
        columns={columns}
        pagination={false}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: 'Chưa có phiên hoạt động nào.' }}
      />
    </Card>
  );
}
