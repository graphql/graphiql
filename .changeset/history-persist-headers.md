---
'@graphiql/plugin-history': patch
'@graphiql/toolkit': minor
---

History no longer saves the headers of a run unless `shouldPersistHeaders` is on, and removes headers it saved before. Selecting an item saved without headers keeps the headers in the editor. `HistoryStore` from `@graphiql/toolkit` gets `clearHeaders()`.
