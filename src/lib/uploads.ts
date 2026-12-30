import { CSRF_HEADER, reportSessionExpired } from '@/api/client';
import { errorFromResponse } from '@/api/errors';
import type { Envelope, UploadedFile } from '@/api/types';

/**
 * Uploaded images: category icons and profile avatars. The file goes to the upload service, not
 * to the salary-tracking API -- the API only stores the filename it is given
 * (docs/api/categories.md §4, docs/api/profile.md §2).
 *
 * Both calls here go to **this app's own origin**, where worker/uploadsProxy.ts adds the service's
 * token. That is the whole reason the token is not in this bundle: it would be readable in
 * devtools, and `<img src>` cannot send a header anyway, so every icon would need a fetch and a
 * blob URL. Through the proxy an image is just a same-origin URL.
 */

/** Where worker/uploadsProxy.ts listens. Not under /api/v1: it is not the API. */
const UPLOADS_PATH = '/uploads';

/** Matched to the API's rule, so anything accepted here is a filename the API will store. */
export const IMAGE_ACCEPT = 'image/png,image/jpeg,image/webp,image/avif,image/gif,image/svg+xml';

/** Also enforced in the Worker, where a person cannot skip it. */
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * What to put in `<img src>`, or null when there is no image.
 *
 * Built from the filename the API stores. The API returns no URL at all, by design: it does not
 * know where the files live, so composing the path is this side's job.
 */
export function uploadedSrc(name: string | null | undefined): string | null {
  return name ? `${UPLOADS_PATH}/${encodeURIComponent(name)}` : null;
}

/** Uploads the file and answers the filename to send to the API as `icon` or `avatar`. */
export async function uploadImage(file: File): Promise<string> {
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
