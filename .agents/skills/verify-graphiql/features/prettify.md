# Prettify a query

Turn a compact query into an indented document that can be shared by URL.

## Sub-features

- `prettify-button` formats from the tab strip.
- `prettify-shortcut` formats with the editor shortcut.
- `prettify-menu` formats from the editor context menu.
- `prettify-palette` selects the command through the command palette.

## How to get to it (user POV)

Open `{test{id}}`. Choose **Prettify editors**, press Ctrl+Shift+P with the editor focused, or right-click it and choose **Prettify Editors**. You can also press F1 in the editor and search the command palette for **Prettify Editors**.

## Driving it with Cypress

Preconditions: Start with the compact document and the default formatter.

- **Run all four paths.** Use `.agents/skills/verify-graphiql/verify prettify`. Each starts with `cy.visitGraphiQL({ query: '{test{id}}' })`.
- **Tab strip.** `cy.clickPrettify()` selects the formatting button.
- **Keyboard.** `cy.get(editor).realClick()` then `cy.realPress(['Control', 'Shift', 'p'])` invokes formatting.
- **Menu.** `cy.get(editor).realClick({ button: 'right' })` then `cy.contains('[role="menuitem"]', 'Prettify Editors', { includeShadowDom: true }).realClick()` invokes the same action.
- **Command palette.** Focus the editor, use `cy.realPress('F1')`, type `cy.realType('prettify editors')` and confirm `Prettify Editors` is visible before `cy.realPress('Enter')`.
- **Proof for each.** Require five visible lines of GraphQL and the exact text `'{\n  test {\n    id\n  }\n}\n'` with `cy.assertEditorValue(formatted)`. The decoded `query` parameter from `cy.location('search')` must match, including the trailing newline.

## Gotchas

Use Control even on macOS. The formatter loads asynchronously. The demo's `onPrettifyQuery=true` option replaces the formatter and invalidates this journey.
