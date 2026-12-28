import assert from 'node:assert/strict';
import test from 'node:test';
import { outcome, summarize } from './cypress-burn-in.mts';

const spec = 'headers.cy.ts';
const passed = { title: ['Headers', 'opens'], state: 'passed' };
const failed = { ...passed, state: 'failed' };

function iteration(...tests: (typeof passed)[]) {
  return { runs: [{ error: null, tests }] };
}

test('only mixed outcomes for the same test are flakes', () => {
  const other = { title: ['Editor', 'opens'], state: 'failed' };
  const clean = { title: ['Headers', 'edits'], state: 'passed' };
  const { tests, repeats } = summarize(spec, [
    iteration(passed, other, clean),
    iteration(other, failed, clean),
  ]);
  assert.deepEqual(tests[0], { title: passed.title, passed: 1, failed: 1 });
  assert.deepEqual(
    tests.map(item => outcome(item, repeats)),
    ['Flaky', 'Failed every time', 'Passed'],
  );
});

test('skipped, pending or missing tests cannot establish a flake', () => {
  for (const last of [
    iteration({ ...passed, state: 'skipped' }),
    iteration({ ...passed, state: 'pending' }),
    iteration({ ...passed, title: ['another test'] }),
  ]) {
    const { tests, repeats } = summarize(spec, [
      iteration(passed),
      iteration(failed),
      last,
    ]);
    assert.equal(outcome(tests[0], repeats), 'Incomplete');
  }
});

test('rejects infrastructure failures even after mixed results', () => {
  for (const last of [
    { failures: 1, message: 'Chrome failed to launch' },
    { runs: [{ error: 'Browser crashed', tests: [failed] }] },
    { runs: [] },
    iteration(),
    iteration(passed, failed),
  ]) {
    assert.throws(() =>
      summarize(spec, [iteration(passed), iteration(failed), last]),
    );
  }
});
