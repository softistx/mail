---
'@softistx/mail': minor
'@softistx/mail-bumail': minor
---

`@softistx/mail-bumail` exports `probeKey({ url, key })`, which proves a service key without delivering anything and resolves to `{ status: 'valid' | 'rejected' | 'unreachable' | 'scope', code? }` (`SEND_DOMAIN_UNVERIFIED` and `SEND_DKIM_MISSING` are `scope`), and `answerOf(error)`, which reads bumail's `BumailAnswer` off an error's `cause`. `probeMailer` adds `transportCode` from `error.transportCode`, else `cause.code`, when it matches `MAIL_TRANSPORT_CODE_PATTERN`; see the transport-code changeset. `withRetry` now caps a provider's `retryAfterMs` with `maxDelayMs` (default 30 s), so a caller bounds every wait: a rate limit asking for longer is waited on for `maxDelayMs` only.
