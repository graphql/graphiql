# Run a query

Run a named operation and read its result and HTTP metadata in the response pane.

## Sub-features

- `run-button` runs from the toolbar.
- `run-shortcut` runs from the focused query editor.
- `run-menu` runs from the editor context menu.
- `run-palette` selects the command through the command palette.

## How to get to it (user POV)

Open `query Proof { test { id } }`. Choose **Run operation**, press Ctrl+Enter (⌘+Enter on macOS) in the editor, or right-click the editor and choose **Run Operation**. You can also press F1 in the editor and search the command palette for **Run Operation**.

## Driving it with Cypress

Preconditions: The baseline schema returns `abc123` for `test.id`. Start each entry with the same single operation.

- **Run all four paths.** Use `.agents/skills/verify-graphiql/verify run`. Each opens the shared query through `cy.visitGraphiQL({ query })` and captures the input.
- **Toolbar.** `cy.clickExecuteQuery()` presses the enabled Run button.
- **Keyboard.** `cy.get(editor).realClick()` then `cy.realPress([modifier, 'Enter'])` runs without a button click.
- **Menu.** `cy.get(editor).realClick({ button: 'right' })` then `cy.contains('[role="menuitem"]', 'Run Operation', { includeShadowDom: true }).realClick()` selects the command.
- **Command palette.** Focus the editor, use `cy.realPress('F1')`, type `cy.realType('run operation')` and confirm `Run Operation` is visible before `cy.realPress('Enter')`.
- **Proof for each.** Observe the actual `POST /graphql` for `Proof`. Require the original query, status 200 and `{"data":{"test":{"id":"abc123"}}}`. The response pane must show `POST`, `200` and `abc123`.

## Gotchas

Schema introspection also posts to `/graphql`. Filter on `request.body.operationName`. HTTP 200 alone can include GraphQL errors.
