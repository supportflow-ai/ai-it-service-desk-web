import { useRef, useState } from 'react';
import {
  Alert,
  App as AntApp,
  Avatar,
  Button,
  Card,
  Descriptions,
  Form,
  Input,
  Popconfirm,
  Space,
  Typography,
} from 'antd';
import { DeleteOutlined, LinkOutlined, UploadOutlined } from '@ant-design/icons';
import { useAuth } from '@/features/auth';
import { normalizeError } from '@/shared/api/httpError';
import { StatusTag } from '@/shared/ui/StatusTag';
import { useDeleteAvatar, useUpdateProfile, useUploadAvatar } from '../hooks/useAccount';
import { getSafeAvatarSrc, validateAvatarFile, validateSafeAvatarUrl } from '../lib/avatarValidation';
import { formatUserInitials } from '../lib/securityLabels';

const ROLE_LABELS: Record<string, string> = {
  Admin: 'Quản trị viên',
  Agent: 'Kỹ thuật viên',
  Requester: 'Người yêu cầu',
};

export function ProfileSection() {
  const { user } = useAuth();
  const { message } = AntApp.useApp();
  const [form] = Form.useForm<{ fullName: string; phoneNumber: string }>();
  const [urlForm] = Form.useForm<{ avatarUrl: string }>();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateProfile = useUpdateProfile();
  const uploadAvatar = useUploadAvatar();
  const deleteAvatar = useDeleteAvatar();

  if (!user) return null;

  const safeAvatarSrc = getSafeAvatarSrc(user.avatarUrl);
  const busyAvatar = uploadAvatar.isPending || deleteAvatar.isPending || updateProfile.isPending;

  const handleSaveProfile = async (values: { fullName: string; phoneNumber: string }) => {
    setErrorMessage(null);
    try {
      await updateProfile.mutateAsync({
        fullName: values.fullName.trim() || null,
        phoneNumber: values.phoneNumber.trim() || null,
      });
      message.success('Đã cập nhật hồ sơ cá nhân.');
    } catch (error) {
      const normalized = normalizeError(error);
      setErrorMessage(normalized.status === 400 ? 'Thông tin hồ sơ không hợp lệ. Vui lòng kiểm tra lại.' : normalized.message);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const validationError = validateAvatarFile(file);
    if (validationError) {
      setAvatarError(validationError);
      return;
    }
    setAvatarError(null);
    try {
      await uploadAvatar.mutateAsync(file);
      message.success('Đã cập nhật ảnh đại diện.');
    } catch (error) {
      setAvatarError(normalizeError(error).message);
    }
  };

  const handleSaveAvatarUrl = async (values: { avatarUrl: string }) => {
    const validationError = validateSafeAvatarUrl(values.avatarUrl);
    if (validationError) {
      setAvatarError(validationError);
      return;
    }
    setAvatarError(null);
    try {
      await updateProfile.mutateAsync({ avatarUrl: values.avatarUrl.trim() });
      urlForm.resetFields();
      setShowUrlInput(false);
      message.success('Đã cập nhật đường dẫn ảnh đại diện.');
    } catch (error) {
      setAvatarError(normalizeError(error).message);
    }
  };

  const handleDeleteAvatar = async () => {
    setAvatarError(null);
    try {
      await deleteAvatar.mutateAsync();
      message.success('Đã xóa ảnh đại diện.');
    } catch (error) {
      setAvatarError(normalizeError(error).message);
    }
  };

  return (
    <div className="sf-account-grid">
      <Card className="sf-account-card" title="Ảnh đại diện">
        <div className="sf-account-avatar-row">
          <Avatar
            size={72}
            src={safeAvatarSrc}
            alt={`Ảnh đại diện của ${user.fullName ?? user.email}`}
            className="sf-account-avatar"
          >
            {formatUserInitials(user.fullName, user.email)}
          </Avatar>
          <div className="sf-account-avatar-meta">
            <Typography.Text strong>{user.fullName ?? user.email}</Typography.Text>
            <Typography.Text type="secondary" className="sf-account-hint">
              Hỗ trợ JPEG, PNG hoặc WEBP, tối đa 2 MB.
            </Typography.Text>
            <Space wrap size={8}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Chọn tệp ảnh đại diện"
                className="sf-account-file-input"
                onChange={(event) => { void handleFileChange(event); }}
              />
              <Button
                icon={<UploadOutlined />}
                loading={uploadAvatar.isPending}
                disabled={busyAvatar}
                onClick={() => fileInputRef.current?.click()}
              >
                Tải ảnh lên
              </Button>
              <Button
                icon={<LinkOutlined />}
                disabled={busyAvatar}
                onClick={() => {
                  setShowUrlInput((prev) => !prev);
                  setAvatarError(null);
                }}
              >
                Dùng URL HTTPS
              </Button>
              {user.avatarUrl && (
                <Popconfirm
                  title="Xóa ảnh đại diện?"
                  description="Ảnh hiện tại sẽ được gỡ khỏi hồ sơ."
                  okText="Xóa"
                  cancelText="Hủy"
                  onConfirm={() => handleDeleteAvatar()}
                >
                  <Button danger icon={<DeleteOutlined />} loading={deleteAvatar.isPending} disabled={busyAvatar}>
                    Xóa ảnh
                  </Button>
                </Popconfirm>
              )}
            </Space>
          </div>
        </div>
        {avatarError && (
          <Alert type="error" showIcon message={avatarError} style={{ marginTop: 12 }} />
        )}
        {showUrlInput && (
          <Form form={urlForm} layout="vertical" onFinish={handleSaveAvatarUrl} style={{ marginTop: 16 }}>
            <Form.Item
              name="avatarUrl"
              label="Đường dẫn ảnh (HTTPS)"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập đường dẫn HTTPS.' },
                {
                  validator: async (_rule, value: string) => {
                    if (!value) return;
                    const err = validateSafeAvatarUrl(value);
                    if (err) throw new Error(err);
                  },
                },
              ]}
            >
              <Input placeholder="https://example.com/avatar.png" inputMode="url" />
            </Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={updateProfile.isPending}>
                Lưu URL
              </Button>
              <Button onClick={() => setShowUrlInput(false)}>Hủy</Button>
            </Space>
          </Form>
        )}
      </Card>

      <Card className="sf-account-card" title="Thông tin cá nhân">
        <Descriptions column={{ xs: 1, sm: 2 }} size="small" style={{ marginBottom: 16 }}>
          <Descriptions.Item label="Email">
            <Space size={6} wrap>
              <span>{user.email}</span>
              {user.emailConfirmed === true && <StatusTag tone="success" label="Đã xác minh" />}
              {user.emailConfirmed === false && <StatusTag tone="warning" label="Chưa xác minh" />}
            </Space>
          </Descriptions.Item>
          <Descriptions.Item label="Vai trò">
            {user.roles.map((role) => ROLE_LABELS[role] ?? role).join(' · ') || 'Chưa có vai trò'}
          </Descriptions.Item>
          <Descriptions.Item label="Phòng ban">
            {user.departmentName ?? 'Chưa phân bổ'}
          </Descriptions.Item>
        </Descriptions>

        {errorMessage && (
          <Alert type="error" showIcon message={errorMessage} style={{ marginBottom: 16 }} />
        )}
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            fullName: user.fullName ?? '',
            phoneNumber: user.phoneNumber ?? '',
          }}
          disabled={updateProfile.isPending}
          onFinish={handleSaveProfile}
        >
          <Form.Item
            name="fullName"
            label="Họ và tên"
            rules={[{ max: 100, message: 'Họ và tên tối đa 100 ký tự.' }]}
          >
            <Input autoComplete="name" placeholder="Nhập họ và tên" maxLength={100} />
          </Form.Item>
          <Form.Item
            name="phoneNumber"
            label="Số điện thoại"
            rules={[{ max: 20, message: 'Số điện thoại tối đa 20 ký tự.' }]}
          >
            <Input autoComplete="tel" inputMode="tel" placeholder="Nhập số điện thoại" maxLength={20} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={updateProfile.isPending}>
            Lưu thay đổi
          </Button>
        </Form>
      </Card>
    </div>
  );
}
