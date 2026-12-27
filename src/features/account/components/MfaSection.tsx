import { useState } from 'react';
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Checkbox,
  Form,
  Input,
  Modal,
  Space,
  Typography,
} from 'antd';
import { CopyOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { useAuth } from '@/features/auth';
import { normalizeError } from '@/shared/api/httpError';
import { StatusTag } from '@/shared/ui/StatusTag';
import { useMfaActions } from '../hooks/useAccount';
import type { MfaSetupResponse } from '../model/account.types';
import { RecoveryCodesPanel } from './RecoveryCodesPanel';

export function MfaSection() {
  const { user } = useAuth();
  const { message } = AntApp.useApp();
  const { setup, enable, disable, regenerate } = useMfaActions();
  const [setupData, setSetupData] = useState<MfaSetupResponse | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [disableOpen, setDisableOpen] = useState(false);
  const [regenOpen, setRegenOpen] = useState(false);
  const [disableError, setDisableError] = useState<string | null>(null);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [enableForm] = Form.useForm<{ code: string }>();
  const [disableForm] = Form.useForm<{ currentPassword: string; code: string; useRecoveryCode: boolean }>();
  const [regenForm] = Form.useForm<{ code: string }>();
  const mfaEnabled = user?.mfaEnabled === true;

  const handleStartSetup = async () => {
    setErrorMessage(null);
    setRecoveryCodes(null);
    try {
      const data = await setup.mutateAsync();
      setSetupData(data);
    } catch (error) {
      const normalized = normalizeError(error);
      setErrorMessage(
        normalized.status === 409
          ? 'Tài khoản đã bật MFA. Hãy tải lại trang để cập nhật trạng thái.'
          : normalized.message,
      );
    } finally {
      setup.reset();
    }
  };

  const handleEnable = async (values: { code: string }) => {
    setErrorMessage(null);
    try {
      const result = await enable.mutateAsync({ code: values.code.trim() });
      enableForm.resetFields();
      setSetupData(null);
      setRecoveryCodes(result.recoveryCodes);
      message.success('Đã bật xác thực hai lớp (MFA).');
    } catch (error) {
      const normalized = normalizeError(error);
      setErrorMessage(
        normalized.status === 400
          ? 'Mã xác thực 6 chữ số không đúng hoặc đã hết hạn.'
          : normalized.message,
      );
    } finally {
      enable.reset();
    }
  };

  const handleDisable = async (values: { currentPassword: string; code: string; useRecoveryCode?: boolean }) => {
    setDisableError(null);
    try {
      await disable.mutateAsync({
        currentPassword: values.currentPassword,
        code: values.code.trim(),
        useRecoveryCode: Boolean(values.useRecoveryCode),
      });
      disableForm.resetFields();
      setDisableOpen(false);
      setRecoveryCodes(null);
      message.success('Đã tắt xác thực hai lớp (MFA).');
    } catch (error) {
      const normalized = normalizeError(error);
      setDisableError(
        normalized.status === 400
          ? 'Mật khẩu hiện tại hoặc mã xác thực không đúng.'
          : normalized.message,
      );
    } finally {
      disable.reset();
    }
  };

  const handleRegenerate = async (values: { code: string }) => {
    setRegenError(null);
    try {
      const result = await regenerate.mutateAsync({ code: values.code.trim() });
      regenForm.resetFields();
      setRegenOpen(false);
      setRecoveryCodes(result.recoveryCodes);
      message.success('Đã tạo lại mã khôi phục MFA.');
    } catch (error) {
      const normalized = normalizeError(error);
      setRegenError(
        normalized.status === 400
          ? 'Mã xác thực 6 chữ số không đúng hoặc đã hết hạn.'
          : normalized.message,
      );
    } finally {
      regenerate.reset();
    }
  };

  const handleCopySecret = async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret);
      message.success('Đã sao chép khóa thiết lập MFA.');
    } catch {
      message.warning('Không thể sao chép tự động. Vui lòng sao chép thủ công.');
    }
  };

  return (
    <Card
      className="sf-account-card"
      title={
        <Space size={8} wrap>
          <SafetyCertificateOutlined aria-hidden />
          <span>Xác thực hai lớp (MFA / TOTP)</span>
          <StatusTag
            tone={mfaEnabled ? 'success' : 'neutral'}
            label={mfaEnabled ? 'Đã bật' : 'Chưa bật'}
          />
        </Space>
      }
    >
      {errorMessage && (
        <Alert type="error" showIcon message={errorMessage} style={{ marginBottom: 16 }} />
      )}

      {recoveryCodes && (
        <div style={{ marginBottom: 16 }}>
          <RecoveryCodesPanel codes={recoveryCodes} onAcknowledge={() => setRecoveryCodes(null)} />
        </div>
      )}

      {!mfaEnabled && !setupData && (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Typography.Paragraph className="sf-account-hint" style={{ marginBottom: 0 }}>
            Tăng cường bảo mật tài khoản bằng mã xác thực 6 chữ số từ ứng dụng như Google Authenticator,
            Microsoft Authenticator hoặc 1Password.
          </Typography.Paragraph>
          <Button type="primary" loading={setup.isPending} onClick={() => { void handleStartSetup(); }}>
            Thiết lập MFA
          </Button>
        </Space>
      )}

      {!mfaEnabled && setupData && (
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Alert
            type="info"
            showIcon
            message="Thêm khóa thiết lập vào ứng dụng xác thực"
            description="Khóa chỉ hiển thị trong phiên thiết lập này và không được lưu vào bộ nhớ trình duyệt."
          />
          <div className="sf-account-secret-box">
            <Typography.Text type="secondary">Khóa thủ công (Secret):</Typography.Text>
            <Space wrap>
              <Typography.Text code data-testid="mfa-secret-value">
                {setupData.secret}
              </Typography.Text>
              <Button size="small" icon={<CopyOutlined />} onClick={() => { void handleCopySecret(setupData.secret); }}>
                Sao chép
              </Button>
            </Space>
            <Typography.Text type="secondary" className="sf-account-hint">
              Có thể dán URI cấu hình <Typography.Text code>otpauth://</Typography.Text> vào ứng dụng hỗ trợ nhập thủ công.
            </Typography.Text>
          </div>
          <Form form={enableForm} layout="vertical" onFinish={handleEnable} disabled={enable.isPending}>
            <Form.Item
              name="code"
              label="Mã xác thực 6 chữ số từ ứng dụng"
              rules={[
                { required: true, whitespace: true, message: 'Vui lòng nhập mã xác thực.' },
                { pattern: /^\d{6}$/, message: 'Mã TOTP gồm đúng 6 chữ số.' },
              ]}
            >
              <Input inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} />
            </Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={enable.isPending}>
                Kích hoạt MFA
              </Button>
              <Button onClick={() => { setSetupData(null); enableForm.resetFields(); setup.reset(); }}>
                Hủy thiết lập
              </Button>
            </Space>
          </Form>
        </Space>
      )}

      {mfaEnabled && (
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Typography.Paragraph className="sf-account-hint" style={{ marginBottom: 0 }}>
            Tài khoản đang được bảo vệ bằng xác thực hai lớp. Bạn có thể tạo lại mã khôi phục hoặc tắt MFA khi cần.
          </Typography.Paragraph>
          <Space wrap>
            <Button onClick={() => { setRegenError(null); setRegenOpen(true); }}>
              Tạo lại mã khôi phục
            </Button>
            <Button danger onClick={() => { setDisableError(null); setDisableOpen(true); }}>
              Tắt MFA
            </Button>
          </Space>
        </Space>
      )}

      <Modal
        title="Tạo lại mã khôi phục MFA"
        open={regenOpen}
        okText="Tạo lại mã"
        cancelText="Hủy"
        confirmLoading={regenerate.isPending}
        onOk={() => regenForm.submit()}
        onCancel={() => { setRegenOpen(false); regenForm.resetFields(); setRegenError(null); }}
        destroyOnHidden
      >
        {regenError && <Alert type="error" showIcon message={regenError} style={{ marginBottom: 12 }} />}
        <Typography.Paragraph type="secondary">
          Các mã khôi phục cũ sẽ bị vô hiệu hóa ngay sau khi tạo bộ mã mới.
        </Typography.Paragraph>
        <Form form={regenForm} layout="vertical" onFinish={handleRegenerate}>
          <Form.Item
            name="code"
            label="Mã xác thực TOTP hiện tại (6 chữ số)"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập mã xác thực.' },
              { pattern: /^\d{6}$/, message: 'Mã TOTP gồm đúng 6 chữ số.' },
            ]}
          >
            <Input inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={6} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Tắt xác thực hai lớp (MFA)"
        open={disableOpen}
        okText="Xác nhận tắt MFA"
        okButtonProps={{ danger: true }}
        cancelText="Hủy"
        confirmLoading={disable.isPending}
        onOk={() => disableForm.submit()}
        onCancel={() => { setDisableOpen(false); disableForm.resetFields(); setDisableError(null); }}
        destroyOnHidden
      >
        {disableError && <Alert type="error" showIcon message={disableError} style={{ marginBottom: 12 }} />}
        <Form form={disableForm} layout="vertical" onFinish={handleDisable}>
          <Form.Item
            name="currentPassword"
            label="Mật khẩu hiện tại"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại.' }]}
          >
            <Input.Password autoComplete="current-password" placeholder="Nhập mật khẩu hiện tại" />
          </Form.Item>
          <Form.Item
            name="code"
            label="Mã xác thực hoặc mã khôi phục"
            rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập mã xác thực.' }]}
          >
            <Input autoComplete="one-time-code" placeholder="Nhập mã TOTP hoặc mã khôi phục" />
          </Form.Item>
          <Form.Item name="useRecoveryCode" valuePropName="checked" style={{ marginBottom: 0 }}>
            <Checkbox>Tôi đang dùng mã khôi phục</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
}
