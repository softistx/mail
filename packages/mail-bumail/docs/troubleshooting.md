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

## `MailWebhookRefused` `INVALID_SIGNATURE` / `EXPIRED_TIMESTAMP`

The secret is wrong (rotation: pass both), the body was parsed before `verify`
(pass the raw text), a proxy altered the body or the headers, or the server
clock is off by more than the tolerance.
