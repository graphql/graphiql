---
'@graphiql/react': patch
---

Scope design tokens to GraphiQL and its portals so they do not override the host application's CSS variables.

If you override GraphiQL tokens on `:root` or another ancestor, move those overrides onto the GraphiQL container. You can target the container with the `className` you pass to `GraphiQL`. If you render overlays in a separate portal host, add `graphiql-theme` to the host element and set the overlay overrides there.
