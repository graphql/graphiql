---
'graphql-language-service-server': major
---

Update `vscode-languageserver` to version 11. The connection returned by `startServer` now requires notification handlers to return `void` or `Promise<void>`; callbacks that return a value must discard it before returning.
