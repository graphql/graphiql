import { appendFile, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import cypress from 'cypress';
import { outcome, summarize } from '../../../scripts/cypress-burn-in.mts';

const spec = process.env.BURN_IN_SPEC;
const repeats = Number(process.env.BURN_IN_REPEATS ?? 20);
if (!spec || !Number.isInteger(repeats) || repeats < 1 || repeats > 20) {
  throw new Error('Set BURN_IN_SPEC and choose 1 to 20 repetitions.');
}

const output = path.resolve('out/burn-in');
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
const iterations = [];
for (let i = 1; i <= repeats; i++) {
  const directory = path.join(output, `iteration-${i}`);
  process.stdout.write(`Running ${spec} (${i}/${repeats})\n`);
  const result = await cypress.run({
    browser: 'chrome',
    spec: `cypress/e2e/${spec}`,
    config: {
      retries: 0,
      video: true,
      videosFolder: path.join(directory, 'videos'),
      screenshotsFolder: path.join(directory, 'screenshots'),
    },
  });
  const interrupted =
    'failures' in result || result.runs.some(run => run.error);
  if (
    interrupted ||
    result.totalPassed !== result.totalTests ||
    !result.totalTests
  ) {
    await mkdir(directory, { recursive: true });
    const diagnostics =
      'failures' in result
        ? result.message
        : result.runs.map(({ error, tests }) => ({ error, tests }));
    await writeFile(
      path.join(directory, 'failures.json'),
      JSON.stringify(diagnostics, null, 2),
    );
  } else {
    await rm(directory, { recursive: true, force: true });
  }
  iterations.push(result);
  if (interrupted) {
    break;
  }
}

const result = summarize(spec, iterations);
const lines = [
  `### ${spec} (${repeats} runs)`,
  '',
  '| Test | Passed | Failed | Outcome |',
  '| --- | ---: | ---: | --- |',
];
for (const test of result.tests) {
  const name = test.title.join(' / ').replaceAll('|', '\\|');
  const status = outcome(test, repeats);
  lines.push(`| ${name} | ${test.passed} | ${test.failed} | ${status} |`);
  if (status !== 'Passed') {
    process.exitCode = 1;
  }
}
const summary = lines.join('\n') + '\n';
process.stdout.write(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
}
await writeFile(
  path.join(output, 'result.json'),
  JSON.stringify(result, null, 2),
);
