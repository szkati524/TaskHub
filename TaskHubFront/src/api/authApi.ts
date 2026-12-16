import { apiClient } from "./axios";
import type { AuthResponse,LoginRequest,RegisterRequest } from "../types/model";

export async function LoginUser(payload: LoginRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(`/auth/login`,payload);
    return response.data;
}
export async function registerUser(payload: RegisterRequest): Promise<AuthResponse> {
    const response = await apiClient.post<AuthResponse>(`/auth/register`,payload);
    return response.data;
}