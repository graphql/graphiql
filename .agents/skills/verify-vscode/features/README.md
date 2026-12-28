# VS Code verification map

Start with [Launch and Doctor](../SKILL.md#launch). Choose the feature that matches the change. The test workspace comes from [these fixtures](../../../../scripts/vscode-tests/fixtures/).

## Baseline preconditions

Use freshly packaged extensions and the runner's disposable workspace. The supplied schema defines `Query.greeting`, `Query.user`, `User.name` and `Subscription.counter`. The runner supplies one local endpoint and sets the language server transport per session.

## Driving conventions

Run commands from the repository root. Each command drives a group of checks. Match the named checks in the JSON report to each recipe. For language features, require both `ipc` and `stdio`. For a full local run use `.agents/skills/verify-vscode/verify all`.

## Proof and skip reporting

Record the feature ID, command, evidence directory, VSIX hashes and actual editor version. Report failed or missing checks with the stage, error and unmet precondition. An early failure can prevent later checks from running. Treat those as unverified. A successful local run cannot establish behavior in SSH, WSL, containers or Codespaces.

## Features

- [File recognition](syntax.md) checks the installed GraphQL language and grammar files.
- [Editing and diagnostics](editing.md) checks standalone and embedded completions and an invalid query.
- [Schema updates](schema.md) checks file watching and manual restart with introspection.
- [Query execution](execution.md) checks the Execute Query action, fragment resolution and rendered data.
- [Subscriptions](subscriptions.md) checks the Execute Subscription action, delivery and the effect of closing the result.
