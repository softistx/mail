# Troubleshooting `@softistx/mail-bumail`

A message names where the problem is, never the value; bumail's own answer is
on `cause` (`status`, `code`, `retryAfterMs`, `detail`).

## `send: bumail refused the message (<code>)`

A `MailRefused`. The code says why: `SEND_DOMAIN_UNVERIFIED` and
`SEND_DKIM_MISSING` (finish the domain's DNS), `SEND_RECIPIENTS_SUPPRESSED`
(every recipient is on the suppression list), `SEND_TOO_LARGE`,
`SEND_HEADER_FORBIDDEN`. Sending it again unchanged fails again.

## `send: bumail could not take the message`

A `MailFailure`. Read `cause.code`: `SEND_RATE_LIMITED` (wait `retryAfterMs`),
`SEND_QUOTA_EXCEEDED`, `SEND_SCOPE_REQUIRED` (the key lacks the send scope),
`TENANT_SUSPENDED`, or an authentication error (wrong key).

## `send: bumail could not be reached` / `did not answer within <timeoutMs> ms`

The server is down or slow. A timeout does not mean nothing was sent: set an
`idempotencyKey` and retry within 24 hours.

## `send: scheduledAt is not supported`

bumail has no scheduling. Send the message when it is due.

## `send: an inline image … is not supported`

`sendEmail` has no `contentId`. Link the image by URL.

## `send: from is missing`

Give the message a `from`, or `createBumailMailer` a default one.

## `send: bumail's answer holds no send id`

The endpoint is not bumail's GraphQL API, or answered something unexpected.
Check `url`.

## `createBumailMailer: …` (TypeError)

A wiring mistake at start-up: see [Errors](guide/errors.md#typeerror-at-wiring).

## `verify: webhook-id, webhook-timestamp or webhook-signature is missing`

`MailWebhookRefused` `INVALID_SIGNATURE`. The request did not come from
bumail, or a proxy dropped the headers. Answer `401`.

## `verify: webhook-timestamp must be a Unix timestamp, in seconds`

`INVALID_SIGNATURE`. The header holds something else than digits.

## `verify: webhook-timestamp is more than <n>ms from now`

`EXPIRED_TIMESTAMP`. A replayed request, or a server clock off by more than
`toleranceMs` (default 5 minutes). Fix the clock before widening the tolerance.

## `verify: webhook-signature does not match`

`INVALID_SIGNATURE`. The secret is wrong (during a rotation pass both), or the
body is not the exact raw text bumail sent: a framework that parsed and
re-serialized it breaks the signature. Pass the raw text.

## `verify: the signature matched but the body is not JSON`

`INVALID_SIGNATURE`. The raw body was altered after signing, or re-encoded.

## `verify: the request body was already read`

A `TypeError`. A middleware consumed the `Request` body before `verify`. Read
it once yourself and pass `{ headers: request.headers, body: rawText }`, or
`request.clone()` before the middleware.

## `verify: request must be a Request, or { headers, body }`

A `TypeError`. `body` must be the raw text, not parsed JSON.

## `createBumailWebhook: …` (TypeError)

A wiring mistake at start-up: `options` not an object, a `secret` that is not
a `whsec_…` string (or a non-empty list of them), a `toleranceMs` that is not a
positive integer.
