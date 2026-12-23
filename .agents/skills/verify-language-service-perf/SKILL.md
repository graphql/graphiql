---
name: verify-language-service-perf
description: Profile and compare GraphQL language service autocomplete latency for fragment spreads in small and large projects. Use for parser, fragment lookup, or suggestion ranking changes.
---

# Verify autocomplete performance

Measure the built `getAutocompleteSuggestions` call that Monaco and the language server use.

## Launch

Start at the repository root with the Node and pnpm versions in [AGENTS.md](../../../AGENTS.md). Save a clean baseline before editing. Keep the copy under the package so both builds resolve the same dependencies.

```sh
pnpm install --frozen-lockfile
pnpm --filter graphql-language-service build
pnpm --filter graphql-language-service test
pkg=packages/graphql-language-service
scripts=.agents/skills/verify-language-service-perf/scripts
mkdir -p "$pkg/.turbo"
out="$pkg/.turbo/autocomplete-$(date +%s)"
mkdir "$out"
git rev-parse HEAD > "$out/revision"
cp -R "$pkg/dist" "$out/base"
```

## Doctor

Run `node "$scripts/measure.mjs" "$out/base"`. Check the build path, Node and GraphQL versions, zero errors, and the [expected suggestions](features/fragments.md). A missing module usually means the build or its dependencies are missing.

## Drive

Profile separately. Open the CPU profile in Chrome DevTools and match hot functions to the compiled code. Rebuild after each change.

```sh
node --cpu-prof --cpu-prof-dir="$out" "$scripts/measure.mjs" "$out/base"
pnpm --filter graphql-language-service build
pnpm --filter graphql-language-service test
node "$scripts/compare.mjs" "$out/base" "$pkg/dist" > "$out/comparison.json"
cat "$out/comparison.json"
```

## Evidence and cleanup

Report the median and range of the five process medians per build, the percentage change, and the CPU bottleneck. Negative change means lower latency. The script alternates builds and fails on incorrect results. Treat overlapping ranges as inconclusive. Check both sizes.

Keep the revision, profile and JSON in `$out`. The processes exit on their own. After the last comparison, remove only the saved build with `rm -r "${out:?}/base"`.
