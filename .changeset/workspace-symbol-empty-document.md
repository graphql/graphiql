---
'graphql-language-service-server': patch
---

Fix `workspace/symbol` failing with `Cannot read properties of undefined (reading 'query')` when a cached document contains no GraphQL.
