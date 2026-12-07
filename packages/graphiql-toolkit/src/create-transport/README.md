# `createTransport`

`createTransport` builds a `Transport`: the wire-level primitive `<GraphiQL>`
uses to run operations. Unlike a `Fetcher`, a `Transport` response carries the
real HTTP metadata: method, status, headers, timing, and request/response sizes.

```ts
import { createTransport } from '@graphiql/toolkit';

const transport = createTransport({ url: 'https://my.endpoint/graphql' });

// <GraphiQL transport={transport} />
```

Queries and mutations work with nothing but a `url`. `@defer`/`@stream` incremental delivery over `multipart/mixed` is on by default (disable it with `enableIncrementalDelivery: false`). Queries automatically use the first available method in this order: QUERY, POST, GET. Mutations use POST or fail without sending if POST is unavailable. GraphiQL delegates routing to the transport and shows the actual HTTP method in the response pane beside timing and size.

## HTTP method discovery

Before the first HTTP operation, `createTransport` sends an `OPTIONS` request without a body and reads the endpoint's `Allow` header to discover support for GET, POST, and QUERY. Discovery uses the same fetch implementation and effective request headers as the operation. Concurrent requests share discovery, and a change in headers triggers discovery again. Subscriptions don't trigger it.

If discovery fails, takes more than two seconds, or provides no usable `Allow` header, the transport falls back to POST (or the configured `method` override). A valid `Allow` header with no supported GraphQL HTTP methods causes HTTP operations to fail without sending them. Operations whose type cannot be determined also require POST.

To skip discovery and configure the available methods yourself, pass a nonempty `supportedMethods` array. For example, `supportedMethods: ['POST']` keeps every HTTP operation on POST and skips transport discovery. The order of this array does not change the automatic preference.

For cross-origin discovery, the server must allow the OPTIONS request and expose `Allow` with `Access-Control-Expose-Headers: Allow`. Browser CORS preflight is separate from this discovery request. Discovery checks HTTP methods only; it does not negotiate QUERY formats through `Accept-Query` or automatically retry an operation with another method.

### Troubleshooting cross-origin requests

In browser or server logs, an OPTIONS request with the
`Access-Control-Request-Method` header is a browser CORS preflight. The
transport's explicit OPTIONS request reads `Allow` to select a method. If
the browser requires a preflight for that request, the preflight comes first.

For example, consider a query with no method override. A cross-origin test
endpoint permits the app origin, accepts GET and POST requests, and sends
`Allow: GET` in its discovery response. These are the results in a
[two-origin Chromium example](https://gist.github.com/defcron/9e00a5df211692dcd7c2514be670aff2):

| Configuration                                 | Result                                                      |
| --------------------------------------------- | ----------------------------------------------------------- |
| The server exposes `Allow`.                   | Discovery reads `Allow` and selects GET.                    |
| The server sends `Allow` without exposing it. | Discovery cannot read `Allow` and falls back to POST.       |
| The client sets `supportedMethods: ['POST']`. | The transport skips discovery. The JSON POST can preflight. |

When configuring methods on the client, make sure the server actually supports
those methods and permits the app origin, method, and request headers through
its CORS policy.

## Overriding the query method

Pass `method` to test a particular query method. GET puts the query, operation name, variables, and extensions in the URL, without a request body. POST and QUERY send a JSON body. An override affects queries only; mutations still require POST. If discovery excludes the overridden method, the query fails without sending instead of silently selecting another method.

```ts
const transport = createTransport({
  url: 'https://my.endpoint/graphql',
  method: 'GET',
});

transport.setMethod?.('POST'); // Override subsequent queries.
transport.setMethod?.(); // Restore automatic QUERY → POST → GET selection.
```

To test GET queries and POST mutations against an endpoint with known capabilities without OPTIONS discovery, supply both `method: 'GET'` and `supportedMethods: ['GET', 'POST']`. Setting only `supportedMethods: ['GET', 'POST']` automatically prefers POST. If discovery is unavailable with `method: 'GET'`, only GET is assumed available, so mutations are rejected unless POST is explicitly configured.

`transport.method` reports the query override or the automatic choice for the latest capabilities. It does not describe an individual request. Use `TransportResponse.method` for the HTTP method that produced that response; it is absent for WebSocket events and other transports that cannot report it. GraphiQL does not keep a separate method selection or capability subscription.

## Sending operations

`send()` takes a `TransportRequest`: `query`, `operationName`, `variables`,
`extensions` (GraphQL-over-HTTP extensions, e.g. for automatic persisted
queries — JSON-stringified into the URL for `GET`, sent in the JSON body for
`POST` and `QUERY`), per-request `headers`, and `signal` to cancel the request
with an `AbortController`:

```ts
const controller = new AbortController();

const response = transport.send({
  query: 'query Hello { hello }',
  signal: controller.signal,
});

// Cancel the in-flight request.
controller.abort();
```

For a subscription, prefer stopping the returned `AsyncIterable` (call
`.return()` on its iterator) over `signal` — an aborted signal only cancels
the initial HTTP request, not an open socket.

## Subscriptions

`createTransport` does **not** build a subscription client for you, and it is
not tied to WebSockets. You pass a `subscriptionClient` that satisfies one small
contract, and the transport routes every subscription operation through it:

```ts
type SubscriptionClient = {
  iterate(request: {
    query: string;
    operationName?: string | null;
    variables?: Record<string, unknown>;
    extensions?: Record<string, unknown>;
  }): AsyncIterableIterator<FormattedExecutionResult>;
};
```

That is the whole surface. GraphiQL calls `iterate` when it starts reading the
subscription, then forwards `.return()` to the returned iterator when the user
stops the subscription or the tab closes. A custom iterator's `.return()` must
promptly stop its underlying work and settle any pending `.next()` call.

`graphql-ws` v6 and `graphql-sse` both return a client that satisfies this
contract directly, so either drops in with no wrapping. Any protocol can be
used by exposing the same async-iterator contract.

If a subscription is sent and no `subscriptionClient` is configured, `send()`
throws. Leave the option off if you only run queries and mutations.

### WebSockets — `graphql-ws`

```ts
import { createClient } from 'graphql-ws';
import { createTransport } from '@graphiql/toolkit';

const transport = createTransport({
  url: 'https://my.endpoint/graphql',
  subscriptionClient: createClient({ url: 'wss://my.endpoint/graphql' }),
});
```

### Server-Sent Events — `graphql-sse`

`graphql-sse`'s `createClient()` exposes the same `iterate()` method, so the
same option drives SSE with no SSE-specific code:

```ts
import { createClient } from 'graphql-sse';
import { createTransport } from '@graphiql/toolkit';

const transport = createTransport({
  url: 'https://my.endpoint/graphql',
  subscriptionClient: createClient({
    url: 'https://my.endpoint/graphql/stream',
  }),
});
```

### Custom subscription client

If a protocol library exposes an abortable `AsyncIterable`, adapt it by
forwarding iteration and aborting its work from `.return()`. The abort signal
must cause a pending source `.next()` call to settle. In this example,
`myProtocol.subscribe()` represents that abortable stream API:

```ts
import { createTransport, type SubscriptionClient } from '@graphiql/toolkit';

const subscriptionClient: SubscriptionClient = {
  iterate(request) {
    const controller = new AbortController();
    const source = myProtocol
      .subscribe(request, { signal: controller.signal })
      [Symbol.asyncIterator]();
    let closed = false;

    return {
      next() {
        return closed
          ? Promise.resolve({ done: true, value: undefined })
          : source.next();
      },
      async return() {
        if (!closed) {
          closed = true;
          controller.abort();
          await source.return?.();
        }
        return { done: true, value: undefined };
      },
      [Symbol.asyncIterator]() {
        return this;
      },
    };
  },
};

const transport = createTransport({
  url: 'https://my.endpoint/graphql',
  subscriptionClient,
});
```

## Migrating from `createGraphiQLFetcher`

`createGraphiQLFetcher` hardwired subscriptions to WebSockets via
`subscriptionUrl`/`wsClient`/`legacyWsClient`. `createTransport` replaces those
with the single `subscriptionClient` option. See the
[GraphiQL 6 migration guide](../../../../docs/migration/graphiql-6.0.0.md) for
the full upgrade path.
