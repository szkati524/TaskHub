import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { fireEvent, render, screen, waitFor } from '@testing-library/react'; 
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'; 
import { LoginPage } from './LoginPage'; 
import { LoginUser } from '../api/authApi'; 
import { useAuth } from '../context/AuthContext'; 
import type { AuthResponse } from '../types/model'; 

vi.mock('../api/authApi', () => ({ 
  LoginUser: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({ 
  useAuth: vi.fn(),
}));

function RouteProbe() { 
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

describe('LoginPage', () => { 
  const saveAuthSession = vi.fn(); 

  beforeEach(() => { 
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      saveAuthSession,
      logout: vi.fn(),
    });
  });

  it('loguje użytkownika, przycina login, zapisuje sesję i wraca do ścieżki z location.state.from', async () => { 
    const authResponse = {
      token: 'jwt-token-123',
      username: 'jan_kowalski',
      role: 'ROLE_EMPLOYEE',
    } as AuthResponse;
    vi.mocked(LoginUser).mockResolvedValueOnce(authResponse);

    render(
      <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/tasks' } }]}> 
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/tasks" element={<RouteProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { 
      target: { value: '  jan_kowalski  ' },
    });
    fireEvent.change(screen.getByLabelText('Hasło'), { 
      target: { value: 'TajneHaslo123!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' })); 

    await waitFor(() => {
      expect(LoginUser).toHaveBeenCalledWith({ 
        username: 'jan_kowalski',
        password: 'TajneHaslo123!',
      });
      expect(saveAuthSession).toHaveBeenCalledWith(authResponse); 
    });

    expect(await screen.findByTestId('current-path')).toHaveTextContent('/tasks'); 
  });

  it('przekierowuje na /, gdy brak location.state.from', async () => { 
    vi.mocked(LoginUser).mockResolvedValueOnce({
      token: 'jwt-token-456',
      username: 'anna_nowak',
      role: 'ROLE_ADMIN',
    } as AuthResponse);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RouteProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'anna_nowak' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'Admin123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    expect(await screen.findByTestId('current-path')).toHaveTextContent('/'); 
  });

  it('blokuje przycisk i pokazuje Logowanie... w trakcie żądania', async () => { 
    let resolveLogin!: (value: AuthResponse) => void;
    const pendingPromise = new Promise<AuthResponse>((resolve) => {
      resolveLogin = resolve; 
    });
    vi.mocked(LoginUser).mockReturnValueOnce(pendingPromise);

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<RouteProbe />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'jan_kowalski' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'Haslo123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    const submitButton = await screen.findByRole('button', { name: 'Logowanie...' });
    expect(submitButton).toBeDisabled(); 

    resolveLogin({
      token: 'done-token',
      username: 'jan_kowalski',
      role: 'ROLE_EMPLOYEE',
    } as AuthResponse);

    expect(await screen.findByTestId('current-path')).toHaveTextContent('/'); 
  });

  it('wyświetla komunikat błędu i nie zapisuje sesji przy nieudanym logowaniu', async () => { 
    vi.mocked(LoginUser).mockRejectedValueOnce(new Error('Unauthorized'));

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'zly_user' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'zle_haslo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Nieprawidłowy login lub hasło.'); 
    expect(saveAuthSession).not.toHaveBeenCalled(); 
    expect(screen.getByRole('button', { name: 'Zaloguj się' })).not.toBeDisabled(); 
  });
});