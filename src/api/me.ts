import { api } from './client';
import type { Envelope, Me } from './types';

/** docs/api/profile.md §1: 200 = signed in, 401 = not. */
export async function getMe(): Promise<Me> {
  const res = await api.get<Envelope<Me>>('/me');
  return res.data.data;
}
