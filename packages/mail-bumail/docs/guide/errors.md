# Errors

`send` throws the `MailFailure` or `MailRefused` of `@softistx/mail`; this
package defines no error class. `cause` is a `BumailAnswer`: `status`, `code`
(the `extensions.code` of bumail's first GraphQL error, or `null`),
`retryAfterMs` and `detail` (bumail's own message, kept off the error's
message because it may quote an address).

## Refused: the message cannot go as it is

`INVALID`, `SEND_HEADER_FORBIDDEN`, `SEND_TOO_LARGE` (also HTTP `413`),
`SEND_DOMAIN_FORBIDDEN`, `SEND_DOMAIN_UNVERIFIED`, `SEND_DKIM_MISSING`,
`SEND_IDEMPOTENCY_CONFLICT`, `SEND_RECIPIENTS_SUPPRESSED`, `SEND_REFUSED`, a
`status` of `REFUSED` in the result, and the transport's own refusals
(`scheduledAt`, `contentId`, no sender, a message `checkMessage` rejects).

## Failure: about the key, the account or the moment

`SEND_SCOPE_REQUIRED`, `TENANT_SUSPENDED`, `SEND_QUOTA_EXCEEDED`,
`SEND_UNAVAILABLE`, an authentication error, any code this package does not
know, an HTTP error, an unreachable server, a timeout, a non-JSON answer and an
answer with no id.

`SEND_RATE_LIMITED` and an HTTP `429` are failures carrying `retryAfterMs`,
read from `extensions.retryAfter` (seconds) or the `Retry-After` header
(seconds or an HTTP date):

```ts
import { withRetry } from '@softistx/mail';

await withRetry(() => mailer.send(message)); // waits as long as bumail asked
```

## TypeError at wiring

Thrown by `createBumailMailer`: a `url` that is not an http(s) URL, an empty or
whitespace `key`, a `fetch` that is not a function, a `timeoutMs` that is not a
positive integer or exceeds `2147483647`, a default `from` without an address.
