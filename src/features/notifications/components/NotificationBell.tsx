import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useUnreadNotificationCount } from '../hooks/useNotifications';
import { visibleData } from '@/shared/api/httpError';
import type { NotificationFilterMode } from './NotificationDrawer';

const NotificationDrawer = lazy(() =>
  import('./NotificationDrawer').then((m) => ({ default: m.NotificationDrawer })),
);

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [filter, setFilter] = useState<NotificationFilterMode>('all');
  const [page, setPage] = useState(1);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const shouldRestoreFocusRef = useRef(false);
  const wasOpenRef = useRef(false);
  const restoreFocusTimerRef = useRef<number | null>(null);

  const unreadQuery = useUnreadNotificationCount();
  const unreadCount = visibleData(unreadQuery.data, unreadQuery.error)?.count ?? 0;

  const restoreFocusToBell = useCallback(() => {
    if (!shouldRestoreFocusRef.current) return;
    shouldRestoreFocusRef.current = false;
    if (restoreFocusTimerRef.current !== null) {
      window.clearTimeout(restoreFocusTimerRef.current);
    }
    restoreFocusTimerRef.current = window.setTimeout(() => {
      restoreFocusTimerRef.current = null;
      bellButtonRef.current?.focus({ preventScroll: true });
    }, 0);
  }, []);

  useEffect(() => {
    return () => {
      if (restoreFocusTimerRef.current !== null) {
        window.clearTimeout(restoreFocusTimerRef.current);
        restoreFocusTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      restoreFocusToBell();
    }
    wasOpenRef.current = open;
  }, [open, restoreFocusToBell]);

  const handleOpen = () => {
    shouldRestoreFocusRef.current = true;
    setHasOpened(true);
    setPage(1);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleNavigateAway = () => {
    shouldRestoreFocusRef.current = false;
    setOpen(false);
  };

  const handleAfterOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      restoreFocusToBell();
    }
  };

  const ariaLabel = unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo';

  return (
    <>
      <Badge count={unreadCount} overflowCount={99} size="small" offset={[-4, 4]}>
        <Button
          ref={bellButtonRef}
          type="text"
          className="app-header-icon-btn nf-bell-btn"
          icon={<BellOutlined />}
          onClick={handleOpen}
          title={ariaLabel}
          aria-label={ariaLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
        />
      </Badge>

      {hasOpened && (
        <Suspense fallback={null}>
          <NotificationDrawer
            open={open}
            filter={filter}
            page={page}
            fallbackUnreadCount={unreadCount}
            onFilterChange={(nextFilter) => {
              setFilter(nextFilter);
              setPage(1);
            }}
            onPageChange={setPage}
            onClose={handleClose}
            onNavigateAway={handleNavigateAway}
            onAfterOpenChange={handleAfterOpenChange}
          />
        </Suspense>
      )}
    </>
  );
}
