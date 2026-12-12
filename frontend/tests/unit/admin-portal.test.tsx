import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { EffectsProvider } from '@/contexts/EffectsContext';
import { ProtectedRoute } from '@/routes/ProtectedRoute';
import { findDuplicateExpenseIds } from '@/utils/duplicateExpenses';

const mockAuthState = {
  user: { id: 'u1' },
  loading: false,
  isAdmin: false,
  configured: true,
};

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

describe('Admin Portal Permission Matrix & Duplicate Detection', () => {
  it('denies non-admin access across all admin routes and allows admin', () => {
    const adminPaths = ['/admin/dashboard', '/admin/members', '/admin/audit-logs', '/admin/settings'];

    for (const p of adminPaths) {
      mockAuthState.isAdmin = false;
      const { unmount } = render(
        <EffectsProvider>
          <MemoryRouter initialEntries={[p]}>
            <Routes>
              <Route
                path={p}
                element={
                  <ProtectedRoute requireAdmin>
                    <div>Admin Content {p}</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </EffectsProvider>,
      );
      expect(screen.getByText('Admin Access Required')).toBeInTheDocument();
      unmount();

      mockAuthState.isAdmin = true;
      const adminRender = render(
        <EffectsProvider>
          <MemoryRouter initialEntries={[p]}>
            <Routes>
              <Route
                path={p}
                element={
                  <ProtectedRoute requireAdmin>
                    <div>Admin Content {p}</div>
                  </ProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </EffectsProvider>,
      );
      expect(screen.getByText(`Admin Content ${p}`)).toBeInTheDocument();
      adminRender.unmount();
    }
  });

  it('flags potential duplicate active expenses with matching payer, date, and amount', () => {
    const dups = findDuplicateExpenseIds([
      { id: 'e1', amount_paise: 50000, expense_date: '2026-12-10', paid_by: 'u1', status: 'active' },
      { id: 'e2', amount_paise: 50000, expense_date: '2026-12-10', paid_by: 'u1', status: 'active' },
      { id: 'e3', amount_paise: 50000, expense_date: '2026-12-10', paid_by: 'u2', status: 'active' },
      { id: 'e4', amount_paise: 50000, expense_date: '2026-12-10', paid_by: 'u1', status: 'reversed' },
    ]);
    expect(dups.has('e1')).toBe(true);
    expect(dups.has('e2')).toBe(true);
    expect(dups.has('e3')).toBe(false);
    expect(dups.has('e4')).toBe(false);
  });
});
