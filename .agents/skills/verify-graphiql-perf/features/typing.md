# Typing

## Sub-features

Edit a field alias, check the share URL, and execute the edited operation.

## How to get to it (user POV)

Open a document with 21 operations. Type `newCustomerActivity` before `Report` on line two. Run `Dashboard` and check the new alias in the result.

## Driving it with Chromium

Follow [Launch](../SKILL.md#launch). Run `node "$driver" typing`. The [typing script](../scripts/typing.mjs) warms up with three keys. For each of the next 16 keys it checks the visible line and waits for the complete URL to reflect the edit. It requires HTTP 200 and the expected response under `newCustomerActivityReport`.

## Gotchas

The driver raises the local server's request header limit to fit the 443-line share URL. Chromium's `ScriptDuration` counter measures main-thread script CPU time in milliseconds per key. It includes the demo's URL update and excludes idle debounce time, worker CPU, and paint. It cannot establish input-to-paint latency.
