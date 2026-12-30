import { CSRF_HEADER, reportSessionExpired } from '@/api/client';
import { errorFromResponse } from '@/api/errors';
import type { Envelope, UploadedFile } from '@/api/types';

/**
 * Category icons. The file goes to the upload service, not to the salary-tracking API -- the API
 * only stores the filename it is given (docs/api/categories.md §4).
 *
 * Both calls here go to **this app's own origin**, where worker/uploadsProxy.ts adds the service's
 * token. That is the whole reason the token is not in this bundle: it would be readable in
 * devtools, and `<img src>` cannot send a header anyway, so every icon would need a fetch and a
 * blob URL. Through the proxy an icon is just a same-origin URL.
 */

/** Where worker/uploadsProxy.ts listens. Not under /api/v1: it is not the API. */
const UPLOADS_PATH = '/uploads';

/** Matched to the API's rule, so anything accepted here is a filename the API will store. */
export const ICON_ACCEPT = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml';

/** Also enforced in the Worker, where a person cannot skip it. */
export const MAX_ICON_BYTES = 2 * 1024 * 1024;

/**
 * What to put in `<img src>`, or null when there is no icon.
 *
 * Deliberately built from `category.icon` rather than the API's `iconUrl`: that one points
 * straight at the file service, which answers 401 without a token.
 */
export function iconSrc(icon: string | null | undefined): string | null {
  return icon ? `${UPLOADS_PATH}/${encodeURIComponent(icon)}` : null;
}

/** Uploads the file and answers the filename to send to the API as `icon`. */
export async function uploadIcon(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);

  // fetch, not the axios client: axios sends through XMLHttpRequest, and a multipart body is what
  // fetch is for. Content-Type is left alone on purpose -- the browser adds it with the boundary,
  // and setting it by hand produces a body the other end cannot split.
  const response = await fetch(UPLOADS_PATH, {
    method: 'POST',
    body,
    credentials: 'same-origin',
    headers: { Accept: 'application/json', [CSRF_HEADER.name]: CSRF_HEADER.value },
  });

  if (!response.ok) {
    const error = await errorFromResponse(response);
    // The one thing the axios interceptor would have done for us.
    if (error.status === 401 && error.code === 'SESSION_EXPIRED') reportSessionExpired();
    throw error;
  }

  const payload = (await response.json()) as Envelope<UploadedFile>;
  return payload.data.filename;
}
