---
'@graphiql/plugin-history': patch
---

Leave request headers out of History and favorites unless `shouldPersistHeaders` is on, so headers are not written to storage through history when persisting them is off. Selecting a History item that has no saved headers now keeps the headers that are already in the editor.
