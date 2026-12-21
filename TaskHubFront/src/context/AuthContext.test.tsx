import { beforeEach, describe, expect, it } from 'vitest'; 
import { act, render, renderHook, screen } from '@testing-library/react'; 
import { AuthProvider, useAuth } from './AuthContext'; 
import { TOKEN_STORAGE_KEY } from '../api/axios'; 
import type { AuthResponse } from '../types/model'; 

const USER_STORAGE_KEY = 'taskhub_auth_user'; 

function AuthConsumerProbe() { 
  const { user, isAuthenticated, saveAuthSession, logout } = useAuth(); 

  return (
    <div>
      <span data-testid="auth">{String(isAuthenticated)}</span> 
      <span data-testid="user">{user ? `${user.username}:${user.role}` : 'none'}</span> {/* Dane zalogowanego */}
      <button
        type="button"
        onClick={() =>
          saveAuthSession({ 
            token: 'jwt-123',
            username: 'jan_kowalski',
            role: 'ROLE_ADMIN',
          } as AuthResponse)
        }
      >
        Zaloguj
      </button>
      <button type="button" onClick={logout}> 
        Wyloguj
      </button>
    </div>
  );
}

describe('AuthContext', () => { 
  beforeEach(() => { 
    localStorage.clear();
  });

  it('rzuca błąd, gdy useAuth jest użyty poza AuthProvider', () => { 
    expect(() => renderHook(() => useAuth())).toThrow('useAuth musi być użyty wewnątrz AuthProvider'); 
  });

  it('startuje jako niezalogowany, gdy brak tokenu lub użytkownika w localStorage', () => { 
    localStorage.setItem(TOKEN_STORAGE_KEY, 'tylko-token'); 

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth')).toHaveTextContent('false'); 
    expect(screen.getByTestId('user')).toHaveTextContent('none'); 
  });

  it('odczytuje zapisanego użytkownika przy starcie, gdy token i poprawny JSON istnieją', () => { 
    localStorage.setItem(TOKEN_STORAGE_KEY, 'zapisany-jwt'); 
    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify({ username: 'anna_nowak', role: 'ROLE_PM' }) 
    );

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth')).toHaveTextContent('true'); 
    expect(screen.getByTestId('user')).toHaveTextContent('anna_nowak:ROLE_PM'); 
  });

  it('bezpiecznie obsługuje uszkodzony JSON w localStorage', () => { 
    localStorage.setItem(TOKEN_STORAGE_KEY, 'zapisany-jwt'); 
    localStorage.setItem(USER_STORAGE_KEY, '{niepoprawny-json');

    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth')).toHaveTextContent('false');
    expect(screen.getByTestId('user')).toHaveTextContent('none'); 
  });

  it('zapisuje sesję w stanie i localStorage oraz czyści ją przy wylogowaniu', () => { 
    render(
      <AuthProvider>
        <AuthConsumerProbe />
      </AuthProvider>
    );

    act(() => { 
      screen.getByRole('button', { name: 'Zaloguj' }).click();
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('true'); 
    expect(screen.getByTestId('user')).toHaveTextContent('jan_kowalski:ROLE_ADMIN'); 
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('jwt-123'); 
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBe(
      JSON.stringify({ username: 'jan_kowalski', role: 'ROLE_ADMIN' }) 
    );

    act(() => { 
      screen.getByRole('button', { name: 'Wyloguj' }).click();
    });

    expect(screen.getByTestId('auth')).toHaveTextContent('false'); 
    expect(screen.getByTestId('user')).toHaveTextContent('none'); 
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull(); 
    expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull(); 
  });
});