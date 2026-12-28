---
name: verify-vscode
description: 'Verify the packaged GraphQL VS Code extensions in a real local editor. Use after changes to syntax registration, completions, diagnostics, schema reloads, CodeLens execution, subscriptions or extension packaging.'
---

# Verify the GraphQL VS Code extensions

Read the [feature map](features/README.md) and the matching recipe first. Use the [packaged extension harness](../../../scripts/vscode-tests/README.md) for local desktop behavior. It drives VS Code through its public editor APIs, providers and commands. It cannot establish pixel layout, mouse behavior or remote host compatibility.

## Launch

From the repository root, use Node 24, the pinned pnpm and Bash. On Linux install the VS Code desktop libraries and `xvfb-run`. The harness caches editor downloads in `.vscode-test/`. Even with a cached editor, VS Code can make network requests during local extension installation. No Marketplace account, credentials or external GraphQL endpoint are required.

```sh
pnpm install --frozen-lockfile
pnpm exec turbo run build --filter=vscode-graphql... --filter=vscode-graphql-execution...
pnpm test:vscode --package-only
.agents/skills/verify-vscode/verify doctor
```

Repeat the build and packaging steps after changes. The runner installs the VSIX files in `out/vsix/` as supplied. It records the checkout revision at test time, so that revision alone cannot establish which code was packaged.

Each invocation starts and closes its own editor. The runner copies `scripts/vscode-tests/fixtures/` into a new workspace with a fresh profile and extension directory. It starts a loopback GraphQL server on an assigned port and supplies its URL through the copied configuration. Run packaging and tests serially in a checkout because they share build outputs and the editor cache. Use separate worktrees for parallel builds.

## Doctor

Run `.agents/skills/verify-vscode/verify doctor` when startup or installation looks wrong. This launches the syntax package alone and performs the same read-only checks that start every feature session. Require `PASS supported extension host runtime`, `PASS packaged syntax contributions` and exit 0. The driver verifies the installed extension path and opens `operation.graphql` in GraphQL mode. For language and execution, also require the corresponding activation check before relying on feature results.

## Drive

```sh
.agents/skills/verify-vscode/verify language
.agents/skills/verify-vscode/verify execution
.agents/skills/verify-vscode/verify all
.agents/skills/verify-vscode/verify all stable
```

Choose one mode. `language` runs both IPC and stdio. `all` includes syntax, language and execution. The default is the minimum supported editor from `scripts/vscode-tests/runtime.cjs`. Use the same artifacts for `stable` when checking compatibility. The helper runs `pnpm test:vscode` with a fresh report directory and adds `xvfb-run -a` on Linux.

To extend a journey, use the actual files, VS Code commands and checks in [suite.cjs](../../../scripts/vscode-tests/suite.cjs). Keep the recipe and the check in sync.

## Evidence

Keep the printed `verify-vscode.*` directory under `TMPDIR` (default `/tmp`). It contains `run.log` with the command and results, a summary JSON file, one JSON report per mode and transport, and host logs when available on failure. Require exit 0, `stage: completed`, `status: passed` and the expected `driver.checks` for each path. Record the actual editor version, host Node version, VSIX hashes and any `driver.limitations`. Copy the VSIX files alongside the reports before rebuilding if reviewers need the exact bytes.

Capture both the action and its outcome. Use the editor's providers or the command attached to the actual CodeLens. Verify side effects such as schema refresh, the HTTP operation and the rendered response independently. Only substitute external systems at a production boundary. The local endpoint stands in for a GraphQL service. Its request records are observations, never a way to trigger an action. For dry runs, inspect file and network activity before claiming a step was skipped.

## Cleanup

Allow the foreground runner to finish even on a failed check. It closes the fixture server and removes each temporary workspace, extension directory and profile. Confirm the paths in `driver.extensions` are gone and the reports and transcript remain. Keep `out/vsix/` and the reusable editor cache. After a hard interruption, verify process ownership and the exact temporary paths before cleaning up only that run. Never stop processes by name or touch a personal VS Code session.
