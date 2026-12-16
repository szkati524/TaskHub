import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom'; 
import { LoginUser } from '../api/authApi'; 
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation(); 
  const { saveAuthSession } = useAuth();

  const [username, setUsername] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const authResponse = await LoginUser({ username: username.trim(), password }); 
      saveAuthSession(authResponse);
      const fromPath = (location.state as { from?: string } | null)?.from ?? '/'; 
      navigate(fromPath, { replace: true }); 
    } catch {
      setErrorMessage('Nieprawidłowy login lub hasło.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900">Logowanie do TaskHub</h1>
      <p className="mt-1 text-sm text-slate-600">Zaloguj się swoim kontem, aby pobrać token JWT.</p>

      {errorMessage && (
        <div role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
          {errorMessage}
        </div>
      )}

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
        <div>
          <label htmlFor="login-username" className="block text-xs font-semibold text-slate-700">Nazwa użytkownika</label>
          <input
            id="login-username"
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700">Hasło</label>
          <input
            id="login-password"
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Logowanie...' : 'Zaloguj się'}
        </button>
      </form>
    </section>
  );
}