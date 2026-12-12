import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { EffectsProvider } from '@/contexts/EffectsContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { LiquidGlassFilter } from '@/components/glass/LiquidGlassFilter';
import { AppShell } from '@/components/layout/AppShell';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { DesignLabPage } from '@/pages/DesignLabPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { InviteAcceptPage } from '@/pages/auth/InviteAcceptPage';
import { DashboardPage } from '@/pages/user/DashboardPage';
import { AddExpensePage } from '@/pages/user/AddExpensePage';
import { ExpensesPage } from '@/pages/user/ExpensesPage';
import { DirectDebtsPage } from '@/pages/user/DirectDebtsPage';
import { PayablesPage } from '@/pages/user/PayablesPage';
import { ReceivablesPage } from '@/pages/user/ReceivablesPage';
import { PaymentHistoryPage } from '@/pages/user/PaymentHistoryPage';
import { SettleWithMemberPage } from '@/pages/user/SettleWithMemberPage';
import { NotificationsPage } from '@/pages/user/NotificationsPage';
import { SettingsPage } from '@/pages/user/SettingsPage';
import { ReportsPage } from '@/pages/user/ReportsPage';
import { StatementsPage } from '@/pages/user/StatementsPage';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { AdminMembersPage } from '@/pages/admin/AdminMembersPage';
import { AdminExpensesPage } from '@/pages/admin/AdminExpensesPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminDisputesPage } from '@/pages/admin/AdminDisputesPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminBudgetsPage } from '@/pages/admin/AdminBudgetsPage';
import { AdminAuditLogsPage } from '@/pages/admin/AdminAuditLogsPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminNotificationsPage } from '@/pages/admin/AdminNotificationsPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminMonthEndPage } from '@/pages/admin/AdminMonthEndPage';
import { AdminSettlementsPage } from '@/pages/admin/AdminSettlementsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <EffectsProvider>
          <AuthProvider>
            <LiquidGlassFilter />
            <BrowserRouter>
              <Routes>
                <Route
                  path="/"
                  element={
                    <Navigate
                      to={import.meta.env.DEV ? '/design-lab' : '/login'}
                      replace
                    />
                  }
                />

                {/* Public Auth Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/invite/accept" element={<InviteAcceptPage />} />

                {/* Dev-only Design Lab */}
                {import.meta.env.DEV && (
                  <Route
                    path="/design-lab"
                    element={
                      <AppShell title="Design Lab">
                        <DesignLabPage />
                      </AppShell>
                    }
                  />
                )}

                {/* Protected User Portal */}
                <Route
                  path="/app/dashboard"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Dashboard">
                        <DashboardPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/expenses"
                  element={
                    <ProtectedRoute>
                      <AppShell title="My Expenses">
                        <ExpensesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/expenses/new"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Add Expense">
                        <AddExpensePage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/payables"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Money I Need to Pay">
                        <PayablesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/receivables"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Money I Need to Receive">
                        <ReceivablesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/debts"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Direct Debts">
                        <DirectDebtsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/payment-history"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Payment History">
                        <PaymentHistoryPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/settle/:memberId"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Settle Balance">
                        <SettleWithMemberPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/reports"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Reports">
                        <ReportsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/statements"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Statements">
                        <StatementsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/notifications"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Notifications">
                        <NotificationsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/app/settings"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Settings">
                        <SettingsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />

                {/* Protected Admin Portal */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin Dashboard">
                        <AdminDashboardPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/members"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Members">
                        <AdminMembersPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/expenses"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Global Expenses">
                        <AdminExpensesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/payments"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Payments Review">
                        <AdminPaymentsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/disputes"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Disputes">
                        <AdminDisputesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/categories"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Categories">
                        <AdminCategoriesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/budgets"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Budgets">
                        <AdminBudgetsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Reports">
                        <AdminReportsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settlements"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Settlements">
                        <AdminSettlementsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/month-end"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Month-End">
                        <AdminMonthEndPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/notifications"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Notifications">
                        <AdminNotificationsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/audit-logs"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Audit Logs">
                        <AdminAuditLogsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AppShell title="Admin · Settings">
                        <AdminSettingsPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
            <Toaster richColors position="top-right" />
          </AuthProvider>
        </EffectsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
