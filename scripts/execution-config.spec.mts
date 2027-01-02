import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire, isBuiltin } from 'node:module';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const requireFromExtension = createRequire(
  new URL('../packages/vscode-graphql-execution/package.json', import.meta.url),
);
const { build } = requireFromExtension('esbuild');
const { loadConfig } = requireFromExtension('graphql-config');
const { buildSchema, graphql, parse } = requireFromExtension('graphql');

test(
  'execution config loads remote schemas and local fragments',
  { timeout: 15_000 },
  async context => {
    const directory = await mkdtemp(
      join(tmpdir(), 'graphiql-execution-config-'),
    );
    const schema = buildSchema('type Query { greeting: String }');
    const headers: unknown[] = [];
    const server = createServer(async (request, response) => {
      let body = '';
      for await (const chunk of request) {
        body += chunk;
      }
      const operation = JSON.parse(body);
      headers.push(request.headers['x-schema-test']);
      const result = await graphql({
        schema,
        source: operation.query,
        variableValues: operation.variables,
      });
      response.setHeader('content-type', 'application/json');
      response.end(JSON.stringify(result));
    });
    context.after(async () => {
      server.closeAllConnections();
      await new Promise<void>(resolve => server.close(() => resolve()));
      await rm(directory, { recursive: true, force: true });
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const url = `http://127.0.0.1:${address.port}/graphql`;
    const filepath = join(directory, 'graphql.config.json');
    await writeFile(
      filepath,
      JSON.stringify({
        schema: {
          [url]: { headers: { 'x-schema-test': 'runtime-compatibility' } },
        },
        documents: './*.graphql',
      }),
    );
    await writeFile(
      join(directory, 'operation.graphql'),
      'fragment GreetingFields on Query { greeting }\nquery Greeting { ...GreetingFields }',
    );

    const config = await loadConfig({ filepath });
    assert.ok(config);
    const project = config.getDefault();
    const loadedSchema = await project.getSchema();
    assert.ok(loadedSchema.getQueryType()?.getFields().greeting);
    assert.ok(headers.length > 0);
    assert.ok(headers.every(header => header === 'runtime-compatibility'));

    const documents = await project.getDocuments();
    assert.equal(documents.length, 1);
    assert.deepEqual(
      documents[0].document.definitions.map(
        (definition: { name?: { value: string } }) => definition.name?.value,
      ),
      ['GreetingFields', 'Greeting'],
    );
  },
);

async function startGreetingServer(greeting: string) {
  const schema = buildSchema('type Query { greeting: String }');
  const requests: string[] = [];
  const server = createServer(async (request, response) => {
    const requestUrl = new URL(request.url ?? '/graphql', 'http://127.0.0.1');
    let body = '';
    for await (const chunk of request) {
      body += chunk;
    }
    const operation =
      request.method === 'GET'
        ? {
            query: requestUrl.searchParams.get('query') ?? '',
            variables: JSON.parse(
              requestUrl.searchParams.get('variables') ?? 'null',
            ),
          }
        : JSON.parse(body);
    requests.push(operation.query);
    const result = await graphql({
      schema,
      source: operation.query,
      rootValue: { greeting: () => greeting },
      variableValues: operation.variables,
    });
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify(result));
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return {
    url: `http://127.0.0.1:${address.port}/graphql`,
    requests,
    async close() {
      server.closeAllConnections();
      await new Promise<void>(resolve => server.close(() => resolve()));
    },
  };
}

interface MockVscodeStub {
  setState(state: {
    workspaceRoot: string;
    settings: Record<string, unknown>;
  }): void;
  getConfigurationCalls: { section?: string; scope?: unknown }[];
}

async function compileContentProvider(directory: string) {
  const vscodeStubPath = join(directory, 'vscode-stub.cjs');
  await writeFile(
    vscodeStubPath,
    `
const state = { workspaceRoot: '', settings: {} };
const getConfigurationCalls = [];
function readPath(object, key) {
  if (Object.prototype.hasOwnProperty.call(object, key)) {
    return object[key];
  }
  return key.split('.').reduce(
    (current, segment) =>
      current && typeof current === 'object' ? current[segment] : undefined,
    object,
  );
}
module.exports = {
  getConfigurationCalls,
  setState(next) {
    state.workspaceRoot = next.workspaceRoot;
    state.settings = next.settings;
    getConfigurationCalls.length = 0;
  },
  Uri: {
    file(filePath) {
      return { fsPath: filePath, path: filePath };
    },
  },
  EventEmitter: class EventEmitter {
    event = () => ({ dispose() {} });
    fire() {}
  },
  window: {
    showInputBox: async () => '',
    showQuickPick: async items => items[0],
  },
  workspace: {
    getWorkspaceFolder() {
      return {
        uri: { fsPath: state.workspaceRoot, path: state.workspaceRoot },
        name: 'test-workspace',
        index: 0,
      };
    },
    getConfiguration(section, scope) {
      getConfigurationCalls.push({ section, scope });
      return {
        get(key, defaultValue) {
          const fullKey = section ? section + '.' + key : key;
          const direct = readPath(state.settings, fullKey);
          return direct === undefined ? defaultValue : direct;
        },
      };
    },
  },
};
`,
  );

  const bundledPath = join(directory, 'exec-content.cjs');
  await build({
    entryPoints: [
      fileURLToPath(
        new URL(
          '../packages/vscode-graphql-execution/src/providers/exec-content.ts',
          import.meta.url,
        ),
      ),
    ],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    outfile: bundledPath,
    plugins: [
      {
        name: 'execution-config-fixture',
        setup(builder: {
          onResolve: (
            options: { filter: RegExp },
            callback: (args: { path: string; kind: string }) =>
              | {
                  path: string;
                  external: boolean;
                }
              | undefined,
          ) => void;
        }) {
          builder.onResolve({ filter: /^vscode$/ }, () => ({
            path: vscodeStubPath,
            external: true,
          }));
          builder.onResolve({ filter: /^[^./]/ }, args => {
            if (args.kind === 'entry-point' || isAbsolute(args.path)) {
              return;
            }
            if (args.path.startsWith('node:') || isBuiltin(args.path)) {
              return { path: args.path, external: true };
            }
            return {
              path: requireFromExtension.resolve(args.path),
              external: true,
            };
          });
        },
      },
    ],
  });

  const vscodeStub: MockVscodeStub = requireFromExtension(vscodeStubPath);
  const { GraphQLContentProvider } = requireFromExtension(bundledPath);
  return { GraphQLContentProvider, vscodeStub };
}

async function runContentProvider(
  GraphQLContentProvider: new (...args: unknown[]) => unknown,
  queryFilePath: string,
  querySource: string,
) {
  const ast = parse(querySource);
  const definition = ast.definitions.find(
    (node: { kind: string }) => node.kind === 'OperationDefinition',
  );
  let currentHtml = '';
  let resolveHtml!: (value: string) => void;
  const htmlReady = new Promise<string>(resolve => {
    resolveHtml = resolve;
  });
  const panel = {
    webview: {
      options: {},
      get html() {
        return currentHtml;
      },
      set html(value: string) {
        currentHtml = value;
        if (value) {
          resolveHtml(value);
        }
      },
    },
  };

  void new GraphQLContentProvider(
    { fsPath: '/graphql', path: '/graphql' },
    { appendLine() {}, append() {} },
    {
      content: querySource,
      uri: queryFilePath,
      position: { line: 0, character: 0 },
      ast,
      definition,
    },
    panel,
  );

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      htmlReady,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Timed out waiting for execution result')),
          10_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

test(
  'GraphQLContentProvider respects graphql-config.load.rootDir for subdirectory configs',
  { timeout: 15_000 },
  async context => {
    const directory = await mkdtemp(
      join(tmpdir(), 'graphiql-execution-rootdir-'),
    );
    const workspaceRoot = join(directory, 'workspace');
    const subDir = join(workspaceRoot, 'apps', 'api');
    const server = await startGreetingServer('from-rootDir');
    context.after(async () => {
      await server.close();
      await rm(directory, { recursive: true, force: true });
    });

    await mkdir(subDir, { recursive: true });
    await writeFile(
      join(subDir, 'schema.graphql'),
      'type Query { greeting: String }\n',
    );
    await writeFile(
      join(subDir, 'fragment.graphql'),
      'fragment GreetingFields on Query { greeting }\n',
    );
    const queryPath = join(subDir, 'operation.graphql');
    const querySource = 'query Greeting { ...GreetingFields }';
    await writeFile(queryPath, querySource);
    await writeFile(
      join(subDir, 'graphql.config.ts'),
      `const url: string = ${JSON.stringify(server.url)};
export default {
  schema: './schema.graphql',
  documents: './*.graphql',
  extensions: {
    endpoints: {
      default: { url },
    },
  },
};
`,
    );

    const { GraphQLContentProvider, vscodeStub } =
      await compileContentProvider(directory);

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.rootDir': './apps/api',
        'graphql-config.load.filepath': null,
        'graphql-config.load.configName': null,
        'graphql-config.load.legacy': null,
      },
    });
    const relativeHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(relativeHtml, /"greeting": "from-rootDir"/);
    assert.ok(
      server.requests.some(query => query.includes('fragment GreetingFields')),
    );
    assert.deepEqual(
      vscodeStub.getConfigurationCalls.find(
        call => call.section === 'graphql-config.load',
      )?.scope,
      { fsPath: workspaceRoot, path: workspaceRoot },
    );

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.rootDir': subDir,
      },
    });
    const absoluteHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(absoluteHtml, /"greeting": "from-rootDir"/);
  },
);

test(
  'GraphQLContentProvider respects graphql-config.load.filepath over workspace root config',
  { timeout: 15_000 },
  async context => {
    const directory = await mkdtemp(
      join(tmpdir(), 'graphiql-execution-filepath-'),
    );
    const workspaceRoot = join(directory, 'workspace');
    const customDir = join(workspaceRoot, 'config');
    const rootServer = await startGreetingServer('from-workspace-root');
    const customServer = await startGreetingServer('from-filepath');
    context.after(async () => {
      await rootServer.close();
      await customServer.close();
      await rm(directory, { recursive: true, force: true });
    });

    await mkdir(customDir, { recursive: true });
    await writeFile(
      join(workspaceRoot, 'schema.graphql'),
      'type Query { greeting: String }\n',
    );
    await writeFile(
      join(workspaceRoot, 'graphql.config.json'),
      JSON.stringify({
        schema: './schema.graphql',
        extensions: { endpoints: { default: { url: rootServer.url } } },
      }),
    );
    const customConfigPath = join(customDir, 'custom.graphql.config.ts');
    await writeFile(
      customConfigPath,
      `export default {
  schema: '../schema.graphql',
  extensions: {
    endpoints: {
      default: { url: ${JSON.stringify(customServer.url)} },
    },
  },
};
`,
    );
    const queryPath = join(workspaceRoot, 'operation.graphql');
    const querySource = 'query Greeting { greeting }';
    await writeFile(queryPath, querySource);

    const { GraphQLContentProvider, vscodeStub } =
      await compileContentProvider(directory);

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.rootDir': './config',
        'graphql-config.load.filepath': './config/custom.graphql.config.ts',
      },
    });
    const relativeHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(relativeHtml, /"greeting": "from-filepath"/);

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.filepath': customConfigPath,
      },
    });
    const absoluteHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(absoluteHtml, /"greeting": "from-filepath"/);
  },
);

test(
  'GraphQLContentProvider respects configName, legacy, and empty default settings',
  { timeout: 15_000 },
  async context => {
    const directory = await mkdtemp(
      join(tmpdir(), 'graphiql-execution-options-'),
    );
    const workspaceRoot = join(directory, 'workspace');
    const legacyServer = await startGreetingServer('from-legacy');
    const customNameServer = await startGreetingServer('from-configName');
    context.after(async () => {
      await legacyServer.close();
      await customNameServer.close();
      await rm(directory, { recursive: true, force: true });
    });

    await mkdir(workspaceRoot, { recursive: true });
    await writeFile(
      join(workspaceRoot, 'schema.graphql'),
      'type Query { greeting: String }\n',
    );
    await writeFile(
      join(workspaceRoot, '.graphqlconfig'),
      JSON.stringify({
        schemaPath: './schema.graphql',
        extensions: { endpoints: { default: { url: legacyServer.url } } },
      }),
    );
    await writeFile(
      join(workspaceRoot, 'acme.config.json'),
      JSON.stringify({
        schema: './schema.graphql',
        extensions: { endpoints: { default: { url: customNameServer.url } } },
      }),
    );
    const queryPath = join(workspaceRoot, 'operation.graphql');
    const querySource = 'query Greeting { greeting }';
    await writeFile(queryPath, querySource);

    const { GraphQLContentProvider, vscodeStub } =
      await compileContentProvider(directory);

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.rootDir': '',
        'graphql-config.load.filepath': '   ',
        'graphql-config.load.configName': '   ',
        'graphql-config.load.legacy': null,
      },
    });
    const defaultHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(defaultHtml, /"greeting": "from-legacy"/);

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.legacy': false,
      },
    });
    const nonLegacyHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.equal(nonLegacyHtml, 'Error: schema from graphql config');

    vscodeStub.setState({
      workspaceRoot,
      settings: {
        'graphql-config.load.configName': 'acme',
        'graphql-config.load.legacy': false,
      },
    });
    const customNameHtml = await runContentProvider(
      GraphQLContentProvider,
      queryPath,
      querySource,
    );
    assert.match(customNameHtml, /"greeting": "from-configName"/);
  },
);
