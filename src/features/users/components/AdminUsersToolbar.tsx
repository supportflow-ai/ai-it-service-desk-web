import { Input, Radio, Select } from 'antd';
import type { Role } from '@/features/auth';
import type { DepartmentDto } from '../model/user.types';

interface AdminUsersToolbarProps {
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: (value: string) => void;
  roleFilter: 'All' | Role;
  onRoleFilterChange: (role: 'All' | Role) => void;
  departments: DepartmentDto[];
  departmentsLoading?: boolean;
  departmentFilter: string | undefined;
  onDepartmentFilterChange: (departmentId: string | undefined) => void;
}

/** Thanh tìm kiếm, lọc vai trò và lọc phòng ban co giãn gọn ở mọi độ rộng (360–1920 px). */
export function AdminUsersToolbar({
  searchInput,
  onSearchInputChange,
  onSearchSubmit,
  roleFilter,
  onRoleFilterChange,
  departments,
  departmentsLoading,
  departmentFilter,
  onDepartmentFilterChange,
}: AdminUsersToolbarProps) {
  return (
    <div className="ua-toolbar">
      <Input.Search
        allowClear
        aria-label="Tìm theo email hoặc họ tên"
        placeholder="Tìm theo email hoặc họ tên"
        value={searchInput}
        onChange={(e) => onSearchInputChange(e.target.value)}
        onSearch={(val) => onSearchSubmit(val.trim())}
        className="ua-toolbar-search"
      />
      <Select
        allowClear
        aria-label="Lọc theo phòng ban"
        placeholder="Tất cả phòng ban"
        loading={departmentsLoading}
        value={departmentFilter}
        onChange={(value: string | undefined) => onDepartmentFilterChange(value)}
        className="ua-toolbar-dept"
        options={departments.map((dept) => ({
          value: dept.id,
          label: `${dept.name} (${dept.code})`,
        }))}
        showSearch
        optionFilterProp="label"
      />
      <Radio.Group
        aria-label="Lọc theo vai trò"
        value={roleFilter}
        onChange={(e) => onRoleFilterChange(e.target.value as 'All' | Role)}
        optionType="button"
        buttonStyle="solid"
        className="ua-toolbar-roles"
      >
        <Radio.Button value="All">Tất cả</Radio.Button>
        <Radio.Button value="Requester">Người yêu cầu</Radio.Button>
        <Radio.Button value="Agent">Kỹ thuật viên</Radio.Button>
        <Radio.Button value="Admin">Quản trị viên</Radio.Button>
      </Radio.Group>
    </div>
  );
}
