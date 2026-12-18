/**
 * Unique id for list rows. Uses `crypto.randomUUID` when available. Browsers
 * only expose it in secure contexts (HTTPS or localhost), so on plain HTTP fall
 * back to a timestamp + random suffix. The ids are only React keys and don't
 * need to be cryptographically strong. Mirrors `randomId` in
 * `@graphiql/plugin-collections`.
 */
export function randomId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
