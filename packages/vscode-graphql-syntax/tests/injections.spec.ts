import javascript from '@shikijs/langs/javascript';
import markdown from '@shikijs/langs/markdown';
import python from '@shikijs/langs/python';
import typescript from '@shikijs/langs/typescript';
import { describe, expect, it } from 'vitest';
import { createRegistry, tokenizeFile } from './__utilities__/utilities';

describe('GraphQL injections', () => {
  const registry = createRegistry([
    ...javascript,
    ...typescript,
    ...markdown,
    ...python,
  ]);

  it.each(['source.js', 'source.ts'])(
    'injects into tagged templates in %s',
    async scope => {
      const tokens = await tokenizeFile(
        '__fixtures__/injection.js',
        scope,
        registry,
      );
      const embedded = tokens.filter(token =>
        token.scopes.includes('meta.embedded.block.graphql'),
      );
      expect(
        embedded
          .filter(token =>
            token.scopes.includes('entity.name.function.graphql'),
          )
          .map(token => token.text),
      ).toEqual(['Embedded']);
      expect(
        embedded.find(token => token.text === 'fragment')?.scopes,
      ).toContain('native.interpolation');
      expect(embedded.find(token => token.text === 'after')?.scopes).toContain(
        'variable.graphql',
      );
      for (const text of ['InComment', 'InString', 'outside']) {
        const token = tokens.find(candidate => candidate.text.includes(text));
        expect(token?.scopes).not.toContain('meta.embedded.block.graphql');
      }
    },
  );

  it.each([
    ['test-js.md', 'javascript', 1],
    ['test-js.md', 'typescript', 1],
    ['test-py.md', 'python', 7],
  ] as const)(
    'recognizes operations inside %s %s fences',
    async (file, language, count) => {
      const tokens = await tokenizeFile(
        `__fixtures__/${file}`,
        'text.html.markdown',
        registry,
      );
      const operations = tokens.filter(
        token =>
          token.scopes.includes(`meta.embedded.block.${language}`) &&
          token.scopes.includes('keyword.operation.graphql'),
      );
      expect(operations).toHaveLength(count);
    },
  );
});
