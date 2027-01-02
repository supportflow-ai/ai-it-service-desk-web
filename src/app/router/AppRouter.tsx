import { TicketListPage, TicketDetailPage, CreateTicketPage, TicketWorkspacePage, AgentQueuePage } from '@/features/tickets';
import { lazy, Suspense } from 'react';
import type { ComponentProps } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { hasAnyRole, useAuth, LoginPage, RegisterPage, ForgotPasswordPage, VerifyEmailPage } from '@/features/auth';
import { PageLoader } from '@/shared/ui/PageLoader';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { MainLayout } from '../layouts/MainLayout';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RootRoute } from './RootRoute';
import { routeConfig as routes } from './routeConfig';

const HomePage = lazy(() => import('../pages/HomePage').then((module) => ({ default: module.HomePage })));
const WorkspaceAiPanels = lazy(() => import('../compositions/WorkspaceAiPanels').then((module) => ({ default: module.WorkspaceAiPanels })));
const CreateTicketAiPanel = lazy(() => import('../compositions/CreateTicketAiPanel').then((module) => ({ default: module.CreateTicketAiPanel })));
// The knowledge barrel already exports React.lazy components; wrap them in a function component so React 19 lazy() resolves a valid component type.
const KnowledgeAdminPage = lazy(() => import('@/features/knowledge').then(({ KnowledgeAdminPage: Page }) => ({ default: () => <Page /> })));
const NewArticlePage = lazy(() => import('@/features/knowledge').then(({ NewArticlePage: Page }) => ({ default: () => <Page /> })));
const EditArticlePage = lazy(() => import('@/features/knowledge').then(({ EditArticlePage: Page }) => ({ default: () => <Page /> })));
const ArticleDetailPage = lazy(() => import('@/features/knowledge').then(({ ArticleDetailPage: Page }) => ({ default: () => <Page /> })));
const KnowledgeSearchPage = lazy(() => import('@/features/knowledge').then(({ KnowledgeSearchPage: Page }) => ({ default: (props: ComponentProps<typeof Page>) => <Page {...props} /> })));
const PublishedArticlePage = lazy(() => import('@/features/knowledge').then(({ PublishedArticlePage: Page }) => ({ default: (props: ComponentProps<typeof Page>) => <Page {...props} /> })));
const AdminUsersPage = lazy(() => import('@/features/users').then((feature) => ({ default: feature.AdminUsersPage })));
const DepartmentsPage = lazy(() => import('@/features/users').then((feature) => ({ default: feature.DepartmentsPage })));
const TeamManagementPage = lazy(() => import('@/features/support-teams').then((feature) => ({ default: feature.TeamManagementPage })));
const ReportsPage = lazy(() => import('@/features/reports').then((feature) => ({ default: feature.ReportsPage })));
const SecuritySettingsPage = lazy(() => import('@/features/account').then((feature) => ({ default: feature.SecuritySettingsPage })));
const SecurityAuditPage = lazy(() => import('@/features/audit').then((feature) => ({ default: feature.SecurityAuditPage })));

export function AppRouter() {
  const { user } = useAuth();
  // Every role may raise a request, so the knowledge pages offer the way to one whenever the route allows the viewer.
  const helpPath = hasAnyRole(user?.roles ?? [], routes.create.roles) ? routes.create.path : undefined;
  const protectedPages = [
    { ...routes.tickets, element: <TicketListPage /> },
    { ...routes.ticket, element: <TicketDetailPage /> },
    {
      ...routes.create,
      element: (
        <CreateTicketPage
          aiPanel={(context) => (
            <ErrorBoundary compact fallbackTitle="Không hiển thị được gợi ý AI">
              <Suspense fallback={null}>
                <CreateTicketAiPanel {...context} />
              </Suspense>
            </ErrorBoundary>
          )}
        />
      ),
    },
    { ...routes.workspace, element: <AgentQueuePage /> },
    {
      ...routes.workspaceTicket,
      // The workspace hosts the AI panel without depending on the ai-assistance feature.
      element: <TicketWorkspacePage aiPanel={({ ticket, reload }) => (
        <ErrorBoundary compact fallbackTitle="Không hiển thị được bảng AI">
          <Suspense fallback={null}>
            <WorkspaceAiPanels ticketId={ticket.id} ticketRevision={ticket.revision} onTicketChanged={reload} />
          </Suspense>
        </ErrorBoundary>
      )} />,
    },
    // A reader who found no answer goes on to a request (PRD J-03).
    { ...routes.knowledge, element: <KnowledgeSearchPage helpPath={helpPath} /> },
    { ...routes.knowledgeArticle, element: <PublishedArticlePage helpPath={helpPath} /> },
    { ...routes.knowledgeAdmin, element: <KnowledgeAdminPage /> },
    { ...routes.knowledgeNew, element: <NewArticlePage /> },
    { ...routes.knowledgeRead, element: <ArticleDetailPage /> },
    { ...routes.knowledgeEdit, element: <EditArticlePage /> },
    { ...routes.admin, element: <AdminUsersPage /> },
    { ...routes.securityAudit, element: <SecurityAuditPage /> },
    { ...routes.supportTeams, element: <TeamManagementPage /> },
    { ...routes.departments, element: <DepartmentsPage /> },
    { ...routes.reports, element: <ReportsPage /> },
    { ...routes.securitySettings, element: <SecuritySettingsPage /> },
  ];
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path={routes.verifyEmail.path} element={<VerifyEmailPage />} />
          <Route path={routes.forgotPassword.path} element={<ForgotPasswordPage />} />
          <Route path={routes.resetPassword.path} element={<ForgotPasswordPage />} />
          <Route path="/403" element={<ForbiddenPage />} />
          {/* `/` is public: the landing page for visitors, the overview once signed in. */}
          <Route path={routes.home.path} element={<RootRoute />}>
            <Route element={<ProtectedRoute />}>
              <Route element={<MainLayout />}>
                <Route index element={<HomePage />} />
              </Route>
            </Route>
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              {protectedPages.map((route) => (
                <Route key={route.path} path={route.path} element={<ProtectedRoute roles={route.roles} />}>
                  <Route index element={route.element} />
                </Route>
              ))}
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
