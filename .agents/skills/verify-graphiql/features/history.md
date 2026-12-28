# Replay history

Restore a previously executed operation after leaving the page and run it again without creating a duplicate.

## Sub-features

- `history-rail` checks recording while History is closed, restoring the saved operation and rerunning it.

## How to get to it (user POV)

Run `query Proof { test { id } }`, then open a different query in the same browser. Choose **Show History** in the side rail, select **Proof** and choose **Run operation** again.

## Driving it with Cypress

Preconditions: Start with empty history and a connected local schema. Keep the full journey in one browser session.

- **Run the path.** Use `.agents/skills/verify-graphiql/verify history`.
- **Record.** `cy.clickExecuteQuery()` on `Proof` must send a real request and display `abc123` with status 200.
- **Revisit.** `cy.visitGraphiQL({ query: 'query Other { isTest }' })` loads a different document on the same origin. `cy.showPlugin('History')` must reveal `Set active: Proof`. Capture both the current editor and saved row.
- **Restore.** `cy.get('[aria-label="Set active: Proof"]').click()` must restore the original editor text. `cy.waitForQueryCommit(query)` confirms the saved query matches it.
- **Replay.** `cy.clickExecuteQuery()` must send a second `Proof` request, show `abc123` again and leave exactly one `.graphiql-history-item`.

## Gotchas

Selecting a row loads it. Execution requires another Run action. A new test or a changed port loses the saved history. A second request with different variables or headers can create another entry.

At `e6ca4cd5`, replaying this query with no variables produces two visible `Proof` rows. The first record in `graphiql:queries` omits `variables` and the second stores an empty string. Record this as a failure even if both requests succeed. Keep the empty initial Variables editor and the one-row assertion. Compare `history-rail-before.png` with `history-rail-replayed.png`.
