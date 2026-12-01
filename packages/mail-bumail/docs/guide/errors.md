# Errors

`send` throws the `MailFailure` or `MailRefused` of `@softistx/mail`; this
package defines no error class. `cause` is a `BumailAnswer`: `status`, `code`
(the `extensions.code` of bumail's first GraphQL error, or `null`),
`retryAfterMs` and `detail` (bumail's own message, kept off the error's
message because it may quote an address).

## `transportCode`

Every error this transport throws carries a `transportCode`, a short non-secret
string: bumail's `extensions.code` when it sent one (`SEND_DOMAIN_UNVERIFIED`),
else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>` (`HTTP_503`); `ETIMEDOUT` for a timeout, `ECONNECTION` when
bumail cannot be reached, `NO_SEND_ID` for an answer with no id, `SEND_REFUSED`
for a `REFUSED` status and `NO_SENDER` for a missing `from`. `probeMailer`
returns it.

## Reading the answer: `answerOf`

`answerOf(error)` returns the `BumailAnswer` in an error's `cause`, or
`undefined` for an error with none (a network failure, a timeout, a message
refused before any request):

```ts
import { answerOf } from '@softistx/mail-bumail';

try {
	await mailer.send(message);
} catch (error) {
	const answer = answerOf(error);
	console.error(answer?.code, answer?.status, answer?.retryAfterMs);
}
```

`probeMailer` surfaces the same code as `transportCode` in its result.

## Proving the key: `probeKey`

`probeKey({ url, key, fetch?, timeoutMs? })` sends one message from
`invalid.example`, which bumail never lets a key use, so nothing is delivered:
a good key is refused for the message, a bad one for itself. It resolves, it
never throws for an answer, and its result never holds the key or the URL.

"Never delivers" rests on bumail's contract: it refuses `invalid.example` with
`SEND_DOMAIN_FORBIDDEN`, and checks that before `SEND_DOMAIN_UNVERIFIED` and
`SEND_DKIM_MISSING`, so the message is refused before any delivery.

| `status` | When | At boot |
| --- | --- | --- |
| `valid` | bumail refused the probe message itself (`SEND_DOMAIN_FORBIDDEN`, `INVALID`, …): it read the key | go on |
| `rejected` | a 401, `UNAUTHENTICATED`, `FORBIDDEN` or `SEND_SCOPE_REQUIRED` | refuse to boot |
| `scope` | `SEND_DOMAIN_UNVERIFIED` or `SEND_DKIM_MISSING`: the key works, its domain is not ready | warn |
| `unreachable` | an outage, a timeout, `SEND_RATE_LIMITED` (a `MailFailure`, not a refusal), a quota, a suspension, or a refusal bumail gave no code for (a proxy's 413) | warn only |

## Refused: the message cannot go as it is

`INVALID`, `SEND_HEADER_FORBIDDEN`, `SEND_TOO_LARGE` (also HTTP `413`),
`SEND_DOMAIN_FORBIDDEN`, `SEND_DOMAIN_UNVERIFIED`, `SEND_DKIM_MISSING`,
`SEND_IDEMPOTENCY_CONFLICT`, `SEND_RECIPIENTS_SUPPRESSED`, `SEND_REFUSED`, a
`status` of `REFUSED` in the result, and the transport's own refusals
(`scheduledAt`, `contentId`, no sender, a message `checkMessage` rejects).

A refused key or account is a `MailRefused` too, since no retry can succeed:
a 401, `UNAUTHENTICATED`, `FORBIDDEN` and `SEND_SCOPE_REQUIRED` (the key lacks
the `mail:send` scope).

## Failure: about the account or the moment

`TENANT_SUSPENDED`, `SEND_QUOTA_EXCEEDED`, `SEND_UNAVAILABLE`, any code this package does not
know, an HTTP error, an unreachable server, a timeout, a non-JSON answer and an
answer with no id.

`SEND_RATE_LIMITED` and a bare HTTP `429` are the only failures that carry
`retryAfterMs` on the error itself, where `withRetry` reads it, taken from `extensions.retryAfter` (seconds) or the `Retry-After` header
(seconds or an HTTP date):

```ts
import { withRetry } from '@softistx/mail';

await withRetry(mailer).send(message); // waits as long as bumail asked, at most `maxDelayMs` (needs @softistx/mail with the cap; earlier versions waited the whole time)
```

Any other code keeps what bumail said in `cause.retryAfterMs` only:
`SEND_QUOTA_EXCEEDED` can be hours away (the next quota window), so
`withRetry` must not sleep on it. Read `cause` and decide.

## TypeError at wiring

Thrown by `createBumailMailer`: a `url` that is not an http(s) URL, an empty or
whitespace `key`, a `fetch` that is not a function, a `timeoutMs` that is not a
positive integer or exceeds `2147483647`, a default `from` without an address.
