import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const { assertRuntimeEvidence } = createRequire(import.meta.url)(
  './vscode-tests/runtime.cjs',
);

function report(mode = 'syntax', node = '22.18.0', vscode = '1.104.0') {
  return {
    status: 'passed',
    mode,
    vscode,
    host: { pid: 100, versions: { node } },
    configRuntimes: [] as { pid: number; versions: { node: string } }[],
  };
}

test('all extension modes reject hosts below the supported editor and Node floors', () => {
  for (const mode of ['syntax', 'language', 'execution']) {
    assert.throws(
      () => assertRuntimeEvidence(report(mode, '22.18.0', '1.103.0')),
      /VS Code .* below the supported minimum 1\.104\.0/,
    );
    assert.throws(
      () => assertRuntimeEvidence(report(mode, '22.17.0')),
      /Extension host Node .* below the supported minimum 22\.18\.0/,
    );
  }
});

test('syntax works at the common minimum and on newer stable or Insiders hosts', () => {
  assertRuntimeEvidence(report());
  assertRuntimeEvidence(report('syntax', '24.0.0', '1.105.0'));
  assertRuntimeEvidence(report('syntax', '24.0.0', '1.106.0-insider'));
});

test('language evidence requires a supported runtime from the real server process', () => {
  const result = report('language');
  assert.throws(
    () => assertRuntimeEvidence(result),
    /Configuration must record/,
  );
  result.configRuntimes = [{ ...result.host }];
  assert.throws(() => assertRuntimeEvidence(result), /real language server/);
  result.configRuntimes = [{ pid: 200, versions: { node: '22.17.0' } }];
  assert.throws(
    () => assertRuntimeEvidence(result),
    /Configuration process 200 Node .* below/,
  );
  result.configRuntimes[0].versions.node = '22.18.0';
  assertRuntimeEvidence(result);
});

test('execution evidence checks every process instead of trusting the outer host', () => {
  const result = report('execution');
  result.configRuntimes = [
    result.host,
    { pid: 200, versions: { node: '20.19.0' } },
  ];
  assert.throws(
    () => assertRuntimeEvidence(result),
    /Configuration process 200 Node .* below/,
  );
  result.configRuntimes.pop();
  assertRuntimeEvidence(result);
});
