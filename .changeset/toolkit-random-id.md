---
'@graphiql/toolkit': minor
'@graphiql/plugin-collections': patch
---

Add a shared `randomId()` helper to `@graphiql/toolkit`. It uses `crypto.randomUUID` when available and falls back to a timestamp + random suffix in non-secure contexts (plain HTTP), where `crypto.randomUUID` is undefined. `HistoryStore` and `@graphiql/plugin-collections` now use it instead of their own copies.
