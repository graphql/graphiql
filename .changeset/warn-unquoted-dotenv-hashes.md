---
'graphql-language-service-server': minor
---

Warn about unquoted `#` characters in files loaded through `graphql-config.dotEnvPath`. A future major version will treat an unquoted `#` as the start of a comment. Quote values that contain a literal `#`, for example `TOKEN="abc#def"`.
