---
'@graphiql/react': patch
---

Stop adding a tab on reload after only the variables or headers were edited. The query, variables, and headers storage keys are each written only when that editor changes, so the ones left empty no longer count as a difference from the stored active tab.
