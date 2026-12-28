# Search documentation

Find a schema type by name, inspect it and navigate back to the schema.

## Sub-features

- `docs-rail` searches from the Documentation Explorer panel.
- `docs-shortcut` opens and focuses search directly from the editor.

## How to get to it (user POV)

Select **Show Documentation Explorer** in the side rail or press Ctrl+K (⌘+K on macOS) in the query editor. Search for `test`, choose `TestInput`, then return to **Root**.

## Driving it with Cypress

Preconditions: The local schema is connected and includes `TestInput`. The panel starts closed.

- **Run both paths.** Use `.agents/skills/verify-graphiql/verify docs`.
- **Rail.** `cy.showPlugin('Documentation Explorer')` opens the labeled panel.
- **Keyboard.** `cy.get(editor).realClick()` then `cy.realPress([modifier, 'k'])` must give `cy.dataCy('doc-explorer-input')` focus before typing.
- **Search.** `cy.dataCy('doc-explorer-input').type('test')` must produce seven `doc-explorer-option` results. Capture the list.
- **Inspect.** `cy.contains('[data-cy="doc-explorer-option"]', /^TestInput$/).click()` must show `TestInput` in the current breadcrumb. Capture the type page.
- **Return.** `cy.get('.graphiql-doc-explorer-breadcrumb-root').click()` must remove the breadcrumb and reveal the schema root rows on both paths.

## Gotchas

The shortcut requires focus inside GraphiQL. Search is debounced. Wait for the result set before selecting the exact type. If the fixture changes, report the missing type or changed results and check the schema before updating the expectation.
