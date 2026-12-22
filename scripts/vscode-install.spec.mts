import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { VSCodeCommandError } from '@vscode/test-electron';

const { installVSIX } = createRequire(import.meta.url)(
  './vscode-tests/install.cjs',
);

const vsix = 'vscode-graphql-syntax-2.0.1.vsix';
const stdout = `Installing extensions...\nExtension '${vsix}' was successfully installed.\n`;
const stderr = `FATAL ERROR: v8::ToLocalChecked Empty MaybeLocal
----- JavaScript stack trace -----
1: getPackageScopeConfig (node:internal/modules/package_json_reader:149:33)`;
const crash = new VSCodeCommandError([], 134, stderr, stdout);

test('retries the VS Code 1.104.0 CLI crash after a successful VSIX install', async () => {
  let attempts = 0;
  const result = await installVSIX('1.104.0', vsix, async () => {
    if (++attempts === 1) {
      throw crash;
    }
    return { stdout };
  });
  assert.equal(attempts, 2);
  assert.equal(result.stdout, stdout);
});

test('requires a clean installer exit even after repeated shutdown crashes', async () => {
  let attempts = 0;
  await assert.rejects(
    installVSIX('1.104.0', vsix, async () => {
      assert.ok(++attempts <= 3);
      throw crash;
    }),
    crash,
  );
  assert.equal(attempts, 3);
});

test('fails other installation errors immediately', async () => {
  for (const [version, error] of [
    ['stable', crash],
    ['1.104.0', new VSCodeCommandError([], 134, stderr, '')],
    [
      '1.104.0',
      new VSCodeCommandError(
        [],
        134,
        stderr,
        stdout.replace(vsix, 'other.vsix'),
      ),
    ],
    ['1.104.0', new VSCodeCommandError([], 134, 'Other crash', stdout)],
    ['1.104.0', new VSCodeCommandError([], 1, stderr, stdout)],
    ['1.104.0', new Error('Failed to start CLI')],
  ] as const) {
    let attempts = 0;
    await assert.rejects(
      installVSIX(version, vsix, async () => {
        attempts++;
        throw error;
      }),
      error,
    );
    assert.equal(attempts, 1);
  }
});
