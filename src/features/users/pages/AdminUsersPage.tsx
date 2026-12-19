import { useEffect, useState } from 'react';
import { App as AntApp, Button, Card, Input, Radio, Space, Table, Tag, Tooltip, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAuth } from '@/features/auth';
import type { Role } from '@/features/auth';
import { normalizeError } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { RoleAssignmentModal, UserStatusModal } from '../components/AdminUserModals';
import { useAdminUsers, useAssignRoles, useUnlockUser, useUpdateUserStatus } from '../hooks/useUserDirectory';
import type { AdminUserRow as UserTableRow } from '../model/user.types';

const ROLE_LABELS: Record<Role, string> = {
  Requester: 'Người yêu cầu',
  Agent: 'Kỹ thuật viên',
  Admin: 'Quản trị viên',
};

export function AdminUsersPage() {
  const { message } = AntApp.useApp();
  const { user: authUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<UserTableRow | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [modalError, setModalError] = useState<string | null>(null);

  const [statusTarget, setStatusTarget] = useState<{ user: UserTableRow; nextActive: boolean } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery) return;
    const timer = window.setTimeout(() => {
      setPage(1);
      setSearchQuery(trimmed);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchQuery]);

  const directory = useAdminUsers(page, roleFilter === 'All' ? undefined : roleFilter, searchQuery || undefined);
  const assignRolesMutation = useAssignRoles();
  const updateStatusMutation = useUpdateUserStatus();
  const unlockUserMutation = useUnlockUser();

  const { error, isFetching: loading } = directory;
  const complete = directory.isSuccess && !loading;
  const users = directory.data?.items ?? [];

  const handleOpenModal = (record: UserTableRow) => {
    if (!complete) return;
    setSelectedUser(record);
    setSelectedRoles([...record.roles]);
    setModalError(null);
  };

  const handleCloseModal = () => {
    setSelectedUser(null);
    setSelectedRoles([]);
    setModalError(null);
  };

  const currentUser = users.find((row) => row.userId === selectedUser?.userId);
  const canSave = Boolean(
    complete && currentUser && selectedUser
    && currentUser.version === selectedUser.version
    && currentUser.roles.length === selectedUser.roles.length
    && currentUser.roles.every((role) => selectedUser.roles.includes(role))
    && !assignRolesMutation.isPending,
  );

  const handleSaveRoles = async () => {
    if (!selectedUser || !canSave) return;
    if (selectedRoles.length === selectedUser.roles.length && selectedRoles.every((role) => selectedUser.roles.includes(role))) {
      handleCloseModal();
      return;
    }
    if (selectedRoles.length === 0) {
      setModalError('Người dùng phải có ít nhất một vai trò.');
      return;
    }
    setModalError(null);
    try {
      const res = await assignRolesMutation.mutateAsync({
        userId: selectedUser.userId,
        payload: { roles: selectedRoles, expectedVersion: selectedUser.version },
      });
      message.success(res.message || 'Cập nhật vai trò thành công.');
      handleCloseModal();
    } catch (err: unknown) {
      if (normalizeError(err).status === 409) {
        setModalError('Quyền đã thay đổi. Hãy đóng và mở lại để xem phiên bản mới.');
        void directory.refetch();
      } else {
        setModalError(normalizeError(err).message);
      }
    }
  };

  const handleOpenStatusModal = (record: UserTableRow) => {
    if (!complete) return;
    setStatusTarget({ user: record, nextActive: record.isActive === false });
    setStatusReason('');
    setStatusError(null);
  };

  const handleCloseStatusModal = () => {
    setStatusTarget(null);
    setStatusReason('');
    setStatusError(null);
  };

  const handleConfirmStatus = async () => {
    if (!statusTarget || updateStatusMutation.isPending) return;
    setStatusError(null);
    try {
      const reason = statusReason.trim();
      const res = await updateStatusMutation.mutateAsync({
        userId: statusTarget.user.userId,
        payload: { isActive: statusTarget.nextActive, ...(reason ? { reason } : {}) },
      });
      message.success(res.message || (statusTarget.nextActive ? 'Kích hoạt tài khoản thành công.' : 'Đã khóa tài khoản.'));
      handleCloseStatusModal();
    } catch (err: unknown) {
      setStatusError(normalizeError(err).message);
    }
  };

  const handleUnlock = async (record: UserTableRow) => {
    if (!complete || unlockUserMutation.isPending) return;
    try {
      const res = await unlockUserMutation.mutateAsync(record.userId);
      message.success(res.message || 'Mở khóa tài khoản thành công.');
    } catch (err: unknown) {
      message.error(normalizeError(err).message);
    }
  };

  const columns: ColumnsType<UserTableRow> = [
    {
      title: 'Người dùng',
      key: 'user',
      render: (_: unknown, record: UserTableRow) => (
        <Space direction="vertical" size={2}>
          <Typography.Text strong>
            {record.fullName || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>}
          </Typography.Text>
          {record.email && (
            <Typography.Text type="secondary" style={{ fontSize: 13 }}>
              {record.email}
            </Typography.Text>
          )}
          <Tooltip title={record.userId}>
            <Typography.Text type="secondary" className="mono" style={{ fontSize: 11 }}>
              {record.userId}
            </Typography.Text>
          </Tooltip>
        </Space>
      ),
    },
    {
      title: 'Vai trò hiện tại',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: Role[]) => (
        <Space size={4} wrap>
          {roles.map((r) => (
            <Tag color={r === 'Admin' ? 'red' : r === 'Agent' ? 'blue' : 'default'} key={r}>
              {ROLE_LABELS[r]}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_: unknown, record: UserTableRow) => {
        if (record.isActive === false) return <Tag color="red">Đã khóa</Tag>;
        if (record.isLockedOut === true) return <Tag color="orange">Tạm khóa đăng nhập</Tag>;
        if (record.isActive === undefined && record.isLockedOut === undefined) {
          return <Typography.Text type="secondary">—</Typography.Text>;
        }
        return <Tag color="green">Hoạt động</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: unknown, record: UserTableRow) => {
        const isSelf = authUser?.userId === record.userId;
        const isInactive = record.isActive === false;
        return (
          <Space size={8} wrap>
            <Button size="small" type="primary" disabled={!complete} onClick={() => handleOpenModal(record)}>Phân quyền</Button>
            <Button size="small" danger={!isInactive} disabled={!complete || (!isInactive && isSelf)} onClick={() => handleOpenStatusModal(record)}>
              {isInactive ? 'Kích hoạt' : 'Khóa'}
            </Button>
            {record.isLockedOut === true && (
              <Button size="small" disabled={!complete || unlockUserMutation.isPending} onClick={() => { void handleUnlock(record); }}>
                Mở khóa
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div style={{ maxWidth: 1120, margin: '24px auto', padding: '0 16px' }}>
      <Typography.Title level={2} style={{ marginBottom: 24 }}>
        Quản trị người dùng & phân quyền
      </Typography.Title>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState error={error} onRetry={() => { void directory.refetch(); }} />
        </div>
      )}

      <Card
        title="Danh sách nhân sự hệ thống"
        extra={
          <Space wrap>
            <Input.Search
              allowClear
              placeholder="Tìm theo email hoặc họ tên"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onSearch={(val) => {
                setPage(1);
                setSearchQuery(val.trim());
              }}
              style={{ width: 260 }}
            />
            <Radio.Group
              value={roleFilter}
              onChange={(e) => { setPage(1); setRoleFilter(e.target.value); }}
              optionType="button"
              buttonStyle="solid"
            >
              <Radio.Button value="All">Tất cả</Radio.Button>
              <Radio.Button value="Requester">Người yêu cầu</Radio.Button>
              <Radio.Button value="Agent">Kỹ thuật viên</Radio.Button>
              <Radio.Button value="Admin">Quản trị viên</Radio.Button>
            </Radio.Group>
          </Space>
        }
      >
        <Table
          rowKey="userId"
          columns={columns}
          dataSource={users}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ current: page, pageSize: 20, total: directory.data?.totalCount, showSizeChanger: false, onChange: setPage }}
          // A failed load is not an empty list: the error above says what failed and offers a retry.
          locale={{ emptyText: error ? 'Chưa tải được danh sách người dùng.' : 'Không tìm thấy người dùng phù hợp' }}
        />
      </Card>

      <RoleAssignmentModal
        user={selectedUser}
        selectedRoles={selectedRoles}
        onRolesChange={setSelectedRoles}
        error={modalError}
        canSave={canSave}
        confirmLoading={assignRolesMutation.isPending}
        onSave={() => { void handleSaveRoles(); }}
        onCancel={handleCloseModal}
      />
      <UserStatusModal
        target={statusTarget}
        reason={statusReason}
        onReasonChange={setStatusReason}
        error={statusError}
        confirmLoading={updateStatusMutation.isPending}
        onConfirm={() => { void handleConfirmStatus(); }}
        onCancel={handleCloseStatusModal}
      />
    </div>
  );
}
