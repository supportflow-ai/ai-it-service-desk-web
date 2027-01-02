import type { QueryClient } from '@tanstack/react-query';

const activeQueryClients = new Set<QueryClient>();

export function registerTestQueryClient(queryClient: QueryClient) {
  activeQueryClients.add(queryClient);
}

export async function cleanupTestQueryClients() {
  const clients = Array.from(activeQueryClients);
  activeQueryClients.clear();
  await Promise.all(clients.map((client) => client.cancelQueries()));
  clients.forEach((client) => client.clear());
}
