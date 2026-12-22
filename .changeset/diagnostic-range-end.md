---
'graphql-language-service': patch
'monaco-graphql': patch
'cm6-graphql': patch
---

Fix diagnostic ranges that were off by one at the end. Validation errors and deprecation warnings no longer highlight the character after the reported token in LSP clients and `codemirror-graphql`, and syntax errors now highlight the whole token in `monaco-graphql` and `cm6-graphql`.
