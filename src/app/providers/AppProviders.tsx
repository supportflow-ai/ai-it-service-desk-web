import '@ant-design/v5-patch-for-react-19';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { useMemo, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/features/auth';
import { shouldRetryQuery } from '@/shared/api/httpError';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { getAntTheme } from './antTheme';
import { ThemeModeProvider } from './ThemeModeProvider';
import { useThemeMode } from './themeMode';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetryQuery,
      // Several agents work the same tickets: keep reads fresh, so a queue or ticket seen again
      // (or a tab brought back) shows other people's changes instead of a copy up to minutes old.
      staleTime: 30 * 1000,
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function readReducedMotion() {
  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia?.(REDUCED_MOTION_QUERY);
  query?.addEventListener('change', onChange);
  return () => query?.removeEventListener('change', onChange);
}

interface AppProvidersProps {
  children: ReactNode;
}

function ThemedConfigProvider({ children }: AppProvidersProps) {
  const { resolved } = useThemeMode();
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, readReducedMotion);
  const antTheme = useMemo(() => getAntTheme(resolved, reducedMotion), [resolved, reducedMotion]);
  return <ConfigProvider locale={viVN} theme={antTheme}>{children}</ConfigProvider>;
}

/**
 * App-level providers wrapping the entire application.
 * ThemeModeProvider + ConfigProvider: light/dark mode and the Ant Design theme for it.
 * QueryClientProvider: TanStack Query server-state management.
 * AuthProvider: Global authentication state.
 */
export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ErrorBoundary>
      <ThemeModeProvider>
        <ThemedConfigProvider>
          <QueryClientProvider client={queryClient}>
            <AntApp>
              <AuthProvider>
                {children}
              </AuthProvider>
            </AntApp>
          </QueryClientProvider>
        </ThemedConfigProvider>
      </ThemeModeProvider>
    </ErrorBoundary>
  );
}
