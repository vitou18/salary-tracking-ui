/**
 * The API's rule for a reference to an uploaded image, as a mock.
 *
 * Mirrors `src/lib/uploaded-image.ts` in the API, which both `categories.icon` and `users.avatar`
 * go through. Kept in one place here for the same reason it is one place there: two copies would
 * drift, and the mocks are what the UI tests believe about the API.
 *
 * A URL is refused outright, including one on the upload service itself -- the API stores a
 * filename and composes nothing, so a caller-chosen host can never reach an `<img src>`.
 */
const FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,122}[.](png|jpe?g|webp|avif|gif|svg)$/i;

export const IMAGE_NAME_ISSUE =
  'must be a filename with no slashes and one of these extensions: png, jpg, jpeg, webp, avif, gif, svg';

export const IMAGE_URL_ISSUE = 'must be a filename, not a URL';

/** The stored filename, or the issue to report against the field. */
export function imageFilename(value: unknown): { name: string } | { issue: string } {
  const raw = String(value).trim();

  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return { issue: IMAGE_URL_ISSUE };

  // A query string or fragment is not part of the name, so "x.png?v=2" is stored as "x.png".
  const name = raw.split(/[?#]/)[0] ?? '';

  if (!FILENAME.test(name) || name.includes('..')) return { issue: IMAGE_NAME_ISSUE };
  return { name };
}
