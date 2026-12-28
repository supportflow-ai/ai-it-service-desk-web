import type { SecurityAuditQuery } from '../model/account.types';

export const accountKeys = {
  all: (sessionVersion: number) => ['account', sessionVersion] as const,
  sessions: (sessionVersion: number) => ['account', sessionVersion, 'sessions'] as const,
  securityEvents: (sessionVersion: number, query: SecurityAuditQuery) =>
    ['account', sessionVersion, 'security-events', query] as const,
};
