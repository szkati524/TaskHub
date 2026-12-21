import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'; 
import { MemoryRouter } from 'react-router-dom'; 
import { ProfilePage } from './ProfilePage'; 
import { createUser, deleteUser, getAllUsers, updateUser } from '../api/usersApi'; 
import { useAuth } from '../context/AuthContext'; 
import type { UserResponse } from '../types/model'; 

vi.mock('../api/usersApi', () => ({ 
  getAllUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  deleteUser: vi.fn(),
}));

vi.mock('../context/AuthContext', () => ({ 
  useAuth: vi.fn(),
}));

const sampleUsers: UserResponse[] = [ 
  { id: 1, username: 'admin_user', email: 'admin@taskhub.pl', role: 'ROLE_ADMIN' },
  { id: 2, username: 'jan_kowalski', email: 'jan@taskhub.pl', role: 'ROLE_EMPLOYEE' },
  { id: 99, username: 'deleted_user', email: 'deleted@taskhub.pl', role: 'ROLE_EMPLOYEE' }, 
];

function renderProfilePage() { 
  return render(
    <MemoryRouter>
      <ProfilePage />
    </MemoryRouter>
  );
}

describe('ProfilePage', () => { 
  const logout = vi.fn(); 

  beforeEach(() => { 
    vi.clearAllMocks();
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'admin_user', role: 'ROLE_ADMIN' },
      isAuthenticated: true,
      saveAuthSession: vi.fn(),
      logout,
    });
  });

  it('wyświetla ekran logowania i nie pobiera użytkowników, gdy authUser jest null', () => { 
    vi.mocked(useAuth).mockReturnValue({
      user: null,
      isAuthenticated: false,
      saveAuthSession: vi.fn(),
      logout,
    });

    renderProfilePage();

    expect(screen.getByRole('heading', { name: 'Nie jesteś zalogowany' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Przejdź do logowania' })).toHaveAttribute('href', '/login');
    expect(getAllUsers).not.toHaveBeenCalled(); 
  });

  it('ładuje dane profilu, pozwala zmienić e-mail i wylogować się', async () => { 
    vi.mocked(getAllUsers).mockResolvedValue(sampleUsers);
    const updatedAdmin: UserResponse = { ...sampleUsers[0], email: 'nowy.admin@taskhub.pl' };
    vi.mocked(updateUser).mockResolvedValueOnce(updatedAdmin);

    renderProfilePage();

    expect(await screen.findByText('admin@taskhub.pl')).toBeInTheDocument(); 

    const emailInput = screen.getByLabelText('Nowy adres e-mail');
    const currentPasswordInput = screen.getByLabelText('Aktualne hasło');

    fireEvent.change(emailInput, { target: { value: '  nowy.admin@taskhub.pl  ' } });
    fireEvent.change(currentPasswordInput, { target: { value: 'StareHaslo123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zmień e-mail' }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith(1, { 
        username: 'admin_user',
        email: 'nowy.admin@taskhub.pl',
        password: '',
        role: 'ROLE_ADMIN',
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Twój adres e-mail został zaktualizowany.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Wyloguj się' })); 
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('pozwala zmienić hasło zalogowanego użytkownika', async () => { 
    vi.mocked(getAllUsers).mockResolvedValue(sampleUsers);
    vi.mocked(updateUser).mockResolvedValueOnce(sampleUsers[0]);

    renderProfilePage();

    await screen.findByText('admin@taskhub.pl');

    fireEvent.change(screen.getByLabelText('Stare hasło'), { target: { value: 'StareHaslo!' } });
    fireEvent.change(screen.getByLabelText('Nowe hasło'), { target: { value: 'NoweHaslo123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Zmień hasło' }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith(1, {
        username: 'admin_user',
        email: 'admin@taskhub.pl',
        password: 'NoweHaslo123!',
        role: 'ROLE_ADMIN',
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Twoje hasło zostało zaktualizowane.');
  });

  it('ukrywa przycisk zarządzania użytkownikami dla roli innej niż ROLE_ADMIN', async () => {
    vi.mocked(useAuth).mockReturnValue({
      user: { username: 'jan_kowalski', role: 'ROLE_EMPLOYEE' },
      isAuthenticated: true,
      saveAuthSession: vi.fn(),
      logout,
    });
    vi.mocked(getAllUsers).mockResolvedValueOnce(sampleUsers);

    renderProfilePage();

    await screen.findByText('jan@taskhub.pl');
    expect(screen.queryByRole('button', { name: /Zarządzanie użytkownikami/i })).not.toBeInTheDocument();
  });

  it('otwiera panel admina, ukrywa deleted_user oraz obsługuje dodanie, edycję i usunięcie użytkownika', async () => { 
    vi.mocked(getAllUsers).mockResolvedValue(sampleUsers);
    const createdUser: UserResponse = {
      id: 3,
      username: 'anna_nowak',
      email: 'anna@taskhub.pl',
      role: 'ROLE_PM',
    };
    vi.mocked(createUser).mockResolvedValueOnce(createdUser);
    vi.mocked(updateUser).mockResolvedValueOnce({
      ...sampleUsers[1],
      email: 'jan.edit@taskhub.pl',
      role: 'ROLE_PM',
    });
    vi.mocked(deleteUser).mockResolvedValueOnce(undefined);

    renderProfilePage();

    await screen.findByText('admin@taskhub.pl');

    fireEvent.click(screen.getByRole('button', { name: 'Zarządzanie użytkownikami' }));

    expect(await screen.findByText('Zarządzanie użytkownikami (Administrator)')).toBeInTheDocument();
    expect(screen.queryByText('deleted_user')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nick'), { target: { value: 'anna_nowak' } });
    fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: 'anna@taskhub.pl' } });
    fireEvent.change(screen.getByLabelText('Hasło'), { target: { value: 'Start123!' } });
    fireEvent.change(screen.getByLabelText('Rola'), { target: { value: 'ROLE_PM' } });
    fireEvent.click(screen.getByRole('button', { name: 'Dodaj użytkownika' }));

    await waitFor(() => {
      expect(createUser).toHaveBeenCalledWith({
        username: 'anna_nowak',
        email: 'anna@taskhub.pl',
        password: 'Start123!',
        role: 'ROLE_PM',
      });
    });

    const janRow = screen.getByText('jan_kowalski').closest('tr')!; 
    fireEvent.click(within(janRow).getByRole('button', { name: 'Edytuj' }));

    const rowInputs = within(janRow).getAllByRole('textbox'); 
    fireEvent.change(rowInputs[0], { target: { value: 'jan.edit@taskhub.pl' } });
    fireEvent.change(within(janRow).getByPlaceholderText('Wpisz nowe hasło'), {
      target: { value: 'NoweHaslo99!' },
    });
    const rowSelect = within(janRow).getByRole('combobox');
    fireEvent.change(rowSelect, { target: { value: 'ROLE_PM' } });
    fireEvent.click(within(janRow).getByRole('button', { name: 'Zapisz' }));

    await waitFor(() => {
      expect(updateUser).toHaveBeenCalledWith(2, {
        username: 'jan_kowalski',
        email: 'jan.edit@taskhub.pl',
        password: 'NoweHaslo99!',
        role: 'ROLE_PM',
      });
    });

    fireEvent.click(within(janRow).getByRole('button', { name: 'Usuń' })); 

    await waitFor(() => {
      expect(deleteUser).toHaveBeenCalledWith(2);
    });

    expect(await screen.findByRole('status')).toHaveTextContent('Usunięto użytkownika jan_kowalski.');
  });

  it('wyświetla alert, gdy początkowe pobieranie danych profilu zakończy się błędem', async () => {
    vi.mocked(getAllUsers).mockRejectedValueOnce(new Error('403'));

    renderProfilePage();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Nie udało się pobrać danych profilu. Upewnij się, że jesteś zalogowany.'
    );
  });
});