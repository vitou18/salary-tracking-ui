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

/**
 * The same ApiError, from a `fetch` Response.
 *
 * The icon upload goes through fetch rather than axios: a multipart body is exactly what fetch is
 * for, and axios would send it through XMLHttpRequest. One error type either way, so nothing
 * downstream has to know which call it came from.
 */
export async function errorFromResponse(response: Response): Promise<ApiError> {
  const requestId = response.headers.get('x-request-id') ?? undefined;
  const retryAfter = Number(response.headers.get('retry-after'));

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Not JSON -- a proxy or the platform answered, not the app.
  }

  if (isErrorBody(body)) {
    const { code, message, details } = body.error;
    return new ApiError(
      response.status,
      code,
      message,
      details ?? [],
      requestId,
      Number.isFinite(retryAfter) ? retryAfter : undefined,
    );
  }

  return new ApiError(
    response.status,
    'UNKNOWN',
    `Request failed with status ${String(response.status)}`,
    [],
    requestId,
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
