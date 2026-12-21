/**
 * Unique id for things like stored queries, collections and list rows.
 *
 * Uses `crypto.randomUUID` when available. Browsers only expose it in secure
 * contexts (HTTPS or localhost), so on plain HTTP it falls back to a
 * timestamp + random suffix. The ids are not meant to be cryptographically
 * strong.
 */
export function randomId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
