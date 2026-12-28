import { Tabs, Typography } from 'antd';
import { useSearchParams } from 'react-router-dom';
import { MfaSection } from '../components/MfaSection';
import { ProfileSection } from '../components/ProfileSection';
import { SecurityEventsSection } from '../components/SecurityEventsSection';
import { SessionsSection } from '../components/SessionsSection';

const VALID_TABS = new Set(['profile', 'mfa', 'sessions', 'events']);

export function SecuritySettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') ?? 'profile';
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : 'profile';

  const handleTabChange = (key: string) => {
    setSearchParams(key === 'profile' ? {} : { tab: key }, { replace: true });
  };

  return (
    <section className="sf-account-page" aria-labelledby="security-settings-title">
      <header className="sf-account-header">
        <Typography.Title id="security-settings-title" level={2} className="sf-account-title">
          Hồ sơ & Bảo mật
        </Typography.Title>
        <Typography.Paragraph className="sf-account-subtitle">
          Quản lý thông tin cá nhân, ảnh đại diện, xác thực hai lớp (MFA), phiên đăng nhập và sự kiện bảo mật.
        </Typography.Paragraph>
      </header>
      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        items={[
          {
            key: 'profile',
            label: 'Hồ sơ & Avatar',
            children: <ProfileSection />,
          },
          {
            key: 'mfa',
            label: 'Xác thực hai lớp (MFA)',
            children: <MfaSection />,
          },
          {
            key: 'sessions',
            label: 'Phiên hoạt động',
            children: <SessionsSection active={activeTab === 'sessions'} />,
          },
          {
            key: 'events',
            label: 'Sự kiện bảo mật',
            children: <SecurityEventsSection active={activeTab === 'events'} />,
          },
        ]}
      />
    </section>
  );
}
