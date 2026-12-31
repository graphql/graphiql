#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const [before, after] = process.argv.slice(2);
if (!before || !after) {
  throw new Error('Expected two build directories');
}
const measure = fileURLToPath(new URL('./measure.mjs', import.meta.url));
const runs = [[], []];
for (let i = 0; i < 5; i++) {
  for (const [side, build] of [before, after].entries()) {
    const run = JSON.parse(execFileSync(process.execPath, [measure, build]));
    assert.equal(run.graphql, runs[0][0]?.graphql ?? run.graphql);
    runs[side].push(run);
  }
}

function summarize(key) {
  const [base, candidate] = runs.map(side =>
    side.map(run => run[key].medianMs).sort((a, b) => a - b),
  );
  return {
    base,
    candidate,
    changePercent: 100 * (candidate[2] / base[2] - 1),
    separated: candidate[4] < base[0] || candidate[0] > base[4],
  };
}
process.stdout.write(
  JSON.stringify(
    {
      small: summarize('small'),
      large: summarize('large'),
      runs,
    },
    null,
    2,
  ) + '\n',
);
