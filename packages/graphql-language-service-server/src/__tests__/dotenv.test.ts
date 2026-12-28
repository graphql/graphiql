import { afterEach, expect, it, vi } from 'vitest';
import { MockProject } from './__utils__/MockProject';

let project: MockProject | undefined;

afterEach(() => {
  project?.dispose();
  project = undefined;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it('warns about unquoted hashes while preserving values and keeping LSP stdout clear', async () => {
  const env = {
    GRAPHIQL_TEST_DOTENV_HASH: undefined,
    GRAPHIQL_TEST_DOTENV_SPACED_HASH: undefined,
    GRAPHIQL_TEST_DOTENV_QUOTED: undefined,
    GRAPHIQL_TEST_DOTENV_SINGLE_QUOTED: undefined,
    GRAPHIQL_TEST_DOTENV_DUPLICATE: undefined,
    GRAPHIQL_TEST_DOTENV_EMPTY: undefined,
    GRAPHIQL_TEST_DOTENV_EXISTING: 'host#value',
  };
  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value);
  }
  project = new MockProject({
    settings: { dotEnvPath: './environment.env' },
    files: [
      [
        'graphql.config.json',
        '{"schema":"./schema.graphql","documents":"./query.graphql"}',
      ],
      ['schema.graphql', 'type Query { hello: String }'],
      ['query.graphql', '{ hello }'],
      [
        'environment.env',
        [
          '# GRAPHIQL_TEST_DOTENV_COMMENT=ignore#this',
          'GRAPHIQL_TEST_DOTENV_HASH=secret#suffix',
          '  GRAPHIQL_TEST_DOTENV_SPACED_HASH = secret #suffix',
          'GRAPHIQL_TEST_DOTENV_QUOTED="secret #suffix"',
          "GRAPHIQL_TEST_DOTENV_SINGLE_QUOTED='secret#suffix'",
          'GRAPHIQL_TEST_DOTENV_DUPLICATE=old#value',
          'GRAPHIQL_TEST_DOTENV_DUPLICATE=final',
          'GRAPHIQL_TEST_DOTENV_EMPTY=',
          'GRAPHIQL_TEST_DOTENV_EXISTING=file value',
        ].join('\r\n'),
      ],
    ],
  });
  const stdout = vi.spyOn(process.stdout, 'write');

  const result = await project.init();

  expect(result.diagnostics).toEqual([]);
  expect(process.env.GRAPHIQL_TEST_DOTENV_HASH).toBe('secret#suffix');
  expect(process.env.GRAPHIQL_TEST_DOTENV_SPACED_HASH).toBe('secret #suffix');
  expect(process.env.GRAPHIQL_TEST_DOTENV_QUOTED).toBe('secret #suffix');
  expect(process.env.GRAPHIQL_TEST_DOTENV_SINGLE_QUOTED).toBe('secret#suffix');
  expect(process.env.GRAPHIQL_TEST_DOTENV_DUPLICATE).toBe('final');
  expect(process.env.GRAPHIQL_TEST_DOTENV_EMPTY).toBe('');
  expect(process.env.GRAPHIQL_TEST_DOTENV_EXISTING).toBe('host#value');
  expect(project.logger.warn.mock.calls).toEqual([
    [expect.stringContaining('GRAPHIQL_TEST_DOTENV_HASH')],
    [expect.stringContaining('GRAPHIQL_TEST_DOTENV_SPACED_HASH')],
  ]);
  for (const [warning] of project.logger.warn.mock.calls) {
    expect(warning).toContain('environment.env');
    expect(warning).toContain('future major version');
    expect(warning).toContain('Quote the value');
    expect(warning).not.toContain('secret');
    expect(warning).not.toContain('suffix');
  }
  expect(stdout).not.toHaveBeenCalled();
});
