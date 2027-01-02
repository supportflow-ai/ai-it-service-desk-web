import { useMemo, useRef, useState } from 'react';
import {
  Alert,
  App as AntApp,
  Button,
  Card,
  Popconfirm,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useAuth } from '@/features/auth';
import { ErrorState } from '@/shared/ui/ErrorState';
import { visibleData } from '@/shared/api/httpError';
import { StatusTag } from '@/shared/ui/StatusTag';
import { useCategoryRoutingRules, useTicketCategories } from '../hooks/useSupportTeams';
import { useDeleteRoutingRule, useUpsertRoutingRule } from '../hooks/useSupportTeamWrites';
import { describeSupportTeamError } from '../lib/supportTeamErrorMessage';
import type { CategoryRoutingRuleDto, SupportTeamDto } from '../model/team.types';
import { RoutingRuleModal } from './RoutingRuleModal';

interface RoutingRuleRow {
  categoryId: string;
  categoryName: string;
  categoryDescription: string | null;
  rule: CategoryRoutingRuleDto | null;
}

interface RoutingRulesCardProps {
  teams: SupportTeamDto[];
  teamsLoading?: boolean;
}

function formatUpdatedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
  }).format(date);
}

export function RoutingRulesCard({ teams, teamsLoading }: RoutingRulesCardProps) {
  const { message } = AntApp.useApp();
  const { user } = useAuth();
  const isAdmin = Boolean(user?.roles.includes('Admin'));

  const rulesQuery = useCategoryRoutingRules();
  const categoriesQuery = useTicketCategories();
  const upsertMutation = useUpsertRoutingRule();
  const deleteMutation = useDeleteRoutingRule();

  const [editing, setEditing] = useState<RoutingRuleRow | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState<string | undefined>(undefined);
  const [isActive, setIsActive] = useState(true);
  const [modalError, setModalError] = useState<string | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const activeTeams = useMemo(() => teams.filter((t) => t.isActive), [teams]);

  const rules = visibleData(rulesQuery.data, rulesQuery.error);
  const categories = visibleData(categoriesQuery.data, categoriesQuery.error);
  const rows = useMemo<RoutingRuleRow[]>(() => {
    const ruleMap = new Map((rules ?? []).map((rule) => [rule.categoryId, rule]));
    const seen = new Set<string>();
    const combined: RoutingRuleRow[] = [];

    for (const category of categories ?? []) {
      seen.add(category.code);
      combined.push({
        categoryId: category.code,
        categoryName: category.name,
        categoryDescription: category.description,
        rule: ruleMap.get(category.code) ?? null,
      });
    }

    for (const rule of rules ?? []) {
      if (seen.has(rule.categoryId)) continue;
      combined.push({
        categoryId: rule.categoryId,
        categoryName: rule.categoryId,
        categoryDescription: null,
        rule,
      });
    }

    return combined;
  }, [categories, rules]);

  const openEdit = (row: RoutingRuleRow, trigger?: HTMLElement | null) => {
    lastTriggerRef.current = trigger ?? null;
    setEditing(row);
    setSelectedTeamId(row.rule?.supportTeamId ?? activeTeams[0]?.id);
    setIsActive(row.rule?.isActive ?? true);
    setModalError(null);
  };

  const closeEdit = () => {
    setEditing(null);
    setSelectedTeamId(undefined);
    setIsActive(true);
    setModalError(null);
  };

  const handleSave = async () => {
    if (!editing || !isAdmin || upsertMutation.isPending) return;
    if (!selectedTeamId) {
      setModalError('Vui lòng chọn đội hỗ trợ.');
      return;
    }
    setModalError(null);
    try {
      const payload = {
        supportTeamId: selectedTeamId,
        isActive,
        ...(typeof editing.rule?.revision === 'number' ? { expectedRevision: editing.rule.revision } : {}),
      };
      await upsertMutation.mutateAsync({ categoryId: editing.categoryId, payload });
      message.success(`Đã lưu quy tắc định tuyến cho danh mục ${editing.categoryId}.`);
      closeEdit();
    } catch (err: unknown) {
      const msg = describeSupportTeamError(err, {
        403: 'Chỉ Quản trị viên mới có quyền cập nhật quy tắc định tuyến.',
        404: 'Không tìm thấy đội hỗ trợ đã chọn. Danh sách đã được làm mới.',
        409: 'Quy tắc định tuyến đã được cập nhật ở nơi khác. Danh sách đã được làm mới, vui lòng mở lại để sửa.',
      });
      if (msg) setModalError(msg);
    }
  };

  const handleDelete = async (categoryId: string) => {
    if (!isAdmin || deleteMutation.isPending) return;
    try {
      await deleteMutation.mutateAsync(categoryId);
      message.success(`Đã xóa quy tắc định tuyến cho danh mục ${categoryId}.`);
    } catch (err: unknown) {
      const msg = describeSupportTeamError(err, {
        403: 'Chỉ Quản trị viên mới có quyền xóa quy tắc định tuyến.',
      });
      if (msg) message.error(msg);
    }
  };

  const columns: ColumnsType<RoutingRuleRow> = [
    {
      title: 'Danh mục',
      key: 'category',
      render: (_: unknown, row) => (
        <Space direction="vertical" size={2}>
          <Space size={8} wrap>
            <Tag className="st-code-tag mono">{row.categoryId}</Tag>
            <Typography.Text strong>{row.categoryName}</Typography.Text>
          </Space>
          {row.categoryDescription && (
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {row.categoryDescription}
            </Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: 'Đội hỗ trợ đích',
      key: 'team',
      render: (_: unknown, row) => {
        if (!row.rule) {
          return <Typography.Text type="secondary">Mặc định (Hàng đợi phân loại)</Typography.Text>;
        }
        return (
          <Space size={6} wrap>
            <Typography.Text>{row.rule.supportTeamName || row.rule.supportTeamId}</Typography.Text>
            {row.rule.supportTeamCode && <Tag className="st-code-tag mono">{row.rule.supportTeamCode}</Tag>}
          </Space>
        );
      },
    },
    {
      title: 'Trạng thái',
      key: 'status',
      width: 150,
      render: (_: unknown, row) => {
        if (!row.rule) return <StatusTag tone="neutral" label="Chưa cấu hình" />;
        return row.rule.isActive
          ? <StatusTag tone="success" label="Đang áp dụng" />
          : <StatusTag tone="warning" label="Tạm tắt" />;
      },
    },
    {
      title: 'Cập nhật gần nhất',
      key: 'updatedAt',
      width: 170,
      render: (_: unknown, row) => (
        row.rule
          ? <span className="mono" style={{ fontSize: 12 }}>{formatUpdatedAt(row.rule.updatedAt)}</span>
          : <Typography.Text type="secondary">—</Typography.Text>
      ),
    },
    ...(isAdmin ? [{
      title: 'Thao tác',
      key: 'actions',
      width: 190,
      render: (_: unknown, row: RoutingRuleRow) => (
        <Space size={8} wrap>
          <Button
            size="small"
            type={row.rule ? 'default' : 'primary'}
            aria-label={`Cấu hình định tuyến ${row.categoryId}`}
            onClick={(e) => openEdit(row, e.currentTarget)}
          >
            {row.rule ? 'Sửa' : 'Cấu hình'}
          </Button>
          {row.rule && (
            <Popconfirm
              title={`Xóa quy tắc định tuyến ${row.categoryId}?`}
              description="Yêu cầu thuộc danh mục này sẽ quay về hàng đợi phân loại mặc định."
              okText="Xóa"
              cancelText="Hủy"
              okButtonProps={{ danger: true }}
              onConfirm={() => { void handleDelete(row.categoryId); }}
            >
              <Button
                size="small"
                danger
                aria-label={`Xóa quy tắc ${row.categoryId}`}
                loading={deleteMutation.isPending && deleteMutation.variables === row.categoryId}
              >
                Xóa
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    }] : []),
  ];

  const loadError = rulesQuery.error ?? categoriesQuery.error;
  const loading = rulesQuery.isFetching || categoriesQuery.isFetching || teamsLoading;

  return (
    <Card title="Quy tắc định tuyến theo danh mục" className="st-team-card">
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <Alert
          className="st-info-note"
          type="info"
          showIcon
          message={
            isAdmin
              ? 'Yêu cầu mới thuộc danh mục đang bật quy tắc sẽ được chuyển thẳng vào đội hỗ trợ tương ứng.'
              : 'Chế độ chỉ xem. Chỉ Quản trị viên mới có thể thay đổi quy tắc định tuyến.'
          }
        />

        {loadError && (
          <ErrorState
            error={loadError}
            onRetry={() => {
              void rulesQuery.refetch();
              void categoriesQuery.refetch();
            }}
          />
        )}

        <Table
          rowKey="categoryId"
          columns={columns}
          dataSource={rows}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={false}
          locale={{
            emptyText: rulesQuery.error
              ? 'Chưa tải được quy tắc định tuyến.'
              : 'Chưa có danh mục nào.',
          }}
        />
      </Space>

      <RoutingRuleModal
        target={editing}
        teams={activeTeams}
        selectedTeamId={selectedTeamId}
        onTeamChange={setSelectedTeamId}
        isActive={isActive}
        onActiveChange={setIsActive}
        error={modalError}
        confirmLoading={upsertMutation.isPending}
        onSave={() => { void handleSave(); }}
        onCancel={closeEdit}
        onAfterClose={() => {
          lastTriggerRef.current?.focus();
          lastTriggerRef.current = null;
        }}
      />
    </Card>
  );
}
