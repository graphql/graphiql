---
'@graphiql/plugin-doc-explorer': patch
---

Show default values of arguments and input fields with graphql 17. graphql 17 keeps them in `default` and leaves the deprecated `defaultValue` undefined for schemas built from introspection or SDL, so the doc explorer showed no defaults.
