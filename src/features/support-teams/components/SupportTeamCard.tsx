import type { UserDirectoryEntry } from '@/features/users';
import { useMemo, useState } from 'react';
import { Alert, Button, Card, Checkbox, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { EditOutlined, UserAddOutlined } from '@ant-design/icons';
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
      render: (_: unknown, member) => (member.isLead ? <Tag color="gold">Trưởng nhóm</Tag> : <Tag>Thành viên</Tag>),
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
      title={
        <Space wrap>
          <span>{team.name}</span>
          <Tag>{team.code || 'Không có mã'}</Tag>
          {team.isTriageQueue && <Tag color="purple">Hàng đợi phân loại</Tag>}
        </Space>
      }
      extra={
        <Button icon={<EditOutlined />} onClick={() => onEdit(team)} aria-label={`Sửa đội ${team.name}`}>
          Sửa
        </Button>
      }
      style={{ marginBottom: 16 }}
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
    <div style={{ marginTop: 16 }}>
      {failure && <Alert type="error" showIcon message={failure} style={{ marginBottom: 12 }} />}
      {staffFailed && <Alert type="warning" showIcon message="Không tải được danh sách nhân sự để thêm thành viên." style={{ marginBottom: 12 }} />}
      <Space wrap>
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
          style={{ minWidth: 260 }}
          aria-label={`Thêm thành viên vào ${team.name}`}
        />
        <Checkbox checked={isLead} onChange={(event) => setIsLead(event.target.checked)} disabled={add.isPending}>
          Đặt làm Trưởng nhóm
        </Checkbox>
        <Button type="primary" icon={<UserAddOutlined />} onClick={handleAdd} disabled={!userId} loading={add.isPending}>
          Thêm
        </Button>
      </Space>
      <Typography.Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0, fontSize: 13 }}>
        Chỉ Kỹ thuật viên hoặc Quản trị viên mới tham gia đội được.
      </Typography.Paragraph>
    </div>
  );
}
