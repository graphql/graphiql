# File recognition

Opening a GraphQL operation should select GraphQL language mode automatically.

## Sub-features

- `syntax-open` recognizes a GraphQL file with only the syntax extension installed.
- `syntax-assets` checks the packaged grammar and language configuration contributions.

## How to get to it (user POV)

Open `operation.graphql` and check the language mode in the editor status bar.

## Driving it with VS Code

Preconditions: Package the syntax extension as described in [Launch](../SKILL.md#launch).

- **Open the operation.** Run `.agents/skills/verify-vscode/verify doctor`. The driver opens `operation.graphql` and requires the document language ID to be `graphql`.
- **Check the installation.** Require `packaged syntax contributions` in the syntax report. Each contributed grammar must have a scope name and each declared configuration file must exist in the installed VSIX.

## Gotchas

Registration alone cannot prove how a token is colored. For grammar changes also run `pnpm --filter vscode-graphql-syntax test` and inspect the affected token assertions.
