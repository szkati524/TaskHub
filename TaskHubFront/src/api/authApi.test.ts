import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { apiClient } from './axios'; 
import { LoginUser, registerUser } from './authApi'; 
import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/model'; 

vi.mock('./axios', () => ({
  apiClient: { 
    post: vi.fn(), 
  },
}));

describe('authApi', () => { 
  beforeEach(() => { 
    vi.clearAllMocks(); 
  });

  it('LoginUser wysyła POST na /auth/login i zwraca dane użytkownika', async () => { 
    const payload: LoginRequest = { 
      username: 'jan_kowalski', 
      password: 'SecretPassword123!', 
    };

    const mockResponse: AuthResponse = { 
      token: 'jwt-token-example', 
      username: 'jan_kowalski', 
      role: 'ROLE_EMPLOYEE', 
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockResponse }); 

    const result = await LoginUser(payload); 

    expect(apiClient.post).toHaveBeenCalledTimes(1); 
    expect(apiClient.post).toHaveBeenCalledWith('/auth/login', payload); 
    expect(result).toEqual(mockResponse); 
  });

  it('registerUser wysyła POST na /auth/register i zwraca dane nowego konta', async () => { 
    const payload: RegisterRequest = { 
      username: 'anna_nowak', 
      email: 'anna@taskhub.pl', 
      password: 'StrongPassword123!', 
    };

    const mockResponse: AuthResponse = { 
      token: 'jwt-register-token', 
      username: 'anna_nowak', 
      role: 'ROLE_EMPLOYEE', 
    };

    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: mockResponse }); 

    const result = await registerUser(payload); 

    expect(apiClient.post).toHaveBeenCalledWith('/auth/register', payload); 
    expect(result).toEqual(mockResponse); 
  });

  it('LoginUser przepuszcza błąd, gdy apiClient.post odrzuci żądanie', async () => { 
    const payload: LoginRequest = { 
      username: 'zly_login',
      password: 'zle_haslo', 
    };

    const networkError = new Error('Request failed with status code 401'); 
    vi.mocked(apiClient.post).mockRejectedValueOnce(networkError); 

    await expect(LoginUser(payload)).rejects.toThrow('Request failed with status code 401'); 
  });
});