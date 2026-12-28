import { execFileSync } from 'node:child_process';

const remindAfterDays = 3;
const closeAfterDays = 14;
const day = 24 * 60 * 60 * 1000;
const marker = '<!-- graphiql-easycla-reminder -->';
const easyCLA = 'linux-foundation-easycla[bot]';

type Pull = {
  number: number;
  state: string;
  draft: boolean;
  locked: boolean;
  user: { type: string; login: string };
  labels: { name: string }[];
  head: { sha: string };
  created_at: string;
};

type Status = {
  id: number;
  context: string;
  state: string;
  creator: { login: string } | null;
  description: string | null;
  created_at: string;
};

type TimelineEvent = {
  event: string;
  created_at: string;
  user?: { login: string };
  body?: string;
  html_url?: string;
};

function api(path: string, ...args: string[]) {
  return execFileSync(
    'gh',
    ['api', `repos/graphql/graphiql/${path}`, ...args],
    {
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
    },
  );
}

function list<T>(path: string, request = api): T[] {
  return JSON.parse(
    request(`${path}?per_page=100`, '--paginate', '--slurp'),
  ).flat();
}

function eligible(pr: Pull) {
  return (
    pr.state === 'open' &&
    !pr.draft &&
    !pr.locked &&
    pr.user.type === 'User' &&
    !pr.labels.some(label => label.name.toLowerCase() === 'cla:hold')
  );
}

function missingAuthorization(pr: Pull, request: typeof api) {
  // GitHub lists statuses newest first. A later success supersedes a failure.
  const status = list<Status>(`commits/${pr.head.sha}/statuses`, request).find(
    entry => entry.context === 'EasyCLA',
  );
  return status?.creator?.login === easyCLA &&
    status.state === 'failure' &&
    status.description === 'Missing CLA Authorization.'
    ? status
    : undefined;
}

export function followUp(
  pr: Pull,
  now: number,
  apply: boolean,
  request: typeof api,
) {
  if (
    !eligible(pr) ||
    now - Date.parse(pr.created_at) < remindAfterDays * day
  ) {
    return;
  }

  const status = missingAuthorization(pr, request);
  if (!status) {
    return;
  }

  const issue = `issues/${pr.number}`;
  const history = list<TimelineEvent>(`${issue}/timeline`, request).reverse();
  const reminder = history.find(
    event =>
      event.event === 'commented' &&
      event.user?.login === 'github-actions[bot]' &&
      event.body?.startsWith(marker),
  );
  const lastReopen = history.find(event => event.event === 'reopened');
  if (reminder && lastReopen && lastReopen.created_at >= reminder.created_at) {
    return;
  }

  // A fresh failure on a new head gets its own grace period.
  const since = Math.max(
    Date.parse(status.created_at),
    Date.parse(reminder?.created_at ?? lastReopen?.created_at ?? pr.created_at),
  );
  const delay = reminder ? closeAfterDays : remindAfterDays;
  if (!Number.isFinite(since) || now - since < delay * day) {
    return;
  }

  const instructions = history.find(
    event => event.event === 'commented' && event.user?.login === easyCLA,
  )?.html_url;
  if (!instructions) {
    return;
  }

  const action = reminder ? 'Close' : 'Remind';
  if (!apply) {
    return action;
  }

  const current: Pull = JSON.parse(request(`pulls/${pr.number}`));
  if (
    !eligible(current) ||
    current.head.sha !== pr.head.sha ||
    missingAuthorization(current, request)?.id !== status.id
  ) {
    return;
  }

  if (reminder) {
    request(`pulls/${pr.number}`, '--method', 'PATCH', '-f', 'state=closed');
    request(
      `${issue}/comments`,
      '-f',
      `body=Thanks again for taking the time to contribute! EasyCLA still needs authorization for this PR, so we're closing it for now.

Once [EasyCLA](${instructions}) clears, please feel free to reopen this PR or ask us to reopen it. We'd be happy to pick things back up then.`,
    );
  } else {
    request(
      `${issue}/comments`,
      '-f',
      `body=${marker}
Hi @${pr.user.login}, thanks for contributing! We need a signed contributor agreement before we can merge this PR.

If you're comfortable signing, please follow the [EasyCLA instructions](${instructions}). If you'd prefer not to sign, that's completely fine. You're welcome to close this PR.

We'll automatically close this PR in ${closeAfterDays} days if EasyCLA still needs authorization. If you're having trouble or need more time, please let us know so we can pause automatic follow-up.`,
    );
  }
  return action;
}

if (import.meta.main) {
  const apply = process.env.GITHUB_EVENT_NAME === 'schedule';
  for (const pr of list<Pull>('pulls')) {
    try {
      const action = followUp(pr, Date.now(), apply, api);
      if (action) {
        console.log(`${apply ? '' : '[preview] '}${action} #${pr.number}`);
      }
    } catch (error) {
      console.error(`EasyCLA follow-up failed for #${pr.number}`, error);
      process.exitCode = 1;
    }
  }
}
