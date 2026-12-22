# @graphiql/plugin-collections

## 1.0.3

### Patch Changes

- [#4873](https://github.com/graphql/graphiql/pull/4873) [`b0918f8`](https://github.com/graphql/graphiql/commit/b0918f8fc52974afed9bf922e73f2e14e7430c9e) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Keep line heights, menu selection weight, Markdown code styling, and rounded corners consistent when dialogs, menus, and tooltips render in an external `portalContainer`.

- [#4874](https://github.com/graphql/graphiql/pull/4874) [`4dafb27`](https://github.com/graphql/graphiql/commit/4dafb2710e025096661321443049e3743005d4d2) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Customize font weights across GraphiQL and its panels with `--font-weight-regular` (400), `--font-weight-medium` (500), `--font-weight-semibold` (600), and `--font-weight-bold` (700). The session header and small rounded corners now use current design tokens. Custom styles can still read the v5 variables.

- [#4869](https://github.com/graphql/graphiql/pull/4869) [`4d2e30c`](https://github.com/graphql/graphiql/commit/4d2e30ccec06a6231f620320da98d9325c5cd736) Thanks [@stech-mostafa](https://github.com/stech-mostafa)! - Add a shared `randomId()` helper to `@graphiql/toolkit`. It uses `crypto.randomUUID` when available and falls back to a timestamp + random suffix in non-secure contexts (plain HTTP), where `crypto.randomUUID` is undefined. `HistoryStore` and `@graphiql/plugin-collections` now use it instead of their own copies.
- Updated dependencies [[`b0918f8`](https://github.com/graphql/graphiql/commit/b0918f8fc52974afed9bf922e73f2e14e7430c9e), [`4dafb27`](https://github.com/graphql/graphiql/commit/4dafb2710e025096661321443049e3743005d4d2), [`9e1fda7`](https://github.com/graphql/graphiql/commit/9e1fda7a78d8adc5304b7495878ae64e565a5f3d), [`ffdd9ee`](https://github.com/graphql/graphiql/commit/ffdd9eea86f473aa038c01fd4058b8d84e380111), [`155520f`](https://github.com/graphql/graphiql/commit/155520f2c31d6a89cf5b4f4635be7498396cb541), [`4d2e30c`](https://github.com/graphql/graphiql/commit/4d2e30ccec06a6231f620320da98d9325c5cd736)]:
  - @graphiql/react@1.3.0
  - @graphiql/toolkit@1.2.0

## 1.0.2

### Patch Changes

- [#4838](https://github.com/graphql/graphiql/pull/4838) [`a58698d`](https://github.com/graphql/graphiql/commit/a58698d05fc5e6fe78222b433cb6771a24c5e941) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Use GraphiQL's shared form styles in Collections. The save dialog and inline editors now use the selected body font size.

- [#4780](https://github.com/graphql/graphiql/pull/4780) [`b0abd60`](https://github.com/graphql/graphiql/commit/b0abd608be41fe9789b76ca6376f602a1941441a) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Give the built-in sidebar panes a shared horizontal inset and remove duplicate padding from their content.

- [#4840](https://github.com/graphql/graphiql/pull/4840) [`b80272a`](https://github.com/graphql/graphiql/commit/b80272a1a8b9e14baa246ed0305d786b3a9cd9b0) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Add themed `Input`, `Select`, and `Textarea` components with native props and refs. Collections uses the new components for its save, rename, import, and export fields.
- Updated dependencies [[`a58698d`](https://github.com/graphql/graphiql/commit/a58698d05fc5e6fe78222b433cb6771a24c5e941), [`d5c1c60`](https://github.com/graphql/graphiql/commit/d5c1c606a2bf62946f7a1dd386689ea1aad1d605), [`bfc9670`](https://github.com/graphql/graphiql/commit/bfc9670645fbc31fa72f5809e3a2ee8d7fd0cc8d), [`781075e`](https://github.com/graphql/graphiql/commit/781075e2780e4f450e33fdb5978f80b5901caa33), [`a53c42a`](https://github.com/graphql/graphiql/commit/a53c42a93f405d114ed31d81d8b9b233a1f33b61), [`b0abd60`](https://github.com/graphql/graphiql/commit/b0abd608be41fe9789b76ca6376f602a1941441a), [`c13ae89`](https://github.com/graphql/graphiql/commit/c13ae8915f6f5fef22ddeb9bb3477b85dc67bfa5), [`982e4c8`](https://github.com/graphql/graphiql/commit/982e4c8fc31240be9363d3cc3df76ff9e93cefff), [`f4871ef`](https://github.com/graphql/graphiql/commit/f4871ef288402e1171f3e9832294e8732982d6ba), [`b80272a`](https://github.com/graphql/graphiql/commit/b80272a1a8b9e14baa246ed0305d786b3a9cd9b0)]:
  - @graphiql/react@1.1.0

## 1.0.1

### Patch Changes

- [#4734](https://github.com/graphql/graphiql/pull/4734) [`1a78747`](https://github.com/graphql/graphiql/commit/1a7874770c53700076427c6f7c5a4c4c183d1d06) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Update dependencies, including upstream security fixes.

- [#4745](https://github.com/graphql/graphiql/pull/4745) [`a8393d0`](https://github.com/graphql/graphiql/commit/a8393d02b9b4260832821c37ccd6dec4a322317a) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Reset the collection save form for each save request and reduce extra renders when the query builder follows editor changes.
- Updated dependencies [[`1a78747`](https://github.com/graphql/graphiql/commit/1a7874770c53700076427c6f7c5a4c4c183d1d06), [`1a78747`](https://github.com/graphql/graphiql/commit/1a7874770c53700076427c6f7c5a4c4c183d1d06), [`3e940f6`](https://github.com/graphql/graphiql/commit/3e940f6c7608745b49e93625100886a9d610d32f)]:
  - @graphiql/react@1.0.1

## 1.0.0

### Major Changes

- [#4359](https://github.com/graphql/graphiql/pull/4359) [`ac56840`](https://github.com/graphql/graphiql/commit/ac5684038d1147650ac4203b47ff0f49e905e5cd) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Add `@graphiql/plugin-collections` for saving operations in named collections, reopening them in tabs, and sharing or importing collections as JSON. Save with Cmd+S/Ctrl+S or the Save button. Re-saving an operation opened from a collection updates that saved item. Imports match items by stable ID and offer conflict resolution; merging preserves existing items.

  Use `COLLECTIONS_PLUGIN` for the default configuration, or `collectionsPlugin(options)` to configure a storage adapter, `readOnly`, `allowImportExport`, and `allowReplace`. The default adapter uses `localStorage`.

  `@graphiql/react` adds `registerSaveHandler(handler)` to connect a plugin to the save shortcut and button. Only one handler can be registered at a time. GraphiQL waits for its promise to resolve before marking the submitted query snapshot saved; cancellation and errors leave it unsaved. `GraphiQLPlugin.sessionActions` provides an always-mounted slot for plugin actions, dialogs, and behavior registration.

- [#4478](https://github.com/graphql/graphiql/pull/4478) [`066528a`](https://github.com/graphql/graphiql/commit/066528a6bb7706d685536888d7b5549d6fd5a109) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - GraphQL.js 15 and 16.0–16.10 are no longer supported peer dependencies. The supported range is `^16.11.0 || ^17.0.0`. GraphQL.js 16.11 fixes OneOf input validation for nullable variables and tightens input-object coercion to reject arrays, giving GraphiQL 6 a correct baseline for OneOf inputs. Upgrade `graphql` before upgrading these packages.

## 1.0.0-rc.1

### Patch Changes

- [#4474](https://github.com/graphql/graphiql/pull/4474) [`a539b83`](https://github.com/graphql/graphiql/commit/a539b83cac07d3987a8098346b1647a0ddec67f4) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Restore caret ranges for internal GraphiQL dependencies. The RC versions sort after the stale canary and `next` versions that beta ranges selected, so the exact pins from the beta cycle are no longer necessary.

## 1.0.0-rc.0

### Patch Changes

- [#4595](https://github.com/graphql/graphiql/pull/4595) [`bcd13dc`](https://github.com/graphql/graphiql/commit/bcd13dca46e2bb75837b33fce9f574712c669457) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Move the GraphiQL 6 package family from beta to release candidate versions.

- Updated dependencies [[`5081f23`](https://github.com/graphql/graphiql/commit/5081f23e1e4e7e505ab2dd9dacea5742f9a3392f), [`bcd13dc`](https://github.com/graphql/graphiql/commit/bcd13dca46e2bb75837b33fce9f574712c669457)]:
  - @graphiql/react@1.0.0-rc.0

## 1.0.0-beta.4

### Patch Changes

- Updated dependencies [[`093cb10`](https://github.com/graphql/graphiql/commit/093cb100a4524b1005b82c1c064bb897416bfc82)]:
  - @graphiql/react@1.0.0-beta.4

## 1.0.0-beta.3

### Minor Changes

- [#4570](https://github.com/graphql/graphiql/pull/4570) [`c7d5295`](https://github.com/graphql/graphiql/commit/c7d52956bad5f75470fae28361d4dee8d1523509) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Export `COLLECTIONS_PLUGIN` for the default collections configuration. Use `collectionsPlugin(options)` when you need custom storage or permissions.

### Patch Changes

- Updated dependencies [[`9d9790d`](https://github.com/graphql/graphiql/commit/9d9790decc93744f6e5c1237a2046fa8f9638d6d)]:
  - @graphiql/react@1.0.0-beta.3

## 1.0.0-beta.2

### Major Changes

- [#4478](https://github.com/graphql/graphiql/pull/4478) [`066528a`](https://github.com/graphql/graphiql/commit/066528a6bb7706d685536888d7b5549d6fd5a109) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - GraphQL.js 15 and 16.0–16.10 are no longer supported peer dependencies. The supported range is `^16.11.0 || ^17.0.0`. GraphQL.js 16.11 fixes OneOf input validation for nullable variables and tightens input-object coercion to reject arrays, giving GraphiQL 6 a correct baseline for OneOf inputs. Upgrade `graphql` before upgrading these packages.

### Patch Changes

- Updated dependencies [[`066528a`](https://github.com/graphql/graphiql/commit/066528a6bb7706d685536888d7b5549d6fd5a109), [`f916fd6`](https://github.com/graphql/graphiql/commit/f916fd6ba17c23cedd459b5bf16c55dea3b826e8)]:
  - @graphiql/react@1.0.0-beta.2

## 1.0.0-beta.1

### Patch Changes

- Updated dependencies [[`cb2ac2a`](https://github.com/graphql/graphiql/commit/cb2ac2a70fc6cd434cf58af44e20c8f9475153c2)]:
  - @graphiql/react@1.0.0-beta.1

## 1.0.0-beta.0

### Major Changes

- [#4359](https://github.com/graphql/graphiql/pull/4359) [`ac56840`](https://github.com/graphql/graphiql/commit/ac5684038d1147650ac4203b47ff0f49e905e5cd) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - New `@graphiql/plugin-collections` plugin for saving named operations into folder collections and reusing them later, default-installed in the `graphiql` meta-package so a Collections rail icon appears out of the box (passing the `plugins` prop opts out of the default set as before).
  - Collapsible tree UI with inline rename, hover-revealed row actions, and QRY/MUT/SUB pills (a `MIX` pill when a saved document holds more than one operation).
  - Save the current operation with ⌘S/Ctrl+S or the tab-strip Save button. An operation opened from a collection stays linked, so re-saving updates it in place; otherwise a "Save to collection" dialog opens. Clicking a saved item opens it in a new tab.
  - Reorder within and across collections by drag-and-drop or keyboard (focus a row's drag handle, Space to grab, arrow keys to move, Space to drop, Escape to cancel).
  - Copy a raw query or Share an importable envelope from any row; collection headers expose Share. Paste or drop a collections export anywhere in the pane to merge it in, or import/export JSON from the dialog. Imports reconcile by stable id, so re-importing updates in place and never duplicates; a conflict dialog lets you apply incoming changes, keep yours, or review each, and merge never deletes.
  - Pluggable persistence via the `storage` option (defaults to `localStorage`), plus `readOnly`, `allowImportExport`, and `allowReplace` for governed deployments.

  To support this without the core depending on any specific plugin, `@graphiql/react` gains a save API: `registerSaveHandler(handler)` (⌘S and the Save button fan out to every registered handler plus the `onSaveQuery` prop, and the dirty-state affordance only appears when at least one is registered), the `onSaveQuery(tab)` prop with `markTabSaved(tabId)` for deferred saves, and `GraphiQLPlugin.sessionActions`, an always-mounted plugin slot for toolbar buttons, dialogs, or behavior registration. The dirty-state dot means "a saved operation has unsaved edits" and survives a reload, so a tab that was never saved reads clean.

### Patch Changes

- Updated dependencies [[`0f96193`](https://github.com/graphql/graphiql/commit/0f9619393e65a406fad09b3c1260b8a58c4e74c3), [`1919f6a`](https://github.com/graphql/graphiql/commit/1919f6a85f697a251cad98a082ac397aca99e44a), [`b6f8dc6`](https://github.com/graphql/graphiql/commit/b6f8dc6f247b63c19fe2b7962866508c5d0fb219), [`d4f0268`](https://github.com/graphql/graphiql/commit/d4f026853b89b9755f28d8f4059fcba419aa6d5a), [`c25bfd5`](https://github.com/graphql/graphiql/commit/c25bfd5b51ad98f36cbdb81a7486380f8dd1ab6a), [`f8a9445`](https://github.com/graphql/graphiql/commit/f8a944505a0fbb9245b4ea1a3ca67bd50d4b7991), [`1ce71e4`](https://github.com/graphql/graphiql/commit/1ce71e407dd3b457d6fecc9e7ad0b3ad246c693b), [`f45e26b`](https://github.com/graphql/graphiql/commit/f45e26b6eff736c2faddbafd82550ddfc3efa860), [`827da62`](https://github.com/graphql/graphiql/commit/827da6263685aa6e2f4df98ab7aaf032d2783605), [`b6f8dc6`](https://github.com/graphql/graphiql/commit/b6f8dc6f247b63c19fe2b7962866508c5d0fb219), [`a0fe11a`](https://github.com/graphql/graphiql/commit/a0fe11aeb40861b586b4cfa5678b8ebe1bea4a19), [`b6f8dc6`](https://github.com/graphql/graphiql/commit/b6f8dc6f247b63c19fe2b7962866508c5d0fb219), [`093cb10`](https://github.com/graphql/graphiql/commit/093cb100a4524b1005b82c1c064bb897416bfc82), [`b6f8dc6`](https://github.com/graphql/graphiql/commit/b6f8dc6f247b63c19fe2b7962866508c5d0fb219)]:
  - @graphiql/react@1.0.0-beta.0
