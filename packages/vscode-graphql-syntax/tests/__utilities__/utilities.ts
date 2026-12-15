import { readFile } from 'node:fs/promises';
import * as path from 'node:path';
import * as oniguruma from 'vscode-oniguruma';
import * as tm from 'vscode-textmate';
import packageJson from '../../package.json' with { type: 'json' };

export type Token = {
  text: string;
  scopes: string[];
};

const defaultRegistry = createRegistry();

export async function tokenizeFile(
  file: string,
  grammarScopeName: string,
  registry = defaultRegistry,
): Promise<Token[]> {
  const grammar = await registry.loadGrammar(grammarScopeName);
  if (!grammar) {
    throw new Error(`Unknown grammar: ${grammarScopeName}`);
  }

  const lines = (
    await readFile(path.join(__dirname, '..', file), 'utf8')
  ).split('\n');

  const tokens: Token[] = [];

  let ruleStack = tm.INITIAL;
  for (const line of lines) {
    const result = grammar.tokenizeLine(line, ruleStack);

    for (const token of result.tokens) {
      tokens.push({
        text: line.slice(token.startIndex, token.endIndex),
        scopes: token.scopes.filter(scope => scope !== grammarScopeName),
      });
    }

    ruleStack = result.ruleStack;
  }

  return tokens;
}

export function createRegistry(hostGrammars: { scopeName: string }[] = []) {
  const configuration = loadConfiguration();
  return new tm.Registry({
    onigLib: vscodeOnigurumaLib(),
    async loadGrammar(scope) {
      const grammar = configuration.find(entry => entry.scopeName === scope);
      if (grammar) {
        return tm.parseRawGrammar(
          await readFile(grammar.path, 'utf8'),
          grammar.path,
        );
      }

      const host = hostGrammars.find(entry => entry.scopeName === scope);
      return host && tm.parseRawGrammar(JSON.stringify(host), scope + '.json');
    },
    getInjections: scope =>
      configuration
        .filter(grammar => grammar.injectTo?.includes(scope))
        .map(grammar => grammar.scopeName),
  });
}

async function vscodeOnigurumaLib() {
  const wasmPath = require.resolve('vscode-oniguruma/release/onig.wasm');
  await oniguruma.loadWASM((await readFile(wasmPath)).buffer);

  return {
    createOnigScanner(patterns: any) {
      return new oniguruma.OnigScanner(patterns);
    },
    createOnigString(s: any) {
      return new oniguruma.OnigString(s);
    },
  };
}

function loadConfiguration() {
  return [
    ...packageJson.contributes.grammars.map(grammar => ({
      ...grammar,
      path: path.join(__dirname, '..', '..', grammar.path),
    })),
    {
      scopeName: 'source.ts.test',
      path: path.join(__dirname, '..', '__fixtures__', 'source.ts.json'),
    },
  ];
}
