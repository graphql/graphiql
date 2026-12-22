---
'graphql-language-service': patch
---

Skip external fragments when the editor contains only comments, whitespace, commas or a byte order mark. This prevents diagnostics from pointing past the end of the document.
