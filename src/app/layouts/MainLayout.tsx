import { useEffect, useRef, useState } from 'react';
import { Avatar, Button, Input, Layout, Menu, Typography } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  BookOutlined,
  CheckSquareOutlined,
  KeyOutlined,
  LogoutOutlined,
  PlusCircleOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  SettingOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { formatUserInitials, getSafeAvatarSrc } from '@/features/account';
import { ChangePasswordModal, useAuth } from '@/features/auth';
import type { Role } from '@/features/auth';
import { NotificationBell } from '@/features/notifications';
import { SupportFlowBrand } from '@/shared/brand';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { getNavigation } from '../navigation/navigationConfig';
import { useThemeMode } from '../providers/themeMode';
import { routeConfig } from '../router/routeConfig';
import { ThemeSwitch } from './ThemeSwitch';

const { Sider, Header, Content } = Layout;
const { Text } = Typography;

const MOBILE_QUERY = '(max-width: 575.98px)';
const roleLabels: Record<Role, string> = { Admin: 'Quản trị viên', Agent: 'Kỹ thuật viên', Requester: 'Người yêu cầu' };
const roleOrder: readonly Role[] = ['Admin', 'Agent', 'Requester'];
const menuIcons: Partial<Record<string, ReactNode>> = {
  [routeConfig.home.path]: <AppstoreOutlined />,
  [routeConfig.create.path]: <PlusCircleOutlined />,
  [routeConfig.tickets.path]: <CheckSquareOutlined />,
  [routeConfig.workspace.path]: <UnorderedListOutlined />,
  [routeConfig.knowledge.path]: <BookOutlined />,
  [routeConfig.knowledgeAdmin.path]: <BookOutlined />,
  [routeConfig.admin.path]: <SettingOutlined />,
  [routeConfig.securityAudit.path]: <SafetyCertificateOutlined />,
  [routeConfig.supportTeams.path]: <TeamOutlined />,
  [routeConfig.departments.path]: <ApartmentOutlined />,
  [routeConfig.reports.path]: <BarChartOutlined />,
};

function readIsMobile() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MOBILE_QUERY).matches;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(readIsMobile);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const query = window.matchMedia(MOBILE_QUERY);
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    query.addEventListener('change', onChange);
    setIsMobile(query.matches);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isMobile;
}

export function MainLayout() {
  const { user, logout } = useAuth();
  const { resolved } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();
  const [openPasswordModal, setOpenPasswordModal] = useState(false);
  // Below the `lg` breakpoint (tablet) the sidebar folds to icons so the page keeps its width.
  const [collapsed, setCollapsed] = useState(false);
  const passwordButtonRef = useRef<HTMLButtonElement>(null);
  const wasPasswordModalOpenRef = useRef(false);

  useEffect(() => {
    if (wasPasswordModalOpenRef.current && !openPasswordModal) {
      const active = document.activeElement;
      if (!active || active === document.body || active === document.documentElement) {
        passwordButtonRef.current?.focus();
      }
    }
    wasPasswordModalOpenRef.current = openPasswordModal;
  }, [openPasswordModal]);

  const roleText = roleOrder.filter((role) => user?.roles.includes(role)).map((role) => roleLabels[role]).join(' · ');
  // The menu, and its order, come from the role-based navigation: nothing is added per screen here.
  const menuItems = getNavigation(user?.roles ?? []).map((item) => ({
    key: item.key,
    label: item.label,
    icon: menuIcons[item.key] ?? <CheckSquareOutlined />,
  }));

  const selectedKey = menuItems.find(
    (item) => location.pathname === item.key || (item.key !== '/' && location.pathname.startsWith(`${item.key}/`)),
  )?.key ?? location.pathname;

  return (
    <Layout className="app-shell">
      <Sider
        className="app-shell-sider"
        width={220}
        collapsedWidth={isMobile ? 56 : 72}
        breakpoint="lg"
        collapsed={collapsed}
        onBreakpoint={setCollapsed}
        theme={resolved}
      >
        <div className={collapsed ? 'app-shell-brand app-shell-brand--compact' : 'app-shell-brand'}>
          <Link
            to="/"
            aria-label="SupportFlow – Trang chủ"
            className={collapsed ? 'app-shell-brand-link app-shell-brand-link--compact' : 'app-shell-brand-link'}
          >
            <SupportFlowBrand compact={collapsed} />
          </Link>
          {!collapsed && (
            <div className="app-shell-brand-subtitle">
              Hệ thống hỗ trợ IT nội bộ
            </div>
          )}
        </div>

        <div className="app-shell-sider-menu">
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems}
            inlineCollapsed={collapsed}
            onClick={({ key }) => navigate(key)}
          />
        </div>

        {user && !collapsed && (
          <div className="app-shell-sider-user">
            <div className="app-shell-sider-user-name">
              {user.fullName ?? user.email}
            </div>
            <div className="app-shell-sider-user-roles" data-testid="current-roles">
              {roleText || 'Chưa có vai trò'}
            </div>
          </div>
        )}
      </Sider>

      <Layout className="app-shell-main">
        <Header className="app-shell-header">
          {/* No search endpoint exists yet, so it stays locked and says so. */}
          <div className="app-header-search" title="Chưa hỗ trợ tìm kiếm">
            <Input
              disabled
              aria-label="Tìm kiếm (chưa hỗ trợ)"
              prefix={<SearchOutlined className="app-header-search-icon" />}
              placeholder="Tìm kiếm: chưa hỗ trợ"
              className="app-header-search-input"
            />
          </div>

          <div className="app-header-actions">
            <ThemeSwitch />
            {user && <NotificationBell />}
            <Text className="app-greeting">
              Xin chào, <b>{user?.fullName ?? user?.email}</b>
            </Text>
            {user && (
              <Button
                className="app-header-action-btn app-header-compact-btn"
                size="small"
                onClick={() => navigate(routeConfig.securitySettings.path)}
                aria-label="Hồ sơ & Bảo mật"
                title="Hồ sơ & Bảo mật"
                icon={
                  <Avatar
                    size={18}
                    src={getSafeAvatarSrc(user.avatarUrl)}
                    alt=""
                  >
                    {formatUserInitials(user.fullName, user.email)}
                  </Avatar>
                }
              >
                Bảo mật
              </Button>
            )}
            <Button
              ref={passwordButtonRef}
              className="app-header-action-btn app-header-compact-btn"
              icon={<KeyOutlined />}
              onClick={() => setOpenPasswordModal(true)}
              aria-label="Đổi mật khẩu"
              title="Đổi mật khẩu"
              size="small"
            >
              Đổi mật khẩu
            </Button>
            <Button
              className="app-header-action-btn app-header-logout-btn"
              icon={<LogoutOutlined />}
              onClick={logout}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              danger
              size="small"
            >
              Đăng xuất
            </Button>
          </div>
        </Header>

        <Content className="app-shell-content">
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </Content>
      </Layout>

      <ChangePasswordModal open={openPasswordModal} onClose={() => setOpenPasswordModal(false)} />
    </Layout>
  );
}
