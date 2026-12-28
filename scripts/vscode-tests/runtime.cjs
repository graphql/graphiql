const assert = require('node:assert/strict');

const minimumVSCodeVersion = '1.104.0';
const minimumNodeVersion = '22.18.0';

function assertMinimumVersion(actual, minimum, label) {
  assert.match(
    actual ?? '',
    /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/,
    `${label} version is missing or invalid`,
  );
  const parts = actual.split(/[.+-]/).slice(0, 3).map(Number);
  const required = minimum.split('.').map(Number);
  let comparison = 0;
  for (let index = 0; index < required.length; index++) {
    if (parts[index] !== required[index]) {
      comparison = parts[index] - required[index];
      break;
    }
  }
  assert.ok(
    comparison > 0 || (comparison === 0 && !actual.includes('-')),
    `${label} ${actual} is below the supported minimum ${minimum}`,
  );
}

function assertHostRuntime(report) {
  assertMinimumVersion(report.vscode, minimumVSCodeVersion, 'VS Code');
  assert.ok(
    Number.isInteger(report.host?.pid) && report.host.pid > 0,
    'Extension host process ID is missing',
  );
  assertMinimumVersion(
    report.host?.versions?.node,
    minimumNodeVersion,
    'Extension host Node',
  );
}

function assertRuntimeEvidence(report) {
  assertHostRuntime(report);
  assert.ok(
    ['syntax', 'language', 'execution'].includes(report.mode),
    'Unknown extension mode',
  );
  assert.ok(
    Array.isArray(report.configRuntimes),
    'Configuration runtime evidence is missing',
  );
  if (report.mode !== 'syntax') {
    assert.ok(
      report.configRuntimes.length,
      'Configuration must record its actual Node runtime',
    );
  }
  for (const runtime of report.configRuntimes) {
    assert.ok(
      Number.isInteger(runtime.pid) && runtime.pid > 0,
      'Configuration process ID is missing',
    );
    assertMinimumVersion(
      runtime.versions?.node,
      minimumNodeVersion,
      `Configuration process ${runtime.pid} Node`,
    );
  }
  if (report.mode === 'language') {
    assert.ok(
      report.configRuntimes.some(runtime => runtime.pid !== report.host.pid),
      'Must record the real language server runtime',
    );
  }
}

module.exports = {
  minimumVSCodeVersion,
  minimumNodeVersion,
  assertHostRuntime,
  assertRuntimeEvidence,
};
