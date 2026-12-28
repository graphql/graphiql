# Schema updates

Users should see new fields after saving a schema and be able to reload a different schema source.

## Sub-features

- `schema-watch` refreshes suggestions after a local schema edit.
- `schema-restart` loads an HTTP schema after a manual restart.

## How to get to it (user POV)

Save a new field in `schema.graphql` and request suggestions in a query. To change sources, edit `graphql.config.js` and choose **VSCode GraphQL: Manual Restart** from the Command Palette.

## Driving it with VS Code

Preconditions: Use the copied workspace and its assigned fixture endpoint. The initial schema has no `watchedGreeting` field.

- **Run the journeys.** Use `.agents/skills/verify-vscode/verify language`. Check both IPC and stdio reports.
- **Watch a file.** The driver opens `watched.graphql` with `watchedGree`, adds `watchedGreeting: String` to `Query` in the schema file and requests completion again. Require `schema file watching` to find `watchedGreeting` before restarting.
- **Restart.** The driver replaces the local schema path with the fixture URL and invokes `vscode-graphql.restart`. Require `server restart with remote schema configuration` to observe both a successful introspection request containing `__schema` and the `greeting` suggestion.

## Gotchas

Both schemas expose `greeting`. A suggestion alone could come from cached data. Require the request as well. Changes belong only in the disposable copy.
