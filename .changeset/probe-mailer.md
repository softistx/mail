---
'@softistx/mail': minor
'@softistx/mail-bumail': patch
'@softistx/mail-smtp': patch
'@softistx/mail-resend': patch
---

Add `probeMailer(mailer, { to, from?, idempotencyKey? })`, which sends one short fixed test message and resolves to `{ ok: true, messageId }`, `{ ok: false, kind: 'refused', code }` or `{ ok: false, kind: 'failed', code, retryAfterMs }` instead of throwing, with no key or URL in the result. The conformance suite gains `probeCases`. A new guide page holds the `mail:probe <to>` recipe; the mail-bumail and mail-smtp READMEs point to it, and the transport guides count twenty-two conformance cases.
