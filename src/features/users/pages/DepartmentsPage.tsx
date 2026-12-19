import { useState } from 'react';
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Space,
  Table,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { normalizeError } from '@/shared/api/httpError';
import { ErrorState } from '@/shared/ui/ErrorState';
import {
  useCreateDepartment,
  useDepartments,
  useUpdateDepartment,
} from '../hooks/useUserDirectory';
import type { DepartmentDto } from '../model/user.types';

interface DepartmentFormValues {
  code: string;
  name: string;
  description?: string;
}

export function DepartmentsPage() {
  const { message } = AntApp.useApp();
  const [form] = Form.useForm<DepartmentFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DepartmentDto | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const departmentsQuery = useDepartments();
  const createMutation = useCreateDepartment();
  const updateMutation = useUpdateDepartment();

  const saving = createMutation.isPending || updateMutation.isPending;

  const openCreateModal = () => {
    setEditing(null);
    setModalError(null);
    form.resetFields();
    setModalOpen(true);
  };

  const openEditModal = (department: DepartmentDto) => {
    setEditing(department);
    setModalError(null);
    form.setFieldsValue({
      code: department.code,
      name: department.name,
      description: department.description ?? '',
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setModalError(null);
    form.resetFields();
  };

  const handleSubmit = async (values: DepartmentFormValues) => {
    setModalError(null);
    const name = values.name.trim();
    const description = values.description?.trim() || null;

    try {
      if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          payload: { name, description },
        });
        message.success('Cập nhật phòng ban thành công.');
      } else {
        await createMutation.mutateAsync({
          code: values.code.trim(),
          name,
          description,
        });
        message.success('Tạo phòng ban thành công.');
      }
      closeModal();
    } catch (err: unknown) {
      const normalized = normalizeError(err);
      if (normalized.status === 409) {
        setModalError('Mã phòng ban đã tồn tại. Vui lòng chọn mã khác.');
      } else {
        setModalError(normalized.message);
      }
    }
  };

  const columns: ColumnsType<DepartmentDto> = [
    {
      title: 'Mã phòng ban',
      dataIndex: 'code',
      key: 'code',
      width: 160,
      render: (code: string) => <span className="mono">{code}</span>,
    },
    {
      title: 'Tên phòng ban',
      dataIndex: 'name',
      key: 'name',
      render: (name: string) => <Typography.Text strong>{name}</Typography.Text>,
    },
    {
      title: 'Mô tả',
      dataIndex: 'description',
      key: 'description',
      render: (description: string | null) =>
        description || <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 120,
      render: (_: unknown, record: DepartmentDto) => (
        <Button size="small" onClick={() => openEditModal(record)}>
          Sửa
        </Button>
      ),
    },
  ];

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
      <Typography.Title level={2} style={{ marginBottom: 24 }}>
        Quản lý phòng ban
      </Typography.Title>

      {departmentsQuery.error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState
            error={departmentsQuery.error}
            onRetry={() => { void departmentsQuery.refetch(); }}
          />
        </div>
      )}

      <Card
        title="Danh sách phòng ban"
        extra={
          <Button type="primary" onClick={openCreateModal}>
            Thêm phòng ban
          </Button>
        }
      >
        <Table
          rowKey="id"
          columns={columns}
          dataSource={departmentsQuery.data ?? []}
          loading={departmentsQuery.isFetching}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10, showSizeChanger: false }}
          locale={{
            emptyText: departmentsQuery.error
              ? 'Chưa tải được danh sách phòng ban.'
              : 'Chưa có phòng ban nào.',
          }}
        />
      </Card>

      <Modal
        title={editing ? 'Cập nhật phòng ban' : 'Thêm phòng ban mới'}
        open={modalOpen}
        onCancel={closeModal}
        onOk={() => form.submit()}
        okText={editing ? 'Lưu thay đổi' : 'Tạo phòng ban'}
        cancelText="Hủy"
        confirmLoading={saving}
        destroyOnHidden
      >
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
          {modalError && <Alert type="error" showIcon message={modalError} />}
          <Form<DepartmentFormValues>
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            requiredMark="optional"
          >
            <Form.Item
              label="Mã phòng ban"
              name="code"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập mã phòng ban.' },
                { max: 50, message: 'Mã phòng ban tối đa 50 ký tự.' },
              ]}
            >
              <Input
                placeholder="Ví dụ: IT, HR, FIN"
                disabled={Boolean(editing)}
                maxLength={50}
              />
            </Form.Item>
            <Form.Item
              label="Tên phòng ban"
              name="name"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập tên phòng ban.' },
                { max: 200, message: 'Tên phòng ban tối đa 200 ký tự.' },
              ]}
            >
              <Input placeholder="Ví dụ: Công nghệ thông tin" maxLength={200} />
            </Form.Item>
            <Form.Item
              label="Mô tả"
              name="description"
              rules={[{ max: 500, message: 'Mô tả tối đa 500 ký tự.' }]}
            >
              <Input.TextArea
                rows={3}
                placeholder="Mô tả chức năng của phòng ban (tùy chọn)"
                maxLength={500}
              />
            </Form.Item>
          </Form>
        </Space>
      </Modal>
    </div>
  );
}
