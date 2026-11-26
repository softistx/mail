# @softistx/mail-bumail

## 1.1.0

### Minor Changes

- [#185](https://github.com/softistx/mail/pull/185) [`be0cb8b`](https://github.com/softistx/mail/commit/be0cb8b5172d257ffebb028b2d67810eafe7cfb1) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A refused service key or account (HTTP 401, `UNAUTHENTICATED`, `FORBIDDEN`) and a key without the send scope (`SEND_SCOPE_REQUIRED`) are now a `MailRefused` whose message says the key was refused and that retrying will not help, instead of a retryable `MailFailure`. `cause` keeps the status and code. Migration: a caller that caught `MailFailure` for a bad key or a missing send scope now gets `MailRefused`, and `withRetry` no longer retries it.

## 1.0.1

### Patch Changes

- [#174](https://github.com/softistx/nxgt-mail/pull/174) [`03a95c9`](https://github.com/softistx/nxgt-mail/commit/03a95c9ce5ecb43c15b0a536e2b08d895650dfdf) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `parseInboundEmail` and `verifyInbound` (`./webhooks`) no longer answer `null` for two valid `email.received` payloads: a bounce, whose `envelope.from` is `''` (the null reverse-path), and an e-mail with an attachment whose `filename` is `null` or absent (a MIME part that names no file). The empty sender is kept as `''`, and an unnamed attachment reads `filename: ''`, so no type changes. Every other refusal stays (a missing `envelope.to`, an attachment without `contentType`, `size` or `url`, a `filename` that is not a string, `null` or absent).

## 1.0.0

### Major Changes

- [#167](https://github.com/softistx/nxgt-mail/pull/167) [`e280708`](https://github.com/softistx/nxgt-mail/commit/e280708aa574787617415fed9bce5d8ec110360b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New package: a bumail transport for `@softistx/mail`. `createBumailMailer({ url, key })` sends each message through bumail's GraphQL `sendEmail` mutation with a bearer key, throws the peer's `MailFailure` and `MailRefused` (keeping the `SEND_*` code and `retryAfterMs`), refuses `scheduledAt` and inline images, and passes the conformance suite. `@softistx/mail-bumail/webhooks` verifies bumail's Standard Webhooks signature with Web Crypto only, maps delivery events to `MailEvent`, and reads `email.received` as a typed `InboundEmail`.
