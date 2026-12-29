import { describe, it, expect } from 'vitest';
import { tokenizeFile } from './__utilities__/utilities';

describe('source.graphql grammar', () => {
  const scope = 'source.graphql';

  it('should preserve consecutive descriptions and subsequent definitions', async () => {
    const result = await tokenizeFile(
      '__fixtures__/consecutive-descriptions.graphql',
      scope,
    );
    for (const text of [
      'Second argument, with punctuation: (value)',
      'Fourth argument',
      'Fifth argument',
      'Next field',
      'Inline second',
      'Final field',
      'Input field description',
      'Directive argument description',
    ]) {
      expect(
        result.find(token => token.text.trim() === text)?.scopes,
      ).toContain('comment.line.documentation.graphql');
    }
    for (const text of [
      'Third argument',
      'Block input description',
      'After directive without arguments',
      'After directive with arguments',
      'After directive with block string',
    ]) {
      expect(
        result.find(token => token.text.trim() === text)?.scopes,
      ).toContain('comment.block.documentation.graphql');
    }
    for (const text of ['default value', 'input default', 'use user']) {
      expect(result.find(token => token.text === text)?.scopes).toContain(
        'string.quoted.double.graphql',
      );
    }
    for (const text of ['block default', 'block directive argument']) {
      expect(
        result.find(token => token.text.trim() === text)?.scopes,
      ).toContain('string.quoted.triple.graphql');
    }
    expect(result.find(token => token.text === 'final')?.scopes).toContain(
      'variable.graphql',
    );
    expect(result).toMatchSnapshot();
  });

  it('should separate defaults from following descriptions', async () => {
    const result = await tokenizeFile(
      '__fixtures__/default-description-boundaries.txt',
      scope,
    );
    for (const text of [
      'multiline default',
      'compact input default',
      'first input default',
      'compact argument default',
      'first argument default',
    ]) {
      expect(result.find(token => token.text === text)?.scopes).toContain(
        'string.quoted.double.graphql',
      );
    }
    for (const text of [
      'default after comment',
      'compact input block default',
      'third input default',
      'compact argument block default',
      'third argument default',
    ]) {
      expect(result.find(token => token.text === text)?.scopes).toContain(
        'string.quoted.triple.graphql',
      );
    }
    for (const text of [
      'After multiline default',
      'Single-line input description',
      'After input list default',
      'After input object default',
      'Single-line argument description',
      'After argument list default',
      'After argument object default',
    ]) {
      expect(result.find(token => token.text === text)?.scopes).toContain(
        'comment.line.documentation.graphql',
      );
    }
    for (const text of [
      'Block input description',
      'Block argument description',
    ]) {
      expect(result.find(token => token.text === text)?.scopes).toContain(
        'comment.block.documentation.graphql',
      );
    }
  });

  it('should tokenize a simple query', async () => {
    const result = await tokenizeFile('__fixtures__/query.graphql', scope);
    expect(result).toMatchSnapshot();
  });
  it('should tokenize an advanced query', async () => {
    const result = await tokenizeFile(
      '__fixtures__/kitchen-sink.graphql',
      scope,
    );
    expect(result).toMatchSnapshot();
  });
  it('should tokenize an advanced schema', async () => {
    const result = await tokenizeFile(
      '__fixtures__/StarWarsSchema.graphql',
      scope,
    );
    expect(result).toMatchSnapshot();
  });
  it('should tokenize descriptions as documentation and argument values as strings', async () => {
    const result = await tokenizeFile(
      '__fixtures__/descriptions-and-values.graphql',
      scope,
    );
    expect(result).toMatchSnapshot();
  });

  it('gives the opening quote of a description the documentation scope', async () => {
    const tokens = await tokenizeFile(
      '__fixtures__/descriptions-and-values.graphql',
      scope,
    );
    const quotes = tokens.filter(
      token =>
        token.text === '"' &&
        token.scopes.includes('comment.line.documentation.graphql'),
    );
    expect(quotes.length).toBeGreaterThan(0);
    for (const quote of quotes) {
      expect(quote.scopes).not.toContain(
        'punctuation.whitespace.comment.leading.graphql',
      );
    }
  });

  it('allows whitespace before definition colons', async () => {
    const tokens = await tokenizeFile('__fixtures__/spaced-colons.txt', scope);
    for (const [text, expected] of [
      ['query', 'variable.arguments.graphql'],
      ['key', 'variable.parameter.graphql'],
      ['name', 'variable.graphql'],
      ['active', 'variable.graphql'],
      ['$id', 'variable.parameter.graphql'],
      [',', 'punctuation.comma.graphql'],
    ]) {
      expect(tokens.find(token => token.text === text)?.scopes).toContain(
        expected,
      );
    }
  });

  it('keeps escaped delimiters inside descriptions and string values', async () => {
    const tokens = await tokenizeFile(
      '__fixtures__/escaped-descriptions.txt',
      scope,
    );
    for (const [text, expected] of [
      ['quoted', 'comment.line.documentation.graphql'],
      ['delimiter', 'comment.block.documentation.graphql'],
      ['title', 'variable.graphql'],
      ['subtitle', 'variable.graphql'],
      ['phrase', 'string.quoted.double.graphql'],
      ['content', 'string.quoted.triple.graphql'],
      ['query', 'keyword.operation.graphql'],
    ]) {
      expect(
        tokens.find(token => token.text.trim() === text)?.scopes,
      ).toContain(expected);
    }
  });

  it('ends definitions with and without a body', async () => {
    const tokens = await tokenizeFile(
      '__fixtures__/definition-boundaries.txt',
      scope,
    );
    for (const text of ['id', 'name', 'email', 'active', 'amount']) {
      expect(tokens.find(token => token.text === text)?.scopes).toContain(
        'variable.graphql',
      );
    }
    expect(
      tokens.find(token => token.text === 'Account details')?.scopes,
    ).toContain('comment.block.documentation.graphql');
  });

  it('highlights extend only before a type system definition', async () => {
    const tokens = await tokenizeFile(
      '__fixtures__/definition-boundaries.txt',
      scope,
    );
    const names = tokens.filter(token => token.text === 'extend');
    expect(names).toHaveLength(8);
    for (const keyword of names.slice(0, -1)) {
      expect(keyword.scopes).toContain('keyword.type.graphql');
    }
    expect(names.at(-1)?.scopes).toContain('entity.name.function.graphql');
  });

  it('highlights union members across directives, comments and line breaks', async () => {
    const tokens = await tokenizeFile('__fixtures__/union-members.txt', scope);
    for (const text of ['User', 'Organization', 'Team', 'Project']) {
      expect(tokens.find(token => token.text === text)?.scopes).toContain(
        'support.type.graphql',
      );
    }
    expect(
      tokens.filter(token => token.scopes.includes('punctuation.or.graphql')),
    ).toHaveLength(3);
    expect(tokens.find(token => token.text === 'type')?.scopes).toContain(
      'keyword.type.graphql',
    );
  });

  it('recovers from an unfinished single-line string on the next line', async () => {
    const tokens = await tokenizeFile(
      '__fixtures__/unfinished-strings.txt',
      scope,
    );
    for (const [text, expected] of [
      ['Query', 'support.type.graphql'],
      ['lookup', 'variable.graphql'],
      ['unfinished value', 'string.quoted.double.graphql'],
      ['next', 'variable.graphql'],
      ['After', 'entity.name.function.graphql'],
    ]) {
      expect(tokens.find(token => token.text === text)?.scopes).toContain(
        expected,
      );
    }
  });

  it('distinguishes scalars, defaults and literals inside nested input values', async () => {
    const tokens = await tokenizeFile('__fixtures__/nested-values.txt', scope);
    const textsForScope = (name: string) =>
      tokens
        .filter(token => token.scopes.includes(name))
        .map(token => token.text.trim());

    expect(textsForScope('keyword.scalar.graphql')).toEqual(['scalar']);
    expect(textsForScope('entity.scalar.graphql')).toEqual(['Date']);
    expect(textsForScope('support.type.graphql')).toEqual(['Date']);
    expect(textsForScope('constant.language.null.graphql')).toEqual([
      'null',
      'null',
    ]);
    expect(textsForScope('constant.language.boolean.graphql')).toEqual([
      'true',
      'false',
    ]);
    expect(textsForScope('constant.character.enum.graphql')).toEqual([
      'nullValue',
      'trueValue',
    ]);
    expect(textsForScope('constant.character.escape.graphql')).toEqual([
      '\\n',
      '\\u0041',
    ]);
    expect(textsForScope('variable.parameter.graphql')).toEqual([
      '$since',
      'filters',
      'limit',
    ]);
    expect(textsForScope('variable.graphql')).toEqual([
      'results',
      '$since',
      'id',
    ]);
  });
});
