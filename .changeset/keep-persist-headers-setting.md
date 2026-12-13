---
'@graphiql/react': patch
---

Keep the "Persist headers" setting a user chose, and the headers it saves, across reloads when the `shouldPersistHeaders` prop is not set. The prop only overrides the stored setting when it is `false`.
