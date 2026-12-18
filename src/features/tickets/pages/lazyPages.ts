import { lazy } from 'react';

export const TicketListPage = lazy(() => import('./TicketListPage').then(module => ({ default: module.TicketListPage })));
export const TicketDetailPage = lazy(() => import('./TicketDetailPage').then(module => ({ default: module.TicketDetailPage })));
export const CreateTicketPage = lazy(() => import('./CreateTicketPage').then(module => ({ default: module.CreateTicketPage })));
export const TicketWorkspacePage = lazy(() => import('./TicketWorkspacePage').then(module => ({ default: module.TicketWorkspacePage })));
export const AgentQueuePage = lazy(() => import('./AgentQueuePage').then(module => ({ default: module.AgentQueuePage })));
