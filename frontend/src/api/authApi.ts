import type { AuthResult, User } from '../types';
import { apiClient } from './client';

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface SignupPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  async signup(payload: SignupPayload): Promise<AuthResult> {
    const res = await apiClient.post<ApiResponse<AuthResult>>('/auth/signup', payload);
    return res.data.data;
  },

  async login(payload: LoginPayload): Promise<AuthResult> {
    const res = await apiClient.post<ApiResponse<AuthResult>>('/auth/login', payload);
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post('/auth/logout');
  },

  async me(): Promise<User> {
    const res = await apiClient.get<ApiResponse<User>>('/auth/me');
    return res.data.data;
  },

  async updateProfile(name: string): Promise<User> {
    const res = await apiClient.put<ApiResponse<User>>('/auth/me', { name });
    return res.data.data;
  },
};
