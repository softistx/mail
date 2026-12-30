# @softistx/mail-bumail

## 1.2.3

### Patch Changes

- [#232](https://github.com/softistx/mail/pull/232) [`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension, so the types also resolve under `moduleResolution: "nodenext"`.
- Updated dependencies [[`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63), [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6)]:
  - @softistx/mail@1.8.3

## 1.2.2

### Patch Changes

- [#200](https://github.com/softistx/mail/pull/200) [`5cd11fa`](https://github.com/softistx/mail/commit/5cd11fa24eef14ace8ddbddc55868db4981cebb6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - internal: error classification moved to src/errors.ts (no behaviour change); mail-resend index split by role

## 1.2.1

### Patch Changes

- [`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Published with public access on npmjs. mail-i18n, mail-presets and mail-ui still pull the private `@softistx/i18n-vue` until it goes public.
- Updated dependencies [[`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e)]:
  - @softistx/mail@1.8.1

## 1.2.0

### Minor Changes

- [#191](https://github.com/softistx/mail/pull/191) [`d17e299`](https://github.com/softistx/mail/commit/d17e2993ceda65d1eb9c548b92c8e3e4e8dc50a8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@softistx/mail-bumail` exports `probeKey({ url, key })`, which proves a service key without delivering anything and resolves to `{ status: 'valid' | 'rejected' | 'unreachable' | 'scope', code? }` (`SEND_DOMAIN_UNVERIFIED` and `SEND_DKIM_MISSING` are `scope`), and `answerOf(error)`, which reads bumail's `BumailAnswer` off an error's `cause`. `probeMailer` adds `transportCode` from `error.transportCode`, else `cause.code`, when it matches `MAIL_TRANSPORT_CODE_PATTERN`; see the transport-code changeset. `withRetry` now caps a provider's `retryAfterMs` with `maxDelayMs` (default 30 s), so a caller bounds every wait: a rate limit asking for longer is waited on for `maxDelayMs` only.

- [#195](https://github.com/softistx/mail/pull/195) [`52682a5`](https://github.com/softistx/mail/commit/52682a5008dbe3c17f555ba5ee8bba12595e4e3c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `MailRefused` and `MailFailure` carry an optional, readonly `transportCode` (up to 64 characters of `A-Za-z0-9_.-`: no free text, address or URL; a transport passes only a fixed provider code, never a message or a value), and `@softistx/mail` exports `MAIL_TRANSPORT_CODE_PATTERN`. `probeMailer` returns `transportCode` when set, read from `error.transportCode` first, then from the `cause`'s `code`, and checked against the pattern. `mail-bumail` sets bumail's error code, else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>`, plus `ETIMEDOUT`, `ECONNECTION`, `NO_SEND_ID` and `SEND_REFUSED`; `mail-smtp` sets `SMTP_<reply code>` or nodemailer's error code; `mail-resend` sets Resend's error name, else `HTTP_<status>`, plus `ETIMEDOUT` and `ECONNECTION`; a missing sender gives `NO_SENDER`. The conformance suite gains `probe.transportCode`.

### Patch Changes

- Updated dependencies [[`d17e299`](https://github.com/softistx/mail/commit/d17e2993ceda65d1eb9c548b92c8e3e4e8dc50a8), [`69c4842`](https://github.com/softistx/mail/commit/69c48421bb7cab3906644ca52dcf559442e581d0), [`52682a5`](https://github.com/softistx/mail/commit/52682a5008dbe3c17f555ba5ee8bba12595e4e3c)]:
  - @softistx/mail@1.8.0

## 1.1.1

### Patch Changes

- [#188](https://github.com/softistx/mail/pull/188) [`f0869f6`](https://github.com/softistx/mail/commit/f0869f613c19ddda8008a9a1b0f26ea8e084e1e4) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `probeMailer(mailer, { to, from?, idempotencyKey? })`, which sends one short fixed test message and resolves to `{ ok: true, messageId }`, `{ ok: false, kind: 'refused', code }` or `{ ok: false, kind: 'failed', code, retryAfterMs }` instead of throwing, with no key or URL in the result. The conformance suite gains `probeCases`, which `allMailerCases` now includes: a harness running the suite runs three more cases when it bumps (the two failure cases skip without `faults`). A new guide page holds the `mail:probe <to>` recipe; the mail-bumail and mail-smtp READMEs point to it, and the transport guides count twenty-two conformance cases.
- Updated dependencies [[`f0869f6`](https://github.com/softistx/mail/commit/f0869f613c19ddda8008a9a1b0f26ea8e084e1e4)]:
  - @softistx/mail@1.7.0

## 1.1.0

### Minor Changes

- [#185](https://github.com/softistx/mail/pull/185) [`be0cb8b`](https://github.com/softistx/mail/commit/be0cb8b5172d257ffebb028b2d67810eafe7cfb1) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A refused service key or account (HTTP 401, `UNAUTHENTICATED`, `FORBIDDEN`) and a key without the send scope (`SEND_SCOPE_REQUIRED`) are now a `MailRefused` whose message says the key was refused and that retrying will not help, instead of a retryable `MailFailure`. `cause` keeps the status and code. Migration: a caller that caught `MailFailure` for a bad key or a missing send scope now gets `MailRefused`, and `withRetry` no longer retries it.

## 1.0.1

### Patch Changes

- [#174](https://github.com/softistx/nxgt-mail/pull/174) [`03a95c9`](https://github.com/softistx/nxgt-mail/commit/03a95c9ce5ecb43c15b0a536e2b08d895650dfdf) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `parseInboundEmail` and `verifyInbound` (`./webhooks`) no longer answer `null` for two valid `email.received` payloads: a bounce, whose `envelope.from` is `''` (the null reverse-path), and an e-mail with an attachment whose `filename` is `null` or absent (a MIME part that names no file). The empty sender is kept as `''`, and an unnamed attachment reads `filename: ''`, so no type changes. Every other refusal stays (a missing `envelope.to`, an attachment without `contentType`, `size` or `url`, a `filename` that is not a string, `null` or absent).

## 1.0.0

### Major Changes

- [#167](https://github.com/softistx/nxgt-mail/pull/167) [`e280708`](https://github.com/softistx/nxgt-mail/commit/e280708aa574787617415fed9bce5d8ec110360b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New package: a bumail transport for `@softistx/mail`. `createBumailMailer({ url, key })` sends each message through bumail's GraphQL `sendEmail` mutation with a bearer key, throws the peer's `MailFailure` and `MailRefused` (keeping the `SEND_*` code and `retryAfterMs`), refuses `scheduledAt` and inline images, and passes the conformance suite. `@softistx/mail-bumail/webhooks` verifies bumail's Standard Webhooks signature with Web Crypto only, maps delivery events to `MailEvent`, and reads `email.received` as a typed `InboundEmail`.
