# @nxgt/mail-resend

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

- [#195](https://github.com/softistx/mail/pull/195) [`52682a5`](https://github.com/softistx/mail/commit/52682a5008dbe3c17f555ba5ee8bba12595e4e3c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `MailRefused` and `MailFailure` carry an optional, readonly `transportCode` (up to 64 characters of `A-Za-z0-9_.-`: no free text, address or URL; a transport passes only a fixed provider code, never a message or a value), and `@softistx/mail` exports `MAIL_TRANSPORT_CODE_PATTERN`. `probeMailer` returns `transportCode` when set, read from `error.transportCode` first, then from the `cause`'s `code`, and checked against the pattern. `mail-bumail` sets bumail's error code, else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>`, plus `ETIMEDOUT`, `ECONNECTION`, `NO_SEND_ID` and `SEND_REFUSED`; `mail-smtp` sets `SMTP_<reply code>` or nodemailer's error code; `mail-resend` sets Resend's error name, else `HTTP_<status>`, plus `ETIMEDOUT` and `ECONNECTION`; a missing sender gives `NO_SENDER`. The conformance suite gains `probe.transportCode`.

### Patch Changes

- Updated dependencies [[`d17e299`](https://github.com/softistx/mail/commit/d17e2993ceda65d1eb9c548b92c8e3e4e8dc50a8), [`69c4842`](https://github.com/softistx/mail/commit/69c48421bb7cab3906644ca52dcf559442e581d0), [`52682a5`](https://github.com/softistx/mail/commit/52682a5008dbe3c17f555ba5ee8bba12595e4e3c)]:
  - @softistx/mail@1.8.0

## 1.1.2

### Patch Changes

- [#188](https://github.com/softistx/mail/pull/188) [`f0869f6`](https://github.com/softistx/mail/commit/f0869f613c19ddda8008a9a1b0f26ea8e084e1e4) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `probeMailer(mailer, { to, from?, idempotencyKey? })`, which sends one short fixed test message and resolves to `{ ok: true, messageId }`, `{ ok: false, kind: 'refused', code }` or `{ ok: false, kind: 'failed', code, retryAfterMs }` instead of throwing, with no key or URL in the result. The conformance suite gains `probeCases`, which `allMailerCases` now includes: a harness running the suite runs three more cases when it bumps (the two failure cases skip without `faults`). A new guide page holds the `mail:probe <to>` recipe; the mail-bumail and mail-smtp READMEs point to it, and the transport guides count twenty-two conformance cases.
- Updated dependencies [[`f0869f6`](https://github.com/softistx/mail/commit/f0869f613c19ddda8008a9a1b0f26ea8e084e1e4)]:
  - @softistx/mail@1.7.0

## 1.1.1

### Patch Changes

- [#164](https://github.com/softistx/nxgt-mail/pull/164) [`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The packages are now public on npmjs. They install with a plain `bun add`, with no registry to configure and no token to export.
  
  `@softistx/mail-i18n` now depends on `@softistx/i18n-vue` `^0.5.1`, the first version on npmjs (same code as 0.5.0), whose optional peers are intact, so no second `vue` is installed.
- Updated dependencies [[`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5)]:
  - @softistx/mail@1.6.1

## 1.1.0

### Minor Changes

- [#120](https://github.com/softistx/nxgt-mail/pull/120) [`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/mail-resend` (npm) to `@softistx/mail-resend` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/mail-resend` with `@softistx/mail-resend` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. `@nxgt/mail-resend` gets no new version.

### Patch Changes

- Updated dependencies [[`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5)]:
  - @softistx/mail@1.3.0

## 1.0.2

### Patch Changes

- [#96](https://github.com/softistx/nxgt-mail/pull/96) [`e4632ee`](https://github.com/softistx/nxgt-mail/commit/e4632eeff02e94bcd5828069057dd1329c99947d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accept TypeScript 7 as a peer: `typescript` is now `^6.0.3 || ^7.0.0`.
- Updated dependencies [[`e4632ee`](https://github.com/softistx/nxgt-mail/commit/e4632eeff02e94bcd5828069057dd1329c99947d)]:
  - @nxgt/mail@1.0.2

## 1.0.1

### Patch Changes

- [#90](https://github.com/softistx/nxgt-mail/pull/90) [`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The Node floor is now checked in CI, and corrected where it was wrong. `@nxgt/mail`, `-smtp` and `-resend` run on Node `>=20`: CI imports every JavaScript subpath of the packed package under Node 20. `@nxgt/mail-config`, `-i18n`, `-ui` and `-presets` run inside `maizzle build`, which needs Node `^22.22.3`, `^24.15.0` or `>=26` (Maizzle 6's own dependencies require it), not `>=20` as 1.0.0's READMEs said; CI builds the starter at Node 22.22.3.
- Updated dependencies [[`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37)]:
  - @nxgt/mail@1.0.1

## 1.0.0

### Major Changes

- [#88](https://github.com/softistx/nxgt-mail/pull/88) [`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 1.0.0: the surface is stable. From here, a breaking change waits for the next major; the policies are in `docs/plan-1.0.md`.
  
  Every internal peer moves to `^1.0.0` in this release, so upgrade the `@nxgt/mail*` packages together.
  
  The one breaking change: `@nxgt/mail` drops the three aliases deprecated in 0.9, as their doc comments announced. Rename them when you upgrade:
  
  - `withTelemetry` → `withMailTelemetry`
  - `withRendererTelemetry` → `withMailRendererTelemetry`
  - `RetryOptions` → `MailRetryOptions`
  
  The other six packages change no API. A prebuilt format-1 build still reads with any `@nxgt/mail` (`MANIFEST_FORMAT` stays 1), so a package that ships one can peer `@nxgt/mail` `>=0.1.0 <2`.

### Patch Changes

- Updated dependencies [[`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc)]:
  - @nxgt/mail@1.0.0

## 0.6.2

### Patch Changes

- [#83](https://github.com/softistx/nxgt-mail/pull/83) [`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Name the supported Node floor, `>=20`, next to each package's peers.
- Updated dependencies [[`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739)]:
  - @nxgt/mail@0.9.1

## 0.6.1

### Patch Changes

- [#80](https://github.com/softistx/nxgt-mail/pull/80) [`83ea390`](https://github.com/softistx/nxgt-mail/commit/83ea390aa2ff0aa92cc8bac0779295704c25988c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail` peer moves to `^0.9.0`: upgrade `@nxgt/mail` with it. No behaviour change here — `@nxgt/mail`'s `RetryOptions` rename to `MailRetryOptions` (the old name kept as a `@deprecated` alias) does not touch a transport.

- [#77](https://github.com/softistx/nxgt-mail/pull/77) [`699bd48`](https://github.com/softistx/nxgt-mail/commit/699bd48c32fd3721eb065a48164fcac73f93e613) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail` peer moves to `^0.9.0`: upgrade `@nxgt/mail` with it. No behaviour change here — `@nxgt/mail`'s `withTelemetry`/`withRendererTelemetry` rename to `withMailTelemetry`/`withMailRendererTelemetry` does not touch a transport.
- Updated dependencies [[`83ea390`](https://github.com/softistx/nxgt-mail/commit/83ea390aa2ff0aa92cc8bac0779295704c25988c), [`699bd48`](https://github.com/softistx/nxgt-mail/commit/699bd48c32fd3721eb065a48164fcac73f93e613)]:
  - @nxgt/mail@0.9.0

## 0.6.0

### Minor Changes

- [#69](https://github.com/softistx/nxgt-mail/pull/69) [`7e15c67`](https://github.com/softistx/nxgt-mail/commit/7e15c67cef150e86129b9d5be08d0e72d5f49140) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Webhooks: a new `@nxgt/mail-resend/webhooks` subpath. `createResendWebhook({ secret })` verifies Resend's Svix signature — the headers `svix-id`, `svix-timestamp` and `svix-signature`, HMAC-SHA256 over `${svix-id}.${svix-timestamp}.${body}` against the `whsec_…` secret, several space-separated signatures accepted during secret rotation, a 5-minute timestamp tolerance — with Web Crypto only, so it runs on Node, Bun, Deno and an edge or workers runtime alike. `verify(request)` maps `email.delivered`, `email.bounced`, `email.complained`, `email.delivery_delayed`, `email.opened` and `email.clicked` to `@nxgt/mail`'s neutral `MailEvent`; any other Resend event type answers `null`. A bad or old signature throws `MailWebhookRefused` from the `@nxgt/mail` peer, so a handler answers `401`. The `@nxgt/mail` peer moves to `^0.8.0`: upgrade `@nxgt/mail` with it.

- [#71](https://github.com/softistx/nxgt-mail/pull/71) [`ce0ddf7`](https://github.com/softistx/nxgt-mail/commit/ce0ddf71b05c14a8ea7ede7e1a37c4039cbbcd1e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createResendMailer(...)` now answers a `sendBatch`, a `cancel` and a
  `reschedule`, beside `send`.
  
  `sendBatch(messages)` calls Resend's `POST /emails/batch` — up to 100
  messages per request (Resend's own limit); above it, split into as many
  requests as it takes. Every message is checked with `checkMessage` first, and
  two things `send` takes are refused in a batch instead, each on its own
  message, the rest unaffected: an attachment (Resend's batch does not support
  them yet) and a message's own `idempotencyKey` (Resend takes one
  `Idempotency-Key` per batch request, in the header, never one per message —
  none is sent for a batch request at all). A request of up to 100 that Resend
  refuses, or cannot be reached for, reports every message in it the same way —
  `refused` or `failed` — since Resend answers the whole request as one; a
  later request still runs, and is reported on its own.
  
  `cancel(messageId)` calls Resend's `POST /emails/{id}/cancel`, to stop a
  message `send` scheduled ahead before it goes out. `reschedule(messageId,
  scheduledAt)` calls its `PATCH /emails/{id}`, to move a scheduled message to a
  new time, held to the same 30-day and clock-skew rule as `send`. Both refuse
  with `@nxgt/mail`'s `MailScheduleRefused` — code `UNKNOWN_ID` for an id
  Resend does not hold pending, `ALREADY_SENT` for one it already sent — and
  throw `MailFailure` for anything else, Resend's answer as the `cause`.

### Patch Changes

- [#68](https://github.com/softistx/nxgt-mail/pull/68) [`d6d47f2`](https://github.com/softistx/nxgt-mail/commit/d6d47f2839f800ea48761d49809ad7db50395401) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail` peer moves to `^0.8.0`: upgrade `@nxgt/mail` with it.
- Updated dependencies [[`7e15c67`](https://github.com/softistx/nxgt-mail/commit/7e15c67cef150e86129b9d5be08d0e72d5f49140), [`ce0ddf7`](https://github.com/softistx/nxgt-mail/commit/ce0ddf71b05c14a8ea7ede7e1a37c4039cbbcd1e), [`d6d47f2`](https://github.com/softistx/nxgt-mail/commit/d6d47f2839f800ea48761d49809ad7db50395401), [`8bac69f`](https://github.com/softistx/nxgt-mail/commit/8bac69f02b5223fbf4e55c1799e93d3cee74bec0)]:
  - @nxgt/mail@0.8.0

## 0.5.0

### Minor Changes

- [#60](https://github.com/softistx/nxgt-mail/pull/60) [`5f9c8b8`](https://github.com/softistx/nxgt-mail/commit/5f9c8b8cf031b7654731dabfe3c6746c274fcd23) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Scheduled send: a message's `scheduledAt` is sent as Resend's `scheduled_at`, ISO 8601. Resend still answers an id right away; the e-mail itself goes out later. The `@nxgt/mail` peer moves to `^0.7.0`: upgrade `@nxgt/mail` with it.

### Patch Changes

- Updated dependencies [[`5f9c8b8`](https://github.com/softistx/nxgt-mail/commit/5f9c8b8cf031b7654731dabfe3c6746c274fcd23)]:
  - @nxgt/mail@0.7.0

## 0.4.0

### Minor Changes

- [#43](https://github.com/softistx/nxgt-mail/pull/43) [`9150a1e`](https://github.com/softistx/nxgt-mail/commit/9150a1e5e6ef7719709722e7578e1d3af5aabf13) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Inline images: an attachment's `contentId` is sent as Resend's `content_id`, so `<img src="cid:…">` shows it. The `@nxgt/mail` peer moves to `^0.6.0`: upgrade `@nxgt/mail` with it.

- [#50](https://github.com/softistx/nxgt-mail/pull/50) [`b51a759`](https://github.com/softistx/nxgt-mail/commit/b51a759d067efd87ad95932b77ed2488641ec9e6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Tags: a message's `tags` are sent as Resend's `tags`, a list of `{ name, value }`, to group sends in its dashboard and webhooks. More than 75, Resend's limit, is refused with `MailRefused` — `send: Resend takes at most 75 tags on one e-mail` — before anything is sent.

### Patch Changes

- Updated dependencies [[`9150a1e`](https://github.com/softistx/nxgt-mail/commit/9150a1e5e6ef7719709722e7578e1d3af5aabf13), [`b51a759`](https://github.com/softistx/nxgt-mail/commit/b51a759d067efd87ad95932b77ed2488641ec9e6)]:
  - @nxgt/mail@0.6.0

## 0.3.2

### Patch Changes

- [#35](https://github.com/softistx/nxgt-mail/pull/35) [`59a82e4`](https://github.com/softistx/nxgt-mail/commit/59a82e42bf5a6577cbad1653d76b0068f94f8eb7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail` peer moves to `^0.5.0`: upgrade `@nxgt/mail` with it.
- Updated dependencies [[`59a82e4`](https://github.com/softistx/nxgt-mail/commit/59a82e42bf5a6577cbad1653d76b0068f94f8eb7), [`7cac016`](https://github.com/softistx/nxgt-mail/commit/7cac016adddc10e7c4f5ff73c304838168239149)]:
  - @nxgt/mail@0.5.0

## 0.3.1

### Patch Changes

- [#31](https://github.com/softistx/nxgt-mail/pull/31) [`aa057e3`](https://github.com/softistx/nxgt-mail/commit/aa057e3850c72e1e8d25fb001aae6cb1c460a873) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@nxgt/mail` peer moves to `^0.4.0`: upgrade `@nxgt/mail` with it. The docs point to its `listUnsubscribe` for one-click unsubscribe headers, sent as any other header; check that Resend's DKIM signature names them in `h=`.
- Updated dependencies [[`aa057e3`](https://github.com/softistx/nxgt-mail/commit/aa057e3850c72e1e8d25fb001aae6cb1c460a873)]:
  - @nxgt/mail@0.4.0

## 0.3.0

### Minor Changes

- [#29](https://github.com/softistx/nxgt-mail/pull/29) [`1294823`](https://github.com/softistx/nxgt-mail/commit/1294823764f19a3eb9107a6aac2dda8a00ea8bfe) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Sends a message's `idempotencyKey` as Resend's `Idempotency-Key` header, so a retry the caller makes within Resend's 24 hours answers the first send's id and delivers once. A `409 invalid_idempotent_request` — the key already used for another message — is a `MailRefused`; a `409 concurrent_idempotent_requests` — the same key still in progress — stays a `MailFailure`. An empty `headers` is no longer sent, as an empty `attachments` is not. The `@nxgt/mail` peer moves to `^0.3.0`.

### Patch Changes

- Updated dependencies [[`1294823`](https://github.com/softistx/nxgt-mail/commit/1294823764f19a3eb9107a6aac2dda8a00ea8bfe)]:
  - @nxgt/mail@0.3.0

## 0.2.0

### Minor Changes

- [#27](https://github.com/softistx/nxgt-mail/pull/27) [`69b4b35`](https://github.com/softistx/nxgt-mail/commit/69b4b351cf8fda0ae151393d1475f638cc2b474a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Sends attachments: each of a message's `attachments` goes in Resend's `attachments` as `{ filename, content, content_type }`, the bytes in base64 — encoded with no Node built-in, so the transport still runs on an edge runtime. Resend's `path` (a URL it would fetch) is never used. Resend answers an attachment over its 40 MB (after base64) with a `422` `invalid_attachment`, already a `MailRefused`; a `413` — a request too large for what sits in front of the API — is now a `MailRefused` too, as a `400` or `422` is; it was a `MailFailure`. The `@nxgt/mail` peer moves to `^0.2.0`, the minor with attachments. Passes the thirteen cases of `@nxgt/mail/conformance`.

### Patch Changes

- Updated dependencies [[`69b4b35`](https://github.com/softistx/nxgt-mail/commit/69b4b351cf8fda0ae151393d1475f638cc2b474a)]:
  - @nxgt/mail@0.2.0

## 0.1.0

### Minor Changes

- [#24](https://github.com/softistx/nxgt-mail/pull/24) [`a5cd029`](https://github.com/softistx/nxgt-mail/commit/a5cd0290fc441edd19fc7cf971a04353f6db64c0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The first release: a Resend transport for `@nxgt/mail`, over `fetch`, with no SDK and no dependency.
  
  - `createResendMailer({ apiKey, from })`: one `POST /emails` per message, no Node built-in, so it runs on an edge runtime too. Each message is checked as every transport checks it, and a name is sent quoted so it names one recipient.
  - A `400` or `422` is a `MailRefused`; a bad key, a rate limit, an outage, a network error or a timeout is a `MailFailure`, what Resend answered on `cause`. The classes are `@nxgt/mail`'s, so `instanceof` holds.
  - The transport tries once, a `429` included; a retry is the caller's decision. It passes the `@nxgt/mail/conformance` suite against a local server answering as Resend does.

### Patch Changes

- Updated dependencies [[`12fd622`](https://github.com/softistx/nxgt-mail/commit/12fd6229cd15bee8b0015ea7d46e514961b9dc5e)]:
  - @nxgt/mail@0.1.0
