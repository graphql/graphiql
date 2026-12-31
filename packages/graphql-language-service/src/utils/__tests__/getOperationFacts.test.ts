import { parse } from 'graphql';
import { expect, it } from 'vitest';
import { getOperationASTFacts } from '../getOperationFacts';

it('keeps operations in source order and skips fragments', () => {
  const document = parse(`
    query Z { test { ...Fields } }
    fragment Fields on Test { id }
    mutation A { setString }
  `);
  const { operations } = getOperationASTFacts(document);
  expect(operations).toEqual([
    document.definitions[0],
    document.definitions[2],
  ]);
});

it('includes an anonymous operation', () => {
  const document = parse('{ test { id } }');
  expect(getOperationASTFacts(document).operations).toEqual(
    document.definitions,
  );
});
