---
'graphiql': minor
---

If your bundler already loads Monaco’s styles from its JavaScript modules, as Vite does, switch your GraphiQL stylesheet import to avoid loading Monaco’s CSS and icon font twice.

```diff
-import 'graphiql/style.css';
+import 'graphiql/style-no-monaco.css';
```

If you load GraphiQL from a CDN or rely on GraphiQL’s stylesheet to provide Monaco’s styles, keep using `graphiql/style.css`.
