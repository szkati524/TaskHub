import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { TOKEN_STORAGE_KEY } from './api/axios';
import { LoginUser } from './api/authApi';
import { getAllTasks } from './api/tasksApi';
import { getAllUsers } from './api/usersApi';

vi.mock('./api/authApi', () => ({
  LoginUser: vi.fn(),
}));

vi.mock('./api/tasksApi', () => ({
  getAllTasks: vi.fn(),
  searchTasks: vi.fn(),
  createTask: vi.fn(),
  updateTaskStatus: vi.fn(),
}));

vi.mock('./api/usersApi', () => ({
  getAllUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

const USER_STORAGE_KEY = 'taskhub_auth_user';

function seedAuthenticatedSession(username = 'jan_kowalski', role = 'ROLE_EMPLOYEE') {
  localStorage.setItem(TOKEN_STORAGE_KEY, 'jwt-token-test');
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify({ username, role }));
}

function renderAppAt(path: string) { 
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.mocked(getAllTasks).mockResolvedValue([]);
    vi.mocked(getAllUsers).mockResolvedValue([
      { id: 1, username: 'jan_kowalski', email: 'jan@taskhub.pl', role: 'ROLE_EMPLOYEE' },
    ]);
  });

  it('przekierowuje niezalogowanego użytkownika na /login przy wejściu na chronioną trasę', () => {
    renderAppAt('/tasks');

    expect(screen.getByRole('heading', { name: 'Logowanie do TaskHub' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Nawigacja główna' })).toBeInTheDocument();
  });

  it('przekierowuje nieznaną ścieżkę na /login, gdy użytkownik nie jest zalogowany', () => {
    renderAppAt('/nie-ma-takiej-strony');

    expect(screen.getByRole('heading', { name: 'Logowanie do TaskHub' })).toBeInTheDocument();
  });

  it('przekierowuje zalogowanego użytkownika z /login na stronę główną (HomePage)', () => {
    seedAuthenticatedSession('anna_nowak', 'ROLE_ADMIN');

    renderAppAt('/login');

    expect(screen.getByRole('heading', { name: 'Witaj, anna_nowak' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Logowanie do TaskHub' })).not.toBeInTheDocument();
  });

  it('renderuje chronione widoki /my-tasks oraz /profile dla zalogowanego użytkownika', async () => {
    seedAuthenticatedSession('jan_kowalski', 'ROLE_EMPLOYEE');

    const { unmount } = renderAppAt('/my-tasks');
    expect(await screen.findByRole('heading', { name: 'Twoje zadania' })).toBeInTheDocument();
    unmount(); 

    renderAppAt('/profile');
    expect(await screen.findByText('jan@taskhub.pl')).toBeInTheDocument();
  });

  it('po zalogowaniu przenosi na stronę główną i zapisuje sesję w localStorage', async () => {
    vi.mocked(LoginUser).mockResolvedValueOnce({
      token: 'new-jwt-token',
      username: 'pm_user',
      role: 'ROLE_PM',
    });

    renderAppAt('/login');

    fireEvent.change(screen.getByLabelText('Nazwa użytkownika'), { target: { value: 'pm_user' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'Haslo123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zaloguj się' }));

    expect(await screen.findByRole('heading', { name: 'Witaj, pm_user' })).toBeInTheDocument();
    await waitFor(() => {
      expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-jwt-token');
    });
  });
});