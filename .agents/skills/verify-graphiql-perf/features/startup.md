# Startup

## Sub-features

Load a shared query, connect to the schema, and run the query.

## How to get to it (user POV)

Open a fresh GraphiQL tab with `query Proof { test { id } }` in the URL. Click **Run operation**.

## Driving it with Chromium

Follow [Launch](../SKILL.md#launch). Run `node "$driver" startup` for the current build. The [driver](../scripts/measure.mjs) reads the navigation clock when Monaco contains `Proof`, the schema is connected, and Run is enabled. Each trial then executes the query and requires `abc123` in the result pane.

## Gotchas

The measurement covers local navigation in an existing Chromium process. It excludes browser launch and query execution. The server runs on localhost, so a change in bundle size alone cannot establish a startup win.
