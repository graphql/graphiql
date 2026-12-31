import { describe, expect, it } from 'vitest';
import { Position } from '../../utils';
import { getTokenAtPosition, runOnlineParser } from '../api';

describe('getTokenAtPosition', () => {
  const query = '{\n  name id\n\n}';

  it('uses the offset to select the token before a boundary', () => {
    const cursor = new Position(1, 6);
    expect(getTokenAtPosition(query, cursor).string).toBe(' ');
    expect(getTokenAtPosition(query, cursor, 1)).toMatchObject({
      start: 2,
      end: 6,
      string: 'name',
      state: { kind: 'Field', name: 'name' },
    });
  });

  it('returns whitespace at the start of an empty line', () => {
    expect(getTokenAtPosition(query, new Position(2, 0))).toMatchObject({
      start: 0,
      end: 0,
      string: '',
      style: 'ws',
    });
  });

  it.each([
    ['fragment Frag on\n User { name }', 'User'],
    ['{ ... on\n User { name } }', 'User'],
    ['type User implements\n Node { id: ID }', 'Node'],
  ])('keeps the type on the next line in "%s"', (text, type) => {
    const token = getTokenAtPosition(
      text,
      new Position(0, text.indexOf('\n') - 1),
    );
    expect(token.state.prevState?.type).toBe(type);
  });

  it('falls back to the last document token for an out-of-range position', () => {
    expect(getTokenAtPosition(query, new Position(1, 99)).string).toBe('}');
    expect(getTokenAtPosition(query, new Position(99, 0)).string).toBe('}');
  });
});

describe('runOnlineParser', () => {
  it('breaks only the current line and still calls back at line ends', () => {
    const tokens: string[] = [];
    runOnlineParser('{ name\n\n}', stream => {
      tokens.push(stream.current());
      return 'BREAK';
    });
    expect(tokens).toEqual(['{', '{', '', '}', '}']);
  });
});
