import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { outcome, type BurnInResult } from './cypress-burn-in.mts';

const label = 'cypress-flake';
const bot = 'github-actions[bot]';

type Comment = { body: string | null; user: { login: string } };
type Issue = Comment & {
  number: number;
  state: string;
  pull_request?: unknown;
};

function api(path: string, ...args: string[]) {
  return execFileSync(
    'gh',
    ['api', `repos/${process.env.GITHUB_REPOSITORY}/${path}`, ...args],
    {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    },
  );
}

export function reportFlakes(
  results: BurnInResult[],
  runUrl: string,
  request: typeof api,
) {
  const flakes = new Map<string, { name: string; report: string }>();
  for (const { spec, repeats, tests } of results) {
    for (const test of tests) {
      if (outcome(test, repeats) !== 'Flaky') {
        continue;
      }
      const { title, passed, failed } = test;
      const id = createHash('sha256')
        .update(JSON.stringify([spec, title]))
        .digest('hex');
      flakes.set(`<!-- cypress-flake:${id} -->`, {
        name: `${spec} / ${title.join(' / ')}`,
        report: `[Cypress burn-in](${runUrl}) recorded ${failed} failed and ${passed} passed runs.`,
      });
    }
  }
  if (!flakes.size) {
    return;
  }

  function list<T>(path: string): T[] {
    return JSON.parse(request(path, '--paginate', '--slurp')).flat();
  }

  if (
    !list<{ name: string }>('labels?per_page=100').some(
      item => item.name === label,
    )
  ) {
    request('labels', '-f', `name=${label}`, '-f', 'color=d73a4a');
  }
  const issues = list<Issue>(`issues?state=all&labels=${label}&per_page=100`);
  for (const [marker, { name, report }] of flakes) {
    const issue = issues.find(
      item =>
        !item.pull_request &&
        item.user.login === bot &&
        item.body?.includes(marker),
    );
    if (!issue) {
      request(
        'issues',
        '-F',
        `labels[]=${label}`,
        '-f',
        `title=[Cypress flake] ${name.slice(0, 180)}`,
        '-f',
        `body=${marker}\n\n${name}\n\n${report}`,
      );
      continue;
    }

    const path = `issues/${issue.number}`;
    const reported = (item: Comment) =>
      item.user.login === bot && item.body?.includes(`(${runUrl})`);
    if (
      reported(issue) ||
      list<Comment>(`${path}/comments?per_page=100`).some(reported)
    ) {
      continue;
    }
    if (issue.state === 'closed') {
      request(path, '--method', 'PATCH', '-f', 'state=open');
    }
    request(`${path}/comments`, '-f', `body=${report}`);
  }
}

if (import.meta.main) {
  const directory = process.argv[2];
  const { GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_RUN_ID } = process.env;
  if (
    !directory ||
    !GITHUB_REPOSITORY ||
    !GITHUB_SERVER_URL ||
    !GITHUB_RUN_ID
  ) {
    throw new Error(
      'Expected a result directory and GitHub Actions environment.',
    );
  }
  const results = globSync('**/result.json', { cwd: directory }).map(path =>
    JSON.parse(readFileSync(join(directory, path), 'utf8')),
  );
  reportFlakes(
    results,
    `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`,
    api,
  );
}
