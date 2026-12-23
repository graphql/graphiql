---
'graphql-language-service-server': patch
---

Stop logging an error for every request on a file that does not belong to any project in the GraphQL config. The message is now only logged in debug mode.
