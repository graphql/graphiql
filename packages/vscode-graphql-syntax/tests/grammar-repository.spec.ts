import { readFile } from 'node:fs/promises';
import * as path from 'node:path';
import { expect, it } from 'vitest';
import { parseRawGrammar, type IRawGrammar } from 'vscode-textmate';

it('resolves local GraphQL includes and reaches each repository rule', async () => {
  const file = path.join(__dirname, '../grammars/graphql.json');
  const grammar = parseRawGrammar(await readFile(file, 'utf8'), file);
  const visited = new Set<string>();

  function visit(patterns: IRawGrammar['patterns']) {
    for (const pattern of patterns) {
      if (pattern.patterns) {
        visit(pattern.patterns);
      }
      if (!pattern.include?.startsWith('#')) {
        continue;
      }

      const name = pattern.include.slice(1);
      if (visited.has(name)) {
        continue;
      }
      visited.add(name);
      expect(grammar.repository).toHaveProperty(name);
      visit([grammar.repository[name]]);
    }
  }

  visit(grammar.patterns);
  expect(visited).toEqual(new Set(Object.keys(grammar.repository)));
});
