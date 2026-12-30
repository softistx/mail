# @nxgt/mail

## 1.8.3

### Patch Changes

- [#232](https://github.com/softistx/mail/pull/232) [`85b3ace`](https://github.com/softistx/mail/commit/85b3ace7699170a458b8ff5eb6d3aaed531ded63) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Declaration files are now written by Bun, and declaration maps (`.d.ts.map`) no longer ship; the API does not change. Their relative imports carry a `.js` extension, so the types also resolve under `moduleResolution: "nodenext"`.

- [#230](https://github.com/softistx/mail/pull/230) [`d9b74ae`](https://github.com/softistx/mail/commit/d9b74aec0bbd7075f12534e2c807a61ee52811f6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The renderer's source is split into a `renderer/` folder. The `./renderer` exports and behaviour are unchanged; its files now ship under `dist/renderer/`.

## 1.8.2

### Patch Changes

- [#218](https://github.com/softistx/mail/pull/218) [`d8d09e8`](https://github.com/softistx/mail/commit/d8d09e8aa7c63cd00f7deb85282a4a8ea3be9636) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Move the telemetry specs and docs to `@opentelemetry/sdk-trace` 3 (`TracerProvider`, replacing `BasicTracerProvider`) and `sdk-metrics` 3. Dev dependencies only: the `@opentelemetry/api` peer range and the public surface do not change.

## 1.8.1

### Patch Changes

- [`f0f8158`](https://github.com/softistx/mail/commit/f0f815887846a231d609d7d24ef28a096344e09e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Published with public access on npmjs. mail-i18n, mail-presets and mail-ui still pull the private `@softistx/i18n-vue` until it goes public.

## 1.8.0

### Minor Changes

- [#191](https://github.com/softistx/mail/pull/191) [`d17e299`](https://github.com/softistx/mail/commit/d17e2993ceda65d1eb9c548b92c8e3e4e8dc50a8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@softistx/mail-bumail` exports `probeKey({ url, key })`, which proves a service key without delivering anything and resolves to `{ status: 'valid' | 'rejected' | 'unreachable' | 'scope', code? }` (`SEND_DOMAIN_UNVERIFIED` and `SEND_DKIM_MISSING` are `scope`), and `answerOf(error)`, which reads bumail's `BumailAnswer` off an error's `cause`. `probeMailer` adds `transportCode` from `error.transportCode`, else `cause.code`, when it matches `MAIL_TRANSPORT_CODE_PATTERN`; see the transport-code changeset. `withRetry` now caps a provider's `retryAfterMs` with `maxDelayMs` (default 30 s), so a caller bounds every wait: a rate limit asking for longer is waited on for `maxDelayMs` only.

- [#195](https://github.com/softistx/mail/pull/195) [`52682a5`](https://github.com/softistx/mail/commit/52682a5008dbe3c17f555ba5ee8bba12595e4e3c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `MailRefused` and `MailFailure` carry an optional, readonly `transportCode` (up to 64 characters of `A-Za-z0-9_.-`: no free text, address or URL; a transport passes only a fixed provider code, never a message or a value), and `@softistx/mail` exports `MAIL_TRANSPORT_CODE_PATTERN`. `probeMailer` returns `transportCode` when set, read from `error.transportCode` first, then from the `cause`'s `code`, and checked against the pattern. `mail-bumail` sets bumail's error code, else `GRAPHQL_ERROR` (a GraphQL error at HTTP 200 with no usable code) or `HTTP_<status>`, plus `ETIMEDOUT`, `ECONNECTION`, `NO_SEND_ID` and `SEND_REFUSED`; `mail-smtp` sets `SMTP_<reply code>` or nodemailer's error code; `mail-resend` sets Resend's error name, else `HTTP_<status>`, plus `ETIMEDOUT` and `ECONNECTION`; a missing sender gives `NO_SENDER`. The conformance suite gains `probe.transportCode`.

### Patch Changes

- [#194](https://github.com/softistx/mail/pull/194) [`69c4842`](https://github.com/softistx/mail/commit/69c48421bb7cab3906644ca52dcf559442e581d0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Document and pin that `probeMailer` reports an unreachable SMTP server (connection refused, `ESOCKET`) as `kind: 'failed'` (`MailFailure`), and that a probe with no sender anywhere is `kind: 'refused'` before any connection is made, which is what looked like a refused connection. Two mail-smtp specs pin both, and the probing guide and the mail-smtp troubleshooting page say so.

## 1.7.0

### Minor Changes

- [#188](https://github.com/softistx/mail/pull/188) [`f0869f6`](https://github.com/softistx/mail/commit/f0869f613c19ddda8008a9a1b0f26ea8e084e1e4) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `probeMailer(mailer, { to, from?, idempotencyKey? })`, which sends one short fixed test message and resolves to `{ ok: true, messageId }`, `{ ok: false, kind: 'refused', code }` or `{ ok: false, kind: 'failed', code, retryAfterMs }` instead of throwing, with no key or URL in the result. The conformance suite gains `probeCases`, which `allMailerCases` now includes: a harness running the suite runs three more cases when it bumps (the two failure cases skip without `faults`). A new guide page holds the `mail:probe <to>` recipe; the mail-bumail and mail-smtp READMEs point to it, and the transport guides count twenty-two conformance cases.

## 1.6.1

### Patch Changes

- [#164](https://github.com/softistx/nxgt-mail/pull/164) [`f4bbf70`](https://github.com/softistx/nxgt-mail/commit/f4bbf70e0717b5f1094451fadef251ce4c30c5b5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The packages are now public on npmjs. They install with a plain `bun add`, with no registry to configure and no token to export.
  
  `@softistx/mail-i18n` now depends on `@softistx/i18n-vue` `^0.5.1`, the first version on npmjs (same code as 0.5.0), whose optional peers are intact, so no second `vue` is installed.

## 1.6.0

### Minor Changes

- [#161](https://github.com/softistx/nxgt-mail/pull/161) [`d1b7e78`](https://github.com/softistx/nxgt-mail/commit/d1b7e7860cc29b633becbbdcd30b7c15571ec538) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createConsoleMailer({ log?, revealTokens?, tokenParams? })`: a `Mailer` that prints each mail's recipients, subject and text instead of sending it, for development without an SMTP server, and answers `console-n` ids. The value of a link's `ticket` or `token` query (names configurable) prints as `<hidden>` unless `revealTokens` is true, which is the default under `NODE_ENV=development` alone. `redactTokens(text, names?)` is exported beside it ([#158](https://github.com/softistx/nxgt-mail/issues/158)).

## 1.5.0

### Minor Changes

- [#153](https://github.com/softistx/nxgt-mail/pull/153) [`6978b9f`](https://github.com/softistx/nxgt-mail/commit/6978b9fbf2b3c5c9de6db9e8feb0b8055867bc61) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The renderer reads manifest format 2 (`MANIFEST_FORMAT` is 2): a variable with a `defaults` entry may be left out of `render`'s variables and shows the default of the locale, filled with the other variables; a value passed replaces it, escaped in the HTML. Other missing variables still throw ([#152](https://github.com/softistx/nxgt-mail/issues/152)).

## 1.4.0

### Minor Changes

- [#150](https://github.com/softistx/nxgt-mail/pull/150) [`c549c4b`](https://github.com/softistx/nxgt-mail/commit/c549c4b4cfc59ca428cbf3cef78e0287467b55e9) Thanks [@SteveGT96](https://github.com/SteveGT96)! - New subpath `@softistx/mail/brand-color`: `recolor(html, '#rrggbb')` colours an e-mail built with `brand.color: BRAND_COLOR_AT_SEND` at send time, and `brandColors`, `contrast`, `isBrandColor`, `BRAND_COLOR_TOKENS`, `DEFAULT_GROUNDS`, `colorSlots`, `fillSlots` and `colorMarker` are the colour maths the build and the send share. No dependency and no Node built-in ([#149](https://github.com/softistx/nxgt-mail/issues/149)).

## 1.3.0

### Minor Changes

- [#120](https://github.com/softistx/nxgt-mail/pull/120) [`54641bb`](https://github.com/softistx/nxgt-mail/commit/54641bb2e0d3d83bdaa26894dc87398dae0d28a5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package moved from `@nxgt/mail` (npm) to `@softistx/mail` on GitHub Packages, private. Nothing in the API changed: replace `@nxgt/mail` with `@softistx/mail` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. `@nxgt/mail` gets no new version.

## 1.2.0

### Minor Changes

- [#116](https://github.com/softistx/nxgt-mail/pull/116) [`a37c7eb`](https://github.com/softistx/nxgt-mail/commit/a37c7eb731552d268824728de3fad8d5d520e926) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `@nxgt/mail/unsubscribe-token`: `signUnsubscribeToken(claims, secret)` and `verifyUnsubscribeToken(token, secret)`, the signed token a `listUnsubscribe` URL carries. HMAC-SHA256 over `node:crypto`, `base64url(claims).base64url(signature)`, claims any JSON value but `null`, constant-time comparison, `null` for anything the secret did not sign, and a `TypeError` for a secret under 32 characters. A new subpath, so `@nxgt/mail` itself still imports no Node built-in.

## 1.1.0

### Minor Changes

- [#113](https://github.com/softistx/nxgt-mail/pull/113) [`ade8a6e`](https://github.com/softistx/nxgt-mail/commit/ade8a6e73fd109d8e64a8d6c99329ce36cb72ded) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createMailRenderer` accepts `{ files }`, the build's files in memory (relative path to content, `mail-manifest.json` included), as an alternative to `{ dir }`; give exactly one of the two. For templates inlined in a bundle, with no folder to read.

## 1.0.2

### Patch Changes

- [#96](https://github.com/softistx/nxgt-mail/pull/96) [`e4632ee`](https://github.com/softistx/nxgt-mail/commit/e4632eeff02e94bcd5828069057dd1329c99947d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accept TypeScript 7 as a peer: `typescript` is now `^6.0.3 || ^7.0.0`.

## 1.0.1

### Patch Changes

- [#90](https://github.com/softistx/nxgt-mail/pull/90) [`f608216`](https://github.com/softistx/nxgt-mail/commit/f6082163f39e385149b013b69a3283cc1688bd37) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The Node floor is now checked in CI, and corrected where it was wrong. `@nxgt/mail`, `-smtp` and `-resend` run on Node `>=20`: CI imports every JavaScript subpath of the packed package under Node 20. `@nxgt/mail-config`, `-i18n`, `-ui` and `-presets` run inside `maizzle build`, which needs Node `^22.22.3`, `^24.15.0` or `>=26` (Maizzle 6's own dependencies require it), not `>=20` as 1.0.0's READMEs said; CI builds the starter at Node 22.22.3.

## 1.0.0

### Major Changes

- [#88](https://github.com/softistx/nxgt-mail/pull/88) [`cdf3e69`](https://github.com/softistx/nxgt-mail/commit/cdf3e6966a51a1154a35034c6db488ec6a3b97cc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - 1.0.0: the surface is stable. From here, a breaking change waits for the next major; the policies are in `docs/plan-1.0.md`.
  
  Every internal peer moves to `^1.0.0` in this release, so upgrade the `@nxgt/mail*` packages together.
  
  The one breaking change: `@nxgt/mail` drops the three aliases deprecated in 0.9, as their doc comments announced. Rename them when you upgrade:
  
  - `withTelemetry` → `withMailTelemetry`
  - `withRendererTelemetry` → `withMailRendererTelemetry`
  - `RetryOptions` → `MailRetryOptions`
  
  The other six packages change no API. A prebuilt format-1 build still reads with any `@nxgt/mail` (`MANIFEST_FORMAT` stays 1), so a package that ships one can peer `@nxgt/mail` `>=0.1.0 <2`.

## 0.9.1

### Patch Changes

- [#83](https://github.com/softistx/nxgt-mail/pull/83) [`0db7590`](https://github.com/softistx/nxgt-mail/commit/0db75908ebb7063d5620a1beabbb4d9c47c79739) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Name the supported Node floor, `>=20`, next to each package's peers.

## 0.9.0

### Minor Changes

- [#80](https://github.com/softistx/nxgt-mail/pull/80) [`83ea390`](https://github.com/softistx/nxgt-mail/commit/83ea390aa2ff0aa92cc8bac0779295704c25988c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `withRetry`'s options type, `RetryOptions`, is renamed to `MailRetryOptions` — `@nxgt/httpyz` exports its own `RetryOptions`, colliding for a project importing both. The old name is kept as a `@deprecated` type alias of the same shape (no behaviour change), removed in 1.0.

- [#77](https://github.com/softistx/nxgt-mail/pull/77) [`699bd48`](https://github.com/softistx/nxgt-mail/commit/699bd48c32fd3721eb065a48164fcac73f93e613) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/mail/telemetry`'s `withTelemetry` and `withRendererTelemetry` are renamed to `withMailTelemetry` and `withMailRendererTelemetry` — `@nxgt/telemetry` exports its own `withTelemetry`, colliding for a project importing both. The old names are kept as `@deprecated` aliases of the same functions (no behaviour change, no runtime warning), removed in 1.0.

## 0.8.0

### Minor Changes

- [#69](https://github.com/softistx/nxgt-mail/pull/69) [`7e15c67`](https://github.com/softistx/nxgt-mail/commit/7e15c67cef150e86129b9d5be08d0e72d5f49140) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Delivery events: `MailEvent`, the neutral shape a provider's webhook is mapped to — `delivered`, `bounced` (`bounceType`, `'hard'` or `'soft'`), `complained`, `delayed`, and, optional and marked `tracking: true`, `opened` and `clicked`. Every event carries `messageId` (the id `send` answered), `recipient`, `timestamp`, `tags` and `raw`, the provider's own payload untouched — no PII beyond what the provider already sends. `MailWebhookRefused` (codes `INVALID_SIGNATURE`, `EXPIRED_TIMESTAMP`) is what a provider's webhook subpath throws when the request itself cannot be trusted; an event type it does not map is `null`, never a throw. `@nxgt/mail/conformance` gains `sampleMailEvent` and `checkMailEvent`, for a second provider's mapping to check the same invariants `@nxgt/mail-resend/webhooks` does.

- [#71](https://github.com/softistx/nxgt-mail/pull/71) [`ce0ddf7`](https://github.com/softistx/nxgt-mail/commit/ce0ddf71b05c14a8ea7ede7e1a37c4039cbbcd1e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `sendBatch(mailer, messages)`: sends many messages and answers one
  `MailBatchResult` per message, in the same order — `{ status: 'sent',
  sentMail }`, `{ status: 'refused', error }` or `{ status: 'failed', error }`.
  Unlike `send`, a batch never throws for one message's own outcome: nothing is
  silently dropped, and one bad message never hides what happened to the
  others. Every message is checked with `checkMessage` before any of them is
  sent. `Mailer` gains an optional `sendBatch` a transport implements to use
  its provider's own batching (Resend's `POST /emails/batch`); `sendBatch(mailer,
  messages)` calls it when present, and otherwise sends each message in turn
  over `send` — every `Mailer`, including a third-party one written before this
  existed, works with it. `withRetry` passes a `sendBatch` through untouched
  (no retry, no idempotency key added); `withTelemetry` gives it its own span,
  `mail.sendBatch`, with a count of `sent`, `refused` and `failed` messages.
  
  `checkScheduledAt(scheduledAt, where?)` is now exported, so a provider's own
  `reschedule` can hold a new `scheduledAt` to the same rule `send` does.
  `MailScheduleRefused` (codes `ALREADY_SENT`, `UNKNOWN_ID`) is what a
  provider-specific action against a message scheduled ahead — Resend's
  `cancel` and `reschedule`, from `@nxgt/mail-resend` — refuses with: defined
  here, not in the transport, for the same reason `MailWebhookRefused` is.

- [#68](https://github.com/softistx/nxgt-mail/pull/68) [`d6d47f2`](https://github.com/softistx/nxgt-mail/commit/d6d47f2839f800ea48761d49809ad7db50395401) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/mail/telemetry` — its own entry, so the root stays dependency-free:
  `withTelemetry(mailer, { transport })` wraps a `Mailer` with a span
  `mail.send` per send (kind `CLIENT`), and `withRendererTelemetry(renderer)`
  wraps a `MailRenderer` with a span `mail.render` per render, the e-mail's
  name always known there. Both record a duration histogram and a counter by
  outcome (`ok`, `refused`, `failure`), `error.type` on the codes `@nxgt/mail`
  throws, and never an address, a subject, a body, an attachment or a
  placeholder's value — only a shape: a transport's name, a recipient count, a
  tag's name, whether an idempotency key or a schedule was set.
  
  `@opentelemetry/api` is an optional peer: with none installed, every call
  still runs and produces nothing. See `docs/guide/observability.md` for the
  attributes, the outcome rule (a refusal is an answer, a failure is not), and
  the recommended order with a retry decorator.

- [#67](https://github.com/softistx/nxgt-mail/pull/67) [`8bac69f`](https://github.com/softistx/nxgt-mail/commit/8bac69f02b5223fbf4e55c1799e93d3cee74bec0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `withRetry(mailer, options)` wraps a `Mailer` so a `MailFailure` (a transient
  outage) is retried — exponential backoff with full jitter, `attempts`,
  `baseDelayMs` and `maxDelayMs` configurable, an optional `AbortSignal` — while
  a `MailRefused` never is: sending it again fails again. A message with no
  `idempotencyKey` gets one, generated once for the logical send and reused on
  every retry, so a transport that dedupes (Resend) delivers it once; a caller's
  own key is kept as is. Once every attempt has failed, the error thrown is the
  last `MailFailure`, with `attempts` added. A future transport can set
  `retryAfterMs` on the `MailFailure` it throws, honoured instead of the
  computed delay — no transport does yet.

## 0.7.0

### Minor Changes

- [#60](https://github.com/softistx/nxgt-mail/pull/60) [`5f9c8b8`](https://github.com/softistx/nxgt-mail/commit/5f9c8b8cf031b7654731dabfe3c6746c274fcd23) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Scheduled send: `scheduledAt` on a `MailMessage`, a `Date` that sends the e-mail later instead of now. `checkMessage` refuses with `MailRefused` a value that is not a valid `Date`, one in the past (beyond a 60-second tolerance for clock skew), or more than 30 days ahead — Resend's own limit, held for every transport so a message built for one works on another. A transport that cannot schedule refuses the message rather than sending it now. The memory mailer records it, and includes it in the idempotency fingerprint, so the same key rescheduled to a different moment is a different message. The conformance suite gains `send.scheduled`: a scheduled send is either honoured — delivered with its `scheduledAt` — or refused with `MailRefused`, never sent as if it were absent.

## 0.6.0

### Minor Changes

- [#43](https://github.com/softistx/nxgt-mail/pull/43) [`9150a1e`](https://github.com/softistx/nxgt-mail/commit/9150a1e5e6ef7719709722e7578e1d3af5aabf13) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Inline images: `contentId` on a `MailAttachment` makes it an image the HTML shows as `<img src="cid:…">` (RFC 2392). `checkMessage` refuses, with `MailRefused` and never quoting the id, a `contentId` that is not 1 to 127 letters, digits and `. _ ~ + -` with at most one `@`, two attachments under one `contentId`, and a `cid:` URL the HTML uses — an attribute value, quoted or not, or a CSS `url()` — that no attachment's `contentId` names once percent-decoded, before a broken image goes out; a `cid:` in prose or in the text part is not read. A URL variable holding `cid:` stays refused by the renderer: a `cid:` is written in the template. The memory mailer keeps the id (and counts it for an idempotency key); the conformance suite gains `send.inlineImage` and exports `sampleInlineImage`, and `DeliveredMail.attachments` carries each `contentId` — a harness must read it back, bare, for the new case to pass.

- [#50](https://github.com/softistx/nxgt-mail/pull/50) [`b51a759`](https://github.com/softistx/nxgt-mail/commit/b51a759d067efd87ad95932b77ed2488641ec9e6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Tags: `tags` on a `MailMessage`, a record of names to values, label a send for the provider's dashboard and webhooks, and are never part of the e-mail. `checkMessage` refuses with `MailRefused` tags that are not an object, and a name or value that is not 1 to 256 ASCII letters, digits, `_` or `-` (the rule Resend and Amazon SES share), naming the tag and never the value. The memory mailer keeps them and counts them for an idempotency key; the conformance suite gains `send.tags`: a message with tags is delivered, with no tag written into it.

## 0.5.1

### Patch Changes

- [#40](https://github.com/softistx/nxgt-mail/pull/40) [`4d6e59b`](https://github.com/softistx/nxgt-mail/commit/4d6e59bc9af0ad2aef5ea070e579c8638e0ed8ed) Thanks [@SteveGT96](https://github.com/SteveGT96)! - A compatibility promise for the build: within 0.x, `createMailRenderer` reads
  every manifest format up to its own, so a build from any earlier
  `@nxgt/mail-i18n` 0.x keeps working with a newer `@nxgt/mail` — a package
  that ships a prebuilt format-1 `mails/` folder can peer `@nxgt/mail`
  `>=0.1.0 <1`: the peer's lower bound is the first `@nxgt/mail` that reads the
  build's format.
  `@nxgt/mail/renderer` exports `MANIFEST_FORMAT` (1), the newest format it
  reads; a manifest without `formatVersion` is format 1. A newer format is
  refused at start-up: `… is manifest format 2, newer than this @nxgt/mail
  reads (1) — upgrade @nxgt/mail`. The message for a manifest changed after the
  build no longer asks to rebuild with the same version.

- [#38](https://github.com/softistx/nxgt-mail/pull/38) [`8ddecfe`](https://github.com/softistx/nxgt-mail/commit/8ddecfed229e40c993043238576f459b0326e934) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Troubleshooting: when the text part is missing, leave `plaintext` out of the config rather than writing `plaintext: true`, which drops `@nxgt/mail-config`'s paragraphs.

## 0.5.0

### Minor Changes

- [#35](https://github.com/softistx/nxgt-mail/pull/35) [`59a82e4`](https://github.com/softistx/nxgt-mail/commit/59a82e42bf5a6577cbad1653d76b0068f94f8eb7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The conformance suite checks the idempotency key: a fourteenth case,
  `send.idempotencyKey`, sends a message with an `idempotencyKey` and expects it
  delivered, answering `SentMail`, with the key in none of its recipients,
  subject, HTML or text. The key is fresh on every run. A transport that refused
  keyed messages now fails the suite.
  
  `listUnsubscribe` writes the URL as a parser reads it — `new URL(url).href`,
  so `https://EXAMPLE.test` is written `https://example.test/` and a `'` in the
  query becomes `%27` — and checks what it writes as well as what it was given:
  a `%` that starts no escape (`%`, `%zz`), and a host escape the parser decodes
  into a refused character (`https://a%2Cb.test/`), are refused with
  `MailRefused`.

### Patch Changes

- [#33](https://github.com/softistx/nxgt-mail/pull/33) [`7cac016`](https://github.com/softistx/nxgt-mail/commit/7cac016adddc10e7c4f5ff73c304838168239149) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Docs: `generated/mail.ts`, which types `createMailRenderer<MailEmails>`, is git-ignored and written by a build run before type-checking, no longer committed.

## 0.4.0

### Minor Changes

- [#31](https://github.com/softistx/nxgt-mail/pull/31) [`aa057e3`](https://github.com/softistx/nxgt-mail/commit/aa057e3850c72e1e8d25fb001aae6cb1c460a873) Thanks [@SteveGT96](https://github.com/SteveGT96)! - One-click unsubscribe: `listUnsubscribe({ url, mailto? })` answers the two headers of RFC 8058 — `List-Unsubscribe: <https://…>` (with `<mailto:…>` after it when given) and `List-Unsubscribe-Post: List-Unsubscribe=One-Click` — to spread into a message's `headers`, as Gmail and Yahoo require of bulk senders. It refuses, with `MailRefused` and never quoting the value, a `url` that does not start with `https://`, is not printable ASCII, carries a user or a password, or holds `<`, `>`, a double quote, a backtick, a backslash, a brace, `|`, `^` or a raw comma (`listUnsubscribe: url must be an https:// URL in printable ASCII, without credentials, <, >, quotes or a raw comma`), and a `mailto` that is not a bare ASCII address without `?`, `&`, `=`, `#` or `%` (`listUnsubscribe: mailto must be a bare e-mail address, as unsubscribe@example.com`); options, a `url` or a `mailto` that are not text are a `TypeError`. A `URL` object as `url` is a compile error, twenty-three refusals in all. No transport changes: the headers travel as any other.

## 0.3.0

### Minor Changes

- [#29](https://github.com/softistx/nxgt-mail/pull/29) [`1294823`](https://github.com/softistx/nxgt-mail/commit/1294823764f19a3eb9107a6aac2dda8a00ea8bfe) Thanks [@SteveGT96](https://github.com/SteveGT96)! - An idempotency key per send: `idempotencyKey?: string` on `MailMessage` names the send, so sending it again — a retry after a timeout, a job run twice — delivers it once where the transport can deduplicate. A transport that can uses it; one that cannot ignores it. `checkMessage` refuses a key that is not 1 to 256 visible ASCII characters (`send: idempotencyKey must be 1 to 256 visible ASCII characters, as order-42/receipt`), never quoting it. `createMemoryMailer()` honours it as Resend does: the same message under a key it already delivered answers that delivery's `messageId` and delivers nothing more; a different message under that key is a `MailRefused` (`send: idempotencyKey was already used for a different message — a key names one e-mail`); a failed send leaves its key free; `clear()` forgets the keys. A number as the key is a compile error, twenty-two refusals in all.

## 0.2.0

### Minor Changes

- [#27](https://github.com/softistx/nxgt-mail/pull/27) [`69b4b35`](https://github.com/softistx/nxgt-mail/commit/69b4b351cf8fda0ae151393d1475f638cc2b474a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Attachments: a `MailMessage` can carry files, as bytes.
  
  - `attachments?: readonly MailAttachment[]` on `MailMessage`, each `{ filename, content, contentType }` with `content` a `Uint8Array` (a Node `Buffer` is one). Bytes only — no path, no URL, no stream — so a transport never reads a file or fetches a URL for you. A large or sensitive file stays a signed link in the template, a URL variable. Inline (`cid:`) images are not supported yet.
  - `checkMessage` refuses, with `MailRefused` naming where and never the file's name: `attachments` that is not an array, an entry that is not an object, `content` that is not a `Uint8Array`, a hole in the list, a `filename` that is empty, `.` or `..`, or holds `/`, `\`, a line break, a control character or a format character (a right-to-left override), and a `contentType` that is not a bare `type/subtype` or is a MIME container (`multipart/*`, `message/*`). An empty list is the same as none.
  - `createMemoryMailer()` keeps the attachments in its outbox, with a copy of their bytes.
  - `@nxgt/mail/conformance`: two new cases, thirteen in all — `send.attachment` (a file of every byte from 0 to 255, named `reçu n° 42.pdf`, arrives byte for byte with its name and its type) and `send.refusesAttachmentPath`. `DeliveredMail` gains an optional `attachments`, so an existing harness still compiles, but `send.attachment` fails on one that does not read them back, saying so: read them back, or skip the case with its reason. `sampleAttachment` is exported.
  - Four new compile-time refusals, twenty-one in all: `content` as a string, a `path` instead of the bytes, no `contentType`, one attachment not in a list.
  
  A transport that sends attachments reads `message.attachments` and needs this minor as its peer (`^0.2.0`): on `0.x`, `^0.1.0` does not allow it.

## 0.1.0

### Minor Changes

- [#24](https://github.com/softistx/nxgt-mail/pull/24) [`12fd622`](https://github.com/softistx/nxgt-mail/commit/12fd6229cd15bee8b0015ea7d46e514961b9dc5e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The first release: the run-time core of transactional e-mail — a port, its errors, and a renderer for what `maizzle build` wrote.
  
  - The `Mailer` port a transport implements, the `MailMessage` and `Rendered` shapes it sends, and two errors: `MailFailure` (`MAIL_FAILED`) when the transport could not hand the message over, `MailRefused` (`MAIL_REFUSED`) when the message itself was refused. A send resolves once the transport accepted the e-mail, or throws; it never answers `false`. No dependency; the root entry imports no Node built-in (`@nxgt/mail/renderer` reads files with `node:fs`).
  - `createMemoryMailer()` for tests: an outbox to read (`mailer.sent`), and a next send you can make fail.
  - `pickLocale(wanted, supported, fallback)` and `parseAcceptLanguage()`: a stored preference first, then the browser's languages, `fr-CA` matching `fr`, the fallback when nothing does.
  - `createMailRenderer` from `@nxgt/mail/renderer`: `mails.render('verify-email', { name, link })` answers `Rendered` from the built files of the recipient's locale, every `{{ placeholder }}` filled and HTML-escaped. A link that is not `http:`, `https:` or `mailto:` is refused; a missing variable, an unknown e-mail or locale throws. Typed with the `MailEmails` a build writes, the same mistakes are compile errors.
  - `describeMailer(harness)` from `@nxgt/mail/conformance`, for transport authors: a send answers `SentMail`, an outage throws a `MailFailure`, an e-mail arrives byte for byte, nothing is retried in secret. Runs under bun:test, Vitest or Jest.
