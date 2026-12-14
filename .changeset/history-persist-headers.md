---
'@graphiql/plugin-history': patch
'@graphiql/toolkit': minor
---

History no longer saves the headers of a run unless `shouldPersistHeaders` is on, and removes headers it saved before. Selecting an item saved without headers keeps the headers in the editor. Saved items now get an `id`, so deleting, favoriting or relabeling one no longer affects another item with the same contents. `HistoryStore` from `@graphiql/toolkit` gets `clearHeaders()`, which also gives older items an `id`.
