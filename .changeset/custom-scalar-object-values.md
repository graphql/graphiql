---
'graphql-language-service': patch
'@graphiql/react': patch
---

Accept objects and arrays in variables of custom scalars that have no JSON schema mapping, such as `JSON` (#4095). Pass `customScalarSchemas` to constrain a scalar.
