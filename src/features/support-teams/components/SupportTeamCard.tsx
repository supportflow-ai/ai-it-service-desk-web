import type { UserDirectoryEntry } from '@/features/users';
import { useMemo, useState } from 'react';
import { Alert, Button, Card, Checkbox, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EditOutlined, UserAddOutlined } from '@ant-design/icons';
import { StatusTag } from '@/shared/ui/StatusTag';
import type { SupportTeamDto, SupportTeamMemberDto } from '../model/team.types';
import { useAddTeamMember, useRemoveTeamMember } from '../hooks/useSupportTeamWrites';
import { describeSupportTeamError } from '../lib/supportTeamErrorMessage';

interface SupportTeamCardProps {
  team: SupportTeamDto;
  /** Agents and Admins the team can take in; undefined until loaded. */
  staff: readonly UserDirectoryEntry[] | undefined;
  staffLoading: boolean;
  staffFailed: boolean;
  onEdit: (team: SupportTeamDto) => void;
}

const addMessages = {
  404: 'Đội không tồn tại hoặc đã ngừng hoạt động. Danh sách đã được làm mới.',
  409: 'Người này đã là thành viên của đội.',
};

export function SupportTeamCard({ team, staff, staffLoading, staffFailed, onEdit }: SupportTeamCardProps) {
  const remove = useRemoveTeamMember();
  const staffNames = useMemo(() => new Map((staff ?? []).map((entry) => [entry.userId, entry.fullName])), [staff]);
  const nameOf = (member: SupportTeamMemberDto) => member.displayName ?? staffNames.get(member.userId) ?? null;
  const removeFailure = remove.isError ? describeSupportTeamError(remove.error) : null;

  const columns: ColumnsType<SupportTeamMemberDto> = [
    {
      title: 'Họ và tên',
      key: 'name',
      render: (_: unknown, member) => nameOf(member) ?? <span className="mono">{member.userId}</span>,
    },
    {
      title: 'Vai trò trong đội',
      key: 'role',
      render: (_: unknown, member) => (
        member.isLead
          ? <StatusTag tone="warning" label="Trưởng nhóm" />
          : <StatusTag tone="neutral" label="Thành viên" />
      ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      render: (_: unknown, member) => {
        const name = nameOf(member) ?? member.userId;
        return (
          <Popconfirm
            title={`Xóa ${name} khỏi đội?`}
            description="Người này sẽ không còn thuộc đội."
            okText="Xóa"
            cancelText="Hủy"
            onConfirm={() => remove.mutate({ teamId: team.id, userId: member.userId })}
          >
            <Button size="small" danger disabled={remove.isPending} aria-label={`Xóa ${name} khỏi ${team.name}`}>
              Xóa
            </Button>
          </Popconfirm>
        );
      },
    },
  ];

  return (
    <Card
      className="st-team-card"
      title={
        <Space wrap size={[6, 6]}>
          <span>{team.name}</span>
          <Tag className="mono st-code-tag">{team.code || 'Không có mã'}</Tag>
          {team.isTriageQueue && <StatusTag tone="info" label="Hàng đợi phân loại" />}
        </Space>
      }
      extra={
        <Button icon={<EditOutlined />} onClick={() => onEdit(team)} aria-label={`Sửa đội ${team.name}`}>
          Sửa
        </Button>
      }
    >
      {removeFailure && <Alert type="error" showIcon message={removeFailure} style={{ marginBottom: 12 }} />}
      <Table<SupportTeamMemberDto>
        rowKey="userId"
        size="small"
        columns={columns}
        dataSource={team.members}
        pagination={false}
        scroll={{ x: 'max-content' }}
        locale={{ emptyText: 'Đội chưa có thành viên.' }}
      />
      <AddMemberRow team={team} staff={staff} staffLoading={staffLoading} staffFailed={staffFailed} />
    </Card>
  );
}

function AddMemberRow({ team, staff, staffLoading, staffFailed }: Omit<SupportTeamCardProps, 'onEdit'>) {
  const add = useAddTeamMember();
  const [userId, setUserId] = useState<string | undefined>();
  const [isLead, setIsLead] = useState(false);
  const failure = add.isError ? describeSupportTeamError(add.error, addMessages) : null;
  const memberIds = new Set(team.members.map((member) => member.userId));
  const options = (staff ?? [])
    .filter((entry) => !memberIds.has(entry.userId))
    .map((entry) => ({ value: entry.userId, label: entry.fullName ?? entry.userId }));

  const handleAdd = () => {
    if (!userId) return;
    add.mutate({ teamId: team.id, payload: { userId, isLead } }, {
      onSuccess: () => {
        setUserId(undefined);
        setIsLead(false);
      },
    });
  };

  return (
    <div className="st-add-member">
      {failure && <Alert type="error" showIcon message={failure} style={{ marginBottom: 12 }} />}
      {staffFailed && <Alert type="warning" showIcon message="Không tải được danh sách nhân sự để thêm thành viên." style={{ marginBottom: 12 }} />}
      <div className="st-add-member-controls">
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="Chọn nhân sự để thêm"
          value={userId}
          onChange={setUserId}
          options={options}
          loading={staffLoading}
          disabled={staffFailed || add.isPending}
          notFoundContent="Không còn nhân sự nào để thêm."
          className="st-add-member-select"
          aria-label={`Thêm thành viên vào ${team.name}`}
        />
        <Checkbox checked={isLead} onChange={(event) => setIsLead(event.target.checked)} disabled={add.isPending}>
          Đặt làm Trưởng nhóm
        </Checkbox>
        <Button type="primary" icon={<UserAddOutlined />} onClick={handleAdd} disabled={!userId} loading={add.isPending}>
          Thêm
        </Button>
      </div>
      <Typography.Paragraph type="secondary" className="st-add-member-hint">
        Chỉ Kỹ thuật viên hoặc Quản trị viên mới tham gia đội được.
      </Typography.Paragraph>
    </div>
  );
}
