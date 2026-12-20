import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

function LocationStateProbe() {
  const location = useLocation();
  const state = location.state as { from?: string } | null;

  return (
    <div>
      <span data-testid="pathname">{location.pathname}</span>
      <span data-testid="from">{state?.from ?? ''}</span>
    </div>
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderuje dzieci (children), gdy użytkownik jest zalogowany', () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: true,
      token: 'jwt-token',
      username: 'jan_kowalski',
      role: 'ROLE_EMPLOYEE',
      user: { id: 1, username: 'jan_kowalski', email: 'jan@taskhub.pl', role: 'ROLE_EMPLOYEE' }, 
      login: vi.fn(),
      register: vi.fn(),
      saveAuthSession: vi.fn(), 
      logout: vi.fn(),
    } as ReturnType<typeof useAuth>);

    render(
      <MemoryRouter initialEntries={['/tasks']}>
        <Routes>
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <div>Tajna lista zadań</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LocationStateProbe />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Tajna lista zadań')).toBeInTheDocument();
    expect(screen.queryByTestId('pathname')).not.toBeInTheDocument();
  });

  it('przekierowuje na /login i zapisuje poprzednią ścieżkę w state.from, gdy brak autoryzacji', () => {
    vi.mocked(useAuth).mockReturnValue({
      isAuthenticated: false,
      token: null,
      username: null,
      role: null,
      user: null, 
      login: vi.fn(),
      register: vi.fn(),
      saveAuthSession: vi.fn(), 
      logout: vi.fn(),
    } as ReturnType<typeof useAuth>);

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <Routes>
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <div>Panel profilu</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<LocationStateProbe />} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.queryByText('Panel profilu')).not.toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent('/login');
    expect(screen.getByTestId('from')).toHaveTextContent('/profile');
  });
});