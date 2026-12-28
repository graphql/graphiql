import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const repo = join(import.meta.dirname, '..');
const styles = 'packages/graphiql-react/src/style';
const rootCss = join(styles, 'root.css');
const declaration = /(--[\w-]+)\s*:[^;]+;/g;

function keepLineBreaks(text: string) {
  return text.replaceAll(/[^\n]/g, '');
}

function readSource(file: string) {
  return readFileSync(join(repo, file), 'utf8').replaceAll(
    /\/\*.*?\*\/|<!--.*?-->|(?<!:)\/\/[^\n]*/gs,
    keepLineBreaks,
  );
}

function declarations(file: string) {
  return new Set(Array.from(readSource(file).matchAll(declaration), m => m[1]));
}

test('GraphiQL uses current CSS tokens outside the v5 compatibility declarations', () => {
  const legacy = declarations(rootCss);
  for (const name of declarations(join(styles, 'tokens.css'))) {
    legacy.delete(name);
  }

  const files = globSync(
    [
      'packages/graphiql*/src/**/*.{css,js,jsx,ts,tsx}',
      'examples/graphiql*/{src,app}/**/*.{css,js,jsx,ts,tsx}',
      'examples/graphiql*/*.{html,ejs}',
    ],
    { cwd: repo },
  );
  const violations: string[] = [];
  for (const file of files) {
    let source = readSource(file);
    // Legacy declarations can refer to one another, e.g. --popover-border.
    if (file === rootCss) {
      source = source.replaceAll(declaration, keepLineBreaks);
    }
    for (const [index, line] of source.split('\n').entries()) {
      for (const [name] of line.matchAll(/(?<![\w-])--[\w-]+/g)) {
        if (legacy.has(name)) {
          violations.push(`${file}:${index + 1} ${name}`);
        }
      }
    }
  }
  assert.deepEqual(violations, []);
});
