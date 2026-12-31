# GraphiQL browser workloads

- [Startup](startup.md) measures elapsed time until a new editor is ready to run a query.
- [Typing](typing.md) measures main-thread scripting time per committed edit in a long document.

Both use the built E2E app and its local GraphQL schema. The two measurements have different units and cannot be added together.
