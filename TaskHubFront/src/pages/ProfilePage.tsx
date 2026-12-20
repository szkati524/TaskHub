import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  createUser,
  deleteUser,
  getAllUsers,
  updateUser,
} from '../api/usersApi';
import { useAuth } from '../context/AuthContext';
import type { Role, UserRequest, UserResponse } from '../types/model';

const AVAILABLE_ROLES: Role[] = ['ROLE_EMPLOYEE', 'ROLE_PM', 'ROLE_ADMIN'];
const DELETED_USERNAME = 'deleted_user'; 

export function ProfilePage() {
  const { user: authUser, logout } = useAuth();

  const [allUsers, setAllUsers] = useState<UserResponse[]>([]);
  const [currentUserDetails, setCurrentUserDetails] = useState<UserResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  
  const [ownEmail, setOwnEmail] = useState<string>('');
  const [emailCurrentPassword, setEmailCurrentPassword] = useState<string>('');
  const [isSavingEmail, setIsSavingEmail] = useState<boolean>(false);

  const [oldPassword, setOldPassword] = useState<string>('');
  const [newPasswordValue, setNewPasswordValue] = useState<string>('');
  const [isSavingPassword, setIsSavingPassword] = useState<boolean>(false);

  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editUserEmail, setEditUserEmail] = useState<string>('');
  const [editUserPassword, setEditUserPassword] = useState<string>('');
  const [editUserRole, setEditUserRole] = useState<Role>('ROLE_EMPLOYEE');

  const [newUsername, setNewUsername] = useState<string>('');
  const [newEmail, setNewEmail] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [newRole, setNewRole] = useState<Role>('ROLE_EMPLOYEE');
  const [isCreatingUser, setIsCreatingUser] = useState<boolean>(false);

  const isAdmin = authUser?.role === 'ROLE_ADMIN';

  async function refreshUsersList() {
    try {
      const users = await getAllUsers();
      setAllUsers(users);
      const foundCurrent = users.find((u) => u.username === authUser?.username) ?? null;
      if (foundCurrent) {
        setCurrentUserDetails(foundCurrent);
        setOwnEmail(foundCurrent.email);
      }
    } catch {
   
    }
  }

  async function loadUsersData() {
    if (!authUser) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const users = await getAllUsers();
      setAllUsers(users);

      const foundCurrent = users.find((u) => u.username === authUser.username) ?? null;
      setCurrentUserDetails(foundCurrent);
      if (foundCurrent) {
        setOwnEmail(foundCurrent.email);
      }
    } catch {
      setErrorMessage('Nie udało się pobrać danych profilu. Upewnij się, że jesteś zalogowany.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadUsersData();
  }, [authUser?.username]);

  
  async function handleUpdateEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserDetails) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UserRequest = {
      username: currentUserDetails.username,
      email: ownEmail.trim(),
      password: '',
      role: currentUserDetails.role,
    };

    setIsSavingEmail(true);

    try {
      const updated = await updateUser(currentUserDetails.id, payload);
      setCurrentUserDetails(updated);
      setOwnEmail(updated.email);
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      await refreshUsersList();
      setEmailCurrentPassword('');
      setSuccessMessage('Twój adres e-mail został zaktualizowany.');
    } catch {
      setErrorMessage('Nie udało się zaktualizować adresu e-mail. Sprawdź poprawność danych oraz uprawnienia endpointu PUT /api/users/{id}.');
    } finally {
      setIsSavingEmail(false);
    }
  }


  async function handleUpdatePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUserDetails) {
      return;
    }

    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UserRequest = {
      username: currentUserDetails.username,
      email: currentUserDetails.email,
      password: newPasswordValue,
      role: currentUserDetails.role,
    };

    setIsSavingPassword(true);

    try {
      const updated = await updateUser(currentUserDetails.id, payload);
      setCurrentUserDetails(updated);
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      await refreshUsersList();
      setOldPassword('');
      setNewPasswordValue('');
      setSuccessMessage('Twoje hasło zostało zaktualizowane.');
    } catch {
      setErrorMessage('Nie udało się zmienić hasła. Sprawdź poprawność danych oraz uprawnienia endpointu PUT /api/users/{id}.');
    } finally {
      setIsSavingPassword(false);
    }
  }

  function startAdminEditUser(targetUser: UserResponse) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setEditingUserId(targetUser.id);
    setEditUserEmail(targetUser.email);
    setEditUserPassword('');
    setEditUserRole(targetUser.role);
  }

  async function handleAdminSaveUser(targetUser: UserResponse) {
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UserRequest = {
      username: targetUser.username,
      email: editUserEmail.trim(),
      password: editUserPassword,
      role: editUserRole,
    };

    try {
      const updated = await updateUser(targetUser.id, payload);
      setAllUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      await refreshUsersList();
      if (currentUserDetails?.id === updated.id) {
        setCurrentUserDetails(updated);
        setOwnEmail(updated.email);
      }
      setEditingUserId(null);
      setEditUserPassword('');
      setSuccessMessage(`Zaktualizowano użytkownika ${updated.username}.`);
    } catch {
      setErrorMessage(`Nie udało się zapisać zmian dla użytkownika ${targetUser.username}.`);
    }
  }

  async function handleAdminCreateUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload: UserRequest = {
      username: newUsername.trim(),
      email: newEmail.trim(),
      password: newPassword,
      role: newRole,
    };

    setIsCreatingUser(true);

    try {
      const created = await createUser(payload);
      setAllUsers((prev) => [...prev, created]);
      await refreshUsersList();
      setNewUsername('');
      setNewEmail('');
      setNewPassword('');
      setNewRole('ROLE_EMPLOYEE');
      setSuccessMessage(`Dodano nowego użytkownika: ${created.username} (${created.role}).`);
    } catch {
      setErrorMessage('Nie udało się dodać użytkownika. Sprawdź wymagania pól (nick 3-50 znaków, poprawny e-mail).');
    } finally {
      setIsCreatingUser(false);
    }
  }

  async function handleAdminDeleteUser(targetUser: UserResponse) {
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      await deleteUser(targetUser.id);
      setAllUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      await refreshUsersList();
      setSuccessMessage(`Usunięto użytkownika ${targetUser.username}.`);
    } catch {
      setErrorMessage(`Nie udało się usunąć użytkownika ${targetUser.username}. Upewnij się, że backend ma endpoint DELETE /api/users/{id}.`);
    }
  }

  if (!authUser) {
    return (
      <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Nie jesteś zalogowany</h1>
        <p className="mt-2 text-sm text-slate-600">
          Zaloguj się, aby zobaczyć swój profil, zmienić dane lub zarządzać użytkownikami.
        </p>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Przejdź do logowania
        </Link>
      </section>
    );
  }

  const visibleUsers = allUsers.filter((u) => u.username !== DELETED_USERNAME); 

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Twój profil</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {currentUserDetails?.username ?? authUser.username}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span>
              E-mail: <strong className="font-semibold text-slate-800">{currentUserDetails?.email ?? 'Ładowanie...'}</strong>
            </span>
            <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-xs font-semibold text-indigo-700">
              {currentUserDetails?.role ?? authUser.role}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                const nextState = !showAdminPanel;
                setShowAdminPanel(nextState);
                if (nextState) {
                  void refreshUsersList();
                }
              }}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              {showAdminPanel ? 'Ukryj zarządzanie użytkownikami' : 'Zarządzanie użytkownikami'}
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Wyloguj się
          </button>
        </div>
      </div>

      {errorMessage && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {successMessage}
        </div>
      )}

     
      <div className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Zmiana adresu e-mail</h2>
          <p className="mt-1 text-sm text-slate-600">
            Podaj nowy adres e-mail oraz swoje aktualne hasło.
          </p>

          {isLoading ? (
            <p className="mt-4 text-sm text-slate-500">Ładowanie danych konta...</p>
          ) : (
            <form onSubmit={(e) => void handleUpdateEmail(e)} className="mt-4 grid gap-4">
              <div>
                <label htmlFor="own-email" className="block text-xs font-semibold text-slate-700">
                  Nowy adres e-mail
                </label>
                <input
                  id="own-email"
                  type="email"
                  required
                  value={ownEmail}
                  onChange={(e) => setOwnEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="email-current-password" className="block text-xs font-semibold text-slate-700">
                  Aktualne hasło
                </label>
                <input
                  id="email-current-password"
                  type="password"
                  required
                  value={emailCurrentPassword}
                  onChange={(e) => setEmailCurrentPassword(e.target.value)}
                  placeholder="Wpisz aktualne hasło..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isSavingEmail || !ownEmail.trim() || !emailCurrentPassword.trim()}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSavingEmail ? 'Zapisywanie...' : 'Zmień e-mail'}
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">Zmiana hasła</h2>
          <p className="mt-1 text-sm text-slate-600">
            Wpisz stare hasło oraz nowe hasło, które chcesz ustawić.
          </p>

          {isLoading ? (
            <p className="mt-4 text-sm text-slate-500">Ładowanie danych konta...</p>
          ) : (
            <form onSubmit={(e) => void handleUpdatePassword(e)} className="mt-4 grid gap-4">
              <div>
                <label htmlFor="old-password" className="block text-xs font-semibold text-slate-700">
                  Stare hasło
                </label>
                <input
                  id="old-password"
                  type="password"
                  required
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="Wpisz stare hasło..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="new-password-own" className="block text-xs font-semibold text-slate-700">
                  Nowe hasło
                </label>
                <input
                  id="new-password-own"
                  type="password"
                  required
                  value={newPasswordValue}
                  onChange={(e) => setNewPasswordValue(e.target.value)}
                  placeholder="Wpisz nowe hasło..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <button
                  type="submit"
                  disabled={isSavingPassword || !oldPassword.trim() || !newPasswordValue.trim()}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSavingPassword ? 'Zapisywanie...' : 'Zmień hasło'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {isAdmin && showAdminPanel && (
        <div className="space-y-6 rounded-2xl border border-indigo-200 bg-white p-6 shadow-xs">
          <div className="border-b border-slate-100 pb-4">
            <h2 className="text-xl font-bold text-slate-900">Zarządzanie użytkownikami (Administrator)</h2>
            <p className="mt-1 text-sm text-slate-600">
              Dodawaj nowe konta, edytuj adresy e-mail, ustawiaj nowe hasła, zmieniaj role lub usuwaj użytkowników.
            </p>
          </div>

          <form onSubmit={(e) => void handleAdminCreateUser(e)} className="grid gap-3 rounded-xl bg-slate-50 p-4 md:grid-cols-5">
            <div>
              <label htmlFor="new-user-username" className="block text-xs font-semibold text-slate-700">Nick</label>
              <input
                id="new-user-username"
                type="text"
                required
                minLength={3}
                maxLength={50}
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                placeholder="np. anna_nowak"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-user-email" className="block text-xs font-semibold text-slate-700">E-mail</label>
              <input
                id="new-user-email"
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="anna@taskhub.pl"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-user-password" className="block text-xs font-semibold text-slate-700">Hasło</label>
              <input
                id="new-user-password"
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Hasło startowe"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="new-user-role" className="block text-xs font-semibold text-slate-700">Rola</label>
              <select
                id="new-user-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as Role)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {AVAILABLE_ROLES.map((roleOption) => (
                  <option key={roleOption} value={roleOption}>{roleOption}</option>
                ))}
              </select>
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={isCreatingUser}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {isCreatingUser ? 'Dodawanie...' : 'Dodaj użytkownika'}
              </button>
            </div>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Nick</th>
                  <th className="py-3 pr-4">E-mail</th>
                  <th className="py-3 pr-4">Nowe hasło</th>
                  <th className="py-3 pr-4">Rola</th>
                  <th className="py-3 text-right">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleUsers.map((item) => { 
                  const isEditingRow = editingUserId === item.id;

                  return (
                    <tr key={item.id} className="align-middle">
                      <td className="py-3 pr-4 text-xs text-slate-500">#{item.id}</td>
                      <td className="py-3 pr-4 font-semibold text-slate-900">{item.username}</td>
                      <td className="py-3 pr-4">
                        {isEditingRow ? (
                          <input
                            type="email"
                            value={editUserEmail}
                            onChange={(e) => setEditUserEmail(e.target.value)}
                            className="w-full rounded-md border border-indigo-300 px-2.5 py-1 text-sm"
                          />
                        ) : (
                          item.email
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {isEditingRow ? (
                          <input
                            type="password"
                            value={editUserPassword}
                            onChange={(e) => setEditUserPassword(e.target.value)}
                            placeholder="Wpisz nowe hasło"
                            className="w-full rounded-md border border-indigo-300 px-2.5 py-1 text-sm"
                          />
                        ) : (
                          <span className="text-xs text-slate-400">••••••••</span>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {isEditingRow ? (
                          <select
                            value={editUserRole}
                            onChange={(e) => setEditUserRole(e.target.value as Role)}
                            className="rounded-md border border-indigo-300 bg-white px-2.5 py-1 text-sm"
                          >
                            {AVAILABLE_ROLES.map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            {item.role}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {isEditingRow ? (
                            <>
                              <button
                                type="button"
                                disabled={!editUserEmail.trim() || !editUserPassword.trim()}
                                onClick={() => void handleAdminSaveUser(item)}
                                className="rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                Zapisz
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUserId(null)}
                                className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                              >
                                Anuluj
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startAdminEditUser(item)}
                                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                Edytuj
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleAdminDeleteUser(item)}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                              >
                                Usuń
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}