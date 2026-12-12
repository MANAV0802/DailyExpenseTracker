import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { EffectsProvider } from '@/contexts/EffectsContext';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'u1' },
    loading: false,
    isAdmin: false,
    configured: true,
  }),
}));

describe('ProtectedRoute authorization', () => {
  it('blocks non-admin user from admin route', () => {
    render(
      <EffectsProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute requireAdmin>
                  <div>Secret Admin</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </EffectsProvider>,
    );

    expect(screen.getByText('Admin Access Required')).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin')).not.toBeInTheDocument();
  });
});
