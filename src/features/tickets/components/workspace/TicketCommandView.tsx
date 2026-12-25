import { Alert, Button, Card, Popconfirm, Space, Typography } from 'antd';
import { CheckOutlined, CloseOutlined, EditOutlined, PauseCircleOutlined, PlayCircleOutlined, RollbackOutlined, StopOutlined, UserAddOutlined } from '@ant-design/icons';
import type { TicketCommand } from '../../model/ticketCommands';
import type { TicketErrorView } from '../../lib/ticketErrorMessage';

interface CommandProps {
  ticketId: string;
  allowed: Record<TicketCommand, boolean>;
  isPending: boolean;
  pendingAction?: TicketCommand;
  failure: TicketErrorView | null;
  reload: () => void;
  onExecute: (command: TicketCommand) => void;
}

interface CommandButton {
  key: TicketCommand;
  label: string;
  icon: React.ReactNode;
  primary?: boolean;
  confirm?: { title: string; description: string; okText: string };
}

const staffCommands: CommandButton[] = [
  { key: 'claim', label: 'Nhận xử lý', icon: <UserAddOutlined />, primary: true },
  { key: 'resolve', label: 'Giải quyết', icon: <CheckOutlined />, primary: true },
  { key: 'pend', label: 'Tạm dừng', icon: <PauseCircleOutlined /> },
  { key: 'resume', label: 'Tiếp tục xử lý', icon: <PlayCircleOutlined />, primary: true },
];

const ownerCommands: CommandButton[] = [
  {
    key: 'close', label: 'Đóng vé', icon: <CloseOutlined />,
    confirm: {
      title: 'Đóng yêu cầu này?',
      description: 'Bạn có chắc chắn muốn đóng hoàn tất yêu cầu này?',
      okText: 'Xác nhận đóng',
    },
  },
  { key: 'reopen', label: 'Mở lại vé', icon: <RollbackOutlined /> },
  { key: 'edit', label: 'Sửa yêu cầu', icon: <EditOutlined /> },
  {
    key: 'cancel', label: 'Hủy vé', icon: <StopOutlined />,
    confirm: {
      title: 'Hủy yêu cầu này?',
      description: 'Yêu cầu đã hủy sẽ không được xử lý tiếp.',
      okText: 'Xác nhận hủy',
    },
  },
];

const commands = [...staffCommands, ...ownerCommands];

export function TicketCommandView({ ticketId, allowed, isPending, pendingAction, failure, reload, onExecute }: CommandProps) {
  const visible = commands.filter(({ key }) => allowed[key]);

  return (
    <Card
      variant="outlined"
      title="Thao tác xử lý"
      data-ticket-id={ticketId}
      style={{
        borderRadius: 'var(--radius-lg)',
        borderColor: 'var(--border-default)',
        background: 'var(--surface-raised)',
        boxShadow: 'var(--shadow-raised)',
      }}
    >
      {failure && (
        <Alert
          type="error"
          showIcon
          message={failure.message}
          action={failure.reloadable ? <Button size="small" onClick={reload}>Tải lại</Button> : undefined}
          style={{ marginBottom: 12 }}
        />
      )}

      {visible.length === 0 && (
        <Typography.Text type="secondary">
          Không có thao tác nào khả dụng với trạng thái hiện tại và vai trò của bạn.
        </Typography.Text>
      )}

      <Space wrap>
        {visible.map(({ key, label, icon, primary, confirm }) => {
          const execute = () => onExecute(key);
          const button = (
            <Button
              key={key}
              type={primary ? 'primary' : 'default'}
              danger={key === 'cancel'}
              icon={icon}
              loading={pendingAction === key}
              disabled={isPending}
              onClick={confirm ? undefined : execute}
              className={key === 'resolve' ? 'tk-btn-resolve' : undefined}
              style={{ borderRadius: 'var(--radius-base)' }}
            >
              {label}
            </Button>
          );
          return confirm ? (
            <Popconfirm key={key} {...confirm} onConfirm={execute} cancelText="Không">
              {button}
            </Popconfirm>
          ) : button;
        })}
      </Space>
    </Card>
  );
}
