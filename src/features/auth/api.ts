import { api } from '@/api/client';
import { ApiError } from '@/api/errors';
import type { Envelope, LoginBody, Me, Paged, RegisterBody, Session } from '@/api/types';

/** docs/api/auth.md §2. Each call returns the `data` the screen needs. */

export async function register(body: RegisterBody): Promise<Me> {
  return (await api.post<Envelope<Me>>('/auth/register', body)).data.data;
}

export async function login(body: LoginBody): Promise<Me> {
  return (await api.post<Envelope<Me>>('/auth/login', body)).data.data;
}

/** A 401 here means "already signed out": the Log out button treats it as success. */
export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } catch (err) {
    if (!(err instanceof ApiError && err.status === 401)) throw err;
  }
}

export async function forgotPassword(email: string): Promise<string> {
  return (await api.post<Envelope<{ message: string }>>('/auth/forgot-password', { email })).data
    .data.message;
}

export async function resetPassword(token: string, password: string): Promise<void> {
  await api.post('/auth/reset-password', { token, password });
}

export async function listSessions(): Promise<Session[]> {
  return (await api.get<Paged<Session>>('/auth/sessions')).data.data;
}

export async function deleteSession(id: string): Promise<void> {
  await api.delete(`/auth/sessions/${encodeURIComponent(id)}`);
}
