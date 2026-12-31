---
'graphql-language-service-server': patch
---

Skip `node_modules` by default when caching project documents at startup, unless `documents` explicitly points into it. A user-configured `exclude` still applies.
