import { beforeEach, describe, expect, it, vi } from 'vitest'; 
import { apiClient } from './axios'; 
import { 
  createUser, 
  deleteUser, 
  getAllUsers, 
  getUserById, 
  getUsersByRole, 
  updateUser, 
} from './usersApi';
import type { Role, UserRequest, UserResponse } from '../types/model'; 

vi.mock('./axios', () => ({ 
  apiClient: { 
    get: vi.fn(), 
    post: vi.fn(), 
    put: vi.fn(), 
    delete: vi.fn(), 
  },
}));

const sampleUser: UserResponse = { 
  id: 1, 
  username: 'jan_kowalski', 
  email: 'jan@taskhub.pl', 
  role: 'ROLE_ADMIN', 
};

describe('usersApi', () => { 
  beforeEach(() => {
    vi.clearAllMocks(); 
  });

  it('getAllUsers wysyła GET na /users i zwraca listę użytkowników', async () => { 
    const mockUsers: UserResponse[] = [sampleUser]; 
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: mockUsers }); 

    const result = await getAllUsers(); 

    expect(apiClient.get).toHaveBeenCalledTimes(1); 
    expect(apiClient.get).toHaveBeenCalledWith('/users'); 
    expect(result).toEqual(mockUsers); 
  });

  it('getUserById wysyła GET na /users/{id} i zwraca użytkownika', async () => { 
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: sampleUser }); 

    const result = await getUserById(1); 

    expect(apiClient.get).toHaveBeenCalledTimes(1); 
    expect(apiClient.get).toHaveBeenCalledWith('/users/1'); 
    expect(result).toEqual(sampleUser);
  });

  it('getUsersByRole wysyła GET na /users/role/{role} i zwraca użytkowników danej roli', async () => { 
    const role: Role = 'ROLE_PM'; 
    const pmUsers: UserResponse[] = [ 
      { id: 4, username: 'pm_anna', email: 'anna.pm@taskhub.pl', role: 'ROLE_PM' }, 
    ];
    vi.mocked(apiClient.get).mockResolvedValueOnce({ data: pmUsers }); 

    const result = await getUsersByRole(role); 

    expect(apiClient.get).toHaveBeenCalledTimes(1); 
    expect(apiClient.get).toHaveBeenCalledWith('/users/role/ROLE_PM'); 
    expect(result).toEqual(pmUsers); 
  });

  it('createUser wysyła POST na /users z payloadem i zwraca utworzonego użytkownika', async () => { 
    const payload: UserRequest = {
      username: 'nowy_user', 
      email: 'nowy@taskhub.pl', 
      password: 'Haslo123!@#', 
      role: 'ROLE_EMPLOYEE', 
    };
    const createdUser: UserResponse = { 
      id: 9, 
      username: 'nowy_user', 
      email: 'nowy@taskhub.pl', 
      role: 'ROLE_EMPLOYEE', 
    };
    vi.mocked(apiClient.post).mockResolvedValueOnce({ data: createdUser }); 

    const result = await createUser(payload); 

    expect(apiClient.post).toHaveBeenCalledTimes(1); 
    expect(apiClient.post).toHaveBeenCalledWith('/users', payload); 
    expect(result).toEqual(createdUser); 
  });

  it('updateUser wysyła PUT na /users/{id} z payloadem i zwraca zaktualizowanego użytkownika', async () => { 
    const payload: UserRequest = { 
      username: 'jan_zmieniony', 
      email: 'jan.nowy@taskhub.pl', 
      password: 'NoweHaslo123!', 
      role: 'ROLE_PM', 
    };
    const updatedUser: UserResponse = { 
      id: 1, 
      username: 'jan_zmieniony', 
      email: 'jan.nowy@taskhub.pl',
      role: 'ROLE_PM', 
    };
    vi.mocked(apiClient.put).mockResolvedValueOnce({ data: updatedUser }); 

    const result = await updateUser(1, payload); 

    expect(apiClient.put).toHaveBeenCalledTimes(1); 
    expect(apiClient.put).toHaveBeenCalledWith('/users/1', payload); 
    expect(result).toEqual(updatedUser); 
  });

  it('deleteUser wysyła DELETE na /users/{id}', async () => { 
    vi.mocked(apiClient.delete).mockResolvedValueOnce({ data: undefined }); 

    await expect(deleteUser(1)).resolves.toBeUndefined(); 

    expect(apiClient.delete).toHaveBeenCalledTimes(1); 
    expect(apiClient.delete).toHaveBeenCalledWith('/users/1'); 
  });

  it('deleteUser przepuszcza błąd, gdy backend odrzuci żądanie (np. próba usunięcia deleted_user)', async () => { 
    vi.mocked(apiClient.delete).mockRejectedValueOnce(new Error('Cannot delete system user')); 

    await expect(deleteUser(99)).rejects.toThrow('Cannot delete system user'); 
  });
});