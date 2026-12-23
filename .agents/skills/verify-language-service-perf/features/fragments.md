# Fragment spread names

## Sub-features

Complete a partial name, filter by parent type, and rank the matches.

## How to get to it (user POV)

Type `...UserC` inside `viewer` above 24 local fragment definitions. The project supplies parsed fragments for users and issues.

## Driving it with Node

Follow [Launch](../SKILL.md#launch) and run `node "$scripts/measure.mjs"`. The [script](../scripts/measure.mjs) warms up each case with 20 calls. It times 51 calls and checks every ordered label and type outside the timer.

| Project fragments | Suggestions per call | Total timed suggestions |
| ----------------- | -------------------- | ----------------------- |
| 40                | 10                   | 510                     |
| 2,000             | 500                  | 25,500                  |

## Gotchas

The schema and project fragments are already in memory. The timer excludes project indexing, editor rendering, and transport. Keep the same driver for both builds.
