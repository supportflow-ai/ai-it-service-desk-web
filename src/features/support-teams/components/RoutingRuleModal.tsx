import { Alert, Modal, Select, Space, Switch, Typography } from 'antd';
import type { SupportTeamDto } from '../model/team.types';

export interface RoutingRuleModalTarget {
  categoryId: string;
  categoryName: string;
}

interface RoutingRuleModalProps {
  target: RoutingRuleModalTarget | null;
  teams: SupportTeamDto[];
  selectedTeamId: string | undefined;
  onTeamChange: (teamId: string) => void;
  isActive: boolean;
  onActiveChange: (active: boolean) => void;
  error: string | null;
  confirmLoading: boolean;
  onSave: () => void;
  onCancel: () => void;
  onAfterClose?: () => void;
}

export function RoutingRuleModal({
  target,
  teams,
  selectedTeamId,
  onTeamChange,
  isActive,
  onActiveChange,
  error,
  confirmLoading,
  onSave,
  onCancel,
  onAfterClose,
}: RoutingRuleModalProps) {
  return (
    <Modal
      rootClassName="st-modal"
      title={target ? `Quy tắc định tuyến: ${target.categoryName} (${target.categoryId})` : 'Quy tắc định tuyến'}
      open={Boolean(target)}
      onCancel={onCancel}
      afterClose={onAfterClose}
      onOk={onSave}
      okText="Lưu quy tắc"
      cancelText="Hủy"
      confirmLoading={confirmLoading}
      width={480}
      style={{ maxWidth: 'calc(100vw - 24px)' }}
      destroyOnHidden
    >
      {target && (
        <Space direction="vertical" style={{ width: '100%', marginTop: 8 }} size="middle">
          {error && <Alert type="error" showIcon message={error} />}
          <div>
            <Typography.Text style={{ display: 'block', marginBottom: 6 }}>
              Đội hỗ trợ tiếp nhận:
            </Typography.Text>
            <Select
              aria-label="Chọn đội hỗ trợ đích"
              placeholder="Chọn đội hỗ trợ đang hoạt động"
              value={selectedTeamId}
              onChange={onTeamChange}
              style={{ width: '100%' }}
              options={teams.map((team) => ({
                value: team.id,
                label: team.code ? `${team.name} (${team.code})` : team.name,
              }))}
              showSearch
              optionFilterProp="label"
            />
          </div>
          <Space align="center">
            <Switch
              aria-label="Bật quy tắc định tuyến"
              checked={isActive}
              onChange={onActiveChange}
            />
            <Typography.Text>
              {isActive ? 'Đang áp dụng định tuyến tự động' : 'Tạm tắt (chuyển về hàng đợi phân loại)'}
            </Typography.Text>
          </Space>
        </Space>
      )}
    </Modal>
  );
}
