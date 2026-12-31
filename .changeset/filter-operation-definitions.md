---
'graphql-language-service': patch
---

Reduce work on each editor change by collecting operations directly from the document's definitions. Nested fields no longer need to be visited to find operations.
