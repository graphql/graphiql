# Working in GraphiQL

Use Node.js 24 (`.node-version`) and the pnpm version in the root `package.json`. Run `pnpm install --frozen-lockfile` from the repository root. See [DEVELOPMENT.md](DEVELOPMENT.md) for setup and watch commands.

## Find the package

- `packages/graphiql` assembles the IDE. Shared components, hooks and stores live in `packages/graphiql-react`. Look in `packages/graphiql-plugin-*` for individual panels and `packages/graphiql-toolkit` for transport and storage.
- `packages/graphql-language-service` provides editor-independent GraphQL features. The `graphql-lsp` command lives in `packages/graphql-language-service-cli` and starts the server in `packages/graphql-language-service-server`. Check `monaco-graphql`, `cm6-graphql` or `codemirror-graphql` for editor integration.
- `packages/vscode-graphql`, `packages/vscode-graphql-execution` and `packages/vscode-graphql-syntax` ship separate extensions. See the [packaged extension tests](scripts/vscode-tests/README.md) for compatibility checks.

## Build and verify

Use the package name from its `package.json` in Turbo filters. For example, `pnpm exec turbo run test --filter=@graphiql/react` builds prerequisites before testing. The React browser tests need Chromium. Install it with `pnpm --filter @graphiql/react exec playwright install chromium`.

- For **GraphiQL UI** changes, `pnpm dev:graphiql` serves the source app from `packages/graphiql-e2e`. `pnpm e2e` runs the full Cypress suite against the built app. Both commands use port 8080, so run them separately. Use [verify-graphiql](.agents/skills/verify-graphiql/SKILL.md) to drive a specific feature in Chrome on a dynamically assigned port.
- For **VS Code** changes, use [verify-vscode](.agents/skills/verify-vscode/SKILL.md) to exercise the extensions in an isolated editor. Repackage after edits because the test runner installs existing VSIX files.
- When changing **package exports or dependencies**, run `pnpm build` then `pnpm test:consumers` to check packed packages outside the workspace.
- For **repository checks**, `pnpm test` runs script and package tests. `pnpm types:check` checks types. `pnpm lint` checks lint, formatting and spelling.

When opening or updating a pull request, use [graphiql-pr](.agents/skills/graphiql-pr/SKILL.md) to choose verification steps and attach before and after screenshots when useful.

Keep shared instructions in `AGENTS.md` and project skills in `.agents/skills/`. `CLAUDE.md` and `.claude/skills` link to those sources.
