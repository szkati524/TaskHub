import { apiClient } from './axios'; 
import type { Role, UserRequest, UserResponse } from '../types/model'; 

export async function getAllUsers(): Promise<UserResponse[]> { 
  const response = await apiClient.get<UserResponse[]>('/users'); 
  return response.data; 
} 

export async function getUserById(id: number): Promise<UserResponse> { 
  const response = await apiClient.get<UserResponse>(`/users/${id}`); 
  return response.data; 
} 

export async function getUsersByRole(role: Role): Promise<UserResponse[]> { 
  const response = await apiClient.get<UserResponse[]>(`/users/role/${role}`); 
  return response.data; 
} 

export async function createUser(payload: UserRequest): Promise<UserResponse> { 
  const response = await apiClient.post<UserResponse>('/users', payload); 
  return response.data; 
} // Koniec createUser

export async function updateUser(id: number, payload: UserRequest): Promise<UserResponse> { 
  const response = await apiClient.put<UserResponse>(`/users/${id}`, payload); 
  return response.data; 
} 

export async function deleteUser(id: number): Promise<void> { 
  await apiClient.delete<void>(`/users/${id}`); 
} 