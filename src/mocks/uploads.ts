import { http, HttpResponse } from 'msw';
import type { Envelope, UploadedFile } from '@/api/types';
import { csrfFailed, withUser } from './respond';

/**
 * worker/uploadsProxy.ts, as a mock. Not the API: this is the app's own /uploads, which the Worker
 * forwards to the file service with the token added (docs/api/categories.md §4).
 *
 * Mocked so the icon picker works in Storybook, in the browser mock and in tests, with no token
 * and no network.
 *
 * **The uploaded file is deliberately not read.** `request.formData()` inside an msw handler never
 * settles in this environment -- it hangs rather than failing, which turns every icon test into a
 * timeout instead of an error. Nothing is lost by skipping it: the multipart handling that has to
 * be right, with the size and type rules, is the Worker's, and tests/worker/uploadsProxy.test.ts
 * builds those requests directly and checks each rule.
 *
 * So this answers like a file service that has accepted the file: a unique name, and the extension
 * a browser would have sent.
 */

let counter = 0;

export const uploadHandlers = [
  http.post('*/uploads', ({ request }) => {
    // The Worker wants this header too, so a cross-site form post cannot reach it.
    const denied = csrfFailed(request);
    if (denied) return denied;

    return withUser(() => {
      counter += 1;
      const filename = `${crypto.randomUUID().slice(0, 8)}-icon-${String(counter)}.png`;
      return HttpResponse.json<Envelope<UploadedFile>>({ data: { filename } }, { status: 201 });
    });
  }),

  /** A 1×1 transparent PNG, so an <img> has something to draw. */
  http.get('*/uploads/:name', () =>
    HttpResponse.arrayBuffer(
      Uint8Array.from(
        atob(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
        ),
        (c) => c.charCodeAt(0),
      ).buffer as ArrayBuffer,
      { headers: { 'content-type': 'image/png', 'cache-control': 'private, max-age=3600' } },
    ),
  ),
];
