# Editing and diagnostics

GraphQL suggests fields from the project schema and flags invalid selections while editing.

## Sub-features

- `edit-query` suggests a top-level field in a GraphQL file.
- `edit-error` reports an unknown field.
- `edit-embedded` suggests a nested field in TypeScript, Vue, Svelte and Astro.

## How to get to it (user POV)

Open `completion.graphql` and request suggestions after `gre`. Open `invalid.graphql` and inspect Problems. In each embedded document, request suggestions after `na` inside `user`.

## Driving it with VS Code

Preconditions: The fixture workspace loads `graphql.config.js` and its local `schema.graphql`. The language extension must activate when a document opens.

- **Run both transports.** Use `.agents/skills/verify-vscode/verify language`. Require `language extension activation` in each report.
- **Complete a query.** The driver runs `vscode.executeCompletionItemProvider` at `gre`. Require `greeting` in the results and a passing `config/schema loading and GraphQL completion` check.
- **Check Problems.** Require `GraphQL diagnostics` to find a diagnostic mentioning `missingField` for `invalid.graphql`.
- **Complete embedded queries.** Require `name` after `na` in `embedded.ts`, `embedded.vue`, `embedded.svelte` and `embedded.astro`. Check each embedded completion result separately.

## Gotchas

The driver registers Vue, Svelte and Astro language IDs for these fixtures. This checks the installed GraphQL extension's behavior in those documents. It does not exercise third-party framework extensions or the appearance of the suggestions popup.
