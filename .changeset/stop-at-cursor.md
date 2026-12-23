---
'graphql-language-service': patch
---

Stop token lookup once the parser reaches the cursor. This reduces autocomplete latency when editing near the start of a long document.
