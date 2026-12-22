import {
  workspace,
  ExtensionContext,
  window,
  commands,
  LogOutputChannel,
} from 'vscode';

import {
  LanguageClientOptions,
  ServerOptions,
  TransportKind,
  RevealOutputChannelOn,
  LanguageClient,
} from 'vscode-languageclient/node';

import * as path from 'node:path';
import { createStatusBar, initStatusBar } from './apis/statusBar';

let client: LanguageClient;

export async function activate(context: ExtensionContext) {
  const outputChannel: LogOutputChannel = window.createOutputChannel(
    'GraphQL Language Server',
    { log: true },
  );

  const config = getConfig();
  const { debug, transport } = config;
  if (debug) {
    // eslint-disable-next-line no-console
    console.log(`Extension "vscode-graphql" is now activating (${transport})!`);
  }

  const debugOptions = {
    execArgv: ['--nolazy', '--inspect=localhost:6009'],
  };

  let transportKind;
  let server;
  switch (transport) {
    case 'ipc':
      transportKind = TransportKind.ipc;
      server = 'serverIpc';
      break;
    case 'stdio':
      transportKind = TransportKind.stdio;
      server = 'serverStdio';
      break;
    default:
      if (debug) {
        // eslint-disable-next-line no-console
        console.log('Transport not recognized. Defaulting to IPC!');
      }
      transportKind = TransportKind.ipc;
      server = 'serverIpc';
      break;
  }
  const serverPath = path.join('out', server, 'index.js');
  const serverModule = context.asAbsolutePath(serverPath);

  const serverOptions: ServerOptions = {
    run: {
      module: serverModule,
      transport: transportKind,
    },
    debug: {
      module: serverModule,
      transport: transportKind,
      options: { ...(debug ? debugOptions : {}) },
    },
  };

  const clientOptions: LanguageClientOptions = {
    documentSelector: [
      { scheme: 'file', language: 'graphql' },
      { scheme: 'file', language: 'javascript' },
      { scheme: 'file', language: 'javascriptreact' },
      { scheme: 'file', language: 'typescript' },
      { scheme: 'file', language: 'typescriptreact' },
      { scheme: 'file', language: 'vue' },
      { scheme: 'file', language: 'vue-html' },
      { scheme: 'file', language: 'svelte' },
      { scheme: 'file', language: 'astro' },
    ],
    synchronize: {
      // TODO: This should include any referenced graphql files inside the graphql-config
      fileEvents: [
        workspace.createFileSystemWatcher(
          '/{graphql.config.*,.graphqlrc,.graphqlrc.*,package.json}',
          false,
          // Ignore change events for graphql config, we only care about create, delete and save events
          // otherwise, the underlying language service is re-started on every key change.
          // also, it makes sense that it should only re-load on file save, but we need to document that.
          // TODO: perhaps we can intercept change events, and remind the user
          // to save for the changes to take effect
          true,
        ),
        // TODO: load ignore
        // These ignore node_modules and .git by default
        workspace.createFileSystemWatcher(
          '**/{*.graphql,*.graphqls,*.gql,*.js,*.mjs,*.cjs,*.esm,*.es,*.es6,*.jsx,*.ts,*.tsx,*.vue,*.svelte,*.cts,*.mts,*.json,*.astro}',
        ),
      ],
    },
    outputChannel,
    outputChannelName: 'GraphQL Language Server',
    revealOutputChannelOn: RevealOutputChannelOn.Never,
    initializationFailedHandler(err) {
      outputChannel.appendLine('Initialization failed');
      outputChannel.appendLine(err.message);
      if (err.stack) {
        outputChannel.appendLine(err.stack);
      }
      if (debug) {
        outputChannel.show();
      }
      return false;
    },
  };

  client = new LanguageClient(
    'vscode-graphql',
    serverOptions,
    clientOptions,
    debug,
  );

  const statusBarItem = createStatusBar();
  context.subscriptions.push(statusBarItem);

  await client.start();
  initStatusBar(statusBarItem, client, window.activeTextEditor);

  const commandShowOutputChannel = commands.registerCommand(
    'vscode-graphql.showOutputChannel',
    () => outputChannel.show(),
  );

  context.subscriptions.push(commandShowOutputChannel);

  commands.registerCommand('vscode-graphql.restart', async () => {
    outputChannel.appendLine('Stopping GraphQL LSP');
    await client.stop();

    outputChannel.appendLine('Restarting GraphQL LSP');
    await client.start();
    outputChannel.appendLine('GraphQL LSP restarted');
  });
}

export function deactivate() {
  if (!client) {
    return;
  }
  // eslint-disable-next-line no-console
  console.log('Extension "vscode-graphql" will be de-activated!');
  return client.stop();
}

function getConfig() {
  return workspace.getConfiguration(
    'vscode-graphql',
    window.activeTextEditor ? window.activeTextEditor.document.uri : null,
  );
}
