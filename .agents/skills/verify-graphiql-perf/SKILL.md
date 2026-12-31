---
name: verify-graphiql-perf
description: Profile and compare GraphiQL browser startup and query editing costs in Chromium. Use for changes to IDE initialization, Monaco, React rendering, or work triggered by each edit.
---

# Verify GraphiQL browser performance

Read the [workloads](features/README.md) before choosing a metric. For standalone completion requests, use [verify-language-service-perf](../verify-language-service-perf/SKILL.md).

## Launch

From the repository root, use [the pinned toolchain](../../../AGENTS.md) and build the app before editing. Save the baseline inside the E2E workspace so the test server can resolve its dependencies.

```sh
pnpm install --frozen-lockfile
pnpm --filter @graphiql/react exec playwright install chromium
pnpm build:graphiql
driver=.agents/skills/verify-graphiql-perf/scripts/measure.mjs
app=packages/graphiql-e2e
out="$app/.turbo/perf-$(date +%s)"
base="$out/base"
mkdir -p "$base/test" "$out/graphiql"
git rev-parse HEAD > "$out/revision"
cp -R "$app/dist" "$base/"
cp -R packages/graphiql/resources "$out/graphiql/"
cp "$app"/test/*.js "$app/test/package.json" "$base/test/"
ln -s "$PWD/$app/test/node_modules" "$base/test/node_modules"
```

## Doctor

Run `node "$driver" startup "$base"`. Require five successful query executions and zero errors. If readiness fails, check the build with [verify-graphiql](../verify-graphiql/SKILL.md#doctor).

## Drive

Use `startup` or `typing`. Profile one build at a time. Open the CPU profile in Chrome DevTools. Profile runs omit timings.

```sh
feature=typing
CPU_PROFILE="$out/$feature.profile.json" node "$driver" "$feature" "$base"
pnpm build:graphiql
node "$driver" "$feature" "$base" "$app" > "$out/$feature.json"
cat "$out/$feature.json"
```

## Evidence and cleanup

The driver serves each build on its own port and alternates five fresh browser contexts per build. Keep the version, revision, profile, raw samples, work counts, median, and range. Compare identical workloads on an idle machine. For overlapping ranges, repeat with reversed order and check whether the effect holds across trials. Report inconclusive results.

The driver closes Chromium and stops its own servers on exit. Keep the evidence in `$out`. After all comparisons, remove the build and its resources with `rm -r "${out:?}/base" "$out/graphiql"`.
