import { Alert, App as AntApp, Button, Space, Typography } from 'antd';
import { CopyOutlined, DownloadOutlined } from '@ant-design/icons';

interface RecoveryCodesPanelProps {
  codes: readonly string[];
  onAcknowledge: () => void;
}

export function RecoveryCodesPanel({ codes, onAcknowledge }: RecoveryCodesPanelProps) {
  const { message } = AntApp.useApp();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'));
      message.success('Đã sao chép mã khôi phục.');
    } catch {
      message.warning('Trình duyệt không cho phép sao chép tự động. Hãy tải tệp mã khôi phục.');
    }
  };

  const handleDownload = () => {
    const content = [
      'SupportFlow - Mã khôi phục MFA',
      'Mỗi mã chỉ sử dụng được một lần. Hãy lưu ở nơi an toàn và không chia sẻ.',
      '',
      ...codes,
      '',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'supportflow-mfa-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="sf-account-recovery" data-testid="recovery-codes-panel">
      <Alert
        type="warning"
        showIcon
        message="Chỉ hiển thị một lần duy nhất"
        description="Hệ thống không lưu trữ mã khôi phục ở dạng đọc được và sẽ không hiển thị lại sau khi bạn đóng mục này. Không sao chép hay tải tệp mã về máy tính công cộng hoặc thiết bị dùng chung."
      />
      <ul className="sf-account-code-grid" aria-label="Danh sách mã khôi phục MFA">
        {codes.map((code) => (
          <li key={code} className="sf-account-code-item">
            <Typography.Text code>{code}</Typography.Text>
          </li>
        ))}
      </ul>
      <Space wrap>
        <Button icon={<CopyOutlined />} onClick={() => { void handleCopy(); }}>
          Sao chép mã
        </Button>
        <Button icon={<DownloadOutlined />} onClick={handleDownload}>
          Tải xuống (.txt)
        </Button>
        <Button type="primary" onClick={onAcknowledge}>
          Tôi đã lưu mã an toàn
        </Button>
      </Space>
    </div>
  );
}
