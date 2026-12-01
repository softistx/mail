# Troubleshooting `@softistx/mail-bumail`

A message names where the problem is, never the value; bumail's own answer is
on `cause` (`status`, `code`, `retryAfterMs`, `detail`).

Read `error.transportCode` first (bumail's code, `GRAPHQL_ERROR` or `HTTP_<status>`), or `transportCode` in `probeMailer`'s result; it is set on every error this transport throws except a message `checkMessage` rejects.

## `send: bumail refused the message (<code>)`

A `MailRefused`. The code says why: `SEND_DOMAIN_UNVERIFIED` and
`SEND_DKIM_MISSING` (finish the domain's DNS), `SEND_RECIPIENTS_SUPPRESSED`
(every recipient is on the suppression list), `SEND_TOO_LARGE`,
`SEND_HEADER_FORBIDDEN`. Sending it again unchanged fails again.

## `send: bumail could not take the message`

A `MailFailure`. Read `cause.code`: `SEND_RATE_LIMITED` (wait `retryAfterMs`),
`SEND_QUOTA_EXCEEDED`, `TENANT_SUSPENDED`. A bare 403 with no GraphQL error is
also a failure, and is retried.

## `send: bumail refused the service key or its account (<code>)` / `(401)`

A `MailRefused`, never retried (`withRetry` gives up at once): bumail answered
401 (a bare 401 reads `… (401)`), `UNAUTHENTICATED`, `FORBIDDEN`, or
`SEND_SCOPE_REQUIRED` (the key lacks the `mail:send` scope). The key is wrong,
issued for another deployment, revoked, or its account is disabled. Retrying
cannot help: issue a new key with the send scope (or re-enable the account), set
it in the mailer's `key` option and redeploy. `cause` holds `status` and `code`.
Up to 1.0.1 these were a `MailFailure`; a caller that caught `MailFailure` for
them now gets `MailRefused`.

### Finding it at boot

`probeKey({ url, key })` answers `rejected` for this case and `scope` for
`SEND_DOMAIN_UNVERIFIED` / `SEND_DKIM_MISSING`, without sending anything: see
[Errors](guide/errors.md).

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

## `verifyInbound` answers `null` for a bounce or an e-mail with an unnamed attachment

The signature is valid and the type is `email.received`, yet `verifyInbound`
(or `parseInboundEmail`) answers `null` and the e-mail is dropped. Version
1.0.0 refused two payloads bumail sends: an `envelope.from` of `''` (a bounce,
and some auto-replies, whose sender is the null reverse-path) and an
attachment with `filename: null` (a MIME part that names no file). Upgrade to
1.0.1 or later. Both then read as an empty string, so handle it:

```ts
const inbound = await webhook.verifyInbound(request);
if (inbound !== null) {
	const nullSender = inbound.envelope.from === ''; // do not reply to it
	const names = inbound.attachments.map((file) => file.filename || 'unnamed');
}
```

A `null` answer that remains means another event type, or a payload missing
`messageId`, `receivedAt`, `envelope.to`, an `envelope.from` string, `matched`,
`raw.url`, or an attachment's `contentType`, `size` or `url` (or a `filename`
that is not a string, `null` or absent).

## `createBumailWebhook: …` (TypeError)

A wiring mistake at start-up: `options` not an object, a `secret` that is not
a `whsec_…` string (or a non-empty list of them), a `toleranceMs` that is not a
positive integer.
