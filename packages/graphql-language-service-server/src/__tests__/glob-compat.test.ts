import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { loadConfig } from 'graphql-config';
import { Kind } from 'graphql';
import { expect, it } from 'vitest';
import { GraphQLCache } from '../GraphQLCache';
import { NoopLogger } from '../Logger';
import { parseDocument } from '../parseDocument';

it('discovers nested GraphQL documents with brace patterns while excluding generated and dependency files', async () => {
  const directory = await mkdtemp(
    join(tmpdir(), 'graphql glob compatibility-'),
  );
  try {
    const files = {
      'graphql.config.json': JSON.stringify({
        schema: './schema.graphql',
        documents: './**/*.{graphql,gql}',
      }),
      'schema.graphql': 'type Query { hello: String }',
      'operations/root.graphql': 'fragment RootFields on Query { hello }',
      'operations/nested/other.gql': 'fragment NestedFields on Query { hello }',
      'operations/__generated__/ignored.graphql':
        'fragment GeneratedFields on Query { hello }',
      'node_modules/ignored.graphql':
        'fragment DependencyFields on Query { hello }',
    };
    for (const [filename, contents] of Object.entries(files)) {
      const filepath = join(directory, filename);
      await mkdir(dirname(filepath), { recursive: true });
      await writeFile(filepath, contents);
    }
    const config = await loadConfig({
      filepath: join(directory, 'graphql.config.json'),
    });
    const cache = new GraphQLCache({
      configDir: directory,
      config: config!,
      parser: parseDocument,
      logger: new NoopLogger(),
    });
    const fragments = await cache.getFragmentDefinitions(config!.getDefault());
    expect([...fragments.keys()].sort()).toEqual([
      'NestedFields',
      'RootFields',
    ]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it('loads configuration schema and document globs while honoring explicit exclusions', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'graphql config globs-'));
  try {
    const files = {
      'graphql.config.json': JSON.stringify({
        schema: ['schema/**/*.graphql', '!schema/ignored/**'],
        documents: ['operations/**/*.{graphql,gql}', '!operations/ignored/**'],
      }),
      'schema/query.graphql': 'type Query { hello: String }',
      'schema/ignored/invalid.graphql': 'This file must not be parsed.',
      'operations/greeting.graphql': 'query Greeting { hello }',
      'operations/nested/other.gql': 'query Other { hello }',
      'operations/ignored/invalid.graphql': 'This file must not be parsed.',
    };
    for (const [filename, contents] of Object.entries(files)) {
      const filepath = join(directory, filename);
      await mkdir(dirname(filepath), { recursive: true });
      await writeFile(filepath, contents);
    }
    const config = await loadConfig({
      filepath: join(directory, 'graphql.config.json'),
    });
    const project = config!.getDefault();
    const schema = await project.getSchema();
    expect(Object.keys(schema.getQueryType()!.getFields())).toEqual(['hello']);
    const documents = await project.getDocuments();
    const names = documents.flatMap(({ document }) =>
      document!.definitions.map(definition =>
        definition.kind === Kind.OPERATION_DEFINITION
          ? definition.name?.value
          : undefined,
      ),
    );
    expect(names.sort()).toEqual(['Greeting', 'Other']);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
