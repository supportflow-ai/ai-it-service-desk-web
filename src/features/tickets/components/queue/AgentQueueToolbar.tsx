import { Button, Input, Select, Typography } from 'antd';
import { hasAnyRole, useAuth } from '@/features/auth';
import { visibleData } from '@/shared/api/httpError';
import { useSupportTeams } from '@/features/support-teams';
import { useStaffDirectory } from '@/features/users';
import type { AgentQueueFilters } from '../../model/ticket.types';
import { agentQueueScopeDescription, agentQueueScopes, agentQueueStatusOptions } from '../../model/queue/agentQueue';
import { ticketCategoryLabels } from '../../model/ticketCategories';
import { ticketPriorityLabels } from '../../model/ticketPriority';
import { slaQueueOptions } from '../../model/sla';
import { ticketStatusMeta } from '../../model/ticketStatus';
import { TicketCategory, TicketPriority } from '../../model/ticket.types';

interface AgentQueueToolbarProps {
  filters: AgentQueueFilters;
  totalCount: number | undefined;
  onChange: (
    patch: Partial<
      Pick<
        AgentQueueFilters,
        'scope' | 'status' | 'category' | 'priority' | 'slaStatus' | 'sortByPriority' | 'query' | 'teamId' | 'assigneeId'
      >
    >,
  ) => void;
}

type QueueSort = 'newest' | 'priority';

const statusOptions = agentQueueStatusOptions.map((status) => ({ value: status, label: ticketStatusMeta[status].label }));
const categoryOptions = Object.values(TicketCategory).map((category) => ({ value: category, label: ticketCategoryLabels[category] }));
const priorityOptions = Object.values(TicketPriority).map((priority) => ({ value: priority, label: ticketPriorityLabels[priority] }));
const sortOptions: { value: QueueSort; label: string }[] = [
  { value: 'newest', label: 'Sắp xếp: mới tạo trước' },
  { value: 'priority', label: 'Sắp xếp: ưu tiên cao trước' },
];

function tabStyle(active: boolean) {
  return {
    borderRadius: 0,
    borderBottom: active ? '2px solid var(--action-primary)' : '2px solid transparent',
    color: active ? 'var(--action-primary)' : 'var(--text-muted)',
    fontWeight: 600,
    padding: '8px 14px',
    height: 'auto',
    flexShrink: 0,
  };
}

export function AgentQueueToolbar({ filters, totalCount, onChange }: AgentQueueToolbarProps) {
  const { user } = useAuth();
  const seesAll = hasAnyRole(user?.roles ?? [], ['Admin']);
  const teams = useSupportTeams();
  const staff = useStaffDirectory();
  const activeScope = agentQueueScopes.find((item) => item.scope === filters.scope);
  const teamOptions = (visibleData(teams.data, teams.error) ?? []).map((team) => ({
    value: team.id,
    label: team.name,
  }));
  const assigneeOptions = (visibleData(staff.data, staff.error) ?? []).map((entry) => ({
    value: entry.userId,
    label: entry.fullName?.trim() || entry.userId.slice(0, 8),
  }));
  const hasActiveFilter = filters.status !== null
    || filters.category !== null
    || filters.priority !== null
    || filters.slaStatus !== null
    || filters.query !== ''
    || filters.teamId !== null
    || filters.assigneeId !== null
    || filters.sortByPriority;

  return (
    <div className="tk-queue-toolbar">
      <div role="tablist" aria-label="Phạm vi hàng đợi" className="tk-queue-tabs">
        {agentQueueScopes.map(({ scope, label }) => {
          const active = scope === filters.scope;
          return (
            <Button
              key={scope}
              type="text"
              role="tab"
              aria-selected={active}
              className={`tk-queue-tab${active ? ' tk-queue-tab--active' : ''}`}
              onClick={() => onChange({ scope })}
              style={tabStyle(active)}
            >
              {label}{active && totalCount !== undefined ? ` (${totalCount})` : ''}
            </Button>
          );
        })}
      </div>
      {activeScope && (
        <div className="tk-queue-scope-row">
          <Typography.Text type="secondary" className="tk-queue-scope-desc">
            {agentQueueScopeDescription(activeScope.scope, seesAll)}
          </Typography.Text>
          {hasActiveFilter && (
            <Button
              size="small"
              type="link"
              className="tk-clear-filters-btn"
              onClick={() => onChange({
                status: null,
                category: null,
                priority: null,
                slaStatus: null,
                sortByPriority: false,
                query: '',
                teamId: null,
                assigneeId: null,
              })}
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      )}

      <div className="tk-queue-search-row">
        <Input.Search
          key={`queue-q-${filters.query}`}
          aria-label="Tìm trong hàng đợi"
          allowClear
          maxLength={200}
          defaultValue={filters.query}
          placeholder="Tìm theo mã ticket hoặc tiêu đề"
          onSearch={(value) => onChange({ query: value.trim() })}
        />
      </div>

      <div className="tk-queue-filters">
        <Select
          aria-label="Trạng thái"
          allowClear
          virtual={false}
          placeholder="Trạng thái: Tất cả"
          style={{ width: '100%' }}
          value={filters.status ?? undefined}
          options={statusOptions}
          onChange={(value?: AgentQueueFilters['status']) => onChange({ status: value ?? null })}
        />
        <Select
          aria-label="Danh mục"
          allowClear
          virtual={false}
          placeholder="Danh mục: Tất cả"
          style={{ width: '100%' }}
          value={filters.category ?? undefined}
          options={categoryOptions}
          onChange={(value?: AgentQueueFilters['category']) => onChange({ category: value ?? null })}
        />
        <Select
          aria-label="Ưu tiên"
          allowClear
          virtual={false}
          placeholder="Ưu tiên: Tất cả"
          style={{ width: '100%' }}
          value={filters.priority ?? undefined}
          options={priorityOptions}
          onChange={(value?: AgentQueueFilters['priority']) => onChange({ priority: value ?? null })}
        />
        <Select
          aria-label="SLA"
          allowClear
          virtual={false}
          placeholder="SLA: Tất cả"
          style={{ width: '100%' }}
          value={filters.slaStatus ?? undefined}
          options={[...slaQueueOptions]}
          onChange={(value?: AgentQueueFilters['slaStatus']) => onChange({ slaStatus: value ?? null })}
        />
        <Select<string>
          aria-label="Đội hỗ trợ"
          allowClear
          showSearch
          optionFilterProp="label"
          virtual={false}
          loading={teams.isPending}
          placeholder="Đội hỗ trợ: Tất cả"
          style={{ width: '100%' }}
          value={filters.teamId ?? undefined}
          options={teamOptions}
          notFoundContent={teams.isError ? 'Chưa tải được danh sách đội' : 'Không có đội phù hợp'}
          onChange={(value?: string) => onChange({ teamId: value ?? null })}
        />
        <Select<string>
          aria-label="Người phụ trách"
          allowClear
          showSearch
          optionFilterProp="label"
          virtual={false}
          loading={staff.isPending}
          placeholder="Phụ trách: Tất cả"
          style={{ width: '100%' }}
          value={filters.assigneeId ?? undefined}
          options={assigneeOptions}
          notFoundContent={staff.error ? 'Chưa tải được danh sách nhân sự' : 'Không có nhân sự phù hợp'}
          onChange={(value?: string) => onChange({ assigneeId: value ?? null })}
        />
        <Select<QueueSort>
          aria-label="Sắp xếp"
          virtual={false}
          style={{ width: '100%' }}
          value={filters.sortByPriority ? 'priority' : 'newest'}
          options={sortOptions}
          onChange={(value) => onChange({ sortByPriority: value === 'priority' })}
        />
      </div>
    </div>
  );
}
