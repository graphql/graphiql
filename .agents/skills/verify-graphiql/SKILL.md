---
name: verify-graphiql
description: "Verify the GraphiQL web IDE in Chrome with the repository's Cypress harness. Use for query execution, editor formatting, schema search, history replay, or browser evidence after UI changes."
---

# Verify GraphiQL

Read the [feature map](features/README.md) and the matching recipe first. This drives the built GraphiQL web app in `packages/graphiql-e2e`. The language service, VS Code extensions and standalone examples have separate test surfaces.

## Launch

Use Bash, Node 24 (see `.node-version`), the pinned pnpm, curl and Chrome. From the repository root, prepare a fresh checkout once and rebuild after app changes.

```sh
pnpm install --frozen-lockfile
pnpm --filter graphiql-e2e exec cypress install
pnpm build:graphiql
.agents/skills/verify-graphiql/verify doctor
```

On headless Linux, install Cypress's system libraries and the dependencies for `xvfb-run`. For a private display, prefix each verification command as follows.

```sh
xvfb-run -a -s '-screen 0 1920x1080x24' .agents/skills/verify-graphiql/verify all
```

Each invocation owns one session from launch through teardown. The helper runs `GRAPHIQL_E2E_TARGET=built PORT=0 node test/e2e-server.js` inside the E2E workspace. It reads the assigned URL and PID from that child's log. The server listens on all interfaces by default and serves the build, `/graphql` and `/subscriptions` with an in-memory schema. No env file, migrations, data import or login is needed.

Use a separate checkout for concurrent builds or Cypress sessions. The server and evidence directories are unique, but the build directory and Cypress profile can be shared. Never attach to a running dev session. The usual `pnpm dev:graphiql` uses Vite and port 8080 for the API. This runner serves everything on its own port and exits after the selected tests.

## Doctor

Run `.agents/skills/verify-graphiql/verify doctor` first when anything looks off. Every drive also runs this read-only check before feature actions. It verifies the child PID and served HTML against the local build, queries `{ test { id } }` for `abc123`, then checks the GraphiQL title, populated Monaco editor, connected schema and enabled Run control. Require `doctor-ready.png` and a passing run. The startup log alone does not establish readiness.

If the build is stale, rerun `pnpm build:graphiql`. If Cypress fails before opening the browser, run `CYPRESS_VERIFY_TIMEOUT=120000 pnpm --filter graphiql-e2e exec cypress verify` with the same display setup.

## Drive

```sh
.agents/skills/verify-graphiql/verify run
.agents/skills/verify-graphiql/verify prettify
.agents/skills/verify-graphiql/verify docs
.agents/skills/verify-graphiql/verify history
.agents/skills/verify-graphiql/verify all
```

Choose the matching command. `all` covers every mapped entry. The runner loads [journeys.cy.js](cypress/journeys.cy.js) as a Cypress spec with the workspace's own support commands. To extend it, use `cy.visitGraphiQL({ query })` to open a share URL, `cy.typeInEditor` for user typing, `cy.clickExecuteQuery()` for Run, and `cy.showPlugin('History')` or `cy.showPlugin('Documentation Explorer')` for the side rail. Reuse selectors from `packages/graphiql-e2e/cypress/support/commands.ts` and the adjacent E2E specs.

## Evidence

Each invocation prints its unique `${TMPDIR:-/tmp}/verify-graphiql.<feature>.<suffix>` directory. Keep `revision`, the built `index.html`, `server.log`, `cypress.log`, the video in `videos/` and labeled PNGs in `screenshots/journeys.cy.js/`. Check the exit code and test counts. Report the directory and any failures or skips by ID. Record uncommitted app changes separately since `revision` identifies only HEAD.

- Show the action and resulting screen. Drive every listed entry through the UI. Direct model setters, injected storage and test endpoints cannot prove a user action.
- Check side effects independently, such as the real GraphQL request and response, the share URL or a restored history row after navigation. Intercept traffic passively. Mock only an external system behind an existing production boundary and disclose it.
- For dry runs or test modes, observe actual network, storage and file changes before claiming anything was skipped. Use only disposable inputs because URLs, logs and video can expose query data and headers.

## Cleanup

Let the foreground command finish or interrupt it with Ctrl+C. Cypress closes its browser. The helper stops and waits for its own server PID and removes its temporary spec directory on success or failure. Never kill by process name. Confirm the logged PID has exited, the temporary `verify-…` directory under `packages/graphiql-e2e` is gone and the video, screenshots and logs still exist. Preserve evidence from failed attempts as well.
