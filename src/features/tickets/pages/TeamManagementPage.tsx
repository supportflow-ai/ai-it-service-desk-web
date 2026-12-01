import { useState } from 'react';
import { Alert, Button, Empty, Spin, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ErrorState } from '@/shared/ui/ErrorState';
import type { SupportTeamDto } from '../model/ticket.types';
import { useSupportTeams } from '../hooks/useSupportTeams';
import { useStaffDirectory } from '../hooks/useStaffDirectory';
import { SupportTeamCard } from '../components/SupportTeamCard';
import { SupportTeamFormDialog } from '../components/SupportTeamFormDialog';

/** Admin: create and edit support teams and manage who belongs to them. */
export function TeamManagementPage() {
  const teams = useSupportTeams();
  const staff = useStaffDirectory();
  const [dialogOpen, setDialogOpen] = useState(false);
  // Kept after the dialog closes, so it does not flip to "create" while it fades out.
  const [editing, setEditing] = useState<SupportTeamDto | null>(null);

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };
  const openEdit = (team: SupportTeamDto) => {
    setEditing(team);
    setDialogOpen(true);
  };

  return (
    <div style={{ maxWidth: 1000, margin: '24px auto', padding: '0 16px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 8 }}>
        <Typography.Title level={2} style={{ margin: 0 }}>Quản lý đội hỗ trợ</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo đội</Button>
      </div>
      <Typography.Paragraph type="secondary">
        Tạo đội, đặt Trưởng nhóm và chọn thành viên. Trưởng nhóm được phân công và chuyển đội cho ticket của đội mình.
      </Typography.Paragraph>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="Danh sách chỉ hiện các đội đang hoạt động. Đội đã tắt không còn ở đây."
      />

      {teams.error && (
        <div style={{ marginBottom: 16 }}>
          <ErrorState error={teams.error} onRetry={() => { void teams.refetch(); }} />
        </div>
      )}

      {teams.isPending && !teams.error ? (
        <div style={{ textAlign: 'center', padding: 48 }}><Spin /></div>
      ) : (
        teams.data && (teams.data.length === 0 ? (
          <Empty description="Chưa có đội hỗ trợ nào." />
        ) : (
          teams.data.map((team) => (
            <SupportTeamCard
              key={team.id}
              team={team}
              staff={staff.data}
              staffLoading={staff.isPending}
              staffFailed={!!staff.error}
              onEdit={openEdit}
            />
          ))
        ))
      )}

      <SupportTeamFormDialog open={dialogOpen} team={editing} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
