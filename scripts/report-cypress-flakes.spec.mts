import assert from 'node:assert/strict';
import test from 'node:test';
import { reportFlakes } from './report-cypress-flakes.mts';

const flaky = { title: ['editor', 'opens'], passed: 19, failed: 1 };
const result = { spec: 'docs.cy.ts', repeats: 20, tests: [flaky] };
const runUrl = 'https://github.com/graphql/graphiql/actions/runs/42';
const user = { login: 'github-actions[bot]' };

function report({
  results = [result],
  issues = [],
  comments = [],
  labels = [{ name: 'cypress-flake' }],
}: {
  results?: (typeof result)[];
  issues?: object[];
  comments?: object[];
  labels?: object[];
} = {}) {
  const writes: string[][] = [];
  reportFlakes(results, runUrl, (path, ...args) => {
    if (args.includes('-f')) {
      writes.push([path, ...args]);
      return '';
    }
    assert.deepEqual(args, ['--paginate', '--slurp']);
    switch (path) {
      case 'labels?per_page=100':
        return JSON.stringify([[], labels]);
      case 'issues?state=all&labels=cypress-flake&per_page=100':
        return JSON.stringify([[], issues]);
      case 'issues/3/comments?per_page=100':
        return JSON.stringify([[], comments]);
      default:
        assert.fail(`Unexpected request to ${path}`);
    }
  });
  return writes;
}

test('ignores consistent and incomplete results without touching GitHub', () => {
  reportFlakes(
    [
      {
        ...result,
        tests: [
          [20, 0],
          [0, 20],
          [18, 1],
        ].map(([passed, failed]) => ({ ...flaky, passed, failed })),
      },
    ],
    runUrl,
    () => assert.fail('Unexpected request'),
  );
});

test('creates one issue per spec and full test title', () => {
  const [label, ...issues] = report({
    labels: [],
    results: [
      result,
      result,
      { ...result, spec: 'tabs.cy.ts' },
      { ...result, tests: [{ ...flaky, title: ['sidebar', 'opens'] }] },
    ],
  });
  assert.equal(label[0], 'labels');
  assert.equal(issues.length, 3);
  assert.equal(issues[0][0], 'issues');
  assert.ok(issues[0].includes('labels[]=cypress-flake'));
  const body = issues[0].at(-1)!;
  assert.match(body, /docs.cy.ts \/ editor \/ opens/);
  assert.match(body, /1 failed and 19 passed/);
  assert.ok(body.includes(runUrl));
});

test('reopens a closed issue and records each run once without overwriting edits', () => {
  const body = report()[0].at(-1)!.slice('body='.length);
  const issue = { number: 3, user, body, state: 'closed' };
  assert.deepEqual(report({ issues: [issue] }), []);
  const prior = { ...issue, body: body.replace(runUrl, 'older-run') };
  const issues = [prior];
  const [reopen, comment] = report({ issues });
  assert.deepEqual(reopen, [
    'issues/3',
    '--method',
    'PATCH',
    '-f',
    'state=open',
  ]);
  assert.equal(comment[0], 'issues/3/comments');
  assert.ok(comment.at(-1)!.includes(runUrl));
  assert.deepEqual(report({ issues: [{ ...prior, state: 'open' }] }), [
    comment,
  ]);
  assert.deepEqual(
    report({ issues, comments: [{ user, body: comment.at(-1) }] }),
    [],
  );
});
