#!/usr/bin/env node
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const build = resolve(
  process.argv[2] ?? 'packages/graphql-language-service/dist',
);
const require = createRequire(resolve(build, 'index.js'));
const { buildSchema, parse, version } = require('graphql');
const { getAutocompleteSuggestions } = require('./index.js');

const schema = buildSchema(`
  type Query { viewer: User }
  type User { id: ID! name: String login: String }
  type Issue { id: ID! title: String }
`);

const prefix = 'query Viewer { viewer { ...UserC';
const cursor = { line: 0, character: prefix.length };
const local = Array.from(
  { length: 24 },
  (_, i) => `fragment Member${i} on User {\n  id\n  name\n  login\n}`,
);
const query = [prefix + ' } }', ...local].join('\n');

function measure(size) {
  const source = Array.from({ length: size }, (_, i) =>
    i % 4 === 0
      ? `fragment UserCard${i} on User { name }`
      : `fragment IssueCard${i} on Issue { title }`,
  );
  const fragments = parse(source.join('\n')).definitions;
  const labels = Array.from({ length: size / 4 }, (_, i) => `UserCard${4 * i}`);
  const samples = [];
  let errors = 0;
  let suggestions = 0;

  const warmup = 20;
  for (let i = 0; i < warmup + 51; i++) {
    const start = performance.now();
    const items = getAutocompleteSuggestions(
      schema,
      query,
      cursor,
      undefined,
      fragments,
    );
    const elapsed = performance.now() - start;

    if (
      items.length !== labels.length ||
      items.some(
        (item, index) => item.label !== labels[index] || item.detail !== 'User',
      )
    ) {
      errors++;
    }
    if (i >= warmup) {
      samples.push(elapsed);
      suggestions += items.length;
    }
  }
  if (errors) {
    process.exitCode = 1;
  }
  return {
    fragments: size,
    requests: samples.length,
    suggestions,
    errors,
    medianMs: samples.sort((a, b) => a - b)[Math.floor(samples.length / 2)],
  };
}

process.stdout.write(
  JSON.stringify({
    node: process.version,
    graphql: version,
    build,
    small: measure(40),
    large: measure(2000),
  }) + '\n',
);
