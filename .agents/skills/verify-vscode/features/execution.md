# Query execution

Run a query that uses a fragment from a second file and read the server response in VS Code.

## Sub-features

- `execute-query` invokes the operation's CodeLens.
- `execute-fragment` resolves a local fragment and displays the returned data.

## How to get to it (user POV)

Open `operation.graphql`. Choose **Execute Query** above `RuntimeQuery` and inspect the results document.

## Driving it with VS Code

Preconditions: `fragment.graphql` defines `GreetingFields`. The configured documents include both files and there is one fixture endpoint.

- **Find the action.** Run `.agents/skills/verify-vscode/verify execution`. Require `execution extension activation`. The driver uses `vscode.executeCodeLensProvider` to find the actual `vscode-graphql-execution.contentProvider` command and invokes it with the returned arguments.
- **Check the request.** Require `CodeLens HTTP execution with remote config and local fragments`. The fixture must receive both `RuntimeQuery` and `fragment GreetingFields` and return `data.greeting` without errors.
- **Read the result.** That same check must find `hello from the packaged extension` in `graphql://authority/graphql`.

## Gotchas

The operation takes no variables. The journey covers the GraphQL file CodeLens with one configured endpoint. Variable prompts, endpoint selection and embedded execution need their own fixtures.
