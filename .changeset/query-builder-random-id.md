---
'@graphiql/plugin-query-builder': patch
---

Fix adding and rendering list argument items on pages that are not a secure context (plain HTTP on a non-localhost host). `crypto.randomUUID` is only available in secure contexts, so list row ids now fall back to a timestamp + random suffix when it is missing, as `@graphiql/plugin-collections` already does.
