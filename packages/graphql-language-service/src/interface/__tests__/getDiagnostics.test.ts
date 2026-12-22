import { describe, it, expect, beforeEach } from 'vitest';
/**
 *  Copyright (c) 2021 GraphQL Contributors
 *  All rights reserved.
 *
 *  This source code is licensed under the license found in the
 *  LICENSE file in the root directory of this source tree.
 */

import fs from 'node:fs';
import {
  buildSchema,
  parse,
  GraphQLSchema,
  GraphQLError,
  ValidationContext,
  ASTVisitor,
  FragmentDefinitionNode,
  version,
} from 'graphql';
import path from 'node:path';

import {
  getDiagnostics,
  validateQuery,
  DIAGNOSTIC_SEVERITY,
} from '../getDiagnostics';

describe('getDiagnostics', () => {
  let schema: GraphQLSchema;
  beforeEach(async () => {
    const schemaIDL = fs.readFileSync(
      path.join(__dirname, '__schema__/StarWarsSchema.graphql'),
      'utf8',
    );

    schema = buildSchema(schemaIDL);
  });

  it('catches field validation errors', () => {
    const error = validateQuery(parse('query queryName { title }'), schema)[0];
    expect(error.message).toEqual(
      'Cannot query field "title" on type "Query".',
    );
    expect(error.severity).toEqual(DIAGNOSTIC_SEVERITY.Error);
    expect(error.source).toEqual('GraphQL: Validation');
  });

  it('does not highlight the character after an unknown field', () => {
    const errors = validateQuery(parse('{\n  title \n}'), schema);
    expect(errors).toMatchObject([
      {
        range: {
          start: { line: 1, character: 2 },
          end: { line: 1, character: 7 },
        },
      },
    ]);
  });

  it('catches with multiple highlighted nodes', () => {
    const errors = validateQuery(
      parse('{ hero(episode: $ep) { name } }'),
      schema,
    );
    expect(errors).toMatchObject([
      {
        range: {
          end: {
            character: 19,
            line: 0,
          },
          start: {
            character: 16,
            line: 0,
          },
        },
      },
      {
        range: {
          end: {
            character: 31,
            line: 0,
          },
          start: {
            character: 0,
            line: 0,
          },
        },
      },
    ]);
  });

  it('highlights the field name of an aliased field, not the alias', () => {
    const errors = validateQuery(parse('{ heroName: title }'), schema);
    expect(errors).toMatchObject([
      {
        message: 'Cannot query field "title" on type "Query".',
        range: {
          end: {
            character: 17,
            line: 0,
          },
          start: {
            character: 12,
            line: 0,
          },
        },
      },
    ]);
  });

  it('highlights the directive name, not the "@" that precedes it', () => {
    const errors = validateQuery(parse('{ hero @nope { name } }'), schema);
    expect(errors).toMatchObject([
      {
        message: 'Unknown directive "@nope".',
        range: {
          end: {
            character: 12,
            line: 0,
          },
          start: {
            character: 8,
            line: 0,
          },
        },
      },
    ]);
  });

  it('catches multi root validation errors without breaking (with a custom validation function that always throws errors)', () => {
    const error = validateQuery(parse('{ hero { name } } { seq }'), schema, [
      validationContext => {
        return {
          Document(node) {
            for (const definition of node.definitions) {
              // add a custom error to every definition
              validationContext.reportError(
                new GraphQLError(
                  'This is a custom error.',
                  // @ts-expect-error
                  parseInt(version, 10) > 16
                    ? { nodes: definition }
                    : definition,
                ),
              );
            }
            return false;
          },
        };
      },
    ])[0];
    expect(error.message).toEqual('This is a custom error.');
    expect(error.severity).toEqual(DIAGNOSTIC_SEVERITY.Error);
    expect(error.source).toEqual('GraphQL: Validation');
  });

  it('catches field deprecation errors', () => {
    const error = getDiagnostics(
      '{ deprecatedField { testField } }',
      schema,
    )[0];
    expect(error.message).toEqual(
      'The field Query.deprecatedField is deprecated. Use test instead.',
    );
    expect(error.severity).toEqual(DIAGNOSTIC_SEVERITY.Warning);
    expect(error.source).toEqual('GraphQL: Deprecation');
  });

  it('returns no errors for valid query', () => {
    const errors = getDiagnostics('query { hero { name } }', schema);
    expect(errors.length).toEqual(0);
  });

  it('returns no errors for valid query with aliases', () => {
    const errors = getDiagnostics(
      'query { superHero: hero { superName: name } superHero2: hero { superName2: name } }',
      schema,
    );
    expect(errors.length).toEqual(0);
  });

  it('returns no errors for a comments-only query', () => {
    const errors = getDiagnostics(
      '# a comment\n  # an indented comment\n\n# another comment',
      schema,
    );
    expect(errors).toEqual([]);
  });

  it('returns no errors for a whitespace-only query', () => {
    const errors = getDiagnostics('  \n\n  ', schema);
    expect(errors).toEqual([]);
  });

  it('ignores commas mixed with a BOM, whitespace and comments', () => {
    expect(getDiagnostics('\uFEFF,\t# comment\r\n,,', schema)).toEqual([]);
  });

  it('reports an invalid character after a comment', () => {
    expect(getDiagnostics('# comment\n,?', schema)).toMatchObject([
      { source: 'GraphQL: Syntax', range: { start: { line: 1 } } },
    ]);
  });

  it('ignores errors in external fragments when the query is only comments', () => {
    const errors = getDiagnostics(
      '# comment',
      schema,
      [],
      false,
      'fragment Details on Human { missingField }',
    );
    expect(errors).toEqual([]);
  });

  it('still reports syntax errors for truncated queries', () => {
    const errors = getDiagnostics('query {', schema);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toEqual(
      'Syntax Error: Expected Name, found <EOF>.',
    );
    expect(errors[0].source).toEqual('GraphQL: Syntax');
  });

  it.runIf(Number.parseInt(version, 10) >= 17)(
    'parses and validates fragment arguments with GraphQL 17',
    () => {
      const errors = getDiagnostics(
        `
          query Hero($showName: Boolean!) {
            human(id: "1") {
              ...HumanDetails(showName: $showName)
            }
          }
          fragment HumanDetails($showName: Boolean!) on Human {
            name @include(if: $showName)
          }
        `,
        schema,
        undefined,
        undefined,
        undefined,
        { experimentalFragmentArguments: true },
      );

      expect(errors).toEqual([]);
    },
  );

  it.runIf(Number.parseInt(version, 10) >= 17)(
    'reports validation errors for invalid fragment arguments',
    () => {
      const errors = getDiagnostics(
        `
          query Hero {
            human(id: "1") {
              ...HumanDetails(unknown: true)
            }
          }
          fragment HumanDetails($showName: Boolean!) on Human {
            name @include(if: $showName)
          }
        `,
        schema,
        undefined,
        undefined,
        undefined,
        { experimentalFragmentArguments: true },
      );

      expect(errors.map(error => error.message)).toEqual(
        expect.arrayContaining([
          expect.stringContaining('Unknown argument "unknown"'),
          expect.stringContaining('showName'),
        ]),
      );
    },
  );

  it.runIf(Number.parseInt(version, 10) >= 17)(
    'does not enable fragment arguments by default',
    () => {
      const errors = getDiagnostics(
        'fragment Details($id: ID!) on Human { id }',
        schema,
      );

      expect(errors).toHaveLength(1);
      expect(errors[0].source).toBe('GraphQL: Syntax');
    },
  );

  it('catches a syntax error in the SDL', () => {
    const errors = getDiagnostics(
      `
        type Human implements Character {
          field_without_type_is_a_syntax_error
          id: String!
        }
      `,
      schema,
    );
    expect(errors.length).toEqual(1);
    const error = errors[0];
    expect(error.message).toEqual(
      'Syntax Error: Expected ":", found Name "id".',
    );
    expect(error.severity).toEqual(DIAGNOSTIC_SEVERITY.Error);
    expect(error.source).toEqual('GraphQL: Syntax');
  });
  // TODO: change this kitchen sink to depend on the local schema
  //       and then run diagnostics with the schema
  it('returns no errors after parsing kitchen-sink query', () => {
    const kitchenSink = fs.readFileSync(
      path.join(__dirname, '/kitchen-sink.graphql'),
      'utf8',
    );
    const errors = getDiagnostics(kitchenSink);
    expect(errors).toHaveLength(0);
  });

  it('returns a error with a custom validation rule', () => {
    const noQueryRule = (context: ValidationContext): ASTVisitor => ({
      OperationDefinition(node) {
        if (node.operation === 'query') {
          context.reportError(
            new GraphQLError(
              'No query allowed.',
              // @ts-expect-error
              parseInt(version, 10) > 16 ? { nodes: node } : node,
            ),
          );
        }
      },
    });
    const errors = getDiagnostics('query hero { hero { id } }', schema, [
      noQueryRule,
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0].message).toEqual('No query allowed.');
  });

  it('validates with external fragments', () => {
    const errors = getDiagnostics(
      'query hero { hero { ...HeroGuy } }',
      schema,
      [],
      false,
      'fragment HeroGuy on Human { id }',
    );
    expect(errors).toHaveLength(0);
  });
  it('validates with external fragments as array', () => {
    const externalFragments = parse(`
      fragment Person on Human {
        name
      }
      fragment Person2 on Human {
        name
      }
    `).definitions as FragmentDefinitionNode[];
    const errors = getDiagnostics(
      'query hero { hero { ...Person ...Person2 } }',
      schema,
      [],
      false,
      externalFragments,
    );
    expect(errors).toHaveLength(0);
  });
});
