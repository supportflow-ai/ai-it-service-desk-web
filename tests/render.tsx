import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import type { ReactNode } from 'react';
import { AuthProvider } from '@/features/auth';
import { registerTestQueryClient } from './queryClientRegistry';

export function createTestWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } });
  registerTestQueryClient(queryClient);
  function Wrapper({ children }: { children: ReactNode }) {
    return <ConfigProvider theme={{ token: { motion: false } }}><QueryClientProvider client={queryClient}>
      <AntApp><AuthProvider>{children}</AuthProvider></AntApp>
    </QueryClientProvider></ConfigProvider>;
  }
  return { queryClient, Wrapper };
}
