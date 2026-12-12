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
import { EmptyState } from '@/components/common/EmptyState';
import { Layers } from 'lucide-react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function PlaceholderPage({ title, phase }: { title: string; phase: string }) {
  return (
    <EmptyState
      icon={<Layers className="h-6 w-6" />}
      title={title}
      description={`Scheduled for ${phase}. Auth, database schema, and RLS are active.`}
    />
  );
}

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
                  path="/app/statements"
                  element={
                    <ProtectedRoute>
                      <AppShell title="Statements">
                        <PlaceholderPage title="Monthly Statements" phase="Phase 8" />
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
                        <PlaceholderPage title="Admin Dashboard" phase="Phase 6" />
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
