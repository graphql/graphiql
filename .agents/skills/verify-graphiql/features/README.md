# GraphiQL verification map

Read this index and the relevant recipe before driving GraphiQL. Each ID below is a Cypress test title and screenshot prefix in [journeys.cy.js](../cypress/journeys.cy.js).

## Baseline preconditions

Follow [Launch](../SKILL.md#launch) from the repository root. Use the built local app with its in-memory schema, a new browser session and the runner's assigned port. Each run checks the server, connected schema and Monaco editor before driving a feature. No account, API key or database is needed.

## Driving conventions

- Run `.agents/skills/verify-graphiql/verify all` for the map or use the command in a recipe for all its entry points. Each test starts with isolated browser storage. Keep dependent steps such as replaying a saved query in one test.
- Use a share URL to supply the starting document. The operation editor is `.graphiql-query-editor .view-lines`. In the recipes `modifier` means `Meta` on macOS and `Control` elsewhere.
- Wait for visible content, focus, a committed URL or the matching network request. Use trusted keyboard events for shortcuts.

## Proof and skip reporting

Record the revision, feature ID, evidence path, entry point and result. Check both the video and the resulting screen against the recipe. Report a failed precondition with the attempted command and missing state. A passing sibling cannot cover a failed or skipped path. Update the recipe and its test together when a path changes.

## Features

- [Run a query](run.md) checks the request, HTTP status and response.
- [Prettify a query](prettify.md) checks editor formatting and the share URL.
- [Search documentation](docs.md) checks search results, type details and navigation back.
- [Replay history](history.md) checks persistence, restoration and repeat execution.
