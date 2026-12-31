#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { createInterface } from 'node:readline';

const require = createRequire(resolve('packages/graphiql-react/package.json'));
const { chromium } = require('playwright');
const [feature, ...directories] = process.argv.slice(2);
if (!['startup', 'typing'].includes(feature) || directories.length > 2) {
  throw new Error(
    'Usage: measure.mjs startup|typing [base-directory [candidate-directory]]',
  );
}
const measure =
  feature === 'startup' ? startup : (await import('./typing.mjs')).typing;

async function startup(page, url) {
  await page.goto(
    url + '/?query=' + encodeURIComponent('query Proof { test { id } }'),
    { waitUntil: 'commit' },
  );
  const ready = await page.waitForFunction(() => {
    const editor = document.querySelector('.graphiql-query-editor .view-lines');
    const connected = document.querySelector(
      '.graphiql-status-bar-conn-connected',
    );
    const run = document.querySelector('[aria-label="Run operation"]:enabled');
    return (
      editor?.textContent.includes('Proof') &&
      connected &&
      run &&
      performance.now()
    );
  });
  const ms = await ready.jsonValue();
  await page.getByLabel('Run operation', { exact: true }).click();
  await page
    .locator('.result-window')
    .getByText(/abc123/)
    .first()
    .waitFor();
  return { ms, operations: 1 };
}

const servers = [];
async function serve(cwd) {
  const server = spawn(
    process.execPath,
    ['--max-http-header-size=131072', 'test/e2e-server.js'],
    {
      cwd,
      env: { ...process.env, GRAPHIQL_E2E_TARGET: 'built', PORT: '0' },
      stdio: ['ignore', 'pipe', 'inherit'],
    },
  );
  servers.push(server);
  const lines = createInterface({ input: server.stdout });
  for await (const line of lines) {
    const match = line.match(/^Started on (http:\/\/localhost:\d+)/);
    if (match) {
      return match[1];
    }
  }
  throw new Error(`No server URL for ${cwd}`);
}

if (!directories.length) {
  directories.push('packages/graphiql-e2e');
}
const profilePath = process.env.CPU_PROFILE;
if (profilePath && directories.length !== 1) {
  throw new Error('Profile one build at a time');
}
const browser = await chromium.launch();
try {
  const targets = [];
  for (const directory of directories) {
    const url = await serve(directory);
    const logo = await fetch(url + '/resources/logo.svg');
    if (!logo.ok) {
      throw new Error(`Missing GraphiQL resources for ${directory}`);
    }
    targets.push({ directory, url, runs: [] });
  }
  for (let round = 0; round < (profilePath ? 1 : 5); round++) {
    for (const { url, runs } of targets) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      const session = profilePath && (await page.context().newCDPSession(page));
      if (session) {
        await session.send('Profiler.enable');
        await session.send('Profiler.start');
      }
      const result = await measure(page, url);
      if (session) {
        const { profile } = await session.send('Profiler.stop');
        await writeFile(profilePath, JSON.stringify(profile));
      }
      await page.close();
      if (errors.length) {
        throw new Error(errors.join('\n'));
      }
      runs.push(result);
    }
  }
  if (!profilePath) {
    const results = targets.map(({ directory, runs }) => {
      const times = runs.map(run => run.ms).sort((a, b) => a - b);
      return {
        directory,
        medianMs: times[2],
        rangeMs: [times[0], times[4]],
        errors: 0,
        runs,
      };
    });
    process.stdout.write(
      JSON.stringify(
        { feature, chromium: browser.version(), results },
        null,
        2,
      ) + '\n',
    );
  }
} finally {
  for (const server of servers) {
    server.kill();
  }
  await browser.close();
}
