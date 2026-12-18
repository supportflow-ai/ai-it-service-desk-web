import { useState } from 'react';
import { Alert, Button, Card, Checkbox, Modal, Radio, Space, Table, Tag, Typography, App as AntApp } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAdminUsers, useAssignRoles } from '../hooks/useUserDirectory';
import type { Role } from '@/features/auth';
import { normalizeError } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';

import type { AdminUserRow as UserTableRow } from '../model/user.types';

const ALL_ROLES: { label: string; value: Role }[] = [
  { label: 'Người dùng (Requester)', value: 'Requester' },
  { label: 'Kỹ thuật viên (Agent)', value: 'Agent' },
  { label: 'Quản trị viên (Admin)', value: 'Admin' },
];

export function AdminUsersPage() {
  const { message } = AntApp.useApp();
  const [roleFilter, setRoleFilter] = useState<'All' | Role>('All');
  const [selectedUser, setSelectedUser] = useState<UserTableRow | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Role[]>([]);
  const [modalError, setModalError] = useState<string | null>(null);

  const [page, setPage] = useState(1);
  const directory = useAdminUsers(page, roleFilter === 'All' ? undefined : roleFilter);
  const assignRolesMutation = useAssignRoles();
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
  const canSave = complete && currentUser && selectedUser
    && currentUser.version === selectedUser.version
    && currentUser.roles.length === selectedUser.roles.length
    && currentUser.roles.every((role) => selectedUser.roles.includes(role))
    && !assignRolesMutation.isPending;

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

  const columns: ColumnsType<UserTableRow> = [
    {
      title: 'Mã người dùng',
      dataIndex: 'userId',
      key: 'userId',
      render: (userId: string) => <span className="mono">{userId}</span>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'fullName',
      key: 'fullName',
      render: (name: string | null) => name || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>,
    },
    {
      title: 'Vai trò hiện tại',
      dataIndex: 'roles',
      key: 'roles',
      render: (roles: Role[]) => (
        <Space size={4}>
          {roles.map((r) => (
            <Tag color={r === 'Admin' ? 'red' : r === 'Agent' ? 'blue' : 'default'} key={r}>
              {r}
            </Tag>
          ))}
        </Space>
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: unknown, record: UserTableRow) => (
        <Button size="small" type="primary" disabled={!complete} onClick={() => handleOpenModal(record)}>
          Phân quyền
        </Button>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
      <Typography.Title level={2} style={{ marginBottom: 24 }}>
        Quản trị phân quyền người dùng
      </Typography.Title>

      {error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState
            error={error}
            onRetry={() => { void directory.refetch(); }}
          />
        </div>
      )}

      <Card
        title="Danh sách nhân sự hệ thống"
        extra={
          <Radio.Group
            value={roleFilter}
            onChange={(e) => { setPage(1); setRoleFilter(e.target.value); }}
            optionType="button"
            buttonStyle="solid"
          >
            <Radio.Button value="All">Tất cả</Radio.Button>
            <Radio.Button value="Requester">Người dùng</Radio.Button>
            <Radio.Button value="Agent">Kỹ thuật viên</Radio.Button>
            <Radio.Button value="Admin">Quản trị viên</Radio.Button>
          </Radio.Group>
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

      <Modal
        title="Phân quyền người dùng"
        open={Boolean(selectedUser)}
        onCancel={handleCloseModal}
        onOk={handleSaveRoles}
        okButtonProps={{ disabled: !canSave }}
        confirmLoading={assignRolesMutation.isPending}
        okText="Lưu vai trò"
        cancelText="Hủy"
        destroyOnHidden
      >
        {selectedUser && (
          <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
            {modalError && <Alert type="error" showIcon message={modalError} />}
            <div>
              <Typography.Text type="secondary">Họ và tên: </Typography.Text>
              <Typography.Text strong>{selectedUser.fullName || selectedUser.userId}</Typography.Text>
            </div>
            <div>
              <Typography.Text style={{ display: 'block', marginBottom: 8 }}>
                Chọn các vai trò áp dụng:
              </Typography.Text>
              <Checkbox.Group
                options={ALL_ROLES}
                value={selectedRoles}
                onChange={(values) => setSelectedRoles(values as Role[])}
                style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
              />
            </div>
          </Space>
        )}
      </Modal>
    </div>
  );
}
