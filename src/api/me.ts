import { api } from './client';
import type { Envelope, Me } from './types';

/** docs/api/profile.md §1: 200 = signed in, 401 = not. */
export async function getMe(): Promise<Me> {
  const res = await api.get<Envelope<Me>>('/me');
  return res.data.data;
}

/**
 * Only the fields that change. `avatar: null` removes the picture; leaving it out leaves it
 * alone, so a rename cannot lose it (profile.md §2).
 */
export type MePatch = Partial<
  Pick<Me, 'fullName' | 'defaultCurrency' | 'language' | 'timezone' | 'darkMode' | 'avatar'>
>;

/** profile.md §2: only what changes; the answer is the whole profile. */
export async function patchMe(body: MePatch): Promise<Me> {
  const res = await api.patch<Envelope<Me>>('/me', body);
  return res.data.data;
}

/** profile.md §4: 204. Every other session of the account is signed out. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  await api.put('/me/password', { currentPassword, newPassword });
}
