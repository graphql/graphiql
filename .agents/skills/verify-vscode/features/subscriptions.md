# Subscriptions

Start a subscription, read the first event and check whether closing the results stops delivery.

## Sub-features

- `subscribe-delivery` requests a subscription and renders its first event.
- `subscribe-close` observes whether closing the results cancels the subscription.

## How to get to it (user POV)

Open `subscription.graphql`. Choose **Execute Subscription** above `RuntimeSubscription`, inspect the counter and close the active results editor.

## Driving it with VS Code

Preconditions: Use the execution fixture with `Subscription.counter` and WebSocket support. The HTTP query check runs first.

- **Subscribe.** Run `.agents/skills/verify-vscode/verify execution`. The driver invokes the CodeLens returned for `subscription.graphql`. Require `WebSocket subscription connection and delivery` to observe `RuntimeSubscription` on the connection and `"counter": 1` in the results document.
- **Close the results.** The driver invokes `workbench.action.closeActiveEditor`. Read `driver.subscriptionPanelClose.cancelled` in the execution report and check `driver.limitations`.

## Gotchas

The harness records cancellation separately from the delivery check. If `cancelled` is false, report that closing the panel failed to cancel within the observation window even when the command exits successfully. Fixture teardown terminates sockets and cannot prove user-initiated cancellation.
