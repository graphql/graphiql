import { describe, it, expect } from 'vitest';
import { tokenizeFile } from './__utilities__/utilities';

describe('inline.graphql.python grammar', () => {
  const scope = 'inline.graphql.python';

  it('should tokenize a simple python file', async () => {
    const result = await tokenizeFile('__fixtures__/test.py', scope);
    expect(result).toMatchSnapshot();
  });

  it('recognizes gql calls without leading whitespace at a word boundary', async () => {
    const tokens = await tokenizeFile('__fixtures__/gql-calls.py', scope);
    for (const text of ['First', 'Compact', 'Multiline']) {
      expect(tokens.find(token => token.text === text)?.scopes).toContain(
        'meta.embedded.block.graphql',
      );
    }
    expect(
      tokens.find(token => token.text.includes('Unrelated'))?.scopes,
    ).toEqual([]);
  });
});
