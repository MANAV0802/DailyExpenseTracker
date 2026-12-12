import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { EffectsProvider } from '@/contexts/EffectsContext';
import { LiquidGlassFilter } from '@/components/glass/LiquidGlassFilter';
import { AppShell } from '@/components/layout/AppShell';
import { DesignLabPage } from '@/pages/DesignLabPage';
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
      description={`Scheduled for ${phase}. Use the Design Lab to preview all Phase 1 components and effects.`}
    />
  );
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <EffectsProvider>
          <LiquidGlassFilter />
          <BrowserRouter>
            <Routes>
              <Route
                path="/"
                element={
                  <Navigate
                    to={import.meta.env.DEV ? '/design-lab' : '/app/dashboard'}
                    replace
                  />
                }
              />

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

              <Route
                path="/app/dashboard"
                element={
                  <AppShell title="Dashboard">
                    <PlaceholderPage title="User Dashboard" phase="Phase 4" />
                  </AppShell>
                }
              />
              <Route
                path="/app/expenses"
                element={
                  <AppShell title="My Expenses">
                    <PlaceholderPage title="My Expenses" phase="Phase 4" />
                  </AppShell>
                }
              />
              <Route
                path="/app/expenses/new"
                element={
                  <AppShell title="Add Expense">
                    <PlaceholderPage title="Add Expense" phase="Phase 4" />
                  </AppShell>
                }
              />
              <Route
                path="/app/payables"
                element={
                  <AppShell title="Money I Need to Pay">
                    <PlaceholderPage title="Payables" phase="Phase 5" />
                  </AppShell>
                }
              />
              <Route
                path="/app/receivables"
                element={
                  <AppShell title="Money I Need to Receive">
                    <PlaceholderPage title="Receivables" phase="Phase 5" />
                  </AppShell>
                }
              />
              <Route
                path="/app/debts"
                element={
                  <AppShell title="Direct Debts">
                    <PlaceholderPage title="Direct Debts" phase="Phase 4" />
                  </AppShell>
                }
              />
              <Route
                path="/app/statements"
                element={
                  <AppShell title="Statements">
                    <PlaceholderPage title="Monthly Statements" phase="Phase 8" />
                  </AppShell>
                }
              />
              <Route
                path="/app/settings"
                element={
                  <AppShell title="Settings">
                    <PlaceholderPage title="Settings" phase="Phase 5" />
                  </AppShell>
                }
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
          <Toaster richColors position="top-right" />
        </EffectsProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
