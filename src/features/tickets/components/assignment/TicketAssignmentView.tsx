import { Alert, Button, Card, Popconfirm, Select, Space, Tag, Typography } from 'antd';
import { ApartmentOutlined, SwapOutlined, UserAddOutlined, UserDeleteOutlined, UserSwitchOutlined } from '@ant-design/icons';
import type { TicketErrorView } from '../../lib/ticketErrorMessage';

interface AssignmentProps {
  assignee: string;
  currentTeamName: string;
  agentOptions: { value: string; label: string; disabled: boolean }[];
  agentsLoading: boolean;
  agentsFailed: boolean;
  allowSelfAssign: boolean;
  allowAssign: boolean;
  allowUnassign: boolean;
  allowTransfer: boolean;
  assigningSelf: boolean;
  assigningTo?: string;
  chosenAgentId?: string;
  unassigning: boolean;
  isPending: boolean;
  failure: TicketErrorView | null;
  setChosenAgentId: (id: string) => void;
  reload: () => void;
  selfAssign: () => void;
  assignChosen: () => void;
  unassign: () => void;
  openTransfer: () => void;
}

export function TicketAssignmentView({
  assignee, currentTeamName, agentOptions, agentsLoading, agentsFailed, allowSelfAssign,
  allowAssign, allowUnassign, allowTransfer, assigningSelf, assigningTo, chosenAgentId,
  unassigning, isPending, failure, setChosenAgentId, reload, selfAssign, assignChosen, unassign, openTransfer,
}: AssignmentProps) {
  return (
    <Card
      variant="outlined"
      title="Phân công"
      size="small"
      className="tk-ws-assignment-card"
    >
      {failure && (
        <Alert
          type="error"
          showIcon
          className="tk-ws-alert"
          message={failure.message}
          action={failure.reloadable ? <Button size="small" onClick={reload}>Tải lại</Button> : undefined}
          style={{ marginBottom: 12 }}
        />
      )}

      <div className="tk-ws-assignment-summary">
        <div className="tk-ws-assignment-row">
          <Typography.Text type="secondary" className="tk-ws-assignment-label">
            Đội hỗ trợ
          </Typography.Text>
          <Tag icon={<ApartmentOutlined aria-hidden="true" />} className="tk-ws-team-tag">
            <span>{currentTeamName}</span>
          </Tag>
        </div>

        <div className="tk-ws-assignment-row">
          <Typography.Text type="secondary" className="tk-ws-assignment-label">
            Phụ trách
          </Typography.Text>
          <strong className="tk-ws-assignment-person">{assignee}</strong>
        </div>
      </div>

      <Space direction="vertical" className="tk-ws-stack" size={8}>
        {allowTransfer && (
          <Button
            block
            icon={<SwapOutlined />}
            disabled={isPending}
            onClick={() => openTransfer()}
          >
            Điều phối / Chuyển đội
          </Button>
        )}
        {allowSelfAssign && (
          <Button type="primary" block icon={<UserAddOutlined />} loading={assigningSelf} disabled={isPending} onClick={selfAssign}>
            Nhận về tôi
          </Button>
        )}
        {allowUnassign && (
          <Popconfirm
            title="Hủy phân công ticket này?"
            description="Ticket sẽ quay lại hàng đợi chưa phân công."
            okText="Xác nhận hủy phân công"
            cancelText="Không"
            onConfirm={unassign}
          >
            <Button block icon={<UserDeleteOutlined />} loading={unassigning} disabled={isPending}>
              Hủy phân công
            </Button>
          </Popconfirm>
        )}
        {allowAssign && (
          <>
            <Select
              aria-label="Giao cho kỹ thuật viên"
              placeholder="Chọn kỹ thuật viên"
              showSearch
              optionFilterProp="label"
              virtual={false}
              loading={agentsLoading}
              disabled={isPending || agentsFailed}
              value={chosenAgentId}
              options={agentOptions}
              notFoundContent="Chưa có kỹ thuật viên nào."
              onChange={setChosenAgentId}
              style={{ width: '100%' }}
            />
            {agentsFailed && (
              <Typography.Text type="danger" style={{ fontSize: 12 }}>
                Không tải được danh sách kỹ thuật viên.
              </Typography.Text>
            )}
            <Button
              block
              icon={<UserSwitchOutlined />}
              loading={!!assigningTo && assigningTo === chosenAgentId}
              disabled={isPending || !chosenAgentId}
              onClick={assignChosen}
            >
              Giao việc
            </Button>
          </>
        )}

        {!allowSelfAssign && !allowUnassign && !allowAssign && !allowTransfer && (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Không có thao tác phân công với trạng thái hiện tại và vai trò của bạn.
          </Typography.Text>
        )}
      </Space>
    </Card>
  );
}
