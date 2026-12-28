import assert from 'node:assert/strict';
import test from 'node:test';
import { followUp } from './easycla.mts';

const day = 86_400_000;
const start = Date.parse('2026-01-01T00:00:00Z');
const date = (days: number) => new Date(start + days * day).toISOString();
type Pull = Parameters<typeof followUp>[0];
const pr: Pull = {
  number: 42,
  created_at: date(0),
  head: { sha: 'abc' },
  labels: [],
  draft: false,
  locked: false,
  state: 'open',
  user: { type: 'User', login: 'alex' },
};
const missing = {
  id: 1,
  context: 'EasyCLA',
  creator: { login: 'linux-foundation-easycla[bot]' },
  state: 'failure',
  description: 'Missing CLA Authorization.',
  created_at: date(0),
};
const instructions = {
  event: 'commented',
  user: missing.creator,
  html_url: 'https://github.com/graphql/graphiql/pull/42#issuecomment-1',
};
const reminder = {
  event: 'commented',
  user: { login: 'github-actions[bot]' },
  body: '<!-- graphiql-easycla-reminder -->',
  created_at: date(30),
};

function run({
  days = 44,
  pull = pr,
  current = pull,
  statuses = [missing],
  latest = statuses,
  history = [instructions, reminder],
  apply = true,
}: {
  days?: number;
  pull?: Pull;
  current?: Pull;
  statuses?: (typeof missing)[];
  latest?: (typeof missing)[];
  history?: object[];
  apply?: boolean;
} = {}) {
  const writes: string[][] = [];
  let checked = false;
  followUp(pull, start + days * day, apply, (path, ...args) => {
    if (args.includes('-f')) {
      writes.push([path, ...args]);
      return '';
    }
    switch (path) {
      case 'commits/abc/statuses?per_page=100': {
        const entries = checked ? latest : statuses;
        checked = true;
        return JSON.stringify([entries]);
      }
      case 'issues/42/timeline?per_page=100':
        return JSON.stringify(history.map(event => [event]));
      case 'pulls/42':
        return JSON.stringify(current);
      default:
        assert.fail(`Unexpected request to ${path}`);
    }
  });
  return writes;
}

test('waits three days and links to the EasyCLA comment only once', () => {
  const history = [instructions];
  assert.deepEqual(run({ days: 2.99, history }), []);
  const [comment] = run({ days: 3, history });
  assert.equal(comment[0], 'issues/42/comments');
  assert.ok(comment[2].startsWith(`body=${reminder.body}`));
  assert.ok(comment[2].includes(instructions.html_url));
  assert.match(comment[2], /@alex/);
  assert.match(comment[2], /14 days/);
  assert.deepEqual(run({ days: 31 }), []);
});

test('even old PRs get 14 full days from the actual reminder', () => {
  assert.deepEqual(run({ days: 43.99 }), []);
  const [close, comment] = run();
  assert.deepEqual(close, [
    'pulls/42',
    '--method',
    'PATCH',
    '-f',
    'state=closed',
  ]);
  assert.equal(comment[0], 'issues/42/comments');
  assert.match(comment[2], /reopen/);
});

test('previews never write, and contributors cannot forge a reminder', () => {
  assert.deepEqual(run({ apply: false }), []);
  assert.deepEqual(run({ apply: false, history: [instructions] }), []);
  const writes = run({
    history: [instructions, { ...reminder, user: pr.user }],
  });
  assert.equal(writes.length, 1);
  assert.equal(writes[0][0], 'issues/42/comments');
});

test('skips drafts, bots, held PRs and PRs reopened after a reminder', () => {
  for (const pull of [
    { ...pr, draft: true },
    { ...pr, locked: true },
    { ...pr, user: { type: 'Bot', login: 'bot' } },
    { ...pr, labels: [{ name: 'cla:hold' }] },
  ]) {
    assert.deepEqual(run({ pull }), []);
  }
  assert.deepEqual(
    run({
      history: [
        instructions,
        reminder,
        { event: 'reopened', created_at: date(40) },
      ],
    }),
    [],
  );
});

test('requires the latest status to confirm missing authorization', () => {
  assert.deepEqual(run({ statuses: [] }), []);
  assert.deepEqual(run({ history: [reminder] }), []);
  for (const change of [
    { state: 'pending' },
    { state: 'success' },
    { description: 'Internal error' },
    { creator: { login: 'someone-else' } },
    { created_at: date(43) },
  ]) {
    assert.deepEqual(
      run({ statuses: [{ ...missing, ...change }, missing] }),
      [],
    );
  }
});

test('checks the head, labels and authorization again before writing', () => {
  for (const history of [[instructions], [instructions, reminder]]) {
    assert.deepEqual(
      run({ history, current: { ...pr, head: { sha: 'def' } } }),
      [],
    );
    assert.deepEqual(
      run({ history, current: { ...pr, labels: [{ name: 'cla:hold' }] } }),
      [],
    );
    assert.deepEqual(
      run({ history, latest: [{ ...missing, state: 'success' }, missing] }),
      [],
    );
  }
});
