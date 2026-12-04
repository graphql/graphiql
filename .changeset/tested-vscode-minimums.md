---
'vscode-graphql': major
'vscode-graphql-execution': major
'vscode-graphql-syntax': major
---

Require VS Code 1.104.0 or later and its Node.js 22.18.0 or newer extension host for language features, inline execution, and syntax highlighting. All three extensions share this minimum. Upgrade VS Code to use these releases; installing a newer system Node does not upgrade the extension host.

The language extension also includes the Astro compiler's WebAssembly file in its VSIX, restoring embedded GraphQL completion in Astro files.
