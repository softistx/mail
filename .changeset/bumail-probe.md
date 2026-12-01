---
'@softistx/mail': minor
'@softistx/mail-bumail': minor
---

`@softistx/mail-bumail` exports `probeKey({ url, key })`, which proves a service key without delivering anything and resolves to `{ status: 'valid' | 'rejected' | 'unreachable' | 'scope', code? }` (`SEND_DOMAIN_UNVERIFIED` and `SEND_DKIM_MISSING` are `scope`), and `answerOf(error)`, which reads bumail's `BumailAnswer` off an error's `cause`. `probeMailer` adds `transportCode` to a refused or failed result when the error's cause carries an upper-case code. `withRetry` now caps a provider's `retryAfterMs` with `maxDelayMs` (default 30 s), so a caller bounds every wait: a rate limit asking for longer is waited on for `maxDelayMs` only.
