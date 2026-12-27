import { useState } from 'react';
import { Alert, Button, Empty, Spin, Tabs, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { ErrorState } from '@/shared/ui/ErrorState';
import { visibleData } from '@/shared/api/httpError';
import type { SupportTeamDto } from '../model/team.types';
import { useSupportTeams } from '../hooks/useSupportTeams';
import { useStaffDirectory } from '@/features/users';
import { RoutingRulesCard } from '../components/RoutingRulesCard';
import { SupportTeamCard } from '../components/SupportTeamCard';
import { SupportTeamFormDialog } from '../components/SupportTeamFormDialog';

/** Admin: create and edit support teams, manage members, and configure category routing rules. */
export function TeamManagementPage() {
  const teams = useSupportTeams();
  const teamsData = visibleData(teams.data, teams.error);
  const staff = useStaffDirectory();
  const [activeTab, setActiveTab] = useState('teams');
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
    <div className="st-page">
      <div className="st-hero">
        <div className="st-hero-top">
          <div className="st-hero-title-wrap">
            <Typography.Title level={2} className="st-hero-title">Quản lý đội hỗ trợ</Typography.Title>
          </div>
          {activeTab === 'teams' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>Tạo đội</Button>
          )}
        </div>
        <Typography.Paragraph type="secondary" className="st-hero-desc">
          Tạo đội, đặt Trưởng nhóm, chọn thành viên và cấu hình quy tắc định tuyến tự động theo danh mục sự cố.
        </Typography.Paragraph>
      </div>

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'teams',
            label: 'Đội hỗ trợ',
            children: (
              <div className="st-team-list">
                <Alert
                  className="st-info-note"
                  type="info"
                  showIcon
                  message="Danh sách chỉ hiện các đội đang hoạt động. Đội đã tắt không còn ở đây."
                />

                {teams.error && (
                  <div>
                    <ErrorState error={teams.error} onRetry={() => { void teams.refetch(); }} />
                  </div>
                )}

                {teams.isPending && !teams.error ? (
                  <div className="st-loader"><Spin /></div>
                ) : (
                  teamsData && (teamsData.length === 0 ? (
                    <Empty description="Chưa có đội hỗ trợ nào." />
                  ) : (
                    teamsData.map((team) => (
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
              </div>
            ),
          },
          {
            key: 'routing-rules',
            label: 'Quy tắc định tuyến',
            children: (
              <RoutingRulesCard
                teams={teamsData ?? []}
                teamsLoading={teams.isPending}
              />
            ),
          },
        ]}
      />

      <SupportTeamFormDialog open={dialogOpen} team={editing} onClose={() => setDialogOpen(false)} />
    </div>
  );
}
