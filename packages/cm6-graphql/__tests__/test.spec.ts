import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';
import { graphqlLanguage } from '../dist/index.js';
import { fileTests } from '@lezer/generator/dist/test';

const caseDir = import.meta.dirname;
const packageRoot = path.resolve(import.meta.dirname, '..');

describe('codemirror 6 language', () => {
  for (const file of fs.readdirSync(caseDir)) {
    if (!/\.txt$/.test(file)) {
      continue;
    }

    const describeName = /^[^.]*/.exec(file)![0];
    describe(`${describeName}`, () => {
      for (const { name, run } of fileTests(
        fs.readFileSync(path.join(caseDir, file), 'utf8'),
        file,
      )) {
        it(`${name}`, () => {
          run(graphqlLanguage.parser);
        });
      }
    });
  }
});

describe('package entrypoints', () => {
  it('loads the ESM entrypoint without module-type detection', () => {
    const result = spawnSync(
      process.execPath,
      [
        '--no-experimental-detect-module',
        '--input-type=module',
        '-e',
        "import { graphql, graphqlLanguage } from 'cm6-graphql'; if (typeof graphql !== 'function' || !graphqlLanguage?.parser) process.exit(1);",
      ],
      { cwd: packageRoot, encoding: 'utf8', timeout: 10_000 },
    );

    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });

  it('loads the CommonJS entrypoint via require', () => {
    const result = spawnSync(
      process.execPath,
      [
        '-e',
        "const { graphql, graphqlLanguage } = require('cm6-graphql'); if (typeof graphql !== 'function' || !graphqlLanguage?.parser) process.exit(1);",
      ],
      { cwd: packageRoot, encoding: 'utf8', timeout: 10_000 },
    );

    expect(result.stderr).toBe('');
    expect(result.status).toBe(0);
  });
});
