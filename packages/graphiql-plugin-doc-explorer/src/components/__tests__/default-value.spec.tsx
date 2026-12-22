import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  buildClientSchema,
  buildSchema,
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLObjectType,
  GraphQLSchema,
  introspectionFromSchema,
  parseConstValue,
  print,
  versionInfo,
} from 'graphql';
import { ArgumentsList } from '../arguments-list';
import { DefaultValue } from '../default-value';

const sdl = /* GraphQL */ `
  enum Mode {
    bus
    rail
  }
  input Penalty {
    mode: Mode
    costFactor: Float = 1.5
  }
  type Query {
    trip(
      walkSpeed: Float = 1.3
      mode: Mode = rail
      penalties: [Penalty!] = [{ mode: bus, costFactor: 2 }]
      nullable: Int = null
      noDefault: Int
    ): String
  }
`;

const schemas = {
  sdl: buildSchema(sdl),
  introspection: buildClientSchema(introspectionFromSchema(buildSchema(sdl))),
};

// graphql 16 and 17 print objects with different spacing.
const penaltiesDefault = print(
  parseConstValue('[{ mode: bus, costFactor: 2 }]'),
);

const renderDefault = (field: Parameters<typeof DefaultValue>[0]['field']) =>
  render(<DefaultValue field={field} />).container.textContent;

describe.each(Object.entries(schemas))(
  'DefaultValue with %s schema',
  (_, schema) => {
    const args = Object.fromEntries(
      schema
        .getQueryType()!
        .getFields()
        .trip!.args.map(arg => [arg.name, arg]),
    );

    it('renders scalar, enum and list defaults', () => {
      expect(renderDefault(args.walkSpeed!)).toBe(' = 1.3');
      expect(renderDefault(args.mode!)).toBe(' = rail');
      expect(renderDefault(args.penalties!)).toBe(` = ${penaltiesDefault}`);
    });

    it('renders a null default', () => {
      expect(renderDefault(args.nullable!)).toBe(' = null');
    });

    it('renders nothing without a default', () => {
      expect(renderDefault(args.noDefault!)).toBe('');
    });

    it('renders input field defaults', () => {
      const penalty = schema.getType('Penalty') as GraphQLInputObjectType;
      expect(renderDefault(penalty.getFields().costFactor!)).toBe(' = 1.5');
    });

    it('renders defaults in the arguments list', () => {
      const { container } = render(
        <ArgumentsList title="ARGUMENTS" args={Object.values(args)} />,
      );
      const defaults = [
        ...container.querySelectorAll(
          '.graphiql-doc-explorer-argument-default',
        ),
      ].map(el => el.textContent);
      expect(defaults).toEqual([
        '= 1.3',
        '= rail',
        `= ${penaltiesDefault}`,
        '= null',
      ]);
    });
  },
);

describe('DefaultValue with code-first schema', () => {
  // A variable, not a literal: graphql 16 types have no `default`.
  const withDefaultConfig = { type: GraphQLInt, default: { value: 5 } };
  const schema = new GraphQLSchema({
    query: new GraphQLObjectType({
      name: 'Query',
      fields: {
        field: {
          type: GraphQLInt,
          args: {
            withDefault: withDefaultConfig,
            withDefaultValue: { type: GraphQLInt, defaultValue: 7 },
          },
        },
      },
    }),
  });
  const [withDefault, withDefaultValue] = schema.getQueryType()!.getFields()
    .field!.args;

  // `default` was added in graphql 17.
  it.skipIf(versionInfo.major < 17)('renders `default.value`', () => {
    expect(renderDefault(withDefault!)).toBe(' = 5');
  });

  it('renders the deprecated `defaultValue`', () => {
    expect(renderDefault(withDefaultValue!)).toBe(' = 7');
  });
});
