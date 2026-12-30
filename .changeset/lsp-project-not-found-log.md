---
'graphql-language-service-server': patch
---

Do not log an error for files outside every project; the language server now only reports `ProjectNotFoundError` in debug mode (#2498)
