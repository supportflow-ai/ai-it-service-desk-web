import { useEffect, useRef, useState } from 'react';
import { App as AntApp, Button, Card, Space, Table, Tooltip, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useAuth, type Role } from '@/features/auth';
import { isAccessDenied, normalizeError, visibleData } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import { StatusTag } from '@/shared/ui/StatusTag';
import { RoleAssignmentModal, UserDepartmentModal, UserStatusModal } from '../components/AdminUserModals';
import { AdminUsersToolbar } from '../components/AdminUsersToolbar';
import { CreateAdminUserModal } from '../components/CreateAdminUserModal';
import { useAdminUsers, useAssignRoles, useCreateAdminUser, useDepartments, useUnlockUser, useUpdateUserDepartment, useUpdateUserStatus } from '../hooks/useUserDirectory';
import type { AdminUserRow as UserTableRow, CreateAdminUserResponse } from '../model/user.types';

const ROLE_LABELS: Record<Role, string> = {
  Requester: 'Người yêu cầu',
  Agent: 'Kỹ thuật viên',
  Admin: 'Quản trị viên',
};
const ROLE_TONES: Record<Role, 'neutral' | 'info' | 'danger'> = {
  Requester: 'neutral',
  Agent: 'info',
  Admin: 'danger',
};

export function AdminUsersPage() {
  const { message } = AntApp.useApp();
  const { user: authUser } = useAuth();
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [departmentFilter, setDepartmentFilter] = useState<string | undefined>(undefined);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const createButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedUser, setSelectedUser] = useState<UserTableRow | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deptTarget, setDeptTarget] = useState<UserTableRow | null>(null);
  const [deptDraftId, setDeptDraftId] = useState<string | null>(null);
  const [deptError, setDeptError] = useState<string | null>(null);
  const [statusTarget, setStatusTarget] = useState<{ user: UserTableRow; nextActive: boolean } | null>(null);
  const [statusReason, setStatusReason] = useState('');
  const [statusError, setStatusError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === searchQuery) return;
    const timer = window.setTimeout(() => { setPage(1); setSearchQuery(trimmed); }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, searchQuery]);

  const departmentsQuery = useDepartments();
  const departments = departmentsQuery.data ?? [];
  const directory = useAdminUsers(page, roleFilter === 'All' ? undefined : roleFilter, searchQuery || undefined, departmentFilter);
  const createUserMutation = useCreateAdminUser();
  const assignRolesMutation = useAssignRoles();
  const updateDepartmentMutation = useUpdateUserDepartment();
  const updateStatusMutation = useUpdateUserStatus();
  const unlockUserMutation = useUnlockUser();

  const { error, isFetching: loading } = directory;
  // 403/404 means the list is no longer ours to show, even if an older page is cached.
  const denied = isAccessDenied(error);
  const visible = visibleData(directory.data, error);
  const complete = directory.isSuccess && !loading && !denied;
  const users = visible?.items ?? [];
  useEffect(() => {
    if (!denied) return;
    setCreateOpen(false); setSelectedUser(null); setDeptTarget(null); setStatusTarget(null);
  }, [denied]);

  const handleCreated = (res: CreateAdminUserResponse) => {
    setCreateOpen(false);
    message.success(res.inviteQueued
      ? 'Đã tạo người dùng và xếp hàng gửi email lời mời.'
      : 'Đã tạo người dùng mới thành công.');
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
      setSelectedUser(null);
      return;
    }
    if (selectedRoles.length === 0) { setModalError('Người dùng phải có ít nhất một vai trò.'); return; }
    setModalError(null);
    try {
      const res = await assignRolesMutation.mutateAsync({
        userId: selectedUser.userId,
        payload: { roles: selectedRoles, expectedVersion: selectedUser.version },
      });
      message.success(res.message || 'Cập nhật vai trò thành công.');
      setSelectedUser(null);
    } catch (err: unknown) {
      if (normalizeError(err).status === 409) {
        setModalError('Quyền đã thay đổi. Hãy đóng và mở lại để xem phiên bản mới.');
        void directory.refetch();
      } else {
        setModalError(normalizeError(err).message);
      }
    }
  };

  const handleSaveDepartment = async () => {
    if (!deptTarget || updateDepartmentMutation.isPending) return;
    setDeptError(null);
    try {
      await updateDepartmentMutation.mutateAsync({
        userId: deptTarget.userId,
        payload: { departmentId: deptDraftId },
      });
      message.success(deptDraftId ? 'Đã cập nhật phòng ban cho người dùng.' : 'Đã gỡ phòng ban của người dùng.');
      setDeptTarget(null);
    } catch (err: unknown) {
      setDeptError(normalizeError(err).message);
    }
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
      setStatusTarget(null);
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
          <Typography.Text strong>{record.fullName || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>}</Typography.Text>
          {record.email && <Typography.Text type="secondary" style={{ fontSize: 13 }}>{record.email}</Typography.Text>}
          <Tooltip title={record.userId}>
            <Typography.Text type="secondary" className="mono" style={{ fontSize: 11 }}>{record.userId}</Typography.Text>
          </Tooltip>
        </Space>
      ),
    },
    {
      title: 'Phòng ban',
      key: 'department',
      render: (_: unknown, record: UserTableRow) => {
        const label = record.departmentName
          ?? departments.find((d) => d.id === record.departmentId)?.name;
        return label || <Typography.Text type="secondary">Chưa gán</Typography.Text>;
      },
    },
    {
      title: 'Vai trò hiện tại',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: Role[]) => (
        <Space size={4} wrap>{roles.map((r) => <StatusTag key={r} tone={ROLE_TONES[r]} label={ROLE_LABELS[r]} />)}</Space>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      render: (_: unknown, record: UserTableRow) => {
        if (record.isActive === false) return <StatusTag tone="danger" label="Đã khóa" />;
        if (record.isLockedOut === true) return <StatusTag tone="warning" label="Tạm khóa đăng nhập" />;
        if (record.isActive === undefined && record.isLockedOut === undefined) return <Typography.Text type="secondary">—</Typography.Text>;
        return <StatusTag tone="success" label="Hoạt động" />;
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
            <Button size="small" type="primary" disabled={!complete} onClick={() => { setSelectedUser(record); setSelectedRoles([...record.roles]); setModalError(null); }}>Phân quyền</Button>
            <Button size="small" disabled={!complete} onClick={() => { setDeptTarget(record); setDeptDraftId(record.departmentId ?? null); setDeptError(null); }}>Phòng ban</Button>
            <Button size="small" danger={!isInactive} disabled={!complete || (!isInactive && isSelf)} onClick={() => { setStatusTarget({ user: record, nextActive: isInactive }); setStatusReason(''); setStatusError(null); }}>
              {isInactive ? 'Kích hoạt' : 'Khóa'}
            </Button>
            {record.isLockedOut === true && (
              <Button size="small" disabled={!complete || unlockUserMutation.isPending} onClick={() => { void handleUnlock(record); }}>Mở khóa</Button>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <div className="ua-page">
      <div className="ua-hero">
        <div className="ua-hero-top">
          <div className="ua-hero-title-wrap">
            <Typography.Title level={2} className="ua-hero-title">Quản trị người dùng &amp; phân quyền</Typography.Title>
          </div>
          <Button ref={createButtonRef} type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>Tạo người dùng</Button>
        </div>
        <Typography.Paragraph type="secondary" className="ua-hero-desc">
          Tạo tài khoản, gán phòng ban, phân quyền vai trò và quản lý trạng thái truy cập trong hệ thống.
        </Typography.Paragraph>
      </div>

      {error && <div><ErrorState error={error} onRetry={() => { void directory.refetch(); }} /></div>}

      <Card title="Danh sách nhân sự hệ thống" className="ua-sheet">
        <AdminUsersToolbar
          searchInput={searchInput}
          onSearchInputChange={setSearchInput}
          onSearchSubmit={(query) => { setPage(1); setSearchQuery(query); }}
          roleFilter={roleFilter}
          onRoleFilterChange={(role) => { setPage(1); setRoleFilter(role); }}
          departments={departments}
          departmentsLoading={departmentsQuery.isPending}
          departmentFilter={departmentFilter}
          onDepartmentFilterChange={(deptId) => { setPage(1); setDepartmentFilter(deptId); }}
        />
        <Table
          rowKey="userId"
          columns={columns}
          dataSource={users}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{ current: page, pageSize: 20, total: visible?.totalCount, showSizeChanger: false, onChange: setPage }}
          locale={{ emptyText: error ? 'Chưa tải được danh sách người dùng.' : 'Không tìm thấy người dùng phù hợp' }}
        />
      </Card>

      <CreateAdminUserModal
        open={createOpen}
        departments={departments}
        departmentsLoading={departmentsQuery.isPending}
        confirmLoading={createUserMutation.isPending}
        onSubmit={(payload) => createUserMutation.mutateAsync(payload)}
        onCreated={handleCreated}
        onCancel={() => setCreateOpen(false)}
        onAfterClose={() => createButtonRef.current?.focus()}
      />
      <RoleAssignmentModal
        user={selectedUser}
        selectedRoles={selectedRoles}
        onRolesChange={setSelectedRoles}
        error={modalError}
        canSave={canSave}
        confirmLoading={assignRolesMutation.isPending}
        onSave={() => { void handleSaveRoles(); }}
        onCancel={() => { setSelectedUser(null); setSelectedRoles([]); setModalError(null); }}
      />
      <UserDepartmentModal
        user={deptTarget}
        departments={departments}
        departmentsLoading={departmentsQuery.isPending}
        departmentId={deptDraftId}
        onDepartmentChange={setDeptDraftId}
        error={deptError}
        confirmLoading={updateDepartmentMutation.isPending}
        onSave={() => { void handleSaveDepartment(); }}
        onCancel={() => { setDeptTarget(null); setDeptDraftId(null); setDeptError(null); }}
      />
      <UserStatusModal
        target={statusTarget}
        reason={statusReason}
        onReasonChange={setStatusReason}
        error={statusError}
        confirmLoading={updateStatusMutation.isPending}
        onConfirm={() => { void handleConfirmStatus(); }}
        onCancel={() => { setStatusTarget(null); setStatusReason(''); setStatusError(null); }}
      />
    </div>
  );
}
