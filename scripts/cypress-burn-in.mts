type Test = { title: string[]; state: string };
type Iteration =
  | {
      runs: { error: string | null; tests: Test[] }[];
    }
  | { failures: number; message: string };

export type BurnInResult = {
  spec: string;
  repeats: number;
  tests: { title: string[]; passed: number; failed: number }[];
};

export function summarize(spec: string, iterations: Iteration[]): BurnInResult {
  const tests = new Map<string, BurnInResult['tests'][number]>();
  for (const iteration of iterations) {
    if ('failures' in iteration) {
      throw new Error(iteration.message);
    }
    const [run] = iteration.runs;
    if (iteration.runs.length !== 1 || run.error || !run.tests.length) {
      throw new Error(run?.error || 'Expected one spec with test results.');
    }
    const seen = new Set<string>();
    for (const { title, state } of run.tests) {
      const key = JSON.stringify(title);
      if (seen.has(key)) {
        throw new Error(`Duplicate test title ${key}`);
      }
      seen.add(key);
      const test = tests.get(key) ?? { title, passed: 0, failed: 0 };
      if (state === 'passed' || state === 'failed') {
        test[state]++;
      }
      tests.set(key, test);
    }
  }
  return { spec, repeats: iterations.length, tests: [...tests.values()] };
}

export function outcome(
  { passed, failed }: BurnInResult['tests'][number],
  repeats: number,
) {
  if (passed + failed !== repeats) {
    return 'Incomplete';
  }
  if (failed === 0) {
    return 'Passed';
  }
  return passed === 0 ? 'Failed every time' : 'Flaky';
}
