import { isAxiosError } from 'axios';
import type { ApiErrorBody, ApiErrorCode } from './types';

/** One error type for the whole UI, whatever went wrong on the way. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly details: { field: string; issue: string }[] = [],
    readonly requestId?: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function isErrorBody(body: unknown): body is ApiErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'error' in body &&
    typeof (body as ApiErrorBody).error?.code === 'string'
  );
}

export function toApiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (isAxiosError(err)) {
    const res = err.response;
    if (!res) return new ApiError(0, 'NETWORK_ERROR', err.message);
    const requestId = res.headers?.['x-request-id'] as string | undefined;
    const retryAfter = Number(res.headers?.['retry-after']);
    if (isErrorBody(res.data)) {
      const { code, message, details } = res.data.error;
      return new ApiError(
        res.status,
        code,
        message,
        details,
        requestId,
        Number.isFinite(retryAfter) ? retryAfter : undefined,
      );
    }
    return new ApiError(res.status, 'UNKNOWN', err.message, [], requestId);
  }
  return new ApiError(0, 'UNKNOWN', err instanceof Error ? err.message : String(err));
}
