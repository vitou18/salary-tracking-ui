import type { Currency } from '@/api/types';
import { useCurrentUser } from '@/features/auth/session';

/**
 * The one currency every screen shows (decision 2026-12-18): the user's own choice, which is
 * the profile's `defaultCurrency`. Screens never show $ and ៛ side by side; they pick this
 * currency's block from what the API returns. Signed-in screens only.
 */
export function useCurrency(): Currency {
  return useCurrentUser().defaultCurrency;
}
