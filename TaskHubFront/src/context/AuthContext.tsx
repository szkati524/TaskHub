import { createContext, useContext, useState, type ReactNode } from 'react'; 
import { TOKEN_STORAGE_KEY } from '../api/axios'; 
import type { AuthResponse, Role } from '../types/model'; 

const USER_STORAGE_KEY = 'taskhub_auth_user'; 

interface StoredAuthUser { 
  username: string; 
  role: Role; 
} 

interface AuthContextValue { 
  user: StoredAuthUser | null; 
  isAuthenticated: boolean;
  saveAuthSession: (auth: AuthResponse) => void; 
  logout: () => void; 
} 

const AuthContext = createContext<AuthContextValue | undefined>(undefined); 

function readInitialUser(): StoredAuthUser | null { 
  const token = localStorage.getItem(TOKEN_STORAGE_KEY); 
  const rawUser = localStorage.getItem(USER_STORAGE_KEY); 
  if (!token || !rawUser) { 
    return null; 
  } 
  try { 
    return JSON.parse(rawUser) as StoredAuthUser; 
  } catch { 
    return null; 
  } 
} 

export function AuthProvider({ children }: { children: ReactNode }) { 
  const [user, setUser] = useState<StoredAuthUser | null>(() => readInitialUser()); 

  function saveAuthSession(auth: AuthResponse) { 
    localStorage.setItem(TOKEN_STORAGE_KEY, auth.token); 
    const nextUser: StoredAuthUser = { username: auth.username, role: auth.role }; 
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser)); 
    setUser(nextUser); 
  } 

  function logout() { 
    localStorage.removeItem(TOKEN_STORAGE_KEY); 
    localStorage.removeItem(USER_STORAGE_KEY); 
    setUser(null); 
  } 

  return ( 
    <AuthContext.Provider value={{ user, isAuthenticated: Boolean(user), saveAuthSession, logout }}>
      {children} 
    </AuthContext.Provider>
  ); 
} 

export function useAuth(): AuthContextValue { 
  const context = useContext(AuthContext); 
  if (!context) { 
    throw new Error('useAuth musi być użyty wewnątrz AuthProvider'); 
  } 
  return context; 
} 