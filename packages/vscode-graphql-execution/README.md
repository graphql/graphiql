## `graphql.vscode-graphql-execution`

This extension provides standalone support for executing graphql operations
inline in your code for:

- .ts/.tsx
- .js/.jsx
- .graphql, .gql or .graphqls files

Requires VS Code 1.104.0 or later, with Node.js 22.18.0 or newer in the extension host. The extension runs in VS Code’s Node runtime; installing a newer system Node does not upgrade that runtime.

## How it works

1. A codelens will appear above all operations - clicking will begin executing
   the operation.
2. (If variables are specified in the operation), a dialog will prompt for these
   variables
3. Then, the results or network error should appear, voilà!
4. If no endpoints are configured, it will exit early and tell you to define
   them.

## Configuring the extension

### `graphql-config`

Your graphql config file will need to contain either a schema-as-url OR an
endpoints configuration. Either of the following are valid:

```yaml
schema: https://localhost:3000/graphql
```

```yaml
schema: schema.graphql
extensions:
  endpoints:
    default:
      url: 'https://localhost:3000/graphql'
```

```yaml
projects:
  app:
    schema: schema.graphql
    extensions:
      endpoints:
        default:
          url: 'https://localhost:3000/graphql'
```

If your config file is not at the workspace root or uses a custom name, the
extension also respects the `graphql-config.load.rootDir`,
`graphql-config.load.filepath`, `graphql-config.load.configName`, and
`graphql-config.load.legacy` VS Code settings. Relative paths are resolved from
the workspace folder.

### Disable codelens

To disable the codelens, please specify this setting in `settings.json` or
`user.json`:

```json
{
  ...
 "vscode-graphql-execution.showExecCodelens": false
}
```

### Self Signed Certificates

Enable this (`false` by default) to allow node to use non-authorized SSL
certificates.

```json
{
  "vscode-graphql-execution.rejectUnauthorized": true
}
```
