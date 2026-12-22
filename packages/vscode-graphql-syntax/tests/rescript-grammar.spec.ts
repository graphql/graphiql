import { expect, it } from 'vitest';
import { tokenizeFile } from './__utilities__/utilities';

it('highlights inline and multiline ReScript queries and stops at each closing delimiter', async () => {
  const tokens = await tokenizeFile(
    '__fixtures__/test.res',
    'inline.graphql.res',
  );
  for (const text of ['firstField', 'secondField']) {
    expect(tokens.find(token => token.text === text)?.scopes).toEqual(
      expect.arrayContaining([
        'meta.embedded.block.graphql',
        'variable.graphql',
      ]),
    );
  }
  for (const text of ['between', 'outside']) {
    expect(tokens.find(token => token.text.includes(text))?.scopes).toEqual([]);
  }
});
