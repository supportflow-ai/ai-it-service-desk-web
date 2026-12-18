export { TicketListPage, TicketDetailPage, CreateTicketPage, TicketWorkspacePage, AgentQueuePage } from './pages/lazyPages';
export { RequesterDashboard } from './components/queue/RequesterDashboard';
export { TicketStatusTag } from './components/details/TicketStatusTag';
export { useTickets } from './hooks/useTicketQueries';
export { useTicket } from './hooks/useTicketQueries';
export { useCreateTicket } from './hooks/useCreateTicket';
export { TicketCategory } from './model/ticket.types';
export { ticketCategoryLabels } from './model/ticketCategories';
export type { TicketDto, CreateTicketPayload, TicketStatus, TransferTicketTeamPayload } from './model/ticket.types';
